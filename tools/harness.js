// Loads the Cert Lab engine files into an isolated context with a minimal window, for command-line tests.
const fs = require('fs'); const vm = require('vm'); const path = require('path');
function load(root, files) {
  const store = {};
  const ctx = { console, setTimeout, clearTimeout, Date, Math, JSON, BigInt, Set, Map, Promise,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    addEventListener() {}, document: { querySelector() { return null; }, querySelectorAll() { return []; } }, navigator: {} };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  return ctx;
}
module.exports = { load };
