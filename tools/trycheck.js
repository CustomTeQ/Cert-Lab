// Runs each lesson Try it solution and reports whether its check passes. Usage: node trycheck.js <root> [pathId] [extraPlans.js]
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2]; const only = process.argv[3]; const extra = process.argv[4] ? require(path.resolve(process.argv[4])) : {};
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
for (const m of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/src="(data\/(?:path|labs)-[^"]+\.js)"/g)) files.push(m[1]);
files.push('data/extras.js', 'js/ui.js');
const ctx = load(root, files); ctx.btoa = (x) => Buffer.from(x, 'binary').toString('base64'); ctx.atob = (x) => Buffer.from(x, 'base64').toString('binary');
const CL = ctx.CL; let fails = 0, n = 0;
const runTry = (key, t, plan) => {
  const L = new CL.net.Lab(t.net || {}); const r = t.devices(L, CL.engines) || {}; const history = []; const stacks = {}; let cur = r.start || Object.keys(L.devices)[0]; let lastEdit = null;
  const sess = (d) => { if (!stacks[d]) { const dev = L.dev(d); stacks[d] = [CL.engines[dev.engine].session(dev, dev.engine === 'ios' ? { priv: !!dev.startPriv } : {})]; } return stacks[d][stacks[d].length - 1]; };
  const out = [];
  for (let line of plan) {
    if (typeof line === 'object') { lastEdit.save(line.save); continue; }
    const m = /^\((\w+)\)\s*(.*)$/.exec(line); if (m) { cur = m[1]; line = m[2]; if (/^(the same|and|repeat)/i.test(line)) continue; }
    if (!line) continue; const s = sess(cur); const res = s.exec(line); if (res.edit) lastEdit = res.edit; history.push({ dev: cur, line, canon: res.canon || '', res });
    out.push(cur + '> ' + line); res.lines.forEach((l) => out.push('   ' + l.t));
    if (res.push) stacks[cur].push(res.push); if (res.pop && stacks[cur].length > 1) stacks[cur].pop();
  }
  let ok = false, err = ''; try { ok = !!t.check({ lab: L, history, last: history[history.length - 1], dev: (x) => L.dev(x) }); } catch (e) { err = e.message; }
  n++; if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${key}${err ? ' (' + err + ')' : ''}`);
  if ((!ok && process.env.V) || (process.env.SHOW && key.includes(process.env.SHOW))) console.log(out.slice(-60).join('\n'));
};
for (const p of CL.data.paths) {
  if (only && only !== 'all' && p.id !== only) continue;
  for (const [lid, l] of Object.entries(p.lessons)) for (const [tid, t] of Object.entries(l.tries || {})) {
    const key = `${lid}:${tid}`; const plan = extra[key] || [].concat(t.solution || []);
    runTry(key, t, plan);
  }
}
console.log(`${n - fails}/${n} tries pass`); process.exitCode = fails ? 1 : 0;
