// Bank shrinkage gate (bug 5 of the November 27 review). Compares the question count of every track with a base commit,
// normally the commit the push started from. A bank may only get smaller when a commit message in the range carries a
// line that starts with "Bank change:" and explains why. A priority bank that had reached its minimum may never drop
// below it, note or not.
// Usage: node tools/bankgate.js <repo root> [base commit]   (no base, or an unknown one, compares with HEAD^)
const { execFileSync } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path');
const { load } = require('./harness');
const root = path.resolve(process.argv[2] || '.'); let base = process.argv[3] || '';
const PRIORITY = { netplus: 300, aplus: 150, 'aplus-core2': 150, ccna: 300 };
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const valid = (ref) => { if (!ref || /^0+$/.test(ref)) return false; try { git('cat-file', '-e', ref + '^{commit}'); return true; } catch { return false; } };
if (!valid(base)) { base = valid('HEAD^') ? 'HEAD^' : ''; }
if (!base) { console.log('bankgate: no earlier commit to compare with; nothing to check.'); process.exit(0); }

function counts(dir) {
  const files = ['js/core.js', 'data/catalog.js', 'data/questions.js'];
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const m of html.matchAll(/src="(data\/[^"]+\.js)"/g)) if (!files.includes(m[1])) files.push(m[1]);
  const CL = load(dir, files.filter((f) => fs.existsSync(path.join(dir, f)))).CL; const t = {};
  for (const q of CL.data.questions) t[q.cert] = (t[q.cert] || 0) + 1;
  return t;
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bankgate-'));
execFileSync('sh', ['-c', `git -C "${root}" archive "${base}" index.html js data | tar -x -C "${tmp}"`]);
const before = counts(tmp); const now = counts(root);
const log = git('log', '--format=%B', `${base}..HEAD`); const notes = log.split('\n').filter((l) => /^Bank change:/i.test(l.trim()));
const fails = []; const rows = [];
for (const id of [...new Set([...Object.keys(before), ...Object.keys(now)])].sort()) {
  const b = before[id] || 0, n = now[id] || 0; rows.push(`${id.padEnd(12)} ${String(b).padStart(5)} -> ${String(n).padStart(5)}${n < b ? '  smaller' : n > b ? '  larger' : ''}`);
  if (n < b && !notes.length) fails.push(`${id}: ${b} -> ${n} questions with no "Bank change:" note in the commit messages`);
  if (PRIORITY[id] && b >= PRIORITY[id] && n < PRIORITY[id]) fails.push(`${id}: dropped below its minimum of ${PRIORITY[id]} (${b} -> ${n})`);
}
console.log(`bankgate: comparing with ${git('rev-parse', '--short', base)}`); rows.forEach((r) => console.log('  ' + r));
if (notes.length) console.log('notes:\n  ' + notes.join('\n  '));
fs.rmSync(tmp, { recursive: true, force: true });
if (fails.length) { fails.forEach((f) => console.log('FAIL ' + f)); process.exit(1); }
console.log('bankgate passed');
