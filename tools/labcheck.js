// Runs lab plans against the engines without a browser. Usage: node labcheck.js <root> <plans.js> [labId]
const { load } = require('./harness'); const path = require('path');
const root = process.argv[2]; const plans = require(path.resolve(process.argv[3])); const only = process.argv[4];
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
const fs = require('fs'); const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); for (const m of html.matchAll(/src="(data\/(?:path|labs)-[^"]+\.js)"/g)) files.push(m[1]);
files.push('data/extras.js', 'js/ui.js');
const ctx = load(root, files); ctx.btoa = (x) => Buffer.from(x, 'binary').toString('base64'); ctx.atob = (x) => Buffer.from(x, 'base64').toString('binary');
const CL = ctx.CL; let fails = 0;
for (const lab of CL.data.labs) {
  if (only && lab.id !== only) continue; const plan = plans[lab.id]; if (!plan) continue;
  const L = new CL.net.Lab(lab.net || {}); lab.build(L, CL.engines); const stacks = {}; const history = []; const c = { lab: L, history, dev: (n) => L.dev(n) };
  const sess = (d) => { if (!stacks[d]) { const dev = L.dev(d); stacks[d] = [CL.engines[dev.engine].session(dev, dev.engine === 'ios' ? { priv: false } : {})]; } return stacks[d][stacks[d].length - 1]; };
  const live = lab.tasks.map(() => false); const transcript = [];
  const evalAll = () => lab.tasks.forEach((t, i) => { if (!live[i]) { try { live[i] = !!t.check(L, c); } catch (e) { live[i] = false; t._err = e.message; } } });
  let lastEdit = null;
  for (const [d, cmds] of plan) for (const line of cmds) {
    if (typeof line === 'object') { const msg = lastEdit.save(line.save); transcript.push(`${d} [saved] ${msg}`); evalAll(); continue; }
    const s = sess(d); const r = s.exec(line); if (r.edit) lastEdit = r.edit; history.push({ dev: d, line, canon: r.canon || '', res: r });
    transcript.push(`${d}> ${line}`); r.lines.forEach((l) => transcript.push('   ' + l.t));
    if (r.push) stacks[d].push(r.push); if (r.pop && stacks[d].length > 1) stacks[d].pop(); evalAll();
  }
  const n = live.filter(Boolean).length; const ok = n === lab.tasks.length; if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${lab.id}: ${n}/${lab.tasks.length}` + (ok ? '' : '  missing: ' + live.map((v, i) => v ? null : i + 1 + (lab.tasks[i]._err ? ' (' + lab.tasks[i]._err + ')' : '')).filter(Boolean).join(', ')));
  if ((!ok && process.env.V) || process.env.SHOW === lab.id) console.log(transcript.join('\n'));
}
process.exitCode = fails ? 1 : 0;
