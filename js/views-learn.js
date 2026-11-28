/* CustomTeQ Cert Lab: learning views. Paths, path pages, the lesson reader with Try it terminals, browser labs,
   the labs list, home lab guides, the free console and the Server Atlas tours inside the AZ-802 path. */
(function () {
  "use strict";
  const CL = window.CL; const { h, icon, tile } = CL;
  const PATH_RX = /^path-([a-z0-9]+)(?:-(labs|cards|exam|atlas))?$/;

  // ---------- all paths ----------
  CL.route(/^paths$/, (view) => {
    view.append(CL.head("Learning paths", "Each path is a sequence of short lessons in exam-domain order, with typed command labs that check your work, a flashcard deck on a review schedule, and a timed exam simulator.", "paths"));
    view.append(h("div", { class: "path-grid" }, ...CL.data.paths.map(CL.pathCard)));
    const others = CL.visibleCerts().filter((c) => !CL.pathForCert(c.id));
    view.append(h("section", { class: "stack", style: "gap:12px" }, h("h2", {}, "Other certification tracks"), h("p", { class: "small muted" }, "These tracks have exam facts, domains, a study plan and practice questions, without a full lesson path yet."),
      h("div", { class: "track-grid" }, ...others.map((c) => { const st = CL.statsFor((a) => a.cert === c.id); const s2 = CL.certStatus(c); return h("a", { href: "#cert-" + c.id, class: "card link track-card" }, h("div", { class: "top" }, CL.vendorTile(c.vendor, "md"), CL.ring(st.acc, 34, 3.6, st.attempts ? `${st.acc}% accuracy` : "Not started")), h("div", { class: "stack", style: "gap:3px" }, h("strong", {}, c.name), h("span", { class: "small muted mono" }, CL.shortCode(c))), h("div", { class: "foot" }, CL.pill(s2), h("span", { class: "small muted" }, st.attempts ? `${st.acc}% · ${st.attempts} answered` : "Not started"))); }))));
  }, { section: "paths" });

  // ---------- one path ----------
  function pathHero(p) {
    const pr = CL.pathProgress(p); const c = CL.certById(p.cert); const next = CL.nextItem(p);
    const cards = CL.dueCards(CL.cardsFor(p));
    return h("header", { class: "card path-hero" },
      h("div", { class: "row", style: "gap:16px;flex-wrap:nowrap;align-items:flex-start" }, tile(p.color, p.icon, "lg"),
        h("div", { class: "stack", style: "gap:4px;flex:1;min-width:0" }, h("span", { class: "eyebrow" }, `${p.vendor} · ${c ? c.code : ""}`), h("h1", {}, p.title), h("p", { class: "muted" }, p.intro)),
        CL.bigRing(pr.pct, 92, "complete")),
      h("div", { class: "stats" },
        h("div", { class: "stat-cell" }, h("b", {}, `${pr.lessonsDone}/${pr.lessonsTotal}`), h("span", {}, "lessons")),
        h("div", { class: "stat-cell" }, h("b", {}, `${pr.labsDone}/${pr.labsTotal}`), h("span", {}, "labs")),
        h("div", { class: "stat-cell" }, h("b", {}, String(cards.due.length)), h("span", {}, "cards due")),
        h("div", { class: "stat-cell" }, h("b", {}, `${p.hours || 40} h`), h("span", {}, "estimated"))),
      h("div", { class: "row" },
        next ? h("a", { class: "btn primary", href: "#" + CL.itemHref(next) }, icon("play"), pr.done ? "Continue" : "Start the path") : h("a", { class: "btn primary", href: "#certificate-" + p.id }, icon("award"), "View your certificate"),
        h("a", { class: "btn", href: "#review-" + p.id }, "Review cards"),
        h("a", { class: "btn", href: "#path-" + p.id + "-exam" }, "Exam simulator"),
        c ? h("a", { class: "btn", href: "#cert-" + c.id }, "Exam facts") : null));
  }
  CL.route(PATH_RX, (view, m) => {
    const p = CL.pathById(m[1]); if (!p) { view.append(CL.head("Path not found", "That learning path does not exist. Pick one from the list.", "paths"), h("a", { class: "btn", href: "#paths" }, "All paths")); return; }
    const tab = m[2] || "modules";
    view.append(pathHero(p));
    const labs = CL.labsFor(p.id); const cards = CL.cardsFor(p);
    const tabs = [[`path-${p.id}`, "Modules", p.modules.length], [`path-${p.id}-labs`, "Labs", labs.length], [`path-${p.id}-cards`, "Flashcards", cards.length], [`path-${p.id}-exam`, "Exam simulator"]];
    if (p.id === "az802" && CL.data.atlas) tabs.push([`path-${p.id}-atlas`, "Console atlas", CL.data.atlas.TOOLS.length]);
    view.append(CL.tabLinks(tabs, tab === "modules" ? `path-${p.id}` : `path-${p.id}-${tab}`, "Path sections"));
    if (tab === "modules") view.append(modulesList(p));
    else if (tab === "labs") view.append(labGrid(labs));
    else if (tab === "cards") view.append(deckPanel(p, cards));
    else if (tab === "exam") return CL.examSetup ? CL.examSetup(view, p.cert) : null;
    else if (tab === "atlas") view.append(atlasHome());
  }, { section: "paths" });

  function modulesList(p) {
    const next = CL.nextItem(p); const items = CL.index().items[p.id] || [];
    return h("div", { class: "stack", style: "gap:10px" }, ...p.modules.map((mod, i) => {
      const mp = CL.moduleProgress(p, mod); const open = next ? next.module === mod : i === 0;
      const rows = items.filter((it) => it.module === mod).map((it) => {
        const done = CL.itemDone(it); const isLab = it.kind === "lab"; const lab = isLab ? CL.labById(it.id) : null; const l = isLab ? null : p.lessons[it.id];
        const part = isLab && !done && CL.state.labs[it.id] && Object.keys(CL.state.labs[it.id].tasks || {}).length;
        return h("a", { class: "item-row", href: "#" + CL.itemHref(it) }, h("span", { class: "dot" + (done ? " done" : part ? " part" : ""), "aria-label": done ? "Done" : "Not done" }, done ? icon("tick") : null),
          icon(isLab ? "terminal" : "book"), h("span", { class: "grow" }, isLab ? (lab ? lab.title : it.id) : l.title), h("span", { class: "meta" }, isLab ? `Lab · ${lab ? lab.mins : 20} min` : `${l.mins || 6} min`));
      });
      return h("details", { class: "card module", open: open || null },
        h("summary", {}, h("span", { class: "mod-num" + (mp.pct === 100 ? " done" : "") }, mp.pct === 100 ? icon("tick") : String(i + 1)),
          h("div", { class: "stack", style: "gap:3px;min-width:0;flex:1" }, h("strong", {}, mod.title), h("span", { class: "small muted" }, `${mod.domain} · ${mp.done} of ${mp.total} done`), mod.summary ? h("span", { class: "small muted" }, mod.summary) : null), icon("chevron", "chev")),
        h("div", { class: "rows" }, ...rows));
    }));
  }
  function labCard(l) {
    const st = CL.state.labs[l.id]; const done = st && st.done; const p = CL.pathById(l.path);
    return h("a", { href: "#lab-" + l.id, class: "card link lab-card" },
      h("div", { class: "thumb" }, tile(done ? "green" : (p ? p.color : "teal"), done ? "check" : "terminal", "md"), h("span", { class: "small muted" }, p ? p.short : "")),
      h("div", { class: "body" }, h("strong", {}, l.title), h("span", { class: "small muted" }, l.summary)),
      h("div", { class: "foot" }, h("span", { class: "small muted" }, `${l.level || "Core"} · ${l.mins || 20} min · ${l.tasks.reduce((a, t) => a + (t.pts || 10), 0) + 25} pts`), done ? h("span", { class: "pill current" }, st.best ? "Best " + CL.fmtDuration(st.best) : "Done") : st && Object.keys(st.tasks || {}).length ? h("span", { class: "pill retiring" }, "Started") : null));
  }
  function labGrid(labs) { return labs.length ? h("div", { class: "lab-grid" }, ...labs.map(labCard)) : CL.empty("No labs in this path yet."); }
  function deckPanel(p, cards) {
    const d = CL.dueCards(cards); const learned = cards.filter((c) => CL.state.cards[c.id]).length;
    const list = h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, h("th", {}, "Front"), h("th", {}, "Back"), h("th", {}, "Next review"))), h("tbody", {}, ...cards.map((c) => { const s = CL.state.cards[c.id]; return h("tr", {}, h("td", {}, c.front), h("td", { class: "small" }, c.back), h("td", { class: "small muted nowrap" }, s ? (s.due <= CL.todayKey() ? "Due now" : CL.fmtDate(s.due)) : "New")); }))));
    return h("div", { class: "stack", style: "gap:14px" },
      h("section", { class: "card summary" }, CL.bigRing(cards.length ? Math.round((100 * learned) / cards.length) : 0, 100, "learned"),
        h("div", { class: "summary-stats" }, CL.miniStat(String(d.due.length), "Due for review", "pink", "cards"), CL.miniStat(String(d.fresh.length), "New cards today", "blue", "plus"), CL.miniStat(String(cards.length), "Cards in the deck", "gray", "layers")),
        h("div", { class: "summary-actions" }, h("a", { class: "btn primary", href: "#review-" + p.id }, d.due.length + d.fresh.length ? `Start review (${d.due.length + d.fresh.length})` : "Nothing due: study ahead"), h("span", { class: "small muted" }, "Rate each card Again, Hard, Good or Easy. The schedule spaces each card out so you see it just before you would forget it."))),
      h("details", { class: "card" }, h("summary", { style: "cursor:pointer;font-weight:600" }, `Browse all ${cards.length} cards`), list));
  }

  // ---------- lesson reader ----------
  CL.route(/^lesson-(.+)$/, (view, m) => {
    const ref = CL.lessonRef(m[1]); if (!ref) { view.append(CL.head("Lesson not found", "That lesson moved or never existed.", "paths"), h("a", { class: "btn", href: "#paths" }, "All paths")); return; }
    const { l, path: p, module: mod } = ref; const id = m[1];
    const items = CL.index().items[p.id]; const pos = items.findIndex((it) => it.kind === "lesson" && it.id === id);
    const prev = items[pos - 1], next = items[pos + 1]; const done = !!CL.state.lessons[id];
    view.classList.add("wide");
    const terms = [];
    const main = h("article", { class: "stack", style: "gap:16px;min-width:0" },
      h("header", { class: "view-head" }, h("span", { class: "eyebrow" }, `${p.short} · Module ${p.modules.indexOf(mod) + 1}: ${mod.title}`), h("h1", {}, l.title), h("div", { class: "row small muted", style: "gap:14px" }, h("span", { class: "icon-text" }, icon("timer"), `${l.mins || 6} min`), h("span", { class: "icon-text" }, icon("layers"), l.domain || mod.domain), done ? h("span", { class: "pill current" }, "Completed") : null)));
    // [[try:id]] embeds a terminal exercise; [[drill:id]] embeds an identification drill (pick the tool, part or cause).
    const parts = String(l.body || "").split(/^\[\[(try|drill):([\w-]+)\]\]\s*$/m);
    for (let i = 0; i < parts.length; i += 3) {
      if (parts[i].trim()) main.append(CL.mdEl(parts[i]));
      if (i + 2 >= parts.length) break;
      const kind = parts[i + 1], key = parts[i + 2];
      if (kind === "try") { const t = (l.tries || {})[key]; if (t) main.append(tryBlock(id, key, t, terms)); }
      else { const d = (l.drills || {})[key]; if (d) main.append(CL.drillBlock(id, key, d)); }
    }
    if (l.quiz && l.quiz.length) main.append(quickCheck(id, l.quiz));
    const finishBtn = h("button", { class: "btn primary", type: "button", onclick: () => { const first = CL.lessonDone(id); if (first) CL.toast("Lesson complete · +10 points"); if (next) CL.go(CL.itemHref(next)); else CL.go("path-" + p.id); } }, done ? (next ? "Next" : "Back to the path") : next ? "Finish and continue" : "Finish the path");
    main.append(h("footer", { class: "lesson-foot" }, prev ? h("a", { class: "btn", href: "#" + CL.itemHref(prev) }, icon("back"), "Previous") : h("a", { class: "btn", href: "#path-" + p.id }, icon("back"), "Path"), h("span", { class: "spacer" }), next ? h("span", { class: "small muted", style: "max-width:30ch;text-align:right" }, `Next: ${CL.itemTitle(next)}`) : null, finishBtn));
    const side = h("aside", { class: "lesson-side card", "aria-label": "Module outline" }, h("strong", {}, mod.title), h("div", { class: "rows" }, ...items.filter((it) => it.module === mod).map((it) => h("a", { class: "item-row" + (it.id === id ? " active" : ""), href: "#" + CL.itemHref(it), "aria-current": it.id === id ? "page" : null }, h("span", { class: "dot" + (CL.itemDone(it) ? " done" : "") }, CL.itemDone(it) ? icon("tick") : null), h("span", { class: "grow" }, CL.itemTitle(it)), it.kind === "lab" ? icon("terminal") : null))),
      CL.meter(CL.moduleProgress(p, mod).pct, `${CL.moduleProgress(p, mod).done} of ${CL.moduleProgress(p, mod).total}`), h("a", { class: "small", href: "#path-" + p.id }, "All modules"));
    view.append(h("div", { class: "lesson-wrap" }, main, side));
    return () => terms.forEach((t) => t && t.destroy());
  }, { section: "paths" });

  // Identification drill: one round at a time, each with a prompt, an optional picture and choices that may be pictures
  // (keys of CL.art). A wrong pick explains and lets the learner try again; finishing every round completes the drill.
  CL.drillBlock = function (lessonId, did, d) {
    const key = lessonId + ":" + did; let done = !!CL.state.tries[key]; let r = 0; let misses = 0;
    const dot = h("span", { class: "dot" + (done ? " done" : "") }, done ? icon("tick") : icon("target"));
    const status = h("span", { class: "small muted", style: "margin-left:auto" }, done ? "Done" : `${d.rounds.length} rounds`);
    const box = h("div", { class: "tryit drill" + (done ? " done" : ""), "data-drill": key }, h("div", { class: "goal" }, dot, h("div", { class: "stack", style: "gap:2px;min-width:0" }, h("strong", {}, d.title || "Identify it"), h("span", {}, d.goal)), status));
    const stage = h("div", { class: "drill-stage stack" }); box.append(stage);
    const art = (k) => (CL.art || {})[k];
    function show() {
      if (r >= d.rounds.length) {
        if (!done) { done = true; CL.tryDone(key) && CL.toast("Drill complete · +5 points"); box.classList.add("done"); dot.classList.add("done"); dot.replaceChildren(icon("tick")); status.textContent = "Done"; }
        stage.replaceChildren(h("p", { class: "small" }, `All ${d.rounds.length} rounds done${misses ? `, with ${misses} wrong pick${misses === 1 ? "" : "s"} on the way` : " on the first try"}.`), h("div", {}, h("button", { class: "btn sm", type: "button", onclick: () => { r = 0; misses = 0; show(); } }, icon("refresh"), "Run it again")));
        return;
      }
      const q = d.rounds[r]; const why = h("div", { class: "explain", hidden: true });
      const pic = q.art && art(q.art) ? h("div", { class: "drill-art", role: "img", "aria-label": q.alt || "Picture for this round", html: art(q.art).svg }) : null;
      const pictureChoices = q.c.every((c) => art(c));
      const choices = h("div", { class: "choices" + (pictureChoices ? " drill-pics" : "") }, ...q.c.map((c, ci) => {
        const a = art(c);
        return h("button", { class: "choice", type: "button", "data-ci": String(ci), onclick: (e) => pick(ci, e.currentTarget) }, pictureChoices ? h("span", { class: "pic", html: a.svg, "aria-hidden": "true" }) : h("span", { class: "letter" }, "ABCDEF"[ci]), h("span", {}, a ? a.name : c));
      }));
      function pick(ci, btn) {
        if (ci === q.a) { [...choices.children].forEach((b) => (b.disabled = true)); btn.classList.add("correct"); why.hidden = false; why.replaceChildren(h("strong", {}, "Right. "), h("span", { html: CL.inline(q.why || "") }), " ", h("button", { class: "btn sm primary", type: "button", onclick: () => { r++; show(); } }, r + 1 < d.rounds.length ? "Next round" : "Finish")); }
        else { misses++; btn.classList.add("wrong"); btn.disabled = true; why.hidden = false; why.replaceChildren(h("strong", {}, "Not that one. "), h("span", { html: CL.inline(q.hint || "Look again at the clue and try another choice.") })); }
      }
      stage.replaceChildren(h("div", { class: "small muted" }, `Round ${r + 1} of ${d.rounds.length}`), pic, h("div", { class: "q", html: CL.inline(q.q) }), choices, why);
    }
    show();
    return box;
  };

  function tryBlock(lessonId, tid, t, terms) {
    const key = lessonId + ":" + tid; let done = !!CL.state.tries[key];
    const dot = h("span", { class: "dot" + (done ? " done" : "") }, done ? icon("tick") : icon("terminal"));
    const status = h("span", { class: "small muted", style: "margin-left:auto" }, done ? "Done" : "");
    const box = h("div", { class: "tryit" + (done ? " done" : "") }, h("div", { class: "goal" }, dot, h("div", { class: "stack", style: "gap:2px;min-width:0" }, h("strong", {}, "Try it"), h("span", {}, t.goal)), status));
    const body = h("div", {}); box.append(body);
    const hintBox = h("div", { class: "small", hidden: true }); const solBox = h("div", { hidden: true });
    const startBtn = h("button", { class: "btn sm primary", type: "button", onclick: start }, icon("terminal"), "Open the terminal");
    body.append(h("div", { class: "row" }, startBtn, h("span", { class: "small muted" }, t.note || "A simulated device opens right here. Nothing you type leaves your browser.")));
    function start() {
      const L = new CL.net.Lab(t.net || {}); const r = t.devices(L, CL.engines) || {}; const history = [];
      let checking = false;
      const check = () => { if (done || checking) return; checking = true; let ok = false; try { ok = !!t.check({ lab: L, history, last: history[history.length - 1], dev: (n) => L.dev(n) }); } catch (e) { console.warn(e); } checking = false; if (ok) { done = true; CL.tryDone(key) && CL.toast("Try it complete · +5 points"); box.classList.add("done"); dot.classList.add("done"); dot.replaceChildren(icon("tick")); status.textContent = "Done"; term.say("Goal reached. Nice work.", "ok"); } };
      const term = CL.Term({ lab: L, devices: r.devices, start: r.start, mini: true, onResult: (dev, line, res) => { history.push({ dev, line, canon: res.canon || "", res }); check(); } });
      terms.push(term); L.onChange(() => setTimeout(check, 0));
      const tools = h("div", { class: "row" },
        t.hint ? h("button", { class: "btn sm", type: "button", onclick: () => { hintBox.hidden = false; hintBox.replaceChildren(CL.mdEl("!tip: " + t.hint)); } }, icon("bulb"), "Hint") : null,
        t.solution ? h("button", { class: "btn sm", type: "button", onclick: () => { solBox.hidden = false; const lines = [].concat(t.solution); solBox.replaceChildren(h("pre", { class: "code" }, lines.join("\n")), h("div", { class: "row" }, h("button", { class: "btn sm", type: "button", onclick: () => term.fill(lines[0]) }, "Put the first line in the terminal"))); CL.addCopyButtons(solBox); } }, icon("eye"), "Show the answer") : null,
        h("button", { class: "btn sm", type: "button", onclick: () => { term.destroy(); body.replaceChildren(); start(); } }, icon("refresh"), "Reset"));
      body.replaceChildren(term.el, tools, hintBox, solBox); setTimeout(() => term.focus(), 30);
    }
    return box;
  }
  function quickCheck(lessonId, quiz) {
    const wrap = h("section", { class: "quick-check card stack" }, CL.cardHead("Quick check", "orange", "check", h("span", { class: "small muted" }, `${quiz.length} question${quiz.length === 1 ? "" : "s"}`)));
    quiz.forEach((q, qi) => {
      const key = `${lessonId}:q${qi}`; const prior = CL.state.quizzes[key];
      const explain = h("div", { class: "explain", hidden: true });
      const choices = h("div", { class: "choices" }, ...q.c.map((c, ci) => h("button", { class: "choice", type: "button", onclick: (e) => pick(ci, e.currentTarget) }, h("span", { class: "letter" }, "ABCDEF"[ci]), h("span", {}, c))));
      function pick(ci) { const ok = ci === q.a; [...choices.children].forEach((b, i) => { b.disabled = true; if (i === q.a) b.classList.add("correct"); else if (i === ci) b.classList.add("wrong"); }); explain.hidden = false; explain.replaceChildren(h("strong", {}, ok ? "Correct. " : "Not quite. "), CL.inline ? h("span", { html: CL.inline(q.why || "") }) : q.why); CL.quizDone(key, ok); }
      wrap.append(h("div", { class: "stack", style: "gap:8px" }, h("div", { class: "q" }, h("span", { html: CL.inline(q.q) }), prior ? h("span", { class: "pill current", style: "margin-left:8px" }, "Answered") : null), choices, explain));
    });
    return wrap;
  }

  // ---------- browser lab ----------
  CL.route(/^lab-(.+)$/, (view, m) => {
    const lab = CL.labById(m[1]); if (!lab) { view.append(CL.head("Lab not found", "That lab does not exist.", "labs"), h("a", { class: "btn", href: "#labs" }, "All labs")); return; }
    const p = CL.pathById(lab.path); const st = CL.labState(lab.id); view.classList.add("wide");
    const L = new CL.net.Lab(lab.net || {}); const built = lab.build(L, CL.engines) || {};
    const history = []; const live = lab.tasks.map(() => false); let t0 = null, finished = false, hints = false;
    const clock = h("span", { class: "clock" }, "0:00");
    const totalPts = lab.tasks.reduce((a, t) => a + (t.pts || 10), 0) + 25;
    view.append(h("header", { class: "view-head" },
      h("span", { class: "eyebrow" }, `${p ? p.short + " lab" : "Lab"} · ${lab.level || "Core"} · about ${lab.mins || 20} minutes`),
      h("div", { class: "title-row" }, tile(p ? p.color : "teal", "terminal", "lg"), h("h1", {}, lab.title)),
      h("div", { class: "row small muted", style: "gap:14px" }, h("span", { class: "icon-text" }, icon("timer"), clock), h("span", { class: "icon-text" }, icon("star"), `${totalPts} points available`), st.done ? h("span", { class: "pill current" }, `Completed before${st.best ? ", best " + CL.fmtDuration(st.best) : ""}`) : null,
        h("button", { class: "btn sm", type: "button", onclick: () => CL.confirm("Reset this lab?", "Every device goes back to its starting configuration. Points you already earned stay earned.", "Reset", () => CL.rerender()) }, icon("refresh"), "Reset lab"))));
    const events = h("div", { class: "events", "aria-live": "polite" });
    const rows = lab.tasks.map((t, i) => {
      const dotEl = h("span", { class: "dot" }); const hintEl = h("div", { class: "hint", hidden: true });
      const row = h("div", { class: "task" }, dotEl, h("div", { class: "stack", style: "gap:6px;min-width:0;flex:1" }, h("div", { class: "t", html: CL.inline(t.t) }), hintEl,
        h("div", { class: "acts" }, t.hint ? h("button", { class: "btn sm", type: "button", onclick: () => { hints = true; st.hints = (st.hints || 0) + 1; CL.save(); hintEl.hidden = false; hintEl.replaceChildren(h("span", { html: CL.inline(t.hint) })); } }, icon("bulb"), "Hint") : null,
          t.solution ? h("button", { class: "btn sm", type: "button", onclick: () => { hints = true; hintEl.hidden = false; const pre = h("pre", { class: "code" }, [].concat(t.solution).join("\n")); hintEl.replaceChildren(pre); CL.addCopyButtons(hintEl); } }, icon("eye"), "Solution") : null,
          h("span", { class: "pts" }, `+${t.pts || 10}`))));
      return { row, dotEl };
    });
    const progress = h("div", {}, CL.meter(0, `0 of ${lab.tasks.length} tasks`));
    const side = h("aside", { class: "lab-side stack" },
      h("section", { class: "card stack" }, CL.cardHead("The situation", "blue", "info"), CL.mdEl(lab.scenario || lab.summary || "")),
      h("section", { class: "card stack" }, CL.cardHead("Tasks", "green", "list"), progress, h("div", { class: "tasks" }, ...rows.map((r) => r.row)), h("p", { class: "small muted" }, "Tasks check themselves as you type. Do them in any order. Hints cost nothing, but a run without them earns the No hints needed award.")),
      h("section", { class: "card stack" }, CL.cardHead("Activity", "gray", "bolt"), events));
    let term;
    const topoBox = h("div", {});
    const drawTopo = () => topoBox.replaceChildren(CL.topology(L, { w: lab.w || 640, h: lab.h || 300, onPick: (d) => term && term.select(d) }));
    const ctx = { lab: L, history, dev: (n) => L.dev(n) };
    const doneBox = h("div", {});
    function evaluate() {
      lab.tasks.forEach((t, i) => {
        if (live[i]) return; let ok = false; try { ok = !!t.check(L, ctx); } catch (e) { console.warn("check", lab.id, i, e); }
        if (!ok) return; live[i] = true; rows[i].row.classList.add("done"); rows[i].dotEl.replaceChildren(icon("tick"));
        const fresh = CL.labTaskDone(lab.id, i, t.pts || 10);
        events.prepend(h("div", { class: "small" }, h("strong", {}, `Task ${i + 1} complete`), fresh ? ` · +${t.pts || 10} points` : " · already earned"));
        if (fresh) CL.toast(`Task ${i + 1} complete · +${t.pts || 10}`);
      });
      const n = live.filter(Boolean).length; progress.replaceChildren(CL.meter(Math.round((100 * n) / lab.tasks.length), `${n} of ${lab.tasks.length} tasks`));
      if (n === lab.tasks.length && !finished) finish();
    }
    function finish() {
      finished = true; const secs = t0 ? Math.round((Date.now() - t0) / 1000) : 0; st.cleanRun = st.cleanRun || !hints;
      const first = CL.labFinished(lab.id, secs); if (first) setTimeout(() => CL.toast("Lab complete · +25 points"), 1200);
      const sib = p ? CL.labsFor(p.id) : []; const nextLab = sib[sib.indexOf(lab) + 1];
      const nextItem = p ? CL.nextItem(p) : null;
      doneBox.replaceChildren(h("section", { class: "card lab-complete stack" }, CL.cardHead("Lab complete", "green", "trophy", h("span", { class: "small muted" }, `${CL.fmtDuration(secs)}${hints ? " · hints used" : " · no hints"}`)),
        lab.debrief ? CL.mdEl(lab.debrief) : null,
        h("div", { class: "row" }, nextItem ? h("a", { class: "btn primary", href: "#" + CL.itemHref(nextItem) }, "Continue the path") : null, nextLab ? h("a", { class: "btn", href: "#lab-" + nextLab.id }, "Next lab") : null, h("button", { class: "btn", type: "button", onclick: () => CL.rerender() }, "Run it again"))));
      doneBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    term = CL.Term({ lab: L, devices: built.devices, start: built.start, onResult: (dev, line, res) => { if (!t0 && line) t0 = Date.now(); history.push({ dev, line, canon: res.canon || "", res }); evaluate(); } });
    let pend = null; L.onChange((kind) => { if (kind === "log") return; clearTimeout(pend); pend = setTimeout(() => { drawTopo(); evaluate(); }, 120); });
    drawTopo();
    const mainCol = h("div", { class: "lab-main stack" }, h("section", { class: "card", style: "padding:10px" }, topoBox, h("p", { class: "small muted", style: "margin:6px 4px 0" }, "Tap a device to open its terminal. Green links are up.")), term.el, doneBox);
    view.append(h("div", { class: "lab-layout" }, side, mainCol));
    const timer = setInterval(() => { if (t0 && !finished) clock.textContent = CL.clock((Date.now() - t0) / 1000); }, 1000);
    evaluate();
    return () => { clearInterval(timer); term.destroy(); };
  }, { section: "labs" });

  // ---------- labs list ----------
  CL.route(/^labs$/, (view) => {
    view.append(CL.head("Labs", "Hands-on work in simulated Cisco, Windows and Linux devices. Type real commands; each task checks itself. Every lab resets in one click.", "labs"));
    let f = CL.ls.get("cl.labFilter", "all"); if (f !== "all" && !CL.pathById(f)) f = "all";
    const grid = h("div", { class: "lab-grid" });
    const draw = () => { grid.replaceChildren(...CL.data.labs.filter((l) => f === "all" || l.path === f).map(labCard)); };
    const chips = h("div", { class: "chips", role: "group", "aria-label": "Filter labs by path" }, ...[["all", "All"]].concat(CL.data.paths.map((p) => [p.id, p.short])).map(([v, t]) => h("button", { class: "chip", type: "button", "aria-pressed": String(v === f), onclick: (e) => { f = v; CL.ls.set("cl.labFilter", v); [...e.currentTarget.parentElement.children].forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); draw(); } }, t)));
    const doneN = CL.data.labs.filter((l) => CL.state.labs[l.id] && CL.state.labs[l.id].done).length;
    view.append(h("div", { class: "row between" }, chips, h("span", { class: "small muted" }, `${doneN} of ${CL.data.labs.length} complete`)), grid);
    view.append(h("div", { class: "grid two" },
      h("a", { class: "card link stack", href: "#sandbox" }, CL.cardHead("Free console", "gray", "grid"), h("p", { class: "small muted" }, "A blank network with a router, two switches, Windows Server, a Windows client and a Linux automation host. No tasks, no score.")),
      h("a", { class: "card link stack", href: "#guides" }, CL.cardHead("Home lab guides", "orange", "flask"), h("p", { class: "small muted" }, "Step-by-step builds for your own Hyper-V lab, Packet Tracer or a trial tenant, with cleanup steps."))));
    draw();
  }, { section: "labs" });

  // ---------- home lab guides ----------
  const AREA_TILE = { "Lab foundation": ["gray", "layers"], "Active Directory": ["indigo", "users"], "Domain joins": ["blue", "link"], "Imaging and deployment": ["purple", "disk"], "Printer policies": ["orange", "printer"], "Troubleshooting": ["red", "wrench"], "Networking": ["teal", "network"], "Device management": ["green", "device"], "Cloud": ["blue", "cloud"] };
  CL.route(/^guides$/, (view) => {
    view.append(CL.head("Home lab guides", "Build the real thing on your own hardware or a free trial. Each guide lists the certifications it supports, the time it takes, and how to clean up.", "labs"));
    view.append(h("section", { class: "card stack" }, CL.cardHead("Ground rules", "red", "flag"), h("ul", { style: "margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px" }, ...(CL.data.guideRules || []).map((r) => h("li", {}, r)))));
    view.append(h("div", { class: "stack", style: "gap:12px" }, ...(CL.data.guides || []).map((g) => {
      const [color, ico] = AREA_TILE[g.area] || ["gray", "flask"];
      const steps = h("div", { class: "steps" }, ...g.steps.map((s) => { const body = h("div", { class: "stack", style: "gap:4px" }, h("span", { class: "kind" }, { do: "Do", cmd: "Command", check: "Verify", cleanup: "Clean up" }[s.k] || s.k)); if (s.k === "cmd") { const pre = h("pre", { class: "cmd" }, s.t); pre.append(h("button", { class: "copy", type: "button", onclick: (e) => CL.copyText(s.t, e.currentTarget) }, "Copy")); body.append(pre); } else body.append(h("div", {}, s.t)); if (s.note) body.append(h("div", { class: "note" }, s.note)); return h("div", { class: "step " + s.k }, body); }));
      return h("details", { class: "card lab" }, h("summary", {}, tile(color, ico, "md"), h("div", { class: "stack" }, h("div", { class: "row", style: "gap:8px" }, h("span", { class: "small muted" }, `${g.area} · ${g.time}`), ...(g.certs || []).map((cid) => CL.certById(cid) ? h("span", { class: "tag" }, CL.shortCode(CL.certById(cid)).split(" ")[0]) : null)), h("h3", {}, g.title), h("p", { class: "small muted" }, g.goal)), icon("chevron", "chev")), steps);
    })));
  }, { section: "labs" });

  // ---------- free console ----------
  CL.buildSandbox = function (L, E) {
    const ios = E.ios, win = E.win, lx = E.linux;
    L.add(ios.create({ name: "R1", kind: "router", x: 320, y: 60 }));
    L.add(ios.create({ name: "SW1", kind: "switch", x: 200, y: 160 }));
    L.add(ios.create({ name: "SW2", kind: "switch", x: 440, y: 160 }));
    L.add({ name: "ISP", engine: "cloud", type: "cloud", x: 560, y: 60, cfg: { ports: [{ port: "eth0", ip: CL.net.v4.parse("203.0.113.1"), mask: CL.net.v4.parse("255.255.255.252"), mac: CL.net.macFor("isp") }], hosted: [{ ip: CL.net.v4.parse("8.8.8.8"), dns: true, dnsName: "dns.public.example", udp: [53], tcp: [53] }, { ip: CL.net.v4.parse("93.184.215.14"), tcp: [80, 443] }] } });
    L.add(win.create({ name: "SRV1", type: "server", nics: [{ ip: "10.0.10.5", mask: "255.255.255.0", gw: "10.0.10.1", dns: ["10.0.10.5"] }], x: 120, y: 260 }));
    L.add(win.create({ name: "PC1", nics: [{}], x: 380, y: 260 }));
    L.add(lx.create({ name: "AUTO", hostname: "automation", nics: [{ ip: "10.0.10.20", mask: "255.255.255.0", gw: "10.0.10.1", dns: ["10.0.10.5"] }], x: 520, y: 260 }));
    L.link({ dev: "R1", port: "GigabitEthernet0/0/0" }, { dev: "ISP", port: "eth0" });
    L.link({ dev: "R1", port: "GigabitEthernet0/0/1" }, { dev: "SW1", port: "GigabitEthernet1/0/24" });
    L.link({ dev: "SW1", port: "GigabitEthernet1/1/1" }, { dev: "SW2", port: "GigabitEthernet1/1/1" });
    L.link({ dev: "SW1", port: "GigabitEthernet1/0/1" }, { dev: "SRV1", port: "eth0" });
    L.link({ dev: "SW2", port: "GigabitEthernet1/0/1" }, { dev: "PC1", port: "eth0" });
    L.link({ dev: "SW2", port: "GigabitEthernet1/0/2" }, { dev: "AUTO", port: "eth0" });
    return { start: "R1" };
  };
  CL.route(/^sandbox$/, (view) => {
    view.classList.add("wide");
    view.append(CL.head("Free console", "Everything is wired and nothing is configured. The router has no addresses, the switches are factory default, the server has no roles and the client is waiting for DHCP. Nothing here is saved when you leave.", "sandbox"));
    const L = new CL.net.Lab({ publicNet: { dns: { "www.example.org": [{ type: "A", data: "93.184.215.14" }], "example.org": [{ type: "A", data: "93.184.215.14" }] } } });
    const r = CL.buildSandbox(L, CL.engines); let term;
    const topoBox = h("div", {}); const draw = () => topoBox.replaceChildren(CL.topology(L, { w: 640, h: 310, onPick: (d) => term.select(d) }));
    term = CL.Term({ lab: L, start: r.start }); let pend; L.onChange((k) => { if (k === "log") return; clearTimeout(pend); pend = setTimeout(draw, 120); }); draw();
    const ideas = ["Give R1 an address on Gi0/0/1 (10.0.10.1/24) and no shutdown it, then ping SRV1 from R1.", "Install the DHCP role on SRV1, authorize it, add a scope for 10.0.10.100 to 199, then run ipconfig /renew on PC1.", "Promote SRV1 to a domain controller with Install-ADDSForest and join PC1 to the domain.", "Configure SSH on SW1 (hostname, domain, user, RSA keys, vty), give it an SVI and ssh to it from AUTO.", "Add a default route and PAT on R1 (outside 203.0.113.2/30) and curl http://93.184.215.14 from AUTO."];
    view.append(h("div", { class: "lab-layout" }, h("aside", { class: "lab-side stack" }, h("section", { class: "card stack" }, CL.cardHead("Ideas to try", "orange", "bulb"), h("ol", { class: "steps-list" }, ...ideas.map((x) => h("li", {}, x)))), h("section", { class: "card stack" }, CL.cardHead("Reset", "gray", "refresh"), h("p", { class: "small muted" }, "Start over with a blank network."), h("div", {}, h("button", { class: "btn sm", type: "button", onclick: () => CL.rerender() }, "Reset the console")))),
      h("div", { class: "lab-main stack" }, h("section", { class: "card", style: "padding:10px" }, topoBox), term.el)));
    return () => term.destroy();
  }, { section: "sandbox" });

  // ---------- Server Atlas (inside the AZ-802 path) ----------
  const RISK = { safe: "safe", care: "care", danger: "danger" };
  function atlasHome() {
    const A = CL.data.atlas; const wrap = h("div", { class: "stack", style: "gap:16px" });
    wrap.append(h("section", { class: "card stack" }, CL.cardHead("The consoles behind the exam", "indigo", "server"), h("p", { class: "muted" }, "AZ-802 expects you to know where things live, not only the PowerShell. This atlas walks through every console an administrator opens, what each one changes, and what it looks like when it goes wrong. Each tool lists how risky it is to click around in.")));
    wrap.append(h("section", { class: "stack", style: "gap:10px" }, h("h2", {}, "Guided console tours"), h("div", { class: "atlas-grid" }, ...Object.values(A.PAGES).map((pg) => h("a", { class: "card link tool-card", href: "#tour-" + pg.route }, h("span", { class: "eyebrow" }, pg.eyebrow), h("strong", {}, pg.title), h("span", { class: "small muted" }, pg.lede.slice(0, 150) + (pg.lede.length > 150 ? "…" : "")))))));
    if (A.SM) wrap.append(h("details", { class: "card" }, h("summary", { style: "cursor:pointer;font-weight:600" }, "Server Manager, piece by piece"), h("div", { class: "stack", style: "gap:10px;margin-top:10px" }, ...A.SM.nav.map((x) => h("div", {}, h("strong", {}, x.n), h("div", { class: "small muted" }, x.d))), ...A.SM.rows.map((x) => h("div", {}, h("strong", {}, x.n), h("div", { class: "small muted" }, x.d), x.how ? h("pre", { class: "code" }, x.how) : null)))));
    for (const cat of A.CATS) {
      const tools = A.TOOLS.filter((t) => t.cat === cat.id); if (!tools.length) continue;
      wrap.append(h("section", { class: "stack", style: "gap:10px" }, h("h2", {}, cat.name), h("p", { class: "small muted" }, cat.lede), h("div", { class: "atlas-grid" }, ...tools.map((t) => h("a", { class: "card link tool-card", href: "#tool-" + t.id }, h("div", { class: "row between" }, h("strong", {}, t.name), h("span", { class: "pill " + (RISK[t.risk] || "safe") }, t.riskLabel || t.risk)), h("span", { class: "msc" }, t.msc), h("span", { class: "small muted" }, t.tag))))));
    }
    return wrap;
  }
  CL.route(/^tool-(.+)$/, (view, m) => {
    const A = CL.data.atlas; const t = A && A.TOOLS.find((x) => x.id === m[1]); if (!t) { view.append(CL.head("Tool not found", "", "paths")); return; }
    view.append(h("a", { class: "small", href: "#path-az802-atlas" }, "Console atlas"), h("header", { class: "view-head" }, h("span", { class: "eyebrow" }, `${(A.CATS.find((c) => c.id === t.cat) || {}).name || ""} · ${t.msc}`), h("div", { class: "title-row" }, tile("indigo", "server", "lg"), h("h1", {}, t.name), h("span", { class: "pill " + (RISK[t.risk] || "safe") }, t.riskLabel || t.risk)), h("p", {}, t.tag)));
    if (t.breath) view.append(h("blockquote", { class: "quote" }, t.breath));
    view.append(h("section", { class: "card prose", html: t.prose || "" }));
    view.append(h("div", { class: "grid two" }, h("section", { class: "card stack" }, CL.cardHead("What it does", "blue", "list"), h("ul", {}, ...(t.does || []).map((x) => h("li", {}, x)))), h("section", { class: "card stack" }, CL.cardHead("When you reach for it", "green", "target"), h("ul", {}, ...(t.when || []).map((x) => h("li", {}, x))))));
    if (t.scene) view.append(h("section", { class: "card stack" }, CL.cardHead(t.scene.t, "orange", "briefcase"), h("p", {}, t.scene.b)));
    if (t.howto) view.append(h("section", { class: "card stack" }, CL.cardHead("How to do it", "teal", "wrench"), h("ol", { class: "steps-list" }, ...t.howto.map((x) => h("li", {}, x)))));
    if (t.cmds && t.cmds.length) { const box = h("section", { class: "card stack" }, CL.cardHead("PowerShell for the same job", "gray", "terminal"), ...t.cmds.map((c) => h("div", { class: "stack", style: "gap:4px" }, h("strong", { class: "small" }, c.n), h("pre", { class: "code" }, c.c)))); CL.addCopyButtons(box); view.append(box); }
    if (t.gotcha) view.append(CL.mdEl("!warn: " + t.gotcha));
  }, { section: "paths" });
  CL.route(/^tour-(.+)$/, (view, m) => {
    const A = CL.data.atlas; const pg = A && A.PAGES[m[1]]; if (!pg) { view.append(CL.head("Tour not found", "", "paths")); return; }
    view.append(h("a", { class: "small", href: "#path-az802-atlas" }, "Console atlas"), h("header", { class: "view-head" }, h("span", { class: "eyebrow" }, pg.eyebrow), h("h1", { html: pg.h1 }), h("p", {}, pg.lede)));
    view.append(h("div", { class: "card facts" }, ...(pg.facts || []).map((f) => h("div", { class: "fact" }, h("div", { class: "k" }, f.t), h("div", {}, f.v)))));
    view.append(h("section", { class: "card stack" }, CL.cardHead("The one idea", "indigo", "bulb"), h("p", { style: "font-weight:600" }, pg.idea), h("p", { class: "muted" }, pg.ideaBody)));
    if (pg.map) {
      const detail = h("div", { class: "card stack", "aria-live": "polite" }, h("p", { class: "muted" }, "Select an item in the tree."));
      const tree = h("div", { class: "tree", role: "group", "aria-label": pg.map.bar || "Console tree" }, ...pg.map.nodes.map((n, i) => h("button", { type: "button", style: `padding-left:${10 + (n.dep || 0) * 18}px`, "aria-pressed": "false", onclick: (e) => { [...tree.children].forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); detail.replaceChildren(h("strong", {}, n.l), n.tag ? h("span", { class: "pill new" }, n.tag) : null, n.what ? h("p", { class: "small muted" }, n.what) : null, n.d ? h("p", {}, n.d) : null, n.w ? CL.mdEl("!tip: " + n.w) : null); } }, n.l)));
      view.append(h("section", { class: "stack", style: "gap:8px" }, h("h2", {}, pg.mapTitle), h("p", { class: "small muted" }, pg.mapNote), h("div", { class: "tree-split" }, h("div", { class: "card", style: "padding:8px" }, h("div", { class: "small muted", style: "padding:4px 8px 8px" }, pg.map.bar), tree), detail)));
    }
    if (pg.anatomy) view.append(h("section", { class: "card stack" }, CL.cardHead(pg.anatomyTitle || "Reading the window", "blue", "eye"), ...pg.anatomy.map((x) => h("div", {}, h("strong", {}, x.n), h("div", { class: "small muted" }, x.d)))));
    if (pg.work) view.append(h("section", { class: "stack", style: "gap:10px" }, h("h2", {}, pg.workTitle || "The jobs you will do"), ...pg.work.map((w) => h("details", { class: "card" }, h("summary", { style: "cursor:pointer;font-weight:600" }, w.t), h("ol", { class: "steps-list", style: "margin-top:10px" }, ...w.steps.map((s) => h("li", {}, h("strong", {}, s.b), h("div", { class: "small muted" }, s.s))))))));
    if (pg.scenes) view.append(h("div", { class: "grid two" }, ...pg.scenes.map((s) => h("section", { class: "card stack" }, h("span", { class: "eyebrow" }, s.tag), h("strong", {}, s.h), h("p", { class: "small muted" }, s.p)))));
    if (pg.cmds) { const box = h("section", { class: "card stack" }, CL.cardHead("PowerShell", "gray", "terminal"), ...pg.cmds.map((c) => h("div", { class: "stack", style: "gap:4px" }, h("strong", { class: "small" }, c.n), h("pre", { class: "code" }, c.c)))); CL.addCopyButtons(box); view.append(box); }
    if (pg.notes) for (const n of pg.notes) view.append(CL.mdEl(`!${n.k === "warn" ? "warn" : n.k === "tip" ? "tip" : "work"}: **${n.l}.** ${n.t}`));
  }, { section: "paths" });
})();
