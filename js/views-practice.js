/* CustomTeQ Cert Lab: practice views. Flashcards with spaced review, the timed exam simulator,
   question practice (quick, missed, weakest, custom) and the subnetting sprint. */
(function () {
  "use strict";
  const CL = window.CL; const { h, icon, tile } = CL;

  // ---------- flashcards ----------
  CL.route(/^review(?:-([a-z0-9]+))?$/, (view, m) => {
    const p = m[1] ? CL.pathById(m[1]) : null;
    const cards = p ? CL.cardsFor(p) : CL.allCards(); const d = CL.dueCards(cards);
    if (!m[1]) {
      view.append(CL.head("Flashcards", "Short facts you need cold on exam day: ports, commands, defaults, limits. Each card comes back on a schedule that stretches as you get it right.", "review"));
      view.append(h("div", { class: "deck-grid" }, ...CL.data.paths.map((pp) => { const cs = CL.cardsFor(pp); const dd = CL.dueCards(cs); const learned = cs.filter((c) => CL.state.cards[c.id]).length; return h("a", { class: "card link deck", href: "#review-" + pp.id }, h("div", { class: "row between" }, tile(pp.color, "cards", "md"), dd.due.length ? h("span", { class: "due" }, `${dd.due.length} due`) : null), h("strong", {}, pp.title), h("span", { class: "small muted" }, `${learned} of ${cs.length} learned · ${dd.fresh.length} new today`), CL.meter(cs.length ? Math.round((100 * learned) / cs.length) : 0)); })));
      view.append(h("div", { class: "row" }, h("a", { class: "btn primary", href: "#review-all" }, d.due.length + d.fresh.length ? `Review everything due (${d.due.length + d.fresh.length})` : "Nothing due right now"), h("span", { class: "small muted" }, `New cards per day: ${CL.state.prefs.newCards || 20}.`), CL.segmented([[10, "10"], [20, "20"], [40, "40"]], CL.state.prefs.newCards || 20, (v) => { CL.state.prefs.newCards = v; CL.save(); CL.rerender(); }, "New cards per day")));
      return;
    }
    const all = m[1] === "all"; const deck = all ? CL.allCards() : cards; const dd = CL.dueCards(deck);
    let queue = CL.shuffle(dd.due).concat(dd.fresh); const ahead = !queue.length;
    if (ahead) queue = deck.filter((c) => CL.state.cards[c.id]).sort((a, b) => (CL.state.cards[a.id].due || "").localeCompare(CL.state.cards[b.id].due || "")).slice(0, 10);
    if (!queue.length) queue = deck.slice(0, 10);
    view.append(CL.head(all ? "Review all decks" : `${p.title} flashcards`, ahead ? "Nothing is due. These are the cards coming up next, so this round studies ahead." : `${queue.length} card${queue.length === 1 ? "" : "s"} in this round. Space flips the card; keys 1 to 4 rate it.`, "review"));
    const stage = h("div", { class: "flash-stage" }); const count = h("span", { class: "small muted" });
    let i = 0, seen = 0, pts0 = CL.state.points.total, flipped = false; const again = new Set();
    function show() {
      if (i >= queue.length) return finish();
      const c = queue[i]; flipped = false; count.textContent = `${Math.min(i + 1, queue.length)} of ${queue.length}`;
      const prev = CL.previewIntervals(CL.state.cards[c.id]);
      const fmt = (n) => n === 0 ? "< 10 min" : n === 1 ? "1 day" : n < 30 ? `${n} days` : `${Math.round(n / 30)} mo`;
      const card = h("button", { class: "flash", type: "button", "aria-label": "Flip card", onclick: flip }, h("div", { class: "face front" }, h("span", { class: "lbl" }, c.domain || (c.path ? c.path.short : "")), h("div", { class: "q", html: CL.inline(c.front) }), h("span", { class: "small muted" }, "Tap to show the answer")), h("div", { class: "face back" }, h("span", { class: "lbl" }, "Answer"), h("div", { class: "a", html: CL.inline(c.back) })));
      const rate = h("div", { class: "rate", hidden: true }, ...[["Again", 0, "again"], ["Hard", 1, ""], ["Good", 2, ""], ["Easy", 3, ""]].map(([t, r, cls]) => h("button", { type: "button", class: cls, onclick: () => grade(r) }, t, h("span", {}, fmt(prev[r])))));
      stage.replaceChildren(card, rate);
      function flip() { flipped = !flipped; card.classList.toggle("flipped", flipped); rate.hidden = !flipped; if (flipped) rate.querySelector("button:nth-child(3)").focus({ preventScroll: true }); }
      stage._flip = flip; stage._grade = grade;
      function grade(r) { CL.reviewCard(c.id, r); seen++; if (r === 0 && !again.has(c.id)) { again.add(c.id); queue.push(c); } i++; show(); }
    }
    function finish() { stage._flip = stage._grade = null; const got = CL.state.points.total - pts0; stage.replaceChildren(h("section", { class: "card stack", style: "text-align:center;align-items:center" }, tile("pink", "check", "lg"), h("h2", {}, "Round complete"), h("p", { class: "muted" }, `${seen} review${seen === 1 ? "" : "s"}${got ? ` · +${got} points` : ""}. Cards you rated Again came back once at the end.`), h("div", { class: "row", style: "justify-content:center" }, h("a", { class: "btn primary", href: "#review" }, "All decks"), p ? h("a", { class: "btn", href: "#path-" + p.id }, "Back to the path") : null))); }
    const onKey = (e) => { if (CL.typingInField() || !stage.isConnected) return; if (e.key === " " && stage._flip) { e.preventDefault(); stage._flip(); } else if (/^[1-4]$/.test(e.key) && stage._grade && stage.querySelector(".flash.flipped")) { e.preventDefault(); stage._grade(+e.key - 1); } };
    document.addEventListener("keydown", onKey);
    view.append(h("div", { class: "row between" }, count, h("a", { class: "small", href: "#review" }, "End this round")), stage); show();
    return () => document.removeEventListener("keydown", onKey);
  }, { section: "review" });

  // ---------- question helpers ----------
  const qsFor = (cert) => CL.data.questions.filter((q) => cert === "all" || q.cert === cert);
  const certName = (id) => { const c = CL.certById(id); return c ? `${c.vendor} ${c.name}` : id; };
  function tally(q, ok) { const a = (CL.state.answers[q.id] = CL.state.answers[q.id] || { c: 0, w: 0 }); a.cert = q.cert; a.domain = q.domain; if (ok) a.c++; else a.w++; a.last = new Date().toISOString(); }
  function questionCard(q, o) {
    // o: { picked, reveal, onPick }
    const choices = h("div", { class: "choices", role: "group", "aria-label": "Answer choices" }, ...q.c.map((c, ci) => {
      const b = h("button", { class: "choice" + (o.picked === ci ? " picked" : ""), type: "button", onclick: () => o.onPick && o.onPick(ci) }, h("span", { class: "letter" }, "ABCDEF"[ci]), h("span", { html: CL.inline(c) }));
      if (o.reveal) { b.disabled = true; if (ci === q.a) b.classList.add("correct"); else if (ci === o.picked) b.classList.add("wrong"); }
      return b;
    }));
    return h("div", { class: "q-card stack" }, h("div", { class: "small muted" }, `${certName(q.cert)} · ${q.domain}`), h("div", { class: "q", html: CL.inline(q.q) }), choices,
      o.reveal ? h("div", { class: "explain" }, h("strong", {}, o.picked === q.a ? "Correct. " : o.picked == null ? "Not answered. " : "Not quite. "), h("span", { html: CL.inline(q.why || "") })) : null);
  }

  // ---------- practice ----------
  let PR = null;
  CL.startPractice = function (o) {
    let pool = o.qids ? CL.data.questions.filter((q) => o.qids.includes(q.id)) : qsFor(o.cert || "all");
    if (o.domain) pool = pool.filter((q) => q.domain === o.domain);
    const list = CL.shuffle(pool).slice(0, o.n || 10);
    if (!list.length) { CL.toast("No questions match those choices yet."); return; }
    PR = { list, i: 0, picks: {}, mode: o.mode || "study", label: o.label || (o.cert && o.cert !== "all" ? certName(o.cert) : "Mixed practice"), t0: Date.now() };
    CL.go("practice-run");
  };
  CL.route(/^practice$/, (view) => {
    const missed = CL.missedQids(); const weak = CL.weakDomains()[0];
    view.append(CL.head("Practice", "Questions with an explanation after every answer. Correct answers earn points, capped daily so cramming does not beat steady practice.", "practice"));
    const quick = (color, ico, title, sub, fn, dis) => h("button", { class: "card link stack", type: "button", onclick: fn, disabled: !!dis, style: "text-align:left" }, h("div", { class: "row", style: "gap:10px" }, tile(color, ico, "md"), h("strong", {}, title)), h("span", { class: "small muted" }, sub));
    view.append(h("div", { class: "grid" },
      quick("blue", "bolt", "Quick 10", "Ten questions from every track.", () => CL.startPractice({ cert: "all", n: 10 })),
      quick("pink", "target", `Missed questions (${missed.length})`, missed.length ? "Questions you have missed more often than you got right." : "Nothing missed yet. Keep going.", () => CL.startPractice({ qids: missed, n: Math.min(20, missed.length), label: "Missed questions" }), !missed.length),
      quick("orange", "flag", "Weakest domain", weak ? `${certName(weak.cert)}: ${weak.domain} (${weak.acc}%)` : "Answer a few questions first so there is a domain to find.", () => weak && CL.startPractice({ cert: weak.cert, domain: weak.domain, n: 10, label: weak.domain }), !weak),
      quick("indigo", "grid", "Subnetting sprint", "Ten fast subnet problems. Network, broadcast, host count and mask.", () => CL.go("sprint"))));
    // custom builder
    const certs = CL.data.catalog.filter((c) => qsFor(c.id).length);
    let cert = CL.ls.get("cl.pCert", certs[0] ? certs[0].id : "all"); if (!certs.some((c) => c.id === cert)) cert = certs[0] ? certs[0].id : "all";
    let dom = ""; let n = 10;
    const domSel = h("select", { "aria-label": "Domain" }); const certSel = h("select", { "aria-label": "Certification", onchange: () => { cert = certSel.value; CL.ls.set("cl.pCert", cert); fillDom(); } }, ...certs.map((c) => h("option", { value: c.id, selected: c.id === cert || null }, `${c.vendor} ${c.name} (${qsFor(c.id).length})`)));
    const fillDom = () => { const ds = [...new Set(qsFor(cert).map((q) => q.domain))]; domSel.replaceChildren(h("option", { value: "" }, "All domains"), ...ds.map((d) => h("option", { value: d }, d))); dom = ""; };
    domSel.addEventListener("change", () => { dom = domSel.value; }); fillDom();
    view.append(h("section", { class: "card stack" }, CL.cardHead("Build a set", "green", "list"), h("div", { class: "row" }, certSel, domSel, CL.segmented([[5, "5"], [10, "10"], [20, "20"]], n, (v) => { n = v; }, "Number of questions")), h("div", {}, h("button", { class: "btn primary", type: "button", onclick: () => CL.startPractice({ cert, domain: dom || null, n }) }, "Start"))));
    const st = CL.statsFor(); view.append(h("p", { class: "small muted" }, `${CL.data.questions.length} questions across ${certs.length} tracks. You have answered ${st.attempts}${st.attempts ? `, ${st.acc}% correct` : ""}.`));
  }, { section: "practice" });
  CL.route(/^practice-run$/, (view) => {
    if (!PR) { CL.go("practice"); return; }
    const q = PR.list[PR.i]; const picked = PR.picks[PR.i]; const reveal = picked != null;
    view.append(h("div", { class: "row between" }, h("span", { class: "eyebrow" }, PR.label), h("span", { class: "small muted" }, `${PR.i + 1} of ${PR.list.length}`)), h("div", { class: "progress-line" }, h("span", { style: `width:${Math.round((100 * PR.i) / PR.list.length)}%` })));
    view.append(h("h1", { class: "sr-only", style: "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)" }, "Practice question"));
    view.append(questionCard(q, { picked, reveal, onPick: (ci) => { if (PR.picks[PR.i] != null) return; PR.picks[PR.i] = ci; CL.recordAnswer(q, ci === q.a); CL.rerender(); } }));
    view.append(h("div", { class: "row between" }, h("a", { class: "btn", href: "#practice" }, "Stop"), reveal ? h("button", { class: "btn primary", type: "button", onclick: () => { if (PR.i + 1 < PR.list.length) { PR.i++; CL.rerender(); } else CL.go("practice-done"); } }, PR.i + 1 < PR.list.length ? "Next question" : "See results") : h("span", { class: "small muted kbd-hint" }, "Keys 1 to 4 pick an answer")));
    const onKey = (e) => { if (CL.typingInField()) return; if (!reveal && /^[1-6]$/.test(e.key) && +e.key <= q.c.length) { e.preventDefault(); PR.picks[PR.i] = +e.key - 1; CL.recordAnswer(q, +e.key - 1 === q.a); CL.rerender(); } else if (reveal && e.key === "Enter") { e.preventDefault(); if (PR.i + 1 < PR.list.length) { PR.i++; CL.rerender(); } else CL.go("practice-done"); } };
    document.addEventListener("keydown", onKey); return () => document.removeEventListener("keydown", onKey);
  }, { section: "practice" });
  CL.route(/^practice-done$/, (view) => {
    if (!PR) { CL.go("practice"); return; }
    const right = PR.list.filter((q, i) => PR.picks[i] === q.a).length; const pct = Math.round((100 * right) / PR.list.length);
    CL.state.sessions.push({ date: CL.todayKey(), n: PR.list.length, correct: right, label: PR.label }); if (CL.state.sessions.length > 100) CL.state.sessions.shift(); CL.save();
    view.append(CL.head("Practice results", `${PR.label}: ${right} of ${PR.list.length} correct.`, "practice"));
    view.append(h("section", { class: "card summary" }, CL.bigRing(pct, 110, "correct"), h("div", { class: "stack" }, h("p", { class: "muted" }, pct >= 85 ? "Strong. Move on to the next module or try a timed simulation." : pct >= 65 ? "Getting there. Read the explanations below for the ones you missed." : "Go back to the lessons for these domains, then try again tomorrow; the gap helps it stick."), h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: () => CL.startPractice({ qids: PR.list.map((q) => q.id), n: PR.list.length, label: PR.label }) }, "Same set again"), h("a", { class: "btn", href: "#practice" }, "Practice home")))));
    view.append(h("div", { class: "stack", style: "gap:12px" }, ...PR.list.map((q, i) => questionCard(q, { picked: PR.picks[i], reveal: true }))));
  }, { section: "practice" });

  // ---------- subnetting sprint ----------
  function subnetProblem() {
    const v4 = CL.net.v4; const len = [24, 25, 26, 27, 28, 29, 30, 23, 22, 20][Math.floor(Math.random() * 10)];
    const firsts = [10, 172, 192]; const a = firsts[Math.floor(Math.random() * 3)];
    const ip = ((a << 24) | ((a === 172 ? 16 + Math.floor(Math.random() * 16) : a === 192 ? 168 : Math.floor(Math.random() * 256)) << 16) | (Math.floor(Math.random() * 256) << 8) | (1 + Math.floor(Math.random() * 254))) >>> 0;
    const mask = v4.mask(len); const net = v4.net(ip, mask), bc = v4.bcast(ip, mask);
    const kinds = [
      { q: `What is the network address of ${v4.str(ip)}/${len}?`, a: v4.str(net) },
      { q: `What is the broadcast address of ${v4.str(ip)}/${len}?`, a: v4.str(bc) },
      { q: `How many usable host addresses are in a /${len}?`, a: String(len >= 31 ? (len === 31 ? 2 : 1) : 2 ** (32 - len) - 2) },
      { q: `Write /${len} as a dotted-decimal mask.`, a: v4.str(mask) },
      { q: `What is the last usable host in the subnet that contains ${v4.str(ip)}/${len}?`, a: v4.str(bc - 1) }
    ];
    return kinds[Math.floor(Math.random() * kinds.length)];
  }
  CL.route(/^sprint$/, (view) => {
    view.append(CL.head("Subnetting sprint", "Ten problems against the clock. Type the answer and press Enter. Speed comes from doing these every day, not from tricks.", "practice"));
    const box = h("div", { class: "card sprint stack" }); view.append(box);
    let k = 0, right = 0, t0 = null; const total = 10; let cur = subnetProblem();
    const input = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false", "aria-label": "Your answer", placeholder: "Answer" });
    const fb = h("div", { class: "small", "aria-live": "polite" }); const prob = h("div", { class: "prob" }); const cnt = h("span", { class: "small muted" });
    const draw = () => { prob.innerHTML = CL.inline(cur.q); cnt.textContent = `${k + 1} of ${total} · ${right} correct`; input.value = ""; input.focus(); };
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return; e.preventDefault(); if (!t0) t0 = Date.now();
      const ok = input.value.trim().replace(/\s+/g, "") === cur.a; if (ok) { right++; CL.state.sprint = (CL.state.sprint || 0) + 1; CL.award(2, "Subnet drill", "practice"); }
      fb.replaceChildren(h("span", { style: `color:var(${ok ? "--good" : "--bad"})` }, ok ? "Correct." : `The answer is ${cur.a}.`));
      k++; if (k >= total) { const secs = Math.round((Date.now() - t0) / 1000); box.replaceChildren(h("h2", {}, `${right} of ${total} in ${CL.fmtDuration(secs)}`), h("p", { class: "muted" }, right >= 9 ? "Exam speed. Keep it warm with one sprint a day." : "Write out the block sizes (128, 64, 32, 16, 8, 4) and run another sprint."), h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: () => CL.rerender() }, "Another sprint"), h("a", { class: "btn", href: "#practice" }, "Practice home"))); CL.save(); return; }
      cur = subnetProblem(); draw();
    });
    box.append(cnt, prob, input, fb, h("p", { class: "small muted" }, "Block size is 256 minus the interesting octet of the mask. Networks start at multiples of the block size.")); draw();
  }, { section: "practice" });

  // ---------- exam simulator ----------
  const MODES = [
    { id: "study", name: "Study mode", sub: "Untimed. See the answer after each question.", icon: "book", color: "blue" },
    { id: "quick", name: "Quick simulation", sub: "10 questions in 15 minutes, answers at the end.", icon: "bolt", color: "orange" },
    { id: "half", name: "Half length", sub: "Half the real count at the real pace.", icon: "timer", color: "purple" },
    { id: "full", name: "Full length", sub: "The real count and time limit, as far as the bank allows.", icon: "trophy", color: "green" }
  ];
  const EXAM_FACTS = { ccna: [100, 120], encor: [100, 120], netplus: [90, 90], secplus: [90, 90], "az-802": [50, 120], "md-102": [50, 100], aplus: [90, 90], serverplus: [90, 90] };
  function plan(cert, mode) {
    const pool = qsFor(cert); const [count, mins] = EXAM_FACTS[cert] || [60, 90]; const pace = (mins * 60) / count;
    if (mode === "quick") return { n: Math.min(10, pool.length), secs: Math.min(10, pool.length) * 90 };
    if (mode === "half") { const n = Math.min(Math.round(count / 2), pool.length); return { n, secs: Math.round(n * pace) }; }
    if (mode === "full") { const n = Math.min(count, pool.length); return { n, secs: Math.round(n * pace), full: n >= count }; }
    return { n: Math.min(20, pool.length), secs: 0 };
  }
  CL.examSetup = function (view, fixedCert) {
    const certs = CL.data.catalog.filter((c) => qsFor(c.id).length >= 5);
    let cert = fixedCert || CL.ls.get("cl.examCert", certs[0] ? certs[0].id : null); if (!certs.some((c) => c.id === cert)) cert = certs[0] && certs[0].id;
    const sel = fixedCert ? null : h("select", { "aria-label": "Certification", onchange: () => { cert = sel.value; CL.ls.set("cl.examCert", cert); drawModes(); drawHist(); } }, ...certs.map((c) => h("option", { value: c.id, selected: c.id === cert || null }, `${c.vendor} ${c.name} (${qsFor(c.id).length} questions)`)));
    const modes = h("div", { class: "mode-cards" }); const hist = h("div", {});
    function drawModes() { modes.replaceChildren(...MODES.map((md) => { const pl = plan(cert, md.id); return h("button", { class: "card link mode-card stack", type: "button", onclick: () => CL.startExam(cert, md.id), disabled: !pl.n }, h("div", { class: "row", style: "gap:10px" }, tile(md.color, md.icon, "md"), h("strong", {}, md.name)), h("span", { class: "small muted" }, md.sub), h("span", { class: "small" }, pl.secs ? `${pl.n} questions · ${CL.fmtDuration(pl.secs)}` : `${pl.n} questions · no timer`)); })); }
    function drawHist() {
      const list = CL.state.exams.filter((e) => e.cert === cert).slice(-10);
      if (!list.length) { hist.replaceChildren(h("p", { class: "small muted" }, "No simulations yet for this track.")); return; }
      const max = 100; const pts = list.map((e, i) => `${(i / Math.max(1, list.length - 1)) * 280 + 10},${70 - (e.pct / max) * 60}`).join(" ");
      hist.replaceChildren(h("div", { class: "trend", html: `<svg viewBox="0 0 300 80" role="img" aria-label="Scores of the last ${list.length} simulations"><line x1="10" x2="290" y1="${70 - 0.85 * 60}" y2="${70 - 0.85 * 60}" class="pass-line"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.5"/>${list.map((e, i) => `<circle cx="${(i / Math.max(1, list.length - 1)) * 280 + 10}" cy="${70 - (e.pct / max) * 60}" r="3.5" fill="currentColor"><title>${e.pct}% on ${e.date}</title></circle>`).join("")}</svg>` }),
        h("div", { class: "small muted" }, `Last: ${list[list.length - 1].pct}% · Best: ${Math.max(...list.map((e) => e.pct))}% · Dashed line: 85%, a safe target before booking.`));
    }
    if (!fixedCert) view.append(CL.head("Exam simulator", "Timed practice that feels like test day: a question palette, flags for review, no answers until you submit, and a domain-by-domain score report.", "exam"));
    view.append(h("section", { class: "card stack" }, CL.cardHead("Choose a mode", "green", "timer", sel), modes, h("p", { class: "small muted" }, "Vendors do not publish passing percentages for every exam, and real exams include labs and simulations this bank cannot reproduce. Treat 85% here as a readiness signal, not a promise.")));
    view.append(h("section", { class: "card stack" }, CL.cardHead("Your trend", "purple", "chart"), hist));
    drawModes(); drawHist();
    if (CL.ls.get("cl.examRun", null)) view.prepend(h("div", { class: "notice new" }, "You have an exam in progress. ", h("a", { href: "#exam-run" }, "Resume it")));
  };
  CL.route(/^exam$/, (view) => CL.examSetup(view), { section: "exam" });
  CL.startExam = function (cert, mode) {
    const pl = plan(cert, mode); const qs = CL.shuffle(qsFor(cert)).slice(0, pl.n);
    const run = { cert, mode, ids: qs.map((q) => q.id), picks: {}, flags: {}, i: 0, start: Date.now(), secs: pl.secs, full: !!pl.full };
    CL.ls.set("cl.examRun", run); CL.go("exam-run");
  };
  CL.route(/^exam-run$/, (view) => {
    const run = CL.ls.get("cl.examRun", null); if (!run) { CL.go("exam"); return; }
    const qs = run.ids.map((id) => CL.data.questions.find((q) => q.id === id)).filter(Boolean);
    const study = run.mode === "study"; const save = () => CL.ls.set("cl.examRun", run);
    const clockEl = h("span", { class: "clock" });
    const left = () => run.secs ? Math.max(0, run.secs - Math.floor((Date.now() - run.start) / 1000)) : null;
    const tick = () => { const l = left(); if (l == null) { clockEl.textContent = CL.clock((Date.now() - run.start) / 1000); return; } clockEl.textContent = CL.clock(l); clockEl.classList.toggle("low", l < 300); if (l <= 0) submit(true); };
    const palette = h("div", { class: "palette", role: "group", "aria-label": "Questions" });
    const qBox = h("div", {});
    function drawPalette() { palette.replaceChildren(...qs.map((q, i) => h("button", { type: "button", class: [run.picks[i] != null ? "answered" : "", run.flags[i] ? "flagged" : "", i === run.i ? "current" : "", study && run.picks[i] != null ? (run.picks[i] === q.a ? "right" : "wrong") : ""].join(" "), "aria-label": `Question ${i + 1}${run.picks[i] != null ? ", answered" : ""}${run.flags[i] ? ", flagged" : ""}`, onclick: () => { run.i = i; save(); draw(); } }, String(i + 1)))); }
    function draw() {
      const q = qs[run.i]; const picked = run.picks[run.i]; const reveal = study && picked != null;
      qBox.replaceChildren(h("div", { class: "row between" }, h("span", { class: "small muted" }, `Question ${run.i + 1} of ${qs.length}`), h("button", { class: "btn sm", type: "button", "aria-pressed": String(!!run.flags[run.i]), onclick: () => { run.flags[run.i] = !run.flags[run.i]; save(); draw(); } }, icon("flag"), run.flags[run.i] ? "Flagged" : "Flag for review")),
        questionCard(q, { picked, reveal, onPick: (ci) => { if (reveal) return; run.picks[run.i] = ci; save(); draw(); } }),
        h("div", { class: "row between" }, h("button", { class: "btn", type: "button", disabled: run.i === 0, onclick: () => { run.i--; save(); draw(); } }, icon("back"), "Previous"), run.i + 1 < qs.length ? h("button", { class: "btn primary", type: "button", onclick: () => { run.i++; save(); draw(); } }, "Next", icon("arrow")) : h("button", { class: "btn primary", type: "button", onclick: () => submit(false) }, "Submit exam")));
      drawPalette();
    }
    function submit(auto) {
      const go = () => { clearInterval(timer); finishExam(run, qs, auto); };
      if (auto) return go();
      const open = qs.length - Object.keys(run.picks).length; const flagged = Object.values(run.flags).filter(Boolean).length;
      CL.confirm("Submit the exam?", open || flagged ? `${open ? `${open} unanswered` : ""}${open && flagged ? " and " : ""}${flagged ? `${flagged} flagged` : ""}. Unanswered questions count as wrong.` : "Every question has an answer.", "Submit", go);
    }
    view.append(h("div", { class: "exam-bar card" }, h("strong", {}, `${certName(run.cert)} · ${MODES.find((m2) => m2.id === run.mode).name}`), h("span", { class: "spacer" }), icon("timer"), clockEl, h("button", { class: "btn sm", type: "button", onclick: () => submit(false) }, "Submit")), palette, qBox);
    view.prepend(h("h1", { style: "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)" }, "Exam in progress"));
    draw(); tick(); const timer = setInterval(tick, 1000);
    const onKey = (e) => { if (CL.typingInField() || document.querySelector(".modal-scrim")) return; const q = qs[run.i]; if (/^[1-6]$/.test(e.key) && +e.key <= q.c.length && !(study && run.picks[run.i] != null)) { run.picks[run.i] = +e.key - 1; save(); draw(); } else if (e.key === "ArrowRight" && run.i + 1 < qs.length) { run.i++; save(); draw(); } else if (e.key === "ArrowLeft" && run.i > 0) { run.i--; save(); draw(); } else if (e.key === "f" || e.key === "F") { run.flags[run.i] = !run.flags[run.i]; save(); draw(); } };
    document.addEventListener("keydown", onKey);
    return () => { clearInterval(timer); document.removeEventListener("keydown", onKey); };
  }, { section: "exam" });
  function finishExam(run, qs, auto) {
    const secs = Math.min(run.secs || Infinity, Math.round((Date.now() - run.start) / 1000)); let right = 0; const domains = {};
    qs.forEach((q, i) => { const ok = run.picks[i] === q.a; if (ok) right++; tally(q, ok); const d = (domains[q.domain] = domains[q.domain] || { c: 0, n: 0 }); d.n++; if (ok) d.c++; });
    const pct = qs.length ? Math.round((100 * right) / qs.length) : 0;
    const rec = { cert: run.cert, mode: run.mode === "study" ? "study" : "sim", kind: run.mode, n: qs.length, correct: right, pct, secs, date: CL.todayKey(), full: run.full && run.mode === "full", domains, auto: !!auto };
    CL.state.exams.push(rec); if (CL.state.exams.length > 200) CL.state.exams.shift();
    CL.award(right * 2, "Exam simulation", "exam"); CL.checkAwards(); CL.save();
    CL.ls.set("cl.examLast", { rec, ids: run.ids, picks: run.picks }); CL.ls.del("cl.examRun"); CL.go("exam-results");
  }
  CL.route(/^exam-results$/, (view) => {
    const last = CL.ls.get("cl.examLast", null); if (!last) { CL.go("exam"); return; }
    const { rec, ids, picks } = last; const qs = ids.map((id) => CL.data.questions.find((q) => q.id === id)).filter(Boolean);
    view.append(CL.head("Score report", `${certName(rec.cert)} · ${(MODES.find((m2) => m2.id === rec.kind) || { name: "Simulation" }).name} · ${CL.fmtDuration(rec.secs)}${rec.auto ? " · time ran out" : ""}`, "exam"));
    view.append(h("section", { class: "card summary" }, CL.bigRing(rec.pct, 120, `${rec.correct} of ${rec.n}`), h("div", { class: "stack" }, h("p", {}, rec.pct >= 85 ? "Ready range. Keep simulating every few days until the exam so it stays there." : rec.pct >= 70 ? "Close. The domain report below shows where the points went." : "Not yet. Work the weakest domain's lessons and labs, then try a quick simulation."), h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: () => CL.startExam(rec.cert, rec.kind) }, "Take another"), h("a", { class: "btn", href: "#exam" }, "Simulator home"), CL.pathForCert(rec.cert) ? h("a", { class: "btn", href: "#path-" + CL.pathForCert(rec.cert).id }, "Back to the path") : null))));
    view.append(h("section", { class: "card stack" }, CL.cardHead("By domain", "blue", "layers"), ...Object.entries(rec.domains).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n).map(([d, x]) => { const p2 = Math.round((100 * x.c) / x.n); return h("div", { class: "domain-row" }, h("span", {}, d), CL.meter(p2, `${x.c}/${x.n}`, p2 < 70 ? "warn" : "good")); })));
    view.append(h("section", { class: "stack", style: "gap:12px" }, h("h2", {}, "Review every question"), ...qs.map((q, i) => questionCard(q, { picked: picks[i] != null ? picks[i] : null, reveal: true }))));
  }, { section: "exam" });
})();
