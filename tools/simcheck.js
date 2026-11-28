// Command-line checks for the exam simulator model in js/sim.js: scoring of every question format, the simulator pool,
// domain-balanced runs and the rule that full-length runs never repeat the previous full run until the bank runs out.
// Usage: node tools/simcheck.js <root>
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2] || '.';
const files = ['js/core.js', 'data/catalog.js', 'data/questions.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/src="(data\/[^"]+\.js)"/g)) if (!files.includes(m[1])) files.push(m[1]);
files.push('js/sim.js');
const ctx = load(root, files); const CL = ctx.CL; const fails = []; let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) fails.push(msg); };
CL.save = () => {}; // keep the test run in memory

// 1. scoring for each format
const single = { c: ['a', 'b', 'c', 'd'], a: 2 };
ok(CL.isCorrect(single, 2) && !CL.isCorrect(single, 1) && !CL.isAnswered(single, null), 'single choice scoring');
const multi = { type: 'multi', c: ['a', 'b', 'c', 'd', 'e'], a: [0, 3] };
ok(CL.isCorrect(multi, [3, 0]) && !CL.isCorrect(multi, [0]) && !CL.isCorrect(multi, [0, 3, 4]) && !CL.isAnswered(multi, []), 'multiple response scoring');
const match = { type: 'match', pairs: [['x', '1'], ['y', '2'], ['z', '3']], extra: ['4'] };
ok(CL.isCorrect(match, [0, 1, 2]) && !CL.isCorrect(match, [0, 2, 1]) && !CL.isAnswered(match, [0, null, 2]) && !CL.isCorrect(match, [0, 1, 3]), 'matching scoring');
const order = { type: 'order', items: ['p', 'q', 'r', 's'] };
ok(CL.isCorrect(order, [0, 1, 2, 3]) && !CL.isCorrect(order, [1, 0, 2, 3]) && !CL.isAnswered(order, [0, 1]), 'ordering scoring');
const seeded = CL.seededOrder(5, 'abc'); ok(seeded.length === 5 && new Set(seeded).size === 5 && !seeded.every((v, i) => v === i), 'seeded display order is a real shuffle');

// 2. every question in every bank can be answered correctly by its own key
for (const q of CL.data.questions) {
  const t = CL.qType(q); const key = t === 'single' ? q.a : t === 'multi' ? q.a.slice() : t === 'match' ? q.pairs.map((p, i) => i) : q.items.map((p, i) => i);
  ok(CL.isCorrect(q, key), `question ${q.id}: its own answer key does not score as correct`);
}

// 3. simulator pools exclude legacy topics, and A+ parts split the pool
for (const c of CL.data.catalog) {
  const pool = CL.simPool(c.id); ok(pool.every((q) => !/^L/.test(q.obj || '')), `${c.id}: legacy question in the simulator pool`);
  if (c.parts) { const sum = c.parts.reduce((n, p) => n + CL.simPool(c.id, p.id).length, 0); ok(sum === pool.length, `${c.id}: parts do not add up to the whole pool`); }
}

// 4. full-length runs: balanced by domain, and no repeats of the previous full run until the bank is used up
let runsChecked = 0;
for (const c of CL.data.catalog) {
  const parts = c.parts ? c.parts.map((p) => p.id) : [null];
  for (const part of parts) {
    const pool = CL.simPool(c.id, part); if (pool.length < 5) continue;
    CL.state.examCycle = {};
    const pl = CL.examPlan(c.id, part, 'full'); const n = pl.n; const rounds = Math.max(3, Math.ceil(pool.length / n) + 2);
    let prev = null; let seenInCycle = new Set();
    for (let r = 0; r < rounds; r++) {
      const before = CL.examCycleInfo(c.id, part, 'full');
      const run = CL.drawExamRun(c.id, part, 'full', n); runsChecked++;
      const ids = run.map((q) => q.id);
      ok(ids.length === n && new Set(ids).size === n, `${c.id}${part ? ' ' + part : ''}: full run ${r + 1} has ${ids.length} questions or duplicates`);
      if (prev) {
        const overlap = ids.filter((id) => prev.has(id)).length;
        // a repeat of the previous run is allowed only when the bank cannot fill the run with other questions
        const allowed = Math.max(0, n - (pool.length - prev.size));
        ok(overlap <= allowed, `${c.id}${part ? ' ' + part : ''}: full run ${r + 1} repeats ${overlap} questions from the previous run (allowed ${allowed})`);
      }
      if (before.fresh >= n) { ok(ids.every((id) => !seenInCycle.has(id)), `${c.id}: run ${r + 1} reused a question before the bank was exhausted`); ids.forEach((id) => seenInCycle.add(id)); }
      else seenInCycle = new Set(ids.slice(0));
      prev = new Set(ids);
      if (n === pl.count && pool.length >= n * 2) {
        const w = CL.examWeights(c.id, part); const want = CL.examQuotas(w, n); const have = {}; run.forEach((q) => (have[q.domain] = (have[q.domain] || 0) + 1));
        for (const d of Object.keys(want)) ok(Math.abs((have[d] || 0) - want[d]) <= Math.max(2, Math.round(n * 0.03)), `${c.id}: full run ${r + 1} has ${have[d] || 0} questions from "${d}", target ${want[d]}`);
      }
    }
  }
}
console.log(`simcheck: ${checks} checks, ${runsChecked} simulated full-length runs across ${CL.data.catalog.length} tracks`);
if (fails.length) { for (const f of fails.slice(0, 40)) console.log('FAIL ' + f); console.log(`${fails.length} failures`); process.exit(1); }
console.log('simcheck passed');
