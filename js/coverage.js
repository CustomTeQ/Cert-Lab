/* CustomTeQ Cert Lab: coverage matrix builder. Joins the official blueprints (data/blueprints.js), the lesson and lab map
   (data/coverage.js) and the obj tags on bank questions and flashcards. No DOM, so the test tools can use it too. */
(function () {
  "use strict";
  const CL = window.CL;
  const HANDS_ON = /\b(configure|troubleshoot|diagnose)\b/;
  const MIN_Q = 5;
  const uniq = (a) => [...new Set(a)];
  CL.COVERAGE_RULES = { handsOnVerbs: ["configure", "troubleshoot", "diagnose"], minQuestions: MIN_Q };

  // A tag matches an objective when it is the objective itself or one of its lettered sub-objectives ("2.5" matches "2.5c", never "2.50").
  const tagMatches = (tag, id, exact) => typeof tag === "string" && (tag === id || (!exact && tag.length === id.length + 1 && tag.startsWith(id) && /[a-z]$/.test(tag)));

  function lessonIndex() {
    const idx = {};
    for (const p of CL.data.paths || []) for (const [id, l] of Object.entries(p.lessons || {})) idx[id] = { id, l, path: p };
    return idx;
  }

  CL.coverageFor = function (certId) {
    const bp = (CL.data.blueprints || {})[certId]; if (!bp) return null;
    const map = (CL.data.coverage || {})[certId] || {};
    const cert = (CL.data.catalog || []).find((c) => c.id === certId) || { id: certId, name: certId, domains: [] };
    const qs = (CL.data.questions || []).filter((q) => q.cert === certId);
    const path = (CL.data.paths || []).find((p) => p.cert === certId || (p.certs || []).includes(certId));
    // A path that serves two exams (A+ Core 1 and Core 2) keeps one deck; a card belongs to the exam that owns its domain.
    const ownDomains = new Set((cert.domains || []).map((d) => d[0]));
    const cards = path ? (path.cards || []).map((c, i) => ({ id: `${path.id}-c${i + 1}`, front: c[0], obj: c[3] || null, domain: c[2] || "" })).filter((c) => !(path.certs && path.certs.length > 1) || ownDomains.has(c.domain)) : [];
    const LI = lessonIndex(); const labs = {}; for (const l of CL.data.labs || []) labs[l.id] = l;
    const missing = [];
    const pick = (ids, kind) => (ids || []).filter((id) => {
      let ok;
      if (kind === "lesson") ok = !!LI[id];
      else if (kind === "lab") ok = !!labs[id];
      else { const [lid, tid] = id.split("/"); ok = !!(LI[lid] && ((LI[lid].l.tries || {})[tid] || (LI[lid].l.drills || {})[tid])); }
      if (!ok) missing.push(`${certId} ${kind} ${id}`);
      return ok;
    });
    // Labs and tries may also carry their own obj tags; they join the matrix automatically.
    const forCert = (x) => !x.cert || x.cert === certId;
    const taggedLabs = (id, exact) => Object.values(labs).filter((l) => l.path === (path && path.id) && forCert(l) && (l.obj || []).some((t) => tagMatches(t, id, exact))).map((l) => l.id);
    // Try it exercises (a simulated terminal with a goal check) count as hands-on practice. Drills (identification rounds)
    // are listed too, but they do not satisfy the hands-on rule for configure, troubleshoot and diagnose objectives.
    const tagged = (key) => (id, exact) => Object.values(LI).filter((x) => x.path === path && forCert(x.l)).flatMap((x) => Object.entries(x.l[key] || {}).filter(([, t]) => forCert(t) && (t.obj || []).some((o) => tagMatches(o, id, exact))).map(([tid]) => `${x.id}/${tid}`));
    const taggedTries = tagged("tries"), taggedDrills = tagged("drills");
    // Lessons list the objectives they teach in covers, so the matrix needs no hand-kept lesson list for them.
    const taggedLessons = (id, exact) => Object.values(LI).filter((x) => x.path === path && forCert(x.l) && (x.l.covers || []).some((o) => tagMatches(o, id, exact))).map((x) => x.id);
    const cell = (id, exact) => {
      const e = map[id] || {};
      return {
        lessons: uniq([...pick(e.lessons, "lesson"), ...taggedLessons(id, exact)]), partial: pick(e.partial, "lesson"),
        tries: uniq([...pick(e.tries, "try"), ...taggedTries(id, exact)]), drills: taggedDrills(id, exact), labs: uniq([...pick(e.labs, "lab"), ...taggedLabs(id, exact)]),
        questions: qs.filter((q) => tagMatches(q.obj, id, exact)).map((q) => q.id),
        cards: cards.filter((c) => tagMatches(c.obj, id, exact)).map((c) => c.id),
        gap: e.gap || ""
      };
    };
    const rows = bp.objectives.map(([id, d, verb, label, subs]) => {
      const r = Object.assign({ id, d, verb, label }, cell(id, false));
      r.subs = (subs || []).map(([sid, sverb, slabel]) => Object.assign({ id: sid, verb: sverb || verb, label: slabel }, cell(sid, true)));
      r.subs.forEach((s) => { s.lessonOk = s.lessons.length > 0; s.practiced = s.labs.length + s.tries.length > 0; });
      r.handsOn = HANDS_ON.test(verb) || r.subs.some((s) => HANDS_ON.test(s.verb));
      r.allLabs = uniq([...r.labs, ...r.subs.flatMap((s) => s.labs)]); r.allTries = uniq([...r.tries, ...r.subs.flatMap((s) => s.tries)]); r.allDrills = uniq([...r.drills, ...r.subs.flatMap((s) => s.drills)]);
      r.allLessons = uniq([...r.lessons, ...r.subs.flatMap((s) => s.lessons)]);
      r.lessonOk = r.subs.length ? r.subs.every((s) => s.lessonOk) : r.lessons.length > 0;
      r.lessonPartial = !r.lessonOk && (r.allLessons.length > 0 || r.partial.length > 0 || r.subs.some((s) => s.partial.length));
      r.practiceOk = r.allLabs.length + r.allTries.length > 0;
      r.questionsOk = r.questions.length >= MIN_Q;
      r.cardCount = r.cards.length;
      return r;
    });
    const legacy = (bp.legacy || []).map(([id, d, label]) => Object.assign({ id, d, label }, cell(id, true)));
    const n = rows.length, hands = rows.filter((r) => r.handsOn);
    const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
    const subsAll = rows.flatMap((r) => r.subs);
    const domains = bp.domains.map((dm, i) => {
      const rs = rows.filter((r) => r.d === i + 1); const dq = qs.filter((q) => q.domain === (cert.domains[i] || [])[0]).length;
      return { n: i + 1, name: dm.name, label: (cert.domains[i] || [dm.name])[0], target: dm.target, range: dm.range || null, objectives: rs.length,
        lessonOk: rs.filter((r) => r.lessonOk).length, handsOn: rs.filter((r) => r.handsOn).length, practiceOk: rs.filter((r) => r.handsOn && r.practiceOk).length,
        questionsOk: rs.filter((r) => r.questionsOk).length, bank: dq, bankPct: qs.length ? Math.round((1000 * dq) / qs.length) / 10 : 0,
        cards: cards.filter((c) => c.domain === (cert.domains[i] || [])[0]).length };
    });
    const summary = {
      objectives: n, subObjectives: subsAll.length,
      lesson: rows.filter((r) => r.lessonOk).length, lessonPct: pct(rows.filter((r) => r.lessonOk).length, n),
      partial: rows.filter((r) => r.lessonPartial).length,
      handsOn: hands.length, practice: hands.filter((r) => r.practiceOk).length, practicePct: pct(hands.filter((r) => r.practiceOk).length, hands.length),
      questions: rows.filter((r) => r.questionsOk).length, questionsPct: pct(rows.filter((r) => r.questionsOk).length, n),
      subsWithLesson: subsAll.filter((s) => s.lessonOk).length, subsLessonPct: pct(subsAll.filter((s) => s.lessonOk).length, subsAll.length),
      bank: qs.length, untagged: qs.filter((q) => !q.obj).length, legacyQuestions: qs.filter((q) => /^L/.test(q.obj || "")).length,
      cards: cards.length, taggedCards: cards.filter((c) => c.obj).length
    };
    return { cert, bp, path: path || null, rows, legacy, domains, summary, missing, foundation: pick(map.foundation, "lesson") };
  };

  CL.coverageAll = () => Object.keys(CL.data.blueprints || {}).map((id) => CL.coverageFor(id)).filter(Boolean);
  CL.lessonPathOf = (id) => { const x = lessonIndex()[id]; return x ? x.path : null; };
})();
