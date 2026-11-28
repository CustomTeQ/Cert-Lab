// Counts what the site contains and how much of each official blueprint it covers.
// Usage: node tools/audit.js <root> [--json] [--summary] [--gate]
//   --json     machine-readable output
//   --summary  Markdown for the GitHub Actions run summary
//   --gate     exit 1 if any simulator bank is below its minimum or any domain drifts more than 3 points from its target
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2] || '.'; const flags = new Set(process.argv.slice(3));
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/src="(data\/[^"]+\.js)"/g)) if (!files.includes(m[1])) files.push(m[1]);
files.push('js/coverage.js', 'js/sim.js', 'js/ui.js');
const ctx = load(root, files); const CL = ctx.CL;
// Rebuild rules (brief of November 27, 2026). Priority banks have minimums; every other bank is in maintenance and must
// never end up smaller than it was when the pass started (the counts on main, commit 055780f).
const PRIORITY = { netplus: 300, aplus: 150, 'aplus-core2': 150, ccna: 300 };
// Priority certs whose bank work is finished: from here on the minimum is enforced, not just reported.
const FINISHED = ['ccna', 'netplus'];
const START = { aplus: 8, netplus: 27, secplus: 10, serverplus: 4, 'ccst-it': 4, 'ccst-net': 4, ccna: 31, clf: 5, saa: 5, soa: 5, 'md-102': 25, 'az-802': 32, 'az-900': 4, 'sc-900': 4, 'az-104': 4, 'sc-300': 4, 'gws-assoc': 4, itil4: 4, encor: 9 };
const FULL = Object.keys(PRIORITY); const MIN = (id) => PRIORITY[id] || START[id] || 0; const DRIFT = 3; const SCEN = 40;
const out = { generated: new Date().toISOString().slice(0, 10), certs: [], paths: [], totals: {} };
for (const c of CL.data.catalog) {
  const all = CL.data.questions.filter((q) => q.cert === c.id); const qs = CL.simPool(c.id); const n = qs.length; const bp = (CL.data.blueprints || {})[c.id];
  const doms = c.domains.map(([name], i) => { const k = qs.filter((q) => q.domain === name).length; const target = bp ? bp.domains[i].target : null; const pct = n ? Math.round((k / n) * 1000) / 10 : 0; return { name, target, count: k, pct, drift: target == null ? null : Math.round((pct - target) * 10) / 10 }; });
  const types = {}; qs.forEach((q) => { const t = q.type || 'single'; types[t] = (types[t] || 0) + 1; });
  const cv = CL.coverageFor ? CL.coverageFor(c.id) : null;
  const diff = { 1: 0, 2: 0, 3: 0 }; qs.forEach((q) => { if (diff[q.difficulty] != null) diff[q.difficulty]++; }); const scen = qs.filter((q) => q.scenario).length;
  out.certs.push({ id: c.id, name: c.name, code: c.code, exam: bp ? bp.exam : null, bank: n, legacy: all.length - n, minimum: MIN(c.id), full: FULL.includes(c.id), withObj: qs.filter((q) => q.obj).length, withDifficulty: qs.filter((q) => q.difficulty).length,
    difficulty: diff, scenario: scen, scenarioPct: n ? Math.round((1000 * scen) / n) / 10 : 0, exhibits: qs.filter((q) => q.exhibit).length, types, domains: doms, maxDrift: Math.max(0, ...doms.map((d) => Math.abs(d.drift || 0))), path: c.path || null, coverage: cv ? cv.summary : null });
}
for (const p of CL.data.paths) {
  const lessons = Object.values(p.lessons); const labs = CL.data.labs.filter((l) => l.path === p.id);
  out.paths.push({ id: p.id, cert: p.cert, modules: p.modules.length, lessons: lessons.length, quiz: lessons.reduce((n, l) => n + (l.quiz || []).length, 0), tries: lessons.reduce((n, l) => n + Object.keys(l.tries || {}).length, 0), labs: labs.length,
    ticketLabs: labs.filter((l) => l.ticket || /ticket|troubleshoot|broken|fix/i.test(l.title + ' ' + (l.summary || ''))).length, timedLabs: labs.filter((l) => l.timed).length,
    cards: (p.cards || []).length, cardsWithObj: (p.cards || []).filter((c) => c[3]).length, minutes: lessons.reduce((n, l) => n + (l.mins || 0), 0), maxMins: Math.max(...lessons.map((l) => l.mins || 0)) });
}
out.totals = { bank: CL.data.questions.length, sim: out.certs.reduce((n, c) => n + c.bank, 0), lessons: out.paths.reduce((n, p) => n + p.lessons, 0), labs: CL.data.labs.length, tries: out.paths.reduce((n, p) => n + p.tries, 0), cards: out.paths.reduce((n, p) => n + p.cards, 0),
  objectives: out.certs.reduce((n, c) => n + (c.coverage ? c.coverage.objectives : 0), 0) };
