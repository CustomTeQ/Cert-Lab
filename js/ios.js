/* CustomTeQ Cert Lab: a Cisco IOS XE command line simulator.
   IOS-style parsing (unique prefixes, "?" help, Tab completion, "no" forms, "do", submodes that fall back to global config),
   a running and startup configuration, and console messages when links and neighbors change.
   Show commands live in ios-show.js. */
(function () {
  "use strict";
  const CL = window.CL; const { v4, v6, macFor } = CL.net;

  // ------------------------------------------------------------------ interface names
  const TYPES = [
    ["GigabitEthernet", "Gi"], ["TenGigabitEthernet", "Te"], ["FastEthernet", "Fa"], ["Ethernet", "Et"],
    ["Vlan", "Vl"], ["Loopback", "Lo"], ["Port-channel", "Po"], ["Serial", "Se"]
  ];
  function splitIf(text) {
    const m = /^([a-z-]+?)\s*(\d[\d/.:]*)$/i.exec(String(text || "").trim()); if (!m) return null;
    const pre = m[1].toLowerCase(); const hits = TYPES.filter(([f]) => f.toLowerCase().startsWith(pre));
    let t = hits.length === 1 ? hits[0] : hits.find(([f]) => f.toLowerCase() === pre) || null;
    if (!t && pre === "g") t = TYPES[0];
    if (!t && (pre === "t" || pre === "te")) t = TYPES[1];
    if (!t) return null; return { full: t[0], short: t[1], num: m[2] };
  }
  const shortIf = (name) => { for (const [f, s] of TYPES) if (name.startsWith(f)) return s + name.slice(f.length); return name; };
  const cdpIf = (name) => { const m = /^([A-Za-z-]+)(.*)$/.exec(name); const sh = { GigabitEthernet: "Gig", TenGigabitEthernet: "Ten", FastEthernet: "Fas", Vlan: "Vla", Loopback: "Loo", "Port-channel": "Po" }[m[1]] || m[1]; return sh + " " + m[2]; };

  // ------------------------------------------------------------------ device and configuration
  const PLATFORM = {
    router: { model: "ISR4331/K9", hw: "ISR4331-3x1GE", ports: ["GigabitEthernet0/0/0", "GigabitEthernet0/0/1", "GigabitEthernet0/0/2"], host: "Router" },
    switch: { model: "C9200L-24P-4G", hw: "Gigabit Ethernet", ports: [...Array(24)].map((_, i) => `GigabitEthernet1/0/${i + 1}`).concat([1, 2, 3, 4].map((i) => `GigabitEthernet1/1/${i}`)), host: "Switch" },
    l3switch: { model: "C9300-24P", hw: "Gigabit Ethernet", ports: [...Array(24)].map((_, i) => `GigabitEthernet1/0/${i + 1}`).concat([1, 2, 3, 4].map((i) => `TenGigabitEthernet1/1/${i}`)), host: "Switch" }
  };
  function newIf(dev, name, phys) {
    const kind = dev.cfg.kind; const sw = phys && kind !== "router";
    const i = {
      name, desc: "", shut: phys ? kind === "router" : name === "Vlan1", err: null, ip: null, mask: null, ipDhcp: false, secondary: [],
      ip6: [], ip6ll: null, ip6enable: false, ip6auto: false,
      sw, mode: "dynamic auto", nonego: false, accessVlan: 1, voiceVlan: null, native: 1, allowed: null,
      pf: false, pfTrunk: false, bpduguard: null, guard: null, stpCost: null, stpPrio: 128,
      psec: { on: false, max: 1, violation: "shutdown", sticky: false, macs: [], count: 0, lastSrc: null },
      chan: null, speed: "auto", duplex: "auto", storm: null, snoopTrust: false, snoopRate: null, daiTrust: false, raguard: false, poe: "auto",
      helper: [], natRole: null, aclIn: null, aclOut: null,
      ospf: { pid: null, area: null, cost: null, prio: 1, net: null, hello: 10, dead: 40 }, ospf6: null,
      hsrp: {}, vrrp: {}, hsrpVer: 1, encap: null, cdp: true, lldpTx: true, lldpRx: true, bw: null, mtu: 1500,
      counters: null, mac: null
    };
    i.mac = dev.macOf(name);
    return i;
  }
  function newCfg(kind) {
    return {
      kind, hostname: PLATFORM[kind].host, model: PLATFORM[kind].model,
      enable: { secret: null, password: null }, spe: false, banner: null, domain: null, nameServers: [], domainLookup: true, rsa: 0, sshVer: null,
      users: {}, lines: { con: { password: null, login: false, loginLocal: false, execTimeout: null, logSync: false }, vty: { password: null, login: false, loginLocal: false, transport: "ssh", accessClass: null, first: 0, last: 4 } },
      ifs: {}, vlans: {}, ipRouting: kind === "router", ipv6Routing: false, defaultGateway: null,
      routes: [], routes6: [], ospf: {}, ospf6: {},
      dhcp: { excluded: [], pools: {}, bindings: [], service: true },
      nat: { rules: [], pools: {}, translations: [] }, acls: {},
      stp: { mode: "rapid-pvst", prio: {}, pfDefault: false, bpduguardDefault: false },
      cdp: true, lldp: false, ntp: { servers: [], master: null }, logging: { hosts: [], trap: "informational", buffered: true, buffer: [] },
      snmp: { communities: {}, location: null, contact: null, hosts: [], lines: [] },
      aaa: { newModel: false, login: {}, radius: {}, tacacs: {}, lines: [] },
      snoop: { enabled: false, vlans: new Set(), bindings: [] }, dai: { vlans: new Set() },
      scpServer: false, httpServer: false, httpsServer: kind === "router", ipDnsServer: false, hosts: {},
      vtp: "transparent", errRecovery: { causes: [], interval: 300 }, extra: [], saved: null
    };
  }
  function create(o) {
    const kind = o.kind || "router"; const P = PLATFORM[kind];
    const base = o.mac || macFor(o.name + kind);
    const dev = { name: o.name, type: kind, engine: "ios", console: [], x: o.x, y: o.y, label: o.label, cfg: newCfg(kind), baseMac: base };
    let n = 0; const baseNum = parseInt(base.replace(/\./g, ""), 16);
    dev.macOf = (name) => { const k = (dev._macIdx = dev._macIdx || {}); if (k[name] == null) k[name] = ++n; const x = (baseNum + k[name]).toString(16).padStart(12, "0"); return `${x.slice(0, 4)}.${x.slice(4, 8)}.${x.slice(8, 12)}`; };
    for (const p of o.ports || P.ports) dev.cfg.ifs[p] = newIf(dev, p, true);
    if (kind !== "router") {
      dev.cfg.ifs.Vlan1 = newIf(dev, "Vlan1", false);
      dev.cfg.vlans = { 1: { name: "default" }, 1002: { name: "fddi-default", unsup: true }, 1003: { name: "token-ring-default", unsup: true }, 1004: { name: "fddinet-default", unsup: true }, 1005: { name: "trnet-default", unsup: true } };
    }
    return dev;
  }

  // Startup configuration snapshots (Sets and BigInts survive the round trip)
  const snap = (cfg) => JSON.stringify(cfg, (k, v) => k === "saved" ? undefined : v instanceof Set ? { __set: [...v] } : typeof v === "bigint" ? { __big: v.toString() } : v);
  const unsnap = (s) => JSON.parse(s, (k, v) => v && v.__set ? new Set(v.__set) : v && v.__big != null ? BigInt(v.__big) : v);

  // ------------------------------------------------------------------ the command grammar
  const SPECS = [];
  const HELP = {};
  // def(modes, "ip route <net:ip> <mask:mask> <nh:ip> <ad:num:1-255>?", fn, { no: true })
  function def(modes, pattern, fn, opts) {
    let alt = 0;
    const toks = pattern.trim().split(/\s+/).map((t) => {
      let opt = false; if (t.endsWith("?")) { opt = true; t = t.slice(0, -1); }
      if (t.startsWith("[") && t.endsWith("]")) { opt = true; t = t.slice(1, -1); }
      if (t.startsWith("{")) return { kw: t.slice(1, -1).split("|"), name: "$" + alt++, opt };
      const m = /^<(\w+):([\w+]+)(?::(\d+)-(\d+))?>$/.exec(t);
      if (m) return { name: m[1], type: m[2], min: m[3] != null ? +m[3] : null, max: m[4] != null ? +m[4] : null, opt };
      return { kw: [t.toLowerCase()], opt };
    });
    SPECS.push(Object.assign({ modes: new Set(modes.split(" ")), toks, fn, pattern }, opts || {}));
  }
  const EXEC = "user priv", PRIV = "priv", CONF = "config", IF = "if range subif";
  const SUBMODES = new Set(["if", "range", "subif", "line", "vlan", "router", "router6", "dhcp", "nstd", "next", "radius", "tacacs"]);

  function parseParam(p, toks, k, s) {
    const t = toks[k]; if (t == null) return null;
    switch (p.type) {
      case "num": { if (!/^\d+$/.test(t)) return null; const n = +t; if ((p.min != null && n < p.min) || (p.max != null && n > p.max)) return null; return { v: n, n: 1 }; }
      case "word": return { v: t, n: 1 };
      case "ip": { const v = v4.parse(t); return v == null ? null : { v, n: 1 }; }
      case "mask": { const v = v4.parse(t); return v == null || v4.len(v) == null ? null : { v, n: 1 }; }
      case "wild": { const v = v4.parse(t); return v == null ? null : { v, n: 1 }; }
      case "ip6pfx": { const v = v6.prefix(t); return v ? { v, n: 1 } : null; }
      case "ip6": { const v = v6.parse(t); return v == null ? null : { v, n: 1 }; }
      case "mac": return /^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(t) ? { v: t.toLowerCase(), n: 1 } : null;
      case "vlist": { const v = parseVlist(t); return v ? { v, n: 1 } : null; }
      case "iface": case "iface+": {
        const tryName = (txt) => resolveIf(s.dev, txt, p.type === "iface+");
        let v = tryName(t); if (v) return { v, n: 1 };
        if (toks[k + 1] && /^\d/.test(toks[k + 1])) { v = tryName(t + toks[k + 1]); if (v) return { v, n: 2 }; }
        return null;
      }
      case "ifrange": { const v = parseRange(s.dev, toks.slice(k).join(" ")); return v ? { v, n: toks.length - k } : null; }
      default: return null;
    }
  }
  function parseVlist(t) {
    const out = new Set();
    for (const part of String(t).split(",")) {
      const m = /^(\d+)(?:-(\d+))?$/.exec(part.trim()); if (!m) return null;
      const a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b > 4094 || b < a) return null;
      for (let v = a; v <= b; v++) out.add(v);
    }
    return [...out].sort((x, y) => x - y);
  }
  const fmtVlist = (arr) => { const a = [...arr].sort((x, y) => x - y); const out = []; for (let i = 0; i < a.length;) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; out.push(j > i + 1 ? `${a[i]}-${a[j]}` : j === i + 1 ? `${a[i]},${a[j]}` : `${a[i]}`); i = j + 1; } return out.join(","); };
  function resolveIf(dev, text, create) {
    const t = splitIf(text); if (!t) return null; const name = t.full + t.num;
    if (dev.cfg.ifs[name]) return name;
    if (!create) return null;
    if (t.full === "Vlan" && /^\d+$/.test(t.num) && +t.num >= 1 && +t.num <= 4094 && dev.cfg.kind !== "router") return name;
    if (t.full === "Loopback" && /^\d+$/.test(t.num)) return name;
    if (t.full === "Port-channel" && /^\d+$/.test(t.num) && dev.cfg.kind !== "router") return name;
    if (t.num.includes(".")) { const parent = t.full + t.num.split(".")[0]; const pi = dev.cfg.ifs[parent]; if (pi && !pi.sw && /^\d+$/.test(t.num.split(".")[1])) return name; }
    return null;
  }
  function parseRange(dev, text) {
    const out = [];
    for (const part of text.split(",")) {
      const m = /^\s*([a-z-]+)\s*([\d/]*?)(\d+)\s*(?:-\s*(\d+))?\s*$/i.exec(part); if (!m) return null;
      const t = splitIf(m[1] + "1"); if (!t) return null;
      const a = +m[3], b = m[4] ? +m[4] : a; if (b < a) return null;
      for (let n = a; n <= b; n++) { const name = t.full + m[2] + n; if (!dev.cfg.ifs[name]) return null; out.push(name); }
    }
    return out.length ? out : null;
  }

  // Lockstep matcher: every candidate advances through the tokens together so that keyword prefixes are judged
  // against all keywords valid at that position, the way IOS reports "% Ambiguous command".
  function match(toks, specs, s) {
    let alive = specs.map((c) => ({ c, ti: 0, k: 0, params: {} }));
    const finished = []; let errPos = 0, ambiguous = false;
    while (alive.length) {
      const k = Math.min(...alive.map((a) => a.k));
      const group = alive.filter((a) => a.k === k); const others = alive.filter((a) => a.k !== k);
      if (k >= toks.length) { finished.push(...group); alive = others; continue; }
      const lc = toks[k].toLowerCase();
      const kws = new Set(); group.forEach((a) => { const p = a.c.toks[a.ti]; if (p && p.kw) p.kw.forEach((w) => kws.add(w)); });
      const exact = [...kws].filter((w) => w === lc); const pre = exact.length ? exact : [...kws].filter((w) => w.startsWith(lc));
      const chosen = pre.length === 1 ? pre[0] : null;
      const next = [];
      for (const a of group) {
        const p = a.c.toks[a.ti]; if (!p) continue;
        if (p.kw) { if (chosen && p.kw.includes(chosen)) next.push({ c: a.c, ti: a.ti + 1, k: k + 1, params: Object.assign({}, a.params, { [p.name || "_" + a.ti]: chosen }) }); continue; }
        if (p.type === "rest") { next.push({ c: a.c, ti: a.ti + 1, k: toks.length, params: Object.assign({}, a.params, { [p.name]: toks.slice(k).join(" ") }) }); continue; }
        const r = parseParam(p, toks, k, s);
        if (r) next.push({ c: a.c, ti: a.ti + 1, k: k + r.n, params: Object.assign({}, a.params, { [p.name]: r.v }) });
      }
      if (!next.length) { if (pre.length > 1) ambiguous = true; errPos = Math.max(errPos, k); }
      alive = others.concat(next);
    }
    const done = finished.filter((a) => a.c.toks.slice(a.ti).every((t) => t.opt));
    if (done.length) return { spec: done[0].c, params: done[0].params };
    if (finished.length) return { err: "incomplete" };
    return { err: ambiguous ? "ambiguous" : "invalid", pos: errPos };
  }
  // What can come next after these tokens (for "?" and Tab)
  function nextOptions(toks, specs, s) {
    let alive = specs.map((c) => ({ c, ti: 0, k: 0 })); const opts = new Map(); let cr = false;
    while (alive.length) {
      const k = Math.min(...alive.map((a) => a.k)); const group = alive.filter((a) => a.k === k); const others = alive.filter((a) => a.k !== k);
      if (k >= toks.length) {
        for (const a of group) { const p = a.c.toks[a.ti]; if (!p || a.c.toks.slice(a.ti).every((t) => t.opt)) cr = true; if (p) { if (p.kw) p.kw.forEach((w) => opts.set(w, HELP[w] || "")); else opts.set(paramLabel(p), paramHelp(p)); } }
        alive = others; continue;
      }
      const lc = toks[k].toLowerCase(); const kws = new Set(); group.forEach((a) => { const p = a.c.toks[a.ti]; if (p && p.kw) p.kw.forEach((w) => kws.add(w)); });
      const exact = [...kws].filter((w) => w === lc); const pre = exact.length ? exact : [...kws].filter((w) => w.startsWith(lc)); const chosen = pre.length === 1 ? pre[0] : null;
      const next = [];
      for (const a of group) { const p = a.c.toks[a.ti]; if (!p) continue; if (p.kw) { if (chosen && p.kw.includes(chosen)) next.push({ c: a.c, ti: a.ti + 1, k: k + 1 }); } else if (p.type === "rest") { cr = true; } else { const r = parseParam(p, toks, k, s); if (r) next.push({ c: a.c, ti: a.ti + 1, k: k + r.n }); } }
      alive = others.concat(next);
    }
    return { opts, cr };
  }
  const paramLabel = (p) => ({ num: p.min != null ? `<${p.min}-${p.max}>` : "<0-4294967295>", ip: "A.B.C.D", mask: "A.B.C.D", wild: "A.B.C.D", word: "WORD", rest: "LINE", ip6pfx: "X:X:X:X::X/<0-128>", ip6: "X:X:X:X::X", mac: "H.H.H", vlist: "WORD", iface: "IFACE", "iface+": "IFACE", ifrange: "IFACE" }[p.type] || "WORD");
  const paramHelp = (p) => ({ ip: "IP address", mask: "Network mask", wild: "Wildcard bits", vlist: "VLAN IDs, for example 10,20,30-35", iface: "Interface name, for example g1/0/1", "iface+": "Interface name, for example g0/0/0 or vlan 10", ifrange: "Interface range, for example g1/0/1 - 12", rest: "Text", ip6pfx: "IPv6 prefix" }[p.type] || "");
  Object.assign(HELP, {
    show: "Show running system information", configure: "Enter configuration mode", enable: "Turn on privileged commands", disable: "Turn off privileged commands", exit: "Exit from the EXEC", end: "Exit to privileged EXEC mode",
    ping: "Send echo messages", traceroute: "Trace route to destination", ssh: "Open a secure shell client connection", telnet: "Open a telnet connection", copy: "Copy from one file to another", write: "Write running configuration to memory", reload: "Halt and perform a cold restart",
    interface: "Select an interface to configure", hostname: "Set system's network name", ip: "Global IP configuration subcommands", ipv6: "Global IPv6 configuration commands", no: "Negate a command or set its defaults", vlan: "VLAN commands", router: "Enable a routing process",
    "running-config": "Current operating configuration", "startup-config": "Contents of startup configuration", "access-list": "Add an access list entry", line: "Configure a terminal line", username: "Establish User Name Authentication", banner: "Define a login banner", service: "Modify use of network based services",
    spanning: "Spanning Tree Subsystem", "spanning-tree": "Spanning Tree Subsystem", switchport: "Set switching mode characteristics", description: "Interface specific description", shutdown: "Shutdown the selected interface", address: "Set the IP address of an interface", route: "Establish static routes", routing: "Enable IP routing",
    brief: "Brief summary", connected: "Connected networks", ospf: "Open Shortest Path First (OSPF)", static: "Static routes", vlan: "VLAN commands", trunk: "Set trunking characteristics of the interface", access: "Set access mode characteristics of the interface", mode: "Set trunking mode of the interface", allowed: "Set allowed VLAN characteristics when interface is in trunking mode", native: "Set trunking native characteristics when interface is in trunking mode", "port-security": "Security related command", neighbors: "Neighbor list", neighbor: "Neighbor list", detail: "Show detailed information", summary: "Summary of active interfaces", status: "Show interface line status", nat: "NAT configuration commands", dhcp: "Configure DHCP server and relay parameters", pool: "Configure DHCP address pools", "helper-address": "Specify a destination address for UDP broadcasts", "access-group": "Specify access control for packets", "access-lists": "List access lists", standard: "Standard Access List", extended: "Extended Access List", permit: "Specify packets to forward", deny: "Specify packets to reject", any: "Any source host", host: "A single host address", eq: "Match only packets on a given port number", "router-id": "router-id for this OSPF process", network: "Enable routing on an IP network", area: "Set the OSPF area ID", "passive-interface": "Suppress routing updates on an interface", "default-information": "Control distribution of default information", interfaces: "Interface status and configuration", vlan_: "", terminal: "Configure terminal settings", do: "To run exec commands in config mode", clear: "Reset functions", crypto: "Encryption module", aaa: "Authentication, Authorization and Accounting", ntp: "Configure NTP", logging: "Modify message logging facilities", "snmp-server": "Modify SNMP engine parameters", cdp: "Global CDP configuration subcommands", lldp: "Global LLDP configuration subcommands", standby: "HSRP interface configuration commands", "channel-group": "Etherchannel/port bundling configuration", encapsulation: "Set encapsulation type for an interface"
  });

  // ------------------------------------------------------------------ session
  const PROMPT = { user: ">", priv: "#", config: "(config)#", if: "(config-if)#", range: "(config-if-range)#", subif: "(config-subif)#", line: "(config-line)#", vlan: "(config-vlan)#", router: "(config-router)#", router6: "(config-rtr)#", dhcp: "(dhcp-config)#", nstd: "(config-std-nacl)#", next: "(config-ext-nacl)#", radius: "(config-radius-server)#", tacacs: "(config-server-tacacs)#" };
  const stamp = () => { const d = new Date(); const mon = d.toLocaleString("en-US", { month: "short" }); const p = (n, w) => String(n).padStart(w || 2, "0"); return `*${mon} ${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`; };

  class Session {
    constructor(dev, o) { o = o || {}; this.dev = dev; this.mode = o.priv ? "priv" : "user"; this.ctx = {}; this.pending = null; this.hist = []; this.remote = o.remote || null; this.via = o.via || null; this.user = o.user || null; this.engine = "ios"; this.quiet = !!o.quiet; this.closed = false; }
    get cfg() { return this.dev.cfg; }
    get lab() { return this.dev.lab; }
    prompt() { if (this.pending) return this.pending.prompt; return this.cfg.hostname + PROMPT[this.mode]; }
    masked() { return !!(this.pending && this.pending.mask); }
    title() { return this.dev.name; }
    exec(line) {
      const out = new Out(); this.out = out; this.lastCanon = null;
      if (this.pending) { const p = this.pending; this.pending = null; p.fn(line, out); return out.result(this); }
      line = String(line);
      if (/\?\s*$/.test(line)) { this.help(line.replace(/\?\s*$/, ""), out); return out.result(this, { keepInput: line.replace(/\?\s*$/, "") }); }
      const text = line.replace(/\s+$/, ""); if (!text.trim()) return out.result(this);
      if (text.trim().startsWith("!")) return out.result(this);
      this.hist.push(text.trim()); if (this.hist.length > 20) this.hist.shift();
      const [cmd, ...filters] = text.split(/\s\|\s/);
      this.filters = filters.map((f) => f.trim()).filter(Boolean);
      this.run(cmd.trim(), out, true);
      return out.result(this);
    }
    run(cmd, out, top) {
      let toks = cmd.split(/\s+/).filter(Boolean); if (!toks.length) return;
      let no = false;
      if (toks[0].toLowerCase() === "do" && this.mode !== "user" && this.mode !== "priv") { const save = this.mode; this.mode = "priv"; this.run(toks.slice(1).join(" "), out); if (this.mode === "priv") this.mode = save; return; }
      if (/^no?$/i.test(toks[0]) && toks[0].toLowerCase() === "no" && toks.length > 1 && this.mode !== "user" && this.mode !== "priv") { no = true; toks = toks.slice(1); }
      const tryMode = (mode) => SPECS.filter((sp) => sp.modes.has(mode) && (!no || sp.no) && (no || sp.no !== "only") && (!sp.kinds || sp.kinds.includes(this.cfg.kind)));
      let m = match(toks, tryMode(this.mode), this);
      if (m.err && SUBMODES.has(this.mode)) { const g = match(toks, tryMode("config"), this); if (!g.err) { this.leaveSub(); this.mode = "config"; m = g; } }
      if (m.err) {
        if (m.err === "invalid" && (this.mode === "user" || this.mode === "priv") && toks.length === 1 && !no && this.cfg.domainLookup && !/[.:]/.test(toks[0]) && !/^\d/.test(toks[0])) {
          out.line(`Translating "${toks[0]}"...domain server (255.255.255.255)`, "dim");
          out.line("% Unknown command or computer name, or unable to find computer address", "err"); return;
        }
        if (m.err === "ambiguous") { out.line(`% Ambiguous command:  "${cmd}"`, "err"); return; }
        if (m.err === "incomplete") { out.line("% Incomplete command.", "err"); out.line(""); return; }
        const offset = this.prompt().length + (no ? 3 : 0) + tokenOffset(no ? cmd.replace(/^\s*no\s+/i, "") : cmd, m.pos);
        out.line(" ".repeat(Math.max(0, offset)) + "^", "err"); out.line("% Invalid input detected at '^' marker.", "err"); out.line("");
        if (this.mode === "user" && match(toks, tryMode("priv"), this).spec) out.hint = "That command needs privileged mode. Type enable first.";
        else if ((this.mode === "user" || this.mode === "priv") && match(toks, tryMode("config"), this).spec) out.hint = "That is a configuration command. Type configure terminal first.";
        return;
      }
      this.no = no;
      const before = top && !SHOWLIKE.test(m.spec.pattern) ? this.lab && this.stateSnap() : null;
      this.lastCanon = (no ? "no " : "") + canonOf(m.spec, m.params);
      try { m.spec.fn(this, m.params, out); }
      catch (e) { console.error(e); out.line("% Internal simulator error: " + e.message, "err"); }
      this.no = false;
      if (before) { this.lab.touch(); this.diffLogs(before, out); }
    }
    help(text, out) {
      const toks = text.split(/\s+/).filter(Boolean); const trailingSpace = /\s$/.test(text) || !text;
      const modeSpecs = SPECS.filter((sp) => sp.modes.has(this.mode) && sp.no !== "only" && (!sp.kinds || sp.kinds.includes(this.cfg.kind)));
      if (!trailingSpace) {
        const last = toks.pop().toLowerCase(); const { opts } = nextOptions(toks, modeSpecs, this);
        const words = [...opts.keys()].filter((w) => w.startsWith(last) && !/^[<A-Z]/.test(w)).sort();
        out.line(words.length ? words.join("  ") : "% Unrecognized command", words.length ? "" : "err"); out.line(""); return;
      }
      const { opts, cr } = nextOptions(toks, modeSpecs, this);
      if (!opts.size && !cr) { out.line("% Unrecognized command", "err"); return; }
      const w = Math.max(10, ...[...opts.keys()].map((k) => k.length)) + 2;
      for (const [k, d] of [...opts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) out.line("  " + k.padEnd(w) + d);
      if (cr) out.line("  <cr>");
      out.line("");
    }
    complete(text) {
      const toks = text.split(/\s+/); if (/\s$/.test(text)) return null;
      const last = toks.pop(); const modeSpecs = SPECS.filter((sp) => sp.modes.has(this.mode) && sp.no !== "only" && (!sp.kinds || sp.kinds.includes(this.cfg.kind)));
      let base = toks.filter(Boolean); let lead = "";
      if (base[0] && base[0].toLowerCase() === "no") { lead = "no "; base = base.slice(1); }
      if (base[0] && base[0].toLowerCase() === "do") { lead = "do "; base = base.slice(1); }
      const specs = lead === "do " ? SPECS.filter((sp) => sp.modes.has("priv")) : lead ? SPECS.filter((sp) => sp.modes.has(this.mode) && sp.no) : modeSpecs;
      const { opts } = nextOptions(base, specs, this);
      const words = [...opts.keys()].filter((w) => w.startsWith(last.toLowerCase()) && !/^[<A-Z]/.test(w));
      if (words.length !== 1) return null;
      return lead + base.concat([words[0]]).join(" ") + " ";
    }
    leaveSub() { this.ctx = {}; }
    enterConfigLog() { }
    // ---- console messages when interfaces, OSPF neighbors or HSRP change state ----
    stateSnap() {
      const L = this.lab; const N = L.net; const st = { ifs: {}, nbr: {}, hsrp: {} };
      for (const d of Object.values(L.devices)) if (d.engine === "ios") {
        for (const i of Object.values(d.cfg.ifs)) st.ifs[d.name + "|" + i.name] = ifState(d, i.name).join("/");
        const nb = (N.ospf.nbrs[d.name] || []).map((x) => `${v4.str(x.rid)}|${x.ifc}|${x.state}`); st.nbr[d.name] = new Set(nb);
      }
      return st;
    }
    diffLogs(before, out) {
      const L = this.lab; const after = this.stateSnap();
      for (const [k, v] of Object.entries(after.ifs)) {
        const was = before.ifs[k]; if (was === v || was == null) continue;
        const [dn, ifn] = k.split("|"); const [ls, lp] = v.split("/"); const [ws, wp] = was.split("/");
        const msgs = [];
        if (ls !== ws) msgs.push(ls === "administratively down" ? `%LINK-5-CHANGED: Interface ${ifn}, changed state to administratively down` : `%LINK-3-UPDOWN: Interface ${ifn}, changed state to ${ls === "up" ? "up" : "down"}`);
        if (lp !== wp && !(ls === "administratively down" && wp === "down")) msgs.push(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${ifn}, changed state to ${lp}`);
        for (const m of msgs) this.emit(dn, m, out);
      }
      for (const [dn, set] of Object.entries(after.nbr)) {
        const old = before.nbr[dn] || new Set();
        for (const x of set) if (!old.has(x) && x.endsWith("FULL")) { const [rid, ifc] = x.split("|"); this.emit(dn, `%OSPF-5-ADJCHG: Process ${Object.keys(L.devices[dn].cfg.ospf)[0] || 1}, Nbr ${rid} on ${ifc} from LOADING to FULL, Loading Done`, out); }
        for (const x of old) if (!set.has(x) && x.endsWith("FULL")) { const [rid, ifc] = x.split("|"); this.emit(dn, `%OSPF-5-ADJCHG: Process ${Object.keys(L.devices[dn].cfg.ospf)[0] || 1}, Nbr ${rid} on ${ifc} from FULL to DOWN, Neighbor Down: Interface down or detached`, out); }
      }
      // BPDU guard and root guard react when a switch appears on a protected port
      for (const d of Object.values(L.devices)) if (d.engine === "ios" && d.cfg.kind !== "router") for (const i of Object.values(d.cfg.ifs)) {
        if (!i.sw || i.shut || i.err) continue;
        const guard = i.bpduguard === true || (i.bpduguard == null && i.pf && d.cfg.stp.bpduguardDefault);
        if (!guard) continue;
        const peer = L.peer(d.name, i.name); const pd = peer && L.devices[peer.dev];
        const sendsBpdu = pd && ((pd.engine === "ios" && pd.cfg.kind !== "router" && pd.cfg.ifs[peer.port] && pd.cfg.ifs[peer.port].sw) || (pd.cfg && pd.cfg.sendsBpdu));
        if (sendsBpdu && L.linkUp({ a: { dev: d.name, port: i.name }, b: peer })) {
          i.err = "bpduguard"; L.touch();
          this.emit(d.name, `%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ${i.name} with BPDU Guard enabled. Disabling port.`, out);
          this.emit(d.name, `%PM-4-ERR_DISABLE: bpduguard error detected on ${shortIf(i.name)}, putting ${shortIf(i.name)} in err-disable state`, out);
        }
      }
    }
    emit(devName, msg, out) {
      const line = `${stamp()}: ${msg}`;
      if (devName === this.dev.name && !this.quiet) out.line(line, "warn");
      else this.lab.log(devName, line);
      const d = this.lab.devices[devName]; if (d && d.cfg.logging) { d.cfg.logging.buffer.push(line); if (d.cfg.logging.buffer.length > 60) d.cfg.logging.buffer.shift(); }
    }
  }
  const SHOWLIKE = /^(show|ping|traceroute|ssh|telnet|terminal|enable|disable|exit|end|logout|quit|copy|write|clear ip nat|configure)/;
  function tokenOffset(cmd, pos) { let off = 0; const re = /\S+/g; let m, k = 0; while ((m = re.exec(cmd))) { if (k === pos) return m.index; k++; off = m.index + m[0].length + 1; } return Math.max(0, cmd.length); }
  function canonOf(spec, params) {
    return spec.toks.map((t) => { if (t.kw) { const key = t.name || null; const v = key && params[key]; return v || (t.opt ? null : t.kw[0]); } const v = params[t.name]; if (v == null) return null; if (t.type === "ip" || t.type === "mask" || t.type === "wild") return v4.str(v); if (t.type === "ip6pfx") return v6.str(v.addr) + "/" + v.len; if (t.type === "ip6") return v6.str(v); if (Array.isArray(v)) return t.type === "vlist" ? fmtVlist(v) : v.join(","); return String(v); }).filter((x) => x != null).join(" ");
  }
  class Out {
    constructor() { this.lines = []; this.hint = null; this.push = null; this.pop = false; }
    line(t, c) { this.lines.push({ t: String(t), c: c || "" }); }
    text(block, c) { String(block).split("\n").forEach((l) => this.line(l, c)); }
    result(s, extra) {
      let lines = this.lines;
      if (s && s.filters && s.filters.length) { for (const f of s.filters) lines = applyFilter(lines, f); s.filters = []; }
      return Object.assign({ lines, hint: this.hint, push: this.push, pop: this.pop, canon: s ? s.lastCanon : null, mode: s ? s.mode : null }, extra || {});
    }
  }
  function applyFilter(lines, f) {
    const m = /^(i|in|inc|incl|include|e|ex|exc|exclude|b|be|begin|s|se|sec|section)\s+(.+)$/i.exec(f); if (!m) return lines;
    const kind = m[1][0].toLowerCase(); let re; try { re = new RegExp(m[2], "i"); } catch { re = new RegExp(m[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); }
    if (kind === "i") return lines.filter((l) => re.test(l.t));
    if (kind === "e") return lines.filter((l) => !re.test(l.t));
    if (kind === "b") { const i = lines.findIndex((l) => re.test(l.t)); return i < 0 ? [] : lines.slice(i); }
    const out = []; let inSec = false; for (const l of lines) { if (/^\S/.test(l.t)) inSec = re.test(l.t); if (inSec) out.push(l); } return out;
  }

  // ------------------------------------------------------------------ interface status (shared with show commands)
  function ifState(d, name) {
    const L = d.lab; const i = d.cfg.ifs[name]; if (!i) return ["down", "down"];
    if (i.shut) return ["administratively down", "down"];
    if (i.err) return ["down", "down"];
    if (/^Loopback/.test(name)) return ["up", "up"];
    if (/^Vlan/.test(name)) { const ep = L && L.net.endpoints.find((e) => e.dev === d.name && e.ifc === name); return ["up", ep && ep.up ? "up" : "down"]; }
    if (/^Port-channel/.test(name)) { const g = +name.slice(12); const any = Object.values(d.cfg.ifs).some((m) => m.chan && m.chan.group === g && L.bundleState(d, m.name).state === "bundled"); return any ? ["up", "up"] : ["down", "down"]; }
    if (name.includes(".")) { const [ps, pp] = ifState(d, name.split(".")[0]); return ps === "administratively down" ? ["down", "down"] : [ps, pp]; }
    if (!L) return ["down", "down"];
    const peer = L.peer(d.name, name); if (!peer) return ["down", "down"];
    if (!L.linkUp({ a: { dev: d.name, port: name }, b: peer })) return ["down", "down"];
    if (i.chan) { const b = L.bundleState(d, name); if (b && b.state === "suspended") return ["up", "down"]; }
    return ["up", "up"];
  }

  // ------------------------------------------------------------------ helpers used by commands
  const ifsOf = (s) => (s.ctx.ifs || []).map((n) => s.cfg.ifs[n]).filter(Boolean);
  const forIfs = (s, fn) => ifsOf(s).forEach(fn);
  const needSw = (s, out) => { const bad = ifsOf(s).filter((i) => !i.sw); if (bad.length) { out.line(`% Command rejected: ${bad[0].name} is not a switch port. Use switchport first.`, "err"); return false; } return true; };
  const ensureVlan = (s, v, out) => { if (!s.cfg.vlans[v]) { out && out.line(`% Access VLAN does not exist. Creating vlan ${v}`, "warn"); s.cfg.vlans[v] = { name: "VLAN" + String(v).padStart(4, "0") }; } };
  function iosPw(p) { return String(p || "").replace(/^[05789]\s+/, ""); }
  function hashSecret(pw) { let h = 5381; for (const ch of pw) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return "$9$" + h.toString(36) + "Qk2Xb" + (h * 7).toString(36).slice(0, 6); }
  function parseAcl(kind, text) {
    const t = text.trim().split(/\s+/); let k = 0; const e = {};
    e.action = t[k++]; if (!/^(permit|deny)$/.test(e.action)) return null;
    const addr = () => {
      const w = t[k]; if (w === "any") { k++; return [null, null]; }
      if (w === "host") { k++; const ip = v4.parse(t[k++]); return ip == null ? undefined : [ip, 0]; }
      const ip = v4.parse(w); if (ip == null) return undefined; k++;
      const wild = t[k] && v4.parse(t[k]) != null ? v4.parse(t[k++]) : 0; return [ip, wild];
    };
    const PORTS = { www: 80, http: 80, https: 443, telnet: 23, ssh: 22, ftp: 21, "ftp-data": 20, smtp: 25, pop3: 110, domain: 53, ntp: 123, snmp: 161, bootps: 67, bootpc: 68, tftp: 69, ldap: 389, isakmp: 500, syslog: 514, rdp: 3389 };
    const port = () => { const op = t[k]; if (!/^(eq|neq|gt|lt|range)$/.test(op || "")) return [null, null]; k++; const val = (x) => /^\d+$/.test(x) ? +x : PORTS[x] ?? NaN; if (op === "range") { const a = val(t[k++]), b = val(t[k++]); return [op, [a, b]]; } return [op, [val(t[k++])]]; };
    if (kind === "standard") { const a = addr(); if (!a) return null; [e.src, e.swild] = a; e.log = t[k] === "log"; return e; }
    e.proto = t[k++]; if (!/^(ip|icmp|tcp|udp|esp|gre|ospf)$/.test(e.proto || "")) return null;
    const s = addr(); if (!s) return null; [e.src, e.swild] = s; [e.sop, e.sport] = port();
    const d = addr(); if (!d) return null; [e.dst, e.dwild] = d; [e.dop, e.dport] = port();
    while (k < t.length) { const w = t[k++]; if (w === "echo" || w === "echo-reply") e.icmp = w; else if (w === "established") e.established = true; else if (w === "log") e.log = true; }
    if ((e.sport && e.sport.some(isNaN)) || (e.dport && e.dport.some(isNaN))) return null;
    return e;
  }
  const aclKindOf = (id) => { if (!/^\d+$/.test(id)) return null; const n = +id; return (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999) ? "standard" : (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699) ? "extended" : null; };
  function addAclEntry(s, id, kind, text, seq, out) {
    const acl = (s.cfg.acls[id] = s.cfg.acls[id] || { kind, named: !/^\d+$/.test(id), entries: [] });
    if (acl.kind !== kind) { out.line(`% Access-list type conflicts with prior definition`, "err"); return; }
    if (/^remark\s/i.test(text)) { acl.entries.push({ seq: seq || nextSeq(acl), remark: text.replace(/^remark\s+/i, "") }); return; }
    const e = parseAcl(kind, text); if (!e) { out.line("% Invalid input detected at '^' marker.", "err"); out.hint = kind === "standard" ? "Standard lists match the source only: permit 10.0.10.0 0.0.0.255, permit host 10.0.10.5, or deny any." : "Extended entries read: permit tcp SOURCE WILDCARD DESTINATION WILDCARD eq 443. Use host or any for single addresses or everything."; return; }
    e.seq = seq || nextSeq(acl); acl.entries.push(e); acl.entries.sort((a, b) => a.seq - b.seq);
  }
  const nextSeq = (acl) => acl.entries.length ? Math.max(...acl.entries.map((x) => x.seq)) + 10 : 10;
  function vtyLoginCheck(rd, user, pass, viaDev) {
    // returns {ok, priv, why}
    const C = rd.cfg; const vty = C.lines.vty;
    const local = () => { const u = C.users[user]; if (!u) return { ok: false, why: "% Authentication failed" }; const good = u.secret ? u.secret === hashSecret(pass) : u.password === pass; return good ? { ok: true, priv: u.priv || 1 } : { ok: false, why: "% Authentication failed" }; };
    if (C.aaa.newModel) {
      const methods = (C.aaa.login.default || ["local"]);
      for (const m of methods) {
        if (m === "local") return local();
        if (m === "group radius" || m === "group tacacs+") {
          const list = Object.values(m === "group radius" ? C.aaa.radius : C.aaa.tacacs); let reached = false;
          for (const srv of list) {
            if (srv.ip == null) continue;
            const fl = rd.lab.flow(rd.name, srv.ip, { proto: m === "group radius" ? "udp" : "tcp", dport: m === "group radius" ? 1812 : 49 });
            if (!fl.ok) continue; reached = true;
            const sd = rd.lab.devices[fl.at]; const db = sd.cfg && sd.cfg.aaaUsers || {};
            const keyOk = sd.cfg && sd.cfg.aaaKey ? sd.cfg.aaaKey === srv.key : true;
            if (!keyOk) return { ok: false, why: "% Authentication failed" };
            const u = db[user]; return u && u.password === pass ? { ok: true, priv: u.priv || 15 } : { ok: false, why: "% Authentication failed" };
          }
          if (reached) return { ok: false, why: "% Authentication failed" };
          continue; // server unreachable: fall through to the next method
        }
        if (m === "none") return { ok: true, priv: 1 };
      }
      return { ok: false, why: "% Authentication failed" };
    }
    if (vty.loginLocal) return local();
    if (vty.login) return vty.password && pass === vty.password ? { ok: true, priv: 1 } : { ok: false, why: "% Bad passwords" };
    return { ok: false, why: "Password required, but none set" };
  }

  // ------------------------------------------------------------------ EXEC commands
  def(EXEC, "enable", (s, p, out) => {
    if (s.mode === "priv") return;
    const sec = s.cfg.enable.secret || s.cfg.enable.password;
    if (!sec) { if (s.remote) { out.line("% No password set", "err"); return; } s.mode = "priv"; return; }
    let tries = 0;
    const ask = () => { s.pending = { prompt: "Password: ", mask: true, fn: (pw, o) => { const ok = s.cfg.enable.secret ? hashSecret(pw) === s.cfg.enable.secret : pw === s.cfg.enable.password; if (ok) { s.mode = "priv"; return; } if (++tries < 3) ask(); else o.line("% Bad secrets", "err"); } }; };
    ask();
  });
  def(EXEC, "disable", (s) => { s.mode = "user"; });
  def(EXEC + " " + CONF, "exit", (s, p, out) => exitCmd(s, out));
  def("if range subif line vlan router router6 dhcp nstd next radius tacacs", "exit", (s, p, out) => exitCmd(s, out));
  def(EXEC, "logout", (s, p, out) => exitCmd(s, out, true));
  def(EXEC, "quit", (s, p, out) => exitCmd(s, out, true));
  function exitCmd(s, out, force) {
    if (SUBMODES.has(s.mode)) { s.mode = "config"; s.ctx = {}; return; }
    if (s.mode === "config") { s.mode = "priv"; s.emit(s.dev.name, "%SYS-5-CONFIG_I: Configured from console by console", out); return; }
    if (s.remote) { out.pop = true; out.line(`[Connection to ${s.remote} closed by foreign host]`, "dim"); return; }
    s.mode = "user"; out.line(""); out.line(`${s.cfg.hostname} con0 is now available`, "dim"); out.line(""); out.line("Press RETURN to get started.", "dim");
  }
  def("config if range subif line vlan router router6 dhcp nstd next radius tacacs", "end", (s, p, out) => { s.mode = "priv"; s.ctx = {}; s.emit(s.dev.name, "%SYS-5-CONFIG_I: Configured from console by console", out); });
  def(PRIV, "configure terminal", (s, p, out) => { s.mode = "config"; out.line("Enter configuration commands, one per line.  End with CNTL/Z."); });
  def(PRIV, "configure", (s, p, out) => { s.mode = "config"; out.line("Enter configuration commands, one per line.  End with CNTL/Z."); });
  def(EXEC, "terminal length <n:num>", () => {});
  def(EXEC, "terminal monitor", (s, p, out) => {});
  def(PRIV, "copy running-config startup-config", (s, p, out) => {
    s.pending = { prompt: "Destination filename [startup-config]? ", fn: (ans, o) => { s.cfg.saved = snap(s.cfg); o.line("Building configuration..."); o.line("[OK]", "ok"); } };
  });
  def(PRIV, "copy startup-config running-config", (s, p, out) => {
    if (!s.cfg.saved) { out.line("%Error opening nvram:/startup-config (No such file or directory)", "err"); return; }
    const saved = unsnap(s.cfg.saved); Object.assign(s.cfg, saved, { saved: s.cfg.saved }); out.line("Destination filename [running-config]? "); out.line(`${s.cfg.saved.length} bytes copied in 0.077 secs`);
  });
  def(PRIV, "copy running-config <dst:word>", (s, p, out) => {
    const m = /^(scp|tftp|sftp|ftp):\/\/(?:([^@/]+)@)?([\d.]+)\/(.+)$/i.exec(p.dst);
    if (!m) { if (/^(scp|tftp|sftp|ftp):?$/i.test(p.dst)) { out.line("Address or name of remote host []? ", "dim"); out.hint = "Give the full URL in one line, for example copy running-config scp://admin@10.0.99.50/r1.cfg"; return; } out.line("%Error parsing filename (Invalid argument)", "err"); return; }
    const proto = m[1].toLowerCase(); const ip = v4.parse(m[3]);
    const fl = s.lab.flow(s.dev.name, ip, { proto: proto === "tftp" ? "udp" : "tcp", dport: proto === "tftp" ? 69 : proto === "ftp" ? 21 : 22 });
    out.line(`Address or name of remote host [${m[3]}]? `); out.line(`Destination username [${m[2] || "admin"}]? `); out.line(`Destination filename [${m[4]}]? `);
    if (!fl.ok) { out.line(`%Error opening ${proto}://${m[3]}/${m[4]} (Timed out)`, "err"); return; }
    if (proto === "scp" || proto === "sftp") out.line("Password: ");
    out.line("Writing " + m[4] + " !"); out.line(`${4000 + Object.keys(s.cfg.ifs).length * 120} bytes copied in 0.981 secs`, "ok");
    (s.lab.transfers = s.lab.transfers || []).push({ from: s.dev.name, proto, to: m[3], file: m[4] });
  });
  def(PRIV, "write memory", (s, p, out) => { s.cfg.saved = snap(s.cfg); out.line("Building configuration..."); out.line("[OK]", "ok"); });
  def(PRIV, "write", (s, p, out) => { s.cfg.saved = snap(s.cfg); out.line("Building configuration..."); out.line("[OK]", "ok"); });
  def(PRIV, "write erase", (s, p, out) => eraseStartup(s, out));
  def(PRIV, "erase startup-config", (s, p, out) => eraseStartup(s, out));
  function eraseStartup(s, out) { s.pending = { prompt: "Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]", fn: (a, o) => { if (/^n/i.test(a)) return; s.cfg.saved = null; o.line("[OK]"); o.line("Erase of nvram: complete", "ok"); } }; }
  def(PRIV, "reload", (s, p, out) => {
    const dirty = !s.cfg.saved || s.cfg.saved !== snap(s.cfg);
    const go = (o) => { s.pending = { prompt: "Proceed with reload? [confirm]", fn: (a, o2) => { if (/^n/i.test(a)) return; reloadDev(s, o2); } }; };
    if (dirty) { s.pending = { prompt: "System configuration has been modified. Save? [yes/no]: ", fn: (a, o) => { if (/^y/i.test(a)) { s.cfg.saved = snap(s.cfg); o.line("Building configuration..."); o.line("[OK]"); } go(o); } }; }
    else go(out);
  });
  function reloadDev(s, out) {
    const kind = s.cfg.kind; const saved = s.cfg.saved;
    const fresh = newCfg(kind); const dev = s.dev;
    const ports = Object.keys(dev.cfg.ifs).filter((n) => /Ethernet/.test(n) && !n.includes("."));
    dev.cfg = fresh; for (const pn of ports) fresh.ifs[pn] = newIf(dev, pn, true);
    if (kind !== "router") { fresh.ifs.Vlan1 = newIf(dev, "Vlan1", false); fresh.vlans = { 1: { name: "default" }, 1002: { name: "fddi-default", unsup: true }, 1003: { name: "token-ring-default", unsup: true }, 1004: { name: "fddinet-default", unsup: true }, 1005: { name: "trnet-default", unsup: true } }; }
    if (saved) { Object.assign(dev.cfg, unsnap(saved)); dev.cfg.saved = saved; }
    s.mode = "user"; s.ctx = {};
    out.line(""); out.line("Initializing Hardware ...", "dim"); out.line("Restricted Rights Legend ... Cisco IOS XE Software, Version 17.09.04a", "dim"); out.line(saved ? "" : "         --- System Configuration Dialog ---", "dim"); out.line(saved ? "" : "Would you like to enter the initial configuration dialog? [yes/no]: no", "dim"); out.line(""); out.line("Press RETURN to get started!", "dim");
    s.lab.touch(); out.hint = saved ? "The device restarted with its startup configuration." : "There was no startup configuration, so the device came back with factory defaults. Save with copy running-config startup-config before you reload.";
  }
  def(PRIV, "clear ip ospf process", (s, p, out) => { s.pending = { prompt: "Reset ALL OSPF processes? [no]: ", fn: (a, o) => { if (!/^y/i.test(a)) return; for (const P of Object.values(s.cfg.ospf)) P.ridLocked = null; s.lab.touch(); } }; });
  def(PRIV, "clear ip nat translation *", (s) => { s.cfg.nat.translations = []; });
  def(PRIV, "clear mac address-table dynamic", () => {});
  def(PRIV, "clear counters", (s, p, out) => { s.pending = { prompt: "Clear \"show interface\" counters on all interfaces [confirm]", fn: () => { for (const i of Object.values(s.cfg.ifs)) i.counters = null; } }; });
  def(PRIV, "clear arp-cache", () => {});
  def(PRIV, "clear ip dhcp binding *", (s) => { s.cfg.dhcp.bindings = []; });
  def(PRIV, "clear logging", (s) => { s.cfg.logging.buffer = []; });
  def(PRIV, "errdisable recovery", () => {});

  // ping and traceroute
  function pingCmd(s, target, o, out) {
    const L = s.lab; let dst = v4.parse(target), af = 4;
    if (dst == null) { const d6 = v6.parse(target); if (d6 != null) { dst = d6; af = 6; } }
    if (dst == null) { const ip = s.cfg.hosts[String(target).toLowerCase()]; if (ip != null) dst = ip; else { out.line(`Translating "${target}"...domain server (255.255.255.255)`, "dim"); out.line(`% Unrecognized host or address, or protocol not running.`, "err"); return; } }
    const n = o.repeat || 5; let src = null;
    if (o.source) { const ep = L.net.endpoints.find((e) => e.dev === s.dev.name && (e.ifc === o.source || e.ip === o.source)); if (!ep || ep.ip == null) { out.line("% Invalid source address- IP address not on any of our up interfaces", "err"); return; } src = ep.ip; }
    out.line("Type escape sequence to abort.");
    out.line(`Sending ${n}, 100-byte ICMP Echos to ${af === 4 ? v4.str(dst) : v6.str(dst)}, timeout is 2 seconds:`);
    if (src != null) out.line(`Packet sent with a source address of ${v4.str(src)}`);
    const fl = L.flow(s.dev.name, dst, { proto: "icmp", src });
    let marks = "";
    if (fl.ok) marks = (fl.hops.length > 0 && !fl.self && !s._arpWarm?.[target] ? "." : "!") + "!".repeat(n - 1);
    else if (fl.reason === "no-route" && fl.at === s.dev.name) { out.line("% No valid route to destination", "err"); out.line(`Success rate is 0 percent (0/${n})`); return; }
    else if (fl.reason === "no-route" || fl.reason === "acl" || fl.reason === "unroutable") marks = "U.U.U".slice(0, n).padEnd(n, ".");
    else marks = ".".repeat(n);
    if (fl.ok) { s._arpWarm = s._arpWarm || {}; s._arpWarm[target] = true; }
    out.line(marks, fl.ok ? "ok" : "err");
    const okc = (marks.match(/!/g) || []).length;
    out.line(`Success rate is ${Math.round((100 * okc) / n)} percent (${okc}/${n})${okc ? `, round-trip min/avg/max = 1/${1 + fl.hops.length}/${3 + fl.hops.length * 2} ms` : ""}`);
  }
  def(EXEC, "ping <t:word>", (s, p, out) => pingCmd(s, p.t, {}, out));
  def(EXEC, "ping <t:word> repeat <n:num:1-1000>", (s, p, out) => pingCmd(s, p.t, { repeat: Math.min(p.n, 50) }, out));
  def(EXEC, "ping <t:word> source <src:iface>", (s, p, out) => pingCmd(s, p.t, { source: p.src }, out));
  def(EXEC, "ping <t:word> source <src:ip>", (s, p, out) => pingCmd(s, p.t, { source: p.src }, out));
  def(EXEC, "ping ipv6 <t:word>", (s, p, out) => pingCmd(s, p.t, {}, out));
  def(EXEC, "traceroute <t:word>", (s, p, out) => {
    const dst = v4.parse(p.t) ?? v6.parse(p.t); if (dst == null) { out.line("% Unrecognized host or address.", "err"); return; }
    const af = typeof dst === "bigint" ? 6 : 4; const fmt = (x) => af === 4 ? v4.str(x) : v6.str(x);
    out.line("Type escape sequence to abort."); out.line(`Tracing the route to ${fmt(dst)}`); out.line("VRF info: (vrf in name/id, vrf out name/id)");
    const tr = s.lab.trace(s.dev.name, dst); const hops = tr.hops;
    hops.forEach((hp, i) => { const f = hp.flag === "X" ? "!A" : hp.flag ? "!" + hp.flag : ""; out.line(!hp.answers ? `  ${i + 1}  *  *  * ` : f ? `  ${i + 1} ${fmt(hp.ip)} ${f}  *  ${f}` : `  ${i + 1} ${fmt(hp.ip)} ${1 + i} msec ${1 + i} msec ${2 + i} msec`, hp.answers && !f ? undefined : "err"); });
    if (!tr.ok && !hops.some((h) => h.flag)) for (let i = hops.length; i < Math.min(hops.length + 3, 30); i++) out.line(`  ${i + 1}  *  *  * `, "err");
  });
  // ssh and telnet to another simulated device
  function remoteLogin(s, ipText, user, proto, out) {
    const L = s.lab; const ip = v4.parse(ipText); if (ip == null) { out.line("% Bad IP address or host name", "err"); return; }
    const fl = L.flow(s.dev.name, ip, { proto: "tcp", dport: proto === "ssh" ? 22 : 23 });
    if (!fl.ok) { out.line(fl.reason === "refused" ? `% Connection refused by remote host` : `% Connection timed out; remote host not responding`, "err"); if (fl.reason === "refused") out.hint = proto === "ssh" ? "The device answered but is not running SSH. It needs a hostname other than the default, ip domain name, RSA keys, and transport input ssh on the vty lines." : "Telnet is not allowed on the vty lines of that device."; return; }
    const rd = L.devices[fl.at]; if (!rd || rd.engine !== "ios") { out.line("% Connection refused by remote host", "err"); return; }
    const vty = rd.cfg.lines.vty;
    if (vty.accessClass) { const okc = L.aclCheck(rd, vty.accessClass, { src: fl.src, dst: ip, proto: "tcp", dport: 22 }); if (!okc) { out.line("% Connection refused by remote host", "err"); out.hint = "The vty access-class on that device does not permit your source address."; return; } }
    if (proto === "telnet" && !vty.login && !vty.loginLocal && !rd.cfg.aaa.newModel) { out.line("Password required, but none set", "err"); out.line("", ""); out.line(`[Connection to ${ipText} closed by foreign host]`, "dim"); return; }
    if (!user && proto === "ssh") { out.line("% No user specified nor available for SSH client", "err"); out.hint = "Use ssh -l USERNAME followed by the address."; return; }
    if (proto === "telnet") { out.line(`Trying ${ipText} ... Open`, "dim"); }
    if (rd.cfg.banner) out.text(rd.cfg.banner, "dim");
    const askUser = proto === "telnet" && (vty.loginLocal || rd.cfg.aaa.newModel);
    const finish = (u, pw, o) => {
      const r = vtyLoginCheck(rd, u, pw); if (!r.ok) { o.line(r.why, "err"); o.line(""); o.line(`[Connection to ${ipText} closed by foreign host]`, "dim"); return; }
      const sess = new Session(rd, { remote: ipText, priv: r.priv >= 15, user: u }); o.push = sess;
    };
    const askPw = (u) => { s.pending = { prompt: "Password: ", mask: true, fn: (pw, o) => finish(u, pw, o) }; };
    if (askUser) s.pending = { prompt: "Username: ", fn: (u) => askPw(u) }; else askPw(user);
  }
  def(EXEC, "ssh -l <user:word> <ip:word>", (s, p, out) => remoteLogin(s, p.ip, p.user, "ssh", out));
  def(EXEC, "ssh <ip:word>", (s, p, out) => remoteLogin(s, p.ip, null, "ssh", out));
  def(EXEC, "telnet <ip:word>", (s, p, out) => remoteLogin(s, p.ip, null, "telnet", out));

  // ------------------------------------------------------------------ global configuration
  def(CONF, "hostname <name:word>", (s, p, out) => { if (!/^[A-Za-z][\w-]{0,62}$/.test(p.name)) { out.line("% Hostname contains one or more illegal characters.", "err"); return; } s.cfg.hostname = p.name; }, { no: true });
  def(CONF, "enable secret <pw:rest>", (s, p) => { s.cfg.enable.secret = s.no ? null : hashSecret(iosPw(p.pw)); }, { no: true });
  def(CONF, "enable secret", (s) => { s.cfg.enable.secret = null; }, { no: "only" });
  def(CONF, "enable password <pw:rest>", (s, p, out) => { s.cfg.enable.password = s.no ? null : iosPw(p.pw); if (!s.no && s.cfg.enable.secret) out.line("The enable password you have chosen is the same as your enable secret.\nThis is not recommended.  Re-enter the enable password.", "warn"); }, { no: true });
  def(CONF, "service password-encryption", (s) => { s.cfg.spe = !s.no; }, { no: true });
  def(CONF, "service timestamps <r:rest>", () => {}, { no: true });
  def(CONF, "service dhcp", (s) => { s.cfg.dhcp.service = !s.no; }, { no: true });
  def(CONF, "banner motd <text:rest>", (s, p, out) => {
    if (s.no) { s.cfg.banner = null; return; }
    const delim = p.text[0]; const rest = p.text.slice(1); const end = rest.indexOf(delim);
    if (end >= 0) { s.cfg.banner = rest.slice(0, end); return; }
    out.line(`Enter TEXT message.  End with the character '${delim}'.`);
    const lines = rest ? [rest] : [];
    const more = () => { s.pending = { prompt: "", fn: (l) => { const i = l.indexOf(delim); if (i >= 0) { lines.push(l.slice(0, i)); s.cfg.banner = lines.join("\n").trim(); } else { lines.push(l); more(); } } }; };
    more();
  }, { no: true });
  def(CONF, "banner motd", (s) => { s.cfg.banner = null; }, { no: "only" });
  def(CONF, "ip domain name <d:word>", (s, p) => { s.cfg.domain = s.no ? null : p.d.toLowerCase(); }, { no: true });
  def(CONF, "ip domain-name <d:word>", (s, p) => { s.cfg.domain = s.no ? null : p.d.toLowerCase(); }, { no: true });
  def(CONF, "ip domain lookup", (s) => { s.cfg.domainLookup = !s.no; }, { no: true });
  def(CONF, "ip domain-lookup", (s) => { s.cfg.domainLookup = !s.no; }, { no: true });
  def(CONF, "ip name-server <a:ip> <b:ip>?", (s, p) => { if (s.no) s.cfg.nameServers = []; else s.cfg.nameServers = [p.a, p.b].filter((x) => x != null); }, { no: true });
  def(CONF, "ip host <n:word> <ip:ip>", (s, p) => { if (s.no) delete s.cfg.hosts[p.n.toLowerCase()]; else s.cfg.hosts[p.n.toLowerCase()] = p.ip; }, { no: true });
  def(CONF, "ip dns server", (s) => { s.cfg.ipDnsServer = !s.no; }, { no: true });
  def(CONF, "ip http server", (s) => { s.cfg.httpServer = !s.no; }, { no: true });
  def(CONF, "ip http secure-server", (s) => { s.cfg.httpsServer = !s.no; }, { no: true });
  def(CONF, "ip scp server enable", (s) => { s.cfg.scpServer = !s.no; }, { no: true });
  function genKeys(s, bits, out) {
    if (!s.cfg.domain) { out.line("% Please define a domain-name first.", "err"); return; }
    if (s.cfg.hostname === PLATFORM[s.cfg.kind].host) { out.line(`% Please define a hostname other than ${PLATFORM[s.cfg.kind].host}.`, "err"); return; }
    out.line(`The name for the keys will be: ${s.cfg.hostname}.${s.cfg.domain}`); out.line("");
    out.line(`% The key modulus size is ${bits} bits`); out.line(`% Generating ${bits} bit RSA keys, keys will be non-exportable...`); out.line("[OK] (elapsed time was 1 seconds)", "ok");
    const was = s.cfg.rsa; s.cfg.rsa = bits; if (!was) s.emit(s.dev.name, `%SSH-5-ENABLED: SSH ${bits >= 768 ? "2.0" : "1.99"} has been enabled`, out);
  }
  def(CONF, "crypto key generate rsa modulus <bits:num:360-4096>", (s, p, out) => genKeys(s, p.bits, out));
  def(CONF, "crypto key generate rsa general-keys modulus <bits:num:360-4096>", (s, p, out) => genKeys(s, p.bits, out));
  def(CONF, "crypto key generate rsa", (s, p, out) => {
    if (!s.cfg.domain) { out.line("% Please define a domain-name first.", "err"); return; }
    if (s.cfg.hostname === PLATFORM[s.cfg.kind].host) { out.line(`% Please define a hostname other than ${PLATFORM[s.cfg.kind].host}.`, "err"); return; }
    out.line(`The name for the keys will be: ${s.cfg.hostname}.${s.cfg.domain}`); out.line("Choose the size of the key modulus in the range of 512 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n");
    s.pending = { prompt: "How many bits in the modulus [2048]: ", fn: (a, o) => { const b = a.trim() ? +a.trim() : 2048; if (!(b >= 360 && b <= 4096)) { o.line("% Invalid modulus", "err"); return; } const keep = s.cfg.domain; s.cfg.domain = keep; o.line(`% Generating ${b} bit RSA keys, keys will be non-exportable...`); o.line("[OK] (elapsed time was 1 seconds)", "ok"); const was = s.cfg.rsa; s.cfg.rsa = b; if (!was) s.emit(s.dev.name, `%SSH-5-ENABLED: SSH ${b >= 768 ? "2.0" : "1.99"} has been enabled`, o); s.lab.touch(); } };
  });
  def(CONF, "crypto key zeroize rsa", (s, p, out) => { s.cfg.rsa = 0; out.line("% All keys will be removed."); s.emit(s.dev.name, "%SSH-5-DISABLED: SSH 2.0 has been disabled", out); });
  def(CONF, "ip ssh version <v:num:1-2>", (s, p, out) => { if (s.no) { s.cfg.sshVer = null; return; } if (p.v === 2 && s.cfg.rsa < 768) { out.line("Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).", "err"); return; } s.cfg.sshVer = p.v; }, { no: true });
  def(CONF, "ip ssh version", (s) => { s.cfg.sshVer = null; }, { no: "only" });
  def(CONF, "ip ssh time-out <n:num>", () => {}, { no: true });
  def(CONF, "ip ssh authentication-retries <n:num>", () => {}, { no: true });
  const setUser = (s, p, kind) => { if (s.no) { delete s.cfg.users[p.u]; return; } const pw = iosPw(p.pw); s.cfg.users[p.u] = { priv: p.priv || 1, secret: kind === "secret" ? hashSecret(pw) : null, password: kind === "password" ? pw : null }; };
  def(CONF, "username <u:word> secret <pw:rest>", (s, p) => setUser(s, p, "secret"), { no: true });
  def(CONF, "username <u:word> password <pw:rest>", (s, p) => setUser(s, p, "password"), { no: true });
  def(CONF, "username <u:word> privilege <priv:num:0-15> secret <pw:rest>", (s, p) => setUser(s, p, "secret"), { no: true });
  def(CONF, "username <u:word> privilege <priv:num:0-15> password <pw:rest>", (s, p) => setUser(s, p, "password"), { no: true });
  def(CONF, "username <u:word> algorithm-type {scrypt|sha256} secret <pw:rest>", (s, p) => setUser(s, p, "secret"), { no: true });
  def(CONF, "username <u:word> privilege <priv:num:0-15> algorithm-type {scrypt|sha256} secret <pw:rest>", (s, p) => setUser(s, p, "secret"), { no: true });
  def(CONF, "username <u:word>", (s, p) => { delete s.cfg.users[p.u]; }, { no: "only" });
  def(CONF, "line {console|con} <a:num:0-0>", (s, p) => { s.mode = "line"; s.ctx = { line: "con" }; });
  def(CONF, "line vty <a:num:0-15> <b:num:0-15>?", (s, p) => { s.mode = "line"; s.ctx = { line: "vty" }; if (p.b != null) { s.cfg.lines.vty.first = p.a; s.cfg.lines.vty.last = Math.max(s.cfg.lines.vty.last, p.b); } });
  // interfaces
  def(CONF, "interface <ifc:iface+>", (s, p, out) => {
    const C = s.cfg; let i = C.ifs[p.ifc];
    if (!i) {
      i = newIf(s.dev, p.ifc, false);
      if (/^Vlan/.test(p.ifc)) { i.sw = false; i.shut = false; }
      if (/^Loopback/.test(p.ifc)) { i.sw = false; i.shut = false; }
      if (/^Port-channel/.test(p.ifc)) { i.sw = true; i.shut = false; }
      if (p.ifc.includes(".")) { i.sw = false; i.shut = false; }
      C.ifs[p.ifc] = i;
      if (/^Loopback/.test(p.ifc)) s.emit(s.dev.name, `%LINK-3-UPDOWN: Interface ${p.ifc}, changed state to up`, out);
    }
    s.mode = p.ifc.includes(".") ? "subif" : "if"; s.ctx = { ifs: [p.ifc] };
  });
  def(CONF, "interface <ifc:iface>", (s, p, out) => {
    const i = s.cfg.ifs[p.ifc]; if (!i) return;
    if (/^(Vlan|Loopback|Port-channel)/.test(p.ifc) || p.ifc.includes(".")) { if (/^Vlan1$/.test(p.ifc)) { out.line("% Cannot remove Vlan1", "err"); return; } delete s.cfg.ifs[p.ifc]; if (/^Port-channel/.test(p.ifc)) for (const m of Object.values(s.cfg.ifs)) if (m.chan && "Port-channel" + m.chan.group === p.ifc) m.chan = null; return; }
    out.line("% Physical interfaces cannot be removed. Use default interface instead.", "err");
  }, { no: "only" });
  def(CONF, "interface range <r:ifrange>", (s, p) => { s.mode = "range"; s.ctx = { ifs: p.r }; });
  def(CONF, "default interface <ifc:iface>", (s, p) => { const i = s.cfg.ifs[p.ifc]; if (!i) return; const fresh = newIf(s.dev, p.ifc, !/^(Vlan|Loopback|Port-channel)/.test(p.ifc) && !p.ifc.includes(".")); fresh.mac = i.mac; s.cfg.ifs[p.ifc] = fresh; });
  def(CONF, "vlan <v:vlist>", (s, p, out) => {
    if (s.no) { for (const v of p.v) { if (v === 1 || v >= 1002 && v <= 1005) { out.line(`%Default VLAN ${v} may not be deleted.`, "err"); continue; } delete s.cfg.vlans[v]; } return; }
    for (const v of p.v) if (!s.cfg.vlans[v]) s.cfg.vlans[v] = { name: "VLAN" + String(v).padStart(4, "0") };
    s.mode = "vlan"; s.ctx = { vlans: p.v };
  }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "ip routing", (s, p, out) => { if (s.cfg.kind === "router") { if (s.no) out.line("% IP routing cannot be disabled on this router in the lab.", "warn"); return; } s.cfg.ipRouting = !s.no; }, { no: true });
  def(CONF, "ipv6 unicast-routing", (s) => { s.cfg.ipv6Routing = !s.no; }, { no: true, kinds: ["router", "l3switch"] });
  def(CONF, "ip default-gateway <gw:ip>", (s, p) => { s.cfg.defaultGateway = s.no ? null : p.gw; }, { no: true });
  // static routes
  function addRoute(s, p, out) {
    const net = p.net, mask = p.mask; if (v4.net(net, mask) !== net) { out.line("%Inconsistent address and mask", "err"); return; }
    const len = v4.len(mask); const r = { net, mask, len, nh: p.nh ?? null, ifc: p.ifc || null, ad: p.ad || 1 };
    const same = (x) => x.net === net && x.len === len && (x.nh ?? null) === r.nh && (x.ifc || null) === r.ifc;
    if (s.no) { s.cfg.routes = s.cfg.routes.filter((x) => !(x.net === net && x.len === len && (p.nh == null || x.nh === p.nh) && (!p.ifc || x.ifc === p.ifc))); return; }
    s.cfg.routes = s.cfg.routes.filter((x) => !same(x)); s.cfg.routes.push(r);
    if (r.nh != null && !r.ifc && s.lab) { const eps = s.lab.eps(s.dev.name); const own = eps.find((e) => e.ip === r.nh); if (own) out.line("%Invalid next hop address (it's this router)", "err"), s.cfg.routes.pop(); }
  }
  def(CONF, "ip route <net:ip> <mask:mask> <nh:ip> <ad:num:1-255>?", addRoute, { no: true });
  def(CONF, "ip route <net:ip> <mask:mask> <ifc:iface> <nh:ip>? <ad:num:1-255>?", addRoute, { no: true });
  def(CONF, "ip route <net:ip> <mask:mask>", (s, p) => { s.cfg.routes = s.cfg.routes.filter((x) => !(x.net === p.net && x.mask === p.mask)); }, { no: "only" });
  function addRoute6(s, p, out) {
    const pf = p.pfx; const net = v6.net(pf.addr, pf.len);
    if (s.no) { s.cfg.routes6 = s.cfg.routes6.filter((x) => !(x.net === net && x.len === pf.len)); return; }
    if (p.nh != null && v6.isLinkLocal(p.nh) && !p.ifc) { out.line("% Interface has to be specified for a link-local nexthop", "err"); return; }
    s.cfg.routes6 = s.cfg.routes6.filter((x) => !(x.net === net && x.len === pf.len && x.nh === (p.nh ?? null)));
    s.cfg.routes6.push({ net, len: pf.len, nh: p.nh ?? null, ifc: p.ifc || null, ad: p.ad || 1 });
  }
  def(CONF, "ipv6 route <pfx:ip6pfx> <nh:ip6> <ad:num:1-254>?", addRoute6, { no: true });
  def(CONF, "ipv6 route <pfx:ip6pfx> <ifc:iface> <nh:ip6>? <ad:num:1-254>?", addRoute6, { no: true });
  // routing protocols
  def(CONF, "router ospf <pid:num:1-65535>", (s, p) => {
    if (s.no) { delete s.cfg.ospf[p.pid]; return; }
    s.cfg.ospf[p.pid] = s.cfg.ospf[p.pid] || { rid: null, ridLocked: null, networks: [], passive: new Set(), noPassive: new Set(), passiveDefault: false, defOrig: false, defAlways: false, refBw: 100 };
    s.mode = "router"; s.ctx = { pid: p.pid };
  }, { no: true, kinds: ["router", "l3switch"] });
  def(CONF, "ipv6 router ospf <pid:num:1-65535>", (s, p) => {
    if (s.no) { delete s.cfg.ospf6[p.pid]; return; }
    s.cfg.ospf6[p.pid] = s.cfg.ospf6[p.pid] || { rid: null, networks: [], passive: new Set(), noPassive: new Set(), passiveDefault: false, defOrig: false, refBw: 100 };
    s.mode = "router6"; s.ctx = { pid: p.pid };
  }, { no: true, kinds: ["router", "l3switch"] });
  // DHCP server
  def(CONF, "ip dhcp excluded-address <a:ip> <b:ip>?", (s, p) => { const r = [p.a, p.b ?? p.a]; if (s.no) s.cfg.dhcp.excluded = s.cfg.dhcp.excluded.filter(([x, y]) => !(x === r[0] && y === r[1])); else s.cfg.dhcp.excluded.push(r); }, { no: true });
  def(CONF, "ip dhcp pool <n:word>", (s, p) => { if (s.no) { delete s.cfg.dhcp.pools[p.n]; return; } s.cfg.dhcp.pools[p.n] = s.cfg.dhcp.pools[p.n] || { net: null, mask: null, routers: [], dns: [], domain: null, lease: [1, 0, 0] }; s.mode = "dhcp"; s.ctx = { pool: p.n }; }, { no: true });
  def(CONF, "ip dhcp snooping", (s) => { s.cfg.snoop.enabled = !s.no; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "ip dhcp snooping vlan <v:vlist>", (s, p) => { for (const v of p.v) if (s.no) s.cfg.snoop.vlans.delete(v); else s.cfg.snoop.vlans.add(v); }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "ip dhcp snooping information option", (s) => { s.cfg.snoop.opt82 = !s.no; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "ip arp inspection vlan <v:vlist>", (s, p) => { for (const v of p.v) if (s.no) s.cfg.dai.vlans.delete(v); else s.cfg.dai.vlans.add(v); }, { no: true, kinds: ["switch", "l3switch"] });
  // NAT
  def(CONF, "ip nat inside source list <acl:word> interface <ifc:iface> overload", (s, p) => { const R = s.cfg.nat.rules; const i = R.findIndex((r) => r.type === "overload" && r.acl === p.acl); if (s.no) { if (i >= 0) R.splice(i, 1); return; } if (i >= 0) R.splice(i, 1); R.push({ type: "overload", acl: p.acl, ifc: p.ifc }); }, { no: true });
  def(CONF, "ip nat inside source list <acl:word> pool <pool:word> overload?", (s, p) => { const R = s.cfg.nat.rules; const i = R.findIndex((r) => r.acl === p.acl); if (i >= 0) R.splice(i, 1); if (!s.no) R.push({ type: p._overload || true ? "pool" : "pool", acl: p.acl, pool: p.pool }); }, { no: true });
  def(CONF, "ip nat inside source static <l:ip> <g:ip>", (s, p) => { const R = s.cfg.nat.rules; const i = R.findIndex((r) => r.type === "static" && r.local === p.l); if (i >= 0) R.splice(i, 1); if (!s.no) R.push({ type: "static", local: p.l, global: p.g }); }, { no: true });
  def(CONF, "ip nat pool <n:word> <a:ip> <b:ip> netmask <m:mask>", (s, p) => { if (s.no) delete s.cfg.nat.pools[p.n]; else s.cfg.nat.pools[p.n] = { start: p.a, end: p.b, mask: p.m }; }, { no: true });
  def(CONF, "ip nat pool <n:word> <a:ip> <b:ip> prefix-length <l:num:1-32>", (s, p) => { if (s.no) delete s.cfg.nat.pools[p.n]; else s.cfg.nat.pools[p.n] = { start: p.a, end: p.b, mask: v4.mask(p.l) }; }, { no: true });
  // access lists
  def(CONF, "access-list <id:num:1-2699> <rest:rest>", (s, p, out) => { const id = String(p.id); const kind = aclKindOf(id); if (!kind) { out.line("% Invalid access list number", "err"); return; } addAclEntry(s, id, kind, p.rest, null, out); });
  def(CONF, "access-list <id:num:1-2699>", (s, p) => { delete s.cfg.acls[String(p.id)]; }, { no: "only" });
  def(CONF, "ip access-list {standard|extended} <name:word>", (s, p, out) => {
    const kind = p.$0; if (s.no) { delete s.cfg.acls[p.name]; return; }
    const ex = s.cfg.acls[p.name]; if (ex && ex.kind !== kind) { out.line("% A named " + ex.kind + " IP access list with this name already exists", "err"); return; }
    s.cfg.acls[p.name] = ex || { kind, named: true, entries: [] }; s.mode = kind === "standard" ? "nstd" : "next"; s.ctx = { acl: p.name };
  }, { no: true });
  def("nstd next", "{permit|deny} <rest:rest>", (s, p, out) => addAclEntry(s, s.ctx.acl, s.cfg.acls[s.ctx.acl].kind, p.$0 + " " + p.rest, null, out));
  def("nstd next", "<seq:num:1-2147483647> {permit|deny} <rest:rest>", (s, p, out) => addAclEntry(s, s.ctx.acl, s.cfg.acls[s.ctx.acl].kind, p.$0 + " " + p.rest, p.seq, out));
  def("nstd next", "remark <rest:rest>", (s, p, out) => addAclEntry(s, s.ctx.acl, s.cfg.acls[s.ctx.acl].kind, "remark " + p.rest, null, out));
  def("nstd next", "<seq:num:1-2147483647>", (s, p) => { const a = s.cfg.acls[s.ctx.acl]; a.entries = a.entries.filter((e) => e.seq !== p.seq); }, { no: "only" });
  // spanning tree
  def(CONF, "spanning-tree mode {pvst|rapid-pvst|mst}", (s, p) => { s.cfg.stp.mode = s.no ? "rapid-pvst" : p.$0; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree vlan <v:vlist> priority <pr:num:0-61440>", (s, p, out) => { if (!s.no && p.pr % 4096) { out.line("% Bridge Priority must be in increments of 4096.", "err"); out.line("% Allowed values are: \n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440"); return; } for (const v of p.v) { if (s.no) delete s.cfg.stp.prio[v]; else s.cfg.stp.prio[v] = p.pr; } }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree vlan <v:vlist> root {primary|secondary}", (s, p) => { for (const v of p.v) { if (s.no) delete s.cfg.stp.prio[v]; else s.cfg.stp.prio[v] = p.$0 === "primary" ? 24576 : 28672; } }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree portfast default", (s) => { s.cfg.stp.pfDefault = !s.no; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree portfast edge default", (s) => { s.cfg.stp.pfDefault = !s.no; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree portfast bpduguard default", (s) => { s.cfg.stp.bpduguardDefault = !s.no; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree portfast edge bpduguard default", (s) => { s.cfg.stp.bpduguardDefault = !s.no; }, { no: true, kinds: ["switch", "l3switch"] });
  def(CONF, "spanning-tree extend system-id", () => {}, { no: true });
  def(CONF, "vtp mode {transparent|server|client|off}", (s, p) => { s.cfg.vtp = p.$0; }, { kinds: ["switch", "l3switch"] });
  def(CONF, "vtp domain <d:word>", () => {}, { kinds: ["switch", "l3switch"] });
  def(CONF, "port-channel load-balance <m:word>", () => {}, { kinds: ["switch", "l3switch"] });
  def(CONF, "errdisable recovery cause <c:word>", (s, p) => { const C = s.cfg.errRecovery.causes; if (s.no) s.cfg.errRecovery.causes = C.filter((x) => x !== p.c); else if (!C.includes(p.c)) C.push(p.c); }, { no: true });
  def(CONF, "errdisable recovery interval <n:num:30-86400>", (s, p) => { s.cfg.errRecovery.interval = s.no ? 300 : p.n; }, { no: true });
  // discovery, time, logging, management
  def(CONF, "cdp run", (s) => { s.cfg.cdp = !s.no; }, { no: true });
  def(CONF, "lldp run", (s) => { s.cfg.lldp = !s.no; }, { no: true });
  def(CONF, "ntp server <ip:ip> prefer?", (s, p) => { s.cfg.ntp.servers = s.cfg.ntp.servers.filter((x) => x !== p.ip); if (!s.no) s.cfg.ntp.servers.push(p.ip); }, { no: true });
  def(CONF, "ntp master <st:num:1-15>?", (s, p) => { s.cfg.ntp.master = s.no ? null : (p.st || 8); }, { no: true });
  def(CONF, "ntp source <ifc:iface>", () => {}, { no: true });
  def(CONF, "clock timezone <z:word> <h:num:0-23>?", () => {}, { no: true });
  def(CONF, "logging host <ip:ip>", (s, p) => { s.cfg.logging.hosts = s.cfg.logging.hosts.filter((x) => x !== p.ip); if (!s.no) s.cfg.logging.hosts.push(p.ip); }, { no: true });
  def(CONF, "logging <ip:ip>", (s, p) => { s.cfg.logging.hosts = s.cfg.logging.hosts.filter((x) => x !== p.ip); if (!s.no) s.cfg.logging.hosts.push(p.ip); }, { no: true });
  const LEVELS = ["emergencies", "alerts", "critical", "errors", "warnings", "notifications", "informational", "debugging"];
  const level = (w) => /^\d$/.test(w) ? LEVELS[+w] : LEVELS.find((l) => l.startsWith(String(w).toLowerCase()));
  def(CONF, "logging trap <lv:word>", (s, p, out) => { const l = level(p.lv); if (!l) { out.line("% Invalid input detected at '^' marker.", "err"); return; } s.cfg.logging.trap = s.no ? "informational" : l; }, { no: true });
  def(CONF, "logging buffered <sz:num:4096-2147483647>? <lv:word>?", (s, p) => { s.cfg.logging.buffered = !s.no; if (p.lv) s.cfg.logging.bufLevel = level(p.lv); }, { no: true });
  def(CONF, "logging console <lv:word>?", () => {}, { no: true });
  def(CONF, "snmp-server community <c:word> {ro|rw|RO|RW} <acl:word>?", (s, p) => { if (s.no) delete s.cfg.snmp.communities[p.c]; else s.cfg.snmp.communities[p.c] = { mode: p.$0.toUpperCase(), acl: p.acl || null }; }, { no: true });
  def(CONF, "snmp-server community <c:word>", (s, p) => { delete s.cfg.snmp.communities[p.c]; }, { no: "only" });
  def(CONF, "snmp-server location <t:rest>", (s, p) => { s.cfg.snmp.location = s.no ? null : p.t; }, { no: true });
  def(CONF, "snmp-server contact <t:rest>", (s, p) => { s.cfg.snmp.contact = s.no ? null : p.t; }, { no: true });
  def(CONF, "snmp-server {host|group|user|enable|view} <t:rest>", (s, p) => { const ln = `snmp-server ${p.$0} ${p.t}`; s.cfg.snmp.lines = s.cfg.snmp.lines.filter((x) => x !== ln); if (!s.no) s.cfg.snmp.lines.push(ln); }, { no: true });
  def(CONF, "aaa new-model", (s) => { s.cfg.aaa.newModel = !s.no; }, { no: true });
  def(CONF, "aaa authentication login <list:word> <methods:rest>", (s, p, out) => {
    if (!s.cfg.aaa.newModel) { out.line("% Invalid input detected at '^' marker. AAA commands need aaa new-model first.", "err"); return; }
    if (s.no) { delete s.cfg.aaa.login[p.list]; return; }
    const parts = p.methods.toLowerCase().split(/\s+/); const methods = [];
    for (let i = 0; i < parts.length; i++) { if (parts[i] === "group") { methods.push("group " + parts[++i]); } else methods.push(parts[i]); }
    s.cfg.aaa.login[p.list] = methods;
  }, { no: true });
  def(CONF, "aaa {authorization|accounting} <t:rest>", (s, p) => { const ln = `aaa ${p.$0} ${p.t}`; s.cfg.aaa.lines = s.cfg.aaa.lines.filter((x) => x !== ln); if (!s.no) s.cfg.aaa.lines.push(ln); }, { no: true });
  def(CONF, "radius server <n:word>", (s, p) => { if (s.no) { delete s.cfg.aaa.radius[p.n]; return; } s.cfg.aaa.radius[p.n] = s.cfg.aaa.radius[p.n] || { ip: null, auth: 1812, acct: 1813, key: null }; s.mode = "radius"; s.ctx = { server: p.n }; }, { no: true });
  def(CONF, "tacacs server <n:word>", (s, p) => { if (s.no) { delete s.cfg.aaa.tacacs[p.n]; return; } s.cfg.aaa.tacacs[p.n] = s.cfg.aaa.tacacs[p.n] || { ip: null, key: null }; s.mode = "tacacs"; s.ctx = { server: p.n }; }, { no: true });
  def("radius", "address ipv4 <ip:ip> auth-port <a:num> acct-port <b:num>", (s, p) => { Object.assign(s.cfg.aaa.radius[s.ctx.server], { ip: p.ip, auth: p.a, acct: p.b }); });
  def("radius", "address ipv4 <ip:ip>", (s, p) => { s.cfg.aaa.radius[s.ctx.server].ip = s.no ? null : p.ip; }, { no: true });
  def("radius tacacs", "key <k:rest>", (s, p) => { const t = s.mode === "radius" ? s.cfg.aaa.radius : s.cfg.aaa.tacacs; t[s.ctx.server].key = s.no ? null : iosPw(p.k); }, { no: true });
  def("tacacs", "address ipv4 <ip:ip>", (s, p) => { s.cfg.aaa.tacacs[s.ctx.server].ip = s.no ? null : p.ip; }, { no: true });

  // ------------------------------------------------------------------ interface configuration
  def(IF, "description <d:rest>", (s, p) => forIfs(s, (i) => (i.desc = s.no ? "" : p.d)), { no: true });
  def(IF, "description", (s) => forIfs(s, (i) => (i.desc = "")), { no: "only" });
  def(IF, "shutdown", (s) => forIfs(s, (i) => { i.shut = !s.no; if (s.no && i.err) { /* still err-disabled until shut, no shut */ } if (!s.no) i.wasShut = true; if (s.no && i.err && i.wasShut) { i.err = null; } }), { no: true });
  def(IF, "ip address <ip:ip> <mask:mask> secondary?", (s, p, out) => {
    const i = ifsOf(s)[0]; if (!i) return;
    if (i.sw) { out.line("% IP addresses may not be configured on L2 links.", "err"); out.hint = "This is a switch port. On a multilayer switch, use no switchport first, or put the address on an SVI such as interface vlan 10."; return; }
    if (s.no) { i.ip = null; i.mask = null; return; }
    const net = v4.net(p.ip, p.mask); if (p.ip === net && v4.len(p.mask) < 31) { out.line("Bad mask /" + v4.len(p.mask) + " for address " + v4.str(p.ip), "err"); return; }
    if (p.ip === v4.bcast(p.ip, p.mask) && v4.len(p.mask) < 31) { out.line("Bad mask /" + v4.len(p.mask) + " for address " + v4.str(p.ip), "err"); return; }
    const clash = s.lab && s.lab.eps(s.dev.name).find((e) => e.ifc !== i.name && e.ip != null && e.mask != null && v4.inNet(p.ip, e.ip, e.mask) && !/^Loopback/.test(e.ifc));
    if (clash) { out.line(`% ${v4.str(net)} overlaps with ${clash.ifc}`, "err"); return; }
    i.ip = p.ip; i.mask = p.mask; i.ipDhcp = false;
  }, { no: true });
  def(IF, "ip address", (s) => forIfs(s, (i) => { i.ip = null; i.mask = null; i.ipDhcp = false; }), { no: "only" });
  def(IF, "ip address dhcp", (s, p, out) => {
    const i = ifsOf(s)[0]; if (!i || i.sw) { out.line("% IP addresses may not be configured on L2 links.", "err"); return; }
    i.ipDhcp = !s.no; i.ip = null; i.mask = null; if (s.no) return;
    s.lab.touch(); const r = s.lab.dhcp(s.dev.name, { name: i.name, mac: i.mac });
    if (r.ok) { i.ip = r.ip; i.mask = r.mask; if (r.gw != null && !s.cfg.routes.some((x) => x.len === 0)) s.cfg.routes.push({ net: 0, mask: 0, len: 0, nh: r.gw, ifc: null, ad: 254, dhcp: true }); s.emit(s.dev.name, `%DHCP-6-ADDRESS_ASSIGN: Interface ${i.name} assigned DHCP address ${v4.str(r.ip)}, mask ${v4.str(r.mask)}, hostname ${s.cfg.hostname}`, out); }
  }, { no: true });
  def(IF, "ipv6 address <pfx:ip6pfx> eui-64", (s, p) => forIfs(s, (i) => { const a = v6.net(p.pfx.addr, p.pfx.len) | v6.eui64(i.mac); i.ip6 = i.ip6.filter((x) => x.addr !== a); if (!s.no) i.ip6.push({ addr: a, len: p.pfx.len, eui: true }); }), { no: true });
  def(IF, "ipv6 address <pfx:ip6pfx>", (s, p) => forIfs(s, (i) => { if (s.no) { i.ip6 = i.ip6.filter((x) => x.addr !== p.pfx.addr); return; } if (!i.ip6.some((x) => x.addr === p.pfx.addr)) i.ip6.push({ addr: p.pfx.addr, len: p.pfx.len }); }), { no: true });
  def(IF, "ipv6 address <ll:ip6> link-local", (s, p) => forIfs(s, (i) => { i.ip6ll = s.no ? null : p.ll; }), { no: true });
  def(IF, "ipv6 address autoconfig", (s) => forIfs(s, (i) => { i.ip6auto = !s.no; }), { no: true });
  def(IF, "ipv6 enable", (s) => forIfs(s, (i) => { i.ip6enable = !s.no; }), { no: true });
  def(IF, "ipv6 address", (s) => forIfs(s, (i) => { i.ip6 = []; }), { no: "only" });
  def(IF, "switchport", (s, p, out) => {
    if (s.cfg.kind === "router") { out.line("% Invalid input detected at '^' marker.", "err"); return; }
    forIfs(s, (i) => { if (/^(Vlan|Loopback)/.test(i.name)) return; i.sw = !s.no; if (s.no) { i.ip = null; } else { i.ip = null; i.mask = null; } });
  }, { no: true });
  def(IF, "switchport mode {access|trunk}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.mode = s.no ? "dynamic auto" : p.$0; }); }, { no: true });
  def(IF, "switchport mode dynamic {auto|desirable}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { if (i.psec.on) { out.line(`Command rejected: ${i.name} is a dynamic port when port security is enabled.`, "err"); return; } i.mode = "dynamic " + p.$0; }); });
  def(IF, "switchport mode", (s) => forIfs(s, (i) => { i.mode = "dynamic auto"; }), { no: "only" });
  def(IF, "switchport nonegotiate", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { if (!s.no && i.mode.startsWith("dynamic")) { out.line("Command rejected: Conflict between 'nonegotiate' and 'dynamic' status.", "err"); return; } i.nonego = !s.no; }); }, { no: true });
  def(IF, "switchport access vlan <v:num:1-4094>", (s, p, out) => { if (!needSw(s, out)) return; if (!s.no) ensureVlan(s, p.v, out); forIfs(s, (i) => { i.accessVlan = s.no ? 1 : p.v; }); }, { no: true });
  def(IF, "switchport access vlan", (s) => forIfs(s, (i) => { i.accessVlan = 1; }), { no: "only" });
  def(IF, "switchport voice vlan <v:num:1-4094>", (s, p, out) => { if (!needSw(s, out)) return; if (!s.no) ensureVlan(s, p.v, out); forIfs(s, (i) => { i.voiceVlan = s.no ? null : p.v; }); }, { no: true });
  def(IF, "switchport voice vlan", (s) => forIfs(s, (i) => { i.voiceVlan = null; }), { no: "only" });
  def(IF, "switchport trunk native vlan <v:num:1-4094>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.native = s.no ? 1 : p.v; }); }, { no: true });
  def(IF, "switchport trunk native vlan", (s) => forIfs(s, (i) => { i.native = 1; }), { no: "only" });
  def(IF, "switchport trunk encapsulation {dot1q|negotiate}", () => {}, { no: true });
  def(IF, "switchport trunk allowed vlan <v:vlist>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.allowed = s.no ? null : p.v.slice(); }); }, { no: true });
  def(IF, "switchport trunk allowed vlan add <v:vlist>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { if (i.allowed) i.allowed = [...new Set(i.allowed.concat(p.v))].sort((a, b) => a - b); }); });
  def(IF, "switchport trunk allowed vlan remove <v:vlist>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { const all = i.allowed || [...Array(4094)].map((_, k) => k + 1); i.allowed = all.filter((x) => !p.v.includes(x)); }); });
  def(IF, "switchport trunk allowed vlan except <v:vlist>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.allowed = [...Array(4094)].map((_, k) => k + 1).filter((x) => !p.v.includes(x)); }); });
  def(IF, "switchport trunk allowed vlan {all|none}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.allowed = p.$0 === "all" ? null : []; }); });
  def(IF, "switchport trunk allowed vlan", (s) => forIfs(s, (i) => { i.allowed = null; }), { no: "only" });
  def(IF, "switchport port-security", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { if (!s.no && i.mode.startsWith("dynamic")) { out.line(`Command rejected: ${i.name} is a dynamic port.`, "err"); out.hint = "Port security needs a static mode. Set switchport mode access first."; return; } i.psec.on = !s.no; if (s.no) { i.psec.macs = i.psec.macs.filter((m) => !m.sticky); if (i.err === "psecure-violation") i.err = null; } }); }, { no: true });
  def(IF, "switchport port-security maximum <n:num:1-8192>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.psec.max = s.no ? 1 : p.n; }); }, { no: true });
  def(IF, "switchport port-security violation {shutdown|restrict|protect}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.psec.violation = s.no ? "shutdown" : p.$0; }); }, { no: true });
  def(IF, "switchport port-security mac-address sticky", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.psec.sticky = !s.no; if (!s.no) learnSticky(s, i); else i.psec.macs = i.psec.macs.filter((m) => !m.sticky); }); }, { no: true });
  def(IF, "switchport port-security mac-address <mac:mac>", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.psec.macs = i.psec.macs.filter((m) => m.mac !== p.mac); if (!s.no) i.psec.macs.push({ mac: p.mac, sticky: false }); }); }, { no: true });
  function learnSticky(s, i) {
    const L = s.lab; if (!L) return; const peer = L.peer(s.dev.name, i.name); const pd = peer && L.devices[peer.dev];
    if (!pd || pd.engine === "ios") return; const nic = (pd.cfg.nics || []).find((n) => n.port === peer.port);
    if (nic && !i.psec.macs.some((m) => m.mac === nic.mac) && i.psec.macs.length < i.psec.max) i.psec.macs.push({ mac: nic.mac, sticky: true });
  }
  def(IF, "spanning-tree portfast", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.pf = !s.no; }); if (!s.no) { out.line("%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION", "warn"); const trunk = ifsOf(s).find((i) => i.mode === "trunk"); if (trunk) out.line(`%Portfast has been configured on ${trunk.name} but will only\n have effect when the interface is in a non-trunking mode.`, "warn"); } }, { no: true });
  def(IF, "spanning-tree portfast {edge|trunk|disable}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { if (p.$0 === "disable") i.pf = false; else if (p.$0 === "trunk") { i.pf = true; i.pfTrunk = !s.no; } else i.pf = !s.no; }); }, { no: true });
  def(IF, "spanning-tree bpduguard {enable|disable}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.bpduguard = s.no ? null : p.$0 === "enable"; }); }, { no: true });
  def(IF, "spanning-tree guard {root|loop|none}", (s, p, out) => { if (!needSw(s, out)) return; forIfs(s, (i) => { i.guard = s.no || p.$0 === "none" ? null : p.$0; }); }, { no: true });
  def(IF, "spanning-tree cost <c:num:1-200000000>", (s, p) => forIfs(s, (i) => { i.stpCost = s.no ? null : p.c; }), { no: true });
  def(IF, "spanning-tree port-priority <pr:num:0-240>", (s, p) => forIfs(s, (i) => { i.stpPrio = s.no ? 128 : p.pr; }), { no: true });
  def(IF, "channel-group <g:num:1-48> mode {active|passive|on|desirable|auto}", (s, p, out) => {
    if (s.no) { forIfs(s, (i) => { i.chan = null; }); return; }
    const C = s.cfg; const po = "Port-channel" + p.g; const members = ifsOf(s);
    const routed = members.some((i) => !i.sw);
    if (!C.ifs[po]) { out.line(`Creating a port-channel interface Port-channel ${p.g}`); const pi = newIf(s.dev, po, false); pi.sw = !routed; pi.shut = false; const f = members[0]; if (f && !routed) Object.assign(pi, { mode: f.mode, accessVlan: f.accessVlan, native: f.native, allowed: f.allowed ? f.allowed.slice() : null }); C.ifs[po] = pi; }
    forIfs(s, (i) => { i.chan = { group: p.g, mode: p.$0 }; });
  }, { no: true, kinds: ["switch", "l3switch"] });
  def(IF, "channel-group", (s) => forIfs(s, (i) => { i.chan = null; }), { no: "only" });
  def(IF, "channel-protocol {lacp|pagp}", () => {}, { no: true });
  def("subif", "encapsulation dot1Q <vid:num:1-4094> native?", (s, p, out) => {
    const i = ifsOf(s)[0]; if (s.no) { i.encap = null; return; }
    const parent = i.name.split(".")[0]; const clash = Object.values(s.cfg.ifs).find((x) => x !== i && x.name.startsWith(parent + ".") && x.encap && x.encap.vid === p.vid);
    if (clash) { out.line(`Configuration of multiple subinterfaces of the same main\ninterface with the same VID (${p.vid}) is not permitted.\nThis VID is already configured on ${clash.name}.`, "err"); return; }
    i.encap = { vid: p.vid, native: !!p._3 || p.native === "native" };
  }, { no: true });
  def(IF, "ip helper-address <ip:ip>", (s, p, out) => forIfs(s, (i) => { if (i.sw) { out.line("% Configure the helper address on the routed interface or SVI.", "err"); return; } i.helper = i.helper.filter((x) => x !== p.ip); if (!s.no) i.helper.push(p.ip); }), { no: true });
  def(IF, "ip nat {inside|outside}", (s, p) => forIfs(s, (i) => { i.natRole = s.no ? null : p.$0; }), { no: true });
  def(IF, "ip access-group <acl:word> {in|out}", (s, p) => forIfs(s, (i) => { if (p.$0 === "in") i.aclIn = s.no ? null : p.acl; else i.aclOut = s.no ? null : p.acl; }), { no: true });
  def(IF, "ip ospf <pid:num:1-65535> area <a:word>", (s, p) => forIfs(s, (i) => { if (s.no) { i.ospf.pid = null; i.ospf.area = null; return; } i.ospf.pid = p.pid; i.ospf.area = p.a; if (!s.cfg.ospf[p.pid]) s.cfg.ospf[p.pid] = { rid: null, ridLocked: null, networks: [], passive: new Set(), noPassive: new Set(), passiveDefault: false, defOrig: false, defAlways: false, refBw: 100 }; }), { no: true });
  def(IF, "ip ospf cost <c:num:1-65535>", (s, p) => forIfs(s, (i) => { i.ospf.cost = s.no ? null : p.c; }), { no: true });
  def(IF, "ip ospf priority <pr:num:0-255>", (s, p) => forIfs(s, (i) => { i.ospf.prio = s.no ? 1 : p.pr; }), { no: true });
  def(IF, "ip ospf network {point-to-point|broadcast}", (s, p) => forIfs(s, (i) => { i.ospf.net = s.no || p.$0 === "broadcast" ? null : "point-to-point"; }), { no: true });
  const helloReset = (i) => { const derived = i.ospf.dead === i.ospf.hello * 4; i.ospf.hello = 10; if (derived) i.ospf.dead = 40; };
  def(IF, "ip ospf hello-interval <n:num:1-65535>", (s, p) => forIfs(s, (i) => { if (s.no) return helloReset(i); const derived = i.ospf.dead === i.ospf.hello * 4; i.ospf.hello = p.n; if (derived) i.ospf.dead = p.n * 4; }), { no: true });
  def(IF, "ip ospf hello-interval", (s) => forIfs(s, helloReset), { no: "only" });
  def(IF, "ip ospf dead-interval <n:num:1-65535>", (s, p) => forIfs(s, (i) => { i.ospf.dead = s.no ? i.ospf.hello * 4 : p.n; }), { no: true });
  def(IF, "ip ospf dead-interval", (s) => forIfs(s, (i) => { i.ospf.dead = i.ospf.hello * 4; }), { no: "only" });
  def(IF, "ipv6 ospf <pid:num:1-65535> area <a:word>", (s, p) => forIfs(s, (i) => { i.ospf6 = s.no ? null : { pid: p.pid, area: p.a, cost: null }; }), { no: true });
  def(IF, "standby version {1|2}", (s, p) => forIfs(s, (i) => { i.hsrpVer = s.no ? 1 : +p.$0; }), { no: true });
  def(IF, "standby <g:num:0-4095> ip <ip:ip>", (s, p) => forIfs(s, (i) => { if (s.no) { delete i.hsrp[p.g]; return; } i.hsrp[p.g] = Object.assign({ prio: 100, preempt: false }, i.hsrp[p.g], { ip: p.ip }); }), { no: true });
  def(IF, "standby <g:num:0-4095> priority <pr:num:0-255>", (s, p) => forIfs(s, (i) => { const g = (i.hsrp[p.g] = i.hsrp[p.g] || { ip: null, prio: 100, preempt: false }); g.prio = s.no ? 100 : p.pr; }), { no: true });
  def(IF, "standby <g:num:0-4095> preempt", (s, p) => forIfs(s, (i) => { const g = (i.hsrp[p.g] = i.hsrp[p.g] || { ip: null, prio: 100, preempt: false }); g.preempt = !s.no; }), { no: true });
  def(IF, "vrrp <g:num:1-255> ip <ip:ip>", (s, p) => forIfs(s, (i) => { if (s.no) { delete i.vrrp[p.g]; return; } i.vrrp[p.g] = Object.assign({ prio: 100, preempt: true }, i.vrrp[p.g], { ip: p.ip }); }), { no: true });
  def(IF, "vrrp <g:num:1-255> priority <pr:num:1-254>", (s, p) => forIfs(s, (i) => { const g = (i.vrrp[p.g] = i.vrrp[p.g] || { ip: null, prio: 100, preempt: true }); g.prio = s.no ? 100 : p.pr; }), { no: true });
  def(IF, "vrrp <g:num:1-255> preempt", (s, p) => forIfs(s, (i) => { const g = (i.vrrp[p.g] = i.vrrp[p.g] || { ip: null, prio: 100, preempt: true }); g.preempt = !s.no; }), { no: true });
  def(IF, "speed {10|100|1000|auto}", (s, p) => forIfs(s, (i) => { i.speed = s.no ? "auto" : p.$0; }), { no: true });
  def(IF, "duplex {half|full|auto}", (s, p) => forIfs(s, (i) => { i.duplex = s.no ? "auto" : p.$0; }), { no: true });
  def(IF, "storm-control broadcast level <lv:rest>", (s, p) => forIfs(s, (i) => { i.storm = s.no ? null : { level: p.lv }; }), { no: true });
  def(IF, "storm-control action {shutdown|trap}", (s, p) => forIfs(s, (i) => { if (i.storm) i.storm.action = s.no ? null : p.$0; }), { no: true });
  def(IF, "ip dhcp snooping trust", (s) => forIfs(s, (i) => { i.snoopTrust = !s.no; }), { no: true });
  def(IF, "ip dhcp snooping limit rate <n:num:1-2048>", (s, p) => forIfs(s, (i) => { i.snoopRate = s.no ? null : p.n; }), { no: true });
  def(IF, "ip arp inspection trust", (s) => forIfs(s, (i) => { i.daiTrust = !s.no; }), { no: true });
  def(IF, "ipv6 nd raguard <r:rest>?", (s) => forIfs(s, (i) => { i.raguard = !s.no; }), { no: true });
  def(IF, "power inline {auto|never}", (s, p) => forIfs(s, (i) => { i.poe = s.no ? "auto" : p.$0; }), { no: true });
  def(IF, "cdp enable", (s) => forIfs(s, (i) => { i.cdp = !s.no; }), { no: true });
  def(IF, "lldp {transmit|receive}", (s, p) => forIfs(s, (i) => { if (p.$0 === "transmit") i.lldpTx = !s.no; else i.lldpRx = !s.no; }), { no: true });
  def(IF, "bandwidth <bw:num:1-100000000>", (s, p) => forIfs(s, (i) => { i.bw = s.no ? null : p.bw; }), { no: true });
  def(IF, "mtu <m:num:64-9216>", (s, p) => forIfs(s, (i) => { i.mtu = s.no ? 1500 : p.m; }), { no: true });
  def(IF, "negotiation auto", () => {}, { no: true });
  def(IF, "load-interval <n:num>", () => {}, { no: true });
  // line configuration
  const L_ = (s) => s.cfg.lines[s.ctx.line];
  def("line", "password <pw:rest>", (s, p) => { L_(s).password = s.no ? null : iosPw(p.pw); }, { no: true });
  def("line", "password", (s) => { L_(s).password = null; }, { no: "only" });
  def("line", "login", (s) => { const l = L_(s); l.login = !s.no; if (!s.no) l.loginLocal = false; else l.loginLocal = false; }, { no: true });
  def("line", "login local", (s) => { const l = L_(s); l.loginLocal = !s.no; if (!s.no) l.login = false; }, { no: true });
  def("line", "transport input <t:rest>", (s, p, out) => { if (s.ctx.line !== "vty") { out.line("% Invalid input detected at '^' marker.", "err"); return; } const w = p.t.toLowerCase().split(/\s+/); if (!w.every((x) => /^(ssh|telnet|all|none)$/.test(x))) { out.line("% Invalid input detected at '^' marker.", "err"); return; } L_(s).transport = s.no ? "ssh" : w.join(" "); }, { no: true });
  def("line", "exec-timeout <m:num:0-35791> <sec:num:0-2147483>?", (s, p) => { L_(s).execTimeout = s.no ? null : [p.m, p.sec || 0]; }, { no: true });
  def("line", "logging synchronous", (s) => { L_(s).logSync = !s.no; }, { no: true });
  def("line", "access-class <acl:word> in", (s, p) => { L_(s).accessClass = s.no ? null : p.acl; }, { no: true });
  def("line", "privilege level <n:num:0-15>", () => {}, { no: true });
  def("line", "history size <n:num:0-256>", () => {}, { no: true });
  def("line", "stopbits <n:num:1-2>", () => {});
  // vlan configuration
  def("vlan", "name <n:word>", (s, p, out) => { for (const v of s.ctx.vlans) s.cfg.vlans[v].name = s.no ? "VLAN" + String(v).padStart(4, "0") : p.n; }, { no: true });
  def("vlan", "state {active|suspend}", (s, p) => { for (const v of s.ctx.vlans) s.cfg.vlans[v].shut = p.$0 === "suspend"; });
  def("vlan", "shutdown", (s) => { for (const v of s.ctx.vlans) s.cfg.vlans[v].shut = !s.no; }, { no: true });
  // router ospf
  const P_ = (s) => (s.mode === "router6" ? s.cfg.ospf6 : s.cfg.ospf)[s.ctx.pid];
  def("router router6", "router-id <rid:ip>", (s, p, out) => {
    const P = P_(s); const old = P.ridLocked; P.rid = s.no ? null : p.rid;
    if (s.mode === "router" && old != null && old !== (P.rid ?? old)) out.line(`% OSPF: Reload or use "clear ip ospf process" command, for this to take effect`, "warn");
  }, { no: true });
  def("router", "network <net:ip> <wild:wild> area <a:word>", (s, p, out) => {
    const P = P_(s); const area = /^\d+$/.test(p.a) ? String(+p.a) : v4.parse(p.a) != null ? String(v4.parse(p.a)) : null;
    if (area == null) { out.line("% Invalid area ID", "err"); return; }
    if (s.no) { P.networks = P.networks.filter((n) => !(n.net === p.net && n.wild === p.wild)); return; }
    if (v4.len((~p.wild) >>> 0) == null) out.hint = "That looks like a subnet mask. OSPF network statements use wildcard masks: 0.0.0.255 for a /24, 0.0.0.3 for a /30.";
    if (!P.networks.some((n) => n.net === p.net && n.wild === p.wild)) P.networks.push({ net: p.net, wild: p.wild, area });
  }, { no: true });
  def("router router6", "passive-interface <ifc:iface>", (s, p) => { const P = P_(s); if (s.no) { P.passive.delete(p.ifc); if (P.passiveDefault) P.noPassive.add(p.ifc); } else { P.passive.add(p.ifc); P.noPassive.delete(p.ifc); } }, { no: true });
  def("router router6", "passive-interface default", (s) => { const P = P_(s); P.passiveDefault = !s.no; P.noPassive = new Set(); if (s.no) P.passive = new Set(); }, { no: true });
  def("router router6", "default-information originate always?", (s, p) => { const P = P_(s); P.defOrig = !s.no; P.defAlways = !s.no && !!p._3; }, { no: true });
  def("router", "auto-cost reference-bandwidth <bw:num:1-4294967>", (s, p, out) => { P_(s).refBw = s.no ? 100 : p.bw; out.line("% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.", "warn"); }, { no: true });
  def("router router6", "log-adjacency-changes detail?", () => {}, { no: true });
  def("router router6", "maximum-paths <n:num:1-32>", () => {}, { no: true });
  // DHCP pool
  const D_ = (s) => s.cfg.dhcp.pools[s.ctx.pool];
  def("dhcp", "network <net:ip> <mask:mask>", (s, p, out) => { const D = D_(s); if (s.no) { D.net = null; D.mask = null; return; } if (v4.net(p.net, p.mask) !== p.net) { out.line("% Invalid network: host bits must be zero", "err"); return; } D.net = p.net; D.mask = p.mask; }, { no: true });
  def("dhcp", "network <net:ip> <len:word>", (s, p, out) => { const m = /^\/(\d{1,2})$/.exec(p.len); if (!m) { out.line("% Invalid input detected at '^' marker.", "err"); return; } const D = D_(s); D.net = v4.net(p.net, v4.mask(+m[1])); D.mask = v4.mask(+m[1]); });
  def("dhcp", "default-router <a:ip> <b:ip>?", (s, p) => { D_(s).routers = s.no ? [] : [p.a, p.b].filter((x) => x != null); }, { no: true });
  def("dhcp", "dns-server <a:ip> <b:ip>?", (s, p) => { D_(s).dns = s.no ? [] : [p.a, p.b].filter((x) => x != null); }, { no: true });
  def("dhcp", "domain-name <d:word>", (s, p) => { D_(s).domain = s.no ? null : p.d; }, { no: true });
  def("dhcp", "lease <d:num:0-365> <hh:num:0-23>? <mm:num:0-59>?", (s, p) => { D_(s).lease = s.no ? [1, 0, 0] : [p.d, p.hh || 0, p.mm || 0]; }, { no: true });
  def("dhcp", "lease infinite", (s) => { D_(s).lease = "infinite"; });
  def("dhcp", "option <n:num> <t:rest>", () => {}, { no: true });

  // ------------------------------------------------------------------ running configuration text
  function runningConfig(d, onlyIf) {
    const C = d.cfg; const L = []; const push = (x) => L.push(x);
    const vstr = (x) => v4.str(x);
    const pw = (x) => C.spe ? `7 ${encode7(x)}` : x;
    const ifBlock = (i) => {
      push(`interface ${i.name}`);
      if (i.desc) push(` description ${i.desc}`);
      if (i.encap) push(` encapsulation dot1Q ${i.encap.vid}${i.encap.native ? " native" : ""}`);
      if (i.sw) {
        if (i.mode === "access") push(" switchport mode access");
        if (i.accessVlan !== 1) push(` switchport access vlan ${i.accessVlan}`);
        if (i.native !== 1) push(` switchport trunk native vlan ${i.native}`);
        if (i.allowed) push(` switchport trunk allowed vlan ${i.allowed.length ? fmtVlist(i.allowed) : "none"}`);
        if (i.mode === "trunk") push(" switchport mode trunk");
        if (i.mode === "dynamic desirable") push(" switchport mode dynamic desirable");
        if (i.voiceVlan) push(` switchport voice vlan ${i.voiceVlan}`);
        if (i.nonego) push(" switchport nonegotiate");
        if (i.psec.on || i.psec.macs.length || i.psec.max !== 1) {
          if (i.psec.max !== 1) push(` switchport port-security maximum ${i.psec.max}`);
          if (i.psec.violation !== "shutdown") push(` switchport port-security violation ${i.psec.violation}`);
          if (i.psec.sticky) push(" switchport port-security mac-address sticky");
          for (const m of i.psec.macs) push(` switchport port-security mac-address ${m.sticky ? "sticky " : ""}${m.mac}`);
          if (i.psec.on) push(" switchport port-security");
        }
      } else if (d.cfg.kind !== "router" && !/^(Vlan|Loopback)/.test(i.name) && !i.name.includes(".")) push(" no switchport");
      if (!i.sw) {
        if (i.ipDhcp) push(" ip address dhcp");
        else if (i.ip != null) push(` ip address ${vstr(i.ip)} ${vstr(i.mask)}`);
        else if (!/^Loopback/.test(i.name)) push(" no ip address");
        for (const h of i.helper) push(` ip helper-address ${vstr(h)}`);
        if (i.aclIn) push(` ip access-group ${i.aclIn} in`);
        if (i.aclOut) push(` ip access-group ${i.aclOut} out`);
        if (i.natRole) push(` ip nat ${i.natRole}`);
        if (i.ospf.pid != null) push(` ip ospf ${i.ospf.pid} area ${i.ospf.area}`);
        if (i.ospf.net) push(` ip ospf network ${i.ospf.net}`);
        if (i.ospf.cost) push(` ip ospf cost ${i.ospf.cost}`);
        if (i.ospf.prio !== 1) push(` ip ospf priority ${i.ospf.prio}`);
        if (i.ospf.hello !== 10) push(` ip ospf hello-interval ${i.ospf.hello}`);
        if (i.ospf.dead !== i.ospf.hello * 4) push(` ip ospf dead-interval ${i.ospf.dead}`);
        if (i.hsrpVer === 2) push(" standby version 2");
        for (const [g, x] of Object.entries(i.hsrp)) { if (x.ip != null) push(` standby ${g} ip ${vstr(x.ip)}`); if (x.prio !== 100) push(` standby ${g} priority ${x.prio}`); if (x.preempt) push(` standby ${g} preempt`); }
        for (const [g, x] of Object.entries(i.vrrp)) { if (x.ip != null) push(` vrrp ${g} ip ${vstr(x.ip)}`); if (x.prio !== 100) push(` vrrp ${g} priority ${x.prio}`); }
        if (i.ip6enable) push(" ipv6 enable");
        if (i.ip6ll) push(` ipv6 address ${v6.str(i.ip6ll)} link-local`);
        for (const a of i.ip6) push(` ipv6 address ${a.eui ? v6.str(v6.net(a.addr, a.len)) + "/" + a.len + " eui-64" : v6.str(a.addr) + "/" + a.len}`);
        if (i.ospf6) push(` ipv6 ospf ${i.ospf6.pid} area ${i.ospf6.area}`);
      }
      if (i.chan) push(` channel-group ${i.chan.group} mode ${i.chan.mode}`);
      if (i.speed !== "auto") push(` speed ${i.speed}`);
      if (i.duplex !== "auto") push(` duplex ${i.duplex}`);
      if (i.storm) push(` storm-control broadcast level ${i.storm.level}`);
      if (i.pf) push(i.pfTrunk ? " spanning-tree portfast trunk" : " spanning-tree portfast");
      if (i.bpduguard === true) push(" spanning-tree bpduguard enable");
      if (i.bpduguard === false) push(" spanning-tree bpduguard disable");
      if (i.guard) push(` spanning-tree guard ${i.guard}`);
      if (i.stpCost) push(` spanning-tree cost ${i.stpCost}`);
      if (i.snoopTrust) push(" ip dhcp snooping trust");
      if (i.snoopRate) push(` ip dhcp snooping limit rate ${i.snoopRate}`);
      if (i.daiTrust) push(" ip arp inspection trust");
      if (i.raguard) push(" ipv6 nd raguard");
      if (i.poe === "never") push(" power inline never");
      if (!i.cdp) push(" no cdp enable");
      if (i.bw) push(` bandwidth ${i.bw}`);
      if (i.mtu !== 1500) push(` mtu ${i.mtu}`);
      if (i.shut && !(d.cfg.kind !== "router" && i.name === "Vlan1" && i.ip == null)) push(" shutdown");
      if (d.cfg.kind === "router" && /Ethernet/.test(i.name) && !i.name.includes(".")) push(" negotiation auto");
      push("!");
    };
    if (onlyIf) { const i = C.ifs[onlyIf]; if (!i) return []; push("Building configuration..."); push(""); push(`Current configuration : ${180 + i.desc.length} bytes`); push("!"); ifBlock(i); push("end"); return L; }
    push("Building configuration..."); push("");
    const body = [];
    const B = (x) => body.push(x);
    B("!"); B("version 17.9"); B("service timestamps debug datetime msec"); B("service timestamps log datetime msec"); B(C.spe ? "service password-encryption" : "no service password-encryption"); if (!C.dhcp.service) B("no service dhcp");
    B("!"); B(`hostname ${C.hostname}`); B("!"); B("boot-start-marker"); B("boot-end-marker"); B("!");
    if (C.enable.secret) B(`enable secret 9 ${C.enable.secret}`); if (C.enable.password) B(`enable password ${pw(C.enable.password)}`);
    B("!"); B(C.aaa.newModel ? "aaa new-model" : "no aaa new-model");
    for (const [l, m] of Object.entries(C.aaa.login)) B(`aaa authentication login ${l} ${m.join(" ")}`);
    C.aaa.lines.forEach(B); B("!");
    if (C.kind !== "router") { if (C.vtp !== "server") B(`vtp mode ${C.vtp}`); }
    if (!C.domainLookup) B("no ip domain lookup");
    if (C.domain) B(`ip domain name ${C.domain}`);
    if (C.nameServers.length) B(`ip name-server ${C.nameServers.map(vstr).join(" ")}`);
    for (const [a, b] of C.dhcp.excluded) B(`ip dhcp excluded-address ${vstr(a)}${b !== a ? " " + vstr(b) : ""}`);
    for (const [n, P] of Object.entries(C.dhcp.pools)) { B("!"); B(`ip dhcp pool ${n}`); if (P.net != null) B(` network ${vstr(P.net)} ${vstr(P.mask)}`); if (P.routers.length) B(` default-router ${P.routers.map(vstr).join(" ")}`); if (P.dns.length) B(` dns-server ${P.dns.map(vstr).join(" ")}`); if (P.domain) B(` domain-name ${P.domain}`); if (P.lease === "infinite") B(" lease infinite"); else if (P.lease.join() !== "1,0,0") B(` lease ${P.lease.join(" ")}`); }
    if (C.snoop.enabled) B("ip dhcp snooping"); if (C.snoop.vlans.size) B(`ip dhcp snooping vlan ${fmtVlist([...C.snoop.vlans])}`); if (C.snoop.opt82 === false) B("no ip dhcp snooping information option");
    if (C.dai.vlans.size) B(`ip arp inspection vlan ${fmtVlist([...C.dai.vlans])}`);
    if (C.kind !== "router" && C.ipRouting) B("ip routing"); if (C.ipv6Routing) B("ipv6 unicast-routing");
    B("!"); if (C.kind !== "router") { B(`spanning-tree mode ${C.stp.mode}`); if (C.stp.pfDefault) B("spanning-tree portfast default"); if (C.stp.bpduguardDefault) B("spanning-tree portfast bpduguard default"); B("spanning-tree extend system-id"); for (const [v, pr] of Object.entries(C.stp.prio)) B(`spanning-tree vlan ${v} priority ${pr}`); B("!"); }
    for (const c of C.errRecovery.causes) B(`errdisable recovery cause ${c}`);
    for (const [u, x] of Object.entries(C.users)) B(`username ${u}${x.priv !== 1 ? " privilege " + x.priv : ""} ${x.secret ? "secret 9 " + x.secret : "password " + pw(x.password)}`);
    B("!");
    if (C.kind !== "router") for (const [v, x] of Object.entries(C.vlans)) { if (+v === 1 || x.unsup) continue; B(`vlan ${v}`); if (x.name !== "VLAN" + String(v).padStart(4, "0")) B(` name ${x.name}`); if (x.shut) B(" shutdown"); B("!"); }
    const order = Object.values(C.ifs).sort((a, b) => ifOrder(a.name) - ifOrder(b.name) || a.name.localeCompare(b.name, undefined, { numeric: true }));
    order.forEach((i) => ifBlock(i));
    for (const [pid, P] of Object.entries(C.ospf)) { B(`router ospf ${pid}`); if (P.rid != null) B(` router-id ${vstr(P.rid)}`); if (P.refBw !== 100) B(` auto-cost reference-bandwidth ${P.refBw}`); if (P.passiveDefault) B(" passive-interface default"); for (const x of P.noPassive) B(` no passive-interface ${x}`); for (const x of P.passive) B(` passive-interface ${x}`); for (const n of P.networks) B(` network ${vstr(n.net)} ${vstr(n.wild)} area ${n.area}`); if (P.defOrig) B(` default-information originate${P.defAlways ? " always" : ""}`); B("!"); }
    for (const [pid, P] of Object.entries(C.ospf6)) { B(`ipv6 router ospf ${pid}`); if (P.rid != null) B(` router-id ${vstr(P.rid)}`); if (P.passiveDefault) B(" passive-interface default"); for (const x of P.passive) B(` passive-interface ${x}`); if (P.defOrig) B(" default-information originate"); B("!"); }
    B("ip forward-protocol nd"); B(C.httpServer ? "ip http server" : "no ip http server"); if (C.httpsServer) B("ip http secure-server");
    if (C.sshVer) B(`ip ssh version ${C.sshVer}`); if (C.scpServer) B("ip scp server enable");
    for (const [n, P] of Object.entries(C.nat.pools)) B(`ip nat pool ${n} ${vstr(P.start)} ${vstr(P.end)} netmask ${vstr(P.mask)}`);
    for (const r of C.nat.rules) B(r.type === "static" ? `ip nat inside source static ${vstr(r.local)} ${vstr(r.global)}` : r.type === "overload" ? `ip nat inside source list ${r.acl} interface ${r.ifc} overload` : `ip nat inside source list ${r.acl} pool ${r.pool} overload`);
    if (C.defaultGateway != null) B(`ip default-gateway ${vstr(C.defaultGateway)}`);
    for (const r of C.routes) if (!r.dhcp) B(`ip route ${vstr(r.net)} ${vstr(r.mask)}${r.ifc ? " " + r.ifc : ""}${r.nh != null ? " " + vstr(r.nh) : ""}${r.ad !== 1 ? " " + r.ad : ""}`);
    for (const r of C.routes6) B(`ipv6 route ${v6.str(r.net)}/${r.len}${r.ifc ? " " + r.ifc : ""}${r.nh != null ? " " + v6.str(r.nh) : ""}${r.ad !== 1 ? " " + r.ad : ""}`);
    for (const [h, ip] of Object.entries(C.hosts)) B(`ip host ${h} ${vstr(ip)}`);
    if (C.ipDnsServer) B("ip dns server");
    B("!");
    for (const [id, a] of Object.entries(C.acls)) {
      if (!a.named) for (const e of a.entries) B(e.remark ? `access-list ${id} remark ${e.remark}` : `access-list ${id} ${aclText(a, e)}`);
      else { B(`ip access-list ${a.kind} ${id}`); for (const e of a.entries) B(e.remark ? ` ${e.seq} remark ${e.remark}` : ` ${e.seq} ${aclText(a, e)}`); }
    }
    B("!"); for (const h of C.logging.hosts) B(`logging host ${vstr(h)}`); if (C.logging.trap !== "informational") B(`logging trap ${C.logging.trap}`);
    for (const [c, x] of Object.entries(C.snmp.communities)) B(`snmp-server community ${c} ${x.mode}${x.acl ? " " + x.acl : ""}`); if (C.snmp.location) B(`snmp-server location ${C.snmp.location}`); if (C.snmp.contact) B(`snmp-server contact ${C.snmp.contact}`); C.snmp.lines.forEach(B);
    for (const [n, x] of Object.entries(C.aaa.radius)) { B("!"); B(`radius server ${n}`); if (x.ip != null) B(` address ipv4 ${vstr(x.ip)} auth-port ${x.auth} acct-port ${x.acct}`); if (x.key) B(` key ${C.spe ? "7 " + encode7(x.key) : x.key}`); }
    for (const [n, x] of Object.entries(C.aaa.tacacs)) { B("!"); B(`tacacs server ${n}`); if (x.ip != null) B(` address ipv4 ${vstr(x.ip)}`); if (x.key) B(` key ${C.spe ? "7 " + encode7(x.key) : x.key}`); }
    if (!C.cdp) B("no cdp run"); if (C.lldp) B("lldp run");
    B("!"); if (C.banner) { B("banner motd ^C"); B(C.banner); B("^C"); }
    B("!"); B("line con 0"); const con = C.lines.con; if (con.execTimeout) B(` exec-timeout ${con.execTimeout.join(" ")}`); if (con.password) B(` password ${pw(con.password)}`); if (con.logSync) B(" logging synchronous"); if (con.login) B(" login"); if (con.loginLocal) B(" login local"); B(" stopbits 1");
    const vty = C.lines.vty; B(`line vty 0 ${vty.last}`); if (vty.accessClass) B(` access-class ${vty.accessClass} in`); if (vty.execTimeout) B(` exec-timeout ${vty.execTimeout.join(" ")}`); if (vty.password) B(` password ${pw(vty.password)}`); if (vty.login) B(" login"); if (vty.loginLocal) B(" login local"); B(` transport input ${vty.transport}`);
    B("!"); for (const n of C.ntp.servers) B(`ntp server ${vstr(n)}`); if (C.ntp.master) B(`ntp master ${C.ntp.master}`);
    B("!"); B("end");
    const bytes = body.join("\n").length;
    push(`Current configuration : ${bytes} bytes`); body.forEach(push);
    return L;
  }
  const ifOrder = (n) => /^Loopback/.test(n) ? 0 : /^Port-channel/.test(n) ? 1 : /Ethernet/.test(n) ? 2 : /^Vlan/.test(n) ? 3 : 4;
  function encode7(x) { let s = "0822"; for (let i = 0; i < String(x).length; i++) s += ((String(x).charCodeAt(i) ^ (0x41 + i)) & 255).toString(16).toUpperCase().padStart(2, "0"); return s; }
  function aclText(a, e) {
    const ad = (ip, w) => ip == null ? "any" : w === 0 ? `host ${v4.str(ip)}` : `${v4.str(ip)} ${v4.str(w)}`;
    const pt = (op, v) => !op ? "" : op === "range" ? ` range ${v[0]} ${v[1]}` : ` ${op} ${portName(v[0])}`;
    if (a.kind === "standard") return `${e.action} ${ad(e.src, e.swild)}${e.log ? " log" : ""}`;
    return `${e.action} ${e.proto} ${ad(e.src, e.swild)}${pt(e.sop, e.sport)} ${ad(e.dst, e.dwild)}${pt(e.dop, e.dport)}${e.icmp ? " " + e.icmp : ""}${e.established ? " established" : ""}${e.log ? " log" : ""}`;
  }
  const portName = (n) => ({ 80: "www", 443: "443", 23: "telnet", 22: "22", 21: "ftp", 25: "smtp", 53: "domain", 123: "ntp", 161: "snmp", 67: "bootps", 68: "bootpc", 69: "tftp" }[n] || String(n));

  // ------------------------------------------------------------------ public API
  function configure(dev, lines) {
    const s = new Session(dev, { priv: true, quiet: true }); s.mode = "config"; const errs = [];
    for (const raw of [].concat(lines || [])) {
      const line = String(raw); if (!line.trim() || line.trim() === "!") continue;
      const r = s.exec(line.trim());
      if (r.lines.some((l) => l.c === "err")) errs.push(line + " -> " + r.lines.filter((l) => l.c === "err").map((l) => l.t).join(" "));
    }
    if (s.pending) s.pending = null;
    if (dev.lab) dev.lab.touch();
    if (errs.length) console.warn("preset errors on " + dev.name, errs);
    return errs;
  }
  CL.engines.ios = {
    create, Session, def, configure, runningConfig, vtyLoginCheck, ifState, shortIf, cdpIf, splitIf, resolveIf, fmtVlist, snap, unsnap, aclText, PLATFORM, LEVELS,
    save(dev) { dev.cfg.saved = snap(dev.cfg); },
    session: (dev, o) => new Session(dev, o)
  };
})();
