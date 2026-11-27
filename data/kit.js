/* Building blocks for lesson exercises and labs: small topologies and readable checks. Loaded before the path files. */
(function () {
  const CL = window.CL; const P = (x) => CL.net.v4.parse(x);
  const K = (CL.kit = {});
  const E = () => CL.engines;
  K.p = P;
  K.ios = (L, name, kind, x, y, lines) => { const d = L.add(E().ios.create({ name, kind, x, y })); if (lines && lines.length) E().ios.configure(d, lines); return d; };
  // Lab PCs answer ping (the Windows default blocks it), unless a lab says otherwise.
  K.pc = (L, name, x, y, nic, extra) => L.add(E().win.create(Object.assign({ name, x, y, firewall: { icmp: true }, nics: [Object.assign({ port: "eth0" }, nic || {})] }, extra || {})));
  K.server = (L, name, x, y, nic, extra) => L.add(E().win.create(Object.assign({ name, type: "server", x, y, nics: [Object.assign({ port: "eth0" }, nic || {})] }, extra || {})));
  K.linux = (L, name, x, y, nic, extra) => L.add(E().linux.create(Object.assign({ name, hostname: name.toLowerCase(), x, y, nics: [Object.assign({ port: "eth0" }, nic || {})] }, extra || {})));
  K.cloud = (L, name, x, y, ports, hosted) => L.add({ name, engine: "cloud", type: "cloud", x, y, cfg: { ports: ports.map((p, i) => ({ port: p.port || "eth" + i, ip: P(p.ip), mask: P(p.mask || "255.255.255.252"), mac: CL.net.macFor(name + i), routes: (p.routes || []).map((r) => ({ net: P(r[0]), mask: P(r[1]), nh: P(r[2]) })) })), hosted: (hosted || []).map((h) => Object.assign({}, h, { ip: P(h.ip) })) } });
  K.link = (L, a, ap, b, bp) => L.link({ dev: a, port: ap }, { dev: b, port: bp || "eth0" });
  const G = (n) => "GigabitEthernet" + n;
  K.G = G;

  // ---------- ready-made topologies ----------
  K.routerPc = (L, o) => { o = o || {}; K.ios(L, "R1", "router", 200, 70, o.r1); K.pc(L, "PC1", 200, 220, o.pc || { ip: "192.168.1.10", mask: "255.255.255.0", gw: "192.168.1.1" }); K.link(L, "R1", G("0/0/0"), "PC1"); return { start: o.start || "R1" }; };
  K.switchPcs = (L, o) => { o = o || {}; K.ios(L, "SW1", "switch", 230, 70, o.sw); K.pc(L, "PC1", 110, 220, o.pc1 || { ip: "10.0.10.11", mask: "255.255.255.0" }); K.pc(L, "PC2", 350, 220, o.pc2 || { ip: "10.0.10.12", mask: "255.255.255.0" }); K.link(L, "SW1", G("1/0/1"), "PC1"); K.link(L, "SW1", G("1/0/2"), "PC2"); return { start: o.start || "SW1" }; };
  K.twoSwitches = (L, o) => { o = o || {}; K.ios(L, "SW1", "switch", 160, 80, o.sw1); K.ios(L, "SW2", "switch", 420, 80, o.sw2); K.link(L, "SW1", G("1/1/1"), "SW2", G("1/1/1")); if (o.pair) K.link(L, "SW1", G("1/1/2"), "SW2", G("1/1/2")); K.pc(L, "PC1", 120, 230, o.pc1 || { ip: "10.0.10.11", mask: "255.255.255.0" }); K.pc(L, "PC2", 460, 230, o.pc2 || { ip: "10.0.10.12", mask: "255.255.255.0" }); K.link(L, "SW1", G("1/0/1"), "PC1"); K.link(L, "SW2", G("1/0/1"), "PC2"); return { start: o.start || "SW1" }; };
  K.routerSwitch = (L, o) => { o = o || {}; K.ios(L, "R1", "router", 300, 60, o.r1); K.ios(L, "SW1", "switch", 300, 160, o.sw); K.link(L, "R1", G("0/0/1"), "SW1", G("1/0/24")); K.pc(L, "PC1", 160, 260, o.pc1 || { ip: "10.0.10.10", mask: "255.255.255.0", gw: "10.0.10.1" }); K.pc(L, "PC2", 440, 260, o.pc2 || { ip: "10.0.20.10", mask: "255.255.255.0", gw: "10.0.20.1" }); K.link(L, "SW1", G("1/0/1"), "PC1"); K.link(L, "SW1", G("1/0/2"), "PC2"); return { start: o.start || "SW1" }; };
  K.twoRouters = (L, o) => { o = o || {}; K.ios(L, "R1", "router", 170, 80, o.r1); K.ios(L, "R2", "router", 450, 80, o.r2); K.link(L, "R1", G("0/0/0"), "R2", G("0/0/0")); K.pc(L, "PC1", 170, 230, o.pc1 || { ip: "10.1.1.10", mask: "255.255.255.0", gw: "10.1.1.1" }); K.pc(L, "PC2", 450, 230, o.pc2 || { ip: "10.2.2.10", mask: "255.255.255.0", gw: "10.2.2.1" }); K.link(L, "R1", G("0/0/1"), "PC1"); K.link(L, "R2", G("0/0/1"), "PC2"); return { start: o.start || "R1" }; };
  K.dcAndClient = (L, o) => {
    o = o || {}; K.ios(L, "SW1", "switch", 250, 70);
    K.server(L, "DC01", 120, 220, { ip: "10.0.0.5", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, Object.assign({ ad: Object.assign({ domain: "lab.local", ous: ["Staff", "Students", "Workstations"], users: [{ name: "Maya Chen", sam: "mchen", path: "Staff", props: { Department: "Science", Title: "Teacher" } }, { name: "Leo Park", sam: "lpark", path: "Students" }, { name: "Ava Brooks", sam: "abrooks", path: "Staff", props: { Department: "Office" } }] }, o.ad || {}) }, o.dc || {}));
    K.pc(L, "PC1", 380, 220, o.pc || { ip: "10.0.0.21", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, o.pcExtra || {});
    K.link(L, "SW1", G("1/0/1"), "DC01"); K.link(L, "SW1", G("1/0/2"), "PC1");
    return { start: o.start || "DC01" };
  };

  // ---------- checks ----------
  K.cfg = (L, d) => L.dev(d).cfg;
  K.ifc = (L, d, n) => L.dev(d).cfg.ifs[n.startsWith("Gi") && !n.startsWith("GigabitEthernet") ? n.replace(/^Gi/, "GigabitEthernet") : n] || null;
  K.ifIp = (L, d, n, ip, mask) => { const i = K.ifc(L, d, n); return !!i && i.ip === P(ip) && (!mask || i.mask === P(mask)); };
  K.up = (L, d, n) => { const e = L.net.endpoints.find((x) => x.dev === d && x.ifc === (K.ifc(L, d, n) || { name: n }).name); return !!(e && e.up); };
  K.vlan = (L, d, id, name) => { const v = L.dev(d).cfg.vlans[id]; return !!v && (!name || String(v.name).toUpperCase() === String(name).toUpperCase()); };
  K.access = (L, d, n, vlan) => { const i = K.ifc(L, d, n); return !!i && i.mode === "access" && i.accessVlan === vlan; };
  K.trunk = (L, d, n) => { const dev = L.dev(d); const i = K.ifc(L, d, n); if (!i) return false; const peer = L.peer(d, i.name); const s = L.swPort(dev, i.name, peer && L.devices[peer.dev], peer && peer.port); return !!s && s.mode === "trunk"; };
  K.ping = (L, from, ip) => L.flow(from, P(ip), { proto: "icmp" }).ok;
  K.tcp = (L, from, ip, port) => L.flow(from, P(ip), { proto: "tcp", dport: port }).ok;
  K.ran = (ctx, rx, dev) => (ctx.history || []).some((x) => (!dev || x.dev === dev) && (rx.test(x.line) || rx.test(x.canon || "")));
  K.route = (L, d, net, len, nh) => L.dev(d).cfg.routes.some((r) => r.net === P(net) && r.len === len && (nh == null || r.nh === P(nh)));
  K.rib = (L, d, net, len, proto) => (L.net.rib[d] || []).some((r) => r.net === P(net) && r.len === len && (!proto || String(r.code).startsWith(proto)));
  K.nicIp = (L, d) => { const n = L.dev(d).cfg.nics[0]; return n.ip == null ? null : CL.net.v4.str(n.ip); };
  K.inNet = (L, d, net, mask) => { const n = L.dev(d).cfg.nics[0]; return n.ip != null && !n.apipa && CL.net.v4.inNet(n.ip, P(net), P(mask)); };
  K.ad = (L, d) => L.dev(d || "DC01").cfg.roles.ad;
})();