const gateFails = [];
for (const c of out.certs) {
  const total = c.bank + c.legacy; const prio = !!PRIORITY[c.id]; const done = prio && c.bank >= c.minimum;
  if (prio && FINISHED.includes(c.id) && c.bank < c.minimum) gateFails.push(`${c.id}: bank ${c.bank} is below its minimum of ${c.minimum}`);
  // A+ was one entry when the pass started; its eight questions are now split across the two cores.
  if (!prio && total < (START[c.id] || 0)) gateFails.push(`${c.id}: bank ${total} is smaller than at the start of the rebuild (${START[c.id]})`);
  if (c.id === 'aplus' || c.id === 'aplus-core2') { const both = out.certs.filter((x) => x.id === 'aplus' || x.id === 'aplus-core2').reduce((n, x) => n + x.bank + x.legacy, 0); if (both < START.aplus) gateFails.push(`A+: ${both} questions across both cores, fewer than the ${START.aplus} at the start`); }
  if (c.withObj < c.bank || c.withDifficulty < c.bank) gateFails.push(`${c.id}: questions without obj or difficulty`);
  if (done) {
    if (c.scenarioPct < SCEN) gateFails.push(`${c.id}: ${c.scenarioPct}% scenario questions, needs ${SCEN}%`);
    for (const d of c.domains) if (d.drift != null && Math.abs(d.drift) > DRIFT) gateFails.push(`${c.id}: "${d.name}" is ${d.pct}% of the bank, target ${d.target}% (off by ${Math.abs(d.drift)})`);
  }
  c.priority = prio; c.status = !prio ? 'maintenance' : done ? 'minimum met' : 'in progress';
}
out.gate = { priority: PRIORITY, finished: FINISHED, start: START, maxDrift: DRIFT, scenarioMinimum: SCEN, failures: gateFails };
const f1 = (x) => (x == null ? 'n/a' : `${x}%`);
if (flags.has('--json')) { console.log(JSON.stringify(out, null, 1)); }
else if (flags.has('--summary')) {
  const L = [];
  L.push('## Cert Lab content and coverage', '', `Bank: **${out.totals.sim}** simulator questions (plus ${out.totals.bank - out.totals.sim} legacy practice questions) · Lessons: **${out.totals.lessons}** · Labs: **${out.totals.labs}** · Try it exercises: **${out.totals.tries}** · Flashcards: **${out.totals.cards}** · Blueprint objectives: **${out.totals.objectives}**`, '');
  L.push('| Track | Exam | Status | Bank (minimum) | Largest domain drift | Scenario | Formats | Lesson | Hands-on | 5+ questions |', '|---|---|---|---|---|---|---|---|---|---|');
  const fm = (c) => Object.entries(c.types).map(([k, v]) => `${k} ${v}`).join(', ') + (c.exhibits ? `, exhibits ${c.exhibits}` : '');
  for (const c of out.certs) { const s = c.coverage || {}; L.push(`| ${c.name} | ${c.exam || c.code} | ${c.status} | ${c.bank} (${c.minimum}) | ${c.bank ? c.maxDrift + ' points' : 'n/a'} | ${c.scenarioPct}% | ${fm(c)} | ${f1(s.lessonPct)} | ${s.handsOn ? f1(s.practicePct) + ` (${s.practice} of ${s.handsOn})` : 'n/a'} | ${f1(s.questionsPct)} |`); }
  L.push('', '| Path | Lessons | Tries | Labs | Ticket labs | Flashcards | Longest lesson |', '|---|---|---|---|---|---|---|');
  for (const p of out.paths) L.push(`| ${p.id} | ${p.lessons} | ${p.tries} | ${p.labs} | ${p.ticketLabs} | ${p.cards} | ${p.maxMins} min |`);
  L.push('', gateFails.length ? `Gate failures (${gateFails.length}): ` + gateFails.join('; ') : `Gate passed: finished priority banks at their minimums with every domain within ${DRIFT} points, and no maintenance bank smaller than at the start.`);
  console.log(L.join('\n'));
} else {
  console.log('BANK (simulator pool) and BLUEPRINT COVERAGE');
  console.log('cert         bank  min  legacy scen%  multi match order exhib  d1/d2/d3     lesson   hands-on        5+ questions  maxDrift');
  for (const c of out.certs) { const s = c.coverage || {}; console.log(`${c.id.padEnd(12)} ${String(c.bank).padStart(4)} ${String(c.minimum).padStart(4)} ${String(c.legacy).padStart(6)} ${String(c.scenarioPct).padStart(5)}  ${String(c.types.multi || 0).padStart(5)} ${String(c.types.match || 0).padStart(5)} ${String(c.types.order || 0).padStart(5)} ${String(c.exhibits).padStart(5)}  ${(c.difficulty[1] + '/' + c.difficulty[2] + '/' + c.difficulty[3]).padEnd(11)}  ${f1(s.lessonPct).padStart(6)}   ${(s.handsOn ? `${f1(s.practicePct)} (${s.practice}/${s.handsOn})` : 'n/a').padEnd(14)}  ${f1(s.questionsPct).padStart(6)}        ${c.maxDrift}`); }
  console.log(`total questions: ${out.totals.bank} (simulator pool ${out.totals.sim}, legacy ${out.totals.bank - out.totals.sim}); blueprint objectives: ${out.totals.objectives}`);
  console.log('\nPATHS'); console.log('path     modules lessons quiz tries labs ticketLabs cards cardsObj minutes maxLessonMins');
  for (const p of out.paths) console.log(`${p.id.padEnd(8)} ${String(p.modules).padStart(7)} ${String(p.lessons).padStart(7)} ${String(p.quiz).padStart(4)} ${String(p.tries).padStart(5)} ${String(p.labs).padStart(4)} ${String(p.ticketLabs).padStart(10)} ${String(p.cards).padStart(5)} ${String(p.cardsWithObj).padStart(8)} ${String(p.minutes).padStart(7)} ${String(p.maxMins).padStart(13)}`);
  console.log('\nDOMAIN SPREAD OF THE BANK (count, share of bank vs target)');
  for (const c of out.certs) console.log(`${c.id}: ` + c.domains.map((d) => `${d.name.slice(0, 26)} ${d.count} (${d.pct}% vs ${d.target}%)`).join(' | '));
  console.log(`\nGATE: ${gateFails.length ? gateFails.length + ' failure(s)' : 'passed'}`); for (const f of gateFails) console.log('  ' + f);
}
if (flags.has('--gate') && gateFails.length) { console.error(gateFails.join('\n')); process.exitCode = 1; }
