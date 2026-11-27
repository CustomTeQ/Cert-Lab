/* CustomTeQ Cert Lab: a Linux (and macOS) shell simulator for network automation and troubleshooting.
   bash basics with pipes and redirection, ip, nmcli, netplan, ping, dig, curl against a simulated REST controller,
   ssh into simulated Cisco devices, and Ansible (INI or YAML inventory, playbooks with cisco.ios modules). */
(function () {
  "use strict";
  const CL = window.CL; const { v4, v6, macFor, macColons } = CL.net; const vstr = v4.str;

  // ------------------------------------------------------------------ devices
  function create(o) {
    const mac = o.flavor === "mac"; const user = o.user || "student";
    const home = mac ? `/Users/${user}` : `/home/${user}`;
    const nics = (o.nics || [{}]).map((n, k) => ({ name: n.name || (mac ? (n.wifi ? "en0" : "en" + k) : k ? "ens" + (34 + k) : "ens33"), port: n.port || "eth" + k, mac: n.mac || macFor(o.name + "lx" + k), dhcp: n.dhcp != null ? n.dhcp : !n.ip, ip: n.ip ? v4.parse(n.ip) : null, mask: n.mask ? v4.parse(n.mask) : n.ip ? v4.parse("255.255.255.0") : null, gw: n.gw ? v4.parse(n.gw) : null, dns: (n.dns || []).map(v4.parse), ip6: [], disabled: !!n.disabled, unplugged: !!n.unplugged, wifi: n.wifi || null, con: n.con || (k ? `Wired connection ${k + 1}` : "Wired connection 1") }));
    const files = {}; const dirs = new Set(["/", "/etc", "/home", "/tmp", "/usr", "/var", "/var/log", mac ? "/Users" : "/home", home, home + "/Documents"]);
    for (const [p, v] of Object.entries(o.files || {})) { const full = p.replace(/^~/, home); files[full] = v; let d = full.split("/").slice(0, -1).join("/"); while (d) { dirs.add(d); d = d.split("/").slice(0, -1).join("/"); } }
    for (const d of o.dirs || []) dirs.add(d.replace(/^~/, home));
    const dev = { name: o.name, type: o.type || (mac ? "mac" : "linux"), engine: "linux", console: [], x: o.x, y: o.y, label: o.label };
    dev.cfg = Object.assign({ hostname: o.hostname || o.name.toLowerCase(), user, home, flavor: mac ? "mac" : "ubuntu", nics, files, dirs, hosts: {}, services: o.services || { tcp: [22], udp: [] }, firewall: { enabled: false }, sudoPw: o.sudoPw || "student", knownHosts: new Set(), ansible: !!o.ansible || mac === false, mdm: o.mdm || null, serial: o.serial || "C02" + macFor(o.name).replace(/\W/g, "").slice(-7).toUpperCase(), api: o.api || null, svc: Object.assign({ ssh: "active" }, o.svc || {}) }, o.cfg || {});
    if (!mac && !files["/etc/netplan/01-netcfg.yaml"]) files["/etc/netplan/01-netcfg.yaml"] = netplanText(dev.cfg);
    if (!mac) dirs.add("/etc/netplan");
    return dev;
  }
  function netplanText(C) {
    const n = C.nics[0]; const lines = ["network:", "  version: 2", "  renderer: networkd", "  ethernets:", `    ${n.name}:`];
    if (n.dhcp) lines.push("      dhcp4: true");
    else { lines.push("      dhcp4: false", `      addresses: [${n.ip != null ? vstr(n.ip) + "/" + v4.len(n.mask) : ""}]`); if (n.gw != null) lines.push("      routes:", "        - to: default", `          via: ${vstr(n.gw)}`); if ((n.dns || []).length) lines.push("      nameservers:", `        addresses: [${n.dns.map(vstr).join(", ")}]`); }
    return lines.join("\n") + "\n";
  }

  // ------------------------------------------------------------------ YAML subset (enough for playbooks, inventories and netplan)
  function stripComment(l) { let q = null; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === q) q = null; continue; } if (c === "'" || c === '"') q = c; else if (c === "#" && (i === 0 || /\s/.test(l[i - 1]))) return l.slice(0, i); } return l; }
  function scalar(t) {
    t = t.trim(); if (t === "") return null;
    if ((t[0] === '"' && t.endsWith('"')) || (t[0] === "'" && t.endsWith("'"))) return t.slice(1, -1);
    if (t[0] === "[" && t.endsWith("]")) return splitFlow(t.slice(1, -1)).map(scalar);
    if (t[0] === "{" && t.endsWith("}")) { const o = {}; for (const part of splitFlow(t.slice(1, -1))) { const k = part.indexOf(":"); if (k > 0) o[part.slice(0, k).trim()] = scalar(part.slice(k + 1)); } return o; }
    if (/^(true|yes|on)$/i.test(t)) return true; if (/^(false|no|off)$/i.test(t)) return false; if (/^(null|~)$/i.test(t)) return null;
    if (/^-?\d+$/.test(t)) return +t; return t;
  }
  function splitFlow(s) { const out = []; let depth = 0, q = null, cur = ""; for (const c of s) { if (q) { cur += c; if (c === q) q = null; continue; } if (c === "'" || c === '"') { q = c; cur += c; continue; } if (c === "[" || c === "{") depth++; if (c === "]" || c === "}") depth--; if (c === "," && !depth) { out.push(cur); cur = ""; continue; } cur += c; } if (cur.trim()) out.push(cur); return out.map((x) => x.trim()); }
  function yaml(text) {
    const raw = String(text).replace(/\t/g, "  ").split("\n");
    const L = []; raw.forEach((l, n) => { const s = stripComment(l).replace(/\s+$/, ""); if (!s.trim() || s.trim() === "---" || s.trim() === "...") return; L.push({ ind: s.length - s.trimStart().length, t: s.trim(), n: n + 1 }); });
    let i = 0;
    const err = (msg, ln) => { const e = new Error(msg); e.line = ln; throw e; };
    function block(ind) {
      if (i >= L.length) return null;
      if (L[i].t.startsWith("- ") || L[i].t === "-") return list(ind);
      return map(ind);
    }
    function list(ind) {
      const arr = [];
      while (i < L.length && L[i].ind === ind && (L[i].t.startsWith("- ") || L[i].t === "-")) {
        const ln = L[i]; const rest = ln.t === "-" ? "" : ln.t.slice(2).trim(); i++;
        if (!rest) { arr.push(i < L.length && L[i].ind > ind ? block(L[i].ind) : null); continue; }
        if (/^[^'"\[{][^:]*:(\s|$)/.test(rest) && !/^https?:/.test(rest)) { L.splice(--i, 1, { ind: ind + 2, t: rest, n: ln.n }); arr.push(map(ind + 2)); continue; }
        arr.push(scalar(rest));
      }
      return arr;
    }
    function map(ind) {
      const o = {};
      while (i < L.length && L[i].ind === ind && !L[i].t.startsWith("- ")) {
        const ln = L[i]; const m = /^("[^"]*"|'[^']*'|[^:]+?):(?:\s+(.*))?$/.exec(ln.t);
        if (!m) err(`Syntax Error while loading YAML: could not find expected ':' on line ${ln.n}`, ln.n);
        const key = scalar(m[1]); const rest = (m[2] || "").trim(); i++;
        if (rest === "|" || rest === ">" || rest === "|-" || rest === ">-") { const lines = []; let bi = null; while (i < L.length && L[i].ind > ind) { bi = bi == null ? L[i].ind : bi; lines.push(" ".repeat(L[i].ind - bi) + L[i].t); i++; } o[key] = rest[0] === "|" ? lines.join("\n") : lines.join(" "); continue; }
        if (rest) { o[key] = scalar(rest); continue; }
        if (i < L.length && (L[i].ind > ind || (L[i].ind === ind && L[i].t.startsWith("- ")))) o[key] = block(L[i].ind);
        else o[key] = null;
      }
      if (i < L.length && L[i].ind > ind) err(`Syntax Error while loading YAML: mapping values are not allowed in this context (line ${L[i].n}). Check the indentation.`, L[i].n);
      return o;
    }
    const v = block(L.length ? L[0].ind : 0);
    if (i < L.length) err(`Syntax Error while loading YAML: did not find expected key (line ${L[i].n}). Check the indentation of this line.`, L[i].n);
    return v;
  }

  // ------------------------------------------------------------------ Ansible inventory
  function inventory(text, path) {
    const hosts = {}; const groups = { all: { hosts: new Set(), vars: {}, children: new Set() } };
    const g = (n) => (groups[n] = groups[n] || { hosts: new Set(), vars: {}, children: new Set() });
    if (/\.ya?ml$/i.test(path || "")) {
      const doc = yaml(text) || {};
      const walk = (name, node) => { const G = g(name); if (!node) return; for (const [h, hv] of Object.entries(node.hosts || {})) { G.hosts.add(h); hosts[h] = Object.assign(hosts[h] || {}, hv || {}); } Object.assign(G.vars, node.vars || {}); for (const [c, cv] of Object.entries(node.children || {})) { G.children.add(c); walk(c, cv); } };
      for (const [k, v] of Object.entries(doc)) walk(k, v);
    } else {
      let cur = "ungrouped", mode = "hosts"; g("ungrouped");
      String(text).split("\n").forEach((line) => {
        const l = stripComment(line).trim(); if (!l || l.startsWith(";")) return;
        const sec = /^\[([^\]:]+)(?::(vars|children))?\]$/.exec(l); if (sec) { cur = sec[1]; mode = sec[2] || "hosts"; g(cur); return; }
        if (mode === "vars") { const m = /^([\w.]+)\s*=\s*(.*)$/.exec(l); if (m) g(cur).vars[m[1]] = scalar(m[2]); return; }
        if (mode === "children") { g(cur).children.add(l); g(l); return; }
        const [h, ...kv] = l.split(/\s+/); g(cur).hosts.add(h); hosts[h] = hosts[h] || {};
        for (const p of kv) { const m = /^([\w.]+)=(.*)$/.exec(p); if (m) hosts[h][m[1]] = scalar(m[2]); }
      });
    }
    for (const n of Object.keys(groups)) if (n !== "all") groups.all.children.add(n);
    const members = (name, seen = new Set()) => { const G = groups[name]; if (!G || seen.has(name)) return []; seen.add(name); return [...G.hosts, ...[...G.children].flatMap((c) => members(c, seen))]; };
    const varsFor = (h) => { const v = {}; const chain = (name, path) => { const G = groups[name]; if (!G) return; if (G.hosts.has(h) || [...G.children].some((c) => members(c).includes(h))) { Object.assign(v, G.vars); for (const c of G.children) chain(c); } }; chain("all"); return Object.assign(v, hosts[h] || {}); };
    const select = (pattern) => { const out = new Set(); for (const p of String(pattern || "all").split(/[,:]/).map((x) => x.trim()).filter(Boolean)) { if (groups[p]) members(p).forEach((h) => out.add(h)); else if (hosts[p]) out.add(p); else if (p.includes("*")) { const rx = new RegExp("^" + p.replace(/\*/g, ".*") + "$", "i"); Object.keys(hosts).filter((h) => rx.test(h)).forEach((h) => out.add(h)); } } return [...out]; };
    return { hosts, groups, members, varsFor, select };
  }

  // ------------------------------------------------------------------ session
  class Out {
    constructor() { this.lines = []; this.hint = null; this.push = null; this.pop = false; this.edit = null; this.clear = false; }
    line(t, c) { this.lines.push({ t: String(t), c: c || "" }); }
    text(block, c) { String(block).split("\n").forEach((l) => this.line(l, c)); }
    result(s) { return { lines: this.lines, hint: this.hint, push: this.push, pop: this.pop, edit: this.edit, clear: this.clear, canon: s.lastCanon, mode: "shell" }; }
  }
  function words(s) { const out = []; let cur = "", q = null, any = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) { q = null; continue; } if (c === "\\" && q === '"' && i + 1 < s.length) { cur += s[++i]; continue; } cur += c; continue; } if (c === "'" || c === '"') { q = c; any = true; continue; } if (/\s/.test(c)) { if (cur || any) out.push(cur); cur = ""; any = false; continue; } cur += c; } if (cur || any) out.push(cur); return out; }
  function splitOps(s, ops) { const parts = []; let cur = "", q = null; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { cur += c; if (c === q) q = null; continue; } if (c === "'" || c === '"') { q = c; cur += c; continue; } const op = ops.find((o) => s.startsWith(o, i)); if (op) { parts.push(cur, op); cur = ""; i += op.length - 1; continue; } cur += c; } parts.push(cur); return parts; }

  class Session {
    constructor(dev, o) { o = o || {}; this.dev = dev; this.engine = "linux"; this.hist = []; this.pending = null; this.remote = o.remote || null; this.user = o.user || dev.cfg.user; this.cwd = dev.cfg.home; this.sudoUntil = 0; this.lastCode = 0; }
    get cfg() { return this.dev.cfg; }
    get lab() { return this.dev.lab; }
    title() { return this.dev.name; }
    short(p) { const h = this.cfg.home; return p === h ? "~" : p.startsWith(h + "/") ? "~" + p.slice(h.length) : p; }
    prompt() { if (this.pending) return this.pending.prompt; const C = this.cfg; return C.flavor === "mac" ? `${this.user}@${C.hostname} ${this.short(this.cwd).split("/").pop() || "/"} % ` : `${this.user}@${C.hostname}:${this.short(this.cwd)}$ `; }
    masked() { return !!(this.pending && this.pending.mask); }
    exec(line) {
      const out = new Out(); this.lastCanon = null;
      if (this.pending) { const p = this.pending; this.pending = null; try { p.fn(line, out); } catch (e) { console.error(e); out.line("simulator error: " + e.message, "err"); } return out.result(this); }
      line = String(line).trim(); if (!line) return out.result(this);
      this.hist.push(line); if (this.hist.length > 60) this.hist.shift();
      try { this.chain(line, out); } catch (e) { console.error(e); out.line("simulator error: " + e.message, "err"); }
      return out.result(this);
    }
    chain(line, out) {
      const parts = splitOps(line, ["&&", "||", ";"]); let ok = true, op = null; const canon = [];
      for (let k = 0; k < parts.length; k += 2) {
        const cmd = parts[k].trim(); op = parts[k - 1];
        if (k && ((op === "&&" && !ok) || (op === "||" && ok))) continue;
        if (!cmd) continue; ok = this.pipeline(cmd, out) === 0; canon.push(this.lastCanon);
        if (this.pending) break;
      }
      this.lastCanon = canon.filter(Boolean).join(" ; ");
    }
    pipeline(cmdline, out) {
      let redir = null; const m = /\s(>>?)\s*([^\s>]+)\s*$/.exec(" " + cmdline); if (m) { redir = { append: m[1] === ">>", path: this.abs(m[2]) }; cmdline = cmdline.slice(0, cmdline.length - m[0].length + 1).trim(); }
      const segs = splitOps(cmdline, ["|"]).filter((x, i) => i % 2 === 0).map((x) => x.trim());
      let stdin = null; let code = 0; const canon = [];
      for (let i = 0; i < segs.length; i++) {
        const argv = words(segs[i]).map((w) => w.replace(/^~(?=\/|$)/, this.cfg.home).replace(/\$HOME/g, this.cfg.home).replace(/\$USER/g, this.user).replace(/\$\?/g, String(this.lastCode)));
        if (!argv.length) continue;
        const last = i === segs.length - 1;
        const buf = []; const io = { stdin, out: (t, c) => String(t).split("\n").forEach((x) => buf.push({ t: x, c: c || "" })), err: (t) => buf.push({ t: String(t), c: "err" }), o: out };
        code = this.run(argv, io); canon.push(argv.join(" "));
        if (this.pending) { buf.forEach((l) => out.line(l.t, l.c)); return code; }
        if (last) {
          if (redir) { const text = buf.filter((l) => l.c !== "err").map((l) => l.t).join("\n") + "\n"; const prev = this.cfg.files[redir.path]; if (!this.dirOk(redir.path, io)) return 1; if (!this.canWrite(redir.path)) { out.line(`bash: ${redir.path}: Permission denied`, "err"); return 1; } this.cfg.files[redir.path] = redir.append && prev != null ? prev + text : text; buf.filter((l) => l.c === "err").forEach((l) => out.line(l.t, l.c)); }
          else buf.forEach((l) => out.line(l.t, l.c));
        } else { stdin = buf.filter((l) => l.c !== "err").map((l) => l.t); buf.filter((l) => l.c === "err").forEach((l) => out.line(l.t, l.c)); }
      }
      this.lastCanon = canon.join(" | "); this.lastCode = code; return code;
    }
    abs(p) { if (!p) return this.cwd; if (!p.startsWith("/")) p = this.cwd.replace(/\/$/, "") + "/" + p; const parts = []; for (const seg of p.split("/")) { if (!seg || seg === ".") continue; if (seg === "..") parts.pop(); else parts.push(seg); } return "/" + parts.join("/"); }
    isDir(p) { return this.cfg.dirs.has(p); }
    dirOk(p, io) { const d = p.split("/").slice(0, -1).join("/") || "/"; if (!this.isDir(d)) { io.err(`bash: ${p}: No such file or directory`); return false; } return true; }
    canWrite(p) { return this.user === "root" || this.sudo || p.startsWith(this.cfg.home) || p.startsWith("/tmp"); }
    readFile(p) { const C = this.cfg; if (p === "/etc/resolv.conf") return resolvConf(this); if (p === "/etc/hostname") return C.hostname + "\n"; if (p === "/etc/hosts") return `127.0.0.1 localhost\n127.0.1.1 ${C.hostname}\n` + Object.entries(C.hosts).map(([n, ip]) => `${vstr(ip)} ${n}`).join("\n") + "\n"; if (p === "/etc/os-release") return C.flavor === "mac" ? null : 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.1 LTS (Noble Numbat)"\nID=ubuntu\n'; return C.files[p]; }
    run(argv, io) {
      let [name, ...args] = argv;
      if (name === "sudo") {
        if (!args.length) { io.err("usage: sudo command"); return 1; }
        if (Date.now() < this.sudoUntil || this.user === "root") { this.sudo = true; try { return this.run(args, io); } finally { this.sudo = false; } }
        const rest = args; const out = io.o; let tries = 0;
        const ask = () => { this.pending = { prompt: this.cfg.flavor === "mac" ? "Password:" : `[sudo] password for ${this.user}: `, mask: true, fn: (pw, o) => {
          if (pw !== this.cfg.sudoPw) { tries++; if (tries >= 3) { o.line("sudo: 3 incorrect password attempts", "err"); return; } o.line("Sorry, try again.", "err"); ask(); return; }
          this.sudoUntil = Date.now() + 15 * 60000; this.sudo = true; const b = []; try { this.run(rest, { stdin: null, out: (t, c) => b.push({ t, c }), err: (t) => b.push({ t, c: "err" }), o }); } finally { this.sudo = false; } b.forEach((l) => o.line(l.t, l.c)); this.lastCanon = "sudo " + rest.join(" ");
        } }; };
        ask(); return 0;
      }
      const fn = CMDS[name];
      if (!fn) { io.err(this.cfg.flavor === "mac" ? `zsh: command not found: ${name}` : `${name}: command not found`); if (/^(ipconfig|Get-|show)$/i.test(name) || /^Get-/i.test(name)) io.o.hint = "This is a Linux shell. Try ip a, ping, dig or nmcli instead of Windows or Cisco commands."; return 127; }
      return fn(this, args, io) || 0;
    }
    complete(text) {
      const m = /(\S*)$/.exec(text); const last = m[1]; const before = text.slice(0, text.length - last.length);
      if (!before.trim()) { const hits = Object.keys(CMDS).filter((c) => c.startsWith(last)); return hits.length === 1 ? hits[0] + " " : null; }
      const dirPart = last.includes("/") ? last.slice(0, last.lastIndexOf("/") + 1) : ""; const base = this.abs((dirPart || ".").replace(/^~/, this.cfg.home)); const pre = last.slice(dirPart.length);
      const kids = this.list(base).filter((k) => k.name.startsWith(pre));
      if (kids.length === 1) return before + dirPart + kids[0].name + (kids[0].dir ? "/" : " ");
      return null;
    }
    list(dir) { const C = this.cfg; const pre = dir === "/" ? "/" : dir + "/"; const seen = new Map(); for (const d of C.dirs) if (d.startsWith(pre) && d !== dir) { const n = d.slice(pre.length).split("/")[0]; if (n) seen.set(n, true); } for (const f of Object.keys(C.files)) if (f.startsWith(pre)) { const rest = f.slice(pre.length); const n = rest.split("/")[0]; if (!seen.has(n)) seen.set(n, rest.includes("/")); } return [...seen.entries()].map(([name, dir]) => ({ name, dir })).sort((a, b) => a.name.localeCompare(b.name)); }
    help(textIn, out) { Object.keys(CMDS).filter((c) => c.startsWith(textIn.trim())).slice(0, 40).forEach((c) => out.line(c)); }
  }
  function resolvConf(s) { const dns = [...new Set(s.cfg.nics.flatMap((n) => n.dns || []))]; return "# This is /run/systemd/resolve/stub-resolv.conf managed by man:systemd-resolved(8).\n# Do not edit.\nnameserver 127.0.0.53\noptions edns0 trust-ad\nsearch .\n" + (dns.length ? "" : "# (no upstream DNS servers are configured)\n"); }

  // ------------------------------------------------------------------ networking helpers
  const ep = (s, nic) => s.lab.net.endpoints.find((e) => e.dev === s.dev.name && e.ifc === nic.name);
  const up = (s, nic) => { const e = ep(s, nic); return !!(e && e.up); };
  function lease(s, nic) {
    if (!up(s, nic)) return { ok: false, why: "link down" };
    const r = s.lab.dhcp(s.dev.name, nic);
    if (r.ok) { Object.assign(nic, { ip: r.ip, mask: r.mask, gw: r.gw, dns: r.dns || [], lease: { server: r.server } }); } else { nic.ip = null; nic.mask = null; nic.gw = null; }
    s.lab.touch(); return r;
  }
  function resolve(s, name) {
    const ip = v4.parse(name); if (ip != null) return { ip };
    if (name === "localhost") return { ip: v4.parse("127.0.0.1") };
    if (s.cfg.hosts[name] != null) return { ip: s.cfg.hosts[name] };
    const servers = [...new Set(s.cfg.nics.filter((n) => !n.disabled).flatMap((n) => n.dns || []))];
    for (const srv of servers) { const r = s.lab.dns(s.dev.name, name, "A", srv); if (r.rcode === "TIMEOUT") continue; const a = (r.answers || []).filter((x) => x.type === "A").pop(); if (a) return { ip: v4.parse(a.data) }; return { ip: null, err: r.rcode }; }
    return { ip: null, err: servers.length ? "TIMEOUT" : "NOSERVER" };
  }
  const mainNic = (s) => s.cfg.nics.find((n) => n.ip != null && !n.disabled) || s.cfg.nics[0];

  // ------------------------------------------------------------------ commands
  const CMDS = {};
  const c = (names, fn) => names.split(" ").forEach((n) => (CMDS[n] = fn));
  const lines = (io) => io.stdin || [];
  c("help", (s, a, io) => { io.out("CustomTeQ Cert Lab shell. Commands that work here:"); io.out(""); io.out("  files      ls cd pwd cat less head tail grep wc sort echo touch mkdir rm cp mv nano vi"); io.out("  network    ip ifconfig ping traceroute dig nslookup host nmcli netplan dhclient ss nc nmap curl arp"); io.out("  remote     ssh (to simulated Cisco devices and Linux hosts)"); io.out("  automation ansible ansible-inventory ansible-playbook python3 -m json.tool jq"); if (s.cfg.flavor === "mac") io.out("  macOS      sw_vers networksetup ipconfig scutil profiles system_profiler"); io.out("  system     whoami hostname uname date history clear sudo systemctl exit"); });
  c("clear", (s, a, io) => { io.o.clear = true; });
  c("exit logout", (s, a, io) => { if (s.remote) { io.out(`logout`); io.out(`Connection to ${s.remote} closed.`, "dim"); io.o.pop = true; return 0; } io.out("(The lab keeps this terminal open.)", "dim"); });
  c("whoami", (s, a, io) => io.out(s.sudo ? "root" : s.user));
  c("hostname", (s, a, io) => { if (a[0] === "-I") { io.out(s.cfg.nics.filter((n) => n.ip != null).map((n) => vstr(n.ip)).join(" ") + " "); return; } io.out(s.cfg.hostname); });
  c("hostnamectl", (s, a, io) => { if (a[0] === "set-hostname" && a[1]) { if (!s.sudo) { io.err("Could not set static hostname: Access denied"); return 1; } s.cfg.hostname = a[1]; return; } io.out(` Static hostname: ${s.cfg.hostname}`); io.out(`Operating System: Ubuntu 24.04.1 LTS`); io.out(`          Kernel: Linux 6.8.0-49-generic`); io.out(`    Architecture: x86-64`); });
  c("uname", (s, a, io) => io.out(a.includes("-a") ? (s.cfg.flavor === "mac" ? `Darwin ${s.cfg.hostname} 24.1.0 Darwin Kernel Version 24.1.0 arm64` : `Linux ${s.cfg.hostname} 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux`) : s.cfg.flavor === "mac" ? "Darwin" : "Linux"));
  c("date", (s, a, io) => io.out(new Date().toString().replace(/ \(.*\)$/, "")));
  c("history", (s, a, io) => s.hist.forEach((h, i) => io.out(`${String(i + 1).padStart(5)}  ${h}`)));
  c("echo", (s, a, io) => io.out(a.filter((x) => x !== "-e" && x !== "-n").join(" ")));
  c("pwd", (s, a, io) => io.out(s.cwd));
  c("cd", (s, a, io) => { const p = s.abs(a[0] || s.cfg.home); if (!s.isDir(p)) { io.err(`bash: cd: ${a[0]}: ${s.cfg.files[p] != null ? "Not a directory" : "No such file or directory"}`); return 1; } s.cwd = p; });
  c("ls", (s, a, io) => {
    const long = a.some((x) => /^-\w*l/.test(x)); const all = a.some((x) => /^-\w*a/.test(x)); const targets = a.filter((x) => !x.startsWith("-"));
    for (const t of targets.length ? targets : ["."]) {
      const p = s.abs(t);
      if (s.cfg.files[p] != null && !s.isDir(p)) { io.out(long ? `-rw-r--r-- 1 ${s.user} ${s.user} ${String(s.cfg.files[p].length).padStart(5)} Nov 26 09:14 ${t}` : t); continue; }
      if (!s.isDir(p)) { io.err(`ls: cannot access '${t}': No such file or directory`); return 2; }
      if (targets.length > 1) io.out(t + ":");
      const kids = s.list(p).filter((k) => all || !k.name.startsWith("."));
      if (long) { io.out(`total ${kids.length * 4}`); kids.forEach((k) => io.out(`${k.dir ? "drwxr-xr-x 2" : "-rw-r--r-- 1"} ${s.user} ${s.user} ${String(k.dir ? 4096 : (s.cfg.files[p.replace(/\/$/, "") + "/" + k.name] || "").length).padStart(5)} Nov 26 09:14 ${k.name}`, k.dir ? "sys" : "")); }
      else if (kids.length) io.out(kids.map((k) => k.name).join("  "));
    }
  });
  c("cat less more", (s, a, io) => {
    if (!a.length) { lines(io).forEach((l) => io.out(l)); return; }
    for (const f of a.filter((x) => !x.startsWith("-"))) { const p = s.abs(f); if (s.isDir(p)) { io.err(`cat: ${f}: Is a directory`); return 1; } const t = s.readFile(p); if (t == null) { io.err(`cat: ${f}: No such file or directory`); return 1; } String(t).replace(/\n$/, "").split("\n").forEach((l) => io.out(l)); }
  });
  const src = (s, a, io) => { const files = a.filter((x) => !/^-/.test(x)); if (files.length) { const t = s.readFile(s.abs(files[files.length - 1])); return t == null ? null : String(t).replace(/\n$/, "").split("\n"); } return lines(io); };
  c("head", (s, a, io) => { const n = +(a[a.indexOf("-n") + 1] || 10) || 10; const L = src(s, a.filter((x, i) => x !== "-n" && a[i - 1] !== "-n"), io); if (!L) { io.err("head: cannot open file"); return 1; } L.slice(0, n).forEach((l) => io.out(l)); });
  c("tail", (s, a, io) => { const n = +(a[a.indexOf("-n") + 1] || 10) || 10; const L = src(s, a.filter((x, i) => x !== "-n" && a[i - 1] !== "-n" && x !== "-f"), io); if (!L) { io.err("tail: cannot open file"); return 1; } L.slice(-n).forEach((l) => io.out(l)); });
  c("grep", (s, a, io) => {
    const flags = a.filter((x) => /^-[a-zA-Z]+$/.test(x)).join(""); const rest = a.filter((x) => !/^-[a-zA-Z]+$/.test(x)); const pat = rest[0]; if (pat == null) { io.err("Usage: grep [OPTION]... PATTERNS [FILE]..."); return 2; }
    const L = rest.length > 1 ? (s.readFile(s.abs(rest[1])) || "").split("\n") : lines(io);
    let rx; try { rx = new RegExp(flags.includes("F") ? pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : pat.replace(/\\\|/g, "|"), flags.includes("i") ? "i" : ""); } catch { rx = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); }
    const hits = L.filter((l) => rx.test(l) !== flags.includes("v")); if (flags.includes("c")) { io.out(String(hits.length)); return hits.length ? 0 : 1; }
    hits.forEach((l) => io.out(l)); return hits.length ? 0 : 1;
  });
  c("wc", (s, a, io) => { const L = src(s, a, io) || []; io.out(a.includes("-l") ? String(L.length) : `${String(L.length).padStart(7)} ${String(L.join(" ").split(/\s+/).filter(Boolean).length).padStart(7)} ${String(L.join("\n").length + 1).padStart(7)}`); });
  c("sort", (s, a, io) => { const L = (src(s, a, io) || []).slice().sort(a.includes("-n") ? (x, y) => parseFloat(x) - parseFloat(y) : undefined); (a.includes("-r") ? L.reverse() : L).forEach((l) => io.out(l)); });
  c("uniq", (s, a, io) => { let prev = null; for (const l of lines(io)) { if (l !== prev) io.out(l); prev = l; } });
  c("sed", (s, a, io) => {
    const inPlace = a.includes("-i"); const rest = a.filter((x) => x !== "-i" && x !== "-e"); const expr = rest[0] || ""; const file = rest[1];
    const m = /^s(.)(.*?)\1(.*?)\1(g?)$/.exec(expr); if (!m) { io.err(`sed: -e expression #1, char ${expr.length}: unknown command`); return 1; }
    let rx; try { rx = new RegExp(m[2], m[4] ? "g" : ""); } catch { io.err("sed: invalid regular expression"); return 1; }
    const src = file ? s.readFile(s.abs(file)) : lines(io).join("\n"); if (src == null) { io.err(`sed: can't read ${file}: No such file or directory`); return 2; }
    const outText = String(src).split("\n").map((l) => l.replace(rx, m[3].replace(/\\\//g, "/"))).join("\n");
    if (inPlace && file) { const p = s.abs(file); if (!s.canWrite(p)) { io.err(`sed: couldn't open temporary file ${p}: Permission denied`); return 4; } s.cfg.files[p] = outText; return 0; }
    outText.replace(/\n$/, "").split("\n").forEach((l) => io.out(l));
  });
  c("touch", (s, a, io) => { for (const f of a) { const p = s.abs(f); if (!s.dirOk(p, io)) return 1; if (!s.canWrite(p)) { io.err(`touch: cannot touch '${f}': Permission denied`); return 1; } if (s.cfg.files[p] == null) s.cfg.files[p] = ""; } });
  c("mkdir", (s, a, io) => { const pFlag = a.includes("-p"); for (const f of a.filter((x) => !x.startsWith("-"))) { const p = s.abs(f); if (s.isDir(p)) { if (!pFlag) { io.err(`mkdir: cannot create directory '${f}': File exists`); return 1; } continue; } const parent = p.split("/").slice(0, -1).join("/") || "/"; if (!s.isDir(parent) && !pFlag) { io.err(`mkdir: cannot create directory '${f}': No such file or directory`); return 1; } let d = p; const add = []; while (d && !s.isDir(d)) { add.push(d); d = d.split("/").slice(0, -1).join("/"); } add.forEach((x) => s.cfg.dirs.add(x)); } });
  c("rm", (s, a, io) => { const r = a.some((x) => /^-\w*r/i.test(x)); for (const f of a.filter((x) => !x.startsWith("-"))) { const p = s.abs(f); if (s.isDir(p)) { if (!r) { io.err(`rm: cannot remove '${f}': Is a directory`); return 1; } for (const k of Object.keys(s.cfg.files)) if (k.startsWith(p + "/")) delete s.cfg.files[k]; for (const d of [...s.cfg.dirs]) if (d === p || d.startsWith(p + "/")) s.cfg.dirs.delete(d); continue; } if (s.cfg.files[p] == null) { io.err(`rm: cannot remove '${f}': No such file or directory`); return 1; } delete s.cfg.files[p]; } });
  const copy = (move) => (s, a, io) => { const f = a.filter((x) => !x.startsWith("-")); const nm = move ? "mv" : "cp"; if (f.length < 2) { io.err(`${nm}: missing destination file operand after '${f[0] || ""}'`); return 1; } const from = s.abs(f[0]); let to = s.abs(f[1]); if (s.isDir(to)) to += "/" + from.split("/").pop(); const t = s.cfg.files[from]; if (t == null) { io.err(`${nm}: cannot stat '${f[0]}': No such file or directory`); return 1; } if (!s.canWrite(to)) { io.err(`${nm}: cannot create regular file '${f[1]}': Permission denied`); return 1; } s.cfg.files[to] = t; if (move) delete s.cfg.files[from]; };
  c("cp", copy(false)); c("mv", copy(true));
  c("nano vi vim code", (s, a, io) => {
    const f = a.filter((x) => !x.startsWith("-"))[0]; if (!f) { io.err("Name a file to edit, for example nano playbook.yml"); return 1; }
    const p = s.abs(f); if (s.isDir(p)) { io.err(`"${f}" is a directory`); return 1; } if (!s.dirOk(p, io)) return 1;
    const writable = s.canWrite(p);
    io.o.edit = { title: p, text: s.readFile(p) ?? "", readOnly: !writable, save: (text) => { if (!writable) return `[ Error writing ${p}: Permission denied ]`; s.cfg.files[p] = text.endsWith("\n") ? text : text + "\n"; return `[ Wrote ${text.split("\n").length} lines ]`; } };
    if (!writable) io.o.hint = "This file belongs to root. Close the editor and open it with sudo, for example sudo nano " + f;
  });
  c("which", (s, a, io) => { for (const x of a) { if (CMDS[x]) io.out(`/usr/bin/${x}`); else return 1; } });
  c("man", (s, a, io) => io.out(`No manual pages in the lab. Try ${a[0] || "a command"} --help, or type help for the list of commands.`));
  c("systemctl", (s, a, io) => {
    const [verb, unit] = a; const name = (unit || "").replace(/\.service$/, ""); const st = s.cfg.svc[name];
    if (!verb || verb === "--failed") { io.out("  UNIT                LOAD   ACTIVE SUB     DESCRIPTION"); Object.entries(s.cfg.svc).forEach(([n, v]) => io.out(`  ${(n + ".service").padEnd(20)}loaded ${v.padEnd(7)}${v === "active" ? "running" : "dead"}  ${n}`)); return; }
    if (st == null) { io.err(`Unit ${name}.service could not be found.`); return 4; }
    if (verb === "status") { io.out(`● ${name}.service`); io.out(`     Loaded: loaded (/usr/lib/systemd/system/${name}.service; enabled; preset: enabled)`); io.out(`     Active: ${st === "active" ? "active (running)" : st === "failed" ? "failed (Result: exit-code)" : "inactive (dead)"} since ${new Date().toUTCString()}`, st === "active" ? "ok" : "err"); return st === "active" ? 0 : 3; }
    if (["start", "restart", "stop", "enable", "disable"].includes(verb)) { if (!s.sudo) { io.err(`Failed to ${verb} ${name}.service: Access denied`); io.o.hint = "Service changes need root. Put sudo in front of the command."; return 1; } if (verb !== "enable" && verb !== "disable") s.cfg.svc[name] = verb === "stop" ? "inactive" : "active"; s.lab.touch(); return; }
    io.err(`Unknown command verb ${verb}.`); return 1;
  });

  // ---- ip and friends
  c("ip", (s, a, io) => {
    const C = s.cfg; let args = a.filter((x) => x !== "-4" && x !== "-c"); const br = args[0] === "-br"; if (br) args = args.slice(1);
    const obj = args[0] || "help"; const sub = args[1];
    if (/^a(d(d(r(e(ss?)?)?)?)?)?$/.test(obj) && (!sub || sub === "show" || sub === "list")) {
      const only = args[2] === "dev" ? args[3] : args[2];
      if (!only) { if (br) io.out("lo               UNKNOWN        127.0.0.1/8 ::1/128"); else { io.out("1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000"); io.out("    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00"); io.out("    inet 127.0.0.1/8 scope host lo"); io.out("       valid_lft forever preferred_lft forever"); } }
      C.nics.forEach((n, k) => {
        if (only && n.name !== only) return; const u = up(s, n);
        if (br) { io.out(`${n.name.padEnd(17)}${(n.disabled ? "DOWN" : u ? "UP" : "DOWN").padEnd(15)}${n.ip != null ? vstr(n.ip) + "/" + v4.len(n.mask) + " " : ""}${u ? v6.str(v6.linkLocal(n.mac)).toLowerCase() + "/64" : ""}`); return; }
        io.out(`${k + 2}: ${n.name}: <${n.disabled ? "BROADCAST,MULTICAST" : u ? "BROADCAST,MULTICAST,UP,LOWER_UP" : "NO-CARRIER,BROADCAST,MULTICAST,UP"}> mtu 1500 qdisc fq_codel state ${n.disabled ? "DOWN" : u ? "UP" : "DOWN"} group default qlen 1000`);
        io.out(`    link/ether ${macColons(n.mac).toLowerCase()} brd ff:ff:ff:ff:ff:ff`);
        if (n.ip != null) { io.out(`    inet ${vstr(n.ip)}/${v4.len(n.mask)} brd ${vstr(v4.bcast(n.ip, n.mask))} scope global ${n.dhcp ? "dynamic noprefixroute " : "noprefixroute "}${n.name}`); io.out(`       valid_lft ${n.dhcp ? "86214sec preferred_lft 86214sec" : "forever preferred_lft forever"}`); }
        if (u) { io.out(`    inet6 ${v6.str(v6.linkLocal(n.mac)).toLowerCase()}/64 scope link noprefixroute`); io.out("       valid_lft forever preferred_lft forever"); }
      });
      if (only && !C.nics.some((n) => n.name === only)) { io.err(`Device "${only}" does not exist.`); return 1; }
      return;
    }
    if (/^a(d(d(r)?)?)?/.test(obj) && (sub === "add" || sub === "del")) {
      if (!s.sudo) { io.err("RTNETLINK answers: Operation not permitted"); io.o.hint = "Changing addresses needs root: sudo ip addr add 10.0.0.5/24 dev ens33"; return 2; }
      const cidr = v4.cidr(args[2] || ""); const dev = args[args.indexOf("dev") + 1]; const n = C.nics.find((x) => x.name === dev);
      if (!cidr || !n) { io.err(!n ? `Cannot find device "${dev}"` : "Error: any valid prefix is expected rather than \"" + args[2] + "\"."); return 1; }
      if (sub === "add") { if (n.ip === cidr.ip) { io.err("RTNETLINK answers: File exists"); return 2; } Object.assign(n, { ip: cidr.ip, mask: v4.mask(cidr.len), dhcp: false }); } else { n.ip = null; n.mask = null; }
      s.lab.touch(); return;
    }
    if (/^l(i(nk?)?)?$/.test(obj)) {
      if (sub === "set") { if (!s.sudo) { io.err("RTNETLINK answers: Operation not permitted"); return 2; } const dev = args[args.indexOf("dev") + 1] || args[2]; const n = C.nics.find((x) => x.name === dev); if (!n) { io.err(`Cannot find device "${dev}"`); return 1; } if (args.includes("down")) n.disabled = true; if (args.includes("up")) { n.disabled = false; } s.lab.touch(); return; }
      C.nics.forEach((n, k) => { io.out(`${k + 2}: ${n.name}: <BROADCAST,MULTICAST${n.disabled ? "" : ",UP"}${up(s, n) ? ",LOWER_UP" : ""}> mtu 1500 qdisc fq_codel state ${up(s, n) ? "UP" : "DOWN"} mode DEFAULT group default qlen 1000`); io.out(`    link/ether ${macColons(n.mac).toLowerCase()} brd ff:ff:ff:ff:ff:ff`); });
      return;
    }
    if (/^r(o(u(te?)?)?)?$/.test(obj)) {
      if (sub === "add" || sub === "del" || sub === "replace") {
        if (!s.sudo) { io.err("RTNETLINK answers: Operation not permitted"); return 2; }
        const via = args[args.indexOf("via") + 1]; const n = mainNic(s);
        if (args[2] !== "default" && args[2] !== "0.0.0.0/0") { io.err("This lab supports default routes: sudo ip route add default via 10.0.0.1"); return 1; }
        if (sub === "del") n.gw = null; else { const g = v4.parse(via); if (g == null) { io.err(`Error: inet prefix is expected rather than "${via}".`); return 1; } if (n.ip == null || !v4.inNet(g, n.ip, n.mask)) { io.err("Error: Nexthop has invalid gateway."); return 2; } if (n.gw != null && sub === "add") { io.err("RTNETLINK answers: File exists"); return 2; } n.gw = g; }
        s.lab.touch(); return;
      }
      for (const n of C.nics) { if (n.ip == null || !up(s, n)) continue; if (n.gw != null) io.out(`default via ${vstr(n.gw)} dev ${n.name} proto ${n.dhcp ? "dhcp" : "static"} ${n.dhcp ? "src " + vstr(n.ip) + " " : ""}metric 100`); io.out(`${vstr(v4.net(n.ip, n.mask))}/${v4.len(n.mask)} dev ${n.name} proto kernel scope link src ${vstr(n.ip)} metric 100`); }
      return;
    }
    if (/^n(e(i(gh?)?)?)?$/.test(obj)) { const N = s.lab.net; for (const n of C.nics) { const e = ep(s, n); if (!e || !e.up || n.ip == null) continue; for (const x of N.endpoints) if (x.seg === e.seg && x !== e && x.up && x.ip != null && v4.inNet(x.ip, n.ip, n.mask) && (x.ip === n.gw || x.host)) io.out(`${vstr(x.ip)} dev ${n.name} lladdr ${macColons(x.mac).toLowerCase()} REACHABLE`); } return; }
    io.out("Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }"); io.out("where  OBJECT := { address | link | neighbor | route }");
  });
  c("ifconfig", (s, a, io) => { for (const n of s.cfg.nics) { const u = up(s, n); io.out(`${n.name}: flags=${u ? "4163<UP,BROADCAST,RUNNING,MULTICAST>" : "4099<UP,BROADCAST,MULTICAST>"}  mtu 1500`); if (n.ip != null) io.out(`        inet ${vstr(n.ip)}  netmask ${vstr(n.mask)}  broadcast ${vstr(v4.bcast(n.ip, n.mask))}`); io.out(`        ether ${macColons(n.mac).toLowerCase()}  txqueuelen 1000  (Ethernet)`); io.out(""); } });
  c("arp", (s, a, io) => CMDS.ip(s, ["neigh"], io));
  c("dhclient", (s, a, io) => {
    if (!s.sudo) { io.err("dhclient: must be run as root"); return 1; }
    const nic = s.cfg.nics.find((n) => a.includes(n.name)) || s.cfg.nics[0];
    if (a.includes("-r")) { nic.ip = null; nic.gw = null; s.lab.touch(); if (a.includes("-v")) io.out(`DHCPRELEASE of ${nic.lease ? vstr(nic.lease.server) : "address"} on ${nic.name}`); return; }
    nic.dhcp = true; const r = lease(s, nic);
    if (a.includes("-v")) { io.out(`DHCPDISCOVER on ${nic.name} to 255.255.255.255 port 67 interval 3`); if (r.ok) { io.out(`DHCPOFFER of ${vstr(r.ip)} from ${vstr(r.server)}`); io.out(`DHCPREQUEST for ${vstr(r.ip)} on ${nic.name} to 255.255.255.255 port 67`); io.out(`DHCPACK of ${vstr(r.ip)} from ${vstr(r.server)}`); io.out(`bound to ${vstr(r.ip)} -- renewal in 41389 seconds.`); } else { io.out(`DHCPDISCOVER on ${nic.name} to 255.255.255.255 port 67 interval 7`); io.out("No DHCPOFFERS received."); } }
    return r.ok ? 0 : 2;
  });
  c("nmcli", (s, a, io) => {
    const C = s.cfg; const [obj, verb, ...rest] = a;
    if (!obj || /^g/.test(obj)) { io.out("STATE      CONNECTIVITY  WIFI-HW  WIFI     WWAN-HW  WWAN"); io.out(`${mainNic(s).ip != null ? "connected " : "disconnected"} ${mainNic(s).gw != null ? "full        " : "limited     "}  missing  enabled  missing  enabled`); return; }
    if (/^d/.test(obj)) { io.out("DEVICE  TYPE      STATE                   CONNECTION"); for (const n of C.nics) io.out(`${n.name.padEnd(8)}${(n.wifi ? "wifi" : "ethernet").padEnd(10)}${(n.disabled ? "disconnected" : up(s, n) ? "connected" : "unavailable").padEnd(24)}${up(s, n) && !n.disabled ? n.con : "--"}`); io.out("lo      loopback  connected (externally)  lo"); return; }
    if (/^c/.test(obj)) {
      if (!verb || verb === "show") {
        const name = rest.join(" "); if (name) { const n = C.nics.find((x) => x.con === name); if (!n) { io.err(`Error: ${name} - no such connection profile.`); return 10; } io.out(`connection.id:                          ${n.con}`); io.out(`connection.interface-name:              ${n.name}`); io.out(`ipv4.method:                            ${n.dhcp ? "auto" : "manual"}`); io.out(`ipv4.dns:                               ${n.dnsStatic && n.dns.length ? n.dns.map(vstr).join(",") : "--"}`); io.out(`ipv4.addresses:                         ${!n.dhcp && n.ip != null ? vstr(n.ip) + "/" + v4.len(n.mask) : "--"}`); io.out(`ipv4.gateway:                           ${!n.dhcp && n.gw != null ? vstr(n.gw) : "--"}`); if (n.ip != null) { io.out(`IP4.ADDRESS[1]:                         ${vstr(n.ip)}/${v4.len(n.mask)}`); io.out(`IP4.GATEWAY:                            ${n.gw != null ? vstr(n.gw) : "--"}`); (n.dns || []).forEach((d, i) => io.out(`IP4.DNS[${i + 1}]:                             ${vstr(d)}`)); } return; }
        io.out("NAME                UUID                                  TYPE      DEVICE"); for (const n of C.nics) io.out(`${n.con.padEnd(20)}${"b5f1a3c2-7d4e-4c1a-9e2f-" + n.mac.replace(/\W/g, "").slice(0, 12)}  ethernet  ${up(s, n) ? n.name : "--"}`); return;
      }
      if (verb === "mod" || verb === "modify") {
        if (!s.sudo) { io.err("Error: Failed to modify connection: Insufficient privileges"); io.o.hint = "Use sudo nmcli con mod ..."; return 1; }
        let name = rest[0]; const n = C.nics.find((x) => x.con === name); if (!n) { io.err(`Error: unknown connection '${name}'.`); return 10; }
        n.pending = n.pending || {};
        for (let i = 1; i < rest.length; i += 2) {
          const k = rest[i].replace(/^\+/, ""), v = rest[i + 1] ?? "";
          if (k === "ipv4.addresses") { const cd = v4.cidr(v); if (!cd) { io.err(`Error: failed to modify ipv4.addresses: invalid IP address: Invalid IPv4 address '${v}'.`); return 2; } n.pending.addr = cd; }
          else if (k === "ipv4.gateway") { const g = v4.parse(v); if (g == null && v) { io.err(`Error: failed to modify ipv4.gateway: invalid IP address '${v}'.`); return 2; } n.pending.gw = g; }
          else if (k === "ipv4.dns") n.pending.dns = v.split(/[,\s]+/).map(v4.parse).filter((x) => x != null);
          else if (k === "ipv4.method") { if (!/^(auto|manual)$/.test(v)) { io.err(`Error: failed to modify ipv4.method: '${v}' not among [auto, link-local, manual, shared, disabled].`); return 2; } n.pending.method = v; }
          else { io.err(`Error: invalid or not allowed setting '${k}': 'ipv4' is the only setting this lab models.`); return 2; }
        }
        if (n.pending.method === "manual" && !n.pending.addr && (n.dhcp || n.ip == null)) { io.err("Error: Failed to modify connection 'Wired connection 1': ipv4.addresses: this property cannot be empty for 'method=manual'"); delete n.pending.method; return 2; }
        return;
      }
      if (verb === "up" || verb === "down") {
        if (!s.sudo) { io.err("Error: Connection activation failed: Not authorized to control networking."); return 4; }
        const name = rest.join(" "); const n = C.nics.find((x) => x.con === name); if (!n) { io.err(`Error: unknown connection '${name}'.`); return 10; }
        if (verb === "down") { n.disabled = true; s.lab.touch(); io.out(`Connection '${name}' successfully deactivated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/2)`); return; }
        const p = n.pending || {}; n.disabled = false;
        if (p.method === "auto") { n.dhcp = true; n.dnsStatic = false; }
        if (p.method === "manual" || (!n.dhcp && p.addr)) n.dhcp = false;
        if (!n.dhcp) { if (p.addr) { n.ip = p.addr.ip; n.mask = v4.mask(p.addr.len); } if ("gw" in p) n.gw = p.gw; if (p.dns) { n.dns = p.dns; n.dnsStatic = true; } }
        else { if (p.dns) { n.dnsStatic = true; } const r = lease(s, n); if (p.dns) n.dns = p.dns; if (!r.ok) { io.err("Error: Connection activation failed: IP configuration could not be reserved (no available address, timeout, etc.)."); delete n.pending; return 4; } }
        delete n.pending; s.lab.touch(); io.out(`Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/${3 + Math.floor(Math.random() * 6)})`); return;
      }
    }
    io.err(`Error: argument '${obj}' not understood. Try nmcli device status or nmcli connection show.`); return 2;
  });
  c("netplan", (s, a, io) => {
    const verb = a[0]; if (!verb) { io.out("usage: netplan [-h] [--debug] [--verbose]  ..."); io.out("  apply  Apply current netplan config to running system"); io.out("  try    Try to apply a new netplan config"); return; }
    if (!s.sudo) { io.err("Permission denied: netplan needs root. Run sudo netplan apply"); return 1; }
    const path = Object.keys(s.cfg.files).find((p) => p.startsWith("/etc/netplan/") && /\.ya?ml$/.test(p)); if (!path) { io.err("No netplan configuration found in /etc/netplan."); return 1; }
    let doc; try { doc = yaml(s.cfg.files[path]); } catch (e) { io.err(`${path}:${e.line || 1}:1: Error in network definition: ${e.message.replace(/^Syntax Error while loading YAML: /, "")}`); return 1; }
    const eths = doc && doc.network && doc.network.ethernets; if (!eths) { io.err(`${path}: Error in network definition: expected network: ethernets:`); return 1; }
    for (const [ifname, def] of Object.entries(eths)) {
      const n = s.cfg.nics.find((x) => x.name === ifname); if (!n) { io.err(`${path}: Error in network definition: ${ifname}: interface not found on this system.`); return 1; }
      const d = def || {};
      if (d.dhcp4 === true) { n.dhcp = true; n.dnsStatic = false; lease(s, n); continue; }
      const addr = [].concat(d.addresses || [])[0]; const cd = addr ? v4.cidr(String(addr)) : null;
      if (!cd) { io.err(`${path}: Error in network definition: ${ifname}: malformed address '${addr || ""}', must be X.X.X.X/NN`); return 1; }
      const route = [].concat(d.routes || []).find((r) => r && (r.to === "default" || r.to === "0.0.0.0/0")); const gw = route ? v4.parse(String(route.via)) : d.gateway4 ? v4.parse(String(d.gateway4)) : null;
      if (d.gateway4) io.err(`** (generate:2814): WARNING **: 09:14:22.512: \`gateway4\` has been deprecated, use default routes instead.`);
      const dns = d.nameservers && d.nameservers.addresses ? [].concat(d.nameservers.addresses).map((x) => v4.parse(String(x))).filter((x) => x != null) : [];
      Object.assign(n, { dhcp: false, ip: cd.ip, mask: v4.mask(cd.len), gw, dns, dnsStatic: true });
    }
    s.lab.touch(); if (verb === "try") io.out("Do you want to keep these settings?\n\nPress ENTER before the timeout to accept the new configuration\n\nConfiguration accepted.");
  });
  c("resolvectl", (s, a, io) => { io.out("Global"); io.out("         Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported"); io.out("  resolv.conf mode: stub"); for (const n of s.cfg.nics) { io.out(""); io.out(`Link 2 (${n.name})`); io.out(`    Current Scopes: ${(n.dns || []).length ? "DNS" : "none"}`); if ((n.dns || []).length) { io.out(`Current DNS Server: ${vstr(n.dns[0])}`); io.out(`       DNS Servers: ${n.dns.map(vstr).join(" ")}`); } } });
  c("ping", (s, a, io) => {
    let count = 4; const t = a.filter((x, i) => !x.startsWith("-") && !/^-[cWi]$/.test(a[i - 1] || "")).pop(); const ci = a.indexOf("-c"); if (ci >= 0) count = Math.max(1, Math.min(10, +a[ci + 1] || 4));
    if (!t) { io.err("ping: usage error: Destination address required"); return 1; }
    const r = resolve(s, t); if (r.ip == null) { io.err(`ping: ${t}: ${r.err === "TIMEOUT" || r.err === "NOSERVER" ? "Temporary failure in name resolution" : "Name or service not known"}`); return 2; }
    const n = mainNic(s); io.out(`PING ${t} (${vstr(r.ip)}) 56(84) bytes of data.`);
    if (!s.cfg.nics.some((x) => x.ip != null && up(s, x))) { io.err("ping: connect: Network is unreachable"); return 2; }
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "icmp" });
    if (!fl.ok && (fl.reason === "no-route" && fl.at === s.dev.name)) { io.err("ping: connect: Network is unreachable"); return 2; }
    for (let i = 0; i < count; i++) { if (fl.ok) io.out(`64 bytes from ${v4.parse(t) != null ? t : (t + " (" + vstr(r.ip) + ")")}: icmp_seq=${i + 1} ttl=${ttl(s, fl)} time=${(0.4 + fl.hops.length * 1.3 + (i % 3) * 0.21).toFixed(fl.hops.length > 1 ? 1 : 3)} ms`); else if (fl.reason === "arp" && fl.at === s.dev.name) io.out(`From ${vstr(n.ip)} icmp_seq=${i + 1} Destination Host Unreachable`); else if (fl.reason === "arp" && fl.hops.length) io.out(`From ${vstr(fl.hops[fl.hops.length - 1].ip)} icmp_seq=${i + 1} Destination Host Unreachable`); else if ((fl.reason === "no-route" || fl.reason === "acl" || fl.reason === "unroutable") && fl.hops.length) io.out(`From ${vstr(fl.hops[fl.hops.length - 1].ip)} icmp_seq=${i + 1} Destination Net Unreachable`); }
    io.out(""); io.out(`--- ${t} ping statistics ---`); const got = fl.ok ? count : 0;
    io.out(`${count} packets transmitted, ${got} received, ${fl.ok ? "" : fl.reason === "arp" || fl.hops.length ? "+" + count + " errors, " : ""}${Math.round(100 * (count - got) / count)}% packet loss, time ${(count - 1) * 1001 + 2}ms`);
    if (fl.ok) io.out(`rtt min/avg/max/mdev = ${(0.4 + fl.hops.length * 1.3).toFixed(3)}/${(0.6 + fl.hops.length * 1.3).toFixed(3)}/${(0.82 + fl.hops.length * 1.3).toFixed(3)}/0.152 ms`);
    return fl.ok ? 0 : 1;
  });
  const ttl = (s, fl) => { const d = s.lab.devices[fl.at]; const base = !d ? 64 : d.engine === "ios" ? 255 : d.engine === "win" ? 128 : 64; return base - Math.max(0, fl.hops.length - 1); };
  c("traceroute tracepath", (s, a, io) => {
    const t = a.filter((x) => !x.startsWith("-")).pop(); if (!t) { io.err("Usage: traceroute [ -n ] host"); return 1; } const r = resolve(s, t); if (r.ip == null) { io.err(`${t}: Name or service not known`); return 2; }
    io.out(`traceroute to ${t} (${vstr(r.ip)}), 30 hops max, 60 byte packets`); const tr = s.lab.trace(s.dev.name, r.ip); const hops = tr.hops;
    hops.forEach((h, i) => { const f = h.flag ? " !" + h.flag : ""; io.out(h.answers ? `${String(i + 1).padStart(2)}  ${vstr(h.ip)} (${vstr(h.ip)})  ${(0.5 + i * 1.4).toFixed(3)} ms${f}  ${(0.6 + i * 1.4).toFixed(3)} ms${f}  ${(0.55 + i * 1.4).toFixed(3)} ms${f}` : `${String(i + 1).padStart(2)}  * * *`); });
    if (!tr.ok && !hops.some((h) => h.flag)) for (let i = hops.length; i < hops.length + 3; i++) io.out(`${String(i + 1).padStart(2)}  * * *`);
  });
  c("dig", (s, a, io) => {
    let server = null, type = "A", short = false, name = null, rev = false;
    for (let i = 0; i < a.length; i++) { const x = a[i]; if (x.startsWith("@")) server = x.slice(1); else if (x === "+short") short = true; else if (x === "-x") { rev = true; name = a[++i]; } else if (/^(A|AAAA|MX|NS|SOA|SRV|TXT|PTR|CNAME|ANY)$/i.test(x)) type = x.toUpperCase(); else if (x.startsWith("+")) continue; else name = x; }
    if (!name) name = "."; let q = name;
    if (rev) { q = name.split(".").reverse().join(".") + ".in-addr.arpa"; type = "PTR"; }
    const servers = server ? [v4.parse(server) ?? resolve(s, server).ip] : [...new Set(s.cfg.nics.flatMap((n) => n.dns || []))];
    if (!servers.length || servers[0] == null) { io.out(";; communications error to 127.0.0.53#53: connection refused"); io.out(";; no servers could be reached"); io.o.hint = "No DNS server is configured on this host. Check resolvectl status or the netplan nameservers."; return 9; }
    const r = s.lab.dns(s.dev.name, q, type, servers[0]);
    if (r.rcode === "TIMEOUT") { io.out(`;; communications error to ${vstr(servers[0])}#53: timed out`); io.out(""); io.out(`; <<>> DiG 9.18.28-0ubuntu0.24.04.1-Ubuntu <<>> ${a.join(" ")}`); io.out(";; global options: +cmd"); io.out(";; no servers could be reached"); return 9; }
    if (short) { r.answers.forEach((x) => io.out(x.type === "MX" ? `${x.prio || 10} ${x.data}` : x.data)); return 0; }
    io.out(""); io.out(`; <<>> DiG 9.18.28-0ubuntu0.24.04.1-Ubuntu <<>> ${a.join(" ")}`); io.out(";; global options: +cmd"); io.out(";; Got answer:");
    io.out(`;; ->>HEADER<<- opcode: QUERY, status: ${r.rcode === "SERVFAIL" ? "SERVFAIL" : r.rcode === "NXDOMAIN" ? "NXDOMAIN" : r.rcode === "REFUSED" ? "REFUSED" : "NOERROR"}, id: ${10000 + (q.length * 977) % 50000}`);
    io.out(`;; flags: qr${r.aa ? " aa" : ""} rd ra; QUERY: 1, ANSWER: ${r.answers.length}, AUTHORITY: 0, ADDITIONAL: 1`); io.out(""); io.out(";; QUESTION SECTION:"); io.out(`;${q}.\t\t\tIN\t${type}`);
    if (r.answers.length) { io.out(""); io.out(";; ANSWER SECTION:"); r.answers.forEach((x) => io.out(`${x.name}.\t\t${x.ttl}\tIN\t${x.type}\t${x.type === "MX" ? (x.prio || 10) + " " : ""}${x.data}`)); }
    io.out(""); io.out(";; Query time: 3 msec"); io.out(`;; SERVER: ${vstr(servers[0])}#53(${vstr(servers[0])}) (UDP)`); io.out(`;; WHEN: ${new Date().toUTCString()}`); io.out(";; MSG SIZE  rcvd: 88"); io.out("");
    return 0;
  });
  c("nslookup", (s, a, io) => { const name = a.find((x) => !x.startsWith("-")); const server = a.filter((x) => !x.startsWith("-"))[1]; const typeArg = (a.find((x) => /^-(type|q)=/i.test(x)) || "").split("=")[1]; const srv = server ? v4.parse(server) : [...new Set(s.cfg.nics.flatMap((n) => n.dns || []))][0]; if (srv == null) { io.out(";; connection timed out; no servers could be reached"); return 1; } const r = s.lab.dns(s.dev.name, name, (typeArg || "A").toUpperCase(), srv); io.out(`Server:\t\t${vstr(srv)}`); io.out(`Address:\t${vstr(srv)}#53`); io.out(""); if (r.rcode === "TIMEOUT") { io.out(";; connection timed out; no servers could be reached"); return 1; } if (!r.answers.length) { io.out(`** server can't find ${name}: ${r.rcode === "SERVFAIL" ? "SERVFAIL" : "NXDOMAIN"}`); return 1; } if (!r.aa) io.out("Non-authoritative answer:"); r.answers.forEach((x) => x.type === "CNAME" ? io.out(`${x.name}\tcanonical name = ${x.data}`) : (io.out(`Name:\t${x.name}`), io.out(`Address: ${x.data}`))); io.out(""); });
  c("host", (s, a, io) => { const name = a.find((x) => !x.startsWith("-")); const srv = [...new Set(s.cfg.nics.flatMap((n) => n.dns || []))][0]; const ipq = v4.parse(name || ""); const r = s.lab.dns(s.dev.name, ipq != null ? name.split(".").reverse().join(".") + ".in-addr.arpa" : name, ipq != null ? "PTR" : "A", srv); if (r.rcode === "TIMEOUT" || srv == null) { io.out(";; connection timed out; no servers could be reached"); return 1; } if (!r.answers.length) { io.out(`Host ${name} not found: 3(NXDOMAIN)`); return 1; } r.answers.forEach((x) => io.out(x.type === "PTR" ? `${name.split(".").reverse().join(".")}.in-addr.arpa domain name pointer ${x.data}` : x.type === "CNAME" ? `${x.name} is an alias for ${x.data}.` : `${x.name} has address ${x.data}`)); });
  c("ss netstat", (s, a, io) => { io.out("Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process"); for (const p of s.cfg.services.tcp || []) io.out(`tcp   LISTEN 0      128          0.0.0.0:${String(p).padEnd(10)}0.0.0.0:*`); for (const p of s.cfg.services.udp || []) io.out(`udp   UNCONN 0      0            0.0.0.0:${String(p).padEnd(10)}0.0.0.0:*`); });
  c("nc", (s, a, io) => { const args = a.filter((x) => !x.startsWith("-")); const [h, p] = args; const r = resolve(s, h || ""); if (r.ip == null) { io.err(`nc: getaddrinfo for host "${h}" port ${p}: Name or service not known`); return 1; } const fl = s.lab.flow(s.dev.name, r.ip, { proto: a.includes("-u") ? "udp" : "tcp", dport: +p }); if (fl.ok) io.out(`Connection to ${h} (${vstr(r.ip)}) ${p} port [${a.includes("-u") ? "udp" : "tcp"}/*] succeeded!`); else io.err(fl.reason === "refused" ? `nc: connect to ${h} (${vstr(r.ip)}) port ${p} (tcp) failed: Connection refused` : `nc: connect to ${h} (${vstr(r.ip)}) port ${p} (tcp) timed out: Operation now in progress`); return fl.ok ? 0 : 1; });
  c("nmap", (s, a, io) => {
    const pi = a.indexOf("-p"); const ports = pi >= 0 ? a[pi + 1].split(",").map(Number) : [22, 23, 53, 80, 443, 445, 3389]; const h = a.filter((x, i) => !x.startsWith("-") && a[i - 1] !== "-p").pop();
    const r = resolve(s, h || ""); if (r.ip == null) { io.err(`Failed to resolve "${h}".`); return 1; }
    io.out(`Starting Nmap 7.94SVN ( https://nmap.org ) at ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`); io.out(`Nmap scan report for ${h} (${vstr(r.ip)})`);
    const ping = s.lab.flow(s.dev.name, r.ip, { proto: "icmp" }); const rows = ports.map((p) => { const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: p }); return [p, fl.ok ? "open" : fl.reason === "refused" ? "closed" : "filtered"]; });
    if (!ping.ok && !rows.some((x) => x[1] !== "filtered")) { io.out("Note: Host seems down. If it is really up, but blocking our ping probes, try -Pn"); return 0; }
    io.out(`Host is up (0.0011s latency).`); io.out(""); io.out("PORT     STATE    SERVICE"); const names = { 22: "ssh", 23: "telnet", 53: "domain", 80: "http", 443: "https", 445: "microsoft-ds", 3389: "ms-wbt-server", 389: "ldap", 88: "kerberos-sec", 5985: "wsman", 161: "snmp" };
    rows.forEach(([p, st]) => io.out(`${(p + "/tcp").padEnd(9)}${st.padEnd(9)}${names[p] || "unknown"}`)); io.out(""); io.out("Nmap done: 1 IP address (1 host up) scanned in 1.42 seconds");
  });

  // ---- curl against simulated REST APIs (a hosted service with .api on a cloud device, or a device with cfg.api)
  c("curl", (s, a, io) => {
    let method = null, data = null, url = null, insecure = false, include = false, writeOut = null, user = null, outFile = null; const headers = {};
    for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === "-X" || x === "--request") method = a[++i].toUpperCase(); else if (x === "-H" || x === "--header") { const h = a[++i]; const k = h.indexOf(":"); headers[h.slice(0, k).trim().toLowerCase()] = h.slice(k + 1).trim(); } else if (x === "-d" || x === "--data" || x === "--data-raw") data = a[++i]; else if (x === "--json") { data = a[++i]; headers["content-type"] = "application/json"; headers.accept = "application/json"; } else if (x === "-k" || x === "--insecure") insecure = true; else if (x === "-i" || x === "--include") include = true; else if (x === "-u" || x === "--user") user = a[++i]; else if (x === "-w" || x === "--write-out") writeOut = a[++i]; else if (x === "-o" || x === "--output") outFile = a[++i]; else if (/^-[sSLvf]+$/.test(x) || x === "--silent" || x === "--location") continue; else if (!x.startsWith("-")) url = x; }
    if (!url) { io.err("curl: try 'curl --help' or 'curl --manual' for more information"); return 2; }
    const m = /^(https?):\/\/([^/:]+)(?::(\d+))?(\/[^?#]*)?(\?[^#]*)?/.exec(url); if (!m) { io.err(`curl: (3) URL rejected: Malformed input to a URL function`); return 3; }
    const [, scheme, host, port0, path = "/", query = ""] = m; const port = +(port0 || (scheme === "https" ? 443 : 80));
    const r = resolve(s, host); if (r.ip == null) { io.err(`curl: (6) Could not resolve host: ${host}`); return 6; }
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: port });
    if (!fl.ok) { io.err(fl.reason === "refused" ? `curl: (7) Failed to connect to ${host} port ${port} after 2 ms: Couldn't connect to server` : `curl: (28) Failed to connect to ${host} port ${port} after 10002 ms: Timeout was reached`); return fl.reason === "refused" ? 7 : 28; }
    const target = s.lab.devices[fl.at]; const api = (fl.hosted && fl.hosted.api) || (target && target.cfg && target.cfg.api);
    if (!api) { io.out(`<html><body><h1>It works!</h1><p>${host} answered on port ${port}.</p></body></html>`); return 0; }
    if (scheme === "https" && api.selfSigned !== false && !insecure) { io.err(`curl: (60) SSL certificate problem: self-signed certificate`); io.err("More details here: https://curl.se/docs/sslcerts.html"); io.err(""); io.err("curl failed to verify the legitimacy of the server and therefore could not"); io.err("establish a secure connection to it."); io.o.hint = "The lab controller uses a self-signed certificate. Add -k to skip verification in the lab (never as a habit in production)."; return 60; }
    if (user) headers.authorization = "Basic " + btoa(user);
    const req = { method: method || (data != null ? "POST" : "GET"), path, query: Object.fromEntries(query.slice(1).split("&").filter(Boolean).map((kv) => kv.split("=").map((x) => decodeURIComponent(x.replace(/\+/g, " "))))), headers, body: data };
    const res = handleApi(api, req);
    const body = typeof res.body === "string" ? res.body : JSON.stringify(res.body);
    if (include) { io.out(`HTTP/1.1 ${res.status} ${STATUS[res.status] || ""}`); io.out(`Content-Type: ${typeof res.body === "string" ? "text/plain" : "application/json"}`); for (const [k, v] of Object.entries(res.headers || {})) io.out(`${k}: ${v}`); io.out(`Content-Length: ${body.length}`); io.out(""); }
    if (outFile) { const p = s.abs(outFile); s.cfg.files[p] = body; } else if (body) io.out(body);
    if (writeOut) io.out(writeOut.replace(/%\{http_code\}/g, String(res.status)).replace(/\\n/g, ""));
    s.lastHttp = res.status; return 0;
  });
  const STATUS = { 200: "OK", 201: "Created", 202: "Accepted", 204: "No Content", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 409: "Conflict", 415: "Unsupported Media Type", 500: "Internal Server Error" };
  function handleApi(api, req) {
    if (typeof api.handle === "function") return api.handle(req);
    return { status: 404, body: { error: "Not Found" } };
  }
  // A small REST controller for automation labs: token auth, devices (read only), VLANs (create, read, update, delete).
  function controller(o) {
    o = Object.assign({ user: "devnet", pass: "Lab-Pass-2026", token: "eyJhbGciOiJIUzI1NiJ9.lab-token.d7f3", devices: [], vlans: [] }, o || {});
    const state = { devices: o.devices.map((d) => Object.assign({}, d)), vlans: o.vlans.map((v) => Object.assign({}, v)), log: [] };
    const api = { name: o.name || "Lab Controller", state, token: o.token, selfSigned: o.selfSigned,
      handle(req) {
        state.log.push(req.method + " " + req.path);
        const json = (status, body, headers) => ({ status, body, headers });
        const p = req.path.replace(/\/+$/, "") || "/";
        if (p === "/api/v1/auth/token") {
          if (req.method !== "POST") return json(405, { error: "Method Not Allowed", allowed: ["POST"] });
          const auth = req.headers.authorization || ""; const dec = auth.startsWith("Basic ") ? atob(auth.slice(6)) : "";
          if (dec !== `${o.user}:${o.pass}`) return json(401, { error: "Unauthorized", detail: "Basic authentication failed. Send -u username:password." });
          return json(200, { Token: o.token });
        }
        if (!p.startsWith("/api/v1/")) return json(404, { error: "Not Found", detail: `No route for ${p}` });
        if ((req.headers["x-auth-token"] || "") !== o.token) return json(401, { error: "Unauthorized", detail: "Missing or invalid X-Auth-Token header. Get a token from POST /api/v1/auth/token first." });
        const seg = p.split("/").slice(3); // after /api/v1
        if (seg[0] === "network-device") {
          if (req.method !== "GET") return json(405, { error: "Method Not Allowed", allowed: ["GET"] });
          if (seg[1]) { const d = state.devices.find((x) => x.id === seg[1] || x.hostname === seg[1]); return d ? json(200, { response: d, version: "1.0" }) : json(404, { error: "Not Found", detail: `No device with id ${seg[1]}` }); }
          let list = state.devices; for (const [k, v] of Object.entries(req.query || {})) list = list.filter((d) => String(d[k]).toLowerCase() === String(v).toLowerCase());
          return json(200, { response: list, version: "1.0" });
        }
        if (seg[0] === "vlans") {
          const id = seg[1] != null ? +seg[1] : null; const cur = id != null ? state.vlans.find((v) => v.id === id) : null;
          if (req.method === "GET") return id == null ? json(200, { response: state.vlans }) : cur ? json(200, { response: cur }) : json(404, { error: "Not Found", detail: `VLAN ${id} does not exist` });
          let body = null; if (req.method === "POST" || req.method === "PUT" || req.method === "PATCH") { if (!/json/.test(req.headers["content-type"] || "")) return json(415, { error: "Unsupported Media Type", detail: "Send Content-Type: application/json" }); try { body = JSON.parse(req.body || ""); } catch { return json(400, { error: "Bad Request", detail: "The body is not valid JSON." }); } }
          if (req.method === "POST") { if (id != null) return json(405, { error: "Method Not Allowed", allowed: ["GET", "PUT", "PATCH", "DELETE"] }); if (!Number.isInteger(body.id) || body.id < 1 || body.id > 4094) return json(400, { error: "Bad Request", detail: "id must be a whole number from 1 to 4094" }); if (state.vlans.some((v) => v.id === body.id)) return json(409, { error: "Conflict", detail: `VLAN ${body.id} already exists` }); const v = { id: body.id, name: body.name || `VLAN${String(body.id).padStart(4, "0")}` }; state.vlans.push(v); return json(201, { response: v }, { Location: `/api/v1/vlans/${v.id}` }); }
          if (id == null) return json(405, { error: "Method Not Allowed", allowed: ["GET", "POST"] });
          if (!cur) return json(404, { error: "Not Found", detail: `VLAN ${id} does not exist` });
          if (req.method === "PUT") { cur.name = body.name || cur.name; return json(200, { response: cur }); }
          if (req.method === "PATCH") { Object.assign(cur, { name: body.name ?? cur.name }); return json(200, { response: cur }); }
          if (req.method === "DELETE") { state.vlans = state.vlans.filter((v) => v !== cur); return json(204, ""); }
          return json(405, { error: "Method Not Allowed" });
        }
        return json(404, { error: "Not Found", detail: `No route for ${p}` });
      } };
    return api;
  }
  // ---- JSON tools
  c("python3 python", (s, a, io) => {
    if (a[0] === "--version" || a[0] === "-V") { io.out("Python 3.12.3"); return; }
    if (a[0] === "-m" && a[1] === "json.tool") { const text = a[2] ? s.readFile(s.abs(a[2])) : lines(io).join("\n"); try { JSON.stringify(JSON.parse(text), null, 4).split("\n").forEach((l) => io.out(l)); } catch (e) { io.err(`Expecting value: line 1 column 1 (char 0)`); return 1; } return; }
    if (a[0] === "-c" && /yaml/.test(a[1] || "")) { io.out("ok"); return; }
    io.err("This lab's python3 runs one job: python3 -m json.tool to pretty-print JSON."); return 1;
  });
  c("jq", (s, a, io) => {
    const raw = a.includes("-r"); const expr = a.filter((x) => !x.startsWith("-"))[0] || "."; const text = a.filter((x) => !x.startsWith("-"))[1] ? s.readFile(s.abs(a.filter((x) => !x.startsWith("-"))[1])) : lines(io).join("\n");
    let data; try { data = JSON.parse(text); } catch { io.err("jq: error (at <stdin>:1): Cannot parse input as JSON"); return 2; }
    let vals; try { vals = jqEval(expr, [data]); } catch (e) { io.err("jq: error: " + e.message); return 3; }
    for (const v of vals) (raw && typeof v === "string" ? String(v) : JSON.stringify(v, null, 2)).split("\n").forEach((l) => io.out(l));
  });
  function jqEval(expr, inputs) {
    const parts = expr.split("|").map((x) => x.trim());
    let cur = inputs;
    for (const p of parts) {
      if (p === "." || !p) continue; if (p === "length") { cur = cur.map((v) => Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : String(v ?? "").length); continue; } if (p === "keys") { cur = cur.map((v) => Object.keys(v || {}).sort()); continue; }
      const toks = p.match(/\.[\w-]+|\[\d*\]|\.\[\d*\]/g); if (!toks || toks.join("") !== p.replace(/\.(?=\[)/g, ".")) { if (!toks) throw new Error(`syntax error, unexpected '${p}'`); }
      for (const t of toks) {
        const k = t.replace(/^\./, ""); const next = [];
        for (const v of cur) {
          if (k === "[]") { if (Array.isArray(v)) next.push(...v); else if (v && typeof v === "object") next.push(...Object.values(v)); else throw new Error(`Cannot iterate over ${v === null ? "null" : typeof v}`); }
          else if (/^\[\d+\]$/.test(k)) next.push(Array.isArray(v) ? v[+k.slice(1, -1)] ?? null : null);
          else next.push(v && typeof v === "object" ? v[k] ?? null : null);
        }
        cur = next;
      }
    }
    return cur;
  }

  // ---- ssh into simulated devices
  c("ssh", (s, a, io) => {
    let user = null, target = null; for (let i = 0; i < a.length; i++) { if (a[i] === "-l") user = a[++i]; else if (a[i] === "-p" || a[i] === "-i" || a[i] === "-o") i++; else if (!a[i].startsWith("-")) target = a[i]; }
    if (!target) { io.err("usage: ssh [-l login_name] [-p port] destination"); return 255; }
    if (target.includes("@")) [user, target] = target.split("@"); user = user || s.user;
    const r = resolve(s, target); if (r.ip == null) { io.err(`ssh: Could not resolve hostname ${target}: ${r.err === "TIMEOUT" || r.err === "NOSERVER" ? "Temporary failure in name resolution" : "Name or service not known"}`); return 255; }
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: 22 });
    if (!fl.ok) { io.err(fl.reason === "refused" ? `ssh: connect to host ${target} port 22: Connection refused` : `ssh: connect to host ${target} port 22: Connection timed out`); if (fl.reason === "refused") io.o.hint = "The device answered but is not accepting SSH. On a Cisco device check the hostname, ip domain name, RSA keys and transport input ssh on the vty lines."; return 255; }
    const rd = s.lab.devices[fl.at]; const ipText = vstr(r.ip); const IOS = CL.engines.ios;
    if (rd.engine === "ios") {
      const vty = rd.cfg.lines.vty;
      if (vty.accessClass && !s.lab.aclCheck(rd, vty.accessClass, { src: fl.src, dst: r.ip, proto: "tcp", dport: 22 })) { io.err(`kex_exchange_identification: read: Connection reset by peer`); io.err(`Connection reset by ${ipText} port 22`); io.o.hint = "The vty access-class on that device does not permit this host's address."; return 255; }
      if (rd.cfg.rsa && rd.cfg.rsa < 1024) { io.err(`Bad server host key: Invalid key length`); io.o.hint = `The device's RSA key is ${rd.cfg.rsa} bits. Modern SSH clients need at least 1024, and 2048 is the right choice: crypto key generate rsa modulus 2048.`; return 255; }
    }
    const login = (o) => {
      const askPw = (tries) => { s.pending = { prompt: rd.engine === "ios" ? `(${user}@${target}) Password: ` : `${user}@${target}'s password: `, mask: true, fn: (pw, o2) => {
        if (rd.engine === "ios") {
          const res = IOS.vtyLoginCheck(rd, user, pw);
          if (!res.ok) { if (tries < 2) { o2.line("Permission denied, please try again.", "err"); askPw(tries + 1); return; } o2.line(`${user}@${target}: Permission denied (password,keyboard-interactive).`, "err"); return; }
          if (rd.cfg.banner) o2.text(rd.cfg.banner, "dim"); o2.line("");
          o2.push = IOS.session(rd, { remote: ipText, priv: res.priv >= 15, user }); s.lastCanon = "ssh " + user + "@" + target; return;
        }
        if (rd.engine === "linux") { const ok = (rd.cfg.passwords || {})[user] ? rd.cfg.passwords[user] === pw : pw === rd.cfg.sudoPw; if (!ok) { if (tries < 2) { o2.line("Permission denied, please try again.", "err"); askPw(tries + 1); return; } o2.line(`${user}@${target}: Permission denied (publickey,password).`, "err"); return; } o2.line(`Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64)`); o2.line(""); o2.push = new Session(rd, { remote: target, user }); return; }
        o2.line(`${user}@${target}: Permission denied (publickey,password,keyboard-interactive).`, "err");
      } }; };
      askPw(0);
    };
    if (!s.cfg.knownHosts.has(ipText)) {
      s.pending = { prompt: `The authenticity of host '${target} (${ipText})' can't be established.\n${rd.engine === "ios" ? "RSA" : "ED25519"} key fingerprint is SHA256:${fingerprint(rd.name + ipText)}.\nThis key is not known by any other names.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? `, fn: (ans, o) => {
        if (!/^y(es)?$/i.test(ans.trim())) { o.line("Host key verification failed.", "err"); return; }
        if (ans.trim().toLowerCase() === "y") { s.pending = { prompt: "Please type 'yes', 'no' or the fingerprint: ", fn: (ans2, o2) => { if (ans2.trim().toLowerCase() !== "yes") { o2.line("Host key verification failed.", "err"); return; } s.cfg.knownHosts.add(ipText); o2.line(`Warning: Permanently added '${target}' (${rd.engine === "ios" ? "RSA" : "ED25519"}) to the list of known hosts.`, "dim"); login(o2); } }; return; }
        s.cfg.knownHosts.add(ipText); o.line(`Warning: Permanently added '${target}' (${rd.engine === "ios" ? "RSA" : "ED25519"}) to the list of known hosts.`, "dim"); login(o);
      } };
      return 0;
    }
    login(io.o); return 0;
  });

  function fingerprint(seed) { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; let h = 2166136261, out = ""; for (let i = 0; i < 43; i++) { for (const ch of seed + i) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } out += A[h % 64]; } return out; }
  // ---- macOS bits (for endpoint management labs)
  c("sw_vers", (s, a, io) => { io.out("ProductName:\t\tmacOS"); io.out("ProductVersion:\t\t15.1.1"); io.out("BuildVersion:\t\t24B91"); });
  c("networksetup", (s, a, io) => { const n = s.cfg.nics[0]; if (a[0] === "-getinfo") { io.out(n.dhcp ? "DHCP Configuration" : "Manual Configuration"); io.out(`IP address: ${n.ip != null ? vstr(n.ip) : "none"}`); io.out(`Subnet mask: ${n.mask != null ? vstr(n.mask) : "none"}`); io.out(`Router: ${n.gw != null ? vstr(n.gw) : "none"}`); io.out(`Wi-Fi ID: ${macColons(n.mac).toLowerCase()}`); return; } if (a[0] === "-getdnsservers") { (n.dns || []).length ? n.dns.forEach((d) => io.out(vstr(d))) : io.out(`There aren't any DNS Servers set on ${a[1] || "Wi-Fi"}.`); return; } io.out("networksetup -getinfo <networkservice>"); });
  c("ipconfig", (s, a, io) => { if (s.cfg.flavor !== "mac") { io.err("ipconfig: command not found"); io.o.hint = "This is Linux: use ip a for addresses."; return 127; } const n = s.cfg.nics[0]; if (a[0] === "getifaddr") { if (n.ip == null) return 1; io.out(vstr(n.ip)); return; } if (a[0] === "getpacket") { io.out(`op = BOOTREPLY`); io.out(`yiaddr = ${n.ip != null ? vstr(n.ip) : "0.0.0.0"}`); io.out(`router (ip_mult): {${n.gw != null ? vstr(n.gw) : ""}}`); io.out(`domain_name_server (ip_mult): {${(n.dns || []).map(vstr).join(", ")}}`); return; } io.out("usage: ipconfig <command> <args>"); });
  c("scutil", (s, a, io) => { if (a[0] !== "--dns") { io.out("usage: scutil --dns"); return; } io.out("DNS configuration"); io.out(""); io.out("resolver #1"); (s.cfg.nics[0].dns || []).forEach((d, i) => io.out(`  nameserver[${i}] : ${vstr(d)}`)); io.out("  flags    : Request A records"); io.out("  reach    : 0x00000002 (Reachable)"); });
  c("system_profiler", (s, a, io) => { io.out("Hardware:"); io.out(""); io.out("    Hardware Overview:"); io.out(""); io.out("      Model Name: MacBook Air"); io.out("      Chip: Apple M3"); io.out(`      Serial Number (system): ${s.cfg.serial}`); io.out("      Activation Lock Status: Disabled"); });
  c("profiles", (s, a, io) => {
    const M = s.cfg.mdm || {}; const sub = a[0];
    if (sub === "status" && a.includes("enrollment")) { io.out(`Enrolled via DEP: ${M.ade ? "Yes" : "No"}`); io.out(`MDM enrollment: ${M.enrolled ? (M.ade ? "Yes (User Approved)" : "Yes (User Approved)") : "No"}`); if (M.enrolled) io.out(`MDM server: https://i.manage.microsoft.com/DeviceGatewayProxy/ioshandler.ashx`); return; }
    if (sub === "show" || sub === "list") { if (!s.sudo) { io.err("profiles: this command requires root, run with sudo"); return 1; } if (!M.enrolled) { io.out("There are no configuration profiles installed in the system domain"); return; } io.out("_computerlevel[1] attribute: profileIdentifier: Microsoft.Profiles.MDM"); (M.profiles || []).forEach((p, i) => io.out(`_computerlevel[${i + 2}] attribute: profileIdentifier: ${p}`)); io.out(`There are ${(M.profiles || []).length + 1} configuration profiles installed`); return; }
    if (sub === "renew" && a.includes("enrollment")) { if (!s.sudo) { io.err("profiles: this command requires root, run with sudo"); return 1; } if (!M.ade) { io.err("Error renewing DEP configuration: This device is not assigned to an MDM server in Apple Business Manager."); io.o.hint = "Automated Device Enrollment needs the serial number assigned to the Intune MDM server in Apple Business Manager, and an enrollment profile assigned in Intune."; return 1; } M.prompted = true; io.out("Device Enrollment configuration was retrieved. A notification will ask the user to enroll."); return; }
    io.out("Usage: profiles <verb> [options]  (status -type enrollment | show | renew -type enrollment)");
  });

  // ---- Ansible
  const stars = (t) => (t + " ").padEnd(Math.max(80, t.length + 4), "*");
  function readInv(s, a, io) {
    const ii = a.findIndex((x) => x === "-i" || x === "--inventory"); const path = ii >= 0 ? s.abs(a[ii + 1]) : ["inventory.ini", "inventory", "hosts", "inventory.yml"].map((f) => s.abs(f)).find((p) => s.cfg.files[p] != null) || "/etc/ansible/hosts";
    const text = s.readFile(path); if (text == null) { io.err(`[WARNING]: Unable to parse ${path} as an inventory source`); io.err("[WARNING]: No inventory was parsed, only implicit localhost is available"); return null; }
    try { return inventory(text, path); } catch (e) { io.err(`[WARNING]:  * Failed to parse ${path} with yaml plugin: ${e.message}`); return null; }
  }
  // connect over network_cli: returns {ok, sess, msg, unreachable}
  function netConnect(s, h, vars) {
    const addr = vars.ansible_host || h; const r = resolve(s, String(addr));
    if (r.ip == null) return { ok: false, unreachable: true, msg: `ssh connection failed: ssh connect failed: Could not resolve hostname ${addr}` };
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: 22 });
    if (!fl.ok) return { ok: false, unreachable: true, msg: fl.reason === "refused" ? "ssh connection failed: ssh connect failed: Connection refused" : "ssh connection failed: ssh connect failed: Timeout connecting to " + vstr(r.ip) };
    const rd = s.lab.devices[fl.at]; if (rd.engine !== "ios") return { ok: false, unreachable: true, msg: `network_cli is for network devices; ${h} is not a Cisco device` };
    if (vars.ansible_network_os && !/ios$/i.test(String(vars.ansible_network_os))) return { ok: false, msg: `unable to load cliconf for network_os ${vars.ansible_network_os}. Use cisco.ios.ios for IOS XE devices.` };
    if (vars.ansible_connection && !/network_cli$/.test(String(vars.ansible_connection))) return { ok: false, msg: `Connection type ${vars.ansible_connection} is not valid for this module. Use ansible.netcommon.network_cli.` };
    const vty = rd.cfg.lines.vty; if (vty.accessClass && !s.lab.aclCheck(rd, vty.accessClass, { src: fl.src, dst: r.ip, proto: "tcp", dport: 22 })) return { ok: false, unreachable: true, msg: "ssh connection failed: Connection reset by peer" };
    const res = CL.engines.ios.vtyLoginCheck(rd, String(vars.ansible_user || vars.ansible_ssh_user || s.user), String(vars.ansible_password ?? vars.ansible_ssh_pass ?? ""));
    if (!res.ok) return { ok: false, unreachable: true, msg: "ssh connection failed: Failed to authenticate public key: Access denied for 'publickey'. Authentication that can continue: password,keyboard-interactive" };
    const sess = CL.engines.ios.session(rd, { remote: vstr(r.ip), priv: res.priv >= 15, user: vars.ansible_user, quiet: true });
    if (!res.priv || res.priv < 15) { if (vars.ansible_become && /enable/.test(String(vars.ansible_become_method || "enable"))) { sess.exec("enable"); const rr = sess.exec(String(vars.ansible_become_password ?? vars.ansible_become_pass ?? "")); if (sess.mode !== "priv") return { ok: false, msg: "unable to elevate privilege to enable mode, at prompt [None] with error: failed to elevate privilege to enable mode still at prompt [" + rd.cfg.hostname + ">]" }; void rr; } }
    return { ok: true, sess, dev: rd };
  }
  const iosRun = (sess, cmd) => { const r = sess.exec(cmd); const txt = r.lines.map((l) => l.t); const bad = r.lines.find((l) => /^% (Invalid|Incomplete|Ambiguous|Unknown)/.test(l.t)); return { txt, bad: bad ? bad.t : null }; };
  function runModule(s, mod, args, h, vars, check) {
    const name = String(mod).replace(/^(cisco\.ios\.|ansible\.builtin\.|ansible\.netcommon\.)/, "");
    if (name === "debug") { if (args && args.msg != null) return { ok: true, show: { msg: tmpl(args.msg, vars) } }; if (args && args.var) { const v = lookupVar(vars, args.var); return { ok: true, show: { [args.var]: v === undefined ? "VARIABLE IS NOT DEFINED!" : v } }; } return { ok: true, show: { msg: "Hello world!" } }; }
    if (name === "ping" && !/network_cli/.test(String(vars.ansible_connection || ""))) { return { ok: false, unreachable: true, msg: `Failed to connect to the host via ssh: ${h} is a network device. Set ansible_connection=ansible.netcommon.network_cli and ansible_network_os=cisco.ios.ios.` }; }
    const con = netConnect(s, h, vars); if (!con.ok) return con;
    const sess = con.sess; const cfgText = () => [].concat(CL.engines.ios.runningConfig(con.dev)).join("\n").split("\n").filter((l) => !/^(! Last configuration change|! NVRAM config|Current configuration|Building configuration)/.test(l)).join("\n"); const before = cfgText();
    if (name === "ping") return { ok: true, res: { changed: false, ping: "pong" } };
    if (name === "ios_command" || name === "cli_command") {
      const cmds = [].concat(name === "cli_command" ? args.command : args.commands || []); const stdout = [];
      if (sess.mode === "user" && cmds.some((x) => /^show (run|start)/.test(x))) return { ok: false, msg: `command timeout triggered, timeout value is 30 secs. The command '${cmds[0]}' needs privileged mode: give the user privilege 15 or set ansible_become=true with ansible_become_method=enable.` };
      for (const cmd of cmds) { if (/^conf/.test(cmd)) return { ok: false, msg: "ios_command does not support running config mode commands. Please use ios_config instead" }; const r = iosRun(sess, String(cmd)); if (r.bad) return { ok: false, msg: `${r.bad.replace(/^% /, "")} in command '${cmd}'` }; stdout.push(r.txt.join("\n").replace(/\n+$/, "")); }
      return { ok: true, res: { changed: false, stdout, stdout_lines: stdout.map((x) => x.split("\n")) } };
    }
    if (name === "ios_config") {
      if (sess.mode === "user") return { ok: false, msg: "unable to enter configuration mode: the user is not in privileged mode. Use privilege 15 or become: true with become_method: enable." };
      const lines = [].concat(args.lines || args.commands || []).map(String); const parents = [].concat(args.parents || []).map(String);
      if (!lines.length && !args.src) return { ok: false, msg: "missing required arguments: lines" };
      if (check) { const cfgTxt = before; const missing = lines.filter((l) => !cfgTxt.split("\n").some((x) => x.trim() === l.trim())); return { ok: true, res: { changed: missing.length > 0, commands: parents.concat(missing) } }; }
      iosRun(sess, "configure terminal"); const sent = [];
      for (const p of parents) { const r = iosRun(sess, p); sent.push(p); if (r.bad) { iosRun(sess, "end"); return { ok: false, msg: `${r.bad.replace(/^% /, "")}\n${p}` }; } }
      for (const l of lines) { const r = iosRun(sess, l); sent.push(l); if (r.bad) { iosRun(sess, "end"); return { ok: false, msg: `${con.dev.cfg.hostname}(config)#${l}\n${r.bad}` }; } }
      iosRun(sess, "end");
      const after = cfgText(); const changed = after !== before;
      if (args.save_when === "modified" && changed || args.save_when === "always") CL.engines.ios.save(con.dev);
      s.lab.touch(); return { ok: true, res: { changed, commands: changed ? sent : [], updates: changed ? sent : [] } };
    }
    if (name === "ios_vlans") {
      const cfg = [].concat(args.config || []); const st = args.state || "merged"; const cmds = [];
      if (st === "gathered") return { ok: true, res: { changed: false, gathered: Object.entries(con.dev.cfg.vlans).map(([id, v]) => ({ vlan_id: +id, name: v.name, state: v.shut ? "suspend" : "active" })) } };
      for (const v of cfg) { if (!v.vlan_id) return { ok: false, msg: "vlan_id is required for each item in config" }; const ex = con.dev.cfg.vlans[v.vlan_id]; if (st === "deleted") { if (ex) cmds.push(`no vlan ${v.vlan_id}`); continue; } if (!ex || (v.name && ex.name !== v.name)) { cmds.push(`vlan ${v.vlan_id}`); if (v.name) cmds.push(`name ${v.name}`); } }
      if (check) return { ok: true, res: { changed: cmds.length > 0, commands: cmds } };
      if (cmds.length) { iosRun(sess, "configure terminal"); for (const c2 of cmds) { const r = iosRun(sess, c2); if (r.bad) { iosRun(sess, "end"); return { ok: false, msg: r.bad }; } } iosRun(sess, "end"); s.lab.touch(); }
      return { ok: true, res: { changed: cmds.length > 0, commands: cmds } };
    }
    if (name === "ios_facts") { const d = con.dev; const plat = CL.engines.ios.PLATFORM[d.cfg.kind] || {}; return { ok: true, res: { changed: false, ansible_facts: { ansible_net_hostname: d.cfg.hostname, ansible_net_model: plat.model || "C9200L-24P-4G", ansible_net_version: "17.12.4", ansible_net_serialnum: "FOC" + d.name.toUpperCase().replace(/\W/g, "").padEnd(8, "7"), ansible_net_system: "ios" } }, facts: true }; }
    return { ok: false, msg: `couldn't resolve module/action '${mod}'. This often indicates a misspelling, missing collection, or incorrect module path.` };
  }
  function lookupVar(vars, path) { let v = vars; for (const k of String(path).split(".")) { if (v == null) return undefined; v = /^\d+$/.test(k) && Array.isArray(v) ? v[+k] : v[k]; } return v; }
  function tmpl(text, vars) { return String(text).replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => { const v = lookupVar(vars, k); return v === undefined ? m : typeof v === "object" ? JSON.stringify(v) : String(v); }); }
  const pretty = (o) => JSON.stringify(o, null, 4);
  const MODKEYS = ["cisco.ios.ios_config", "cisco.ios.ios_command", "cisco.ios.ios_vlans", "cisco.ios.ios_facts", "ios_config", "ios_command", "ios_vlans", "ios_facts", "ansible.builtin.debug", "debug", "ansible.netcommon.cli_command", "cli_command", "ping", "ansible.builtin.ping", "ansible.netcommon.net_ping"];
  c("ansible", (s, a, io) => {
    if (a[0] === "--version") { io.out("ansible [core 2.17.6]"); io.out("  config file = None"); io.out("  python version = 3.12.3"); io.out("  installed collections: cisco.ios 9.0.3, ansible.netcommon 7.1.0"); return; }
    const pattern = a.find((x, i) => !x.startsWith("-") && !["-i", "--inventory", "-m", "-a", "-e"].includes(a[i - 1])); const inv = readInv(s, a, io); if (!inv) return 1;
    const mi = a.indexOf("-m"); const mod = mi >= 0 ? a[mi + 1] : "command"; const ai = a.indexOf("-a"); const argText = ai >= 0 ? a[ai + 1] : "";
    const hosts = inv.select(pattern); if (!hosts.length) { io.err(`[WARNING]: Could not match supplied host pattern, ignoring: ${pattern}`); io.err("[WARNING]: No hosts matched, nothing to do"); return 0; }
    const args = {}; for (const m of argText.matchAll(/(\w+)=('([^']*)'|"([^"]*)"|\[[^\]]*\]|\S+)/g)) { const v = m[3] ?? m[4] ?? m[2]; args[m[1]] = /^\[/.test(v) ? scalar(v) : v; }
    let rc = 0;
    for (const h of hosts) { const vars = inv.varsFor(h); const r = runModule(s, mod, args, h, vars, false);
      if (r.ok) io.out(`${h} | ${r.res && r.res.changed ? "CHANGED" : "SUCCESS"} => ${pretty(Object.assign({ changed: false }, r.res || r.show))}`, r.res && r.res.changed ? "warn" : "ok");
      else { rc = 4; io.out(`${h} | ${r.unreachable ? "UNREACHABLE!" : "FAILED!"} => ${pretty({ changed: false, msg: r.msg, ...(r.unreachable ? { unreachable: true } : {}) })}`, "err"); } }
    return rc;
  });
  c("ansible-inventory", (s, a, io) => {
    const inv = readInv(s, a, io); if (!inv) return 1;
    if (a.includes("--graph")) { const walk = (g, d) => { io.out(`${"  |".repeat(d)}--@${g}:`); for (const h of inv.groups[g].hosts) io.out(`${"  |".repeat(d + 1)}--${h}`); for (const c2 of inv.groups[g].children) if (c2 !== "ungrouped" || inv.groups[c2].hosts.size) walk(c2, d + 1); }; io.out("@all:"); for (const c2 of inv.groups.all.children) if (c2 !== "ungrouped" || inv.groups[c2].hosts.size) walk(c2, 1); return; }
    const out = { _meta: { hostvars: {} }, all: { children: [...inv.groups.all.children] } }; for (const [g, G] of Object.entries(inv.groups)) if (g !== "all" && (G.hosts.size || G.children.size)) out[g] = Object.assign({}, G.hosts.size ? { hosts: [...G.hosts] } : {}, G.children.size ? { children: [...G.children] } : {}); for (const h of Object.keys(inv.hosts)) out._meta.hostvars[h] = inv.varsFor(h);
    pretty(out).split("\n").forEach((l) => io.out(l));
  });
  c("ansible-playbook", (s, a, io) => {
    const file = a.find((x, i) => /\.ya?ml$/.test(x) && !["-i", "--inventory"].includes(a[i - 1])); if (!file) { io.err("usage: ansible-playbook [-i INVENTORY] [--check] playbook.yml"); return 2; }
    const text = s.readFile(s.abs(file)); if (text == null) { io.err(`ERROR! the playbook: ${file} could not be found`); return 1; }
    let doc; try { doc = yaml(text); } catch (e) { io.err(`ERROR! We were unable to read either as JSON nor YAML, these are the errors we got from each:`); io.err(`${e.message}`); io.err(""); io.err(`The error appears to be in '${s.abs(file)}': line ${e.line || 1}, column 1, but may`); io.err("be elsewhere in the file depending on the exact syntax problem."); io.o.hint = "YAML cares about indentation. Use spaces (never tabs) and line up keys that belong to the same item."; return 4; }
    if (!Array.isArray(doc)) { io.err("ERROR! A playbook must be a list of plays, got a dict instead. Start the play with a dash: - name: ..."); return 4; }
    if (a.includes("--syntax-check")) { io.out(""); io.out(`playbook: ${file}`); return 0; }
    const inv = readInv(s, a, io); if (!inv) return 1; const check = a.includes("--check") || a.includes("-C");
    const ev = {}; const ei = a.indexOf("-e"); if (ei >= 0) for (const m of String(a[ei + 1] || "").matchAll(/(\w+)=(\S+)/g)) ev[m[1]] = scalar(m[2]);
    const recap = {}; let failedAny = false; io.out("");
    for (const play of doc) {
      if (!play || !play.hosts) { io.err("ERROR! the field 'hosts' is required but was not set"); return 4; }
      const hosts = inv.select(play.hosts); io.out(stars(`PLAY [${play.name || play.hosts}]`)); io.out("");
      if (!hosts.length) { io.out("skipping: no hosts matched"); io.out(""); continue; }
      const state = {}; hosts.forEach((h) => { recap[h] = recap[h] || { ok: 0, changed: 0, unreachable: 0, failed: 0, skipped: 0 }; state[h] = Object.assign({}, inv.varsFor(h), play.vars || {}, ev); });
      const live = new Set(hosts);
      if (play.gather_facts === true || play.gather_facts === "yes") { io.out(stars("TASK [Gathering Facts]")); for (const h of live) io.out(`ok: [${h}]`, "ok"); io.out(""); }
      for (const task of [].concat(play.tasks || [])) {
        if (!task || typeof task !== "object") continue;
        const modKey = Object.keys(task).find((k) => MODKEYS.includes(k) || /^(cisco\.ios\.|ansible\.)/.test(k)) || Object.keys(task).find((k) => !["name", "register", "when", "ignore_errors", "tags", "vars", "become", "notify", "changed_when", "loop"].includes(k));
        io.out(stars(`TASK [${task.name || modKey}]`));
        if (!modKey) { io.err("ERROR! no module/action detected in task."); return 4; }
        for (const h of [...live]) {
          const vars = state[h];
          if (task.when != null) { const w = String(task.when); const mm = /^([\w.]+)\s*(==|!=)\s*['"]?([^'"]*)['"]?$/.exec(w); const pass = mm ? (String(lookupVar(vars, mm[1])) === mm[3]) === (mm[2] === "==") : !!lookupVar(vars, w); if (!pass) { io.out(`skipping: [${h}]`, "dim"); recap[h].skipped++; continue; } }
          const rawArgs = task[modKey]; const args = rawArgs && typeof rawArgs === "object" ? JSON.parse(tmpl(JSON.stringify(rawArgs), vars)) : rawArgs;
          const r = runModule(s, modKey, args || {}, h, vars, check);
          if (!r.ok) { const unreach = !!r.unreachable; io.out(`fatal: [${h}]: ${unreach ? "UNREACHABLE" : "FAILED"}! => ${JSON.stringify({ changed: false, msg: r.msg, ...(unreach ? { unreachable: true } : {}) })}`, "err"); if (task.ignore_errors) { io.out("...ignoring", "dim"); recap[h].ok++; continue; } recap[h][unreach ? "unreachable" : "failed"]++; live.delete(h); failedAny = true; continue; }
          if (task.register) vars[task.register] = Object.assign({ changed: false, failed: false }, r.res || {});
          if (r.facts && r.res) Object.assign(vars, r.res.ansible_facts);
          if (r.show) { io.out(`ok: [${h}] => ${pretty(r.show)}`, "ok"); recap[h].ok++; continue; }
          const changed = r.res && r.res.changed; io.out(`${changed ? "changed" : "ok"}: [${h}]`, changed ? "warn" : "ok"); recap[h].ok++; if (changed) recap[h].changed++;
        }
        io.out("");
        if (!live.size) { io.out("NO MORE HOSTS LEFT " + "*".repeat(61), "err"); io.out(""); break; }
      }
    }
    io.out(stars("PLAY RECAP"));
    for (const [h, r] of Object.entries(recap)) io.out(`${h.padEnd(27)}: ok=${String(r.ok).padEnd(4)} changed=${String(r.changed).padEnd(4)} unreachable=${String(r.unreachable).padEnd(4)} failed=${String(r.failed).padEnd(4)} skipped=${String(r.skipped).padEnd(4)} rescued=0    ignored=0`, r.failed || r.unreachable ? "err" : r.changed ? "warn" : "ok");
    io.out(""); s.lastPlay = recap; return failedAny ? 2 : 0;
  });

  CL.engines.linux = { create, Session, session: (dev, o) => new Session(dev, o), yaml, inventory, controller, netplanText };
})();
