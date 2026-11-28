/* CustomTeQ Cert Lab: tracking views. Progress and rank, the roadmap and career ladder, the study planner,
   the December lab calendar, certificates of completion, certification track pages, and backup. */
(function () {
  "use strict";
  const CL = window.CL; const { h, icon, tile, todayKey } = CL;

  // ---------- progress and rank ----------
  CL.route(/^progress$/, (view) => {
    const S = CL.state; const r = CL.rankFor(S.points.total); const st = CL.streakNow();
    view.append(CL.head("Progress and rank", "Your own leaderboard: points for lessons, labs, checks and reviews, ten ranks named after the network, a daily streak and awards.", "progress"));
    const nameIn = h("input", { type: "text", value: S.profile.name || "", placeholder: "Your name for certificates", "aria-label": "Your name", maxlength: "60", onchange: () => { S.profile.name = nameIn.value.trim(); CL.save(); CL.toast("Name saved"); } });
    view.append(h("section", { class: "card rank-card", style: "display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center" }, CL.rankEmblem(r.level, 96),
      h("div", { class: "stack", style: "gap:8px" }, h("span", { class: "eyebrow" }, `Rank ${r.level} of ${CL.RANKS.length}`), h("h2", {}, r.name), CL.meter(r.pct, r.next ? `${S.points.total.toLocaleString()} of ${r.next.toLocaleString()} points to ${r.nextName}` : `${S.points.total.toLocaleString()} points, top rank`), h("div", { class: "row" }, h("span", { class: "streak" }, icon("flame"), st ? `${st} day streak` : "No streak today", ` · best ${S.streak.best || 0}`), nameIn))));
    view.append(h("div", { class: "grid two" },
      h("section", { class: "card stack" }, CL.cardHead("This week", "purple", "chart"), CL.weekBars()),
      h("section", { class: "card stack" }, CL.cardHead("The ranks", "indigo", "trophy"), h("div", { class: "stack", style: "gap:6px" }, ...CL.RANKS.map(([n, min], i) => h("div", { class: "row between small", style: i + 1 === r.level ? "font-weight:700" : i + 1 > r.level ? "color:var(--fg-muted)" : "" }, h("span", {}, `${i + 1}. ${n}`), h("span", { class: "num" }, min.toLocaleString())))))));
    const earned = CL.AWARDS.filter((a) => S.awards[a.id]).length;
    view.append(h("section", { class: "card stack" }, CL.cardHead("Awards", "orange", "award", h("span", { class: "small muted" }, `${earned} of ${CL.AWARDS.length}`)), h("div", { class: "award-grid" }, ...CL.AWARDS.map((a) => h("div", { class: "award" + (S.awards[a.id] ? "" : " locked"), title: S.awards[a.id] ? `Earned ${CL.fmtDate(S.awards[a.id])}` : "Not earned yet" }, tile(a.tile, a.icon, "md"), h("strong", {}, a.name), h("span", {}, a.desc))), ...CL.data.paths.map((p) => h("div", { class: "award" + (S.awards["path-" + p.id] ? "" : " locked") }, tile(p.color, "cert", "md"), h("strong", {}, `${p.short} path`), h("span", {}, "Finish every lesson and lab"))))));
    view.append(h("section", { class: "card stack" }, CL.cardHead("Paths", "blue", "route"), ...CL.data.paths.map((p) => { const pr = CL.pathProgress(p); return h("div", { class: "domain-row" }, h("a", { href: "#path-" + p.id }, p.title), CL.meter(pr.pct, `${pr.done}/${pr.total}`)); })));
    const weak = CL.weakDomains().slice(0, 6);
    view.append(h("div", { class: "grid two" },
      h("section", { class: "card stack" }, CL.cardHead("Weakest domains", "red", "target"), weak.length ? h("div", { class: "stack", style: "gap:8px" }, ...weak.map((w) => h("div", { class: "domain-row" }, h("span", { class: "small" }, `${(CL.certById(w.cert) || { name: w.cert }).name}: ${w.domain}`), CL.meter(w.acc, `${w.acc}%`, w.acc < 70 ? "warn" : "")))) : h("p", { class: "muted" }, "Answer at least three questions in a domain to see it here.")),
      h("section", { class: "card stack" }, CL.cardHead("Recent points", "green", "star"), S.points.log.length ? h("div", { class: "stack", style: "gap:4px" }, ...S.points.log.slice(-12).reverse().map((x) => h("div", { class: "row between small" }, h("span", {}, x.w), h("span", { class: "muted num" }, `+${x.p} · ${CL.fmtDate(x.d, { month: "short", day: "numeric" })}`)))) : h("p", { class: "muted" }, "Nothing yet. Finish a lesson to earn your first points."))));
    const ex = S.exams.slice(-8).reverse();
    if (ex.length) view.append(h("section", { class: "card stack" }, CL.cardHead("Recent simulations", "green", "timer"), h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, h("th", {}, "Date"), h("th", {}, "Track"), h("th", {}, "Mode"), h("th", {}, "Score"))), h("tbody", {}, ...ex.map((e) => h("tr", {}, h("td", {}, CL.fmtDate(e.date)), h("td", {}, (CL.certById(e.cert) || { name: e.cert }).name), h("td", {}, e.kind || e.mode), h("td", { class: "num" }, `${e.pct}% (${e.correct}/${e.n})`))))))));
  }, { section: "progress" });

  // ---------- roadmap and career ladder ----------
  const STATUSES = [["none", "Not started"], ["studying", "Studying"], ["booked", "Booked"], ["passed", "Passed"]];
  CL.route(/^roadmap$/, (view) => {
    const S = CL.state; const ladder = CL.data.ladder || [];
    view.append(CL.head("Roadmap and career", "From IT support to systems and network administration to IT management: which certifications open each step, where you stand, and what the role pays nationally.", "roadmap"));
    const pay = CL.data.career || []; const max = Math.max(...pay.map((p) => p.median), 1);
    view.append(h("section", { class: "card stack" }, CL.cardHead("What each step pays", "green", "briefcase"), ...pay.map((p) => h("div", { class: "pay-row" }, h("span", {}, p.role), h("div", { class: "bar" }, h("span", { style: `width:${Math.round((100 * p.median) / max)}%` })), h("span", { class: "v" }, `$${p.median.toLocaleString()} (${p.year})`))),
      h("p", { class: "small muted" }, "National median annual wages from the U.S. Bureau of Labor Statistics Occupational Outlook Handbook. School district pay follows local salary schedules and is usually lower than the national median for the same title. Sources: ", ...pay.map((p, i) => [i ? ", " : "", h("a", { href: p.src, target: "_blank", rel: "noopener" }, p.role)]))));
    const rungs = h("div", { class: "roadmap" });
    ladder.forEach((stg, si) => {
      const certs = stg.certs.map(CL.certById).filter(Boolean);
      const passed = certs.filter((c) => (S.ladder[c.id] || {}).status === "passed").length;
      const cls = passed === certs.length && certs.length ? "done" : certs.some((c) => ["studying", "booked", "passed"].includes((S.ladder[c.id] || {}).status)) ? "now" : "";
      rungs.append(h("div", { class: "rung " + cls }, h("div", { class: "stage-head" }, h("span", { class: "eyebrow" }, `Step ${si + 1}`), h("h2", {}, stg.role), h("span", { class: "small muted" }, stg.when)), h("p", { class: "small muted" }, stg.about),
        h("div", { class: "card stack", style: "gap:0;padding:6px 12px" }, ...certs.map((c) => {
          const rec = S.ladder[c.id] || { status: "none" }; const p = CL.pathForCert(c.id);
          const sel = h("select", { "aria-label": `Status for ${c.name}`, onchange: () => { rec.status = sel.value; S.ladder[c.id] = rec; CL.save(); CL.rerender(); } }, ...STATUSES.map(([v, t]) => h("option", { value: v, selected: rec.status === v || null }, t)));
          const date = h("input", { type: "date", value: rec.date || "", "aria-label": `Date for ${c.name}`, onchange: () => { rec.date = date.value; S.ladder[c.id] = rec; CL.save(); } });
          return h("div", { class: "list-row" }, CL.vendorTile(c.vendor, "sm"), h("div", { class: "grow stack", style: "gap:2px" }, h("a", { href: "#" + (p ? "path-" + p.id : "cert-" + c.id) }, h("strong", {}, `${c.vendor} ${c.name}`)), h("span", { class: "small muted" }, `${CL.shortCode(c)}${p ? ` · path ${CL.pathProgress(p).pct}% done` : ""}`)), sel, date);
        })),
        stg.skills ? h("div", { class: "small muted" }, "Also build: " + stg.skills.join(", ") + ".") : null));
    });
    view.append(rungs, h("p", { class: "small muted" }, "Set a status and a date for each exam. Booked exams show up in the study planner."));
  }, { section: "roadmap" });

  // ---------- study planner ----------
  CL.route(/^planner$/, (view) => {
    const S = CL.state; view.append(CL.head("Study planner", "Pick a target, then either the hours you can give each week or the date you want to test. The plan does the other half and spreads the modules across the weeks.", "planner"));
    const targets = CL.data.paths.map((p) => ({ id: p.cert, label: p.title, p })).concat(CL.visibleCerts().filter((c) => !CL.pathForCert(c.id)).map((c) => ({ id: c.id, label: `${c.vendor} ${c.name}` })));
    let tid = CL.ls.get("cl.planTarget", targets[0].id); if (!targets.some((t) => t.id === tid)) tid = targets[0].id;
    const sel = h("select", { "aria-label": "Target", onchange: () => { CL.ls.set("cl.planTarget", sel.value); CL.rerender(); } }, ...targets.map((t) => h("option", { value: t.id, selected: t.id === tid || null }, t.label)));
    const T = targets.find((t) => t.id === tid); const plan = (S.plans[tid] = S.plans[tid] || { hours: 5, examDate: "" });
    const totalH = T.p ? T.p.hours || 40 : 40; const pr = T.p ? CL.pathProgress(T.p) : { pct: 0 }; const leftH = Math.max(1, Math.round(totalH * (1 - pr.pct / 100)));
    const out = h("div", { class: "stack" });
    const hoursLbl = h("span", { class: "small" }, `${plan.hours} hours a week`);
    const hoursIn = h("input", { type: "range", min: "1", max: "20", value: String(plan.hours), "aria-label": "Hours per week", oninput: () => { plan.hours = +hoursIn.value; hoursLbl.textContent = `${plan.hours} hours a week`; plan.examDate = ""; dateIn.value = ""; CL.save(); draw(); } });
    const dateIn = h("input", { type: "date", value: plan.examDate || "", min: CL.addDays(todayKey(), 7), "aria-label": "Exam date", onchange: () => { plan.examDate = dateIn.value; CL.save(); CL.checkAwards(); draw(); } });
    function draw() {
      let weeks, hpw;
      if (plan.examDate) { weeks = Math.max(1, Math.floor(CL.daysBetween(todayKey(), plan.examDate) / 7)); hpw = Math.ceil(leftH / weeks); }
      else { hpw = plan.hours; weeks = Math.ceil(leftH / hpw); }
      const exam = plan.examDate || CL.addDays(todayKey(), weeks * 7 + 7);
      const mods = T.p ? T.p.modules.filter((m) => CL.moduleProgress(T.p, m).pct < 100) : [];
      const per = Math.max(1, Math.ceil(mods.length / Math.max(1, weeks - 1)));
      const rows = []; for (let w = 0; w < weeks; w++) { const chunk = mods.slice(w * per, w * per + per); const last = w === weeks - 1; rows.push(h("div", { class: "list-row" }, h("span", { class: "mod-num" }, String(w + 1)), h("div", { class: "grow stack", style: "gap:2px" }, h("strong", { class: "small" }, `Week of ${CL.fmtDate(CL.addDays(todayKey(), w * 7), { month: "short", day: "numeric" })}`), h("span", { class: "small muted" }, chunk.length ? chunk.map((m) => m.title).join(", ") : last ? "Full-length simulations, weakest domains, rest the day before" : "Review cards daily, redo missed labs, quick simulations")))); if (rows.length > 40) break; }
      out.replaceChildren(h("div", { class: "big-figure" }, h("strong", {}, plan.examDate ? `${hpw} hours` : CL.fmtDate(exam)), h("span", {}, plan.examDate ? ` a week gets you ready by ${CL.fmtDate(plan.examDate)}.` : ` is a realistic exam date at ${hpw} hour${hpw === 1 ? "" : "s"} a week.`)),
        hpw > 12 ? h("div", { class: "notice" }, "That is a heavy load next to a full-time job. Consider a later date.") : null,
        h("p", { class: "small muted" }, `About ${leftH} hours left${T.p ? ` (${pr.pct}% of the path done)` : ""}, ${weeks} week${weeks === 1 ? "" : "s"}.`), ...rows);
    }
    view.append(h("section", { class: "card planner" }, h("div", { class: "stack" }, h("label", { class: "stack", style: "gap:4px" }, h("span", { class: "small muted" }, "Target"), sel), h("label", { class: "stack", style: "gap:4px" }, h("span", { class: "small muted" }, "Hours each week"), hoursIn, hoursLbl), h("label", { class: "stack", style: "gap:4px" }, h("span", { class: "small muted" }, "Or an exam date"), dateIn), h("p", { class: "small muted" }, "Setting a date earns the Date on the calendar award. Nothing is booked for you; schedule the exam with the vendor.")), out));
    draw();
  }, { section: "planner" });

  // ---------- December lab calendar ----------
  const decYear = () => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
  const decKey = (n) => `${decYear()}-12-${String(n).padStart(2, "0")}`;
  CL.decemberToday = () => { const d = new Date(); return d.getMonth() === 11 && d.getDate() <= 24 ? decKey(d.getDate()) : null; };
  const unlocked = (n) => n === 0 || todayKey() >= decKey(n);
  CL.decemberCard = function () {
    const d = new Date(); const inDec = d.getMonth() === 11 && d.getDate() <= 24; const soon = d.getMonth() === 10;
    if (!inDec && !soon) return null;
    const doneN = Object.keys(CL.state.challenge).filter((k) => k.startsWith(String(decYear()))).length;
    return h("section", { class: "card stack" }, CL.cardHead("December lab calendar", "red", "gift", h("span", { class: "small muted" }, `${doneN} of 24`)),
      h("p", { class: "muted" }, inDec ? `Day ${d.getDate()} is open. Each day is a five-minute lab or puzzle worth 30 points, and missed days stay open to catch up.` : `Starts December 1, in ${CL.daysBetween(todayKey(), decKey(1))} days. The warm-up challenge is open now.`),
      h("div", {}, h("a", { class: "btn sm primary", href: "#december" }, inDec ? "Open today's challenge" : "Try the warm-up")));
  };
  CL.route(/^december(?:-(\d+))?$/, (view, m) => {
    const list = CL.data.challenges || []; const n = m[1] != null ? +m[1] : null;
    if (n == null) {
      view.append(CL.head("December lab calendar", "Twenty-four short challenges from December 1 to December 24, one a day. Days unlock on their date, earlier days stay open, and each finished day is worth 30 points.", "december"));
      view.append(h("div", { class: "advent" }, ...list.map((c) => { const k = decKey(c.day); const done = c.day === 0 ? CL.state.challenge["warmup-" + decYear()] : CL.state.challenge[k]; const open = unlocked(c.day); const today = c.day && k === todayKey(); return h(open ? "a" : "div", { class: "day" + (done ? " done" : "") + (open ? "" : " locked") + (today ? " today" : ""), href: open ? "#december-" + c.day : null, "aria-label": `${c.day ? "December " + c.day : "Warm-up"}: ${open ? c.title : "locked"}${done ? ", done" : ""}` }, h("span", { class: "n" }, c.day ? String(c.day) : "0"), h("span", { class: "t" }, open ? c.title : "Opens " + CL.fmtDate(k, { month: "short", day: "numeric" }))); })));
      return;
    }
    const c = list.find((x) => x.day === n); if (!c || !unlocked(n)) { view.append(CL.head("Not open yet", "That day unlocks on its date.", "december"), h("a", { class: "btn", href: "#december" }, "Back to the calendar")); return; }
    const key = n === 0 ? "warmup-" + decYear() : decKey(n); const finished = () => { if (CL.challengeDone(key)) CL.toast(n ? "Challenge complete · +30 points" : "Warm-up complete · +30 points"); };
    view.append(h("a", { class: "small", href: "#december" }, "Calendar"), CL.head(n ? `December ${n}: ${c.title}` : `Warm-up: ${c.title}`, c.intro || "", "december"));
    if (CL.state.challenge[key]) view.append(h("div", { class: "notice ok" }, "Done. Come back tomorrow for the next one."));
    if (c.body) view.append(CL.mdEl(c.body));
    if (c.q) { const q = c.q; const ex = h("div", { class: "explain", hidden: true }); const ch = h("div", { class: "choices" }, ...q.c.map((t, i) => h("button", { class: "choice", type: "button", onclick: () => { [...ch.children].forEach((b, j) => { b.disabled = true; if (j === q.a) b.classList.add("correct"); else if (j === i) b.classList.add("wrong"); }); ex.hidden = false; ex.replaceChildren(h("strong", {}, i === q.a ? "Correct. " : "Not this time. "), h("span", { html: CL.inline(q.why) })); if (i === q.a) finished(); else setTimeout(() => { [...ch.children].forEach((b) => { b.disabled = false; b.classList.remove("correct", "wrong"); }); }, 2600); } }, h("span", { class: "letter" }, "ABCD"[i]), h("span", { html: CL.inline(t) })))); view.append(h("section", { class: "card stack" }, h("div", { class: "q", html: CL.inline(q.q) }), ch, ex)); }
    if (c.lab) {
      const L = new CL.net.Lab(c.net || {}); const r = c.lab(L, CL.engines) || {}; const history = []; let done = !!CL.state.challenge[key];
      const status = h("div", { class: "small muted" }, done ? "Already finished." : "Goal: " + c.goal);
      const check = () => { if (done) return; let ok = false; try { ok = !!c.check({ lab: L, history, dev: (x) => L.dev(x) }); } catch (e) { console.warn(e); } if (ok) { done = true; status.replaceChildren(h("strong", { style: "color:var(--good)" }, "Goal reached.")); finished(); } };
      const term = CL.Term({ lab: L, devices: r.devices, start: r.start, onResult: (d, line, res) => { history.push({ dev: d, line, canon: res.canon || "", res }); check(); } }); L.onChange(() => setTimeout(check, 0));
      view.append(h("section", { class: "card stack" }, status, c.hint ? h("details", {}, h("summary", { style: "cursor:pointer" }, "Hint"), h("p", { class: "small", html: CL.inline(c.hint) })) : null), term.el);
      return () => term.destroy();
    }
  }, { section: "december" });

  // ---------- certificate of completion ----------
  CL.route(/^certificate-([a-z0-9]+)$/, (view, m) => {
    const p = CL.pathById(m[1]); if (!p) { view.append(CL.head("Certificate not found", "", "progress")); return; }
    const pr = CL.pathProgress(p);
    if (pr.pct < 100) { view.append(CL.head(`${p.title} certificate`, `Finish every lesson and lab in the path to unlock it. You are ${pr.pct}% of the way there.`, "progress"), CL.meter(pr.pct, `${pr.done} of ${pr.total}`), h("div", {}, h("a", { class: "btn primary", href: "#path-" + p.id }, "Back to the path"))); return; }
    const S = CL.state; const finishedOn = [...Object.values(S.lessons), ...CL.labsFor(p.id).map((l) => (S.labs[l.id] || {}).done)].filter(Boolean).sort().pop();
    if (!S.profile.name) view.append(h("div", { class: "notice new" }, "Add your name on the ", h("a", { href: "#progress" }, "Progress"), " page so it appears on the certificate."));
    view.append(h("div", { class: "certificate" }, h("span", { class: "org" }, "CustomTeQ Cert Lab"), h("h2", {}, "Certificate of completion"), h("div", { class: "who" }, S.profile.name || "Your name"), h("div", { class: "what" }, `completed the ${p.title} learning path: ${pr.lessonsTotal} lessons and ${pr.labsTotal} hands-on labs.`),
      h("div", { class: "seal", html: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3"/><path d="m22 33 7 7 14-16" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
      h("div", { class: "meta" }, `Completed ${CL.fmtDate(finishedOn || todayKey())} · ${S.points.total.toLocaleString()} points · rank ${CL.rankFor(S.points.total).name}`), h("div", { class: "meta small" }, "A self-study completion record. Not an exam result, and not issued by or affiliated with Cisco, CompTIA or Microsoft.")));
    view.append(h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: () => { try { window.print(); } catch { CL.toast("Printing is blocked here. Open the site on GitHub Pages to print or save it as a PDF."); } } }, icon("printer"), "Print or save as PDF"), h("span", { class: "small muted" }, "If nothing happens, this page is inside a frame that blocks printing. Open the GitHub Pages copy of the site instead.")));
  }, { section: "progress" });

  // ---------- certification track page ----------
  CL.route(/^cert-([a-z0-9-]+)$/, (view, m) => {
    const c = CL.certById(m[1]); if (!c) { view.append(CL.head("Track not found", "", "paths")); return; }
    const st = CL.certStatus(c); const stats = CL.statsFor((a) => a.cert === c.id); const qs = CL.data.questions.filter((q) => q.cert === c.id); const p = CL.pathForCert(c.id);
    view.append(h("header", { class: "card cert-hero" }, h("div", { class: "cert-hero-top" }, CL.vendorTile(c.vendor, "xl"), h("div", { class: "stack" }, h("div", { class: "row", style: "gap:8px" }, h("span", { class: "small muted" }, `${c.vendor} · ${c.level}`), CL.pill(st), c.watch ? h("span", { class: "pill new" }, c.watch) : null), h("h1", {}, c.name), h("div", { class: "code" }, c.code)), CL.bigRing(stats.acc, 92, stats.attempts ? `${stats.attempts} answered` : "not started")), h("p", { class: "muted", style: "max-width:70ch" }, c.why)));
    if (c.retireNote) view.append(h("div", { class: "notice " + (st === "retiring" ? "" : st === "current" ? "ok" : "new") }, c.retireNote));
    view.append(h("div", { class: "row" }, p ? h("a", { class: "btn primary", href: "#path-" + p.id }, "Open the learning path") : null, qs.length ? h("button", { class: p ? "btn" : "btn primary", type: "button", onclick: () => CL.startPractice({ cert: c.id, n: 10 }) }, "Practice questions") : null, qs.length >= 5 ? h("button", { class: "btn", type: "button", onclick: () => CL.startExam(c.id, "quick") }, "Quick simulation") : null, h("a", { class: "btn", href: c.official, target: "_blank", rel: "noopener" }, "Official page"), h("a", { class: "btn", href: c.objectives, target: "_blank", rel: "noopener" }, "Exam objectives"), CL.data.blueprints && CL.data.blueprints[c.id] ? h("a", { class: "btn", href: "#coverage-" + c.id }, "Blueprint coverage") : null));
    view.append(h("div", { class: "card facts" }, ...[["Launched", c.launchedText || (c.launched ? CL.fmtDate(c.launched) : "Not published")], ["Retires", c.retire ? CL.fmtDate(c.retire) : "Not announced"], ["Cost", c.cost], ["Format", c.format], ["Role fit", c.role], ["Question bank", `${qs.length} questions`]].map(([k, v]) => h("div", { class: "fact" }, h("div", { class: "k" }, k), h("div", {}, v)))));
    view.append(h("div", { class: "grid two" },
      h("section", { class: "card stack" }, CL.cardHead("Exam domains", "blue", "layers"), h("div", { class: "domain-list" }, ...c.domains.map(([d, w], i) => { const ds = CL.statsFor((a) => a.cert === c.id && a.domain === d); return h("div", { class: "domain" }, h("div", { class: "stack", style: "gap:5px" }, h("div", { class: "row between" }, h("span", {}, d), ds.attempts ? h("span", { class: "small", style: ds.acc < 60 ? "color:var(--warn)" : "color:var(--fg-muted)" }, `${ds.acc}% (${ds.attempts})`) : null), CL.bar(w * (c.ranges ? 3.2 : 2.8))), h("div", { class: "pct" }, c.ranges ? c.ranges[i] : w + "%")); })),
        c.weightNote ? h("p", { class: "small muted" }, c.weightNote) : null,
        c.domainsOld ? h("details", {}, h("summary", { class: "small", style: "cursor:pointer" }, "Previous version's domains"), h("ul", { class: "small muted" }, ...c.domainsOld.map(([d, w]) => h("li", {}, `${d}: ${w}%`)))) : null),
      h("section", { class: "card stack plan" }, CL.cardHead("Study plan", "green", "timer"), h("ol", {}, ...c.plan.map((x) => h("li", {}, x))), h("p", { class: "small muted" }, "A pace for a few hours a week around a full-time job."))));
  }, { section: "paths" });

  // ---------- backup and restore ----------
  CL.route(/^backup$/, (view) => {
    view.append(CL.head("Backup and restore", "Progress lives in this browser only. Save a backup file or copy the backup text, then load it on another device or after clearing the browser.", "backup"));
    const text = CL.exportText(); const ta = h("textarea", { class: "backup-text", readonly: true, "aria-label": "Backup text", rows: "5" }, text);
    const dl = () => { try { const blob = new Blob([CL.exportText()], { type: "application/json" }); const a = h("a", { href: URL.createObjectURL(blob), download: `cert-lab-backup-${todayKey()}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); CL.toast("Backup file saved, if your browser allows downloads here"); } catch { CL.toast("Downloads are blocked here. Use Copy instead."); } };
    view.append(h("section", { class: "card stack" }, CL.cardHead("Make a backup", "blue", "download"), h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: dl }, icon("download"), "Download backup file"), h("button", { class: "btn", type: "button", onclick: (e) => CL.copyText(CL.exportText(), e.currentTarget) }, "Copy backup text")), h("p", { class: "small muted" }, "If the download is blocked, Copy always works. Paste the text into a note or email it to yourself."), ta));
    const paste = h("textarea", { class: "backup-text", rows: "5", placeholder: "Paste backup text here", "aria-label": "Paste backup text" });
    const restore = (txt) => CL.confirm("Replace your progress?", "Restoring replaces everything in this browser with the backup.", "Restore", () => { try { CL.importText(txt); CL.toast("Progress restored"); CL.go("progress"); } catch (e) { CL.dialog({ title: "That did not work", body: e.message }); } });
    const file = h("input", { type: "file", accept: ".json,application/json,text/plain", onchange: () => { const f = file.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => restore(String(rd.result)); rd.readAsText(f); } });
    view.append(h("section", { class: "card stack" }, CL.cardHead("Restore", "green", "upload"), h("label", { class: "file-btn btn" }, icon("upload"), "Choose a backup file", file), paste, h("div", {}, h("button", { class: "btn", type: "button", onclick: () => paste.value.trim() ? restore(paste.value.trim()) : CL.toast("Paste the backup text first") }, "Restore from pasted text"))));
    view.append(h("section", { class: "card stack" }, CL.cardHead("Start over", "red", "warn"), h("p", { class: "small muted" }, "Erase all points, lessons, labs, cards and exam history in this browser. Make a backup first."), h("div", {}, h("button", { class: "btn danger", type: "button", onclick: () => CL.confirm("Erase all progress?", "This cannot be undone unless you have a backup.", "Erase everything", () => { CL.resetAll(); CL.toast("Progress erased"); CL.go("home"); }, true) }, "Erase all progress"))));
    view.append(h("p", { class: "small muted" }, CL.storageOK ? "This browser is saving progress automatically." : "This browser is not saving progress (private mode or a blocked frame). Copy a backup before you leave."));
  }, { section: "backup" });
})();
