// Flags lab tasks and lesson tries whose checks are already true before the learner does anything. Usage: node initcheck.js <root>
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2];
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); for (const m of html.matchAll(/src="(data\/(?:path|labs)-[^"]+\.js)"/g)) files.push(m[1]);
files.push('data/extras.js', 'js/ui.js');
const ctx = load(root, files); const CL = ctx.CL; let bad = 0;
for (const lab of CL.data.labs) { const L = new CL.net.Lab(lab.net || {}); lab.build(L, CL.engines); const c = { lab: L, history: [], dev: (n) => L.dev(n) };
  lab.tasks.forEach((t, i) => { let v = false; try { v = !!t.check(L, c); } catch (e) {} if (v) { bad++; console.log(`TRUE AT START ${lab.id} task ${i + 1}: ${t.t.slice(0, 70)}`); } }); }
for (const p of CL.data.paths) for (const [lid, l] of Object.entries(p.lessons)) for (const [tid, t] of Object.entries(l.tries || {})) { const L = new CL.net.Lab(t.net || {}); t.devices(L, CL.engines); let v = false; try { v = !!t.check({ lab: L, history: [], dev: (n) => L.dev(n) }); } catch (e) {} if (v) { bad++; console.log(`TRUE AT START try ${lid}:${tid}`); } }
console.log(bad ? `${bad} checks start true` : 'no check starts true'); process.exitCode = bad ? 1 : 0;
