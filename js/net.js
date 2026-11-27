/* CustomTeQ Cert Lab: the simulated network shared by every lab.
   Devices own their configuration (Cisco IOS devices in d.cfg as built by ios.js, hosts as built by win.js and linux.js).
   This file turns those configurations into working behavior: which ports carry which VLANs, who can reach whom,
   routing tables (connected, static, OSPF), NAT, access lists, DHCP leases and DNS answers.
   It is a teaching model: faithful where the exams test behavior, simplified everywhere else. */
(function () {
  "use strict";
  const CL = window.CL;

  // ---------------------------------------------------------------- IPv4
  const v4 = {
    parse(s) {
      const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s || "").trim());
      if (!m) return null; const p = m.slice(1).map(Number); if (p.some((x) => x > 255)) return null;
      return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
    },
    str: (n) => n == null ? "" : [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."),
    mask: (len) => len <= 0 ? 0 : len >= 32 ? 0xffffffff : (0xffffffff << (32 - len)) >>> 0,
    len(mask) { if (mask == null) return null; let n = 0, seen0 = false; for (let i = 31; i >= 0; i--) { const b = (mask >>> i) & 1; if (b && seen0) return null; if (b) n++; else seen0 = true; } return n; },
    net: (ip, mask) => (ip & mask) >>> 0,
    bcast: (ip, mask) => ((ip & mask) | (~mask >>> 0)) >>> 0,
    inNet: (ip, net, mask) => ((ip & mask) >>> 0) === ((net & mask) >>> 0),
    wild: (ip, base, wild) => (((ip ^ base) & ~wild) >>> 0) === 0,
    classfulLen(ip) { const a = ip >>> 24; return a < 128 ? 8 : a < 192 ? 16 : 24; },
    isPrivate(ip) { return v4.inNet(ip, v4.parse("10.0.0.0"), v4.mask(8)) || v4.inNet(ip, v4.parse("172.16.0.0"), v4.mask(12)) || v4.inNet(ip, v4.parse("192.168.0.0"), v4.mask(16)); },
    cidr(s) { const m = /^([\d.]+)\/(\d{1,2})$/.exec(String(s).trim()); if (!m) return null; const ip = v4.parse(m[1]); const len = +m[2]; if (ip == null || len > 32) return null; return { ip, len, mask: v4.mask(len) }; }
  };

  // ---------------------------------------------------------------- IPv6 (BigInt)
  const B = (x) => BigInt(x);
  const v6 = {
    parse(s) {
      s = String(s || "").trim().toLowerCase(); if (!s || !/^[0-9a-f:.]+$/.test(s)) return null;
      const dbl = s.split("::"); if (dbl.length > 2) return null;
      const part = (x) => x ? x.split(":") : [];
      const head = part(dbl[0]), tail = dbl.length === 2 ? part(dbl[1]) : [];
      if (head.concat(tail).some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
      const fill = 8 - head.length - tail.length; if (dbl.length === 1 && fill !== 0) return null; if (fill < 0) return null;
      const groups = head.concat(Array(dbl.length === 2 ? fill : 0).fill("0"), tail);
      return groups.reduce((acc, g) => (acc << 16n) + B(parseInt(g, 16)), 0n);
    },
    str(n) {
      if (n == null) return "";
      const g = []; for (let i = 7; i >= 0; i--) g.push(Number((n >> B(i * 16)) & 0xffffn).toString(16));
      let best = -1, bl = 0;
      for (let i = 0; i < 8;) { if (g[i] === "0") { let j = i; while (j < 8 && g[j] === "0") j++; if (j - i > bl && j - i > 1) { best = i; bl = j - i; } i = j; } else i++; }
      if (best < 0) return g.join(":").toUpperCase();
      return (g.slice(0, best).join(":") + "::" + g.slice(best + bl).join(":")).toUpperCase();
    },
    mask: (len) => len <= 0 ? 0n : ((1n << 128n) - 1n) ^ ((1n << B(128 - len)) - 1n),
    net: (a, len) => a & v6.mask(len),
    inNet: (a, net, len) => (a & v6.mask(len)) === (net & v6.mask(len)),
    prefix(s) { const m = /^([0-9a-fA-F:]+)\/(\d{1,3})$/.exec(String(s).trim()); if (!m) return null; const a = v6.parse(m[1]); const len = +m[2]; if (a == null || len > 128) return null; return { addr: a, len }; },
    eui64(mac) { // mac "0050.7966.6800" style or with colons
      const hex = String(mac).replace(/[^0-9a-f]/gi, "").padStart(12, "0");
      const b = hex.match(/../g).map((x) => parseInt(x, 16)); b[0] ^= 2;
      const iid = [b[0], b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]];
      return iid.reduce((acc, x) => (acc << 8n) + B(x), 0n);
    },
    linkLocal: (mac) => (v6.parse("fe80::") | v6.eui64(mac)),
    isLinkLocal: (a) => (a >> 118n) === (0xfe80n >> 6n)
  };

  // ---------------------------------------------------------------- MAC helpers
  let macSeq = 0x10;
  const macFor = (seed) => { let h = 2166136261; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } const x = (h ^ (macSeq++ << 3)) >>> 0; const s = ("00" + "0c29" + (x.toString(16).padStart(8, "0"))).slice(0, 12); return `${s.slice(0, 4)}.${s.slice(4, 8)}.${s.slice(8, 12)}`; };
  const macColons = (m) => String(m).replace(/\./g, "").match(/../g).join(":").toUpperCase();
  const macDashes = (m) => String(m).replace(/\./g, "").match(/../g).join("-").toUpperCase();

  // ---------------------------------------------------------------- union find
  class UF { constructor() { this.p = new Map(); } find(x) { if (!this.p.has(x)) this.p.set(x, x); let r = x; while (this.p.get(r) !== r) r = this.p.get(r); let c = x; while (this.p.get(c) !== r) { const n = this.p.get(c); this.p.set(c, r); c = n; } return r; } union(a, b) { const ra = this.find(a), rb = this.find(b); if (ra !== rb) this.p.set(ra, rb); } }

  // ---------------------------------------------------------------- the lab
  class Lab {
    constructor(def) {
      this.def = def || {}; this.devices = {}; this.links = []; this.ver = 0; this.cache = null; this.watchers = [];
      this.public = Object.assign({ dns: {} }, def && def.publicNet);
      this.tenant = def && def.tenant ? JSON.parse(JSON.stringify(def.tenant)) : null;
    }
    add(dev) { this.devices[dev.name] = dev; dev.lab = this; return dev; }
    link(a, b) { this.links.push({ a, b }); this.touch(); }
    dev(name) { if (!name) return null; const k = Object.keys(this.devices).find((n) => n.toLowerCase() === String(name).toLowerCase()); return k ? this.devices[k] : null; }
    touch() { this.ver++; this.cache = null; this.watchers.forEach((fn) => { try { fn(); } catch (e) { console.warn(e); } }); }
    onChange(fn) { this.watchers.push(fn); }
    peer(devName, port) {
      for (const l of this.links) {
        if (l.a.dev === devName && l.a.port === port) return l.b;
        if (l.b.dev === devName && l.b.port === port) return l.a;
      }
      return null;
    }
    log(devName, msg) { const d = this.devices[devName]; if (!d) return; (d.console = d.console || []).push(msg); if (d.cfg && d.cfg.logging) { const b = d.cfg.logging.buffer; b.push(msg); if (b.length > 60) b.shift(); } this.watchers.forEach((fn) => { try { fn("log", devName); } catch {} }); }

    // ---------- link state ----------
    isIos(d) { return d && d.engine === "ios"; }
    portUp(d, port) {
      if (!d) return false;
      if (this.isIos(d)) { const i = d.cfg.ifs[port]; return !!i && !i.shut && !i.err; }
      if (d.engine === "cloud") return true;
      const nic = (d.cfg.nics || []).find((n) => n.port === port); return !!nic && !nic.disabled && !nic.unplugged;
    }
    linkUp(l) { return this.portUp(this.devices[l.a.dev], l.a.port) && this.portUp(this.devices[l.b.dev], l.b.port) && !l.cut; }
    // Speed and duplex after auto-negotiation. Returns {speed, duplex, mismatch}.
    negotiate(l) {
      const side = (e) => { const d = this.devices[e.dev]; const i = this.isIos(d) ? d.cfg.ifs[e.port] : null; return { speed: i ? i.speed : "auto", duplex: i ? i.duplex : "auto", max: i && /^Fa/.test(i.name) ? 100 : 1000 }; };
      const A = side(l.a), Bs = side(l.b);
      const speedOf = (x, y) => x.speed !== "auto" ? +x.speed : y.speed !== "auto" ? +y.speed : Math.min(x.max, y.max);
      const sa = speedOf(A, Bs), sb = speedOf(Bs, A);
      const bothAuto = A.duplex === "auto" && Bs.duplex === "auto" && A.speed === "auto" && Bs.speed === "auto";
      const dup = (x, y, sp) => x.duplex !== "auto" ? x.duplex : (bothAuto || (x.speed === "auto" && y.speed === "auto" && y.duplex === "auto")) ? "full" : (y.duplex !== "auto" || y.speed !== "auto") ? (sp >= 1000 ? "full" : "half") : "full";
      const da = dup(A, Bs, sa), db = dup(Bs, A, sb);
      return { a: { speed: sa, duplex: da }, b: { speed: sb, duplex: db }, speedMismatch: sa !== sb, mismatch: da !== db };
    }

    // ---------- layer 2 view of a switch port ----------
    // Returns { kind:"switch", mode, untagged, tagged:Set } or { kind:"routed" } or null for hosts.
    swPort(d, port, peerDev, peerPort) {
      const cfg = d.cfg; let i = cfg.ifs[port]; if (!i) return null;
      if (!i.sw) return { kind: "routed" };
      // EtherChannel members take their layer 2 settings from the port-channel
      const bundle = this.bundleState(d, port);
      if (bundle && bundle.state === "suspended") return { kind: "switch", mode: "suspended", untagged: null, tagged: new Set(), bundle };
      const po = bundle && bundle.state === "bundled" ? cfg.ifs["Port-channel" + i.chan.group] : null;
      const src = po || i;
      let peerMode = null, peerNonego = false;
      if (peerDev && this.isIos(peerDev)) {
        const pi = peerDev.cfg.ifs[peerPort];
        if (pi && pi.sw) { const pb = this.bundleState(peerDev, peerPort); const ps = pb && pb.state === "bundled" ? peerDev.cfg.ifs["Port-channel" + pi.chan.group] : pi; peerMode = ps.mode; peerNonego = ps.nonego; }
      }
      const mode = this.opMode(src.mode, src.nonego, peerMode, peerNonego);
      const exists = (v) => !!cfg.vlans[v] && !cfg.vlans[v].shut;
      if (mode === "access") {
        const tagged = new Set(); if (src.voiceVlan && exists(src.voiceVlan)) tagged.add(src.voiceVlan);
        return { kind: "switch", mode, untagged: exists(src.accessVlan) ? src.accessVlan : null, tagged, src, bundle };
      }
      const allowed = src.allowed ? new Set(src.allowed) : null;
      const tagged = new Set(Object.keys(cfg.vlans).map(Number).filter((v) => exists(v) && v !== src.native && v < 1002 && (!allowed || allowed.has(v))));
      const nativeOk = exists(src.native) && (!allowed || allowed.has(src.native));
      return { kind: "switch", mode: "trunk", untagged: nativeOk ? src.native : null, tagged, src, bundle };
    }
    opMode(mode, nonego, peerMode, peerNonego) {
      if (mode === "access") return "access";
      if (mode === "trunk") return "trunk";
      // dynamic auto or dynamic desirable: DTP needs a switch port peer that sends DTP
      if (!peerMode || peerNonego) return "access";
      if (mode === "dynamic desirable") return ["trunk", "dynamic desirable", "dynamic auto"].includes(peerMode) ? "trunk" : "access";
      return ["trunk", "dynamic desirable"].includes(peerMode) ? "trunk" : "access";
    }
    bundleState(d, port) {
      const i = d.cfg.ifs[port]; if (!i || !i.chan) return null;
      const peer = this.peer(d.name, port); const pd = peer && this.devices[peer.dev];
      const pi = pd && this.isIos(pd) ? pd.cfg.ifs[peer.port] : null;
      if (!peer || !this.linkUp({ a: { dev: d.name, port }, b: peer })) return { state: "down" };
      if (!pi || !pi.chan) return { state: i.chan.mode === "on" ? "bundled" : "suspended", why: "peer not in a channel" };
      const m1 = i.chan.mode, m2 = pi.chan.mode;
      const lacp = (m) => m === "active" || m === "passive", pagp = (m) => m === "desirable" || m === "auto";
      let ok = false;
      if (m1 === "on" && m2 === "on") ok = true;
      else if (lacp(m1) && lacp(m2)) ok = m1 === "active" || m2 === "active";
      else if (pagp(m1) && pagp(m2)) ok = m1 === "desirable" || m2 === "desirable";
      return ok ? { state: "bundled", proto: lacp(m1) ? "LACP" : pagp(m1) ? "PAgP" : "-" } : { state: "suspended", why: `${m1} and ${m2} do not form a channel` };
    }

    // ---------- the computed network (segments, endpoints, routing tables) ----------
    get net() { if (!this.cache) this.cache = this.compute(); return this.cache; }
    compute() {
      const uf = new UF(); const endpoints = []; const attach = {}; // attach[epKey] = {sw, port, vlan}
      const nodeSw = (d, v) => `${d}|v${v}`;
      const l2edges = []; // {a:{dev,port}, b:{dev,port}, vlans:Set}
      // 1) endpoints
      for (const d of Object.values(this.devices)) {
        if (this.isIos(d)) {
          for (const i of Object.values(d.cfg.ifs)) {
            if (i.sw) continue;
            const isSvi = /^Vlan/.test(i.name), isLo = /^Loopback/.test(i.name), isSub = i.name.includes(".");
            const node = isSvi ? nodeSw(d.name, +i.name.slice(4)) : `${d.name}|${i.name}`;
            const parent = isSub ? d.cfg.ifs[i.name.split(".")[0]] : null;
            let up = !i.shut && !i.err;
            if (isSub) up = up && parent && !parent.shut && this.portUp(d, parent.name) && !!i.encap;
            const ep = { dev: d.name, ifc: i.name, node, i, ip: i.ip, mask: i.mask, ip6: i.ip6 || [], ll6: null, mac: i.mac, up, routerIf: d.cfg.kind !== "switch" || !isSvi, svi: isSvi ? +i.name.slice(4) : null, lo: isLo, sub: isSub, phys: !isSvi && !isLo && !isSub };
            ep.ll6 = i.ip6ll || ((i.ip6 && i.ip6.length) || i.ip6enable ? v6.linkLocal(i.mac) : null);
            endpoints.push(ep);
          }
        } else if (d.engine === "cloud") {
          for (const p of d.cfg.ports) endpoints.push({ dev: d.name, ifc: p.port, node: `${d.name}|${p.port}`, ip: p.ip, mask: p.mask, ip6: [], mac: p.mac, up: true, cloud: true, phys: true });
        } else {
          for (const n of d.cfg.nics || []) endpoints.push({ dev: d.name, ifc: n.name, port: n.port, node: `${d.name}|${n.port}`, nic: n, ip: n.ip, mask: n.mask, ip6: n.ip6 || [], ll6: n.mac ? v6.linkLocal(n.mac) : null, mac: n.mac, up: !n.disabled && !n.unplugged && !(n.wifi && !n.wifi.connected), host: true, phys: true });
        }
      }
      // 2) links
      const bundles = [];
      for (const l of this.links) {
        const A = this.devices[l.a.dev], Bd = this.devices[l.b.dev]; if (!A || !Bd) continue;
        l.state = this.linkUp(l) ? "up" : "down";
        if (l.state !== "up") continue;
        const sa = this.isIos(A) ? this.swPort(A, l.a.port, Bd, l.b.port) : null;
        const sb = this.isIos(Bd) ? this.swPort(Bd, l.b.port, A, l.a.port) : null;
        if ((sa && sa.mode === "suspended") || (sb && sb.mode === "suspended")) { l.state = "suspended"; continue; }
        // Each side offers an untagged node and a map of tagged nodes.
        const side = (d, e, s) => {
          if (s && s.kind === "switch") {
            const tagged = new Map(); for (const v of s.tagged) tagged.set(v, nodeSw(d.name, v));
            return { untagged: s.untagged != null ? nodeSw(d.name, s.untagged) : null, uvlan: s.untagged, tagged, sw: true, s };
          }
          // routed port, host NIC or cloud: untagged is the port itself; router subinterfaces add tagged nodes
          const tagged = new Map(); let untagged = `${d.name}|${e.port}`;
          if (this.isIos(d)) {
            const main = d.cfg.ifs[e.port];
            if (main && main.chan) { const bs = this.bundleState(d, e.port); const po = d.cfg.ifs["Port-channel" + main.chan.group]; if (bs && bs.state === "bundled" && po && !po.sw) return { untagged: `${d.name}|${po.name}`, tagged, sw: false }; if (bs && bs.state !== "bundled") return { untagged: null, tagged, sw: false }; }
            for (const i of Object.values(d.cfg.ifs)) if (i.name.startsWith(e.port + ".") && i.encap) { if (i.encap.native) untagged = `${d.name}|${i.name}`; else tagged.set(i.encap.vid, `${d.name}|${i.name}`); }
          }
          return { untagged, tagged, sw: false };
        };
        const xa = side(A, l.a, sa), xb = side(Bd, l.b, sb);
        if (xa.untagged && xb.untagged) uf.union(xa.untagged, xb.untagged);
        for (const [v, node] of xa.tagged) if (xb.tagged.has(v)) uf.union(node, xb.tagged.get(v));
        // switch-to-switch edges per VLAN (for layer 2 paths, STP and MAC tables)
        if (xa.sw && xb.sw) {
          const vl = new Set(); for (const v of xa.tagged.keys()) if (xb.tagged.has(v)) vl.add(v);
          if (xa.uvlan != null && xa.uvlan === xb.uvlan) vl.add(xa.uvlan);
          l2edges.push({ a: l.a, b: l.b, vlans: vl, native: [xa.uvlan, xb.uvlan] });
          if (xa.uvlan != null && xb.uvlan != null && xa.uvlan !== xb.uvlan) l.nativeMismatch = [xa.uvlan, xb.uvlan]; else delete l.nativeMismatch;
        }
        // attachments of non-switch endpoints to a switch port
        const att = (sw, swEnd, other, otherEnd, sx, ox) => {
          if (!sx.sw || ox.sw) return;
          const pushAtt = (key, vlan) => { attach[key] = { sw: sw.name, port: swEnd.port, vlan }; };
          if (ox.untagged && sx.uvlan != null) pushAtt(ox.untagged, sx.uvlan);
          for (const [v, node] of ox.tagged) if (sx.tagged.has(v)) pushAtt(node, v);
        };
        att(A, l.a, Bd, l.b, xa, xb); att(Bd, l.b, A, l.a, xb, xa);
        if (sa && sa.bundle) bundles.push(sa.bundle);
      }
      // a physical interface is only up when its cable is plugged in and the other end is up too
      const linkOf = (dev, port) => this.links.find((l) => (l.a.dev === dev && l.a.port === port) || (l.b.dev === dev && l.b.port === port));
      for (const ep of endpoints) {
        if (ep.lo || ep.svi != null) continue;
        const port = ep.host ? ep.port : ep.sub ? ep.ifc.split(".")[0] : ep.ifc;
        if (/^Port-channel/.test(port)) { const d = this.devices[ep.dev]; const g = +port.slice(12); ep.up = ep.up && Object.values(d.cfg.ifs).some((m) => m.chan && m.chan.group === g && this.bundleState(d, m.name).state === "bundled"); continue; }
        const l = linkOf(ep.dev, port); ep.up = ep.up && !!l && l.state === "up";
      }
      for (const ep of endpoints) ep.seg = uf.find(ep.node), ep.att = attach[ep.node] || null;
      // SVI line protocol: up only when its VLAN has an up port forwarding it on that switch
      for (const ep of endpoints) if (ep.svi != null && ep.up) {
        const d = this.devices[ep.dev]; const vl = d.cfg.vlans[ep.svi];
        let active = !!vl && !vl.shut;
        if (active) active = this.links.some((l) => l.state === "up" && ((l.a.dev === d.name && this.portCarries(d, l.a.port, ep.svi, l)) || (l.b.dev === d.name && this.portCarries(d, l.b.port, ep.svi, l))));
        ep.up = active; ep.protoDown = !active;
      }
      // first hop redundancy (HSRP and VRRP): the active router answers for the virtual address
      const groups = {}; const fhrp = [];
      for (const ep of endpoints) if (ep.i && ep.up && ep.ip != null) {
        for (const [g, x] of Object.entries(ep.i.hsrp || {})) if (x.ip != null) (groups[`hsrp|${ep.seg}|${g}`] = groups[`hsrp|${ep.seg}|${g}`] || []).push({ ep, g: +g, x, kind: "hsrp" });
        for (const [g, x] of Object.entries(ep.i.vrrp || {})) if (x.ip != null) (groups[`vrrp|${ep.seg}|${g}`] = groups[`vrrp|${ep.seg}|${g}`] || []).push({ ep, g: +g, x, kind: "vrrp" });
      }
      this.fhrpActive = this.fhrpActive || {};
      for (const [key, mem] of Object.entries(groups)) {
        const sorted = mem.slice().sort((a, b) => b.x.prio - a.x.prio || b.ep.ip - a.ep.ip);
        let active = sorted[0]; const prev = this.fhrpActive[key]; const still = prev && mem.find((m) => m.ep.dev === prev);
        if (still && still !== active && !(active.x.preempt && active.x.prio > still.x.prio)) active = still;
        this.fhrpActive[key] = active.ep.dev;
        active.ep.vips = (active.ep.vips || []).concat([active.x.ip]);
        fhrp.push({ key, kind: mem[0].kind, group: mem[0].g, vip: active.x.ip, active, standby: sorted.find((m) => m !== active) || null, members: mem });
      }
      const N = { endpoints, l2edges, fhrp, ospf: null, ospf6: null, rib: {}, rib6: {} };
      this.cache = N;
      N.ospf = this.ospfCompute(N, 4); N.ospf6 = this.ospfCompute(N, 6);
      for (const d of Object.values(this.devices)) if (this.isIos(d) && this.routes(d)) { N.rib[d.name] = this.buildRib(d, N, 4); N.rib6[d.name] = this.buildRib(d, N, 6); }
      return N;
    }
    portCarries(d, port, vlan, l) {
      const peer = l.a.dev === d.name && l.a.port === port ? l.b : l.a;
      const s = this.swPort(d, port, this.devices[peer.dev], peer.port);
      return !!s && s.kind === "switch" && (s.untagged === vlan || s.tagged.has(vlan));
    }
    eps(devName) { return this.net.endpoints.filter((e) => e.dev === devName); }
    routes(d) { return this.isIos(d) && (d.cfg.kind === "router" || (d.cfg.kind === "l3switch" && d.cfg.ipRouting)); }

    // ---------- OSPF ----------
    ospfCompute(N, af) {
      const res = { routers: {}, adj: [], nbrs: {}, prefixes: [] };
      const procKey = af === 4 ? "ospf" : "ospf6";
      for (const d of Object.values(this.devices)) {
        if (!this.routes(d)) continue;
        if (af === 6 && !d.cfg.ipv6Routing) continue;
        const procs = d.cfg[procKey]; const pids = Object.keys(procs || {}); if (!pids.length) continue;
        const pid = pids[0]; const P = procs[pid];
        const eps = N.endpoints.filter((e) => e.dev === d.name && e.up);
        const ifs = [];
        for (const e of eps) {
          let area = null;
          if (af === 4) {
            if (e.ip == null) continue;
            if (e.i.ospf.pid != null && String(e.i.ospf.pid) === String(pid)) area = e.i.ospf.area;
            else { let best = -1; for (const n of P.networks) { if (v4.wild(e.ip, n.net, n.wild)) { const spec = v4.len((~n.wild) >>> 0) ?? 0; if (spec > best) { best = spec; area = n.area; } } } }
          } else {
            if (e.i.ospf6 && String(e.i.ospf6.pid) === String(pid)) area = e.i.ospf6.area;
            if (!e.ll6) area = null;
          }
          if (area == null) continue;
          const passive = (P.passiveDefault ? !P.noPassive.has(e.ifc) : P.passive.has(e.ifc)) || e.lo;
          const io = af === 4 ? e.i.ospf : (e.i.ospf6 || {});
          const ref = P.refBw || 100; const bw = e.i.bw || (/^Fa/.test(e.ifc) ? 100000 : /^(Gi|Te|Po|Vlan|Lo)/.test(e.ifc) ? (/^Te/.test(e.ifc) ? 10000000 : 1000000) : 1000000);
          const cost = io.cost || Math.max(1, Math.floor((ref * 1000) / bw));
          ifs.push({ e, area: String(area), passive, cost, prio: io.prio ?? 1, type: io.net || (e.lo ? "loopback" : "broadcast"), hello: io.hello || 10, dead: io.dead || 40 });
        }
        if (!ifs.length) continue;
        let rid = P.rid;
        if (rid == null && af === 4) { const lo = eps.filter((e) => e.lo && e.ip != null).map((e) => e.ip); const all = eps.filter((e) => e.ip != null).map((e) => e.ip); rid = lo.length ? Math.max(...lo) : all.length ? Math.max(...all) : null; }
        if (rid == null && af === 6) { const all = N.endpoints.filter((e) => e.dev === d.name && e.ip != null).map((e) => e.ip); rid = all.length ? Math.max(...all) : null; }
        if (rid == null) { res.routers[d.name] = { dev: d.name, pid, rid: null, ifs, error: af === 6 ? "OSPFv3 needs a router ID: configure router-id in ipv6 router ospf" : "No router ID" }; continue; }
        res.routers[d.name] = { dev: d.name, pid, rid, ifs, P };
      }
      // adjacencies per segment
      const bySeg = {};
      for (const r of Object.values(res.routers)) if (r.rid != null) for (const f of r.ifs) if (!f.passive && f.type !== "loopback") (bySeg[f.e.seg] = bySeg[f.e.seg] || []).push({ r, f });
      const issues = [];
      for (const [seg, list] of Object.entries(bySeg)) {
        const ok = [];
        for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
          const a = list[x], b = list[y]; if (a.r.dev === b.r.dev) continue;
          let why = null;
          if (a.f.area !== b.f.area) why = "area mismatch";
          else if (af === 4 && (a.f.e.mask !== b.f.e.mask || !v4.inNet(a.f.e.ip, b.f.e.ip, a.f.e.mask))) why = "subnet mismatch";
          else if (a.f.hello !== b.f.hello || a.f.dead !== b.f.dead) why = "hello or dead timer mismatch";
          else if (a.r.rid === b.r.rid) why = "duplicate router ID";
          else if ((a.f.type === "point-to-point") !== (b.f.type === "point-to-point")) why = "network type mismatch";
          if (why) { issues.push({ a: a.r.dev, b: b.r.dev, why, seg }); continue; }
          ok.push([a, b]);
        }
        // DR election on broadcast segments
        const members = [...new Set(ok.flat())];
        let dr = null, bdr = null;
        const bcast = members.filter((m) => m.f.type === "broadcast");
        if (bcast.length) {
          const cand = bcast.filter((m) => m.f.prio > 0).sort((p, q) => q.f.prio - p.f.prio || q.r.rid - p.r.rid);
          dr = cand[0] || null; bdr = cand[1] || null;
        }
        for (const m of members) m.role = m.f.type !== "broadcast" ? "p2p" : m === dr ? "DR" : m === bdr ? "BDR" : "DROTHER";
        for (const [a, b] of ok) {
          const full = a.role === "p2p" || b.role === "p2p" || ["DR", "BDR"].includes(a.role) || ["DR", "BDR"].includes(b.role);
          res.adj.push({ a, b, seg, full });
          const add = (me, other) => (res.nbrs[me.r.dev] = res.nbrs[me.r.dev] || []).push({ rid: other.r.rid, prio: other.f.prio, state: full ? "FULL" : "2WAY", role: other.role, addr: af === 4 ? other.f.e.ip : other.f.e.ll6, ifc: me.f.e.ifc, myRole: me.role, dead: other.f.dead });
          add(a, b); add(b, a);
        }
      }
      res.issues = issues;
      // shortest paths: graph of routers connected by any adjacency on a shared segment
      const G = {}; for (const r of Object.values(res.routers)) G[r.dev] = [];
      for (const { a, b } of res.adj) {
        G[a.r.dev].push({ to: b.r.dev, cost: a.f.cost, nh: af === 4 ? b.f.e.ip : b.f.e.ll6, ifc: a.f.e.ifc });
        G[b.r.dev].push({ to: a.r.dev, cost: b.f.cost, nh: af === 4 ? a.f.e.ip : a.f.e.ll6, ifc: b.f.e.ifc });
      }
      res.spf = {};
      for (const src of Object.keys(G)) {
        const dist = { [src]: 0 }, first = { [src]: [] }, done = new Set();
        while (true) {
          let u = null; for (const k of Object.keys(dist)) if (!done.has(k) && (u == null || dist[k] < dist[u])) u = k;
          if (u == null) break; done.add(u);
          for (const e of G[u]) {
            const nd = dist[u] + e.cost; const hop = u === src ? [{ nh: e.nh, ifc: e.ifc }] : first[u];
            if (dist[e.to] == null || nd < dist[e.to]) { dist[e.to] = nd; first[e.to] = hop.slice(); }
            else if (nd === dist[e.to]) for (const x of hop) if (!first[e.to].some((y) => y.ifc === x.ifc && y.nh === x.nh)) first[e.to].push(x);
          }
        }
        res.spf[src] = { dist, first };
      }
      // advertised prefixes
      for (const r of Object.values(res.routers)) {
        if (r.rid == null) continue;
        for (const f of r.ifs) {
          if (af === 4) { const len = f.e.lo && f.type !== "point-to-point" ? 32 : v4.len(f.e.mask); res.prefixes.push({ from: r.dev, net: v4.net(f.e.ip, v4.mask(len)), len, cost: f.cost, area: f.area }); }
          else for (const a of f.e.ip6) if (!v6.isLinkLocal(a.addr)) res.prefixes.push({ from: r.dev, net: v6.net(a.addr, a.len), len: a.len, cost: f.cost, area: f.area });
        }
        if (r.P && r.P.defOrig) res.prefixes.push({ from: r.dev, net: af === 4 ? 0 : 0n, len: 0, cost: 1, ext: true, always: r.P.defAlways });
      }
      return res;
    }

    // ---------- routing table ----------
    buildRib(d, N, af) {
      const rib = [];
      const eps = N.endpoints.filter((e) => e.dev === d.name && e.up);
      if (af === 4) {
        for (const e of eps) if (e.ip != null && e.mask != null) {
          rib.push({ code: "C", net: v4.net(e.ip, e.mask), len: v4.len(e.mask), ad: 0, metric: 0, ifc: e.ifc });
          rib.push({ code: "L", net: e.ip, len: 32, ad: 0, metric: 0, ifc: e.ifc });
        }
      } else if (d.cfg.ipv6Routing || true) {
        for (const e of eps) for (const a of e.ip6) {
          rib.push({ code: "C", net: v6.net(a.addr, a.len), len: a.len, ad: 0, metric: 0, ifc: e.ifc });
          rib.push({ code: "L", net: a.addr, len: 128, ad: 0, metric: 0, ifc: e.ifc });
        }
      }
      const connected = rib.slice();
      const lookupIn = (table, dst) => { let best = null; for (const r of table) if ((af === 4 ? v4.inNet(dst, r.net, v4.mask(r.len)) : v6.inNet(dst, r.net, r.len)) && (!best || r.len > best.len)) best = r; return best; };
      // static routes (resolved against connected and other statics, one level of recursion)
      const statics = (af === 4 ? d.cfg.routes : d.cfg.routes6) || [];
      const cand = [];
      for (const s of statics) {
        if (s.ifc) { const e = eps.find((x) => x.ifc === s.ifc); if (!e) continue; cand.push({ code: s.len === 0 ? "S*" : "S", net: s.net, len: s.len, ad: s.ad || 1, metric: 0, ifc: s.ifc, nh: s.nh ?? null }); continue; }
        let r = lookupIn(connected, s.nh); if (!r) { const viaStatic = statics.find((t) => t !== s && t.nh != null && (af === 4 ? v4.inNet(s.nh, t.net, v4.mask(t.len)) : v6.inNet(s.nh, t.net, t.len)) && lookupIn(connected, t.nh)); if (viaStatic) r = lookupIn(connected, viaStatic.nh); }
        if (!r) continue;
        cand.push({ code: s.len === 0 ? "S*" : "S", net: s.net, len: s.len, ad: s.ad || 1, metric: 0, nh: s.nh, ifc: r.ifc });
      }
      // OSPF
      const O = af === 4 ? N.ospf : N.ospf6;
      const me = O.routers[d.name];
      if (me && me.rid != null && O.spf[d.name]) {
        const sp = O.spf[d.name]; const mine = new Set(connected.filter((r) => r.code === "C").map((r) => (af === 4 ? r.net : r.net.toString()) + "/" + r.len));
        const best = {};
        for (const p of O.prefixes) {
          if (p.from === d.name) continue; if (sp.dist[p.from] == null || !sp.first[p.from].length) continue;
          const key = (af === 4 ? p.net : p.net.toString()) + "/" + p.len; if (mine.has(key)) continue;
          if (p.ext && !p.always) { const st = (af === 4 ? this.devices[p.from].cfg.routes : this.devices[p.from].cfg.routes6).some((r) => r.len === 0); if (!st) continue; }
          const metric = p.ext ? 1 : sp.dist[p.from] + p.cost; const fwd = p.ext ? sp.dist[p.from] : metric;
          if (!best[key] || fwd < best[key].fwd) best[key] = { p, metric, fwd, hops: sp.first[p.from] };
          else if (fwd === best[key].fwd) for (const x of sp.first[p.from]) if (!best[key].hops.some((y) => y.ifc === x.ifc)) best[key].hops = best[key].hops.concat([x]);
        }
        for (const b of Object.values(best)) for (const hop of b.hops) cand.push({ code: b.p.ext ? "O*E2" : "O", net: b.p.net, len: b.p.len, ad: 110, metric: b.metric, nh: hop.nh, ifc: hop.ifc, age: "00:0" + (2 + (b.metric % 7)) + ":1" + (b.metric % 10) });
      }
      // best administrative distance per prefix
      const byKey = {};
      for (const c of cand) { const k = String(c.net) + "/" + c.len; if (!byKey[k] || c.ad < byKey[k][0].ad) byKey[k] = [c]; else if (c.ad === byKey[k][0].ad && c.code === byKey[k][0].code) byKey[k].push(c); }
      for (const k of Object.keys(byKey)) { const cKey = connected.some((r) => String(r.net) + "/" + r.len === k); if (!cKey) rib.push(...byKey[k]); }
      return rib;
    }
    lookup(devName, dst, af) {
      af = af || 4; const d = this.devices[devName]; const N = this.net;
      if (this.routes(d)) {
        const rib = (af === 4 ? N.rib : N.rib6)[devName] || [];
        let best = null; for (const r of rib) if ((af === 4 ? v4.inNet(dst, r.net, v4.mask(r.len)) : v6.inNet(dst, r.net, r.len)) && (!best || r.len > best.len)) best = r;
        if (!best) return null;
        const ep = N.endpoints.find((e) => e.dev === devName && e.ifc === best.ifc);
        return { route: best, ep, nh: best.nh != null ? best.nh : dst };
      }
      // hosts, layer 2 switches and layer 3 switches without ip routing: connected subnet or default gateway
      const eps = N.endpoints.filter((e) => e.dev === devName && e.up);
      if (af === 4) {
        for (const e of eps) if (e.ip != null && e.mask != null && v4.inNet(dst, e.ip, e.mask)) return { ep: e, nh: dst, connected: true };
        const gw = this.gatewayOf(d); if (gw == null) return null;
        const e = eps.find((x) => x.ip != null && v4.inNet(gw, x.ip, x.mask)); if (!e) return null;
        return { ep: e, nh: gw, viaGw: true };
      }
      for (const e of eps) for (const a of e.ip6) if (v6.inNet(dst, a.addr, a.len)) return { ep: e, nh: dst, connected: true };
      if (v6.isLinkLocal(dst)) { const e = eps.find((x) => x.ll6); return e ? { ep: e, nh: dst, connected: true } : null; }
      const gw6 = this.gateway6Of(d); if (!gw6) return null;
      const e = eps.find((x) => x.ll6 || x.ip6.length); return e ? { ep: e, nh: gw6, viaGw: true } : null;
    }
    gatewayOf(d) {
      if (this.isIos(d)) return d.cfg.defaultGateway ?? null;
      const n = (d.cfg.nics || []).find((x) => x.gw != null && !x.disabled); return n ? n.gw : null;
    }
    gateway6Of(d) {
      if (this.isIos(d)) return null;
      const n = (d.cfg.nics || []).find((x) => x.gw6 != null); if (n) return n.gw6;
      // SLAAC: learn the router's link-local address from router advertisements on the segment
      const N = this.net; const me = N.endpoints.find((e) => e.dev === d.name && e.up);
      if (!me) return null;
      const rtr = N.endpoints.find((e) => e.seg === me.seg && e.routerIf && e.up && e.ll6 && this.devices[e.dev].cfg && this.devices[e.dev].cfg.ipv6Routing && e.ip6.some((a) => a.len === 64));
      return rtr ? rtr.ll6 : null;
    }
    // SLAAC addresses a host would build from router advertisements on its segment
    slaac(d, nic) {
      const N = this.net; const me = N.endpoints.find((e) => e.dev === d.name && e.ifc === nic.name); if (!me || !me.up) return [];
      const out = [];
      for (const e of N.endpoints) if (e.seg === me.seg && e.routerIf && e.up && this.devices[e.dev].cfg.ipv6Routing) for (const a of e.ip6) if (a.len === 64 && !v6.isLinkLocal(a.addr)) out.push({ addr: v6.net(a.addr, 64) | v6.eui64(nic.mac), len: 64, slaac: true });
      return out;
    }

    // ---------- access lists ----------
    aclCheck(d, name, pkt) {
      if (!name || !this.isIos(d)) return true;
      const acl = d.cfg.acls[name]; if (!acl) return true; // an undefined list permits everything, as in IOS
      for (const e of acl.entries) {
        if (e.remark) continue;
        if (!this.aclMatch(acl, e, pkt)) continue;
        e.hits = (e.hits || 0) + 1; return e.action === "permit";
      }
      return false;
    }
    aclMatch(acl, e, p) {
      const addr = (ip, base, wild) => base == null || v4.wild(ip, base, wild);
      if (acl.kind === "standard") return addr(p.src, e.src, e.swild);
      if (e.proto !== "ip" && e.proto !== p.proto) return false;
      if (!addr(p.src, e.src, e.swild) || !addr(p.dst, e.dst, e.dwild)) return false;
      const portOk = (op, val, port) => { if (!op) return true; if (port == null) return false; if (op === "eq") return port === val[0]; if (op === "neq") return port !== val[0]; if (op === "gt") return port > val[0]; if (op === "lt") return port < val[0]; if (op === "range") return port >= val[0] && port <= val[1]; return true; };
      if (p.proto === "tcp" || p.proto === "udp") { if (!portOk(e.sop, e.sport, p.sport) || !portOk(e.dop, e.dport, p.dport)) return false; if (e.established && !p.reply) return false; }
      if (p.proto === "icmp" && e.icmp) { if (e.icmp === "echo" && p.icmp !== "echo") return false; if (e.icmp === "echo-reply" && p.icmp !== "echo-reply") return false; }
      return true;
    }

    // ---------- forwarding a packet ----------
    // Returns { ok, reason, at, hops, final, natted }
    forward(fromDev, pkt, opts) {
      opts = opts || {}; const N = this.net; const af = pkt.af || 4; const hops = [];
      let cur = fromDev, inEp = null, ttl = opts.ttl || 30, natted = null;
      const ownIp = (ep, ip) => af === 4 ? ep.ip === ip || (ep.vips || []).includes(ip) : ep.ip6.some((a) => a.addr === ip) || ep.ll6 === ip;
      for (let guard = 0; guard < 64; guard++) {
        const d = this.devices[cur];
        // arrived?
        const mine = N.endpoints.find((e) => e.dev === cur && e.up && ownIp(e, pkt.dst));
        if (mine) {
          // NAT on the way back in: the router owns the global address, translate it to the inside host
          const tr = d.engine === "ios" && af === 4 ? (d.cfg.nat.translations || []).find((t) => t.global === pkt.dst && t.outside === pkt.src && (t.proto === pkt.proto || t.static)) : null;
          const st = d.engine === "ios" && af === 4 && !tr ? d.cfg.nat.rules.find((r) => r.type === "static" && r.global === pkt.dst) : null;
          if (tr || st) { pkt = Object.assign({}, pkt, { dst: tr ? tr.local : st.local }); natted = natted || { back: true }; inEp = mine; continue; }
          return { ok: true, at: cur, ep: mine, hops, natted, pkt };
        }
        if (d.engine === "cloud") {
          const hosted = (d.cfg.hosted || []).find((x) => x.ip === pkt.dst);
          if (hosted) { if (cur !== fromDev) hops.push({ dev: cur, ip: pkt.dst }); return { ok: true, at: cur, hosted, hops, natted, pkt }; }
          if (af === 4 && v4.isPrivate(pkt.dst)) return { ok: false, reason: "unroutable", at: cur, hops };
        }
        if (--ttl <= 0) return { ok: false, reason: "ttl", at: cur, hops };
        const r = d.engine === "cloud" ? this.cloudLookup(d, pkt.dst) : this.lookup(cur, pkt.dst, af);
        if (!r || !r.ep) return { ok: false, reason: "no-route", at: cur, hops };
        const out = r.ep;
        if (!out.up) return { ok: false, reason: "down", at: cur, hops };
        if (inEp && !this.routes(d) && d.engine !== "cloud") return { ok: false, reason: "not-a-router", at: cur, hops };
        // outbound access list and NAT
        if (d.engine === "ios" && af === 4) {
          if (!this.aclCheck(d, out.i.aclOut, pkt)) return { ok: false, reason: "acl", at: cur, acl: out.i.aclOut, dir: "out", ifc: out.ifc, hops };
          if (out.i.natRole === "outside" && inEp && inEp.i && inEp.i.natRole === "inside") {
            const g = this.natOut(d, pkt, out); if (g) { natted = { local: pkt.src, global: g }; pkt = Object.assign({}, pkt, { src: g }); }
          }
        }
        // next hop on the same segment (ARP or neighbor discovery)
        const nh = r.nh;
        const peer = N.endpoints.find((e) => e.seg === out.seg && e.up && e !== out && (af === 4 ? (e.ip === nh || (e.vips || []).includes(nh)) : (e.ip6.some((a) => a.addr === nh) || e.ll6 === nh)));
        if (!peer) return { ok: false, reason: "arp", at: cur, nh, ifc: out.ifc, hops };
        if (!this.daiOk(out) || !this.daiOk(peer)) return { ok: false, reason: "dai", at: cur, hops };
        const pd = this.devices[peer.dev];
        if (pd.engine === "ios" && af === 4 && !this.aclCheck(pd, peer.i.aclIn, pkt)) return { ok: false, reason: "acl", at: peer.dev, acl: peer.i.aclIn, dir: "in", ifc: peer.ifc, hops: hops.concat([{ dev: peer.dev, ip: af === 4 ? peer.ip : nh }]) };
        hops.push({ dev: peer.dev, ip: af === 4 ? (peer.ip) : nh, ifc: peer.ifc });
        cur = peer.dev; inEp = peer;
      }
      return { ok: false, reason: "loop", at: cur, hops };
    }
    cloudLookup(d, dst) {
      // the internet: forward to the customer if the destination is on a customer link or routed prefix
      const N = this.net;
      for (const p of d.cfg.ports) {
        const ep = N.endpoints.find((e) => e.dev === d.name && e.ifc === p.port);
        if (p.ip != null && v4.inNet(dst, p.ip, p.mask)) return { ep, nh: dst };
        if (p.routes) for (const r of p.routes) if (v4.inNet(dst, r.net, r.mask)) return { ep, nh: r.nh };
      }
      return null;
    }
    daiOk(ep) {
      if (!ep.att || ep.ip == null) return true;
      const sw = this.devices[ep.att.sw]; if (!sw || !sw.cfg.dai || !sw.cfg.dai.vlans.has(ep.att.vlan)) return true;
      const port = sw.cfg.ifs[ep.att.port]; if (port && port.daiTrust) return true;
      return (sw.cfg.snoop.bindings || []).some((b) => b.ip === ep.ip && b.mac === ep.mac);
    }
    natOut(d, pkt, outEp) {
      for (const r of d.cfg.nat.rules) {
        if (r.type === "static") { if (r.local === pkt.src) { return r.global; } continue; }
        if (!this.aclCheck(d, r.acl, { src: pkt.src, dst: pkt.dst, proto: pkt.proto })) continue;
        let g = null;
        if (r.type === "overload" && r.ifc) { const e = this.eps(d.name).find((x) => x.ifc === r.ifc); g = e ? e.ip : null; }
        else if (r.pool) { const pool = d.cfg.nat.pools[r.pool]; if (pool) g = pool.start; }
        if (g == null) continue;
        const icmp = pkt.proto === "icmp"; const tr = d.cfg.nat.translations;
        const id = icmp ? 1 + (pkt.src % 9) : pkt.sport || 1;
        const port = icmp ? id : 1024 + tr.filter((t) => t.proto !== "icmp").length;
        const ex = tr.find((t) => t.local === pkt.src && t.outside === pkt.dst && t.proto === pkt.proto);
        if (!ex) { tr.push({ proto: pkt.proto, local: pkt.src, global: g, outside: pkt.dst, lport: id, gport: r.type === "overload" ? port : id, dport: icmp ? id : pkt.dport || 0 }); if (tr.length > 40) tr.shift(); }
        return g;
      }
      return null;
    }

    // A full exchange: request then reply. proto "icmp" (ping), "tcp" or "udp" with dport.
    flow(fromDev, dst, o) {
      o = o || {}; const af = typeof dst === "bigint" ? 6 : 4; const N = this.net;
      const d = this.devices[fromDev];
      const r0 = d.engine === "cloud" ? this.cloudLookup(d, dst) : this.lookup(fromDev, dst, af);
      const selfHit = N.endpoints.find((e) => e.dev === fromDev && e.up && (af === 4 ? e.ip === dst : e.ip6.some((a) => a.addr === dst)));
      if (selfHit) return { ok: true, self: true, src: dst, at: fromDev, hops: [] };
      if (!r0 || !r0.ep) return { ok: false, reason: "no-route", at: fromDev, hops: [] };
      let src = o.src != null ? o.src : af === 4 ? r0.ep.ip : (r0.ep.ip6.find((a) => !v6.isLinkLocal(a.addr)) || {}).addr || r0.ep.ll6;
      if (src == null) return { ok: false, reason: "no-source", at: fromDev, hops: [] };
      const proto = o.proto || "icmp"; const sport = 49152 + Math.floor(Math.random() * 1000);
      const req = this.forward(fromDev, { af, src, dst, proto, dport: o.dport, sport, icmp: "echo" });
      if (!req.ok) return Object.assign({ src }, req);
      const target = req.at; const td = this.devices[target];
      // services and host firewall at the destination
      if (proto === "icmp") { if (!this.allowsPing(td, req)) return { ok: false, reason: "filtered", at: target, src, hops: req.hops }; }
      else if (!this.listens(td, proto, o.dport, req)) return { ok: false, reason: "refused", at: target, src, hops: req.hops };
      const back = this.forward(target, { af, src: req.pkt.dst, dst: req.pkt.src, proto, sport: o.dport, dport: sport, icmp: "echo-reply", reply: true });
      if (!back.ok) return Object.assign({ src, replyFail: true }, back);
      return { ok: true, src, at: target, hops: req.hops, natted: req.natted, ttl: 64 - req.hops.length, hosted: req.hosted };
    }
    // Traceroute: the forward path, where each hop answers only if it can route its reply back to the source.
    // Returns { ok, hops:[{ip, dev, answers, flag}] }; flag "N" (no route onward) or "X" (filtered) ends the trace.
    trace(fromDev, dst) {
      const af = typeof dst === "bigint" ? 6 : 4; const d = this.devices[fromDev];
      const fl = this.flow(fromDev, dst, { proto: "icmp" });
      if (fl.self) return { ok: true, hops: [] };
      const r0 = d.engine === "cloud" ? this.cloudLookup(d, dst) : this.lookup(fromDev, dst, af);
      if (!r0 || !r0.ep) return { ok: false, hops: [], reason: "no-route" };
      const src = af === 4 ? r0.ep.ip : (r0.ep.ip6.find((a) => !v6.isLinkLocal(a.addr)) || {}).addr || r0.ep.ll6;
      if (src == null) return { ok: false, hops: [], reason: "no-source" };
      const req = this.forward(fromDev, { af, src, dst, proto: "icmp", icmp: "echo" });
      const hops = (req.hops || []).map((h, i, all) => {
        const last = i === all.length - 1;
        if (last && req.ok) return { ip: h.ip, dev: h.dev, answers: !!fl.ok };
        const back = this.forward(h.dev, { af, src: h.ip, dst: src, proto: "icmp", icmp: "echo-reply", reply: true });
        const flag = last && !req.ok ? (req.reason === "no-route" ? "N" : req.reason === "acl" ? "X" : null) : null;
        return { ip: h.ip, dev: h.dev, answers: !!back.ok, flag: back.ok ? flag : null };
      });
      return { ok: !!fl.ok, hops, reason: fl.ok ? null : req.ok ? "reply" : req.reason };
    }
    allowsPing(d, req) {
      if (!d) return false; if (d.engine === "cloud") return !req.hosted || req.hosted.ping !== false;
      if (d.engine === "ios") return true;
      const fw = d.cfg.firewall; if (!fw || !fw.enabled) return true;
      return !!fw.icmp;
    }
    listens(d, proto, port, req) {
      if (!d) return false;
      if (d.engine === "cloud") return !!(req.hosted && (req.hosted[proto] || []).includes(port));
      if (d.engine === "ios") {
        if (proto === "tcp" && port === 22) return d.cfg.rsa > 0 && /ssh|all/.test(d.cfg.lines.vty.transport);
        if (proto === "tcp" && port === 23) return /telnet|all/.test(d.cfg.lines.vty.transport) && (d.cfg.lines.vty.login || d.cfg.lines.vty.loginLocal || d.cfg.aaa.newModel);
        if (proto === "udp" && port === 67) return Object.keys(d.cfg.dhcp.pools).length > 0;
        if (proto === "udp" && port === 123) return d.cfg.ntp.master != null;
        if (proto === "udp" && port === 53) return !!d.cfg.ipDnsServer;
        if (proto === "tcp" && (port === 443)) return !!d.cfg.httpsServer;
        if (proto === "tcp" && (port === 80)) return !!d.cfg.httpServer;
        return false;
      }
      const R = d.cfg.roles || {};
      if (port === 53 && R.dns && R.dns.stopped) return false;
      if (port === 67 && R.dhcp && R.dhcp.stopped) return false;
      const svc = (d.cfg.services || {})[proto] || []; if (!svc.includes(port)) return false;
      const fw = d.cfg.firewall; if (!fw || !fw.enabled) return true;
      return (fw.allow || []).some((a) => a.proto === proto && a.port === port) || svc.includes(port) && (fw.openServices !== false);
    }

    // ---------- layer 2 path between two switches in a VLAN (for DHCP snooping and MAC tables) ----------
    l2path(fromSw, toSw, vlan) {
      if (fromSw === toSw) return [{ sw: fromSw, inPort: null }];
      const N = this.net; const prev = { [fromSw]: null }; const q = [fromSw];
      while (q.length) {
        const u = q.shift(); if (u === toSw) break;
        for (const e of N.l2edges) {
          if (!e.vlans.has(vlan)) continue;
          let next = null, inPort = null, outPort = null;
          if (e.a.dev === u) { next = e.b.dev; inPort = e.b.port; outPort = e.a.port; } else if (e.b.dev === u) { next = e.a.dev; inPort = e.a.port; outPort = e.b.port; }
          if (next && !(next in prev)) { prev[next] = { from: u, inPort, outPort }; q.push(next); }
        }
      }
      if (!(toSw in prev)) return null;
      const path = []; let c = toSw;
      while (c !== fromSw) { const p = prev[c]; path.unshift({ sw: c, inPort: p.inPort, from: p.from, outPort: p.outPort }); c = p.from; }
      path.unshift({ sw: fromSw, inPort: null });
      return path;
    }
    // Is a DHCP offer from serverEp to clientEp blocked by DHCP snooping on any switch between them?
    snoopBlocks(serverEp, clientEp) {
      const cAtt = clientEp.att; if (!cAtt) return false; const vlan = cAtt.vlan;
      const sAtt = serverEp.att; if (!sAtt || sAtt.vlan !== vlan) return false;
      const path = this.l2path(sAtt.sw, cAtt.sw, vlan); if (!path) return false;
      for (let k = 0; k < path.length; k++) {
        const sw = this.devices[path[k].sw]; if (!sw.cfg.snoop.enabled || !sw.cfg.snoop.vlans.has(vlan)) continue;
        const ingress = k === 0 ? sAtt.port : path[k].inPort;
        const pi = sw.cfg.ifs[ingress]; if (!pi || !pi.snoopTrust) return { sw: sw.name, port: ingress };
      }
      return false;
    }
    attachOfRouter(ep, vlan) { return ep.att && ep.att.vlan === vlan ? ep.att : null; }

    // ---------- DHCP ----------
    dhcp(devName, nic) {
      const d = this.devices[devName]; const N = this.net;
      const me = N.endpoints.find((e) => e.dev === devName && e.ifc === nic.name);
      if (!me || !me.up) return { ok: false, why: "media disconnected" };
      const offers = [];
      const segEps = N.endpoints.filter((e) => e.seg === me.seg && e.up && e !== me);
      for (const e of segEps) {
        const sd = this.devices[e.dev];
        if (sd.engine === "ios" && e.ip != null && sd.cfg.dhcp.service) {
          const pool = Object.entries(sd.cfg.dhcp.pools).find(([, p]) => p.net != null && v4.inNet(e.ip, p.net, p.mask));
          if (pool) offers.push({ server: sd, serverIp: e.ip, giaddr: e.ip, pool: pool[1], poolName: pool[0], ep: e });
          for (const hlp of e.i.helper || []) {
            const fl = this.flow(sd.name, hlp, { proto: "udp", dport: 67, src: e.ip });
            if (!fl.ok) continue;
            const tgt = this.devices[fl.at];
            if (tgt.engine === "ios") { const p = Object.entries(tgt.cfg.dhcp.pools).find(([, pp]) => pp.net != null && v4.inNet(e.ip, pp.net, pp.mask)); if (p) offers.push({ server: tgt, serverIp: hlp, giaddr: e.ip, pool: p[1], poolName: p[0], relay: e }); }
            else if (tgt.cfg.roles && tgt.cfg.roles.dhcp) { const sc = this.winScope(tgt, e.ip); if (sc) offers.push({ server: tgt, serverIp: hlp, giaddr: e.ip, scope: sc, relay: e }); }
          }
        } else if (sd.cfg && sd.cfg.roles && sd.cfg.roles.dhcp && e.ip != null) {
          const sc = this.winScope(sd, e.ip); if (sc) offers.push({ server: sd, serverIp: e.ip, giaddr: null, scope: sc, ep: e });
        } else if (sd.cfg && sd.cfg.rogueDhcp && e.ip != null) {
          offers.push({ server: sd, serverIp: e.ip, rogue: sd.cfg.rogueDhcp, ep: e });
        }
      }
      // DHCP snooping drops offers that enter a switch on an untrusted port
      const allowed = [];
      for (const o of offers) {
        const from = o.relay || o.ep;
        const blk = from ? this.snoopBlocks(from, me) : false;
        if (blk) { o.blocked = blk; continue; }
        allowed.push(o);
      }
      const pick = allowed.find((o) => o.rogue) || allowed[0]; // a rogue server on the same segment usually answers first
      if (!pick) return { ok: false, why: offers.length ? "offers dropped by DHCP snooping" : "no DHCP server answered", blocked: offers.filter((o) => o.blocked) };
      let lease;
      if (pick.rogue) lease = Object.assign({ server: pick.serverIp, domain: "" }, pick.rogue, { ip: pick.rogue.next++ });
      else if (pick.pool) lease = this.iosLease(pick, nic);
      else lease = this.winLease(pick, nic, d.cfg.hostname || devName);
      if (!lease) return { ok: false, why: "the DHCP pool is out of addresses" };
      // record the binding on snooping switches along the way
      if (me.att) { const sw = this.devices[me.att.sw]; if (sw.cfg.snoop.enabled && sw.cfg.snoop.vlans.has(me.att.vlan)) { sw.cfg.snoop.bindings = (sw.cfg.snoop.bindings || []).filter((b) => b.mac !== nic.mac); sw.cfg.snoop.bindings.push({ mac: nic.mac, ip: lease.ip, vlan: me.att.vlan, port: me.att.port, lease: 86400 }); } }
      return Object.assign({ ok: true }, lease);
    }
    usedOnSegment(seg) { return new Set(this.net.endpoints.filter((e) => e.seg === seg && e.ip != null).map((e) => e.ip)); }
    iosLease(o, nic) {
      const p = o.pool; const srv = o.server.cfg.dhcp; const seg = (o.relay || o.ep).seg;
      const used = this.usedOnSegment(seg); const bind = srv.bindings;
      const ex = (ip) => srv.excluded.some(([a, b]) => ip >= a && ip <= (b ?? a));
      const existing = bind.find((b) => b.mac === nic.mac && v4.inNet(b.ip, p.net, p.mask)); if (existing) return { ip: existing.ip, mask: p.mask, gw: p.routers[0] ?? null, dns: p.dns.slice(), domain: p.domain || "", server: o.serverIp };
      for (let ip = v4.net(p.net, p.mask) + 1; ip < v4.bcast(p.net, p.mask); ip++) {
        if (ex(ip) || used.has(ip) || bind.some((b) => b.ip === ip)) continue;
        bind.push({ ip, mac: nic.mac, pool: o.poolName, when: Date.now() });
        return { ip, mask: p.mask, gw: p.routers[0] ?? null, dns: p.dns.slice(), domain: p.domain || "", server: o.serverIp };
      }
      return null;
    }
    winScope(srv, ip) {
      const R = srv.cfg.roles.dhcp; if (!R.installed || R.stopped || (R.needsAuth && !R.authorized)) return null;
      return Object.values(R.scopes).find((s) => s.state === "Active" && v4.inNet(ip, s.id, s.mask)) || null;
    }
    winLease(o, nic, client) {
      const s = o.scope; const used = this.usedOnSegment((o.relay || o.ep).seg);
      const res = (s.reservations || []).find((r) => r.mac.replace(/[^0-9a-f]/gi, "").toLowerCase() === nic.mac.replace(/[^0-9a-f]/gi, "").toLowerCase());
      const opt = { mask: s.mask, gw: s.options[3] ?? null, dns: (s.options[6] || []).slice(), domain: s.options[15] || "", server: o.serverIp };
      if (res) return Object.assign({ ip: res.ip }, opt);
      const ex = (ip) => (s.exclusions || []).some(([a, b]) => ip >= a && ip <= b) || (s.reservations || []).some((r) => r.ip === ip);
      const have = (s.leases || []).find((l) => l.mac === nic.mac); if (have) return Object.assign({ ip: have.ip }, opt);
      for (let ip = s.start; ip <= s.end; ip++) {
        if (ex(ip) || used.has(ip) || (s.leases || []).some((l) => l.ip === ip)) continue;
        (s.leases = s.leases || []).push({ ip, mac: nic.mac, host: client || "", when: Date.now() });
        return Object.assign({ ip }, opt);
      }
      return null;
    }

    // ---------- DNS ----------
    // Resolves name (or a PTR in-addr.arpa name) of type for a client by asking server (an IPv4 number).
    dns(clientDev, name, type, server) {
      type = (type || "A").toUpperCase(); name = String(name).replace(/\.$/, "").toLowerCase();
      if (server == null) return { rcode: "NOSERVER" };
      const fl = this.flow(clientDev, server, { proto: "udp", dport: 53 });
      if (!fl.ok) return { rcode: "TIMEOUT", server, why: fl.reason };
      const srv = this.devices[fl.at];
      return this.dnsAsk(srv, name, type, 0, server);
    }
    dnsAsk(srv, name, type, depth, serverIp) {
      const out = { server: serverIp, serverName: this.dnsServerName(srv), answers: [], rcode: "NOERROR", aa: false };
      if (depth > 4) { out.rcode = "SERVFAIL"; return out; }
      if (srv.engine === "cloud") return this.publicDns(name, type, out);
      if (srv.engine === "ios") { const ip = srv.cfg.hosts && srv.cfg.hosts[name]; if (ip != null && type === "A") { out.answers.push({ name, type: "A", data: v4.str(ip), ttl: 86400 }); return out; } out.rcode = "NXDOMAIN"; return out; }
      const R = srv.cfg.roles && srv.cfg.roles.dns; if (!R || !R.installed || R.stopped) { out.rcode = "REFUSED"; return out; }
      // authoritative zones (longest match)
      const zone = Object.keys(R.zones).filter((z) => name === z || name.endsWith("." + z)).sort((a, b) => b.length - a.length)[0];
      if (zone) {
        out.aa = true; const Z = R.zones[zone];
        let qn = name; const seen = new Set();
        while (!seen.has(qn)) {
          seen.add(qn);
          const rel = qn === zone ? "@" : qn.slice(0, -(zone.length + 1));
          const recs = Z.records.filter((r) => r.name.toLowerCase() === rel || (r.name === "@" && rel === "@"));
          const want = recs.filter((r) => r.type === type || type === "ANY");
          if (want.length) { want.forEach((r) => out.answers.push({ name: qn, type: r.type, data: r.data, ttl: r.ttl || 3600, prio: r.prio })); return out; }
          const cn = recs.find((r) => r.type === "CNAME");
          if (cn) { out.answers.push({ name: qn, type: "CNAME", data: cn.data, ttl: cn.ttl || 3600 }); qn = cn.data.replace(/\.$/, "").toLowerCase(); if (!(qn === zone || qn.endsWith("." + zone))) { const more = this.recurse(srv, R, qn, type, depth + 1, serverIp); out.answers.push(...more.answers); return out; } continue; }
          out.rcode = recs.length ? "NOERROR" : "NXDOMAIN"; return out;
        }
        return out;
      }
      return this.recurse(srv, R, name, type, depth, serverIp);
    }
    recurse(srv, R, name, type, depth, serverIp) {
      const cf = Object.keys(R.conditional || {}).filter((z) => name === z || name.endsWith("." + z)).sort((a, b) => b.length - a.length)[0];
      const targets = cf ? R.conditional[cf] : (R.forwarders || []);
      for (const fwd of targets) {
        const fl = this.flow(srv.name, fwd, { proto: "udp", dport: 53 });
        if (!fl.ok) continue;
        const r = this.dnsAsk(this.devices[fl.at], name, type, depth + 1, fwd);
        return Object.assign(r, { server: serverIp, serverName: this.dnsServerName(srv), aa: false });
      }
      if (cf) return { server: serverIp, serverName: this.dnsServerName(srv), answers: [], rcode: "SERVFAIL" };
      // root hints: works when this server can reach the internet
      const cloud = Object.values(this.devices).find((d) => d.engine === "cloud" && (d.cfg.hosted || []).some((h) => h.dns));
      if (cloud && R.rootHints !== false) {
        const h = cloud.cfg.hosted.find((x) => x.dns); const fl = this.flow(srv.name, h.ip, { proto: "udp", dport: 53 });
        if (fl.ok) return Object.assign(this.publicDns(name, type, { answers: [], rcode: "NOERROR" }), { server: serverIp, serverName: this.dnsServerName(srv), aa: false });
      }
      return { server: serverIp, serverName: this.dnsServerName(srv), answers: [], rcode: "SERVFAIL" };
    }
    publicDns(name, type, out) {
      const rec = (this.public.dns || {})[name];
      if (!rec) { out.rcode = "NXDOMAIN"; return out; }
      for (const r of rec) if (r.type === type || (type === "A" && r.type === "CNAME")) out.answers.push(Object.assign({ name, ttl: 300 }, r));
      if (!out.answers.length) out.rcode = "NOERROR";
      return out;
    }
    dnsServerName(srv) {
      if (!srv) return "Unknown"; if (srv.engine === "cloud") { const h = (srv.cfg.hosted || []).find((x) => x.dns); return h && h.dnsName || "dns.public.example"; }
      const dom = srv.cfg.domain || (srv.cfg.roles && srv.cfg.roles.ad && srv.cfg.roles.ad.domain) || "";
      return dom ? `${srv.cfg.hostname || srv.name}.${dom}`.toLowerCase() : (srv.cfg.hostname || srv.name);
    }
  }

  CL.net = { v4, v6, macFor, macColons, macDashes, Lab, UF };
})();
