/* "Send my results to my teacher" for the Reading tests.
   Used by session-06.html, session-10.html and reading-test.html. It reads the page's
   ALL, TEST, TKEY, state, hasKey, isRight, BAND, esc and modal. */
(function () {
  const TEACHER = "n.munkhbold@aum.edu.mn";
  const NAMEKEY = "ielts-student-name";

  function testNumber() {
    const page = location.pathname.split("/").pop();
    if (/session-06/.test(page)) return TKEY === "test2" ? 2 : 1;
    if (/session-10/.test(page)) return { test1: 3, test2: 4, test3: 5 }[TKEY] || 3;
    if (typeof PICK !== "undefined" && PICK) return PICK.n;
    return null;
  }
  function testLabel() {
    const n = testNumber();
    const name = TEST && TEST.name && !/PASTE |^Reading practice test$/.test(TEST.name) ? TEST.name : (n === 1 ? "IELTS Studio original test" : "");
    return "Reading test " + (n || "") + (name ? ": " + name : "");
  }
  function typeName(g) {
    const ins = String(g.ins || "").toLowerCase();
    if (g.type === "tfng") return "True / False / Not Given";
    if (g.type === "ynng") return "Yes / No / Not Given";
    if (g.type === "headings") return "Matching headings";
    if (g.type === "mcq") return "Multiple choice";
    if (g.type === "multi") return "Multiple choice (choose two)";
    if (g.type === "match") {
      if (/ending/.test(ins)) return "Matching sentence endings";
      if (/which (paragraph|section)|contains the following/.test(ins)) return "Matching information (which paragraph)";
      return "Matching features (people or ideas)";
    }
    if (g.type === "summary") return "Summary completion (from a list)";
    if (/table/.test(ins)) return "Table completion";
    if (/flow/.test(ins)) return "Flow-chart completion";
    if (/diagram|label/.test(ins)) return "Diagram labelling";
    if (/summary/.test(ins)) return "Summary completion";
    if (/sentence/.test(ins) || g.type === "complete") return "Sentence completion";
    if (/notes/.test(ins)) return "Note completion";
    return "Gap fill";
  }
  function results() {
    const graded = ALL.filter(hasKey);
    const right = graded.filter(q => isRight(q, state.answers[q.n])).length;
    const full = graded.length === ALL.length;
    const band = full ? (BAND.find(([m]) => right >= m) || [0, 0])[1] : null;
    const types = [];
    graded.forEach(q => {
      const t = typeName(q.group); let row = types.find(x => x.t === t);
      if (!row) { row = { t, right: 0, total: 0, wrong: [], blank: [] }; types.push(row); }
      const v = String(state.answers[q.n] || "").split("||").some(x => x.trim());
      row.total++; if (isRight(q, state.answers[q.n])) row.right++; else (v ? row.wrong : row.blank).push(q.n);
    });
    const parts = TEST.parts.map((p, pi) => { const qs = graded.filter(q => q.part === pi); return p.title + ": " + qs.filter(q => isRight(q, state.answers[q.n])).length + " of " + qs.length; });
    const blank = ALL.filter(q => !String(state.answers[q.n] || "").split("||").some(x => x.trim())).length;
    const used = Math.max(0, Math.round(((TEST.minutes || 60) * 60 - (state.left || 0)) / 60));
    return { right, graded: graded.length, band, types, parts, blank, used };
  }
  function body(name) {
    const r = results();
    const lines = ["IELTS READING PRACTICE", "Student: " + name, "Test: " + testLabel(), "Date: " + new Date().toLocaleString(),
      "Score: " + r.right + " / " + r.graded, "Estimated band: " + (r.band === null ? "not available" : r.band ? r.band.toFixed(1) : "below 2.5"),
      "Time used: " + r.used + " of " + (TEST.minutes || 60) + " minutes", "Questions left blank: " + r.blank, "",
      "BY QUESTION TYPE"];
    r.types.forEach(t => lines.push("- " + t.t + ": " + t.right + " of " + t.total + (t.wrong.length || t.blank.length ? " (" + [t.wrong.length ? "wrong: " + t.wrong.join(", ") : "", t.blank.length ? "blank: " + t.blank.join(", ") : ""].filter(Boolean).join("; ") + ")" : " (all correct)")));
    lines.push("", "BY PART", r.parts.join(" | "));
    return { text: lines.join("\n"), r };
  }
  function savedName() {
    try { const n = localStorage.getItem(NAMEKEY); if (n) return n; } catch (e) {}
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^ielts-writing-w\d+$/.test(k)) { const s = JSON.parse(localStorage.getItem(k)); if (s && s.name) return s.name; } } } catch (e) {}
    return "";
  }
  async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} a.remove(); return ok; } }

  window.sendResults = function () {
    document.querySelectorAll(".overlay").forEach(o => o.remove());
    const o = modal("<h2>Send my results to my teacher</h2><p>Your email app will open with your score, your estimated band and how you did in each type of question. Check it, then press <b>Send</b>.</p>" +
      "<p><label for='sendName'><b>Your full name</b></label><br><input id='sendName' type='text' autocomplete='name' style='width:100%;font:inherit;padding:10px 12px;margin-top:6px;border:2px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text)'></p>" +
      "<p id='sendErr' style='color:var(--bad);display:none'>Please type your name.</p>" +
      "<div class='row'><button class='btn' id='sendGo'>Open email →</button><button class='btn ghost' id='sendCopy'>Copy results</button><button class='btn ghost' id='sendBack'>Back</button></div>" +
      "<p id='sendNote' style='font-size:.9em;color:var(--muted)'>If no email app opens, press <b>Copy results</b> and paste them into an email to " + TEACHER + ".</p>");
    const inp = o.querySelector("#sendName"); inp.value = savedName(); setTimeout(() => inp.focus(), 50);
    const getName = () => { const v = inp.value.trim().replace(/\s+/g, " "); o.querySelector("#sendErr").style.display = v ? "none" : "block"; if (v) { try { localStorage.setItem(NAMEKEY, v); } catch (e) {} } return v; };
    o.querySelector("#sendGo").onclick = async () => {
      const name = getName(); if (!name) return inp.focus();
      const b = body(name); const subject = "IELTS Reading - " + name + " - " + testLabel() + " - " + b.r.right + "/" + b.r.graded;
      await copy(b.text);
      state.sentAt = Date.now(); save();
      location.href = "mailto:" + TEACHER + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(b.text);
      o.querySelector("#sendNote").innerHTML = "Your email app should open with your results inside. A copy is also on your clipboard, so if the email is empty, paste it with <b>Ctrl+V</b> (<b>Cmd+V</b> on a Mac) and send it to " + TEACHER + ".";
    };
    o.querySelector("#sendCopy").onclick = async () => { const name = getName(); if (!name) return inp.focus(); const ok = await copy(body(name).text); o.querySelector("#sendNote").innerHTML = ok ? "Copied. Paste it into an email to <b>" + TEACHER + "</b>." : "Could not copy on this device."; };
    o.querySelector("#sendBack").onclick = () => { o.remove(); showResults(); };
    inp.onkeydown = e => { if (e.key === "Enter") o.querySelector("#sendGo").click(); };
  };
})();
