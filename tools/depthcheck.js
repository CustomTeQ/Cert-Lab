// Depth rule check (rebuild brief, November 27, 2026): every official sub-objective of a priority path is taught, not
// just named. For each sub-objective (or objective, when it has none) one lesson that lists it in covers must have:
//   1. its own section, a heading tagged with the id, for example "## Spine and leaf [1.6b]";
//   2. a definition and a worked example or table in that section (a table, a code block or an "Example" paragraph);
//   3. an exam-trap note tagged with the id, "!exam[1.6b]: ...";
//   4. practice: two or more quick checks or drill rounds tagged with the id, or a Try it exercise or lab tagged with it.
// Lessons must also stay readable: at most 12 minutes, by the stated time and by an estimate from their length.
// Usage: node tools/depthcheck.js <root> [--strict pathId,pathId]   (strict paths fail the run on any gap)
const fs = require('fs'); const path = require('path'); const { load } = require('./harness');
const root = process.argv[2] || '.'; const si = process.argv.indexOf('--strict'); const strict = si > 0 ? (process.argv[si + 1] || '').split(',').filter(Boolean) : [];
const files = ['js/core.js', 'data/catalog.js', 'data/questions.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/src="(data\/[^"]+\.js)"/g)) if (!files.includes(m[1])) files.push(m[1]);
const CL = load(root, files).CL;
const PRIORITY_PATHS = (process.argv.find((a) => a.startsWith('--paths=')) || '--paths=netplus,aplus,ccna').slice(8).split(',');
const MAX_MIN = 12;
const idsIn = (s) => s.split(/\s*,\s*/);
function sections(body) {
  const lines = body.split('\n'); const out = [];
  lines.forEach((line, i) => { const m = line.match(/^(#{2,4})\s+(.*?)\s*\[((?:\d+\.\d+[a-z]?)(?:\s*,\s*\d+\.\d+[a-z]?)*)\]\s*$/); if (m) out.push({ level: m[1].length, ids: idsIn(m[3]), start: i }); });
  out.forEach((s, k) => { let end = lines.length; for (let j = s.start + 1; j < lines.length; j++) { const h = lines[j].match(/^(#{2,4})\s/); if (h && h[1].length <= s.level) { end = j; break; } } s.text = lines.slice(s.start + 1, end).join('\n'); });
  return out;
}
const estimate = (l) => { const words = String(l.body || '').split(/\s+/).filter(Boolean).length; const rounds = Object.values(l.drills || {}).reduce((n, d) => n + d.rounds.length, 0);
  return Math.round((words / 200 + (l.quiz || []).length * 0.35 + rounds * 0.25 + Object.keys(l.tries || {}).length * 2.5) * 10) / 10; };
let fail = false; const report = [];
for (const pid of PRIORITY_PATHS) {
  const p = CL.data.paths.find((x) => x.id === pid); if (!p) { report.push(`${pid}: no path yet`); if (strict.includes(pid)) fail = true; continue; }
  const certs = p.certs || [p.cert]; const labs = CL.data.labs.filter((x) => x.path === pid);
  const problems = []; let total = 0, ok = 0;
  for (const [id, l] of Object.entries(p.lessons)) {
    const est = estimate(l); if ((l.mins || 0) > MAX_MIN || est > MAX_MIN + 0.5) problems.push(`lesson ${id}: ${l.mins} min stated, about ${est} min estimated; split it`);
  }
  for (const certId of certs) {
    const bp = CL.data.blueprints[certId]; if (!bp) continue;
    for (const [oid, , , label, subs] of bp.objectives) {
      for (const [sid, slabel] of (subs && subs.length ? subs.map((s) => [s[0], s[2]]) : [[oid, label]])) {
        total++;
        const cands = Object.entries(p.lessons).filter(([, l]) => (l.covers || []).includes(sid) && (!l.cert || l.cert === certId));
        if (!cands.length) { problems.push(`${certId} ${sid} (${slabel}): no lesson lists it in covers`); continue; }
        const why = [];
        const good = cands.some(([lid, l]) => {
          const body = String(l.body || ''); const secs = sections(body).filter((s) => s.ids.includes(sid)); const miss = [];
          if (!secs.length) miss.push('no tagged section');
          else if (!secs.some((s) => /^\s*\|/m.test(s.text) || /^(```|~~~)/m.test(s.text) || /^\s*(\*\*)?(Worked )?example/im.test(s.text))) miss.push('no table, code or example in its section');
          if (!new RegExp(`^!exam\\[[^\\]]*\\b${sid.replace('.', '\\.')}(?![a-z0-9])[^\\]]*\\]`, 'm').test(body)) miss.push('no exam-trap note');
          const checks = (l.quiz || []).filter((q) => q.obj === sid).length + Object.values(l.drills || {}).reduce((n, d) => n + d.rounds.filter((r) => r.obj === sid).length, 0);
          const exercise = Object.values(l.tries || {}).some((t) => (t.obj || []).includes(sid)) || labs.some((x) => (x.obj || []).includes(sid) && (!x.cert || x.cert === certId));
          if (checks < 2 && !exercise) miss.push(`${checks} practice item${checks === 1 ? '' : 's'} (needs 2, or an exercise)`);
          if (miss.length) why.push(`${lid}: ${miss.join(', ')}`);
          return !miss.length;
        });
        if (good) ok++; else problems.push(`${certId} ${sid} (${slabel}): ${why.join('; ')}`);
      }
    }
  }
  report.push(`${pid}: ${ok} of ${total} sub-objectives taught to depth; ${Object.keys(p.lessons).length} lessons`);
  problems.forEach((x) => report.push('  ' + x));
  if (strict.includes(pid) && problems.length) fail = true;
}
console.log(report.join('\n'));
if (fail) { console.log('depthcheck: strict paths have gaps'); process.exit(1); }
