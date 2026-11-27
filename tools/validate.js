// Static checks across all data: ids, references, domains, markers, banned characters. Usage: node validate.js <root>
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2];
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); for (const m of html.matchAll(/src="(data\/(?:path|labs)-[^"]+\.js)"/g)) files.push(m[1]);
files.push('data/atlas.js', 'data/guides.js', 'data/extras.js', 'js/ui.js');
const ctx = load(root, files); const CL = ctx.CL; const errs = []; const warn = [];
const cat = Object.fromEntries(CL.data.catalog.map((c) => [c.id, c]));
const doms = (cert) => (cat[cert] ? cat[cert].domains.map((d) => d[0]) : []);
// questions
const seen = new Set();
for (const q of CL.data.questions) {
  if (seen.has(q.id)) errs.push(`duplicate question id ${q.id}`); seen.add(q.id);
  if (!cat[q.cert]) errs.push(`question ${q.id}: unknown cert ${q.cert}`);
  if (!Array.isArray(q.c) || q.c.length < 2) errs.push(`question ${q.id}: choices`);
  if (!(q.a >= 0 && q.a < q.c.length)) errs.push(`question ${q.id}: answer index`);
  if (cat[q.cert] && !doms(q.cert).includes(q.domain)) errs.push(`question ${q.id}: domain "${q.domain}" not in ${q.cert}`);
}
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
for (const f of ['index.html', 'js/app.js', 'js/ui.js', 'js/views-learn.js', 'js/views-practice.js', 'js/views-track.js']) { const t = fs.readFileSync(path.join(root, f), 'utf8'); const n = (t.match(/\u2014/g) || []).length; if (n) errs.push(`${f}: ${n} em dashes`); }
warn.forEach((w) => console.log('WARN ' + w)); errs.forEach((e) => console.log('ERR  ' + e)); console.log(errs.length ? `${errs.length} errors` : 'no errors'); process.exitCode = errs.length ? 1 : 0;
