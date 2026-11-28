// Static checks across all data: ids, references, domains, markers, banned characters. Usage: node validate.js <root>
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2];
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); for (const m of html.matchAll(/src="(data\/[^"]+\.js)"/g)) if (!files.includes(m[1])) files.push(m[1]);
files.push('js/coverage.js', 'js/sim.js', 'js/ui.js');
const ctx = load(root, files); const CL = ctx.CL; const errs = []; const warn = [];
const cat = Object.fromEntries(CL.data.catalog.map((c) => [c.id, c]));
const doms = (cert) => (cat[cert] ? cat[cert].domains.map((d) => d[0]) : []);
// questions: every simulator question needs cert, domain, obj, difficulty and why, and a well-formed format
const seen = new Set(); const TYPES = new Set(['single', 'multi', 'match', 'order']); const stems = new Map();
const COUNT = { 2: 'two', 3: 'three', 4: 'four' };
const str = (x) => typeof x === 'string' && x.trim().length > 0;
for (const q of CL.data.questions) {
  const t = q.type || 'single'; const where = `question ${q.id}`;
  if (seen.has(q.id)) errs.push(`duplicate question id ${q.id}`); seen.add(q.id);
  if (!cat[q.cert]) errs.push(`${where}: unknown cert ${q.cert}`);
  if (cat[q.cert] && !doms(q.cert).includes(q.domain)) errs.push(`${where}: domain "${q.domain}" not in ${q.cert}`);
  if (!str(q.q)) errs.push(`${where}: no question text`);
  if (!q.why || !String(q.why).trim()) errs.push(`${where}: no explanation (why)`);
  if (!q.obj) errs.push(`${where}: no objective (obj)`);
  if (![1, 2, 3].includes(q.difficulty)) errs.push(`${where}: difficulty must be 1, 2 or 3`);
  if (q.scenario != null && typeof q.scenario !== 'boolean') errs.push(`${where}: scenario must be true or false`);
  if (q.exhibit != null && !str(q.exhibit)) errs.push(`${where}: empty exhibit`);
  if (!TYPES.has(t)) { errs.push(`${where}: unknown type ${t}`); continue; }
  if (t === 'single' || t === 'multi') {
    if (!Array.isArray(q.c) || q.c.length < (t === 'multi' ? 4 : 2) || !q.c.every(str)) errs.push(`${where}: choices`);
    else if (new Set(q.c.map((x) => x.trim().toLowerCase())).size !== q.c.length) errs.push(`${where}: two choices have the same text`);
    if (t === 'single' && !(Number.isInteger(q.a) && q.a >= 0 && q.a < (q.c || []).length)) errs.push(`${where}: answer index`);
    if (t === 'multi') {
      const ok = Array.isArray(q.a) && q.a.length >= 2 && q.a.length < (q.c || []).length && new Set(q.a).size === q.a.length && q.a.every((i) => Number.isInteger(i) && i >= 0 && i < q.c.length);
      if (!ok) errs.push(`${where}: multiple-response answers must be two or more distinct choice indexes`);
      else if (!new RegExp(`\\(Choose ${COUNT[q.a.length]}\\.\\)`).test(q.q)) errs.push(`${where}: the question must say (Choose ${COUNT[q.a.length] || q.a.length}.)`);
    }
  } else if (t === 'match') {
    if (!Array.isArray(q.pairs) || q.pairs.length < 3 || !q.pairs.every((p) => Array.isArray(p) && p.length === 2 && str(p[0]) && str(p[1]))) errs.push(`${where}: matching needs three or more [left, right] pairs`);
    else { const rights = q.pairs.map((p) => p[1]).concat(q.extra || []); if (new Set(rights).size !== rights.length) errs.push(`${where}: matching answers must be unique`); if (new Set(q.pairs.map((p) => p[0])).size !== q.pairs.length) errs.push(`${where}: matching items must be unique`); if (q.extra && !q.extra.every(str)) errs.push(`${where}: extra matching answers must be text`); }
  } else if (t === 'order') {
    if (!Array.isArray(q.items) || q.items.length < 3 || !q.items.every(str) || new Set(q.items).size !== q.items.length) errs.push(`${where}: ordering needs three or more unique items`);
  }
  for (const txt of [q.q, q.why, q.exhibit || '', ...(q.c || []), ...(q.items || []), ...((q.pairs || []).flat()), ...(q.extra || [])]) {
    if (typeof txt === 'string' && /[\u2014`]|\$\{/.test(txt)) { errs.push(`${where}: em dash, backtick or template marker in text`); break; }
  }
  if (str(q.q)) { const k = q.cert + '|' + q.q.trim().toLowerCase().replace(/\s+/g, ' '); if (stems.has(k) && !q.exhibit) errs.push(`${where}: same question text as ${stems.get(k)}`); stems.set(k, q.id); }
}
// blueprints and the coverage map
const BP = CL.data.blueprints || {}; const COV = CL.data.coverage || {};
for (const c of CL.data.catalog) {
  const bp = BP[c.id]; if (!bp) { errs.push(`cert ${c.id}: no blueprint in data/blueprints.js`); continue; }
  if (bp.domains.length !== c.domains.length) errs.push(`blueprint ${c.id}: ${bp.domains.length} domains but the catalog lists ${c.domains.length}`);
  const tsum = bp.domains.reduce((n, d) => n + d.target, 0); if (Math.abs(tsum - 100) > 0.6) errs.push(`blueprint ${c.id}: domain targets add up to ${tsum}`);
  if (!/^https:\/\//.test(bp.source || '')) errs.push(`blueprint ${c.id}: no https source`);
  const ids = new Map(); // id -> domain number
  for (const o of bp.objectives) {
    const [id, d, verb, label, subs] = o;
    if (ids.has(id)) errs.push(`blueprint ${c.id}: duplicate objective ${id}`); ids.set(id, d);
    if (!(d >= 1 && d <= bp.domains.length)) errs.push(`blueprint ${c.id}: objective ${id} has domain ${d}`);
    if (!verb || !label) errs.push(`blueprint ${c.id}: objective ${id} needs a verb and a label`);
    for (const sb of subs || []) { if (ids.has(sb[0])) errs.push(`blueprint ${c.id}: duplicate sub-objective ${sb[0]}`); if (!sb[0].startsWith(id)) errs.push(`blueprint ${c.id}: sub-objective ${sb[0]} is not under ${id}`); ids.set(sb[0], d); }
  }
  for (const [id, d] of bp.legacy || []) { if (ids.has(id)) errs.push(`blueprint ${c.id}: legacy id ${id} clashes`); ids.set(id, d); }
  for (const k of Object.keys(COV[c.id] || {})) if (k !== 'foundation' && !ids.has(k)) errs.push(`coverage ${c.id}: "${k}" is not an objective in the blueprint`);
  for (const q of CL.data.questions.filter((x) => x.cert === c.id && x.obj)) {
    if (!ids.has(q.obj)) { errs.push(`question ${q.id}: objective ${q.obj} is not in the ${c.id} blueprint`); continue; }
    const qd = c.domains.findIndex((dd) => dd[0] === q.domain) + 1;
    if (qd && ids.get(q.obj) !== qd) errs.push(`question ${q.id}: objective ${q.obj} belongs to domain ${ids.get(q.obj)} but the question is in domain ${qd}`);
  }
}
for (const k of Object.keys(COV)) if (!cat[k]) errs.push(`coverage: unknown cert ${k}`);
if (typeof CL.coverageFor === 'function') for (const cv of CL.coverageAll()) for (const m of cv.missing) errs.push(`coverage reference not found: ${m}`);
// paths
const labIds = new Set(CL.data.labs.map((l) => l.id));
const labSeen = new Set(); for (const l of CL.data.labs) { if (labSeen.has(l.id)) errs.push(`duplicate lab ${l.id}`); labSeen.add(l.id); }
for (const p of CL.data.paths) {
  const D = doms(p.cert); if (!D.length) errs.push(`path ${p.id}: cert ${p.cert} has no domains`);
  const used = new Set();
  for (const m of p.modules) {
    if (m.domain && !D.includes(m.domain)) errs.push(`path ${p.id} module ${m.id}: domain "${m.domain}"`);
    for (const it of m.items) {
      if (it.startsWith('lab:')) { const id = it.slice(4); if (!labIds.has(id)) errs.push(`path ${p.id} module ${m.id}: missing lab ${id}`); else { const lab = CL.data.labs.find((x) => x.id === id); if (lab.path !== p.id) errs.push(`lab ${id} path is ${lab.path}, listed in ${p.id}`); } }
      else { if (!p.lessons[it]) errs.push(`path ${p.id} module ${m.id}: missing lesson ${it}`); if (used.has(it)) errs.push(`path ${p.id}: lesson ${it} listed twice`); used.add(it); }
    }
  }
  for (const [lid, l] of Object.entries(p.lessons)) {
    if (!used.has(lid)) warn.push(`path ${p.id}: lesson ${lid} not in any module`);
    if (l.domain && !D.includes(l.domain)) errs.push(`lesson ${lid}: domain "${l.domain}"`);
    const markers = [...String(l.body).matchAll(/\[\[try:([\w-]+)\]\]/g)].map((x) => x[1]);
    for (const mk of markers) if (!(l.tries || {})[mk]) errs.push(`lesson ${lid}: marker ${mk} has no try`);
    for (const t of Object.keys(l.tries || {})) if (!markers.includes(t)) errs.push(`lesson ${lid}: try ${t} has no marker`);
    if (/`|\$\{/.test(l.body)) errs.push(`lesson ${lid}: backtick or template in body`);
    for (const q of l.quiz || []) if (!(q.a >= 0 && q.a < q.c.length)) errs.push(`lesson ${lid}: quiz answer index`);
  }
  for (const c of p.cards || []) if (!D.includes(c[2])) errs.push(`path ${p.id} card "${c[0]}": domain "${c[2]}"`);
  const labs = CL.data.labs.filter((l) => l.path === p.id);
  for (const l of labs) if (!p.modules.some((m) => m.items.includes('lab:' + l.id))) warn.push(`lab ${l.id} not in any module of ${p.id}`);
  console.log(`${p.id}: ${p.modules.length} modules, ${Object.keys(p.lessons).length} lessons, ${Object.values(p.lessons).reduce((n, l) => n + Object.keys(l.tries || {}).length, 0)} tries, ${labs.length} labs, ${(p.cards || []).length} cards, ${CL.data.questions.filter((q) => q.cert === p.cert).length} questions`);
}
// banned characters in user-facing data files
for (const f of fs.readdirSync(path.join(root, 'data'))) { const t = fs.readFileSync(path.join(root, 'data', f), 'utf8'); const n = (t.match(/\u2014/g) || []).length; if (n) errs.push(`${f}: ${n} em dashes`); }
for (const f of ['index.html', 'js/app.js', 'js/ui.js', 'js/coverage.js', 'js/views-learn.js', 'js/views-practice.js', 'js/views-track.js', 'js/views-coverage.js']) { const t = fs.readFileSync(path.join(root, f), 'utf8'); const n = (t.match(/\u2014/g) || []).length; if (n) errs.push(`${f}: ${n} em dashes`); }
warn.forEach((w) => console.log('WARN ' + w)); errs.forEach((e) => console.log('ERR  ' + e)); console.log(errs.length ? `${errs.length} errors` : 'no errors'); process.exitCode = errs.length ? 1 : 0;
