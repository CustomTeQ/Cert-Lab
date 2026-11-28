/* Exam simulator model: question formats, scoring, the simulator pool, domain-balanced selection and the
   no-repeat cycle. No DOM here, so tools/simcheck.js can test it from the command line.
   Formats: single (c, a), multi (c, a: [indexes]), match (pairs: [[left, right]], optional extra: [rights]),
   order (items listed in the right order). Any format may carry an exhibit. */
(function () {
  const CL = window.CL;
  const certById = (id) => CL.data.catalog.find((c) => c.id === id);
  const isLegacy = (q) => /^L/.test(q.obj || "");
  CL.isLegacyQ = isLegacy;
  const partOf = (cert, part, q) => { const c = certById(cert); const pt = c && c.parts && c.parts.find((x) => x.id === part); if (!pt) return true; return pt.domains.includes(c.domains.findIndex((d) => d[0] === q.domain)); };
  CL.simPool = (cert, part) => CL.data.questions.filter((q) => q.cert === cert).filter((q) => !isLegacy(q) && (!part || partOf(cert, part, q)));
  CL.qType = (q) => q.type || "single";
  CL.isAnswered = function (q, p) {
    const t = CL.qType(q); if (p == null) return false;
    if (t === "single") return typeof p === "number";
    if (t === "multi") return Array.isArray(p) && p.length > 0;
    if (t === "match") return Array.isArray(p) && p.length === q.pairs.length && p.every((x) => x != null && x !== "");
    if (t === "order") return Array.isArray(p) && p.length === q.items.length;
    return false;
  };
  CL.isCorrect = function (q, p) {
    if (!CL.isAnswered(q, p)) return false; const t = CL.qType(q);
    if (t === "single") return p === q.a;
    if (t === "multi") return [...p].sort((x, y) => x - y).join() === [...q.a].sort((x, y) => x - y).join();
    return p.every((x, i) => +x === i);
  };
  const seedOf = (str) => { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const seeded = (n, seed) => { const a = [...Array(n).keys()]; let x = seedOf(seed) || 1; for (let i = n - 1; i > 0; i--) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } if (n > 1 && a.every((v, i) => v === i)) a.push(a.shift()); return a; };
  CL.seededOrder = seeded;
  // [questions, minutes, note]. Where a vendor publishes no question count, the simulator uses a typical count and says so.
  const MS = "Microsoft says most exams have 40 to 60 questions; the simulator uses 50.";
  const EXAM_FACTS = {
    ccna: [100, 120, "Cisco does not publish the question count; the simulator uses 100."], encor: [100, 120, "Cisco does not publish the question count; the simulator uses 100."],
    "ccst-net": [45, 50, "Cisco does not publish the question count; the simulator uses 45."], "ccst-it": [45, 50, "Cisco does not publish the question count; the simulator uses 45."],
    netplus: [90, 90], secplus: [90, 90], serverplus: [90, 90], aplus: [90, 90, "Core 1 and Core 2 are separate exams of up to 90 questions in 90 minutes each, so pick one."],
    "az-802": [50, 100, MS + " Time is the 100 minutes Microsoft lists for exams without labs."], "md-102": [50, 100, MS], "az-104": [50, 100, MS], "sc-300": [50, 100, MS], "az-900": [50, 45, MS], "sc-900": [50, 45, MS],
    clf: [65, 90], saa: [65, 130], soa: [65, 130], "gws-assoc": [55, 120, "Google lists 50 to 60 questions; the simulator uses 55."], itil4: [40, 60]
  };
  const factsOf = (cert) => EXAM_FACTS[cert] || [60, 90, "The vendor does not publish a question count; the simulator uses 60."];
  CL.examFacts = factsOf;
  const partsOf = (cert) => { const c = certById(cert); return (c && c.parts) || null; };
  function weightsFor(cert, part) {
    const c = certById(cert); const bp = (CL.data.blueprints || {})[cert]; const pt = part && c.parts ? c.parts.find((x) => x.id === part) : null;
    const out = {}; c.domains.forEach(([name, w], i) => { if (!pt || pt.domains.includes(i)) out[name] = bp && bp.domains[i] ? bp.domains[i].target : w; }); return out;
  }
  function quotas(weights, n) {
    const names = Object.keys(weights); const tot = names.reduce((s2, d) => s2 + weights[d], 0) || 1;
    const raw = names.map((d) => (weights[d] / tot) * n); const base = raw.map(Math.floor); let left = n - base.reduce((s2, x) => s2 + x, 0);
    raw.map((x, i) => [x - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
    return Object.fromEntries(names.map((d, i) => [d, base[i]]));
  }
  // Picks k questions from list so that already plus the picks follow the blueprint weights as closely as the list allows.
  function balancedPick(list, k, weights, already) {
    const total = already.length + Math.min(k, list.length); const want = quotas(weights, total); const have = {};
    already.forEach((q) => (have[q.domain] = (have[q.domain] || 0) + 1));
    const byDom = {}; CL.shuffle(list).forEach((q) => (byDom[q.domain] = byDom[q.domain] || []).push(q));
    const out = [];
    while (out.length < k) {
      let best = null, gapBest = -Infinity;
      for (const d of Object.keys(byDom)) { if (!byDom[d].length) continue; const gap = (want[d] || 0) - (have[d] || 0) + Math.random() * 0.01; if (gap > gapBest) { gapBest = gap; best = d; } }
      if (best == null) break; out.push(byDom[best].pop()); have[best] = (have[best] || 0) + 1;
    }
    return out;
  }
  // Each mode keeps a cycle: questions already used in this cycle are skipped until the bank runs out, then a new cycle
  // starts and the previous run's questions are the last to be reused. Full-length runs therefore never repeat the
  // previous full-length run until every question in the bank has appeared.
  const cycleKey = (cert, part, mode) => [cert, part || "", mode].join("|");
  CL.examCycleInfo = function (cert, part, mode) {
    const pool = CL.simPool(cert, part); const cur = (CL.state.examCycle || {})[cycleKey(cert, part, mode)]; const ids = new Set(pool.map((q) => q.id));
    const used = cur ? cur.seen.filter((id) => ids.has(id)).length : 0; return { pool: pool.length, used, fresh: pool.length - used, rounds: cur ? cur.rounds : 1 };
  };
  CL.drawExamRun = function (cert, part, mode, n) {
    const pool = CL.simPool(cert, part); const weights = weightsFor(cert, part);
    const cyc = (CL.state.examCycle = CL.state.examCycle || {}); const key = cycleKey(cert, part, mode);
    const cur = cyc[key] || { seen: [], last: [], rounds: 1 }; const seen = new Set(cur.seen); const last = new Set(cur.last);
    const fresh = pool.filter((q) => !seen.has(q.id)); let picked, nextSeen, rounds = cur.rounds || 1;
    if (fresh.length >= n) { picked = balancedPick(fresh, n, weights, []); nextSeen = cur.seen.concat(picked.map((q) => q.id)); }
    else {
      picked = fresh.slice(); let used = new Set(picked.map((q) => q.id));
      picked = picked.concat(balancedPick(pool.filter((q) => !used.has(q.id) && !last.has(q.id)), n - picked.length, weights, picked));
      if (picked.length < n) { used = new Set(picked.map((q) => q.id)); picked = picked.concat(balancedPick(pool.filter((q) => !used.has(q.id)), n - picked.length, weights, picked)); }
      nextSeen = picked.map((q) => q.id); rounds++; // the new cycle starts with this run, so the next run avoids all of it
    }
    const live = new Set(pool.map((q) => q.id));
    cyc[key] = { seen: nextSeen.filter((id) => live.has(id)), last: picked.map((q) => q.id), rounds, at: CL.todayKey() }; CL.save();
    return CL.shuffle(picked);
  };
  function plan(cert, part, mode) {
    const pool = CL.simPool(cert, part).length; const [count, mins] = factsOf(cert); const pace = (mins * 60) / count; const base = { pool, count };
    if (mode === "quick") { const n = Math.min(10, pool); return { ...base, n, secs: n * 90, want: 10 }; }
    if (mode === "half") { const want = Math.round(count / 2); const n = Math.min(want, pool); return { ...base, n, want, secs: Math.round(n * pace) }; }
    if (mode === "full") { const n = Math.min(count, pool); return { ...base, n, want: count, secs: Math.round(n * pace), full: n >= count }; }
    const n = Math.min(20, pool); return { ...base, n, want: 20, secs: 0 };
  }
  CL.examPlan = plan; CL.examParts = partsOf; CL.examWeights = weightsFor; CL.examQuotas = quotas;
})();
