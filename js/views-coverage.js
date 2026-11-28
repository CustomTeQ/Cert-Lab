/* CustomTeQ Cert Lab: exam coverage views. How much of each official blueprint the site teaches, per objective:
   a lesson, a lab or Try it for hands-on objectives, and enough bank questions. Built from CL.coverageFor (js/coverage.js). */
(function () {
  "use strict";
  const CL = window.CL; const { h, icon } = CL;
  const R = CL.COVERAGE_RULES;
  const pctText = (p) => (p == null ? "Not needed" : `${Math.round(p)}%`);
  const cls = (p) => (p == null ? "" : p >= 90 ? "good" : p >= 50 ? "" : "warn");
  const badge = (state, text) => h("span", { class: "pill sm " + ({ ok: "safe", part: "care", no: "danger", na: "" })[state] }, text);
  const lessonTitle = (id) => { const r = CL.lessonRef(id); return r ? r.l.title : id; };
  const lessonLink = (id, certPath) => { const r = CL.lessonRef(id); const shared = r && certPath && r.path.id !== certPath.id; return h("a", { href: "#lesson-" + id }, lessonTitle(id), shared ? h("span", { class: "small muted" }, ` (${r.path.short || r.path.title} path)`) : null); };
  const labLink = (id) => { const l = CL.labById(id); return h("a", { href: "#lab-" + id }, l ? l.title : id); };
  const tryLink = (ref) => { const [lid, tid] = ref.split("/"); const r = CL.lessonRef(lid); const t = r && ((r.l.tries || {})[tid] || (r.l.drills || {})[tid]); return h("a", { href: "#lesson-" + lid }, t ? (t.rounds ? `Drill: ${t.title}` : t.goal || tid) : ref); };
  const list = (label, items) => items.length ? h("div", { class: "cov-line" }, h("span", { class: "k" }, label), h("span", { class: "v" }, ...items.flatMap((x, i) => (i ? [", ", x] : [x])))) : null;

  function measures(s, big) {
    const m = (label, p, detail) => h("div", { class: "cov-measure" }, h("div", { class: "row between" }, h("span", { class: big ? "" : "small" }, label), h("span", { class: "small muted" }, detail)), CL.meter(p == null ? 0 : p, pctText(p), cls(p)));
    return h("div", { class: "cov-measures" },
      m("Lesson", s.lessonPct, `${s.lesson} of ${s.objectives}`),
      m("Hands-on", s.practicePct, s.handsOn ? `${s.practice} of ${s.handsOn}` : "No hands-on objectives"),
      m(`${R.minQuestions} or more questions`, s.questionsPct, `${s.questions} of ${s.objectives}`));
  }

  // ---------- all tracks ----------
  CL.route(/^coverage$/, (view) => {
    view.append(CL.head("Exam coverage", "How much of each official exam blueprint this site teaches. Every objective is checked three ways: a full lesson, a lab or Try it exercise when the objective says configure, troubleshoot or diagnose, and at least five simulator questions.", "coverage"));
    const all = CL.coverageAll(); const byId = Object.fromEntries(all.map((c) => [c.cert.id, c]));
    const tot = all.reduce((a, c) => { const s = c.summary; a.o += s.objectives; a.l += s.lesson; a.h += s.handsOn; a.p += s.practice; a.q += s.questions; a.b += s.bank; return a; }, { o: 0, l: 0, h: 0, p: 0, q: 0, b: 0 });
    view.append(h("section", { class: "card stack" }, CL.cardHead("All tracks", "teal", "target", h("span", { class: "small muted" }, `${all.length} blueprints · ${tot.o} objectives`)),
      measures({ objectives: tot.o, lesson: tot.l, lessonPct: Math.round((1000 * tot.l) / tot.o) / 10, handsOn: tot.h, practice: tot.p, practicePct: tot.h ? Math.round((1000 * tot.p) / tot.h) / 10 : null, questions: tot.q, questionsPct: Math.round((1000 * tot.q) / tot.o) / 10 }, true),
      h("p", { class: "small muted" }, "A full lesson means every sub-objective has one. Partial lessons, legacy topics and shared lessons from another path are listed on each track's page; only full lessons count.")));
    for (const v of CL.vendors()) {
      const certs = CL.visibleCerts().filter((c) => c.vendor === v && byId[c.id]);
      if (!certs.length) continue;
      view.append(h("section", { class: "card stack" }, CL.cardHead(v, "gray", "layers"), h("div", { class: "cov-list" }, ...certs.map((c) => { const cv = byId[c.id]; const s = cv.summary;
        return h("a", { class: "cov-row", href: "#coverage-" + c.id }, h("div", { class: "cov-title" }, CL.vendorTile(c.vendor, "md"), h("div", { class: "stack", style: "gap:2px;min-width:0" }, h("strong", {}, c.name), h("span", { class: "small muted" }, `${cv.bp.exam || c.code} · ${s.objectives} objectives · ${s.bank} bank questions`)), icon("chevron", "row-chev")), measures(s, false)); }))));
    }
  }, { section: "coverage" });

  // ---------- one track ----------
  CL.route(/^coverage-([a-z0-9-]+)$/, (view, m) => {
    const cv = CL.coverageFor(m[1]); if (!cv) { view.append(CL.head("No blueprint for that track", "", "coverage")); return; }
    const { cert, bp, rows, legacy, domains, summary: s, path } = cv;
    view.append(CL.head(`${cert.name} coverage`, `${bp.exam || cert.code}. Blueprint checked against the vendor source on ${CL.fmtDate(bp.checked, { year: "numeric", month: "long", day: "numeric" })}.`, "coverage"));
    view.append(h("div", { class: "row" }, h("a", { class: "btn", href: "#coverage" }, icon("back"), "All tracks"), h("a", { class: "btn", href: "#cert-" + cert.id }, "Track page"), path ? h("a", { class: "btn", href: "#path-" + path.id }, "Learning path") : null, h("a", { class: "btn", href: bp.source, target: "_blank", rel: "noopener" }, "Official objectives")));
    if (bp.weightNote) view.append(h("div", { class: "notice new" }, bp.weightNote));
    view.append(h("section", { class: "card stack" }, CL.cardHead("Summary", "teal", "target"), measures(s, true),
      h("p", { class: "small muted" }, `${s.partial} more objectives have only a partial lesson. ${s.subObjectives ? `${s.subsWithLesson} of ${s.subObjectives} sub-objectives have a full lesson. ` : ""}Bank: ${s.bank} questions${s.legacyQuestions ? `, ${s.legacyQuestions} of them legacy` : ""}.${s.cards ? ` Flashcards: ${s.cards}${s.taggedCards < s.cards ? `, ${s.taggedCards} tagged to an objective so far` : ""}.` : ""}`)));
    for (const d of domains) {
      const rs = rows.filter((r) => r.d === d.n);
      const target = d.range ? `${d.range} (target ${d.target}%)` : `${d.target}%`;
      view.append(h("section", { class: "card stack" }, CL.cardHead(`${d.n}. ${d.label}`, "blue", "layers", h("span", { class: "small muted" }, `${d.lessonOk} of ${d.objectives} with a lesson`)),
        h("p", { class: "small muted" }, `Exam weight ${target}. The simulator bank has ${d.bank} questions here (${d.bankPct}% of the bank)${d.cards ? `, and the path has ${d.cards} flashcards` : ""}.`),
        h("div", { class: "cov-objs" }, ...rs.map((r) => objRow(r, path)))));
    }
    if (legacy.length) view.append(h("section", { class: "card stack" }, CL.cardHead("Legacy and beyond the blueprint", "orange", "warn"),
      h("p", { class: "small muted" }, "Topics an older version tested, or that the current skills list dropped. Their lessons and questions stay available but never count toward coverage."),
      h("div", { class: "cov-objs" }, ...legacy.map((r) => h("div", { class: "cov-obj legacy" }, h("div", { class: "cov-sum" }, h("span", { class: "oid" }, r.id), h("span", { class: "lbl" }, r.label), h("span", { class: "badges" }, badge("na", `${r.questions.length} ${r.questions.length === 1 ? "question" : "questions"}`))),
        h("div", { class: "cov-body" }, list("Lessons", r.lessons.map((x) => lessonLink(x, path))), list("Partial", r.partial.map((x) => lessonLink(x, path))), list("Labs", r.labs.map(labLink)), list("Try it", r.tries.map(tryLink)), list("Drills", r.drills.map(tryLink))))))));
    if (cv.foundation.length) view.append(h("p", { class: "small muted" }, "Foundation lessons that support many objectives: ", ...cv.foundation.flatMap((x, i) => (i ? [", ", lessonLink(x, path)] : [lessonLink(x, path)]))));
    if (bp.notes && bp.notes.length) view.append(h("section", { class: "card stack" }, CL.cardHead("Notes on the blueprint", "gray", "info"), h("ul", { class: "small" }, ...bp.notes.map((n) => h("li", {}, n)))));
  }, { section: "coverage" });

  // The matrix lists the exact IDs that teach or test each objective, so a learner or a reviewer can check them.
  function idLine(k, ids, action) {
    if (!ids || !ids.length) return null;
    return h("div", { class: "cov-line" }, h("span", { class: "k" }, k), h("span", { class: "v ids" }, ...ids.map((id) => h("code", {}, id)), action || null));
  }
  function objRow(r, path) {
    const ls = r.lessonOk ? badge("ok", "Lesson") : r.lessonPartial ? badge("part", "Partial lesson") : badge("no", "No lesson");
    const hs = !r.handsOn ? badge("na", "Knowledge only") : r.practiceOk ? badge("ok", "Hands-on") : badge("no", "No hands-on");
    const qn = `${r.questions.length} ${r.questions.length === 1 ? "question" : "questions"}`;
    const qs = r.questionsOk ? badge("ok", qn) : badge(r.questions.length ? "part" : "no", qn);
    const body = h("div", { class: "cov-body" },
      list("Lessons", r.lessons.map((x) => lessonLink(x, path))), list("Partial", r.partial.map((x) => lessonLink(x, path))),
      list("Labs", r.allLabs.map(labLink)), list("Try it", r.allTries.map(tryLink)), list("Drills", r.allDrills.map(tryLink)),
      idLine("Questions", r.questions, r.questions.length ? h("button", { class: "btn sm", type: "button", onclick: () => CL.startPractice({ qids: r.questions, n: Math.min(20, r.questions.length), label: `Objective ${r.id}` }) }, "Practice these") : null),
      idLine("Flashcards", r.cards, r.cards.length && path ? h("a", { class: "btn sm", href: "#review-" + path.id }, "Open the deck") : null),
      r.gap ? h("div", { class: "cov-line" }, h("span", { class: "k" }, "Gap"), h("span", { class: "v" }, r.gap)) : null,
      r.subs.length ? h("div", { class: "cov-subs" }, ...r.subs.map((sb) => h("div", { class: "cov-sub" },
        h("div", { class: "cov-sum" }, h("span", { class: "oid" }, sb.id), h("span", { class: "lbl" }, sb.label), h("span", { class: "badges" }, sb.lessonOk ? badge("ok", "Lesson") : sb.partial.length ? badge("part", "Partial") : badge("no", "No lesson"), sb.questions.length ? badge("na", `${sb.questions.length} ${sb.questions.length === 1 ? "question" : "questions"}`) : null)),
        list("Lessons", sb.lessons.map((x) => lessonLink(x, path))), list("Partial", sb.partial.map((x) => lessonLink(x, path))),
        list("Labs", sb.labs.map(labLink)), list("Try it", sb.tries.map(tryLink)), list("Drills", sb.drills.map(tryLink)), idLine("Questions", sb.questions), idLine("Flashcards", sb.cards),
        sb.gap ? h("div", { class: "cov-line" }, h("span", { class: "k" }, "Gap"), h("span", { class: "v" }, sb.gap)) : null))) : null);
    return h("details", { class: "cov-obj" }, h("summary", { class: "cov-sum" }, h("span", { class: "oid" }, r.id), h("span", { class: "lbl" }, h("span", { class: "verb" }, r.verb), " ", r.label), h("span", { class: "badges" }, ls, hs, qs)), body);
  }
})();
