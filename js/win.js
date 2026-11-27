/* CustomTeQ Cert Lab: a Windows PowerShell and Command Prompt simulator.
   Hosts join the shared network model (DHCP, DNS, ping, TCP tests). Servers can run Active Directory,
   DNS, DHCP, Group Policy, file shares and Hyper-V; clients carry join state, BitLocker, Autopilot and Intune data.
   PowerShell output is object based: Select-Object, Where-Object, Sort-Object, Format-Table and Format-List work. */
(function () {
  "use strict";
  const CL = window.CL; const { v4, v6, macFor, macDashes } = CL.net;
  const vstr = v4.str;

  // ------------------------------------------------------------------ devices
  function create(o) {
    const server = o.type === "server";
    const dev = { name: o.name, type: o.type || "pc", engine: "win", console: [], x: o.x, y: o.y, label: o.label };
    const nics = (o.nics || [{ port: "eth0" }]).map((n, k) => ({
      name: n.name || (n.wifi ? "Wi-Fi" : k ? "Ethernet " + (k + 1) : "Ethernet"), port: n.port || "eth" + k, desc: n.desc || (n.wifi ? "Intel(R) Wi-Fi 6E AX211 160MHz" : server ? "Microsoft Hyper-V Network Adapter" : "Intel(R) Ethernet Connection (17) I219-LM"),
      mac: n.mac || macFor(o.name + k), dhcp: n.dhcp != null ? n.dhcp : !n.ip, ip: n.ip ? v4.parse(n.ip) : null, mask: n.mask ? v4.parse(n.mask) : n.ip ? v4.parse("255.255.255.0") : null,
      gw: n.gw ? v4.parse(n.gw) : null, dns: (n.dns || []).map(v4.parse), suffix: n.suffix || "", ifIndex: 11 + k, apipa: false, lease: null, disabled: !!n.disabled, unplugged: !!n.unplugged, wifi: n.wifi || null, owner: o.hostname || o.name
    }));
    dev.cfg = Object.assign({
      hostname: (o.hostname || o.name).toUpperCase(), os: server ? "Microsoft Windows Server 2025 Datacenter" : "Microsoft Windows 11 Enterprise", version: server ? "24H2" : "24H2", build: server ? "26100.2894" : "26100.2894",
      user: o.user || (server ? "Administrator" : "student"), domain: o.domain || null, workgroup: "WORKGROUP", nics, hosts: {}, dnsCache: [],
      firewall: Object.assign({ enabled: true, icmp: server, allow: [] }, o.firewall || {}), services: o.services || { tcp: server ? [135, 445, 3389, 5985] : [135, 445], udp: [] },
      roles: {}, features: new Set(o.features || []), rsat: !!o.rsat || server, remoting: o.remoting != null ? !!o.remoting : server,
      join: o.join || (o.domain ? "domain" : "none"), tenant: o.tenant || null, mdm: o.mdm || null, secureChannel: o.secureChannel !== false, sccpOk: !!o.sccpOk, upn: o.upn || "",
      bitlocker: o.bitlocker || { C: { status: "FullyDecrypted", pct: 0, protection: "Off", method: "None", protectors: [] } }, tpm: { present: true, ready: true, version: "2.0" },
      autopilot: o.autopilot || null, apps: o.apps || [], localAdmins: o.localAdmins || ["Administrator"], laps: o.laps || null, defender: Object.assign({ rtp: true, sigAge: 0, engine: "1.1.24090.11" }, o.defender || {}),
      events: o.events || [], gp: { applied: [], denied: [], at: null }, time: Object.assign({ source: o.domain ? "DC01." + o.domain : "time.windows.com,0x9", ok: true, skew: 0 }, o.time || {}), scripts: new Set(), mods: new Set(), execPolicy: server ? "RemoteSigned" : "Restricted",
      files: Object.assign({}, o.files || {}), shares: {}, acls: {}, hv: null, sendsBpdu: false, platform: server ? "Windows Server" : "Windows 11", lldp: null, cdp: null, poe: o.poe || null, wifiProfiles: o.wifiProfiles || []
    }, o.cfg || {});
    if (o.ad) addAd(dev, o.ad); if (o.dns) addDns(dev, o.dns); if (o.dhcp) addDhcp(dev, o.dhcp); if (o.hyperv) addHyperV(dev, o.hyperv);
    return dev;
  }
  const dn = (domain) => domain.split(".").map((p) => "DC=" + p).join(",");
  function addAd(dev, a) {
    const D = dn(a.domain); const netbios = a.netbios || a.domain.split(".")[0].toUpperCase();
    const ad = dev.cfg.roles.ad = { domain: a.domain, netbios, dn: D, level: "Windows2016Domain", forestLevel: "Windows2016Forest",
      ous: { [`OU=Domain Controllers,${D}`]: { protected: true, builtin: true } }, containers: [`CN=Users,${D}`, `CN=Computers,${D}`, `CN=Builtin,${D}`],
      users: {}, groups: {}, computers: {}, gpos: {}, links: {}, blocked: new Set(), fsmo: null, dcs: [dev.cfg.hostname], sites: { "Default-First-Site-Name": { subnets: [] } },
      recycleBin: false, deleted: [], pwd: { MinPasswordLength: 7, PasswordHistoryCount: 24, MaxPasswordAge: "42.00:00:00", MinPasswordAge: "1.00:00:00", ComplexityEnabled: true, LockoutThreshold: 0, LockoutDuration: "00:10:00", LockoutObservationWindow: "00:10:00" }, fgpp: {}, laps: false };
    ad.fsmo = { SchemaMaster: dev.cfg.hostname, DomainNamingMaster: dev.cfg.hostname, PDCEmulator: dev.cfg.hostname, RIDMaster: dev.cfg.hostname, InfrastructureMaster: dev.cfg.hostname };
    const grp = (name, scope, members, path) => { ad.groups[name.toLowerCase()] = { name, scope: scope || "Global", category: "Security", dn: `CN=${name},${path || `CN=Users,${D}`}`, members: new Set(members || []), builtin: true }; };
    grp("Domain Admins", "Global", ["administrator"]); grp("Domain Users", "Global", ["administrator"]); grp("Domain Computers", "Global", []); grp("Enterprise Admins", "Universal", ["administrator"]); grp("Protected Users", "Global", []);
    ad.users.administrator = { sam: "Administrator", name: "Administrator", given: "", surname: "", upn: `Administrator@${a.domain}`, dn: `CN=Administrator,CN=Users,${D}`, enabled: true, locked: false, pwdSet: "2026-08-01", props: {}, builtin: true };
    ad.computers[dev.cfg.hostname.toLowerCase()] = { name: dev.cfg.hostname, dn: `CN=${dev.cfg.hostname},OU=Domain Controllers,${D}`, os: dev.cfg.os, enabled: true, dc: true };
    ad.gpos["default domain policy"] = { name: "Default Domain Policy", id: "31B2F340-016D-11D2-945F-00C04FB984F9", settings: [], status: "AllSettingsEnabled", filter: new Set(["authenticated users"]), created: "8/1/2026" };
    ad.gpos["default domain controllers policy"] = { name: "Default Domain Controllers Policy", id: "6AC1786C-016F-11D2-945F-00C04fB984F9", settings: [], status: "AllSettingsEnabled", filter: new Set(["authenticated users"]), created: "8/1/2026" };
    ad.links[D] = [{ gpo: "default domain policy", enabled: true, enforced: false }]; ad.links[`OU=Domain Controllers,${D}`] = [{ gpo: "default domain controllers policy", enabled: true, enforced: false }];
    for (const ou of a.ous || []) ad.ous[ou.includes("=") ? ou : `OU=${ou},${D}`] = { protected: true };
    for (const u of a.users || []) addUser(ad, u);
    for (const g of a.groups || []) { const path = g.path ? (g.path.includes("=") ? g.path : `OU=${g.path},${D}`) : `CN=Users,${D}`; ad.groups[g.name.toLowerCase()] = { name: g.name, scope: g.scope || "Global", category: g.category || "Security", dn: `CN=${g.name},${path}`, members: new Set((g.members || []).map((m) => m.toLowerCase())) }; }
    for (const c of a.computers || []) { const path = c.path ? (c.path.includes("=") ? c.path : `OU=${c.path},${D}`) : `CN=Computers,${D}`; ad.computers[c.name.toLowerCase()] = { name: c.name.toUpperCase(), dn: `CN=${c.name.toUpperCase()},${path}`, os: c.os || "Windows 11 Enterprise", enabled: true }; }
    for (const g of a.gpos || []) { ad.gpos[g.name.toLowerCase()] = { name: g.name, id: guid(g.name), settings: g.settings || [], status: g.status || "AllSettingsEnabled", filter: new Set((g.filter || ["authenticated users"]).map((x) => x.toLowerCase())), created: "11/2/2026", comment: g.comment || "" }; for (const t of g.links || []) { const target = t.includes("=") ? t : `OU=${t},${D}`; (ad.links[target] = ad.links[target] || []).push({ gpo: g.name.toLowerCase(), enabled: true, enforced: false }); } }
    if (a.recycleBin) ad.recycleBin = true;
    if (a.deleted) ad.deleted = a.deleted.map((u) => Object.assign({ deletedAt: "11/26/2026 4:12:09 PM" }, u));
    dev.cfg.domain = a.domain; dev.cfg.join = "domain";
    if (!dev.cfg.roles.dns) addDns(dev, { zones: {} });
    adDnsRecords(dev);
  }
  function addUser(ad, u) {
    const sam = (u.sam || u.name).toLowerCase(); const path = u.path ? (u.path.includes("=") ? u.path : `OU=${u.path},${ad.dn}`) : `CN=Users,${ad.dn}`;
    ad.users[sam] = { sam: u.sam || u.name, name: u.name, given: u.given || u.name.split(" ")[0] || "", surname: u.surname || u.name.split(" ").slice(1).join(" ") || "", upn: (u.upn || `${u.sam || u.name}@${ad.domain}`).toLowerCase(), dn: `CN=${u.name},${path}`, enabled: u.enabled !== false, locked: !!u.locked, pwdSet: u.pwdSet || "2026-09-14", props: Object.assign({}, u.props || {}) };
    for (const g of u.groups || []) { const G = ad.groups[g.toLowerCase()]; if (G) G.members.add(sam); }
    const du = ad.groups["domain users"]; if (du) du.members.add(sam);
  }
  function adDnsRecords(dev) {
    const ad = dev.cfg.roles.ad; const dns = dev.cfg.roles.dns; const nic = dev.cfg.nics[0]; if (!nic || nic.ip == null) return;
    const z = (dns.zones[ad.domain] = dns.zones[ad.domain] || { type: "Primary", ad: true, scope: "Domain", records: [], dynamic: "Secure" });
    const has = (n, t) => z.records.some((r) => r.name === n && r.type === t);
    const host = dev.cfg.hostname.toLowerCase();
    if (!has(host, "A")) z.records.push({ name: host, type: "A", data: vstr(nic.ip) });
    if (!has("@", "A")) z.records.push({ name: "@", type: "A", data: vstr(nic.ip) });
    if (!has("@", "NS")) z.records.push({ name: "@", type: "NS", data: `${host}.${ad.domain}.` });
    if (!has("@", "SOA")) z.records.push({ name: "@", type: "SOA", data: `${host}.${ad.domain}. hostmaster.${ad.domain}. 42 900 600 86400 3600` });
    for (const srv of ["_ldap._tcp", "_kerberos._tcp", "_ldap._tcp.dc._msdcs", "_kerberos._udp", "_kpasswd._tcp", "_gc._tcp"]) if (!has(srv, "SRV")) z.records.push({ name: srv, type: "SRV", data: `0 100 ${/kerberos/.test(srv) ? 88 : /kpasswd/.test(srv) ? 464 : /gc/.test(srv) ? 3268 : 389} ${host}.${ad.domain}.` });
    dev.cfg.services.tcp = [...new Set(dev.cfg.services.tcp.concat([53, 88, 135, 389, 445, 464, 636, 3268, 5985]))]; dev.cfg.services.udp = [...new Set((dev.cfg.services.udp || []).concat([53, 88, 123, 389]))];
  }
  function addDns(dev, d) {
    dev.cfg.roles.dns = { installed: true, zones: {}, forwarders: (d.forwarders || []).map(v4.parse), conditional: {}, rootHints: d.rootHints !== false, cache: [] };
    for (const [z, def] of Object.entries(d.zones || {})) dev.cfg.roles.dns.zones[z.toLowerCase()] = Object.assign({ type: "Primary", ad: true, scope: "Domain", dynamic: "Secure" }, def, { records: (def.records || []).map((r) => Object.assign({}, r)) });
    for (const [z, ips] of Object.entries(d.conditional || {})) dev.cfg.roles.dns.conditional[z.toLowerCase()] = ips.map(v4.parse);
    dev.cfg.features.add("DNS"); dev.cfg.services.udp = [...new Set((dev.cfg.services.udp || []).concat([53]))]; dev.cfg.services.tcp = [...new Set(dev.cfg.services.tcp.concat([53]))];
  }
  function addDhcp(dev, d) {
    dev.cfg.roles.dhcp = { installed: true, authorized: !!d.authorized, needsAuth: d.needsAuth !== false, scopes: {}, serverOptions: {}, failover: null };
    for (const sc of d.scopes || []) addScope(dev.cfg.roles.dhcp, sc);
    dev.cfg.features.add("DHCP"); dev.cfg.services.udp = [...new Set((dev.cfg.services.udp || []).concat([67]))]; dev.cfg.services.tcp = [...new Set(dev.cfg.services.tcp.concat([647]))];
  }
  function addScope(R, sc) {
    const mask = v4.parse(sc.mask || "255.255.255.0"); const start = v4.parse(sc.start); const id = v4.net(start, mask);
    R.scopes[vstr(id)] = { id, name: sc.name || vstr(id), start, end: v4.parse(sc.end), mask, state: sc.state || "Active", lease: sc.lease || "8.00:00:00", options: { 3: sc.router ? v4.parse(sc.router) : null, 6: (sc.dns || []).map(v4.parse), 15: sc.domain || "" }, exclusions: (sc.exclusions || []).map(([a, b]) => [v4.parse(a), v4.parse(b)]), reservations: (sc.reservations || []).map((r) => ({ ip: v4.parse(r.ip), mac: r.mac, name: r.name || "" })), leases: [] };
  }
  function addHyperV(dev, h) { dev.cfg.features.add("Hyper-V"); dev.cfg.hv = { switches: (h.switches || []).map((s) => Object.assign({ type: "Internal" }, s)), vms: (h.vms || []).map((v) => Object.assign({ state: "Off", mem: 4294967296, gen: 2, cpu: 2, checkpoints: [], tpm: false, nested: false, dynamic: false, switch: null, ip: [] }, v)) }; }
  const guid = (seed) => { let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } const x = (n) => ((h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0) % 16 ** n).toString(16).padStart(n, "0").toUpperCase(); return `${x(8)}-${x(4)}-4${x(3)}-A${x(3)}-${x(8)}${x(4)}`; };

  // ------------------------------------------------------------------ output helpers
  class Out {
    constructor() { this.lines = []; this.hint = null; this.push = null; this.pop = false; }
    line(t, c) { this.lines.push({ t: String(t), c: c || "" }); }
    text(block, c) { String(block).split("\n").forEach((l) => this.line(l, c)); }
    result(s, extra) { return Object.assign({ lines: this.lines, hint: this.hint, push: this.push, pop: this.pop, canon: s.lastCanon, mode: s.shell }, extra || {}); }
  }
  const MODULE_HINT = { "Hyper-V": "Hyper-V cmdlets arrive with the role: Install-WindowsFeature Hyper-V -IncludeManagementTools -Restart", FileServerResourceManager: "FSRM cmdlets arrive with the role: Install-WindowsFeature FS-Resource-Manager -IncludeManagementTools", ActiveDirectory: "Active Directory cmdlets need the RSAT module: Install-WindowsFeature RSAT-AD-PowerShell", GroupPolicy: "Group Policy cmdlets need the management console: Install-WindowsFeature GPMC", DnsServer: "DNS Server cmdlets need the role or its tools: Install-WindowsFeature DNS -IncludeManagementTools", DhcpServer: "DHCP Server cmdlets need the role: Install-WindowsFeature DHCP -IncludeManagementTools", ADDSDeployment: "Promotion cmdlets arrive with the role: Install-WindowsFeature AD-Domain-Services -IncludeManagementTools" };
  class PSError extends Error { constructor(msg, cat, id) { super(msg); this.cat = cat || "InvalidOperation"; this.fid = id || ""; } }
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]; const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const hms = (d) => { let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")} ${ap}`; };
  const wd = (d) => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  const wt = (d) => `${wd(d)} ${hms(d)}`;
  const wlong = (d) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${hms(d)}`;
  const fmtVal = (v) => v == null ? "" : Array.isArray(v) ? `{${v.map(fmtVal).join(", ")}}` : v instanceof Set ? `{${[...v].join(", ")}}` : typeof v === "boolean" ? (v ? "True" : "False") : typeof v === "object" && v.__str ? v.__str : String(v);
  function render(objs, out, o) {
    o = o || {}; objs = objs.filter((x) => x != null); if (!objs.length) return;
    if (objs.every((x) => typeof x !== "object" || x.__text !== undefined)) { objs.forEach((x) => out.line(typeof x === "object" ? x.__text : String(x), typeof x === "object" ? x.__c : "")); return; }
    const first = objs.find((x) => typeof x === "object");
    const props = o.props || first.__def || Object.keys(first).filter((k) => !k.startsWith("__"));
    const asList = o.list || (!o.table && (first.__list || props.length > 4));
    if (asList) { const w = Math.max(...props.map((k) => k.length)); for (const x of objs) { out.line(""); for (const k of props) out.line(k.padEnd(w) + " : " + fmtVal(x[k])); } out.line(""); out.line(""); return; }
    const widths = props.map((k) => Math.min(o.wide ? 80 : 46, Math.max(k.length, ...objs.map((x) => fmtVal(x[k]).length))));
    out.line(""); out.line(props.map((k, i) => k.padEnd(widths[i])).join(" ").replace(/\s+$/, ""));
    out.line(props.map((k, i) => "-".repeat(k.length).padEnd(widths[i])).join(" ").replace(/\s+$/, ""));
    for (const x of objs) out.line(props.map((k, i) => { let v = fmtVal(x[k]); if (v.length > widths[i]) v = v.slice(0, widths[i] - 3) + "..."; return v.padEnd(widths[i]); }).join(" ").replace(/\s+$/, ""));
    out.line("");
  }
  const obj = (props, def, extra) => Object.assign(Object.defineProperty(Object.assign({}, props), "__def", { value: def || null, enumerable: false }), extra || {});
  const text = (t, c) => ({ __text: t, __c: c || "" });

  // ------------------------------------------------------------------ PowerShell parsing
  function splitTop(s, sep) { // split on a character outside quotes, (), {}
    const parts = []; let depth = 0, q = null, cur = "";
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === "'" || c === '"') { q = c; cur += c; continue; }
      if (c === "(" || c === "{" || c === "[" || (c === "@" && (s[i + 1] === "(" || s[i + 1] === "{"))) { if (c !== "@") depth++; cur += c; continue; }
      if (c === ")" || c === "}" || c === "]") { depth--; cur += c; continue; }
      if (c === sep && depth === 0) { parts.push(cur); cur = ""; continue; }
      cur += c;
    }
    parts.push(cur); return parts;
  }
  function tokens(s) {
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "'" || c === '"') { let j = i + 1; while (j < s.length && s[j] !== c) j++; out.push({ k: "str", v: s.slice(i + 1, j) }); i = j + 1; continue; }
      if (c === "(" || c === "{" || (c === "@" && (s[i + 1] === "(" || s[i + 1] === "{"))) {
        const open = c === "@" ? s[i + 1] : c; const close = open === "(" ? ")" : "}"; let depth = 0, j = c === "@" ? i + 1 : i, q = null;
        for (; j < s.length; j++) { const d = s[j]; if (q) { if (d === q) q = null; continue; } if (d === "'" || d === '"') { q = d; continue; } if (d === open) depth++; else if (d === close) { depth--; if (!depth) break; } }
        const inner = s.slice((c === "@" ? i + 2 : i + 1), j); out.push({ k: open === "(" ? "paren" : "block", v: inner }); i = j + 1; continue;
      }
      if (c === ",") { out.push({ k: "comma" }); i++; continue; }
      let j = i; while (j < s.length && !/[\s,]/.test(s[j]) && !(s[j] === "(" && j > i && s[j - 1] !== "-")) j++;
      const w = s.slice(i, j); out.push(/^-[A-Za-z]/.test(w) && !/^-\d/.test(w) ? { k: "param", v: w.slice(1) } : { k: "word", v: w }); i = j;
    }
    // merge comma lists into arrays
    const merged = [];
    for (let k = 0; k < out.length; k++) {
      const t = out[k];
      if (out[k + 1] && out[k + 1].k === "comma" && t.k !== "param") {
        const arr = [t]; while (out[k + 1] && out[k + 1].k === "comma" && out[k + 2]) { arr.push(out[k + 2]); k += 2; }
        merged.push({ k: "list", v: arr }); continue;
      }
      if (t.k !== "comma") merged.push(t);
    }
    return merged;
  }
  const SIZE = { kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 };
  // $var.Prop[1].Other: property names are case-insensitive; a property read on a list reads it from each item
  function propPath(v, path) {
    for (const part of path.match(/\.\w+|\[\d+\]/g)) {
      if (v == null) return null;
      if (part[0] === "[") { const arr = Array.isArray(v) ? v : [v]; v = arr[+part.slice(1, -1)]; continue; }
      const name = part.slice(1).toLowerCase(); const get = (o) => { if (o == null || typeof o !== "object") return undefined; const k = Object.keys(o).find((x) => x.toLowerCase() === name); return k ? o[k] : undefined; };
      if (Array.isArray(v) && get(v) === undefined) { const out = v.map(get).filter((x) => x !== undefined); v = out.length === 1 ? out[0] : out; } else v = get(v);
    }
    return v;
  }
  function value(s, t) {
    if (t.k === "list") return t.v.map((x) => value(s, x));
    if (t.k === "paren") return s.evalInner(t.v);
    if (t.k === "block") return { __block: t.v.trim() };
    const w = t.v; if (t.k === "str") return w;
    if (/^\$true$/i.test(w)) return true; if (/^\$false$/i.test(w)) return false; if (/^\$null$/i.test(w)) return null;
    const m = /^(\d+(?:\.\d+)?)(kb|mb|gb|tb)$/i.exec(w); if (m) return Math.round(+m[1] * SIZE[m[2].toLowerCase()]);
    if (/^\$\w+$/.test(w)) return s.vars[w.slice(1).toLowerCase()];
    const pm = /^\$(\w+)((?:\.\w+|\[\d+\])+)$/.exec(w); if (pm) return propPath(s.vars[pm[1].toLowerCase()], pm[2]);
    if (/^-?\d+$/.test(w)) return +w;
    return w;
  }
  // bind tokens to a cmdlet's parameters; PowerShell accepts any unique prefix of a parameter name
  function bind(s, spec, toks) {
    const args = {}; const positional = [];
    const names = Object.keys(spec.params);
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.k === "param") {
        let nm = t.v; let inlineVal; const colon = nm.indexOf(":"); if (colon > 0) { inlineVal = nm.slice(colon + 1); nm = nm.slice(0, colon); }
        const lc = nm.toLowerCase();
        let hit = names.find((n) => n.toLowerCase() === lc) || names.filter((n) => n.toLowerCase().startsWith(lc));
        if (Array.isArray(hit)) { const alias = names.find((n) => (spec.params[n].alias || []).some((a) => a.toLowerCase() === lc)); if (alias) hit = alias; else if (hit.length === 1) hit = hit[0]; else if (hit.length > 1) throw new PSError(`Parameter cannot be processed because the parameter name '${nm}' is ambiguous. Possible matches include: ${hit.map((h) => "-" + h).join(" ")}.`, "InvalidArgument", "AmbiguousParameter"); else hit = null; }
        if (!hit) throw new PSError(`A parameter cannot be found that matches parameter name '${nm}'.`, "InvalidArgument", "NamedParameterNotFound");
        const p = spec.params[hit];
        if (p.t === "sw") { args[hit] = inlineVal != null ? !/^\$false$/i.test(inlineVal) : true; continue; }
        if (inlineVal != null && inlineVal !== "") { args[hit] = value(s, { k: "word", v: inlineVal }); continue; }
        const nx = toks[++k]; if (!nx) throw new PSError(`Missing an argument for parameter '${hit}'. Specify a parameter of type '${p.t === "a" ? "System.String[]" : "System.String"}' and try again.`, "InvalidArgument", "MissingArgument");
        args[hit] = value(s, nx);
      } else positional.push(value(s, t));
    }
    const posNames = names.filter((n) => spec.params[n].pos != null).sort((a, b) => spec.params[a].pos - spec.params[b].pos);
    positional.forEach((v, i) => { const n = posNames[i]; if (n && args[n] === undefined) args[n] = v; else (args._rest = args._rest || []).push(v); });
    for (const n of names) { const p = spec.params[n]; if (p.t === "a" && args[n] != null && !Array.isArray(args[n])) args[n] = [args[n]]; }
    return args;
  }

  // ------------------------------------------------------------------ registries
  const CMD = {}; const NATIVE = {}; const ALIAS = { ls: "get-childitem", dir: "get-childitem", gci: "get-childitem", cls: "clear-host", clear: "clear-host", cat: "get-content", type: "get-content", gc: "get-content", echo: "write-output", ft: "format-table", fl: "format-list", select: "select-object", where: "where-object", "?": "where-object", sort: "sort-object", measure: "measure-object", gsv: "get-service", gps: "get-process", ps: "get-process", h: "get-history", history: "get-history", cd: "set-location", sl: "set-location", pwd: "get-location", md: "new-item", mkdir: "new-item", rm: "remove-item", del: "remove-item", "%": "foreach-object", foreach: "foreach-object", icm: "invoke-command", etsn: "enter-pssession", exsn: "exit-pssession", sls: "select-string", gm: "get-member", tnc: "test-netconnection", man: "get-help", help: "get-help" };
  // cmd("Get-ADUser", "Identity:s:0 Filter:s Properties:a SearchBase:s", { module: "ActiveDirectory" }, fn)
  function cmd(name, params, opts, fn) {
    if (typeof opts === "function") { fn = opts; opts = {}; }
    const P = {}; for (const part of params.split(/\s+/).filter(Boolean)) { const [n, t, pos, al] = part.split(":"); P[n] = { t: t || "s", pos: pos !== undefined && pos !== "" ? +pos : null, alias: al ? al.split("|") : [] }; }
    CMD[name.toLowerCase()] = Object.assign({ name, params: P, fn }, opts);
  }
  function native(names, fn) { for (const n of names.split(" ")) NATIVE[n] = fn; }

  // ------------------------------------------------------------------ session
  class Session {
    constructor(dev, o) { o = o || {}; this.dev = dev; this.engine = "win"; this.shell = o.shell || "ps"; this.hist = []; this.pending = null; this.remote = o.remote || null; this.vars = {}; const u = dev.cfg.user; this.cwd = this.shell === "cmd" ? `C:\\Users\\${u}` : `C:\\Users\\${u}`; if (o.remote) this.cwd = `C:\\Users\\${o.user || "Administrator"}\\Documents`; }
    get cfg() { return this.dev.cfg; }
    get lab() { return this.dev.lab; }
    title() { return this.dev.name; }
    prompt() { if (this.pending) return this.pending.prompt; return this.shell === "ps" ? `${this.remote ? `[${this.cfg.hostname}]: ` : ""}PS ${this.cwd}> ` : `${this.cwd}>`; }
    masked() { return !!(this.pending && this.pending.mask); }
    exec(line) {
      const out = new Out(); this.out = out; this.lastCanon = null;
      if (this.pending) { const p = this.pending; this.pending = null; try { p.fn(line, out); } catch (e) { this.err(e, out, line); } return out.result(this); }
      line = String(line).replace(/`\s*\n\s*/g, " ").trim();
      if (!line) return out.result(this);
      this.curCmd = null;
      this.hist.push(line); if (this.hist.length > 50) this.hist.shift();
      try { this.runLine(line, out); } catch (e) { this.err(e, out, line); }
      return out.result(this);
    }
    err(e, out, line) {
      if (!(e instanceof PSError)) { console.error(e); out.line("Simulator error: " + e.message, "err"); return; }
      if (e.hint) out.hint = e.hint;
      if (this.shell === "cmd") { out.line(e.message, "err"); return; }
      if (e.fid === "CommandNotFoundException") {
        const w = line.split(/\s+/)[0]; const at = line.indexOf(w);
        out.line(`${w} : ${e.message}`, "err"); out.line(`At line:1 char:${at + 1}`, "err"); out.line("+ " + line, "err"); out.line("+ " + " ".repeat(at) + "~".repeat(w.length), "err");
        out.line(`    + CategoryInfo          : ObjectNotFound: (${w}:String) [], CommandNotFoundException`, "err"); out.line("    + FullyQualifiedErrorId : CommandNotFoundException", "err"); out.line(""); return;
      }
      const name = this.curCmd || line.split(/\s+/)[0];
      const seg = splitTop(line, "|").find((x) => x.trim().toLowerCase().startsWith(name.toLowerCase())) || line; const at = Math.max(0, line.indexOf(seg.trim()));
      out.line(`${name} : ${e.message}`, "err"); out.line(`At line:1 char:${at + 1}`, "err"); out.line("+ " + line, "err"); out.line("+ " + " ".repeat(at) + "~".repeat(Math.min(seg.trim().length, 70)), "err");
      out.line(`    + CategoryInfo          : ${e.cat}: (${e.target || ":"}) [${name}], ${e.exc || (e.cat === "ObjectNotFound" ? "ItemNotFoundException" : "Exception")}`, "err");
      if (e.fid) out.line(`    + FullyQualifiedErrorId : ${e.fid}`, "err");
      out.line("");
    }
    runLine(line, out) {
      if (this.shell === "cmd") return this.runCmd(line, out);
      // variable assignment: $x = Get-Something
      const asg = /^\$(\w+)\s*=\s*(.+)$/.exec(line);
      if (asg) { this.vars[asg[1].toLowerCase()] = this.pipeline(asg[2], out, true); this.lastCanon = "$" + asg[1] + " = " + this.lastCanon; return; }
      if (/^\$\w+$/.test(line)) { render([].concat(this.vars[line.slice(1).toLowerCase()] ?? []), out); return; }
      { const pm = /^\$(\w+)((?:\.\w+|\[\d+\])+)$/.exec(line.trim()); if (pm) { const v = propPath(this.vars[pm[1].toLowerCase()], pm[2]); render([].concat(v ?? []).map((x) => x && typeof x === "object" ? x : text(String(x))), out); return; } }
      const res = this.pipeline(line, out, false); if (res) render(res.objs, out, res.fmt);
    }
    evalInner(src) { const tmp = new Out(); const r = this.pipeline(src, tmp, true); return Array.isArray(r) && r.length === 1 ? r[0] : r; }
    pipeline(src, out, raw) {
      const segs = splitTop(src, "|").map((x) => x.trim()).filter(Boolean);
      let objs = null; let fmt = {}; const canon = [];
      for (let i = 0; i < segs.length; i++) {
        const toks = tokens(segs[i]); if (!toks.length) continue;
        const name = String(toks[0].v); const lc = name.toLowerCase().replace(/\.exe$/, "");
        const key = ALIAS[lc] || lc;
        const C = CMD[key];
        if (C) {
          if (C.module && !this.hasModule(C.module)) { const e = new PSError(`The term '${name}' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.`, "ObjectNotFound", "CommandNotFoundException"); e.hint = MODULE_HINT[C.module] || null; throw e; }
          this.curCmd = C.name; const args = bind(this, C, toks.slice(1));
          canon.push(C.name + Object.keys(C.params).filter((k) => args[k] !== undefined).map((k) => " -" + k).join(""));
          const r = C.fn(this, args, objs || [], out, { toks: toks.slice(1) });
          if (r && r.__fmt) { fmt = r.__fmt; objs = r.objs; } else objs = r == null ? [] : [].concat(r);
          continue;
        }
        if (NATIVE[lc]) { const nargs = toks.slice(1).map((t) => t.k === "list" ? t.v.map((x) => x.v).join(",") : t.k === "param" ? "-" + t.v : t.v); canon.push(lc + " " + nargs.join(" ")); this.curCmd = lc; const lines = []; const o2 = { line: (t, c) => lines.push(text(t, c)), text: (b, c) => String(b).split("\n").forEach((t) => lines.push(text(t, c))), hint: null, set h(v) { out.hint = v; } }; NATIVE[lc](this, nargs, o2, out); objs = lines; continue; }
        throw new PSError(`The term '${name}' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.`, "ObjectNotFound", "CommandNotFoundException");
      }
      this.lastCanon = canon.join(" | ");
      if (raw) return objs || [];
      return { objs: objs || [], fmt };
    }
    runCmd(line, out) {
      const parts = line.match(/"[^"]*"|\S+/g) || []; const name = parts[0].toLowerCase().replace(/\.exe$/, "");
      const args = parts.slice(1).map((a) => a.replace(/^"|"$/g, ""));
      if (name === "powershell" || name === "pwsh") { this.shell = "ps"; out.line("Windows PowerShell"); out.line("Copyright (C) Microsoft Corporation. All rights reserved."); out.line(""); out.line("Install the latest PowerShell for new features and improvements! https://aka.ms/PSWindows"); out.line(""); this.lastCanon = "powershell"; return; }
      if (name === "exit") { if (this.remote) { out.pop = true; return; } out.line("(This command prompt stays open in the lab.)", "dim"); return; }
      if (name === "cls") { out.clear = true; return; }
      if (NATIVE[name]) { this.lastCanon = name + (args.length ? " " + args.join(" ") : ""); const o2 = { line: (t, c) => out.line(t, c), text: (b, c) => out.text(b, c), set h(v) { out.hint = v; } }; NATIVE[name](this, args, o2, out); return; }
      throw new PSError(`'${parts[0]}' is not recognized as an internal or external command,\noperable program or batch file.`);
    }
    hasModule(m) {
      const C = this.cfg; const F = C.features;
      if (m === "ActiveDirectory") return !!C.roles.ad || C.rsat || F.has("RSAT-AD-PowerShell");
      if (m === "GroupPolicy") return !!C.roles.ad || C.rsat || F.has("GPMC");
      if (m === "DnsServer") return !!C.roles.dns || F.has("RSAT-DNS-Server");
      if (m === "DhcpServer") return !!(C.roles.dhcp && C.roles.dhcp.installed) || F.has("RSAT-DHCP");
      if (m === "ADDSDeployment") return F.has("AD-Domain-Services");
      if (m === "Hyper-V") return !!C.hv;
      if (m === "SmbShare") return true;
      if (m === "FileServerResourceManager") return F.has("FS-Resource-Manager");
      if (m === "LAPS") return true;
      if (m === "Graph") return C.mods.has("microsoft.graph");
      if (m === "Autopilot") return C.scripts.has("get-windowsautopilotinfo");
      return true;
    }
    complete(textIn) {
      const m = /(\S*)$/.exec(textIn); const last = m[1]; const before = textIn.slice(0, textIn.length - last.length);
      if (!last) return null;
      if (last.startsWith("-")) {
        const first = textIn.trim().split(/\s+/)[0].toLowerCase(); const C = CMD[ALIAS[first] || first]; if (!C) return null;
        const hits = Object.keys(C.params).filter((p) => p.toLowerCase().startsWith(last.slice(1).toLowerCase())); return hits.length === 1 ? before + "-" + hits[0] + " " : null;
      }
      if (before.trim()) return null;
      const all = Object.values(CMD).map((c) => c.name).concat(Object.keys(NATIVE));
      const hits = all.filter((n) => n.toLowerCase().startsWith(last.toLowerCase()) && (!CMD[n.toLowerCase()] || !CMD[n.toLowerCase()].module || this.hasModule(CMD[n.toLowerCase()].module)));
      if (hits.length === 1) return hits[0] + " ";
      return null;
    }
    help(textIn, out) { const hits = Object.values(CMD).filter((c) => c.name.toLowerCase().includes(textIn.trim().toLowerCase())).slice(0, 12); hits.forEach((c) => out.line(c.name)); }
  }

  // ------------------------------------------------------------------ host networking
  const nicByAlias = (s, alias) => { const n = s.cfg.nics.find((x) => x.name.toLowerCase() === String(alias || "").toLowerCase()) || (!alias ? s.cfg.nics[0] : null); if (!n) throw new PSError(`No MSFT_NetAdapter objects found with property 'Name' equal to '${alias}'.  Verify the value of the property and retry.`, "ObjectNotFound"); return n; };
  const ep = (s, nic) => s.lab.net.endpoints.find((e) => e.dev === s.dev.name && e.ifc === nic.name);
  const linkUp = (s, nic) => { const e = ep(s, nic); return !!(e && e.up); };
  function renew(s, nic) {
    if (!nic.dhcp) return { ok: false, why: "static" };
    s.lab.touch(); if (!linkUp(s, nic)) { nic.ip = null; nic.mask = null; nic.gw = null; return { ok: false, why: "media disconnected" }; }
    const r = s.lab.dhcp(s.dev.name, nic);
    if (r.ok) { Object.assign(nic, { ip: r.ip, mask: r.mask, gw: r.gw, apipa: false, lease: { server: r.server, at: new Date() } }); if (!nic.dnsStatic) nic.dns = r.dns || []; nic.suffix = r.domain || nic.suffix; s.lab.touch(); if (s.cfg.domain) registerDns(s); }
    else { const x = 0xa9fe0000 + ((parseInt(nic.mac.replace(/\./g, "").slice(-4), 16) % 65000) + 256); Object.assign(nic, { ip: x >>> 0, mask: v4.parse("255.255.0.0"), gw: null, apipa: true, lease: null }); if (!nic.dnsStatic) nic.dns = []; }
    s.lab.touch(); return r;
  }
  const suffixOf = (s) => s.cfg.domain || (s.cfg.nics.find((n) => n.suffix) || {}).suffix || "";
  function resolve(s, name) {
    const n = String(name).toLowerCase(); const ip = v4.parse(n); if (ip != null) return { ip, name: n };
    if (n === "localhost") return { ip: v4.parse("127.0.0.1"), name: n };
    if (s.cfg.hosts[n] != null) return { ip: s.cfg.hosts[n], name: n };
    const servers = [...new Set(s.cfg.nics.filter((x) => !x.disabled).flatMap((x) => x.dns || []))];
    const names = n.includes(".") ? [n] : [n + (suffixOf(s) ? "." + suffixOf(s) : ""), n].filter((x, i, a) => a.indexOf(x) === i);
    let lastErr = "NXDOMAIN";
    for (const srv of servers) for (const q of names) {
      const r = s.lab.dns(s.dev.name, q, "A", srv); if (r.rcode === "TIMEOUT") { lastErr = "TIMEOUT"; break; }
      const a = (r.answers || []).filter((x) => x.type === "A").pop(); if (a) return { ip: v4.parse(a.data), name: q, via: r };
      lastErr = r.rcode; if (r.rcode === "NXDOMAIN" || r.rcode === "NOERROR") break;
    }
    if (!servers.length) lastErr = "NOSERVER";
    return { ip: null, err: lastErr };
  }
  function pingText(s, target, count, o) {
    const out = o; count = count || 4; const r = resolve(s, target);
    if (r.ip == null) { out.line(`Ping request could not find host ${target}. Please check the name and try again.`); return false; }
    const shown = v4.parse(target) != null ? target : `${r.name} [${vstr(r.ip)}]`;
    out.line(""); out.line(`Pinging ${shown} with 32 bytes of data:`);
    const nicUp = s.cfg.nics.some((n) => !n.disabled && n.ip != null && linkUp(s, n));
    const fl = nicUp ? s.lab.flow(s.dev.name, r.ip, { proto: "icmp" }) : { ok: false, reason: "general", hops: [] };
    const myIp = fl.src != null ? vstr(fl.src) : vstr((s.cfg.nics.find((n) => n.ip != null) || {}).ip || 0);
    const last = fl.hops && fl.hops.length ? vstr(fl.hops[fl.hops.length - 1].ip) : null;
    // Windows counts every "Reply from" line as received, even an unreachable message
    let line, replied = false;
    if (fl.ok) { replied = true; line = (i) => `Reply from ${vstr(r.ip)}: bytes=32 ${fl.hops.length > 1 ? "time=" + (fl.hops.length + (i % 2)) + "ms" : "time<1ms"} TTL=${ttlFor(s, fl)}`; }
    else if (fl.reason === "general" || (fl.reason === "no-route" && fl.at === s.dev.name) || fl.reason === "no-source") line = () => "PING: transmit failed. General failure. ";
    else if (fl.reason === "arp" && fl.at === s.dev.name) { replied = true; line = () => `Reply from ${myIp}: Destination host unreachable.`; }
    else if (fl.reason === "arp" && last) { replied = true; line = () => `Reply from ${last}: Destination host unreachable.`; }
    else if ((fl.reason === "no-route" || fl.reason === "unroutable" || fl.reason === "acl") && last) { replied = true; line = () => `Reply from ${last}: Destination net unreachable.`; }
    else if (fl.reason === "ttl") { replied = true; line = () => `Reply from ${last || myIp}: TTL expired in transit.`; }
    else line = () => "Request timed out.";
    for (let i = 0; i < count; i++) out.line(line(i));
    const got = replied ? count : 0;
    out.line(""); out.line(`Ping statistics for ${vstr(r.ip)}:`); out.line(`    Packets: Sent = ${count}, Received = ${got}, Lost = ${count - got} (${Math.round((100 * (count - got)) / count)}% loss),`);
    if (fl.ok) { const t = fl.hops.length > 1 ? fl.hops.length : 0; out.line("Approximate round trip times in milli-seconds:"); out.line(`    Minimum = ${t}ms, Maximum = ${t + (fl.hops.length > 1 ? 1 : 0)}ms, Average = ${t}ms`); }
    if (!fl.ok && replied && fl.reason === "arp" && fl.at === s.dev.name) o.h = "Received shows 4 even though nothing answered: Windows counts the unreachable messages as replies. The real clue is the address in front of them.";
    return fl.ok;
  }
  function ttlFor(s, fl) { const d = s.lab.devices[fl.at]; const base = !d ? 64 : d.engine === "ios" ? 255 : d.engine === "win" ? 128 : 64; return base - Math.max(0, fl.hops.length - 1); }

  // ------------------------------------------------------------------ native commands (both shells)
  native("ipconfig", (s, a, o) => {
    const flag = (a[0] || "").toLowerCase();
    if (flag === "/release") { for (const n of s.cfg.nics) if (n.dhcp && !n.disabled) { n.ip = null; n.mask = null; n.gw = null; n.apipa = false; } s.lab.touch(); o.line(""); o.line("Windows IP Configuration"); o.line(""); ipcfg(s, o, false); return; }
    if (flag === "/renew") {
      o.line(""); o.line("Windows IP Configuration"); o.line("");
      for (const n of s.cfg.nics) { if (n.disabled || !n.dhcp) continue; const r = renew(s, n); if (!r.ok) { if (r.why === "media disconnected") o.line(`No operation can be performed on ${n.name} while it has its media disconnected.`); else { o.line(`An error occurred while renewing interface ${n.name} : unable to contact your DHCP server. Request has timed out.`); } } }
      ipcfg(s, o, false); return;
    }
    if (flag === "/flushdns") { s.cfg.dnsCache = []; o.line(""); o.line("Windows IP Configuration"); o.line(""); o.line("Successfully flushed the DNS Resolver Cache."); return; }
    if (flag === "/registerdns") { o.line(""); o.line("Windows IP Configuration"); o.line(""); o.line("Registration of the DNS resource records for all adapters of this computer has been initiated. Any errors will be reported in the Event Viewer in 15 minutes."); registerDns(s); return; }
    if (flag === "/displaydns") { o.line(""); o.line("Windows IP Configuration"); o.line(""); for (const c of s.cfg.dnsCache) { o.line(`    ${c.name}`); o.line("    ----------------------------------------"); o.line(`    Record Name . . . . . : ${c.name}`); o.line(`    Record Type . . . . . : 1`); o.line(`    Time To Live  . . . . : ${c.ttl}`); o.line(`    A (Host) Record . . . : ${c.data}`); o.line(""); } return; }
    o.line(""); o.line("Windows IP Configuration"); o.line(""); ipcfg(s, o, flag === "/all");
  });
  function ipcfg(s, o, all) {
    const C = s.cfg;
    if (all) { o.line(`   Host Name . . . . . . . . . . . . : ${C.hostname}`); o.line(`   Primary Dns Suffix  . . . . . . . : ${C.domain || ""}`); o.line("   Node Type . . . . . . . . . . . . : Hybrid"); o.line(`   IP Routing Enabled. . . . . . . . : No`); o.line(`   WINS Proxy Enabled. . . . . . . . : No`); if (C.domain) o.line(`   DNS Suffix Search List. . . . . . : ${C.domain}`); o.line(""); }
    for (const n of C.nics) {
      o.line(`${n.wifi ? "Wireless LAN" : "Ethernet"} adapter ${n.name}:`); o.line("");
      const up = !n.disabled && linkUp(s, n);
      if (!up) { o.line("   Media State . . . . . . . . . . . : Media disconnected"); o.line(`   Connection-specific DNS Suffix  . : `); if (all) { o.line(`   Description . . . . . . . . . . . : ${n.desc}`); o.line(`   Physical Address. . . . . . . . . : ${macDashes(n.mac)}`); o.line(`   DHCP Enabled. . . . . . . . . . . : ${n.dhcp ? "Yes" : "No"}`); o.line("   Autoconfiguration Enabled . . . . : Yes"); } o.line(""); continue; }
      o.line(`   Connection-specific DNS Suffix  . : ${n.suffix || ""}`);
      if (all) { o.line(`   Description . . . . . . . . . . . : ${n.desc}`); o.line(`   Physical Address. . . . . . . . . : ${macDashes(n.mac)}`); o.line(`   DHCP Enabled. . . . . . . . . . . : ${n.dhcp ? "Yes" : "No"}`); o.line("   Autoconfiguration Enabled . . . . : Yes"); }
      o.line(`   Link-local IPv6 Address . . . . . : ${v6.str(v6.linkLocal(n.mac)).toLowerCase()}%${n.ifIndex}${all ? "(Preferred) " : ""}`);
      if (n.ip != null) { o.line(`   ${n.apipa ? "Autoconfiguration IPv4 Address. ." : "IPv4 Address. . . . . . . . . . ."} : ${vstr(n.ip)}${all ? "(Preferred) " : ""}`); o.line(`   Subnet Mask . . . . . . . . . . . : ${vstr(n.mask)}`); }
      if (all && n.dhcp && n.lease) { const t = n.lease.at; o.line(`   Lease Obtained. . . . . . . . . . : ${wlong(t)}`); o.line(`   Lease Expires . . . . . . . . . . : ${wlong(new Date(+t + 8 * 3600000))}`); }
      o.line(`   Default Gateway . . . . . . . . . : ${n.gw != null ? vstr(n.gw) : ""}`);
      if (all && n.dhcp && n.lease) o.line(`   DHCP Server . . . . . . . . . . . : ${vstr(n.lease.server)}`);
      if (all) { const d = n.dns || []; o.line(`   DNS Servers . . . . . . . . . . . : ${d.length ? vstr(d[0]) : "fec0:0:0:ffff::1%1"}`); d.slice(1).forEach((x) => o.line(`                                       ${vstr(x)}`)); o.line("   NetBIOS over Tcpip. . . . . . . . : Enabled"); }
      o.line("");
    }
  }
  function registerDns(s) {
    const dom = s.cfg.domain; if (!dom) return; const n = s.cfg.nics.find((x) => x.ip != null && !x.apipa); if (!n) return;
    for (const srv of n.dns || []) { const fl = s.lab.flow(s.dev.name, srv, { proto: "udp", dport: 53 }); if (!fl.ok) continue; const d = s.lab.devices[fl.at]; const Z = d.cfg.roles && d.cfg.roles.dns && d.cfg.roles.dns.zones[dom]; if (!Z) continue; const h = s.cfg.hostname.toLowerCase(); Z.records = Z.records.filter((r) => !(r.name === h && r.type === "A")); Z.records.push({ name: h, type: "A", data: vstr(n.ip), dynamic: true }); break; }
  }
  native("ping", (s, a, o) => {
    let count = 4, target = null; for (let i = 0; i < a.length; i++) { const w = a[i].toLowerCase(); if (w === "-n" || w === "/n") count = Math.min(20, +a[++i] || 4); else if (w === "-t") count = 8; else if (w === "-4" || w === "-6" || w === "-a") continue; else if (w === "-l" || w === "-w" || w === "-i") i++; else target = a[i]; }
    if (!target) { o.line("Usage: ping [-t] [-a] [-n count] [-l size] target_name"); return; }
    pingText(s, target, count, o);
  });
  native("tracert", (s, a, o) => {
    const target = a.filter((x) => !/^[-/]/.test(x)).pop(); if (!target) { o.line("Usage: tracert [-d] [-h maximum_hops] target_name"); return; }
    const r = resolve(s, target); if (r.ip == null) { o.line(`Unable to resolve target system name ${target}.`); return; }
    o.line(""); o.line(`Tracing route to ${v4.parse(target) != null ? target : r.name + " [" + vstr(r.ip) + "]"}`); o.line("over a maximum of 30 hops:"); o.line("");
    const tr = s.lab.trace(s.dev.name, r.ip); const hops = tr.hops;
    hops.forEach((hp, i) => o.line(!hp.answers ? `  ${String(i + 1).padStart(2)}     *        *        *     Request timed out.` : `  ${String(i + 1).padStart(2)}    ${i ? (i * 4 + 1) + " ms" : "<1 ms"}    ${i ? (i * 4 + 2) + " ms" : "<1 ms"}    ${i ? (i * 4 + 1) + " ms" : "<1 ms"}  ${vstr(hp.ip)}${hp.flag === "N" ? " reports: Destination net unreachable." : hp.flag === "X" ? " reports: Destination protocol unreachable." : ""}`));
    if (!tr.ok) { if (!hops.some((h) => h.flag)) for (let i = hops.length; i < hops.length + 3; i++) o.line(`  ${String(i + 1).padStart(2)}     *        *        *     Request timed out.`); o.line(""); o.line("Trace complete."); return; }
    o.line(""); o.line("Trace complete.");
  });
  native("pathping", (s, a, o) => NATIVE.tracert(s, a, o));
  native("nslookup", (s, a, o) => {
    let type = "A"; const rest = []; for (const x of a) { const m = /^-(?:type|q|querytype)=(\w+)$/i.exec(x); if (m) type = m[1].toUpperCase(); else rest.push(x); }
    const name = rest[0]; let server = rest[1] ? (v4.parse(rest[1]) ?? resolve(s, rest[1]).ip) : null;
    const servers = [...new Set(s.cfg.nics.filter((x) => !x.disabled).flatMap((x) => x.dns || []))];
    if (server == null) server = servers[0];
    if (server == null) { o.line("*** Can't find server address for default server."); o.line("Default Server:  UnKnown"); o.line("Address:  ::1"); o.line(""); if (name) o.line(`*** UnKnown can't find ${name}: No response from server`); o.h = "This computer has no DNS server configured. Check the adapter settings or the DHCP scope options."; return; }
    // reverse lookup for the server's own name, as nslookup does
    const ptrName = vstr(server).split(".").reverse().join(".") + ".in-addr.arpa";
    const pr = s.lab.dns(s.dev.name, ptrName, "PTR", server);
    if (pr.rcode === "TIMEOUT") { o.line("DNS request timed out."); o.line("    timeout was 2 seconds."); o.line("Default Server:  UnKnown"); o.line(`Address:  ${vstr(server)}`); o.line(""); if (name) { o.line("DNS request timed out."); o.line("    timeout was 2 seconds."); o.line(`*** Request to UnKnown timed-out`); } return; }
    const ptr = (pr.answers || []).find((x) => x.type === "PTR");
    const srvDev = s.lab.devices[s.lab.flow(s.dev.name, server, { proto: "udp", dport: 53 }).at];
    const srvName = ptr ? ptr.data : srvDev && srvDev.engine === "cloud" ? pr.serverName : "UnKnown";
    o.line(`Server:  ${String(srvName).replace(/\.$/, "")}`); o.line(`Address:  ${vstr(server)}`); o.line("");
    if (!name) return;
    let q = name; const ipq = v4.parse(name); if (ipq != null) { q = name.split(".").reverse().join(".") + ".in-addr.arpa"; type = "PTR"; }
    else if (!name.includes(".") && suffixOf(s)) q = name + "." + suffixOf(s);
    const r = s.lab.dns(s.dev.name, q, type, server);
    if (r.rcode === "TIMEOUT") { o.line("DNS request timed out."); o.line("    timeout was 2 seconds."); o.line(`*** Request to ${String(srvName).replace(/\.$/, "")} timed-out`); return; }
    if (!r.answers.length) { o.line(`*** ${String(srvName).replace(/\.$/, "")} can't find ${name}: ${r.rcode === "NXDOMAIN" ? "Non-existent domain" : r.rcode === "SERVFAIL" ? "Server failed" : "No answer"}`); return; }
    if (!r.aa) o.line("Non-authoritative answer:");
    const cn = r.answers.filter((x) => x.type === "CNAME"); const as = r.answers.filter((x) => x.type === "A" || x.type === "AAAA");
    if (type === "A" || type === "AAAA" || type === "ANY") { o.line(`Name:    ${(cn.length ? cn[cn.length - 1].data : q).replace(/\.$/, "")}`); if (as.length === 1) o.line(`Address:  ${as[0].data}`); else { o.line(`Addresses:  ${as[0] ? as[0].data : ""}`); as.slice(1).forEach((x) => o.line(`          ${x.data}`)); } if (cn.length) o.line(`Aliases:  ${q}`); o.line(""); return; }
    for (const x of r.answers) {
      if (x.type === "MX") o.line(`${x.name}\tMX preference = ${x.prio || 10}, mail exchanger = ${x.data}`);
      else if (x.type === "SRV") { const [pri, w, port, tgt] = x.data.split(" "); o.line(`${x.name}\tSRV service location:`); o.line(`          priority       = ${pri}`); o.line(`          weight         = ${w}`); o.line(`          port           = ${port}`); o.line(`          svr hostname   = ${tgt.replace(/\.$/, "")}`); }
      else if (x.type === "PTR") o.line(`${x.name}\tname = ${x.data}`);
      else if (x.type === "NS") o.line(`${x.name}\tnameserver = ${x.data}`);
      else if (x.type === "CNAME") o.line(`${x.name}\tcanonical name = ${x.data}`);
      else o.line(`${x.name}\t${x.type} = ${x.data}`);
    }
  });
  native("arp", (s, a, o) => {
    const N = s.lab.net; for (const n of s.cfg.nics) { const e = ep(s, n); if (!e || !e.up || n.ip == null) continue; o.line(""); o.line(`Interface: ${vstr(n.ip)} --- 0x${n.ifIndex.toString(16)}`); o.line("  Internet Address      Physical Address      Type");
      for (const x of N.endpoints) if (x.seg === e.seg && x !== e && x.up && x.ip != null && v4.inNet(x.ip, n.ip, n.mask)) o.line(`  ${vstr(x.ip).padEnd(22)}${macDashes(x.mac).toLowerCase().padEnd(22)}dynamic`);
      o.line(`  ${vstr(v4.bcast(n.ip, n.mask)).padEnd(22)}ff-ff-ff-ff-ff-ff     static`); }
  });
  native("route", (s, a, o) => { o.line("==========================================================================="); o.line("IPv4 Route Table"); o.line("==========================================================================="); o.line("Active Routes:"); o.line("Network Destination        Netmask          Gateway       Interface  Metric"); for (const n of s.cfg.nics) if (n.ip != null) { if (n.gw != null) o.line(`          0.0.0.0          0.0.0.0     ${vstr(n.gw).padEnd(14)}${vstr(n.ip).padStart(13)}     25`); o.line(`${vstr(v4.net(n.ip, n.mask)).padStart(17)}  ${vstr(n.mask).padStart(15)}         On-link  ${vstr(n.ip).padStart(13)}    281`); } o.line("==========================================================================="); });
  native("netstat", (s, a, o) => { o.line(""); o.line("Active Connections"); o.line(""); o.line("  Proto  Local Address          Foreign Address        State"); for (const p of s.cfg.services.tcp || []) o.line(`  TCP    0.0.0.0:${String(p).padEnd(15)}0.0.0.0:0              LISTENING`); });
  native("hostname", (s, a, o) => o.line(s.cfg.hostname));
  native("whoami", (s, a, o) => { const u = s.cfg.domain ? `${(s.cfg.domainNetbios || s.cfg.domain.split(".")[0]).toLowerCase()}\\${s.cfg.user.toLowerCase()}` : `${s.cfg.hostname.toLowerCase()}\\${s.cfg.user.toLowerCase()}`; if ((a[0] || "").toLowerCase() === "/upn") { o.line(s.cfg.domain ? `${s.cfg.user.toLowerCase()}@${s.cfg.domain}` : "ERROR: Unable to get User Principal Name (UPN) as the current logged-on user is not a domain user."); return; } o.line(u); });
  native("getmac", (s, a, o) => { o.line(""); o.line("Physical Address    Transport Name"); o.line("=================== =========================================================="); for (const n of s.cfg.nics) o.line(`${macDashes(n.mac).padEnd(20)}${n.disabled ? "Disconnected" : "\\Device\\Tcpip_{" + guid(n.mac) + "}"}`); });
  native("systeminfo", (s, a, o) => { const C = s.cfg; o.line(""); o.line(`Host Name:                     ${C.hostname}`); o.line(`OS Name:                       ${C.os}`); o.line(`OS Version:                    10.0.${C.build} N/A Build ${C.build.split(".")[0]}`); o.line(`OS Configuration:              ${C.roles.ad ? "Primary Domain Controller" : C.domain ? "Member " + (s.dev.type === "server" ? "Server" : "Workstation") : "Standalone Workstation"}`); o.line(`Domain:                        ${C.domain || "WORKGROUP"}`); o.line(`Logon Server:                  \\\\${C.domain ? "DC01" : C.hostname}`); o.line(`Hotfix(s):                     3 Hotfix(s) Installed.`); });
  native("ver", (s, a, o) => { o.line(""); o.line(`Microsoft Windows [Version 10.0.${s.cfg.build}]`); });
  native("winver", (s, a, o) => o.line(`${s.cfg.os}, Version ${s.cfg.version} (OS Build ${s.cfg.build})`));
  native("echo", (s, a, o) => o.line(a.join(" ")));
  native("cmd", (s, a, o, out) => { s.shell = "cmd"; s.cwd = `C:\\Users\\${s.cfg.user}`; o.line(`Microsoft Windows [Version 10.0.${s.cfg.build}]`); o.line("(c) Microsoft Corporation. All rights reserved."); });
  native("exit", (s, a, o, out) => { if (s.remote) { out.pop = true; return; } if (s.shell === "ps" && s.parentShell === "cmd") { s.shell = "cmd"; return; } o.line("(The lab keeps this window open.)", "dim"); });
  native("gpupdate", (s, a, o) => {
    o.line("Updating policy..."); o.line("");
    const r = gpApply(s);
    if (!r.ok) { o.line("Computer policy could not be updated successfully. The following errors were encountered:", "err"); o.line(""); o.line(r.why, "err"); o.line(""); o.line("User Policy could not be updated successfully. The following errors were encountered:", "err"); o.line(""); o.line(r.why, "err"); return; }
    o.line("Computer Policy update has completed successfully."); o.line("User Policy update has completed successfully."); o.line("");
  });
  native("gpresult", (s, a, o) => {
    const scope = a.map((x) => x.toLowerCase()); if (!scope.some((x) => x === "/r" || x === "/v" || x === "/z")) { o.line("ERROR: Invalid Syntax. Type \"GPRESULT /?\" for usage."); return; }
    const C = s.cfg; if (!C.domain) { o.line(""); o.line("INFO: The user \"" + C.user + "\" does not have RSoP data."); return; }
    const g = C.gp; const comp = !scope.includes("user"); const user = !scope.includes("computer");
    o.line(""); o.line("Microsoft (R) Windows (R) Operating System Group Policy Result tool v2.0"); o.line("© Microsoft Corporation. All rights reserved."); o.line(""); o.line(`Created on ${wd(new Date())} at ${hms(new Date())}`); o.line(""); o.line("");
    o.line(`RSOP data for ${C.domain.split(".")[0].toUpperCase()}\\${C.user} on ${C.hostname} : Logging Mode`); o.line("-------------------------------------------------------------------"); o.line("");
    o.line(`OS Configuration:            Member Workstation`); o.line(`OS Version:                  10.0.${C.build.split(".")[0]}`); o.line(`Site Name:                   Default-First-Site-Name`); o.line(`Roaming Profile:             N/A`); o.line(`Local Profile:               C:\\Users\\${C.user}`); o.line(`Connected over a slow link?: No`); o.line("");
    if (comp) { o.line(""); o.line("COMPUTER SETTINGS"); o.line("------------------"); o.line(`    ${g.compDn || "CN=" + C.hostname + ",CN=Computers," + dn(C.domain)}`); o.line(`    Last time Group Policy was applied: ${g.at ? wt(g.at) : "N/A"}`); o.line(`    Group Policy was applied from:      DC01.${C.domain}`); o.line(""); o.line("    Applied Group Policy Objects"); o.line("    -----------------------------"); (g.applied.filter((x) => x.scope !== "user").map((x) => x.name).concat(["Local Group Policy"]).forEach((n) => o.line("        " + n))); o.line(""); if (g.denied.some((d) => d.scope !== "user")) { o.line("    The following GPOs were not applied because they were filtered out"); o.line("    -------------------------------------------------------------------"); for (const d of g.denied.filter((x) => x.scope !== "user")) { o.line("        " + d.name); o.line("            Filtering:  " + d.why); o.line(""); } } }
    if (user) { o.line(""); o.line("USER SETTINGS"); o.line("--------------"); o.line(`    CN=${C.user},${g.userOu || "CN=Users," + dn(C.domain)}`); o.line(""); o.line("    Applied Group Policy Objects"); o.line("    -----------------------------"); g.applied.filter((x) => x.scope !== "computer").forEach((x) => o.line("        " + x.name)); o.line("        Local Group Policy"); o.line(""); const du = g.denied.filter((x) => x.scope === "user"); if (du.length) { o.line("    The following GPOs were not applied because they were filtered out"); o.line("    -------------------------------------------------------------------"); for (const d of du) { o.line("        " + d.name); o.line("            Filtering:  " + d.why); o.line(""); } } }
  });
  function findDc(s) {
    const C = s.cfg; if (!C.domain) return null;
    for (const srv of [...new Set(C.nics.flatMap((n) => n.dns || []))]) {
      const r = s.lab.dns(s.dev.name, `_ldap._tcp.dc._msdcs.${C.domain}`, "SRV", srv);
      const a = r.answers && r.answers.find((x) => x.type === "SRV");
      if (a) { const host = a.data.split(" ")[3].replace(/\.$/, ""); const ar = s.lab.dns(s.dev.name, host, "A", srv); const ip = ar.answers && ar.answers.find((x) => x.type === "A"); if (ip) { const fl = s.lab.flow(s.dev.name, v4.parse(ip.data), { proto: "tcp", dport: 389 }); if (fl.ok) return { dev: s.lab.devices[fl.at], ip: v4.parse(ip.data), host }; } }
    }
    return null;
  }
  // Group Policy processing: local, site, domain, then each OU down to the object (LSDOU)
  function gpApply(s) {
    const C = s.cfg; if (!C.domain) return { ok: false, why: "The processing of Group Policy failed because this computer is not joined to a domain." };
    const dc = findDc(s); if (!dc) return { ok: false, why: "The processing of Group Policy failed. Windows attempted to read the file \\\\" + C.domain + "\\SysVol\\" + C.domain + "\\Policies\\{31B2F340-016D-11D2-945F-00C04FB984F9}\\gpt.ini from a domain controller and was not successful. Group Policy settings may not be applied until this event is resolved. This issue may be transient and could be caused by one or more of the following:\na) Name Resolution/Network Connectivity to the current domain controller.\nb) File Replication Service Latency.\nc) The Distributed File System (DFS) client has been disabled." };
    if ((C.time.skew || 0) > 5) return { ok: false, why: "The processing of Group Policy failed. Windows could not authenticate to the Active Directory service on a domain controller. (LDAP Bind function call failed). Look in the details tab for error code and description." };
    if (!C.secureChannel) return { ok: false, why: "The processing of Group Policy failed because of lack of network connectivity to a domain controller. The trust relationship between this workstation and the primary domain failed." };
    const ad = dc.dev.cfg.roles.ad; const comp = ad.computers[C.hostname.toLowerCase()]; const user = ad.users[C.user.toLowerCase()];
    const compDn = comp ? comp.dn : `CN=${C.hostname},CN=Computers,${ad.dn}`; const userDn = user ? user.dn : `CN=${C.user},CN=Users,${ad.dn}`;
    const res = { applied: [], denied: [], at: new Date(), compDn, userOu: userDn.split(",").slice(1).join(",") };
    const chain = (objDn) => { const parts = objDn.split(","); const out = []; for (let i = parts.length - 1; i >= 1; i--) { const sub = parts.slice(i).join(","); if (/^(OU|DC)=/i.test(parts[i]) && sub.toUpperCase().startsWith(parts[i].toUpperCase())) out.push(sub); } return out.filter((x) => /^OU=/i.test(x) || x.toLowerCase() === ad.dn.toLowerCase()); };
    const groupsOf = (sam, isComp) => { const out = new Set(["authenticated users", isComp ? "domain computers" : "domain users"]); for (const [k, g] of Object.entries(ad.groups)) if (g.members.has(sam)) out.add(k); return out; };
    const evalFor = (objDn, sam, isComp) => {
      const containers = chain(objDn).sort((a, b) => a.split(",").length - b.split(",").length);
      let list = []; let blockedAt = -1;
      containers.forEach((c, i) => { if (ad.blocked.has(c) && i > 0) blockedAt = i; });
      containers.forEach((c, i) => { for (const l of ad.links[c] || []) list.push({ l, i, c }); });
      const mine = groupsOf(sam, isComp);
      for (const { l, i } of list) {
        const g = ad.gpos[l.gpo]; if (!g) continue;
        if (blockedAt > 0 && i < blockedAt && !l.enforced) { continue; }
        if (!l.enabled) { res.denied.push({ name: g.name, why: "Disabled (Link)", scope: isComp ? "computer" : "user" }); continue; }
        if (g.status === "AllSettingsDisabled" || (isComp && g.status === "ComputerSettingsDisabled") || (!isComp && g.status === "UserSettingsDisabled")) { res.denied.push({ name: g.name, why: "Disabled (GPO)", scope: isComp ? "computer" : "user" }); continue; }
        if (![...g.filter].some((f) => mine.has(f) || f === sam)) { res.denied.push({ name: g.name, why: "Denied (Security)", scope: isComp ? "computer" : "user" }); continue; }
        const relevant = !g.settings.length || g.settings.some((x) => (x.scope || "computer") === (isComp ? "computer" : "user"));
        if (!relevant && g.settings.length) { res.denied.push({ name: g.name, why: "Not Applied (Empty)", scope: isComp ? "computer" : "user" }); continue; }
        if (!res.applied.some((x) => x.name === g.name && x.scope === (isComp ? "computer" : "user"))) res.applied.push({ name: g.name, scope: isComp ? "computer" : "user", settings: g.settings });
      }
    };
    evalFor(compDn, C.hostname.toLowerCase(), true); evalFor(userDn, C.user.toLowerCase(), false);
    const seen = new Set(); res.denied = res.denied.filter((d) => { if (res.applied.some((a) => a.name === d.name && a.scope === d.scope)) return false; const k = d.name + "|" + d.scope; if (seen.has(k)) return false; seen.add(k); return true; });
    C.gp = res; C.policies = res.applied.flatMap((a) => a.settings || []);
    for (const st of C.policies) if (st.drive) (C.drives = C.drives || {})[st.drive] = st.path; else if (st.printer) (C.printers = C.printers || new Set()).add(st.printer);
    return { ok: true };
  }
  native("dsregcmd", (s, a, o) => {
    const C = s.cfg; const f = (a[0] || "").toLowerCase();
    if (f === "/join") { if (C.join === "domain" && C.hybridReady) { C.join = "hybrid"; C.deviceId = C.deviceId || guid(C.hostname).toLowerCase(); o.line("Join request ID: " + guid("req" + C.hostname).toLowerCase()); o.line("The device was successfully joined."); } else { o.line("DSREG: Hybrid join failed.", "err"); o.line(C.join !== "domain" ? "The device is not joined to an on-premises domain." : "The service connection point is not configured or Microsoft Entra Connect has not synced this computer object yet.", "err"); } return; }
    if (f === "/leave") { C.join = C.domain ? "domain" : "none"; o.line("Leaving the Microsoft Entra tenant. The device is no longer joined."); return; }
    if (f !== "/status") { o.line("DSREGCMD switches"); o.line("                        /? : Displays the help message for DSREGCMD"); o.line("                   /status : Displays the device join status"); o.line("                     /join : Schedules and monitors the Autojoin task to Hybrid Join the device"); o.line("                    /leave : Performs Hybrid Unjoin"); o.line("                    /debug : Displays debug messages"); return; }
    const entra = C.join === "entra" || C.join === "hybrid"; const T = C.tenant || s.lab.tenant || {};
    o.line("+----------------------------------------------------------------------+"); o.line("| Device State                                                         |"); o.line("+----------------------------------------------------------------------+"); o.line("");
    o.line(`             AzureAdJoined : ${entra ? "YES" : "NO"}`); o.line(`          EnterpriseJoined : NO`); o.line(`              DomainJoined : ${C.domain ? "YES" : "NO"}`); if (C.domain) o.line(`                DomainName : ${C.domain.split(".")[0].toUpperCase()}`); o.line(`               Virtual Desktop : NOT SET`); o.line(`               Device Name : ${C.hostname}${C.domain ? "." + C.domain : ""}`); o.line("");
    if (entra) { o.line("+----------------------------------------------------------------------+"); o.line("| Device Details                                                       |"); o.line("+----------------------------------------------------------------------+"); o.line(""); o.line(`                  DeviceId : ${C.deviceId || guid(C.hostname).toLowerCase()}`); o.line(`                Thumbprint : 9A1C3F0B2E7D44A8B5E6F70C1D2E3F4A5B6C7D8E`); o.line(`              KeyContainerId : ${guid("kc" + C.hostname).toLowerCase()}`); o.line(`               KeyProvider : Microsoft Platform Crypto Provider`); o.line(`              TpmProtected : YES`); o.line(`          DeviceAuthStatus : SUCCESS`); o.line(""); }
    o.line("+----------------------------------------------------------------------+"); o.line("| Tenant Details                                                       |"); o.line("+----------------------------------------------------------------------+"); o.line("");
    if (entra) { o.line(`                TenantName : ${T.name || "Northwind Schools"}`); o.line(`                  TenantId : ${T.id || "5f3a9c1e-2b7d-4e8a-9c0f-1a2b3c4d5e6f"}`); o.line(`                       Idp : login.windows.net`); o.line(`               AuthCodeUrl : https://login.microsoftonline.com/${T.id || "5f3a9c1e-2b7d-4e8a-9c0f-1a2b3c4d5e6f"}/oauth2/authorize`); o.line(`                    MdmUrl : ${C.mdm && C.mdm.enrolled ? "https://enrollment.manage.microsoft.com/enrollmentserver/discovery.svc" : ""}`); o.line(`                 MdmTouUrl : ${C.mdm && C.mdm.enrolled ? "https://portal.manage.microsoft.com/TermsofUse.aspx" : ""}`); }
    o.line(""); o.line("+----------------------------------------------------------------------+"); o.line("| User State                                                           |"); o.line("+----------------------------------------------------------------------+"); o.line("");
    o.line(`                    NgcSet : ${C.whfb ? "YES" : "NO"}`); o.line(`           WorkplaceJoined : ${C.join === "registered" ? "YES" : "NO"}`); o.line(`             WamDefaultSet : ${entra ? "YES" : "NO"}`); o.line(""); o.line("+----------------------------------------------------------------------+"); o.line("| SSO State                                                            |"); o.line("+----------------------------------------------------------------------+"); o.line(""); o.line(`                AzureAdPrt : ${entra ? "YES" : "NO"}`); o.line(`       AzureAdPrtUpdateTime : ${entra ? new Date().toISOString().slice(0, 19).replace("T", " ") + ".000 UTC" : ""}`); o.line("");
    if (C.join === "domain" && !entra) o.h = "The device is domain joined but not Microsoft Entra hybrid joined. Check the service connection point, Entra Connect sync of the computer's OU, and the Automatic-Device-Join scheduled task.";
  });
  native("manage-bde", (s, a, o) => {
    const B = s.cfg.bitlocker.C; const f = (a[0] || "").toLowerCase(); o.line("BitLocker Drive Encryption: Configuration Tool version 10.0.26100"); o.line("Copyright (C) 2013 Microsoft Corporation. All rights reserved."); o.line("");
    if (f === "-status") { o.line("Disk volumes that can be protected with"); o.line("BitLocker Drive Encryption:"); o.line("Volume C: [OS]"); o.line("[OS Volume]"); o.line(""); o.line("    Size:                 237.85 GB"); o.line("    BitLocker Version:    " + (B.status === "FullyDecrypted" ? "None" : "2.0")); o.line("    Conversion Status:    " + (B.status === "FullyEncrypted" ? "Used Space Only Encrypted" : B.status === "EncryptionInProgress" ? "Encryption in Progress" : "Fully Decrypted")); o.line(`    Percentage Encrypted: ${B.status === "FullyEncrypted" ? "100.0" : B.status === "EncryptionInProgress" ? "37.4" : "0.0"}%`); o.line("    Encryption Method:    " + (B.method || "None")); o.line("    Protection Status:    " + (B.protection === "On" ? "Protection On" : "Protection Off")); o.line("    Lock Status:          Unlocked"); o.line("    Identification Field: Unknown"); o.line("    Key Protectors:" + (B.protectors.length ? "" : "       None Found")); B.protectors.forEach((p) => o.line("        " + p.type)); return; }
    if (f === "-protectors" && (a[1] || "").toLowerCase() === "-get") { o.line("Volume C: [OS]"); o.line("All Key Protectors"); o.line(""); if (!B.protectors.length) { o.line("ERROR: No key protectors found."); return; } for (const p of B.protectors) { o.line("    " + p.type + ":"); o.line("      ID: {" + p.id + "}"); if (p.pw) { o.line("      Password:"); o.line("        " + p.pw); } o.line(""); } return; }
    o.line("ERROR: An error occurred (code 0x80070057):"); o.line("The parameter is incorrect.");
  });
  native("nltest", (s, a, o) => {
    const f = (a[0] || "").toLowerCase(); const C = s.cfg;
    if (f.startsWith("/dsgetdc:")) { const dc = findDc(s); if (!dc) { o.line("Getting DC name failed: Status = 1355 0x54b ERROR_NO_SUCH_DOMAIN"); return; } o.line(`           DC: \\\\${dc.host.split(".")[0].toUpperCase()}.${C.domain}`); o.line(`      Address: \\\\${vstr(dc.ip)}`); o.line(`     Dom Guid: ${guid(C.domain).toLowerCase()}`); o.line(`     Dom Name: ${C.domain}`); o.line(`  Forest Name: ${C.domain}`); o.line(` Dc Site Name: Default-First-Site-Name`); o.line(`Our Site Name: Default-First-Site-Name`); o.line(`        Flags: PDC GC DS LDAP KDC TIMESERV WRITABLE DNS_DC DNS_DOMAIN DNS_FOREST CLOSE_SITE FULL_SECRET WS DS_8 DS_9 DS_10 KEYLIST`); o.line("The command completed successfully"); return; }
    if (f.startsWith("/sc_verify:") || f.startsWith("/sc_query:")) { const dc = findDc(s); if (!dc) { o.line("I_NetLogonControl failed: Status = 1355 0x54b ERROR_NO_SUCH_DOMAIN"); return; } o.line("Flags: b0 HAS_IP  HAS_TIMESERV"); o.line(`Trusted DC Name \\\\${dc.host.split(".")[0].toUpperCase()}.${C.domain}`); o.line(`Trusted DC Connection Status Status = ${C.secureChannel ? "0 0x0 NERR_Success" : "5 0x5 ERROR_ACCESS_DENIED"}`); o.line(`Trust Verification Status = ${C.secureChannel ? "0 0x0 NERR_Success" : "1786 0x6fa ERROR_NO_TRUST_LSA_SECRET"}`); o.line(C.secureChannel ? "The command completed successfully" : "The command completed successfully"); return; }
    o.line("Usage: nltest [/OPTIONS]");
  });
  native("sconfig", (s, a, o) => {
    const C = s.cfg; if (s.dev.type !== "server") { o.line("'sconfig' is not recognized as an internal or external command,"); o.line("operable program or batch file."); return; }
    const row = (n, label, val) => o.line(`  ${(n + ")").padEnd(4)}${label.padEnd(36)}${val || ""}`);
    o.line("=".repeat(79)); o.line(`               Welcome to ${C.os.replace("Microsoft ", "")}`); o.line("=".repeat(79)); o.line("");
    row(1, "Domain/workgroup:", C.domain ? `Domain: ${C.domain}` : "Workgroup: WORKGROUP"); row(2, "Computer name:", C.hostname); row(3, "Add local administrator"); row(4, "Remote management:", C.remoting !== false ? "Enabled" : "Disabled"); row(5, "Update setting:", "Download only"); row(6, "Install updates"); row(7, "Remote desktop:", "Disabled"); row(8, "Network settings"); row(9, "Date and time"); row(10, "Telemetry setting:", "Required"); row(11, "Windows activation"); row(12, "Log off user"); row(13, "Restart server"); row(14, "Shut down server"); row(15, "Exit to command line (PowerShell)");
    o.line(""); o.line("Enter number to select an option:");
    o.h = "The lab shows the menu only. Each option has a PowerShell equivalent: 1 Add-Computer, 2 Rename-Computer, 4 Enable-PSRemoting, 8 New-NetIPAddress and Set-DnsClientServerAddress, 13 Restart-Computer.";
  });
  native("w32tm", (s, a, o) => {
    const f = a.join(" ").toLowerCase(); const T = s.cfg.time;
    if (f.includes("/query") && f.includes("/status")) { o.line("Leap Indicator: 0(no warning)"); o.line("Stratum: " + (T.ok ? "4 (secondary reference - syncd by (S)NTP)" : "1 (primary reference - syncd by radio clock)")); o.line("Precision: -23 (119.209ns per tick)"); o.line("Root Delay: 0.0312500s"); o.line("Root Dispersion: " + (T.ok ? "0.1037521s" : "10.0000000s")); o.line("ReferenceId: 0x0A006314"); o.line("Last Successful Sync Time: " + (T.ok ? wt(new Date(Date.now() - 600000)) : "unspecified")); o.line("Source: " + (T.ok ? T.source : "Local CMOS Clock")); o.line("Poll Interval: 10 (1024s)"); return; }
    if (f.includes("/query") && f.includes("/source")) { o.line(T.ok ? T.source : "Local CMOS Clock"); return; }
    const running = s.cfg.svcState && s.cfg.svcState.w32time ? s.cfg.svcState.w32time === "Running" : T.ok;
    if (f.includes("/stripchart")) { const m = /\/computer:(\S+)/.exec(f); const host = m ? m[1] : null; const r = host ? resolve(s, host) : { ip: null }; if (r.ip == null || !s.lab.flow(s.dev.name, r.ip, { proto: "udp", dport: 123 }).ok && !s.lab.flow(s.dev.name, r.ip, { proto: "icmp" }).ok) { o.line(`Tracking ${host || "(none)"} [unresolved].`); o.line("error: 0x800705B4"); return; } o.line(`Tracking ${host} [${vstr(r.ip)}:123].`); o.line("Collecting 3 samples."); o.line(`The current time is ${wt(new Date())}.`); const off = (T.skew || 0) * 60; for (let i = 0; i < 3; i++) o.line(`${new Date(Date.now() + i * 2000).toTimeString().slice(0, 8)}, ${off >= 0 ? "+" : "-"}${Math.abs(off + i * 0.0001).toFixed(7)}s`); return; }
    if (f.includes("/resync") && !running) { o.line("The following error occurred: The service has not been started. (0x80070426)"); return; }
    if (f.includes("/resync")) { const dc = findDc(s); if (s.cfg.domain && dc) { T.ok = true; T.skew = 0; T.source = `${dc.host.split(".")[0].toUpperCase()}.${s.cfg.domain}`; o.line("Sending resync command to local computer"); o.line("The command completed successfully."); } else { o.line("Sending resync command to local computer"); o.line("The computer did not resync because no time data was available."); } return; }
    o.line("w32tm [/? | /register | /unregister ]");
  });
  native("klist", (s, a, o) => { const C = s.cfg; o.line(""); o.line("Current LogonId is 0:0x3e7b4"); o.line(""); if (!C.domain || !C.secureChannel || (C.time.skew || 0) > 5) { o.line("Cached Tickets: (0)"); return; } o.line("Cached Tickets: (2)"); o.line(""); o.line(`#0>     Client: ${C.user} @ ${C.domain.toUpperCase()}`); o.line(`        Server: krbtgt/${C.domain.toUpperCase()} @ ${C.domain.toUpperCase()}`); o.line("        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96"); o.line(""); o.line(`#1>     Client: ${C.user} @ ${C.domain.toUpperCase()}`); o.line(`        Server: cifs/DC01.${C.domain} @ ${C.domain.toUpperCase()}`); o.line("        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96"); });
  native("net", (s, a, o) => {
    const sub = (a[0] || "").toLowerCase(); const C = s.cfg;
    if (sub === "user" && a.some((x) => x.toLowerCase() === "/domain")) { const dc = findDc(s); if (!dc) { o.line("The request will be processed at a domain controller for domain " + (C.domain || "WORKGROUP") + "."); o.line(""); o.line("System error 1355 has occurred."); o.line(""); o.line("The specified domain either does not exist or could not be contacted."); return; } const ad = dc.dev.cfg.roles.ad; const name = a[1] && !a[1].startsWith("/") ? a[1].toLowerCase() : null; if (!name) { o.line(`User accounts for \\\\${dc.host.split(".")[0].toUpperCase()}`); o.line("-------------------------------------------------------------------------------"); const names = Object.values(ad.users).map((u) => u.sam); for (let i = 0; i < names.length; i += 3) o.line(names.slice(i, i + 3).map((n) => n.padEnd(25)).join("")); o.line("The command completed successfully."); return; } const u = ad.users[name]; if (!u) { o.line("The user name could not be found."); return; } o.line(`User name                    ${u.sam}`); o.line(`Full Name                    ${u.name}`); o.line(`Account active               ${u.enabled ? "Yes" : "No"}`); o.line(`Account expires              Never`); o.line(""); o.line(`Password last set            ${u.pwdSet}`); o.line(`Account locked out           ${u.locked ? "Yes" : "No"}`); o.line(`Global Group memberships     ${Object.values(ad.groups).filter((g) => g.members.has(name)).map((g) => "*" + g.name).join("  ")}`); o.line("The command completed successfully."); return; }
    if (sub === "localgroup") { o.line(`Alias name     ${a[1] || "Administrators"}`); o.line("Comment        Administrators have complete and unrestricted access to the computer/domain"); o.line(""); o.line("Members"); o.line(""); o.line("-------------------------------------------------------------------------------"); C.localAdmins.forEach((m) => o.line(m)); o.line("The command completed successfully."); return; }
    if (sub === "use") { o.line("New connections will be remembered."); o.line(""); o.line("Status       Local     Remote                    Network"); o.line(""); o.line("-------------------------------------------------------------------------------"); for (const [d, p] of Object.entries(C.drives || {})) o.line(`OK           ${d.padEnd(10)}${p.padEnd(26)}Microsoft Windows Network`); o.line("The command completed successfully."); return; }
    if (sub === "share") { o.line("Share name   Resource                        Remark"); o.line(""); o.line("-------------------------------------------------------------------------------"); o.line("C$           C:\\                             Default share"); o.line("IPC$                                         Remote IPC"); for (const sh of Object.values(C.shares)) o.line(`${sh.name.padEnd(13)}${sh.path.padEnd(32)}`); o.line("The command completed successfully."); return; }
    if (sub === "time") { const dc = findDc(s); o.line(dc ? `Current time at \\\\${dc.host.split(".")[0].toUpperCase()}.${C.domain} is ${wt(new Date())}` : "Could not locate a time-server."); o.line("The command completed successfully."); return; }
    o.line("The syntax of this command is:"); o.line(""); o.line("NET"); o.line("    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |"); o.line("      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |"); o.line("      STATISTICS | STOP | TIME | USE | USER | VIEW ]");
  });
  native("netsh", (s, a, o) => {
    const t = a.join(" ").toLowerCase(); const C = s.cfg;
    if (/wlan show interfaces/.test(t)) { const n = C.nics.find((x) => x.wifi); if (!n) { o.line("There is no wireless interface on the system."); return; } const w = n.wifi; o.line(""); o.line("There is 1 interface on the system: "); o.line(""); o.line(`    Name                   : ${n.name}`); o.line(`    Description            : ${n.desc}`); o.line(`    Physical address       : ${CL.net.macColons(n.mac).toLowerCase()}`); o.line(`    State                  : ${w.connected ? "connected" : "disconnected"}`); if (w.connected) { o.line(`    SSID                   : ${w.ssid}`); o.line(`    BSSID                  : ${w.bssid || "7c:21:0e:4a:9b:31"}`); o.line(`    Network type           : Infrastructure`); o.line(`    Radio type             : ${w.radio || "802.11ax"}`); o.line(`    Authentication         : ${w.auth || "WPA3-Enterprise"}`); o.line(`    Cipher                 : CCMP`); o.line(`    Band                   : ${w.band || "5 GHz"}`); o.line(`    Channel                : ${w.channel || 44}`); o.line(`    Receive rate (Mbps)    : ${w.rate || 573.5}`); o.line(`    Signal                 : ${w.signal || 82}%`); } return; }
    if (/wlan show profiles/.test(t)) { o.line("User profiles"); o.line("-------------"); (C.wifiProfiles || []).forEach((p) => o.line(`    All User Profile     : ${p}`)); return; }
    if (/advfirewall show allprofiles/.test(t)) { for (const p of ["Domain", "Private", "Public"]) { o.line(`${p} Profile Settings: `); o.line("----------------------------------------------------------------------"); o.line(`State                                 ${C.firewall.enabled ? "ON" : "OFF"}`); o.line("Firewall Policy                       BlockInbound,AllowOutbound"); o.line(""); } return; }
    if (/advfirewall set allprofiles state off/.test(t)) { C.firewall.enabled = false; s.lab.touch(); o.line("Ok."); return; }
    if (/advfirewall set allprofiles state on/.test(t)) { C.firewall.enabled = true; s.lab.touch(); o.line("Ok."); return; }
    if (/interface ip(v4)? show config/.test(t)) { for (const n of C.nics) { o.line(""); o.line(`Configuration for interface "${n.name}"`); o.line(`    DHCP enabled:                         ${n.dhcp ? "Yes" : "No"}`); if (n.ip != null) { o.line(`    IP Address:                           ${vstr(n.ip)}`); o.line(`    Subnet Prefix:                        ${vstr(v4.net(n.ip, n.mask))}/${v4.len(n.mask)} (mask ${vstr(n.mask)})`); } if (n.gw != null) o.line(`    Default Gateway:                      ${vstr(n.gw)}`); o.line(`    ${n.dhcp ? "DNS servers configured through DHCP" : "Statically Configured DNS Servers"}:  ${(n.dns || []).map(vstr).join(", ") || "None"}`); } return; }
    o.line("The following command was not found: " + a.join(" ") + ".");
  });
  native("tasklist", (s, a, o) => { o.line(""); o.line("Image Name                     PID Session Name        Session#    Mem Usage"); o.line("========================= ======== ================ =========== ============"); for (const [n, pid, m] of [["System", 4, "152 K"], ["svchost.exe", 1196, "24,512 K"], ["lsass.exe", 788, "21,004 K"], ["explorer.exe", 5412, "142,880 K"], ["spoolsv.exe", 2808, "13,244 K"]]) o.line(`${n.padEnd(26)}${String(pid).padStart(8)} ${"Services".padEnd(17)}${"0".padStart(11)} ${m.padStart(12)}`); });
  native("repadmin", (s, a, o) => { const ad = s.cfg.roles.ad; if (!ad) { o.line("'repadmin' is not recognized as an internal or external command,"); return; } o.line("Replication Summary Start Time: " + wt(new Date())); o.line(""); o.line("Beginning data collection for replication summary, this may take awhile:"); o.line("  ....."); o.line(""); o.line("Source DSA          largest delta    fails/total %%   error"); ad.dcs.forEach((d) => o.line(` ${d.padEnd(19)}     ${ad.dcs.length > 1 ? "05m:12s" : "   :   "}    0 /   ${ad.dcs.length > 1 ? 5 : 0}    0`)); o.line(""); o.line("Destination DSA     largest delta    fails/total %%   error"); ad.dcs.forEach((d) => o.line(` ${d.padEnd(19)}     ${ad.dcs.length > 1 ? "05m:12s" : "   :   "}    0 /   ${ad.dcs.length > 1 ? 5 : 0}    0`)); });
  native("dcdiag", (s, a, o) => { const ad = s.cfg.roles.ad; if (!ad) { o.line("Ldap search capability attribute search failed on server " + s.cfg.hostname + ", return value = 81"); return; } const n = s.cfg.nics[0]; const selfDns = (n.dns || []).some((x) => x === n.ip || vstr(x) === "127.0.0.1"); o.line(""); o.line("Directory Server Diagnosis"); o.line(""); o.line("Performing initial setup:"); o.line(`   Trying to find home server...`); o.line(`   Home Server = ${s.cfg.hostname}`); o.line("   * Identified AD Forest. "); o.line("   Done gathering initial info."); o.line(""); o.line("Doing primary tests"); o.line(""); o.line(`   Testing server: Default-First-Site-Name\\${s.cfg.hostname}`); o.line("      Starting test: Connectivity"); o.line(`         ......................... ${s.cfg.hostname} passed test Connectivity`); for (const t of ["Advertising", "FrsEvent", "DFSREvent", "SysVolCheck", "KccEvent", "MachineAccount", "NetLogons", "Replications", "RidManager", "Services"]) o.line(`         ......................... ${s.cfg.hostname} passed test ${t}`); o.line(""); o.line("      Starting test: DNS"); if (selfDns) o.line(`         ......................... ${ad.domain} passed test DNS`); else { o.line(`            DNS server: ${(n.dns || []).map(vstr).join(", ") || "none"}`); o.line("               Warning: The DNS server configured on this DC is not a DNS server for the domain. Missing _ldap and _kerberos SRV records.", "err"); o.line(`         ......................... ${ad.domain} failed test DNS`, "err"); o.h = "A domain controller should use itself (or another DC) as its DNS server, never a public resolver."; } });
  // Automatic MDM enrollment for Entra joined and hybrid joined devices (the same call the Group Policy enrollment task makes)
  native("deviceenroller", (s, a, o) => {
    const C = s.cfg; const f = a.join(" ").toLowerCase();
    if (!/\/autoenrollmdm/.test(f)) { o.line("Usage: deviceenroller.exe /c /AutoEnrollMDM"); return; }
    if (!(C.join === "entra" || C.join === "hybrid")) { o.line("MDM enrollment failed with error 0x80180001: the device is not joined to Microsoft Entra ID."); o.h = "Automatic MDM enrollment needs a Microsoft Entra joined or hybrid joined device. Check AzureAdJoined in dsregcmd /status."; return; }
    const T = s.lab.tenant; if (!T) { o.line("MDM enrollment failed with error 0x80190190: the enrollment server could not be reached."); return; }
    if (C.mdm && C.mdm.enrolled) { o.line("The device is already enrolled in MDM."); return; }
    C.mdm = Object.assign(C.mdm || {}, { enrolled: true, at: new Date() });
    T.devices = T.devices || []; if (!T.devices.some((d) => d.deviceName.toLowerCase() === C.hostname.toLowerCase())) T.devices.push({ id: guid("md" + C.hostname).toLowerCase(), deviceName: C.hostname, complianceState: "unknown", os: "Windows", owner: "company", upn: C.upn || "", enrolled: wt(new Date()), lastSync: wt(new Date()), azureADDeviceId: C.deviceId || guid(C.hostname).toLowerCase(), trustType: C.join === "hybrid" ? "ServerAd" : "AzureAd" });
    s.lab.touch(); o.h = "deviceenroller prints nothing when the request is accepted. Confirm with dsregcmd /status (MdmUrl is filled in) or the PushLaunch scheduled task.";
  });
  native("mdmdiagnosticstool", (s, a, o) => { const C = s.cfg; const cab = (a.join(" ").match(/-cab\s+(\S+)/i) || [])[1] || "C:\\Users\\Public\\Documents\\MDMDiagnostics\\MDMDiagReport.cab"; o.line("Collecting diagnostic data for areas: " + ((a.join(" ").match(/-area\s+(\S+)/i) || [])[1] || "DeviceEnrollment;DeviceProvisioning;Autopilot")); o.line("Collecting event logs ..."); o.line("Collecting registry keys ..."); o.line("Collecting enrollment information ..."); o.line(`Diagnostic data written to ${cab}`); C.files[cab.toLowerCase()] = "cab"; });
  native("intunewinapputil", (s, a, o, out) => {
    const args = a.join(" "); const src = (args.match(/-c\s+(\S+)/i) || [])[1], setup = (args.match(/-s\s+(\S+)/i) || [])[1], dst = (args.match(/-o\s+(\S+)/i) || [])[1];
    if (!src || !setup || !dst) { o.line("Please specify the source folder: "); o.h = "Run it in one line: IntuneWinAppUtil.exe -c <source folder> -s <setup file> -o <output folder>"; return; }
    const key = (src + "\\" + setup).toLowerCase().replace(/\\\\/g, "\\");
    if (!Object.keys(s.cfg.files).some((k) => k.toLowerCase() === key)) { o.line(`ERROR: Setup file '${setup}' is not found in source folder '${src}'.`, "err"); return; }
    o.line(`INFO   Validating parameters`); o.line(`INFO   Validated parameters within 7 milliseconds`); o.line(`INFO   Compressing the source folder '${src}' to '${dst}\\IntuneWinPackage\\Contents\\IntunePackage.intunewin'`); o.line(`INFO   Calculated size for folder '${src}' is 41827561 within 1 milliseconds`); o.line(`INFO   Encrypting file '${dst}\\IntuneWinPackage\\Contents\\IntunePackage.intunewin'`); o.line(`INFO   Generated detection XML file '${dst}\\IntuneWinPackage\\Metadata\\Detection.xml'`); o.line(`INFO   File '${dst}\\${setup.replace(/\.\w+$/, "")}.intunewin' has been generated successfully`, "ok"); o.line(""); o.line("[==================================================]   100%");
    s.cfg.files[(dst + "\\" + setup.replace(/\.\w+$/, "") + ".intunewin").toLowerCase()] = "package";
  });
  // A small winget catalog so search, install and list behave like the real client
  const WINGET = [["Mozilla.Firefox", "Mozilla Firefox", "146.0.1"], ["Google.Chrome", "Google Chrome", "143.0.7499.110"], ["VideoLAN.VLC", "VLC media player", "3.0.21"], ["GeoGebra.Classic", "GeoGebra Classic", "6.0.900"], ["Audacity.Audacity", "Audacity", "3.7.5"], ["Python.Python.3.13", "Python 3.13", "3.13.9"], ["Microsoft.VisualStudioCode", "Microsoft Visual Studio Code", "1.106.2"], ["Zoom.Zoom", "Zoom Workplace", "6.6.10"], ["7zip.7zip", "7-Zip", "25.01"], ["Notepad++.Notepad++", "Notepad++", "8.8.8"]];
  native("winget", (s, a, o) => {
    const sub = (a[0] || "").toLowerCase(); const C = s.cfg; const line = a.join(" ");
    const row = (n, id, v) => `${n.slice(0, 30).padEnd(31)}${id.padEnd(30)}${v}`;
    if (sub === "list") { o.line(row("Name", "Id", "Version")); o.line("-".repeat(72)); for (const ap of C.apps) o.line(row(ap.name, ap.id || "", ap.version || "")); return; }
    if (sub === "search") { const q = (a.slice(1).filter((x) => !x.startsWith("-")).join(" ") || "").toLowerCase(); const hits = WINGET.filter(([id, n]) => id.toLowerCase().includes(q) || n.toLowerCase().includes(q)); if (!hits.length) { o.line("No package found matching input criteria."); return; } o.line(row("Name", "Id", "Version") + "  Source"); o.line("-".repeat(80)); hits.forEach(([id, n, v]) => o.line(row(n, id, v) + "  winget")); return; }
    if (sub === "install" || sub === "upgrade" || sub === "uninstall") {
      const want = (line.match(/--id\s+(\S+)/i) || line.match(/-e\s+--id\s+(\S+)/i) || [])[1] || a.slice(1).find((x) => !x.startsWith("-")); if (!want) { o.line("Argument name was not recognized for the current command."); return; }
      const hit = WINGET.find(([id]) => id.toLowerCase() === want.toLowerCase()) || WINGET.find(([id, n]) => n.toLowerCase() === want.toLowerCase());
      if (sub === "uninstall") { const before = C.apps.length; C.apps = C.apps.filter((x) => !(x.id && hit && x.id === hit[0])); if (C.apps.length === before) { o.line("No installed package found matching input criteria."); return; } o.line(`Found ${hit[1]} [${hit[0]}]`); o.line("Starting package uninstall..."); o.line("Successfully uninstalled", "ok"); s.lab.touch(); return; }
      if (!hit) { o.line("No package found matching input criteria."); o.h = "Search first: winget search <name>, then install with the exact Id: winget install --id <Id> --silent"; return; }
      if (C.apps.some((x) => x.id === hit[0])) { o.line("Found an existing package already installed. Trying to upgrade the installed package..."); o.line("No available upgrade found."); return; }
      o.line(`Found ${hit[1]} [${hit[0]}] Version ${hit[2]}`); o.line("This application is licensed to you by its owner."); o.line("Microsoft is not responsible for, nor does it grant any licenses to, third-party packages."); o.line(`Downloading ${hit[0]} ${hit[2]}`); o.line("  ██████████████████████████████  100%"); o.line("Successfully verified installer hash"); o.line("Starting package install..."); o.line("Successfully installed", "ok");
      C.apps.push({ name: hit[1], id: hit[0], version: hit[2] }); s.lab.touch(); return;
    }
    o.line("Windows Package Manager v1.12.350"); o.line("usage: winget  [<command>] [<options>]"); o.line(""); o.line("The following commands are available:"); o.line("  install    Installs the given package"); o.line("  search     Find and show basic info of packages"); o.line("  list       Display installed packages"); o.line("  upgrade    Shows and performs available upgrades"); o.line("  uninstall  Uninstalls the given package");
  });
  native("dir", (s, a, o) => { o.line(` Directory of ${s.cwd}`); o.line(""); const pre = s.cwd.toLowerCase() + "\\"; const kids = Object.keys(s.cfg.files).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length).split("\\")[0]); [...new Set(kids)].forEach((k) => o.line(`11/26/2026  09:14 AM    ${s.cfg.files[pre + k] === "dir" ? "<DIR>         " : "        41,827"} ${k}`)); });
  native("cd", (s, a, o) => { if (!a[0]) { o.line(s.cwd); return; } s.cwd = /^[a-z]:/i.test(a[0]) ? a[0].replace(/\\$/, "") : a[0] === ".." ? s.cwd.split("\\").slice(0, -1).join("\\") || "C:" : s.cwd + "\\" + a[0]; });

  // ------------------------------------------------------------------ PowerShell: pipeline helpers
  const props = (o) => o.__def || Object.keys(o).filter((k) => !k.startsWith("__"));
  function getProp(o, name) { const k = Object.keys(o).find((x) => x.toLowerCase() === String(name).toLowerCase()); return k ? o[k] : undefined; }
  function whereFilter(expr) {
    // {$_.Enabled -eq $false}  or  Enabled -eq False  (simplified syntax)
    const m = /^\$_\.?([\w]*)\s+-(eq|ne|like|notlike|match|gt|lt|ge|le|contains)\s+(.+)$/i.exec(expr.trim()) || /^([\w]+)\s+-(eq|ne|like|notlike|match|gt|lt|ge|le|contains)\s+(.+)$/i.exec(expr.trim());
    if (!m) { const t = /^\$_\.(\w+)$/.exec(expr.trim()); if (t) return (o) => !!getProp(o, t[1]); throw new PSError("Where-Object needs a comparison like {$_.Enabled -eq $false}.", "InvalidArgument"); }
    let [, prop, op, val] = m; val = val.trim().replace(/^['"]|['"]$/g, "");
    const want = /^\$true$/i.test(val) ? true : /^\$false$/i.test(val) ? false : val;
    const rx = (p) => new RegExp("^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
    return (o) => {
      let v = prop ? getProp(o, prop) : (o.__text != null ? o.__text : o); if (typeof v === "object" && v && v.__str) v = v.__str;
      const sv = String(fmtVal(v));
      switch (op.toLowerCase()) {
        case "eq": return typeof want === "boolean" ? v === want : sv.toLowerCase() === String(want).toLowerCase();
        case "ne": return typeof want === "boolean" ? v !== want : sv.toLowerCase() !== String(want).toLowerCase();
        case "like": return rx(String(want)).test(sv); case "notlike": return !rx(String(want)).test(sv);
        case "match": return new RegExp(String(want), "i").test(sv); case "contains": return Array.isArray(v) && v.some((x) => String(x).toLowerCase() === String(want).toLowerCase());
        case "gt": return +v > +want; case "lt": return +v < +want; case "ge": return +v >= +want; case "le": return +v <= +want;
      }
      return false;
    };
  }
  cmd("Where-Object", "FilterScript:s:0 Property:s:0 EQ:s NE:s Like:s Match:s", (s, a, input) => {
    const expr = a.FilterScript && a.FilterScript.__block ? a.FilterScript.__block : null;
    if (expr) return input.filter(whereFilter(expr));
    const prop = a.FilterScript || a.Property; const op = ["EQ", "NE", "Like", "Match"].find((k) => a[k] != null); if (!prop || !op) throw new PSError("Cannot bind argument to parameter 'FilterScript' because it is null.", "InvalidData");
    return input.filter(whereFilter(`${prop} -${op.toLowerCase()} ${a[op]}`));
  });
  cmd("Select-Object", "Property:a:0 First:n Last:n ExpandProperty:s Unique:sw", (s, a, input) => {
    let list = input.slice(); if (a.First != null) list = list.slice(0, a.First); if (a.Last != null) list = list.slice(-a.Last);
    if (a.ExpandProperty) return list.flatMap((o) => [].concat(getProp(o, a.ExpandProperty) ?? []).map((x) => typeof x === "object" && !Array.isArray(x) ? x : text(fmtVal(x))));
    if (!a.Property) return list;
    const want = a.Property.flatMap((p) => p === "*" ? null : [p]).filter(Boolean);
    if (a.Property.includes("*")) return { __fmt: { list: true, props: list[0] ? Object.keys(list[0]).filter((k) => !k.startsWith("__")) : [] }, objs: list };
    return list.map((o) => { const out = {}; for (const p of want) { const k = Object.keys(o).find((x) => x.toLowerCase() === p.toLowerCase()) || p; out[k] = getProp(o, p); } return out; });
  });
  cmd("Sort-Object", "Property:a:0 Descending:sw", (s, a, input) => { const p = (a.Property || [])[0]; const r = input.slice().sort((x, y) => { const vx = p ? getProp(x, p) : x, vy = p ? getProp(y, p) : y; return String(fmtVal(vx)).localeCompare(String(fmtVal(vy)), undefined, { numeric: true }); }); return a.Descending ? r.reverse() : r; });
  cmd("Measure-Object", "Property:s:0 Sum:sw", (s, a, input) => [obj({ Count: input.length, Average: "", Sum: a.Sum && a.Property ? input.reduce((t, o) => t + (+getProp(o, a.Property) || 0), 0) : "", Maximum: "", Minimum: "", Property: a.Property || "" }, ["Count", "Average", "Sum", "Maximum", "Minimum", "Property"], { __list: true })]);
  cmd("Format-Table", "Property:a:0 AutoSize:sw Wrap:sw", (s, a, input) => ({ __fmt: { table: true, props: a.Property, wide: a.Wrap }, objs: input }));
  cmd("Format-List", "Property:a:0", (s, a, input) => ({ __fmt: { list: true, props: a.Property && !a.Property.includes("*") ? a.Property : (a.Property ? (input[0] ? Object.keys(input[0]).filter((k) => !k.startsWith("__")) : []) : undefined) }, objs: input }));
  cmd("Select-String", "Pattern:s:0 SimpleMatch:sw", (s, a, input) => input.filter((o) => new RegExp(String(a.Pattern).replace(a.SimpleMatch ? /[.*+?^${}()|[\]\\]/g : /$^/, "\\$&"), "i").test(o.__text != null ? o.__text : fmtVal(Object.values(o).join(" ")))));
  native("findstr", (s, a, o, out) => { o.__filter = a.filter((x) => !x.startsWith("/")).join(" ").replace(/^"|"$/g, ""); });
  cmd("ForEach-Object", "Process:s:0 MemberName:s", (s, a, input) => { const b = a.Process && a.Process.__block; const m = b && /^\$_\.(\w+)$/.exec(b.trim()); return m ? input.map((o) => text(fmtVal(getProp(o, m[1])))) : input; });
  cmd("Get-Member", "", (s, a, input) => { if (!input[0]) return []; return Object.keys(input[0]).filter((k) => !k.startsWith("__")).map((k) => obj({ Name: k, MemberType: "Property", Definition: typeof input[0][k] }, ["Name", "MemberType", "Definition"])); });
  cmd("Out-Null", "", () => []);
  cmd("Out-String", "", (s, a, input) => input);
  cmd("Export-Csv", "Path:s:0 NoTypeInformation:sw", (s, a, input) => { s.cfg.files[String(a.Path).toLowerCase()] = "csv"; return []; });
  cmd("Write-Output", "InputObject:a:0", (s, a) => (a.InputObject || []).map((x) => text(fmtVal(x))));
  cmd("Write-Host", "Object:a:0 ForegroundColor:s", (s, a) => [text((a.Object || []).map(fmtVal).join(" "))]);
  cmd("Clear-Host", "", (s, a, i, out) => { out.clear = true; return []; });
  cmd("Get-History", "", (s) => s.hist.slice(0, -1).map((h, i) => obj({ Id: i + 1, CommandLine: h }, ["Id", "CommandLine"])));
  cmd("Get-Date", "Format:s", () => [text(wlong(new Date()))]);
  cmd("Get-Location", "", (s) => [obj({ Path: s.cwd }, ["Path"])]);
  cmd("Set-Location", "Path:s:0", (s, a) => { const p = String(a.Path || "~"); s.cwd = /^[a-z]:/i.test(p) ? p.replace(/\\$/, "") : p === ".." ? s.cwd.split("\\").slice(0, -1).join("\\") || "C:" : p === "~" ? `C:\\Users\\${s.cfg.user}` : s.cwd + "\\" + p; return []; });
  // \\server\share paths: resolve the server, reach TCP 445, find the share and map it to the server's folder
  function unc(s, p) {
    const m = /^\\\\([^\\]+)\\([^\\]+)(\\.*)?$/.exec(String(p || "")); if (!m) return null;
    const r = resolve(s, m[1]); if (r.ip == null) return { err: "The network name cannot be found." };
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: 445 }); if (!fl.ok) return { err: "The network path was not found." };
    const d = s.lab.devices[fl.at]; const sh = d && d.cfg.shares && d.cfg.shares[m[2].toLowerCase()]; if (!sh) return { err: "The network name cannot be found." };
    return { dev: d, share: sh, path: (sh.path + (m[3] || "")).replace(/\\$/, "").toLowerCase() };
  }
  cmd("Get-ChildItem", "Path:s:0 Recurse:sw", (s, a) => { const u = unc(s, a.Path); if (u) { if (u.err) throw new PSError(`Cannot find path '${a.Path}' because it does not exist.`, "ObjectNotFound", "PathNotFound,Microsoft.PowerShell.Commands.GetChildItemCommand"); const pre = u.path + "\\"; const F = u.dev.cfg.files; const kids = [...new Set(Object.keys(F).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length).split("\\")[0]))]; return kids.map((k) => obj({ Mode: F[pre + k] === "dir" ? "d-----" : "-a----", LastWriteTime: "11/26/2026   9:14 AM", Length: F[pre + k] === "dir" ? "" : 18432, Name: k }, ["Mode", "LastWriteTime", "Length", "Name"])); } const base = String(a.Path || s.cwd).replace(/\\$/, "").toLowerCase(); const pre = base + "\\"; const kids = [...new Set(Object.keys(s.cfg.files).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length).split("\\")[0]))]; return kids.map((k) => obj({ Mode: s.cfg.files[pre + k] === "dir" ? "d-----" : "-a----", LastWriteTime: "11/26/2026   9:14 AM", Length: s.cfg.files[pre + k] === "dir" ? "" : 41827561, Name: k }, ["Mode", "LastWriteTime", "Length", "Name"])); });
  cmd("New-Item", "Path:s:0 ItemType:s Name:s Force:sw", (s, a) => { let p = String(a.Path); if (a.Name) p += "\\" + a.Name; const k = p.toLowerCase(); s.cfg.files[k] = /dir/i.test(a.ItemType || "") ? "dir" : "file"; const parts = p.split("\\"); return [obj({ Mode: "d-----", LastWriteTime: "11/26/2026   9:15 AM", Length: "", Name: parts.pop() }, ["Mode", "LastWriteTime", "Length", "Name"])]; });
  cmd("Remove-Item", "Path:s:0 Recurse:sw Force:sw", (s, a) => { const k = String(a.Path).toLowerCase(); for (const f of Object.keys(s.cfg.files)) if (f === k || f.startsWith(k + "\\")) delete s.cfg.files[f]; return []; });
  cmd("Get-Content", "Path:s:0 Tail:n", (s, a) => { const k = String(a.Path).toLowerCase(); const v = s.cfg.files[k]; if (v == null) throw new PSError(`Cannot find path '${a.Path}' because it does not exist.`, "ObjectNotFound", "PathNotFound"); const lines = String(Array.isArray(v) ? v.join("\n") : v).split("\n"); return (a.Tail ? lines.slice(-a.Tail) : lines).map((l) => text(l)); });
  cmd("Test-Path", "Path:s:0", (s, a) => { const u = unc(s, a.Path); if (u) return [text(!u.err && Object.keys(u.dev.cfg.files).some((k) => k === u.path || k.startsWith(u.path + "\\")) ? "True" : "False")]; return [text(Object.keys(s.cfg.files).some((k) => k === String(a.Path).toLowerCase() || k.startsWith(String(a.Path).toLowerCase() + "\\")) ? "True" : "False")]; });
  cmd("Get-Command", "Name:s:0 Module:s", (s, a) => Object.values(CMD).filter((c) => (!a.Module || (c.module || "Microsoft.PowerShell.Core").toLowerCase().includes(String(a.Module).toLowerCase())) && (!a.Name || new RegExp("^" + String(a.Name).replace(/\*/g, ".*") + "$", "i").test(c.name)) && (!c.module || s.hasModule(c.module))).slice(0, 40).map((c) => obj({ CommandType: "Cmdlet", Name: c.name, Version: "1.0.0.0", Source: c.module || "Microsoft.PowerShell.Management" }, ["CommandType", "Name", "Version", "Source"])));
  cmd("Get-Help", "Name:s:0 Examples:sw", (s, a) => { const c = CMD[String(a.Name || "").toLowerCase()]; if (!c) return [text("Get-Help needs a command name, for example Get-Help Get-ADUser.")]; return [text(""), text("NAME"), text("    " + c.name), text(""), text("SYNTAX"), text("    " + c.name + " " + Object.entries(c.params).map(([n, p]) => p.t === "sw" ? `[-${n}]` : `[-${n} <${p.t === "a" ? "string[]" : p.t === "n" ? "int" : "string"}>]`).join(" ")), text(""), text("REMARKS"), text("    This is the Cert Lab simulator's summary. Full help lives at learn.microsoft.com.")]; });
  cmd("ConvertTo-SecureString", "String:s:0 AsPlainText:sw Force:sw", (s, a) => ({ __str: "System.Security.SecureString", secret: String(a.String) }));
  cmd("Read-Host", "Prompt:s:0 AsSecureString:sw", (s, a) => ({ __str: "System.Security.SecureString", secret: "P@ssw0rd!" }));
  cmd("Get-Credential", "Credential:s:0 UserName:s Message:s", (s, a) => ({ __str: "System.Management.Automation.PSCredential", user: a.Credential || a.UserName || "Administrator", secret: "P@ssw0rd!" }));
  cmd("New-TimeSpan", "Days:n Hours:n Minutes:n", (s, a) => ({ __str: `${a.Days || 0}.${String(a.Hours || 0).padStart(2, "0")}:${String(a.Minutes || 0).padStart(2, "0")}:00`, d: a.Days || 0, h: a.Hours || 0, m: a.Minutes || 0 }));
  cmd("Set-ExecutionPolicy", "ExecutionPolicy:s:0 Scope:s Force:sw", (s, a) => { s.cfg.execPolicy = a.ExecutionPolicy; return []; });
  cmd("Get-ExecutionPolicy", "List:sw", (s) => [text(s.cfg.execPolicy)]);
  cmd("Install-Script", "Name:s:0 Force:sw Scope:s", (s, a, i, out) => {
    const fl = s.lab.flow(s.dev.name, v4.parse("13.107.246.40"), { proto: "tcp", dport: 443 }); if (!fl.ok && s.lab.net.endpoints.some((e) => e.cloud)) throw new PSError("Unable to resolve package source 'https://www.powershellgallery.com/api/v2'.", "ObjectNotFound");
    out.line("NuGet provider is required to continue"); out.line("PowerShellGet requires NuGet provider version '2.8.5.201' or newer to interact with NuGet-based repositories. Installing NuGet provider..."); s.cfg.scripts.add(String(a.Name).toLowerCase()); return [];
  });
  cmd("Install-Module", "Name:s:0 Scope:s Force:sw AllowClobber:sw", (s, a, i, out) => { s.cfg.mods.add(String(a.Name).toLowerCase()); out.line(`Installing module '${a.Name}'...`, "dim"); return []; });
  cmd("Import-Module", "Name:s:0", (s, a) => { s.cfg.mods.add(String(a.Name).toLowerCase()); return []; });
  cmd("Get-Module", "Name:s:0 ListAvailable:sw", (s) => [...s.cfg.mods].map((m) => obj({ ModuleType: "Script", Version: "2.24.0", Name: m }, ["ModuleType", "Version", "Name"])));

  // ------------------------------------------------------------------ PowerShell: networking
  cmd("Get-NetAdapter", "Name:s:0", (s, a) => s.cfg.nics.filter((n) => !a.Name || n.name.toLowerCase() === String(a.Name).toLowerCase()).map((n) => obj({ Name: n.name, InterfaceDescription: n.desc, ifIndex: n.ifIndex, Status: n.disabled ? "Disabled" : linkUp(s, n) ? "Up" : "Disconnected", MacAddress: macDashes(n.mac), LinkSpeed: n.disabled || !linkUp(s, n) ? "0 bps" : n.wifi ? "573.5 Mbps" : "1 Gbps" }, ["Name", "InterfaceDescription", "ifIndex", "Status", "MacAddress", "LinkSpeed"])));
  cmd("Disable-NetAdapter", "Name:s:0 Confirm:sw", (s, a) => { nicByAlias(s, a.Name).disabled = true; s.lab.touch(); return []; });
  cmd("Enable-NetAdapter", "Name:s:0", (s, a) => { const n = nicByAlias(s, a.Name); n.disabled = false; s.lab.touch(); if (n.dhcp) renew(s, n); return []; });
  cmd("Restart-NetAdapter", "Name:s:0", (s, a) => { const n = nicByAlias(s, a.Name); n.disabled = false; s.lab.touch(); if (n.dhcp) renew(s, n); return []; });
  cmd("Get-NetIPConfiguration", "InterfaceAlias:s:0 Detailed:sw", (s, a) => s.cfg.nics.filter((n) => !a.InterfaceAlias || n.name.toLowerCase() === String(a.InterfaceAlias).toLowerCase()).map((n) => obj({ InterfaceAlias: n.name, InterfaceIndex: n.ifIndex, InterfaceDescription: n.desc, NetProfile: { __str: s.cfg.domain && !n.apipa && n.ip != null ? s.cfg.domain : "Unidentified network" }, IPv4Address: n.ip != null ? vstr(n.ip) : "", IPv4DefaultGateway: n.gw != null ? vstr(n.gw) : "", DNSServer: (n.dns || []).map(vstr) }, ["InterfaceAlias", "InterfaceIndex", "InterfaceDescription", "NetProfile", "IPv4Address", "IPv4DefaultGateway", "DNSServer"], { __list: true })));
  cmd("Get-NetIPAddress", "InterfaceAlias:s AddressFamily:s", (s, a) => s.cfg.nics.filter((n) => n.ip != null && (!a.InterfaceAlias || n.name.toLowerCase() === String(a.InterfaceAlias).toLowerCase())).map((n) => obj({ IPAddress: vstr(n.ip), InterfaceIndex: n.ifIndex, InterfaceAlias: n.name, AddressFamily: "IPv4", Type: "Unicast", PrefixLength: v4.len(n.mask), PrefixOrigin: n.apipa ? "WellKnown" : n.dhcp ? "Dhcp" : "Manual", SuffixOrigin: n.apipa ? "Link" : n.dhcp ? "Dhcp" : "Manual", AddressState: "Preferred" }, null, { __list: true })));
  cmd("New-NetIPAddress", "InterfaceAlias:s IPAddress:s:0 PrefixLength:n DefaultGateway:s InterfaceIndex:n", (s, a) => {
    const n = a.InterfaceIndex ? s.cfg.nics.find((x) => x.ifIndex === a.InterfaceIndex) : nicByAlias(s, a.InterfaceAlias); const ip = v4.parse(a.IPAddress); if (ip == null) throw new PSError("Invalid parameter IPAddress", "InvalidArgument");
    if (n.ip != null && !n.dhcp && !n.apipa) throw new PSError("Instance MSFT_NetIPAddress already exists", "ResourceExists", "Windows System Error 87,New-NetIPAddress");
    Object.assign(n, { dhcp: false, ip, mask: v4.mask(a.PrefixLength || 24), gw: a.DefaultGateway ? v4.parse(a.DefaultGateway) : null, apipa: false, lease: null }); s.lab.touch();
    return [obj({ IPAddress: vstr(ip), InterfaceIndex: n.ifIndex, InterfaceAlias: n.name, AddressFamily: "IPv4", Type: "Unicast", PrefixLength: a.PrefixLength || 24, PrefixOrigin: "Manual", SuffixOrigin: "Manual", AddressState: "Tentative" }, null, { __list: true })];
  });
  cmd("Remove-NetIPAddress", "InterfaceAlias:s IPAddress:s:0 Confirm:sw", (s, a) => { const n = a.InterfaceAlias ? nicByAlias(s, a.InterfaceAlias) : s.cfg.nics.find((x) => vstr(x.ip) === a.IPAddress); if (n) { n.ip = null; n.mask = null; } s.lab.touch(); return []; });
  cmd("Remove-NetRoute", "InterfaceAlias:s DestinationPrefix:s Confirm:sw", (s, a) => { const n = nicByAlias(s, a.InterfaceAlias); n.gw = null; s.lab.touch(); return []; });
  cmd("Set-NetIPInterface", "InterfaceAlias:s:0 Dhcp:s", (s, a) => { const n = nicByAlias(s, a.InterfaceAlias); if (/enabled/i.test(a.Dhcp || "")) { n.dhcp = true; n.ip = null; n.gw = null; renew(s, n); } return []; });
  cmd("Set-DnsClientServerAddress", "InterfaceAlias:s:0 ServerAddresses:a ResetServerAddresses:sw InterfaceIndex:n", (s, a) => { const n = a.InterfaceIndex ? s.cfg.nics.find((x) => x.ifIndex === a.InterfaceIndex) : nicByAlias(s, a.InterfaceAlias); if (a.ResetServerAddresses) { n.dnsStatic = false; if (n.dhcp) renew(s, n); else n.dns = []; return []; } n.dns = (a.ServerAddresses || []).map(v4.parse).filter((x) => x != null); n.dnsStatic = true; s.lab.touch(); return []; });
  cmd("Get-DnsClientServerAddress", "InterfaceAlias:s:0 AddressFamily:s", (s, a) => s.cfg.nics.filter((n) => !a.InterfaceAlias || n.name.toLowerCase() === String(a.InterfaceAlias).toLowerCase()).map((n) => obj({ InterfaceAlias: n.name, Interface: n.ifIndex, Index: "", Address: "IPv4", Family: "", ServerAddresses: (n.dns || []).map(vstr) }, ["InterfaceAlias", "Interface", "Address", "ServerAddresses"])));
  cmd("Clear-DnsClientCache", "", (s) => { s.cfg.dnsCache = []; return []; });
  cmd("Get-DnsClientCache", "", (s) => s.cfg.dnsCache.map((c) => obj({ Entry: c.name, RecordName: c.name, Record: "A", Status: "Success", Section: "Answer", TimeToLive: c.ttl, Data: c.data }, ["Entry", "RecordName", "Record", "Status", "Section", "TimeToLive", "Data"])));
  cmd("Register-DnsClient", "", (s) => { registerDns(s); return []; });
  cmd("Get-NetRoute", "AddressFamily:s", (s) => s.cfg.nics.filter((n) => n.ip != null).flatMap((n) => [n.gw != null ? obj({ ifIndex: n.ifIndex, DestinationPrefix: "0.0.0.0/0", NextHop: vstr(n.gw), RouteMetric: 0, ifMetric: 25, PolicyStore: "ActiveStore" }, ["ifIndex", "DestinationPrefix", "NextHop", "RouteMetric", "ifMetric", "PolicyStore"]) : null, obj({ ifIndex: n.ifIndex, DestinationPrefix: `${vstr(v4.net(n.ip, n.mask))}/${v4.len(n.mask)}`, NextHop: "0.0.0.0", RouteMetric: 256, ifMetric: 25, PolicyStore: "ActiveStore" }, ["ifIndex", "DestinationPrefix", "NextHop", "RouteMetric", "ifMetric", "PolicyStore"])].filter(Boolean)));
  cmd("Test-Connection", "ComputerName:s:0:TargetName Count:n Quiet:sw", (s, a) => {
    const r = resolve(s, a.ComputerName); if (r.ip == null) throw new PSError(`Testing connection to computer '${a.ComputerName}' failed: No such host is known.`, "ResourceUnavailable");
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "icmp" }); if (a.Quiet) return [text(fl.ok ? "True" : "False")];
    if (!fl.ok) throw new PSError(`Testing connection to computer '${a.ComputerName}' failed: Error due to lack of resources`, "ResourceUnavailable");
    return [...Array(a.Count || 4)].map((_, i) => obj({ Source: s.cfg.hostname, Destination: a.ComputerName, IPV4Address: vstr(r.ip), IPV6Address: "", Bytes: 32, "Time(ms)": fl.hops.length + (i % 2) }, ["Source", "Destination", "IPV4Address", "IPV6Address", "Bytes", "Time(ms)"]));
  });
  cmd("Test-NetConnection", "ComputerName:s:0 Port:n:1 CommonTCPPort:s InformationLevel:s TraceRoute:sw", (s, a, i, out) => {
    const target = a.ComputerName || "internetbeacon.msedge.net"; const port = a.Port || ({ HTTP: 80, RDP: 3389, SMB: 445, WINRM: 5985 }[String(a.CommonTCPPort || "").toUpperCase()]);
    const r = resolve(s, target); const n = s.cfg.nics.find((x) => x.ip != null && !x.disabled) || s.cfg.nics[0];
    if (r.ip == null) { out.line(`WARNING: Name resolution of ${target} failed`, "warn"); return [obj({ ComputerName: target, RemoteAddress: "", InterfaceAlias: n.name, SourceAddress: n.ip != null ? vstr(n.ip) : "", PingSucceeded: false }, ["ComputerName", "RemoteAddress", "InterfaceAlias", "SourceAddress", "PingSucceeded"], { __list: true })]; }
    if (port) { const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: port }); if (!fl.ok) { const pg = s.lab.flow(s.dev.name, r.ip, { proto: "icmp" }); out.line(`WARNING: TCP connect to (${vstr(r.ip)} : ${port}) failed`, "warn"); if (!pg.ok) out.line(`WARNING: Ping to ${vstr(r.ip)} failed with status: TimedOut`, "warn"); return [obj({ ComputerName: target, RemoteAddress: vstr(r.ip), RemotePort: port, InterfaceAlias: n.name, SourceAddress: n.ip != null ? vstr(n.ip) : "", PingSucceeded: pg.ok, "PingReplyDetails (RTT)": pg.ok ? `${pg.hops.length} ms` : "", TcpTestSucceeded: false }, ["ComputerName", "RemoteAddress", "RemotePort", "InterfaceAlias", "SourceAddress", "PingSucceeded", "PingReplyDetails (RTT)", "TcpTestSucceeded"].filter((k) => !/RTT/.test(k) || pg.ok), { __list: true })]; }
      return [obj({ ComputerName: target, RemoteAddress: vstr(r.ip), RemotePort: port, InterfaceAlias: n.name, SourceAddress: fl.src != null ? vstr(fl.src) : "", TcpTestSucceeded: true }, ["ComputerName", "RemoteAddress", "RemotePort", "InterfaceAlias", "SourceAddress", "TcpTestSucceeded"], { __list: true })]; }
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "icmp" }); if (!fl.ok) out.line(`WARNING: Ping to ${vstr(r.ip)} failed with status: TimedOut`, "warn");
    const res = obj({ ComputerName: target, RemoteAddress: vstr(r.ip), InterfaceAlias: n.name, SourceAddress: fl.src != null ? vstr(fl.src) : n.ip != null ? vstr(n.ip) : "", PingSucceeded: fl.ok, "PingReplyDetails (RTT)": fl.ok ? `${fl.hops.length} ms` : "" }, null, { __list: true });
    if (a.TraceRoute) res.TraceRoute = (fl.hops || []).map((h) => vstr(h.ip));
    return [res];
  });
  cmd("Resolve-DnsName", "Name:s:0 Type:s Server:s DnsOnly:sw", (s, a) => {
    let name = String(a.Name); const type = String(a.Type || "A").toUpperCase(); const ipq = v4.parse(name);
    if (ipq != null) name = name.split(".").reverse().join(".") + ".in-addr.arpa";
    else if (!name.includes(".") && suffixOf(s)) name += "." + suffixOf(s);
    const servers = a.Server ? [v4.parse(a.Server)] : [...new Set(s.cfg.nics.filter((x) => !x.disabled).flatMap((x) => x.dns || []))];
    if (!servers.length || servers[0] == null) throw new PSError(`${a.Name} : This operation returned because the timeout period expired`, "OperationTimeout", "ERROR_TIMEOUT,Microsoft.DnsClient.Commands.ResolveDnsName");
    const r = s.lab.dns(s.dev.name, name, ipq != null ? "PTR" : type, servers[0]);
    if (r.rcode === "TIMEOUT") throw new PSError(`${a.Name} : This operation returned because the timeout period expired`, "OperationTimeout", "ERROR_TIMEOUT,Microsoft.DnsClient.Commands.ResolveDnsName");
    if (!r.answers.length) throw new PSError(`${name} : DNS name does not exist`, "ResourceUnavailable", "DNS_ERROR_RCODE_NAME_ERROR,Microsoft.DnsClient.Commands.ResolveDnsName");
    for (const x of r.answers) if (x.type === "A") { s.cfg.dnsCache = s.cfg.dnsCache.filter((c) => c.name !== x.name); s.cfg.dnsCache.push({ name: x.name, data: x.data, ttl: x.ttl }); }
    return r.answers.map((x) => obj({ Name: x.name, Type: x.type, TTL: x.ttl, Section: "Answer", [x.type === "A" ? "IPAddress" : x.type === "AAAA" ? "IPAddress" : x.type === "CNAME" ? "NameHost" : x.type === "MX" ? "NameExchange" : x.type === "PTR" ? "NameHost" : x.type === "SRV" ? "NameTarget" : "Strings"]: x.type === "SRV" ? x.data.split(" ")[3] : x.data }, ["Name", "Type", "TTL", "Section", x.type === "A" || x.type === "AAAA" ? "IPAddress" : x.type === "CNAME" || x.type === "PTR" ? "NameHost" : x.type === "MX" ? "NameExchange" : x.type === "SRV" ? "NameTarget" : "Strings"]));
  });
  cmd("Get-NetFirewallProfile", "Name:s:0", (s) => ["Domain", "Private", "Public"].map((p) => obj({ Name: p, Enabled: s.cfg.firewall.enabled, DefaultInboundAction: "NotConfigured", DefaultOutboundAction: "NotConfigured" }, ["Name", "Enabled", "DefaultInboundAction", "DefaultOutboundAction"])));
  cmd("Set-NetFirewallProfile", "Profile:a:0 Name:a Enabled:s", (s, a, i, out) => { s.cfg.firewall.enabled = /true|1/i.test(String(a.Enabled)); s.lab.touch(); if (!s.cfg.firewall.enabled) out.hint = "Turning the firewall off proves a point but is not the fix. Add a rule that allows only what is needed, then turn it back on."; return []; });
  cmd("New-NetFirewallRule", "DisplayName:s:0 Direction:s Protocol:s LocalPort:a IcmpType:s Action:s Profile:s RemoteAddress:s", (s, a) => {
    const F = s.cfg.firewall; const proto = String(a.Protocol || "TCP").toLowerCase();
    if (/allow/i.test(a.Action || "Allow")) { if (proto.startsWith("icmp")) F.icmp = true; else for (const p of a.LocalPort || []) F.allow.push({ proto, port: +p }); }
    (F.rules = F.rules || []).push({ name: a.DisplayName, proto, ports: a.LocalPort || [], action: a.Action || "Allow" }); s.lab.touch();
    return [obj({ Name: "{" + guid(a.DisplayName) + "}", DisplayName: a.DisplayName, Enabled: "True", Profile: a.Profile || "Any", Direction: a.Direction || "Inbound", Action: a.Action || "Allow", PrimaryStatus: "OK" }, null, { __list: true })];
  });
  cmd("Get-NetFirewallRule", "DisplayName:s:0 Enabled:s", (s, a) => [...(s.cfg.firewall.rules || []), ...(s.cfg.firewall.icmp ? [{ name: "File and Printer Sharing (Echo Request - ICMPv4-In)", action: "Allow" }] : [])].filter((r) => !a.DisplayName || new RegExp("^" + String(a.DisplayName).replace(/\*/g, ".*") + "$", "i").test(r.name)).map((r) => obj({ DisplayName: r.name, Enabled: "True", Direction: "Inbound", Action: r.action }, ["DisplayName", "Enabled", "Direction", "Action"])));
  cmd("Enable-NetFirewallRule", "DisplayName:s:0 DisplayGroup:s Name:s", (s, a) => { const t = String(a.DisplayGroup || a.DisplayName || a.Name || ""); if (/file and printer sharing|echo|icmp/i.test(t)) s.cfg.firewall.icmp = true; if (/remote desktop/i.test(t)) s.cfg.firewall.allow.push({ proto: "tcp", port: 3389 }); s.lab.touch(); return []; });

  // ------------------------------------------------------------------ PowerShell: system
  cmd("Get-ComputerInfo", "Property:a:0", (s, a) => { const C = s.cfg; const o = obj({ CsName: C.hostname, CsDomain: C.domain || "WORKGROUP", CsPartOfDomain: !!C.domain, WindowsProductName: C.os.replace("Microsoft ", ""), OsVersion: "10.0." + C.build.split(".")[0], OsDisplayVersion: C.version, OsBuildNumber: C.build.split(".")[0], BiosSeralNumber: "CND" + guid(C.hostname).slice(0, 7), CsManufacturer: "HP", CsModel: s.dev.type === "server" ? "Virtual Machine" : "HP EliteBook 840 G11" }, null, { __list: true }); return a.Property ? [Object.fromEntries(a.Property.map((p) => [p, getProp(o, p)]))] : [o]; });
  const SERVICES = (s) => { const C = s.cfg; const L = [["Spooler", "Print Spooler", "Running"], ["W32Time", "Windows Time", C.time.ok ? "Running" : "Stopped"], ["Dnscache", "DNS Client", "Running"], ["Dhcp", "DHCP Client", "Running"], ["Netlogon", "Netlogon", C.domain ? "Running" : "Stopped"], ["WinRM", "Windows Remote Management (WS-Management)", C.remoting ? "Running" : "Stopped"], ["IntuneManagementExtension", "Microsoft Intune Management Extension", C.mdm && C.mdm.enrolled ? "Running" : "Stopped"], ["WinDefend", "Microsoft Defender Antivirus Service", "Running"]]; if (C.roles.ad) L.push(["NTDS", "Active Directory Domain Services", "Running"], ["Kdc", "Kerberos Key Distribution Center", "Running"]); if (C.roles.dns) L.push(["DNS", "DNS Server", C.roles.dns.stopped ? "Stopped" : "Running"]); if (C.roles.dhcp) L.push(["DHCPServer", "DHCP Server", C.roles.dhcp.stopped ? "Stopped" : "Running"]); (C.svcState = C.svcState || {}); return L.map(([n, d, st]) => ({ n, d, st: C.svcState[n.toLowerCase()] || st })); };
  cmd("Get-Service", "Name:a:0 DisplayName:s", (s, a) => SERVICES(s).filter((x) => !a.Name || a.Name.some((p) => new RegExp("^" + String(p).replace(/\*/g, ".*") + "$", "i").test(x.n))).map((x) => obj({ Status: x.st, Name: x.n, DisplayName: x.d }, ["Status", "Name", "DisplayName"])));
  const svcSet = (state) => (s, a, i, out) => { for (const n of a.Name || []) { const k = String(n).toLowerCase(); if (!SERVICES(s).some((x) => x.n.toLowerCase() === k)) throw new PSError(`Cannot find any service with service name '${n}'.`, "ObjectNotFound", "NoServiceFoundForGivenName"); s.cfg.svcState[k] = state; if (k === "spooler" && state === "Running") s.cfg.spoolerFixed = true; if (k === "w32time" && state === "Running") s.cfg.time.ok = true; if (k === "dns" && s.cfg.roles.dns) s.cfg.roles.dns.stopped = state !== "Running"; if (k === "dhcpserver" && s.cfg.roles.dhcp) s.cfg.roles.dhcp.stopped = state !== "Running"; } if (state === "Running" && a._restart) out.line(`WARNING: Waiting for service '${a.Name[0]}' to start...`, "warn"); s.lab.touch(); return []; };
  cmd("Start-Service", "Name:a:0", svcSet("Running")); cmd("Stop-Service", "Name:a:0 Force:sw", svcSet("Stopped")); cmd("Restart-Service", "Name:a:0 Force:sw", (s, a, i, out) => svcSet("Running")(s, Object.assign(a, { _restart: true }), i, out));
  cmd("Get-Process", "Name:s:0", () => [["explorer", 5412, 142.9], ["svchost", 1196, 24.5], ["lsass", 788, 21], ["spoolsv", 2808, 13.2]].map(([n, id, m]) => obj({ Handles: 2104, "NPM(K)": 98, "PM(M)": m, "WS(M)": m * 1.4, "CPU(s)": 12.4, Id: id, SI: 1, ProcessName: n }, ["Handles", "NPM(K)", "PM(M)", "WS(M)", "CPU(s)", "Id", "SI", "ProcessName"])));
  cmd("Get-HotFix", "", () => [["KB5046617", "Security Update", "11/12/2026"], ["KB5044284", "Update", "10/8/2026"], ["KB5043937", "Update", "9/10/2026"]].map(([id, d, t]) => obj({ Source: "", Description: d, HotFixID: id, InstalledBy: "NT AUTHORITY\\SYSTEM", InstalledOn: t }, ["Source", "Description", "HotFixID", "InstalledBy", "InstalledOn"])));
  cmd("Get-WinEvent", "LogName:s:0 MaxEvents:n FilterHashtable:s", (s, a) => s.cfg.events.filter((e) => !a.LogName || e.log.toLowerCase() === String(a.LogName).toLowerCase()).slice(0, a.MaxEvents || 10).map((e) => obj({ TimeCreated: e.time || "11/26/2026 7:42:10 AM", Id: e.id, LevelDisplayName: e.level || "Error", Message: e.msg }, ["TimeCreated", "Id", "LevelDisplayName", "Message"])));
  cmd("Get-EventLog", "LogName:s:0 Newest:n EntryType:s", (s, a) => s.cfg.events.filter((e) => e.log.toLowerCase() === String(a.LogName || "System").toLowerCase()).slice(0, a.Newest || 10).map((e, i) => obj({ Index: 4000 + i, Time: "Nov 26 07:42", EntryType: e.level || "Error", Source: e.source || "Service Control Manager", InstanceID: e.id, Message: e.msg }, ["Index", "Time", "EntryType", "Source", "InstanceID", "Message"])));
  cmd("Restart-Computer", "ComputerName:s:0 Force:sw", (s, a, i, out) => { reboot(s, out); return []; });
  function reboot(s, out) {
    const C = s.cfg; out.line(""); out.line(`${C.hostname} is restarting...`, "dim"); out.line(`${C.hostname} is back online.`, "dim");
    if (C.pendingDomain) { C.domain = C.pendingDomain; C.join = "domain"; delete C.pendingDomain; }
    if (C.pendingName) { C.hostname = C.pendingName; delete C.pendingName; }
    if (C.pendingDc) { const p = C.pendingDc; delete C.pendingDc; addAd(s.dev, { domain: p.domain, netbios: p.netbios }); C.nics[0].dns = [C.nics[0].ip]; out.line("The server is now the first domain controller of a new forest.", "ok"); }
    for (const n of C.nics) if (n.dhcp && !n.disabled) renew(s, n);
    if (C.domain) gpApply(s);
    s.lab.touch(); s.cwd = `C:\\Users\\${C.user}`;
  }
  cmd("Rename-Computer", "NewName:s:0 Restart:sw Force:sw DomainCredential:s", (s, a, i, out) => { s.cfg.pendingName = String(a.NewName).toUpperCase(); out.line("WARNING: The changes will take effect after you restart the computer " + s.cfg.hostname + ".", "warn"); if (a.Restart) reboot(s, out); return []; });
  cmd("Add-Computer", "DomainName:s:0 Credential:s OUPath:s Restart:sw NewName:s Force:sw", (s, a, i, out) => {
    const C = s.cfg; const dom = String(a.DomainName).toLowerCase(); if (C.domain === dom) throw new PSError(`Cannot add computer '${C.hostname}' to domain '${dom}' because it is already in that domain.`, "InvalidOperation");
    C.domain = dom; const dc = findDc(s); C.domain = null;
    if (!dc) throw new PSError(`Computer '${C.hostname}' failed to join domain '${dom}' from its current workgroup 'WORKGROUP' with following error message: The specified domain either does not exist or could not be contacted.`, "OperationStopped", "FailToJoinDomainFromWorkgroup,Microsoft.PowerShell.Commands.AddComputerCommand");
    const ad = dc.dev.cfg.roles.ad; const name = (a.NewName || C.hostname).toUpperCase(); const path = a.OUPath || `CN=Computers,${ad.dn}`;
    if (a.OUPath && !ad.ous[a.OUPath] && !ad.containers.includes(a.OUPath)) throw new PSError(`Computer '${C.hostname}' failed to join domain '${dom}' from its current workgroup 'WORKGROUP' with following error message: The system cannot find the file specified. (OU path not found)`, "OperationStopped");
    ad.computers[name.toLowerCase()] = { name, dn: `CN=${name},${path}`, os: C.os.replace("Microsoft ", ""), enabled: true };
    C.pendingDomain = dom; C.secureChannel = true; C.domainNetbios = ad.netbios; if (a.NewName) C.pendingName = name;
    out.line(`WARNING: The changes will take effect after you restart the computer ${C.hostname}.`, "warn"); if (a.Restart) reboot(s, out); return [];
  });
  cmd("Test-ComputerSecureChannel", "Repair:sw Credential:s Server:s Verbose:sw", (s, a, i, out) => {
    const C = s.cfg; if (!C.domain) throw new PSError("Cannot verify the secure channel because the local computer is not domain joined.", "InvalidOperation");
    const dc = findDc(s); if (!dc) throw new PSError(`The secure channel between the local computer and the domain ${C.domain} is broken: the domain controller could not be contacted.`, "ResourceUnavailable");
    if (a.Repair) { if (!a.Credential) out.line("cmdlet Test-ComputerSecureChannel at command pipeline position 1", "dim"); C.secureChannel = true; if (a.Verbose) out.line(`VERBOSE: The secure channel between the local computer and the domain ${C.domain} was successfully repaired.`, "dim"); s.lab.touch(); return [text("True")]; }
    if (a.Verbose) out.line(`VERBOSE: The secure channel between the local computer and the domain ${C.domain} is ${C.secureChannel ? "in good condition" : "broken"}.`, "dim");
    return [text(C.secureChannel ? "True" : "False")];
  });
  cmd("Reset-ComputerMachinePassword", "Server:s Credential:s", (s) => { s.cfg.secureChannel = true; return []; });
  cmd("Get-LocalGroupMember", "Group:s:0 Name:s", (s) => s.cfg.localAdmins.map((m) => obj({ ObjectClass: /\\/.test(m) && !/Administrator$/i.test(m) ? "Group" : "User", Name: m.includes("\\") ? m : `${s.cfg.hostname}\\${m}`, PrincipalSource: m.includes("\\") ? (m.startsWith("AzureAD") ? "AzureAD" : "ActiveDirectory") : "Local" }, ["ObjectClass", "Name", "PrincipalSource"])));
  cmd("Add-LocalGroupMember", "Group:s:0 Member:a", (s, a) => { for (const m of a.Member || []) if (!s.cfg.localAdmins.includes(m)) s.cfg.localAdmins.push(m); return []; });
  cmd("Remove-LocalGroupMember", "Group:s:0 Member:a", (s, a) => { s.cfg.localAdmins = s.cfg.localAdmins.filter((m) => !(a.Member || []).some((x) => x.toLowerCase() === m.toLowerCase())); return []; });
  cmd("Enable-PSRemoting", "Force:sw SkipNetworkProfileCheck:sw", (s, a, i, out) => { s.cfg.remoting = true; if (!s.cfg.services.tcp.includes(5985)) s.cfg.services.tcp.push(5985); s.cfg.firewall.allow.push({ proto: "tcp", port: 5985 }); s.lab.touch(); out.line("WinRM has been updated to receive requests.", "dim"); out.line("WinRM service type changed successfully.", "dim"); return []; });
  cmd("Test-WSMan", "ComputerName:s:0", (s, a) => { const r = resolve(s, a.ComputerName || "localhost"); const fl = r.ip != null && s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: 5985 }); if (!fl || !fl.ok) throw new PSError(`<f:WSManFault xmlns:f="http://schemas.microsoft.com/wbem/wsman/1/wsmanfault" Code="2150859046" Machine="${s.cfg.hostname}"><f:Message>WinRM cannot complete the operation. Verify that the specified computer name is valid, that the computer is accessible over the network, and that a firewall exception for the WinRM service is enabled.</f:Message></f:WSManFault>`, "InvalidOperation"); return [obj({ wsmid: "http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd", ProtocolVersion: "http://schemas.dmtf.org/wbem/wsman/1/wsman.xsd", ProductVendor: "Microsoft Corporation", ProductVersion: "OS: 0.0.0 SP: 0.0 Stack: 3.0" }, null, { __list: true })]; });
  function remoteTarget(s, name) {
    const r = resolve(s, name); if (r.ip == null) throw new PSError(`Connecting to remote server ${name} failed with the following error message : WinRM cannot process the request. The following error occurred while using Kerberos authentication: Cannot find the computer ${name}.`, "OpenError", "NetworkPathNotFound,PSSessionOpenFailed");
    const fl = s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: 5985 }); if (!fl.ok) throw new PSError(`Connecting to remote server ${name} failed with the following error message : WinRM cannot complete the operation. Verify that the specified computer name is valid, that the computer is accessible over the network, and that a firewall exception for the WinRM service is enabled and allows access from this computer.`, "OpenError", "WinRMOperationTimeout,PSSessionOpenFailed");
    const d = s.lab.devices[fl.at]; if (!d || d.engine !== "win" || !d.cfg.remoting) throw new PSError(`Connecting to remote server ${name} failed: the server is not accepting PowerShell remoting connections.`, "OpenError");
    return d;
  }
  cmd("Enter-PSSession", "ComputerName:s:0 VMName:s Credential:s", (s, a, i, out) => {
    if (a.VMName) { const hv = s.cfg.hv; const vm = hv && hv.vms.find((v) => v.name.toLowerCase() === String(a.VMName).toLowerCase()); if (!vm) throw new PSError(`The input VMName ${a.VMName} does not resolve to a single virtual machine.`, "InvalidArgument"); if (vm.state !== "Running") throw new PSError(`The virtual machine ${vm.name} is not in running state.`, "InvalidOperation"); out.push = new Session(Object.assign({ name: vm.name, engine: "win", lab: s.lab, cfg: Object.assign(create({ name: vm.name, type: "server" }).cfg, { hostname: vm.name.toUpperCase() }) }), { remote: vm.name, user: "Administrator" }); return []; }
    const d = remoteTarget(s, a.ComputerName); out.push = new Session(d, { remote: a.ComputerName, user: "Administrator" }); return [];
  });
  cmd("Exit-PSSession", "", (s, a, i, out) => { if (s.remote) out.pop = true; return []; });
  cmd("Invoke-Command", "ComputerName:a:0 ScriptBlock:s:1 VMName:s Credential:s", (s, a, i, out) => {
    const block = a.ScriptBlock && a.ScriptBlock.__block; if (!block) throw new PSError("Cannot validate argument on parameter 'ScriptBlock'. The argument is null.", "InvalidData");
    const res = [];
    for (const cn of a.ComputerName || []) { const d = remoteTarget(s, cn); const rs = new Session(d, { remote: cn }); const r = rs.exec(block); r.lines.forEach((l) => res.push(text(l.t, l.c))); }
    return res;
  });
  native("exit-pssession", (s, a, o, out) => { if (s.remote) out.pop = true; });

  // ------------------------------------------------------------------ roles and features
  const FEATURES = [["AD-Domain-Services", "Active Directory Domain Services"], ["DHCP", "DHCP Server"], ["DNS", "DNS Server"], ["FS-FileServer", "File Server"], ["FS-Resource-Manager", "File Server Resource Manager"], ["FS-DFS-Namespace", "DFS Namespaces"], ["FS-DFS-Replication", "DFS Replication"], ["Hyper-V", "Hyper-V"], ["Print-Services", "Print and Document Services"], ["RSAT-AD-PowerShell", "Active Directory module for Windows PowerShell"], ["GPMC", "Group Policy Management"], ["RSAT-DNS-Server", "DNS Server Tools"], ["RSAT-DHCP", "DHCP Server Tools"], ["Windows-Server-Backup", "Windows Server Backup"], ["Web-Server", "Web Server (IIS)"], ["UpdateServices", "Windows Server Update Services"], ["Failover-Clustering", "Failover Clustering"]];
  cmd("Get-WindowsFeature", "Name:a:0", (s, a) => FEATURES.filter(([n, d]) => !a.Name || a.Name.some((p) => new RegExp("^" + String(p).replace(/\*/g, ".*") + "$", "i").test(n) || new RegExp(String(p).replace(/\*/g, ".*"), "i").test(d))).map(([n, d]) => obj({ "Display Name": `[${s.cfg.features.has(n) ? "X" : " "}] ${d}`, Name: n, "Install State": s.cfg.features.has(n) ? "Installed" : "Available" }, ["Display Name", "Name", "Install State"])));
  cmd("Install-WindowsFeature", "Name:a:0 IncludeManagementTools:sw IncludeAllSubFeature:sw Restart:sw", (s, a, i, out) => {
    if (s.dev.type !== "server") throw new PSError("The target of the specified cmdlet cannot be a Windows client-based operating system.", "DeviceError", "NotSupported");
    const done = [];
    for (const n of a.Name || []) { const f = FEATURES.find(([x]) => x.toLowerCase() === String(n).toLowerCase()); if (!f) throw new PSError(`ArgumentNotValid: The role, role service, or feature name is not valid: '${n}'. The name was not found.`, "InvalidArgument"); s.cfg.features.add(f[0]); done.push(f[1]);
      if (f[0] === "DHCP") { if (!s.cfg.roles.dhcp) addDhcp(s.dev, { authorized: false }); if (a.IncludeManagementTools) s.cfg.features.add("RSAT-DHCP"); }
      if (f[0] === "DNS") { if (!s.cfg.roles.dns) addDns(s.dev, {}); }
      if (f[0] === "Hyper-V") { addHyperV(s.dev, {}); }
      if (f[0] === "AD-Domain-Services" && a.IncludeManagementTools) { s.cfg.features.add("RSAT-AD-PowerShell"); s.cfg.features.add("GPMC"); } }
    s.lab.touch();
    out.line("Success Restart Needed Exit Code      Feature Result"); out.line("------- -------------- ---------      --------------"); out.line(`True    No             Success        {${done.join(", ")}}`);
    return [];
  });
  cmd("Uninstall-WindowsFeature", "Name:a:0", (s, a) => { for (const n of a.Name || []) s.cfg.features.delete(n); return []; });

  // ------------------------------------------------------------------ Active Directory
  const AD = (s) => { if (s.cfg.roles.ad) return s.cfg.roles.ad; const dc = findDc(s); if (dc) return dc.dev.cfg.roles.ad; throw new PSError("Unable to contact the server. This may be because this server does not exist, it is currently down, or it does not have the Active Directory Web Services running.", "ResourceUnavailable", "ActiveDirectoryServer:0,Microsoft.ActiveDirectory.Management.Commands.GetADDomain"); };
  const fullDn = (ad, p) => !p ? null : p.includes("=") ? p.replace(/\s*,\s*/g, ",") : `OU=${p},${ad.dn}`;
  const userObj = (ad, u, props) => { const o = { DistinguishedName: u.dn, Enabled: u.enabled, GivenName: u.given, Name: u.name, ObjectClass: "user", ObjectGUID: guid(u.sam).toLowerCase(), SamAccountName: u.sam, SID: `S-1-5-21-3621-1122-9187-${1100 + Object.keys(ad.users).indexOf(u.sam.toLowerCase())}`, Surname: u.surname, UserPrincipalName: u.upn }; const def = Object.keys(o); if (props) { for (const p of props) { if (p === "*") { Object.assign(o, { LockedOut: u.locked, PasswordLastSet: u.pwdSet, Department: u.props.Department || "", Title: u.props.Title || "", MemberOf: Object.values(ad.groups).filter((g) => g.members.has(u.sam.toLowerCase())).map((g) => g.dn), LastLogonDate: u.props.LastLogonDate || "11/24/2026 7:55:02 AM", PasswordNeverExpires: !!u.props.PasswordNeverExpires }); } else { const k = p.toLowerCase(); o[p] = k === "lockedout" ? u.locked : k === "memberof" ? Object.values(ad.groups).filter((g) => g.members.has(u.sam.toLowerCase())).map((g) => g.dn) : k === "passwordlastset" ? u.pwdSet : u.props[Object.keys(u.props).find((x) => x.toLowerCase() === k)] ?? ""; } } return obj(o, null, { __list: true }); } return obj(o, def, { __list: true }); };
  const findUser = (ad, id) => { const k = String(id).toLowerCase(); return ad.users[k] || Object.values(ad.users).find((u) => u.dn.toLowerCase() === k || u.upn === k || u.name.toLowerCase() === k); };
  const notFound = (id, kind, ad) => Object.assign(new PSError(`Cannot find an object with identity: '${id}' under: '${ad.dn}'.`, "ObjectNotFound", `ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException,Microsoft.ActiveDirectory.Management.Commands.Get${kind}`), { target: `${id}:${kind.replace(/^AD/, "AD")}`, exc: "ADIdentityNotFoundException" });
  function adFilter(expr) {
    if (!expr || expr === "*" || (expr.__block && expr.__block.trim() === "*")) return () => true;
    const e = expr.__block || String(expr); const m = /^\s*(\w+)\s+-(eq|like|ne)\s+["']?([^"']*)["']?\s*$/i.exec(e);
    if (!m) throw new PSError(`Error parsing query: '${e}' Error Message: 'syntax error' at position: '1'.`, "ParserError");
    const [, prop, op, raw] = m; const val = raw.replace(/^\$(true|false)$/i, "$1"); const rx = new RegExp("^" + val.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i");
    return (o) => { const v = String(getProp(o, prop) ?? (o.__raw && o.__raw.props && getProp(o.__raw.props, prop)) ?? ""); return op.toLowerCase() === "eq" ? v.toLowerCase() === val.toLowerCase() : op.toLowerCase() === "ne" ? v.toLowerCase() !== val.toLowerCase() : rx.test(v); };
  }
  const M = "ActiveDirectory";
  cmd("Get-ADDomain", "Identity:s:0", { module: M }, (s) => { const ad = AD(s); return [obj({ AllowedDNSSuffixes: "{}", ComputersContainer: `CN=Computers,${ad.dn}`, DistinguishedName: ad.dn, DNSRoot: ad.domain, DomainControllersContainer: `OU=Domain Controllers,${ad.dn}`, DomainMode: ad.level, Forest: ad.domain, InfrastructureMaster: `${ad.fsmo.InfrastructureMaster}.${ad.domain}`, Name: ad.netbios.toLowerCase(), NetBIOSName: ad.netbios, PDCEmulator: `${ad.fsmo.PDCEmulator}.${ad.domain}`, RIDMaster: `${ad.fsmo.RIDMaster}.${ad.domain}`, UsersContainer: `CN=Users,${ad.dn}` }, null, { __list: true })]; });
  cmd("Get-ADForest", "Identity:s:0", { module: M }, (s) => { const ad = AD(s); return [obj({ DomainNamingMaster: `${ad.fsmo.DomainNamingMaster}.${ad.domain}`, Domains: [ad.domain], ForestMode: ad.forestLevel, GlobalCatalogs: ad.dcs.map((d) => `${d}.${ad.domain}`), Name: ad.domain, RootDomain: ad.domain, SchemaMaster: `${ad.fsmo.SchemaMaster}.${ad.domain}`, Sites: Object.keys(ad.sites) }, null, { __list: true })]; });
  cmd("Get-ADDomainController", "Identity:s:0 Filter:s Discover:sw", { module: M }, (s, a) => { const ad = AD(s); return ad.dcs.map((d) => obj({ ComputerObjectDN: `CN=${d},OU=Domain Controllers,${ad.dn}`, Domain: ad.domain, Enabled: true, Forest: ad.domain, HostName: `${d}.${ad.domain}`.toLowerCase(), IsGlobalCatalog: true, IsReadOnly: false, Name: d, OperationMasterRoles: Object.entries(ad.fsmo).filter(([, v]) => v === d).map(([k]) => k), Site: "Default-First-Site-Name" }, null, { __list: true })); });
  native("netdom", (s, a, o) => { const ad = s.cfg.roles.ad || (findDc(s) || { dev: { cfg: { roles: {} } } }).dev.cfg.roles.ad; if (!ad || a.join(" ").toLowerCase() !== "query fsmo") { o.line("The syntax of this command is: NETDOM QUERY FSMO"); return; } o.line(`Schema master               ${ad.fsmo.SchemaMaster}.${ad.domain}`); o.line(`Domain naming master        ${ad.fsmo.DomainNamingMaster}.${ad.domain}`); o.line(`PDC                         ${ad.fsmo.PDCEmulator}.${ad.domain}`); o.line(`RID pool manager            ${ad.fsmo.RIDMaster}.${ad.domain}`); o.line(`Infrastructure master       ${ad.fsmo.InfrastructureMaster}.${ad.domain}`); o.line("The command completed successfully."); });
  cmd("Move-ADDirectoryServerOperationMasterRole", "Identity:s:0 OperationMasterRole:a:1 Force:sw Confirm:sw", { module: M }, (s, a) => { const ad = AD(s); const dc = String(a.Identity).toUpperCase(); if (!ad.dcs.includes(dc)) throw notFound(a.Identity, "ADDomainController", ad); const map = { 0: "PDCEmulator", 1: "RIDMaster", 2: "InfrastructureMaster", 3: "SchemaMaster", 4: "DomainNamingMaster" }; for (const r of a.OperationMasterRole || []) { const k = map[r] || Object.keys(ad.fsmo).find((x) => x.toLowerCase() === String(r).toLowerCase()); if (k) ad.fsmo[k] = dc; } return []; });
  cmd("Get-ADOrganizationalUnit", "Identity:s:0 Filter:s SearchBase:s Properties:a", { module: M }, (s, a) => { const ad = AD(s); const all = Object.entries(ad.ous).map(([d, x]) => obj({ City: "", Country: "", DistinguishedName: d, LinkedGroupPolicyObjects: (ad.links[d] || []).map((l) => `cn={${(ad.gpos[l.gpo] || {}).id}},cn=policies,cn=system,${ad.dn}`), ManagedBy: "", Name: d.split(",")[0].slice(3), ObjectClass: "organizationalUnit", ProtectedFromAccidentalDeletion: !!x.protected }, null, { __list: true })); if (a.Identity) { const r = all.filter((o) => o.DistinguishedName.toLowerCase() === String(a.Identity).toLowerCase() || o.Name.toLowerCase() === String(a.Identity).toLowerCase()); if (!r.length) throw notFound(a.Identity, "ADOrganizationalUnit", ad); return r; } const f = adFilter(a.Filter || "*"); return all.filter((o) => f(o) && (!a.SearchBase || o.DistinguishedName.toLowerCase().endsWith(String(a.SearchBase).toLowerCase()))); });
  cmd("New-ADOrganizationalUnit", "Name:s:0 Path:s ProtectedFromAccidentalDeletion:s Description:s", { module: M }, (s, a) => { const ad = AD(s); const path = fullDn(ad, a.Path) || ad.dn; if (path !== ad.dn && !ad.ous[path]) throw new PSError(`Directory object not found`, "ObjectNotFound", "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException,Microsoft.ActiveDirectory.Management.Commands.NewADOrganizationalUnit"); const d = `OU=${a.Name},${path}`; if (ad.ous[d]) throw new PSError("An attempt was made to add an object to the directory with a name that is already in use", "NotSpecified", "ActiveDirectoryServer:8305,Microsoft.ActiveDirectory.Management.Commands.NewADOrganizationalUnit"); ad.ous[d] = { protected: a.ProtectedFromAccidentalDeletion === undefined ? true : !!a.ProtectedFromAccidentalDeletion && !/^\$?false$/i.test(String(a.ProtectedFromAccidentalDeletion)) }; return []; });
  cmd("Remove-ADOrganizationalUnit", "Identity:s:0 Recursive:sw Confirm:sw", { module: M }, (s, a) => { const ad = AD(s); const d = Object.keys(ad.ous).find((x) => x.toLowerCase() === String(a.Identity).toLowerCase()); if (!d) throw notFound(a.Identity, "ADOrganizationalUnit", ad); if (ad.ous[d].protected) throw new PSError("Access is denied", "PermissionDenied", "ADProtectedFromAccidentalDeletion"); delete ad.ous[d]; return []; });
  cmd("Set-ADOrganizationalUnit", "Identity:s:0 ProtectedFromAccidentalDeletion:s Description:s", { module: M }, (s, a) => { const ad = AD(s); const d = Object.keys(ad.ous).find((x) => x.toLowerCase() === String(a.Identity).toLowerCase()); if (!d) throw notFound(a.Identity, "ADOrganizationalUnit", ad); if (a.ProtectedFromAccidentalDeletion !== undefined) ad.ous[d].protected = !/^\$?false$/i.test(String(a.ProtectedFromAccidentalDeletion)); return []; });
  cmd("New-ADUser", "Name:s:0 SamAccountName:s UserPrincipalName:s GivenName:s Surname:s DisplayName:s Path:s AccountPassword:s Enabled:s Department:s Title:s EmailAddress:s ChangePasswordAtLogon:s PassThru:sw", { module: M }, (s, a) => {
    const ad = AD(s); const sam = String(a.SamAccountName || a.Name).toLowerCase(); if (ad.users[sam]) throw new PSError("The specified account already exists", "NotSpecified", "ActiveDirectoryServer:1316,Microsoft.ActiveDirectory.Management.Commands.NewADUser");
    const path = fullDn(ad, a.Path) || `CN=Users,${ad.dn}`; if (a.Path && !ad.ous[path] && !ad.containers.includes(path)) throw new PSError("Directory object not found", "ObjectNotFound");
    const enabled = a.Enabled != null && a.Enabled !== false && !/^\$?false$/i.test(String(a.Enabled));
    if (enabled && !a.AccountPassword) throw new PSError("The password does not meet the length, complexity, or history requirement of the domain.", "InvalidData", "ActiveDirectoryServer:1325,Microsoft.ActiveDirectory.Management.Commands.NewADUser");
    if (a.AccountPassword && a.AccountPassword.secret != null) { const pw = a.AccountPassword.secret; const complex = [/[a-z]/, /[A-Z]/, /\d/, /[^\w]/].filter((r) => r.test(pw)).length >= 3; if (pw.length < ad.pwd.MinPasswordLength || (ad.pwd.ComplexityEnabled && !complex)) throw new PSError("The password does not meet the length, complexity, or history requirement of the domain.", "InvalidData", "ActiveDirectoryServer:1325,Microsoft.ActiveDirectory.Management.Commands.NewADUser"); }
    addUser(ad, { name: a.Name, sam: a.SamAccountName || a.Name, upn: a.UserPrincipalName, given: a.GivenName, surname: a.Surname, path, enabled, props: Object.assign({}, a.Department ? { Department: a.Department } : {}, a.Title ? { Title: a.Title } : {}, a.EmailAddress ? { EmailAddress: a.EmailAddress } : {}) });
    return a.PassThru ? [userObj(ad, ad.users[sam])] : [];
  });
  cmd("Get-ADUser", "Identity:s:0 Filter:s Properties:a SearchBase:s LDAPFilter:s", { module: M }, (s, a) => {
    const ad = AD(s);
    if (a.Identity != null) { const u = findUser(ad, a.Identity); if (!u) throw notFound(a.Identity, "ADUser", ad); return [userObj(ad, u, a.Properties)]; }
    if (a.Filter == null && a.LDAPFilter == null) throw new PSError("Cannot process command because of one or more missing mandatory parameters: Filter.", "InvalidArgument", "MissingMandatoryParameter");
    const f = adFilter(a.Filter || "*"); return Object.values(ad.users).filter((u) => !a.SearchBase || u.dn.toLowerCase().endsWith(String(a.SearchBase).toLowerCase())).map((u) => Object.assign(userObj(ad, u, a.Properties), {})).filter((o) => f(Object.assign({}, o, findUser(ad, o.SamAccountName).props, { Enabled: o.Enabled })));
  });
  cmd("Set-ADUser", "Identity:s:0 Department:s Title:s Office:s Description:s EmailAddress:s Enabled:s PasswordNeverExpires:s ChangePasswordAtLogon:s Manager:s UserPrincipalName:s", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) throw notFound(a.Identity, "ADUser", ad); if (a.UserPrincipalName) u.upn = String(a.UserPrincipalName).toLowerCase(); for (const k of ["Department", "Title", "Office", "Description", "EmailAddress", "Manager", "PasswordNeverExpires", "ChangePasswordAtLogon"]) if (a[k] != null) u.props[k] = a[k]; if (a.Enabled != null) u.enabled = !/^\$?false$/i.test(String(a.Enabled)); return []; });
  cmd("Enable-ADAccount", "Identity:s:0", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) { const c = ad.computers[String(a.Identity).toLowerCase().replace(/\$$/, "")]; if (c) { c.enabled = true; return []; } throw notFound(a.Identity, "ADAccount", ad); } u.enabled = true; return []; });
  cmd("Disable-ADAccount", "Identity:s:0", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) { const c = ad.computers[String(a.Identity).toLowerCase().replace(/\$$/, "")]; if (c) { c.enabled = false; return []; } throw notFound(a.Identity, "ADAccount", ad); } u.enabled = false; return []; });
  cmd("Unlock-ADAccount", "Identity:s:0", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) throw notFound(a.Identity, "ADAccount", ad); u.locked = false; return []; });
  cmd("Set-ADAccountPassword", "Identity:s:0 Reset:sw NewPassword:s OldPassword:s", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) throw notFound(a.Identity, "ADAccountPassword", ad); const pw = a.NewPassword && a.NewPassword.secret; if (!pw) throw new PSError("Cannot bind parameter 'NewPassword'. Use (ConvertTo-SecureString 'NewPassword' -AsPlainText -Force).", "InvalidArgument"); u.pwdSet = wd(new Date()); return []; });
  cmd("Search-ADAccount", "LockedOut:sw AccountDisabled:sw PasswordExpired:sw AccountInactive:sw TimeSpan:s UsersOnly:sw SearchBase:s", { module: M }, (s, a) => { const ad = AD(s); return Object.values(ad.users).filter((u) => (a.LockedOut ? u.locked : true) && (a.AccountDisabled ? !u.enabled : true) && (a.AccountInactive ? !!u.props.Inactive : true) && (a.PasswordExpired ? !!u.props.PasswordExpired : true)).map((u) => obj({ AccountExpirationDate: "", DistinguishedName: u.dn, Enabled: u.enabled, LastLogonDate: u.props.LastLogonDate || "", LockedOut: u.locked, Name: u.name, ObjectClass: "user", PasswordExpired: !!u.props.PasswordExpired, PasswordNeverExpires: !!u.props.PasswordNeverExpires, SamAccountName: u.sam, UserPrincipalName: u.upn }, null, { __list: true })); });
  cmd("Remove-ADUser", "Identity:s:0 Confirm:sw", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) throw notFound(a.Identity, "ADUser", ad); const k = u.sam.toLowerCase(); delete ad.users[k]; const groups = []; for (const g of Object.values(ad.groups)) if (g.members.delete(k)) groups.push(g.name); if (ad.recycleBin) ad.deleted.push(Object.assign({}, u, { groups, deletedAt: wt(new Date()) })); return []; });
  cmd("Move-ADObject", "Identity:s:0 TargetPath:s:1", { module: M }, (s, a, input) => {
    const ad = AD(s); const target = fullDn(ad, a.TargetPath);
    if (!ad.ous[target] && !ad.containers.includes(target)) throw new PSError("Directory object not found", "ObjectNotFound", "ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException,Microsoft.ActiveDirectory.Management.Commands.MoveADObject");
    const ids = a.Identity != null ? [a.Identity] : (input || []).map((o) => o && (o.DistinguishedName || (o.__raw && o.__raw.dn))).filter(Boolean);
    if (!ids.length) throw new PSError("Cannot process command because of one or more missing mandatory parameters: Identity.", "InvalidArgument", "MissingMandatoryParameter");
    const all = [...Object.values(ad.users), ...Object.values(ad.computers), ...Object.values(ad.groups)];
    for (const idv of ids) { const id = String(idv).toLowerCase(); const o = all.find((x) => x.dn.toLowerCase() === id || (x.sam || x.name || "").toLowerCase() === id); if (!o) throw notFound(idv, "ADObject", ad); o.dn = o.dn.split(",")[0] + "," + target; }
    s.lab.touch(); return [];
  });
  cmd("New-ADGroup", "Name:s:0 GroupScope:s:1 GroupCategory:s Path:s Description:s SamAccountName:s", { module: M }, (s, a) => { const ad = AD(s); if (!a.GroupScope) throw new PSError("Cannot process command because of one or more missing mandatory parameters: GroupScope.", "InvalidArgument", "MissingMandatoryParameter"); const k = String(a.Name).toLowerCase(); if (ad.groups[k]) throw new PSError("The specified group already exists", "NotSpecified"); const path = fullDn(ad, a.Path) || `CN=Users,${ad.dn}`; ad.groups[k] = { name: a.Name, scope: { 0: "DomainLocal", 1: "Global", 2: "Universal" }[a.GroupScope] || String(a.GroupScope).replace(/^domainlocal$/i, "DomainLocal").replace(/^global$/i, "Global").replace(/^universal$/i, "Universal"), category: a.GroupCategory || "Security", dn: `CN=${a.Name},${path}`, members: new Set() }; return []; });
  const findGroup = (ad, id) => ad.groups[String(id).toLowerCase()] || Object.values(ad.groups).find((g) => g.dn.toLowerCase() === String(id).toLowerCase());
  cmd("Get-ADGroup", "Identity:s:0 Filter:s Properties:a", { module: M }, (s, a) => { const ad = AD(s); const mk = (g) => obj({ DistinguishedName: g.dn, GroupCategory: g.category, GroupScope: g.scope, Name: g.name, ObjectClass: "group", SamAccountName: g.name, SID: "S-1-5-21-3621-1122-9187-" + (1200 + Object.keys(ad.groups).indexOf(g.name.toLowerCase())) }, null, { __list: true }); if (a.Identity != null) { const g = findGroup(ad, a.Identity); if (!g) throw notFound(a.Identity, "ADGroup", ad); return [mk(g)]; } const f = adFilter(a.Filter || "*"); return Object.values(ad.groups).map(mk).filter(f); });
  cmd("Add-ADGroupMember", "Identity:s:0 Members:a:1", { module: M }, (s, a) => { const ad = AD(s); const g = findGroup(ad, a.Identity); if (!g) throw notFound(a.Identity, "ADGroup", ad); for (const m of a.Members || []) { const k = String(m).toLowerCase().replace(/\$$/, ""); const u = findUser(ad, k); const sub = findGroup(ad, k); const c = ad.computers[k]; if (!u && !sub && !c) throw notFound(m, "ADPrincipal", ad); g.members.add(u ? u.sam.toLowerCase() : sub ? sub.name.toLowerCase() : k); } return []; });
  cmd("Remove-ADGroupMember", "Identity:s:0 Members:a:1 Confirm:sw", { module: M }, (s, a) => { const ad = AD(s); const g = findGroup(ad, a.Identity); if (!g) throw notFound(a.Identity, "ADGroup", ad); for (const m of a.Members || []) g.members.delete(String(m).toLowerCase()); return []; });
  cmd("Get-ADGroupMember", "Identity:s:0 Recursive:sw", { module: M }, (s, a) => { const ad = AD(s); const g = findGroup(ad, a.Identity); if (!g) throw notFound(a.Identity, "ADGroup", ad); const out = []; const walk = (grp, seen) => { for (const m of grp.members) { const u = ad.users[m]; const sub = ad.groups[m]; const c = ad.computers[m]; if (sub && a.Recursive) { if (!seen.has(m)) { seen.add(m); walk(sub, seen); } continue; } const x = u || sub || c; if (x) out.push(obj({ distinguishedName: x.dn, name: x.name, objectClass: u ? "user" : sub ? "group" : "computer", SamAccountName: u ? u.sam : (x.name + (c ? "$" : "")) }, ["distinguishedName", "name", "objectClass", "SamAccountName"], { __list: true })); } }; walk(g, new Set()); return out; });
  cmd("Get-ADPrincipalGroupMembership", "Identity:s:0", { module: M }, (s, a) => { const ad = AD(s); const u = findUser(ad, a.Identity); if (!u) throw notFound(a.Identity, "ADPrincipal", ad); return Object.values(ad.groups).filter((g) => g.members.has(u.sam.toLowerCase())).map((g) => obj({ distinguishedName: g.dn, GroupCategory: g.category, GroupScope: g.scope, name: g.name, objectClass: "group" }, null, { __list: true })); });
  cmd("Get-ADComputer", "Identity:s:0 Filter:s Properties:a SearchBase:s", { module: M }, (s, a) => { const ad = AD(s); const mk = (c) => obj({ DistinguishedName: c.dn, DNSHostName: `${c.name}.${ad.domain}`.toLowerCase(), Enabled: c.enabled, Name: c.name, ObjectClass: "computer", OperatingSystem: c.os || "", SamAccountName: c.name + "$" }, ["DistinguishedName", "DNSHostName", "Enabled", "Name", "ObjectClass", "SamAccountName"].concat(a.Properties ? ["OperatingSystem"] : []), { __list: true }); if (a.Identity != null) { const c = ad.computers[String(a.Identity).toLowerCase().replace(/\$$/, "")]; if (!c) throw notFound(a.Identity, "ADComputer", ad); return [mk(c)]; } const f = adFilter(a.Filter || "*"); return Object.values(ad.computers).filter((c) => !a.SearchBase || c.dn.toLowerCase().endsWith(String(a.SearchBase).toLowerCase())).map(mk).filter(f); });
  cmd("New-ADComputer", "Name:s:0 Path:s SamAccountName:s", { module: M }, (s, a) => { const ad = AD(s); const path = fullDn(ad, a.Path) || `CN=Computers,${ad.dn}`; ad.computers[String(a.Name).toLowerCase()] = { name: String(a.Name).toUpperCase(), dn: `CN=${String(a.Name).toUpperCase()},${path}`, os: "", enabled: true }; return []; });
  cmd("Enable-ADOptionalFeature", "Identity:s:0 Scope:s Target:s Confirm:sw", { module: M }, (s, a, i, out) => { const ad = AD(s); if (!/recycle bin/i.test(String(a.Identity))) throw notFound(a.Identity, "ADOptionalFeature", ad); if (ad.recycleBin) throw new PSError("The specified feature is already enabled.", "InvalidOperation"); ad.recycleBin = true; out.line("WARNING: Enabling 'Recycle Bin Feature' on 'CN=Partitions,CN=Configuration," + ad.dn + "' is an irreversible action! You will not be able to disable 'Recycle Bin Feature' on 'CN=Partitions,CN=Configuration," + ad.dn + "' if you proceed.", "warn"); return []; });
  cmd("Get-ADOptionalFeature", "Filter:s:0", { module: M }, (s) => { const ad = AD(s); return [obj({ DistinguishedName: `CN=Recycle Bin Feature,CN=Optional Features,CN=Directory Service,CN=Windows NT,CN=Services,CN=Configuration,${ad.dn}`, EnabledScopes: ad.recycleBin ? [`CN=Partitions,CN=Configuration,${ad.dn}`] : [], FeatureScope: "{ForestOrConfigurationSet}", IsDisableable: false, Name: "Recycle Bin Feature" }, null, { __list: true })]; });
  cmd("Get-ADObject", "Filter:s:0 IncludeDeletedObjects:sw Identity:s Properties:a", { module: M }, (s, a) => { const ad = AD(s); if (!a.IncludeDeletedObjects) return Object.values(ad.users).map((u) => obj({ DistinguishedName: u.dn, Name: u.name, ObjectClass: "user", ObjectGUID: guid(u.sam).toLowerCase() }, null, { __list: true })); if (!ad.recycleBin && !ad.deleted.length) return []; const f = /isDeleted\s+-eq\s+\$true/i.test(String(a.Filter && a.Filter.__block || a.Filter)) ? () => true : adFilter(a.Filter); return ad.deleted.map((u) => obj({ Deleted: true, DistinguishedName: `CN=${u.name}\\0ADEL:${guid(u.sam).toLowerCase()},CN=Deleted Objects,${ad.dn}`, Name: `${u.name}\nDEL:${guid(u.sam).toLowerCase()}`, ObjectClass: "user", ObjectGUID: guid(u.sam).toLowerCase(), SamAccountName: u.sam }, ["Deleted", "DistinguishedName", "Name", "ObjectClass", "ObjectGUID"], { __list: true, __raw: u })).filter((o) => f(Object.assign({}, o, { samaccountname: o.SamAccountName }))); });
  cmd("Restore-ADObject", "Identity:s:0", { module: M }, (s, a, input) => {
    const ad = AD(s); if (!ad.recycleBin) throw new PSError("The Active Directory Recycle Bin is not enabled, so deleted objects cannot be restored with all their attributes.", "InvalidOperation");
    const targets = input.length ? input.map((o) => o.__raw).filter(Boolean) : ad.deleted.filter((u) => guid(u.sam).toLowerCase() === String(a.Identity).toLowerCase() || u.sam.toLowerCase() === String(a.Identity).toLowerCase());
    if (!targets.length) throw notFound(a.Identity || "(pipeline)", "ADObject", ad);
    for (const u of targets) { ad.deleted = ad.deleted.filter((x) => x !== u); addUser(ad, u); }
    return [];
  });
  cmd("Get-ADDefaultDomainPasswordPolicy", "", { module: M }, (s) => { const ad = AD(s); return [obj(Object.assign({ DistinguishedName: ad.dn }, ad.pwd), null, { __list: true })]; });
  cmd("Set-ADDefaultDomainPasswordPolicy", "Identity:s:0 MinPasswordLength:n LockoutThreshold:n ComplexityEnabled:s PasswordHistoryCount:n MaxPasswordAge:s LockoutDuration:s", { module: M }, (s, a) => { const ad = AD(s); for (const k of ["MinPasswordLength", "LockoutThreshold", "PasswordHistoryCount", "MaxPasswordAge", "LockoutDuration"]) if (a[k] != null) ad.pwd[k] = a[k]; if (a.ComplexityEnabled != null) ad.pwd.ComplexityEnabled = !/false/i.test(String(a.ComplexityEnabled)); return []; });
  cmd("New-ADFineGrainedPasswordPolicy", "Name:s:0 Precedence:n MinPasswordLength:n LockoutThreshold:n ComplexityEnabled:s PasswordHistoryCount:n MaxPasswordAge:s", { module: M }, (s, a) => { const ad = AD(s); ad.fgpp[String(a.Name).toLowerCase()] = { Name: a.Name, Precedence: a.Precedence || 10, MinPasswordLength: a.MinPasswordLength || 7, LockoutThreshold: a.LockoutThreshold || 0, subjects: new Set() }; return []; });
  cmd("Add-ADFineGrainedPasswordPolicySubject", "Identity:s:0 Subjects:a:1", { module: M }, (s, a) => { const ad = AD(s); const p = ad.fgpp[String(a.Identity).toLowerCase()]; if (!p) throw notFound(a.Identity, "ADFineGrainedPasswordPolicy", ad); for (const x of a.Subjects || []) p.subjects.add(String(x).toLowerCase()); return []; });
  cmd("Get-ADFineGrainedPasswordPolicy", "Filter:s:0 Identity:s", { module: M }, (s) => Object.values(AD(s).fgpp).map((p) => obj({ Name: p.Name, Precedence: p.Precedence, MinPasswordLength: p.MinPasswordLength, LockoutThreshold: p.LockoutThreshold, AppliesTo: [...p.subjects] }, null, { __list: true })));
  cmd("Get-ADReplicationSite", "Filter:s:0 Identity:s", { module: M }, (s) => Object.keys(AD(s).sites).map((n) => obj({ DistinguishedName: `CN=${n},CN=Sites,CN=Configuration,${AD(s).dn}`, Name: n, ObjectClass: "site" }, null, { __list: true })));
  cmd("New-ADReplicationSite", "Name:s:0", { module: M }, (s, a) => { AD(s).sites[a.Name] = { subnets: [] }; return []; });
  cmd("New-ADReplicationSubnet", "Name:s:0 Site:s Location:s", { module: M }, (s, a) => { const ad = AD(s); const site = ad.sites[a.Site]; if (!site) throw notFound(a.Site, "ADReplicationSite", ad); site.subnets.push(a.Name); return []; });
  cmd("Get-ADReplicationSubnet", "Filter:s:0", { module: M }, (s) => Object.entries(AD(s).sites).flatMap(([n, x]) => x.subnets.map((sn) => obj({ Name: sn, Site: `CN=${n},CN=Sites,CN=Configuration,${AD(s).dn}` }, ["Name", "Site"]))));
  cmd("Install-ADDSForest", "DomainName:s:0 DomainNetbiosName:s InstallDns:sw Force:sw SafeModeAdministratorPassword:s DomainMode:s ForestMode:s NoRebootOnCompletion:sw", { module: "ADDSDeployment" }, (s, a, i, out) => {
    if (s.cfg.roles.ad) throw new PSError("The server is already a domain controller.", "InvalidOperation");
    const n = s.cfg.nics[0]; if (n.dhcp) out.line("WARNING: A static IP address has not been assigned to this computer. A domain controller should have a static IPv4 address before you promote it.", "warn");
    if (!String(a.DomainName).includes(".")) throw new PSError("Verification of prerequisites for Domain Controller promotion failed. The specified domain name is not a valid DNS name. Use a fully qualified name such as lab.local.", "InvalidArgument", "Test.VerifyDcPromoCore.DCPromo.General.77,Microsoft.DirectoryServices.Deployment.PowerShell.Commands.InstallADDSForestCommand");
    const finish = (o) => { o.line(""); o.line("WARNING: Windows Server 2025 domain controllers have a default for the security setting named \"Allow cryptography algorithms compatible with Windows NT 4.0\" that prevents weaker cryptography algorithms when establishing security channel sessions.", "warn"); o.line(""); o.line("WARNING: A delegation for this DNS server cannot be created because the authoritative parent zone cannot be found or it does not run Windows DNS server. If you are integrating with an existing DNS infrastructure, you should manually create a delegation to this DNS server in the parent zone to ensure reliable name resolution from outside the domain \"" + a.DomainName + "\". Otherwise, no action is required.", "warn"); o.line(""); o.line("Message                                         Context           RebootRequired  Status"); o.line("-------                                         -------           --------------  ------"); o.line("Operation completed successfully                DCPromo.General.3          False Success"); s.cfg.pendingDc = { domain: String(a.DomainName).toLowerCase(), netbios: a.DomainNetbiosName }; if (!a.NoRebootOnCompletion) reboot(s, o); s.lastCanon = "Install-ADDSForest -DomainName"; };
    const confirm = (o) => { if (a.Force) { finish(o); return; } s.pending = { prompt: "The target server will be configured as a domain controller and restarted when this operation is complete.\nDo you want to continue with this operation?\n[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is \"Y\"): ", fn: (ans, o2) => { if (/^n/i.test(ans)) { o2.line("Operation cancelled."); return; } finish(o2); } }; };
    if (a.SafeModeAdministratorPassword) { confirm(out); return []; }
    s.pending = { prompt: "SafeModeAdministratorPassword: ", mask: true, fn: (p1, o) => { s.pending = { prompt: "Confirm SafeModeAdministratorPassword: ", mask: true, fn: (p2, o2) => { if (p1 !== p2) { o2.line("The passwords do not match.", "err"); return; } confirm(o2); } }; } };
    return [];
  });

  // ------------------------------------------------------------------ Group Policy
  const G = "GroupPolicy";
  const gpoBy = (ad, name) => { const g = ad.gpos[String(name).toLowerCase()]; if (!g) throw new PSError(`The GPO named '${name}' was not found in the ${ad.domain} domain.`, "ObjectNotFound", "GpoWithNameNotFound,Microsoft.GroupPolicy.Commands.GetGpoCommand"); return g; };
  const gpoObj = (ad, g) => obj({ DisplayName: g.name, DomainName: ad.domain, Owner: `${ad.netbios}\\Domain Admins`, Id: g.id.toLowerCase(), GpoStatus: g.status, Description: g.comment || "", CreationTime: g.created + " 9:12:41 AM", ModificationTime: g.created + " 9:20:03 AM", UserVersion: "AD Version: 0, SysVol Version: 0", ComputerVersion: `AD Version: ${g.settings.length}, SysVol Version: ${g.settings.length}`, WmiFilter: "" }, null, { __list: true });
  cmd("New-GPO", "Name:s:0 Comment:s", { module: G }, (s, a) => { const ad = AD(s); const k = String(a.Name).toLowerCase(); if (ad.gpos[k]) throw new PSError(`A GPO named "${a.Name}" already exists in the ${ad.domain} domain.`, "ResourceExists"); ad.gpos[k] = { name: a.Name, id: guid(a.Name), settings: [], status: "AllSettingsEnabled", filter: new Set(["authenticated users"]), created: wd(new Date()), comment: a.Comment || "" }; return [gpoObj(ad, ad.gpos[k])]; });
  cmd("Get-GPO", "Name:s:0 All:sw Guid:s", { module: G }, (s, a) => { const ad = AD(s); if (a.All) return Object.values(ad.gpos).map((g) => gpoObj(ad, g)); return [gpoObj(ad, gpoBy(ad, a.Name))]; });
  cmd("Remove-GPO", "Name:s:0", { module: G }, (s, a) => { const ad = AD(s); gpoBy(ad, a.Name); delete ad.gpos[String(a.Name).toLowerCase()]; for (const k of Object.keys(ad.links)) ad.links[k] = ad.links[k].filter((l) => l.gpo !== String(a.Name).toLowerCase()); return []; });
  cmd("New-GPLink", "Name:s:0 Target:s:1 LinkEnabled:s Enforced:s Order:n", { module: G }, (s, a) => { const ad = AD(s); const g = gpoBy(ad, a.Name); const t = fullDn(ad, a.Target); if (!ad.ous[t] && t.toLowerCase() !== ad.dn.toLowerCase()) throw new PSError(`The "${a.Target}" container was not found.`, "ObjectNotFound"); const L = (ad.links[t] = ad.links[t] || []); if (L.some((l) => l.gpo === g.name.toLowerCase())) throw new PSError(`The GPO named "${g.name}" is already linked to a Scope of Management with Path "${t}".`, "ResourceExists"); L.push({ gpo: g.name.toLowerCase(), enabled: !/^no$/i.test(String(a.LinkEnabled || "Yes")), enforced: /^yes$/i.test(String(a.Enforced || "No")) }); return [obj({ GpoId: g.id.toLowerCase(), DisplayName: g.name, Enabled: !/^no$/i.test(String(a.LinkEnabled || "Yes")), Enforced: /^yes$/i.test(String(a.Enforced || "No")), Target: t, Order: L.length }, null, { __list: true })]; });
  cmd("Set-GPLink", "Name:s:0 Target:s:1 LinkEnabled:s Enforced:s", { module: G }, (s, a) => { const ad = AD(s); const t = fullDn(ad, a.Target); const l = (ad.links[t] || []).find((x) => x.gpo === String(a.Name).toLowerCase()); if (!l) throw new PSError(`The GPO named "${a.Name}" is not linked to "${t}".`, "ObjectNotFound"); if (a.LinkEnabled) l.enabled = /^yes$/i.test(a.LinkEnabled); if (a.Enforced) l.enforced = /^yes$/i.test(a.Enforced); return []; });
  cmd("Remove-GPLink", "Name:s:0 Target:s:1", { module: G }, (s, a) => { const ad = AD(s); const t = fullDn(ad, a.Target); ad.links[t] = (ad.links[t] || []).filter((x) => x.gpo !== String(a.Name).toLowerCase()); return []; });
  cmd("Get-GPInheritance", "Target:s:0", { module: G }, (s, a) => { const ad = AD(s); const t = fullDn(ad, a.Target); const parts = t.split(","); const chain = []; for (let i = parts.length - 1; i >= 0; i--) { const sub = parts.slice(i).join(","); if (/^(OU=)/i.test(parts[i]) || sub.toLowerCase() === ad.dn.toLowerCase()) chain.unshift(sub); } const inh = chain.flatMap((c) => (ad.links[c] || []).map((l) => (ad.gpos[l.gpo] || {}).name)).filter(Boolean); return [obj({ Name: t.split(",")[0].slice(3).toLowerCase(), ContainerType: t.toLowerCase() === ad.dn.toLowerCase() ? "Domain" : "OU", Path: t.toLowerCase(), GpoInheritanceBlocked: ad.blocked.has(t) ? "Yes" : "No", GpoLinks: (ad.links[t] || []).map((l) => (ad.gpos[l.gpo] || {}).name), InheritedGpoLinks: inh }, null, { __list: true })]; });
  cmd("Set-GPInheritance", "Target:s:0 IsBlocked:s", { module: G }, (s, a) => { const ad = AD(s); const t = fullDn(ad, a.Target); if (/^yes$/i.test(a.IsBlocked)) ad.blocked.add(t); else ad.blocked.delete(t); return []; });
  cmd("Set-GPRegistryValue", "Name:s:0 Key:s ValueName:s Type:s Value:s", { module: G }, (s, a) => { const ad = AD(s); const g = gpoBy(ad, a.Name); g.settings = g.settings.filter((x) => !(x.key === a.Key && x.valueName === a.ValueName)); g.settings.push({ key: a.Key, valueName: a.ValueName, value: a.Value, scope: /^hkcu/i.test(String(a.Key)) ? "user" : "computer", label: `${a.Key}\\${a.ValueName} = ${a.Value}` }); return [gpoObj(ad, g)]; });
  cmd("Set-GPPermission", "Name:s:0 TargetName:s TargetType:s PermissionLevel:s Replace:sw", { module: G }, (s, a) => { const ad = AD(s); const g = gpoBy(ad, a.Name); const t = String(a.TargetName).toLowerCase().replace(/^.*\\/, ""); if (/gpoapply/i.test(a.PermissionLevel)) g.filter.add(t); else if (/none/i.test(a.PermissionLevel)) g.filter.delete(t); else if (/gporead/i.test(a.PermissionLevel)) g.filter.delete(t); return []; });
  cmd("Get-GPPermission", "Name:s:0 All:sw TargetName:s TargetType:s", { module: G }, (s, a) => { const ad = AD(s); const g = gpoBy(ad, a.Name); return [...g.filter].map((f) => obj({ Trustee: f === "authenticated users" ? "Authenticated Users" : (ad.groups[f] ? ad.groups[f].name : f), TrusteeType: ad.users[f] ? "User" : ad.computers[f] ? "Computer" : "WellKnownGroup", Permission: "GpoApply", Inherited: false }, null, { __list: true })).concat([obj({ Trustee: "Domain Admins", TrusteeType: "Group", Permission: "GpoEditDeleteModifySecurity", Inherited: false }, null, { __list: true })]); });
  cmd("Backup-GPO", "Name:s:0 All:sw Path:s", { module: G }, (s, a) => { const ad = AD(s); const list = a.All ? Object.values(ad.gpos) : [gpoBy(ad, a.Name)]; s.cfg.files[String(a.Path || "C:\\GPOBackups").toLowerCase()] = "dir"; return list.map((g) => obj({ DisplayName: g.name, GpoId: g.id.toLowerCase(), Id: guid("bk" + g.name).toLowerCase(), BackupDirectory: a.Path, CreationTime: wt(new Date()), DomainName: ad.domain }, null, { __list: true })); });
  cmd("Get-GPOReport", "Name:s:0 ReportType:s Path:s All:sw", { module: G }, (s, a) => { const ad = AD(s); const g = gpoBy(ad, a.Name); if (a.Path) { s.cfg.files[String(a.Path).toLowerCase()] = "report"; return []; } return [text(`${g.name}: ${g.settings.length ? g.settings.map((x) => x.label).join("; ") : "no settings defined"}`)]; });
  cmd("Get-GPResultantSetOfPolicy", "ReportType:s Path:s Computer:s User:s", { module: G }, (s, a) => { gpApply(s); s.cfg.files[String(a.Path || "C:\\rsop.html").toLowerCase()] = "report"; return [obj({ RsopMode: "Logging", Namespace: "\\\\" + s.cfg.hostname + "\\Root\\Rsop\\NS" + guid("ns"), LoggingComputer: s.cfg.hostname, LoggingUser: s.cfg.user, LoggingMode: "UserAndComputer" }, null, { __list: true })]; });
  cmd("Invoke-GPUpdate", "Computer:s:0 Force:sw RandomDelayInMinutes:n", { module: G }, (s, a) => { const d = a.Computer ? s.lab.dev(a.Computer) : s.dev; if (!d || d.engine !== "win") throw new PSError(`Computer "${a.Computer}" is not responding. The target computer is either turned off or Remote Scheduled Tasks Management Firewall rules are disabled.`, "OperationTimeout"); gpApply(new Session(d)); return []; });

  // ------------------------------------------------------------------ DNS server
  const DS = "DnsServer";
  const dnsR = (s) => { const R = s.cfg.roles.dns; if (!R) throw new PSError("Failed to get information for server " + s.cfg.hostname + ".", "ObjectNotFound"); return R; };
  const zoneOf = (R, name) => { const z = R.zones[String(name).toLowerCase().replace(/\.$/, "")]; if (!z) throw new PSError(`Failed to get the zone information for ${name} on server ${"DC01"}.`, "ObjectNotFound", "WIN32 9601,Get-DnsServerZone"); return z; };
  const recData = (r) => r.type === "A" || r.type === "AAAA" ? { IPv4Address: r.data } : r.type === "CNAME" ? { HostNameAlias: r.data } : r.type === "MX" ? { MailExchange: r.data, Preference: r.prio || 10 } : r.type === "PTR" ? { PtrDomainName: r.data } : { __str: r.data };
  cmd("Get-DnsServerZone", "Name:s:0", { module: DS }, (s, a) => { const R = dnsR(s); return Object.entries(R.zones).filter(([n]) => !a.Name || n === String(a.Name).toLowerCase()).map(([n, z]) => obj({ ZoneName: n, ZoneType: z.type, IsAutoCreated: false, IsDsIntegrated: !!z.ad, IsReverseLookupZone: n.endsWith(".arpa"), IsSigned: !!z.signed }, ["ZoneName", "ZoneType", "IsAutoCreated", "IsDsIntegrated", "IsReverseLookupZone", "IsSigned"])).concat(Object.keys(R.conditional || {}).filter((n) => !a.Name || n === String(a.Name).toLowerCase()).map((n) => obj({ ZoneName: n, ZoneType: "Forwarder", IsAutoCreated: false, IsDsIntegrated: true, IsReverseLookupZone: false, IsSigned: false }, ["ZoneName", "ZoneType", "IsAutoCreated", "IsDsIntegrated", "IsReverseLookupZone", "IsSigned"]))); });
  cmd("Add-DnsServerPrimaryZone", "Name:s:0 NetworkId:s ReplicationScope:s ZoneFile:s DynamicUpdate:s", { module: DS }, (s, a) => { const R = dnsR(s); let name = a.Name; if (a.NetworkId) { const c = v4.cidr(a.NetworkId); if (!c) throw new PSError("The network ID is not valid. Use a value like 10.0.20.0/24.", "InvalidArgument"); const oct = vstr(c.ip).split(".").slice(0, Math.ceil(c.len / 8)); name = oct.reverse().join(".") + ".in-addr.arpa"; } if (!name) throw new PSError("Cannot process command because of one or more missing mandatory parameters: Name.", "InvalidArgument"); const k = String(name).toLowerCase(); if (R.zones[k]) throw new PSError(`Failed to create zone ${name}. The zone already exists on the server.`, "ResourceExists", "WIN32 9609,Add-DnsServerPrimaryZone"); R.zones[k] = { type: "Primary", ad: !!a.ReplicationScope, scope: a.ReplicationScope || null, dynamic: a.DynamicUpdate || (a.ReplicationScope ? "Secure" : "None"), records: [{ name: "@", type: "SOA", data: `${s.cfg.hostname.toLowerCase()}. hostmaster. 1 900 600 86400 3600` }, { name: "@", type: "NS", data: `${s.cfg.hostname.toLowerCase()}.${s.cfg.domain || ""}.` }] }; s.lab.touch(); return []; });
  cmd("Remove-DnsServerZone", "Name:s:0 Force:sw", { module: DS }, (s, a) => { const R = dnsR(s); zoneOf(R, a.Name); delete R.zones[String(a.Name).toLowerCase()]; s.lab.touch(); return []; });
  function addRec(s, zoneName, rec, createPtr) {
    const R = dnsR(s); const Z = zoneOf(R, zoneName); const name = String(rec.name).toLowerCase() === String(zoneName).toLowerCase() ? "@" : String(rec.name).toLowerCase();
    if (Z.records.some((r) => r.name === name && r.type === rec.type && r.data === rec.data)) throw new PSError(`Failed to create resource record ${rec.name} in ${zoneName} zone on server ${s.cfg.hostname}. Resource record already exists.`, "ResourceExists", "WIN32 9711,Add-DnsServerResourceRecord");
    if (rec.type === "CNAME" && Z.records.some((r) => r.name === name)) throw new PSError(`Failed to create resource record ${rec.name} in ${zoneName} zone. A CNAME record cannot share a name with other records.`, "InvalidOperation", "WIN32 9709,Add-DnsServerResourceRecord");
    Z.records.push(Object.assign({}, rec, { name }));
    if (createPtr && rec.type === "A") { const oct = rec.data.split("."); const rev = Object.keys(R.zones).filter((z) => z.endsWith(".in-addr.arpa")).find((z) => (oct.slice(0, 4 - z.replace(".in-addr.arpa", "").split(".").length).reverse().join(".") + "." + z.replace(".in-addr.arpa", "")).length && (oct.join(".") + ".").startsWith(z.replace(".in-addr.arpa", "").split(".").reverse().join(".") + ".")); if (!rev) throw new PSError(`Failed to create PTR record. Resource record ${rec.name} in zone ${zoneName} on server ${s.cfg.hostname} is created successfully, but corresponding PTR record could not be created. Create the reverse lookup zone first.`, "InvalidOperation", "WIN32 9715,Add-DnsServerResourceRecordA"); const host = oct.slice(rev.replace(".in-addr.arpa", "").split(".").length).reverse().join("."); R.zones[rev].records.push({ name: host, type: "PTR", data: `${name === "@" ? "" : name + "."}${zoneName}.`.toLowerCase() }); }
    s.lab.touch();
  }
  cmd("Add-DnsServerResourceRecordA", "Name:s:0 ZoneName:s IPv4Address:s CreatePtr:sw TimeToLive:s", { module: DS }, (s, a) => { if (v4.parse(a.IPv4Address) == null) throw new PSError("The IPv4Address is not valid.", "InvalidArgument"); addRec(s, a.ZoneName, { name: a.Name, type: "A", data: a.IPv4Address }, a.CreatePtr); return []; });
  cmd("Add-DnsServerResourceRecordAAAA", "Name:s:0 ZoneName:s IPv6Address:s", { module: DS }, (s, a) => { addRec(s, a.ZoneName, { name: a.Name, type: "AAAA", data: a.IPv6Address }); return []; });
  cmd("Add-DnsServerResourceRecordCName", "Name:s:0 ZoneName:s HostNameAlias:s", { module: DS }, (s, a) => { addRec(s, a.ZoneName, { name: a.Name, type: "CNAME", data: String(a.HostNameAlias).replace(/\.?$/, ".") }); return []; });
  cmd("Add-DnsServerResourceRecordMX", "Name:s:0 ZoneName:s MailExchange:s Preference:n", { module: DS }, (s, a) => { addRec(s, a.ZoneName, { name: a.Name || "@", type: "MX", data: String(a.MailExchange).replace(/\.?$/, "."), prio: a.Preference || 10 }); return []; });
  cmd("Add-DnsServerResourceRecordPtr", "Name:s:0 ZoneName:s PtrDomainName:s", { module: DS }, (s, a) => { addRec(s, a.ZoneName, { name: a.Name, type: "PTR", data: String(a.PtrDomainName).replace(/\.?$/, ".") }); return []; });
  cmd("Add-DnsServerResourceRecord", "ZoneName:s Name:s A:sw CName:sw Ptr:sw MX:sw IPv4Address:s HostNameAlias:s PtrDomainName:s MailExchange:s Preference:n", { module: DS }, (s, a) => { const type = a.A ? "A" : a.CName ? "CNAME" : a.Ptr ? "PTR" : a.MX ? "MX" : null; if (!type) throw new PSError("Specify a record type such as -A, -CName, -Ptr or -MX.", "InvalidArgument"); addRec(s, a.ZoneName, { name: a.Name || "@", type, data: type === "A" ? a.IPv4Address : String(a.HostNameAlias || a.PtrDomainName || a.MailExchange).replace(/\.?$/, "."), prio: a.Preference }); return []; });
  cmd("Get-DnsServerResourceRecord", "ZoneName:s:0 Name:s RRType:s", { module: DS }, (s, a) => { const Z = zoneOf(dnsR(s), a.ZoneName); return Z.records.filter((r) => (!a.Name || r.name === String(a.Name).toLowerCase()) && (!a.RRType || r.type === String(a.RRType).toUpperCase())).map((r) => obj({ HostName: r.name, RecordType: r.type, Type: { A: 1, NS: 2, CNAME: 5, SOA: 6, PTR: 12, MX: 15, AAAA: 28, SRV: 33 }[r.type] || 0, Timestamp: r.dynamic ? "11/26/2026 9:00:00 AM" : "0", TimeToLive: "01:00:00", RecordData: r.data }, ["HostName", "RecordType", "Type", "Timestamp", "TimeToLive", "RecordData"])); });
  cmd("Remove-DnsServerResourceRecord", "ZoneName:s:0 Name:s RRType:s RecordData:s Force:sw", { module: DS }, (s, a) => { const Z = zoneOf(dnsR(s), a.ZoneName); const before = Z.records.length; Z.records = Z.records.filter((r) => !(r.name === String(a.Name).toLowerCase() && (!a.RRType || r.type === String(a.RRType).toUpperCase()) && (!a.RecordData || r.data.replace(/\.$/, "") === String(a.RecordData).replace(/\.$/, "")))); if (Z.records.length === before) throw new PSError(`Failed to get ${a.Name} record in ${a.ZoneName} zone on server.`, "ObjectNotFound", "WIN32 9714,Remove-DnsServerResourceRecord"); s.lab.touch(); return []; });
  cmd("Set-DnsServerForwarder", "IPAddress:a:0 PassThru:sw", { module: DS }, (s, a) => { dnsR(s).forwarders = (a.IPAddress || []).map(v4.parse).filter((x) => x != null); s.lab.touch(); return []; });
  cmd("Add-DnsServerForwarder", "IPAddress:a:0", { module: DS }, (s, a) => { const R = dnsR(s); for (const x of a.IPAddress || []) { const ip = v4.parse(x); if (ip != null && !R.forwarders.includes(ip)) R.forwarders.push(ip); } s.lab.touch(); return []; });
  cmd("Remove-DnsServerForwarder", "IPAddress:a:0 Force:sw", { module: DS }, (s, a) => { const R = dnsR(s); R.forwarders = R.forwarders.filter((f) => !(a.IPAddress || []).includes(vstr(f))); s.lab.touch(); return []; });
  cmd("Get-DnsServerForwarder", "", { module: DS }, (s) => [obj({ UseRootHint: dnsR(s).rootHints, Timeout: "(3)", EnableReordering: true, IPAddress: dnsR(s).forwarders.map(vstr), ReorderedIPAddress: dnsR(s).forwarders.map(vstr) }, null, { __list: true })]);
  cmd("Add-DnsServerConditionalForwarderZone", "Name:s:0 MasterServers:a ReplicationScope:s", { module: DS }, (s, a) => { const R = dnsR(s); R.conditional[String(a.Name).toLowerCase()] = (a.MasterServers || []).map(v4.parse); s.lab.touch(); return []; });
  cmd("Clear-DnsServerCache", "Force:sw", { module: DS }, () => []);
  cmd("Get-DnsServerCache", "", { module: DS }, () => []);
  cmd("Set-DnsServerRecursion", "Enable:s", { module: DS }, (s, a) => { dnsR(s).rootHints = !/false/i.test(String(a.Enable)); return []; });

  // ------------------------------------------------------------------ DHCP server
  const DH = "DhcpServer";
  const dhR = (s) => { const R = s.cfg.roles.dhcp; if (!R || !R.installed) throw new PSError("Failed to get version of the DHCP server " + s.cfg.hostname + ".", "NotSpecified", "WIN32 1753,Get-DhcpServerVersion"); return R; };
  const scopeOf = (R, id) => { const sc = R.scopes[String(id)]; if (!sc) throw new PSError(`Failed to get scope ${id} on DHCP server. The specified IPv4 subnet does not exist.`, "ObjectNotFound", "DHCP 20022,Get-DhcpServerv4Scope"); return sc; };
  cmd("Add-DhcpServerInDC", "DnsName:s:0 IPAddress:s:1", { module: DH }, (s, a) => { const R = dhR(s); if (!s.cfg.domain) throw new PSError("Failed to add the DHCP server to the list of authorized DHCP servers in Active Directory: This server is not a domain member.", "PermissionDenied", "WIN32 20079,Add-DhcpServerInDC"); R.authorized = true; s.lab.touch(); return []; });
  cmd("Get-DhcpServerInDC", "", { module: DH }, (s) => { const R = s.cfg.roles.dhcp; const n = s.cfg.nics[0]; return R && R.authorized ? [obj({ IPAddress: vstr(n.ip), DnsName: `${s.cfg.hostname}.${s.cfg.domain}`.toLowerCase() }, ["IPAddress", "DnsName"])] : []; });
  cmd("Add-DhcpServerv4Scope", "Name:s:0 StartRange:s EndRange:s SubnetMask:s State:s LeaseDuration:s Description:s", { module: DH }, (s, a) => { const R = dhR(s); const start = v4.parse(a.StartRange), end = v4.parse(a.EndRange), mask = v4.parse(a.SubnetMask); if (start == null || end == null || mask == null) throw new PSError("The StartRange, EndRange and SubnetMask must be IPv4 addresses.", "InvalidArgument"); if (v4.net(start, mask) !== v4.net(end, mask)) throw new PSError("The start and end of the range must be in the same subnet.", "InvalidArgument", "DHCP 20021,Add-DhcpServerv4Scope"); const id = vstr(v4.net(start, mask)); if (R.scopes[id]) throw new PSError(`Failed to add scope ${id}. The specified IPv4 subnet already exists.`, "ResourceExists", "DHCP 20018,Add-DhcpServerv4Scope"); addScope(R, { name: a.Name, start: a.StartRange, end: a.EndRange, mask: a.SubnetMask, state: /inactive/i.test(a.State || "") ? "InActive" : "Active", lease: a.LeaseDuration && a.LeaseDuration.__str ? a.LeaseDuration.__str : "8.00:00:00" }); s.lab.touch(); return []; });
  const scopeObj = (sc) => obj({ ScopeId: vstr(sc.id), SubnetMask: vstr(sc.mask), Name: sc.name, State: sc.state, StartRange: vstr(sc.start), EndRange: vstr(sc.end), LeaseDuration: sc.lease }, ["ScopeId", "SubnetMask", "Name", "State", "StartRange", "EndRange", "LeaseDuration"]);
  cmd("Get-DhcpServerv4Scope", "ScopeId:s:0", { module: DH }, (s, a) => { const R = dhR(s); return a.ScopeId ? [scopeObj(scopeOf(R, a.ScopeId))] : Object.values(R.scopes).map(scopeObj); });
  cmd("Set-DhcpServerv4Scope", "ScopeId:s:0 State:s Name:s LeaseDuration:s", { module: DH }, (s, a) => { const sc = scopeOf(dhR(s), a.ScopeId); if (a.State) sc.state = /inactive/i.test(a.State) ? "InActive" : "Active"; if (a.Name) sc.name = a.Name; if (a.LeaseDuration) sc.lease = a.LeaseDuration.__str || a.LeaseDuration; s.lab.touch(); return []; });
  cmd("Remove-DhcpServerv4Scope", "ScopeId:s:0 Force:sw", { module: DH }, (s, a) => { const R = dhR(s); scopeOf(R, a.ScopeId); delete R.scopes[a.ScopeId]; s.lab.touch(); return []; });
  cmd("Set-DhcpServerv4OptionValue", "ScopeId:s:0 Router:a DnsServer:a DnsDomain:s OptionId:n Value:a Force:sw", { module: DH }, (s, a) => { const R = dhR(s); const target = a.ScopeId ? scopeOf(R, a.ScopeId).options : R.serverOptions; if (a.Router) target[3] = v4.parse(a.Router[0]); if (a.DnsServer) target[6] = a.DnsServer.map(v4.parse); if (a.DnsDomain) target[15] = a.DnsDomain; if (a.OptionId === 3 && a.Value) target[3] = v4.parse(a.Value[0]); if (a.OptionId === 6 && a.Value) target[6] = a.Value.map(v4.parse); s.lab.touch(); return []; });
  cmd("Get-DhcpServerv4OptionValue", "ScopeId:s:0", { module: DH }, (s, a) => { const R = dhR(s); const o = a.ScopeId ? scopeOf(R, a.ScopeId).options : R.serverOptions; const rows = []; if (o[3] != null) rows.push(obj({ OptionId: 3, Name: "Router", Type: "IPv4Address", Value: [vstr(o[3])], VendorClass: "", UserClass: "", PolicyName: "" }, ["OptionId", "Name", "Type", "Value", "VendorClass", "UserClass", "PolicyName"])); if (o[6] && o[6].length) rows.push(obj({ OptionId: 6, Name: "DNS Servers", Type: "IPv4Address", Value: o[6].map(vstr), VendorClass: "", UserClass: "", PolicyName: "" }, ["OptionId", "Name", "Type", "Value", "VendorClass", "UserClass", "PolicyName"])); if (o[15]) rows.push(obj({ OptionId: 15, Name: "DNS Domain Name", Type: "String", Value: [o[15]], VendorClass: "", UserClass: "", PolicyName: "" }, ["OptionId", "Name", "Type", "Value", "VendorClass", "UserClass", "PolicyName"])); return rows; });
  cmd("Add-DhcpServerv4ExclusionRange", "ScopeId:s:0 StartRange:s EndRange:s", { module: DH }, (s, a) => { scopeOf(dhR(s), a.ScopeId).exclusions.push([v4.parse(a.StartRange), v4.parse(a.EndRange)]); s.lab.touch(); return []; });
  cmd("Get-DhcpServerv4ExclusionRange", "ScopeId:s:0", { module: DH }, (s, a) => scopeOf(dhR(s), a.ScopeId).exclusions.map(([x, y]) => obj({ ScopeId: a.ScopeId, StartRange: vstr(x), EndRange: vstr(y) }, ["ScopeId", "StartRange", "EndRange"])));
  cmd("Add-DhcpServerv4Reservation", "ScopeId:s:0 IPAddress:s ClientId:s Name:s Description:s", { module: DH }, (s, a) => { const sc = scopeOf(dhR(s), a.ScopeId); const ip = v4.parse(a.IPAddress); if (ip == null || !v4.inNet(ip, sc.id, sc.mask)) throw new PSError(`Failed to add reservation ${a.IPAddress}. The address is not in scope ${a.ScopeId}.`, "InvalidArgument", "DHCP 20024,Add-DhcpServerv4Reservation"); sc.reservations.push({ ip, mac: String(a.ClientId), name: a.Name || "" }); s.lab.touch(); return []; });
  cmd("Get-DhcpServerv4Reservation", "ScopeId:s:0", { module: DH }, (s, a) => scopeOf(dhR(s), a.ScopeId).reservations.map((r) => obj({ IPAddress: vstr(r.ip), ScopeId: a.ScopeId, ClientId: r.mac, Name: r.name, Type: "Both", Description: "" }, ["IPAddress", "ScopeId", "ClientId", "Name", "Type", "Description"])));
  cmd("Get-DhcpServerv4Lease", "ScopeId:s:0 IPAddress:s", { module: DH }, (s, a) => { const R = dhR(s); const scopes = a.ScopeId ? [scopeOf(R, a.ScopeId)] : Object.values(R.scopes); return scopes.flatMap((sc) => sc.leases.map((l) => obj({ IPAddress: vstr(l.ip), ScopeId: vstr(sc.id), ClientId: macDashes(l.mac).toLowerCase(), HostName: (l.host || "").toLowerCase() + (s.cfg.domain ? "." + s.cfg.domain : ""), AddressState: "Active", LeaseExpiryTime: wt(new Date(l.when + 8 * 3600000)) }, ["IPAddress", "ScopeId", "ClientId", "HostName", "AddressState", "LeaseExpiryTime"]))); });
  cmd("Get-DhcpServerv4ScopeStatistics", "ScopeId:s:0", { module: DH }, (s, a) => { const R = dhR(s); return (a.ScopeId ? [scopeOf(R, a.ScopeId)] : Object.values(R.scopes)).map((sc) => { const total = sc.end - sc.start + 1 - sc.exclusions.reduce((t, [x, y]) => t + (y - x + 1), 0); const used = sc.leases.length + sc.reservations.length; return obj({ ScopeId: vstr(sc.id), Free: Math.max(0, total - used), InUse: used, PercentageInUse: total ? Math.round((100 * used) / total) : 0, Reserved: sc.reservations.length, Pending: 0, SuperscopeName: "" }, ["ScopeId", "Free", "InUse", "PercentageInUse", "Reserved", "Pending", "SuperscopeName"]); }); });
  cmd("Add-DhcpServerv4Failover", "Name:s:0 PartnerServer:s ScopeId:a LoadBalancePercent:n ServerRole:s SharedSecret:s Force:sw MaxClientLeadTime:s", { module: DH }, (s, a) => {
    const R = dhR(s); const ids = (a.ScopeId || []).map(String); if (!ids.length) throw new PSError("Cannot process command because of one or more missing mandatory parameters: ScopeId.", "InvalidArgument", "MissingMandatoryParameter"); ids.forEach((id) => scopeOf(R, id));
    const r = resolve(s, a.PartnerServer); const fl = r.ip != null ? s.lab.flow(s.dev.name, r.ip, { proto: "tcp", dport: 647 }) : { ok: false };
    const pd = fl.ok ? s.lab.devices[fl.at] : null; const PR = pd && pd.cfg.roles && pd.cfg.roles.dhcp;
    if (!PR || !PR.installed) throw new PSError(`Failed to get the DHCP server version for ${a.PartnerServer}. Make sure the partner runs the DHCP Server role and is reachable on TCP 647.`, "ResourceUnavailable", "WIN32 1722,Add-DhcpServerv4Failover");
    if (PR.needsAuth && !PR.authorized) throw new PSError(`The partner server ${a.PartnerServer} is not authorized in Active Directory.`, "InvalidOperation", "DHCP 20070,Add-DhcpServerv4Failover");
    const mode = a.ServerRole ? "HotStandby" : "LoadBalance"; const pct = a.LoadBalancePercent || 50; const me = `${s.cfg.hostname}${s.cfg.domain ? "." + s.cfg.domain : ""}`.toLowerCase();
    R.failover = { name: a.Name, partner: String(a.PartnerServer).toLowerCase(), scopes: ids, mode, pct, role: a.ServerRole || "Active" };
    PR.failover = { name: a.Name, partner: me, scopes: ids, mode, pct: 100 - pct, role: a.ServerRole ? "Standby" : "Active" };
    for (const id of ids) { const sc = R.scopes[id]; sc.leases = sc.leases || []; PR.scopes[id] = Object.assign({}, sc, { options: Object.assign({}, sc.options), exclusions: sc.exclusions.slice(), reservations: sc.reservations, leases: sc.leases }); }
    s.lab.touch(); return [];
  });
  cmd("Get-DhcpServerv4Failover", "Name:s:0", { module: DH }, (s) => { const F = dhR(s).failover; return F ? [obj({ Name: F.name, PartnerServer: F.partner, Mode: F.mode, LoadBalancePercent: F.pct, State: "Normal", ScopeId: F.scopes }, null, { __list: true })] : []; });

  // ------------------------------------------------------------------ file shares and permissions
  cmd("New-SmbShare", "Name:s:0 Path:s:1 FullAccess:a ChangeAccess:a ReadAccess:a Description:s FolderEnumerationMode:s", { module: "SmbShare" }, (s, a) => {
    const k = String(a.Name).toLowerCase(); if (s.cfg.shares[k]) throw new PSError("The name has already been shared.", "ResourceExists", "Windows System Error 2118,New-SmbShare");
    if (!Object.keys(s.cfg.files).some((f) => f === String(a.Path).toLowerCase())) throw new PSError("The system cannot find the file specified.", "ObjectNotFound", "Windows System Error 2,New-SmbShare");
    const acl = []; for (const [lvl, list] of [["Full", a.FullAccess], ["Change", a.ChangeAccess], ["Read", a.ReadAccess]]) for (const x of list || []) acl.push({ who: x, right: lvl });
    if (!acl.length) acl.push({ who: "Everyone", right: "Read" });
    s.cfg.shares[k] = { name: a.Name, path: a.Path, acl, abe: /accessbased/i.test(a.FolderEnumerationMode || "") }; s.cfg.services.tcp = [...new Set(s.cfg.services.tcp.concat([445]))]; s.lab.touch();
    return [obj({ Name: a.Name, ScopeName: "*", Path: a.Path, Description: a.Description || "" }, ["Name", "ScopeName", "Path", "Description"])];
  });
  cmd("Get-SmbShare", "Name:s:0", { module: "SmbShare" }, (s, a) => [["ADMIN$", "C:\\Windows", "Remote Admin"], ["C$", "C:\\", "Default share"], ["IPC$", "", "Remote IPC"]].concat(Object.values(s.cfg.shares).map((x) => [x.name, x.path, ""])).filter(([n]) => !a.Name || n.toLowerCase() === String(a.Name).toLowerCase()).map(([n, p, d]) => obj({ Name: n, ScopeName: "*", Path: p, Description: d }, ["Name", "ScopeName", "Path", "Description"])));
  cmd("Remove-SmbShare", "Name:s:0 Force:sw", { module: "SmbShare" }, (s, a) => { delete s.cfg.shares[String(a.Name).toLowerCase()]; return []; });
  const shareBy = (s, n) => { const x = s.cfg.shares[String(n).toLowerCase()]; if (!x) throw new PSError(`No MSFT_SMBShare objects found with property 'Name' equal to '${n}'.`, "ObjectNotFound"); return x; };
  cmd("Grant-SmbShareAccess", "Name:s:0 AccountName:a AccessRight:s Force:sw", { module: "SmbShare" }, (s, a) => { const sh = shareBy(s, a.Name); for (const w of a.AccountName || []) { sh.acl = sh.acl.filter((x) => x.who.toLowerCase() !== String(w).toLowerCase()); sh.acl.push({ who: w, right: a.AccessRight || "Read" }); } return sh.acl.map((x) => obj({ Name: sh.name, ScopeName: "*", AccountName: x.who, AccessControlType: "Allow", AccessRight: x.right }, ["Name", "ScopeName", "AccountName", "AccessControlType", "AccessRight"])); });
  cmd("Revoke-SmbShareAccess", "Name:s:0 AccountName:a Force:sw", { module: "SmbShare" }, (s, a) => { const sh = shareBy(s, a.Name); sh.acl = sh.acl.filter((x) => !(a.AccountName || []).some((w) => String(w).toLowerCase() === x.who.toLowerCase())); return []; });
  cmd("Get-SmbShareAccess", "Name:s:0", { module: "SmbShare" }, (s, a) => { const sh = shareBy(s, a.Name); return sh.acl.map((x) => obj({ Name: sh.name, ScopeName: "*", AccountName: x.who, AccessControlType: "Allow", AccessRight: x.right }, ["Name", "ScopeName", "AccountName", "AccessControlType", "AccessRight"])); });
  native("icacls", (s, a, o) => {
    const path = a[0]; if (!path) { o.line("ICACLS name /save aclfile [/T] [/C] [/L] [/Q]"); return; } const k = path.toLowerCase(); if (!Object.keys(s.cfg.files).includes(k)) { o.line(`${path}: The system cannot find the file specified.`); o.line("Successfully processed 0 files; Failed processing 1 files"); return; }
    const A = (s.cfg.acls[k] = s.cfg.acls[k] || { inherit: true, aces: ["BUILTIN\\Administrators:(I)(OI)(CI)(F)", "NT AUTHORITY\\SYSTEM:(I)(OI)(CI)(F)", "BUILTIN\\Users:(I)(OI)(CI)(RX)", "CREATOR OWNER:(I)(OI)(CI)(IO)(F)"] });
    for (let i = 1; i < a.length; i++) { const w = a[i].toLowerCase();
      if (w === "/grant" || w === "/grant:r") { const ace = a[++i]; const who = ace.split(":")[0]; if (w === "/grant:r") A.aces = A.aces.filter((x) => !x.toLowerCase().startsWith(who.toLowerCase() + ":")); A.aces.push(ace); }
      else if (w === "/remove" || w === "/remove:g") { const who = a[++i].toLowerCase(); A.aces = A.aces.filter((x) => !x.toLowerCase().startsWith(who + ":")); }
      else if (w === "/inheritance:r") { A.inherit = false; A.aces = A.aces.filter((x) => !x.includes("(I)")); }
      else if (w === "/inheritance:d") { A.inherit = false; A.aces = A.aces.map((x) => x.replace("(I)", "")); }
      else if (w === "/inheritance:e") { A.inherit = true; } }
    if (a.length > 1) { o.line(`processed file: ${path}`); o.line("Successfully processed 1 files; Failed processing 0 files"); return; }
    o.line(`${path} ${A.aces[0] || ""}`); A.aces.slice(1).forEach((x) => o.line(" ".repeat(path.length + 1) + x)); o.line(""); o.line("Successfully processed 1 files; Failed processing 0 files");
  });
  cmd("New-FsrmQuota", "Path:s:0 Size:s Template:s Description:s SoftLimit:sw", { module: "FileServerResourceManager" }, (s, a) => { (s.cfg.quotas = s.cfg.quotas || {})[String(a.Path).toLowerCase()] = { size: a.Size, soft: !!a.SoftLimit }; return []; });
  cmd("Get-FsrmQuota", "Path:s:0", { module: "FileServerResourceManager" }, (s) => Object.entries(s.cfg.quotas || {}).map(([p, q]) => obj({ Path: p, Size: q.size, SoftLimit: q.soft, Usage: 0 }, ["Path", "Size", "SoftLimit", "Usage"])));

  // ------------------------------------------------------------------ Hyper-V
  const HV = "Hyper-V";
  const vmBy = (s, n) => { const v = s.cfg.hv.vms.find((x) => x.name.toLowerCase() === String(n).toLowerCase()); if (!v) throw new PSError(`Hyper-V was unable to find a virtual machine with name "${n}".`, "InvalidArgument", "InvalidParameter,Microsoft.HyperV.PowerShell.Commands.GetVM"); return v; };
  const vmObj = (v) => obj({ Name: v.name, State: v.state, CPUUsage: v.state === "Running" ? 2 : 0, "MemoryAssigned(M)": v.state === "Running" ? v.mem / 1048576 : 0, Uptime: v.state === "Running" ? "00:12:41.2330000" : "00:00:00", Status: "Operating normally", Version: "12.0", Generation: v.gen, MemoryStartup: v.mem, DynamicMemoryEnabled: !!v.dynamic, ProcessorCount: v.cpu || 1, Path: "C:\\ProgramData\\Microsoft\\Windows\\Hyper-V", CheckpointType: "Production" }, ["Name", "State", "CPUUsage", "MemoryAssigned(M)", "Uptime", "Status", "Version"]);
  cmd("Get-VM", "Name:s:0", { module: HV }, (s, a) => s.cfg.hv.vms.filter((v) => !a.Name || v.name.toLowerCase() === String(a.Name).toLowerCase()).map(vmObj));
  cmd("New-VM", "Name:s:0 MemoryStartupBytes:n Generation:n NewVHDPath:s NewVHDSizeBytes:n SwitchName:s Path:s", { module: HV }, (s, a) => { if (s.cfg.hv.vms.some((v) => v.name.toLowerCase() === String(a.Name).toLowerCase())) throw new PSError(`A virtual machine named ${a.Name} already exists.`, "ResourceExists"); if (a.SwitchName && !s.cfg.hv.switches.some((x) => x.name.toLowerCase() === String(a.SwitchName).toLowerCase())) throw new PSError(`Hyper-V was unable to find a virtual switch with name "${a.SwitchName}".`, "InvalidArgument"); const v = { name: a.Name, state: "Off", mem: a.MemoryStartupBytes || 1073741824, gen: a.Generation || 1, vhd: a.NewVHDPath || null, switch: a.SwitchName || null, checkpoints: [], tpm: false, nested: false, dynamic: false, cpu: 1 }; s.cfg.hv.vms.push(v); return [vmObj(v)]; });
  cmd("Start-VM", "Name:s:0", { module: HV }, (s, a) => { const v = vmBy(s, a.Name); if (v.gen === 2 && v.os === "win11" && !v.tpm) throw new PSError(`'${v.name}' failed to start. Windows 11 setup needs a TPM: run Set-VMKeyProtector -NewLocalKeyProtector and Enable-VMTPM first.`, "NotSpecified"); v.state = "Running"; return []; });
  cmd("Stop-VM", "Name:s:0 Force:sw TurnOff:sw", { module: HV }, (s, a) => { vmBy(s, a.Name).state = "Off"; return []; });
  cmd("Checkpoint-VM", "Name:s:0 SnapshotName:s", { module: HV }, (s, a) => { const v = vmBy(s, a.Name); v.checkpoints.push({ name: a.SnapshotName || `${v.name} - (${wt(new Date())})`, at: wt(new Date()), state: v.state }); return []; });
  const cps = (s, a) => vmBy(s, a.VMName || a.Name).checkpoints.map((c) => obj({ VMName: vmBy(s, a.VMName || a.Name).name, Name: c.name, SnapshotType: "Standard", CreationTime: c.at, ParentSnapshotName: "" }, ["VMName", "Name", "SnapshotType", "CreationTime", "ParentSnapshotName"]));
  cmd("Get-VMSnapshot", "VMName:s:0 Name:s", { module: HV }, cps); cmd("Get-VMCheckpoint", "VMName:s:0 Name:s", { module: HV }, cps);
  const restore = (s, a) => { const v = vmBy(s, a.VMName); const c = v.checkpoints.find((x) => x.name.toLowerCase() === String(a.Name).toLowerCase()); if (!c) throw new PSError(`Hyper-V was unable to find a checkpoint named "${a.Name}".`, "InvalidArgument"); v.state = c.state === "Running" ? "Running" : "Off"; v.restored = c.name; return []; };
  cmd("Restore-VMSnapshot", "VMName:s Name:s:0 Confirm:sw", { module: HV }, restore); cmd("Restore-VMCheckpoint", "VMName:s Name:s:0 Confirm:sw", { module: HV }, restore);
  cmd("Set-VMProcessor", "VMName:s:0 Count:n ExposeVirtualizationExtensions:s", { module: HV }, (s, a) => { const v = vmBy(s, a.VMName); if (a.ExposeVirtualizationExtensions != null) { if (v.state === "Running") throw new PSError(`Failed to modify device 'Processor'. The virtual machine '${v.name}' must be turned off to change nested virtualization.`, "InvalidOperation"); v.nested = !/false/i.test(String(a.ExposeVirtualizationExtensions)); } if (a.Count) v.cpu = a.Count; return []; });
  cmd("Get-VMProcessor", "VMName:s:0", { module: HV }, (s, a) => { const v = vmBy(s, a.VMName); return [obj({ VMName: v.name, Count: v.cpu, CompatibilityForMigrationEnabled: false, ExposeVirtualizationExtensions: v.nested }, ["VMName", "Count", "CompatibilityForMigrationEnabled", "ExposeVirtualizationExtensions"])]; });
  cmd("Set-VMMemory", "VMName:s:0 DynamicMemoryEnabled:s MinimumBytes:n MaximumBytes:n StartupBytes:n", { module: HV }, (s, a) => { const v = vmBy(s, a.VMName); if (a.DynamicMemoryEnabled != null) v.dynamic = !/false/i.test(String(a.DynamicMemoryEnabled)); if (a.StartupBytes) v.mem = a.StartupBytes; return []; });
  cmd("Get-VMSwitch", "Name:s:0", { module: HV }, (s) => s.cfg.hv.switches.map((x) => obj({ Name: x.name, SwitchType: x.type, NetAdapterInterfaceDescription: x.type === "External" ? s.cfg.nics[0].desc : "" }, ["Name", "SwitchType", "NetAdapterInterfaceDescription"])));
  cmd("New-VMSwitch", "Name:s:0 SwitchType:s NetAdapterName:s AllowManagementOS:s", { module: HV }, (s, a) => { if (s.cfg.hv.switches.some((x) => x.name.toLowerCase() === String(a.Name).toLowerCase())) throw new PSError(`A virtual switch named ${a.Name} already exists.`, "ResourceExists"); const type = a.NetAdapterName ? "External" : a.SwitchType || "Private"; s.cfg.hv.switches.push({ name: a.Name, type }); return [obj({ Name: a.Name, SwitchType: type, NetAdapterInterfaceDescription: type === "External" ? s.cfg.nics[0].desc : "" }, ["Name", "SwitchType", "NetAdapterInterfaceDescription"])]; });
  cmd("Connect-VMNetworkAdapter", "VMName:s:0 SwitchName:s", { module: HV }, (s, a) => { vmBy(s, a.VMName).switch = a.SwitchName; return []; });
  cmd("Set-VMKeyProtector", "VMName:s:0 NewLocalKeyProtector:sw", { module: HV }, (s, a) => { vmBy(s, a.VMName).kp = true; return []; });
  cmd("Enable-VMTPM", "VMName:s:0", { module: HV }, (s, a) => { const v = vmBy(s, a.VMName); if (!v.kp) throw new PSError(`Failed to add device 'Microsoft Virtual TPM'. The key protector for the virtual machine '${v.name}' could not be unwrapped. Run Set-VMKeyProtector -NewLocalKeyProtector first.`, "InvalidOperation"); if (v.gen !== 2) throw new PSError("A virtual TPM needs a generation 2 virtual machine.", "InvalidOperation"); v.tpm = true; return []; });
  cmd("Get-VMSecurity", "VMName:s:0", { module: HV }, (s, a) => { const v = vmBy(s, a.VMName); return [obj({ TpmEnabled: v.tpm, KsdEnabled: false, Shielded: false, EncryptStateAndVmMigrationTraffic: false }, null, { __list: true })]; });
  cmd("Get-VMIntegrationService", "VMName:s:0", { module: HV }, (s, a) => { vmBy(s, a.VMName); return ["Guest Service Interface", "Heartbeat", "Key-Value Pair Exchange", "Shutdown", "Time Synchronization", "VSS"].map((n) => obj({ VMName: a.VMName, Name: n, Enabled: n !== "Guest Service Interface", PrimaryStatusDescription: "OK" }, ["VMName", "Name", "Enabled", "PrimaryStatusDescription"])); });
  cmd("Enable-VMIntegrationService", "VMName:s:0 Name:s", { module: HV }, () => []);

  // ------------------------------------------------------------------ security, BitLocker, Defender, LAPS
  cmd("Get-MpComputerStatus", "", (s) => [obj({ AMRunningMode: "Normal", AMServiceEnabled: true, AntivirusEnabled: true, AntivirusSignatureAge: s.cfg.defender.sigAge, AntivirusSignatureLastUpdated: wt(new Date(Date.now() - s.cfg.defender.sigAge * 86400000)), BehaviorMonitorEnabled: true, IsTamperProtected: true, RealTimeProtectionEnabled: s.cfg.defender.rtp, AMEngineVersion: s.cfg.defender.engine }, null, { __list: true })]);
  cmd("Update-MpSignature", "", (s) => { s.cfg.defender.sigAge = 0; return []; });
  cmd("Start-MpScan", "ScanType:s", (s, a, i, out) => { out.line(`${a.ScanType || "QuickScan"} completed. No threats found.`, "ok"); return []; });
  cmd("Set-MpPreference", "DisableRealtimeMonitoring:s ExclusionPath:a", (s, a) => { if (a.DisableRealtimeMonitoring != null) s.cfg.defender.rtp = /false/i.test(String(a.DisableRealtimeMonitoring)); return []; });
  cmd("Get-Tpm", "", (s) => [obj({ TpmPresent: s.cfg.tpm.present, TpmReady: s.cfg.tpm.ready, TpmEnabled: true, TpmActivated: true, ManagedAuthLevel: "Full", OwnerClearDisabled: true, ManufacturerVersion: "7.2.3.1" }, null, { __list: true })]);
  const blv = (s) => { const B = s.cfg.bitlocker.C; return obj({ ComputerName: s.cfg.hostname, MountPoint: "C:", EncryptionMethod: B.method || "None", AutoUnlockEnabled: "", AutoUnlockKeyStored: false, MetadataVersion: 2, VolumeStatus: B.status, ProtectionStatus: B.protection, LockStatus: "Unlocked", EncryptionPercentage: B.status === "FullyEncrypted" ? 100 : 0, WipePercentage: 0, VolumeType: "OperatingSystem", CapacityGB: 237.8, KeyProtector: B.protectors.map((p) => Object.defineProperty({ KeyProtectorId: "{" + p.id + "}", AutoUnlockProtector: "", KeyProtectorType: p.type, KeyFileName: "", RecoveryPassword: p.pw || "", KeyCertificateType: "", Thumbprint: "" }, "toString", { value: () => p.type, enumerable: false })) }, ["ComputerName", "MountPoint", "EncryptionMethod", "AutoUnlockEnabled", "AutoUnlockKeyStored", "MetadataVersion", "VolumeStatus", "ProtectionStatus", "LockStatus", "EncryptionPercentage", "WipePercentage", "VolumeType", "CapacityGB", "KeyProtector"], { __list: true }); };
  cmd("Get-BitLockerVolume", "MountPoint:s:0", (s) => [blv(s)]);
  cmd("Enable-BitLocker", "MountPoint:s:0 EncryptionMethod:s RecoveryPasswordProtector:sw TpmProtector:sw UsedSpaceOnly:sw SkipHardwareTest:sw", (s, a, i, out) => {
    const B = s.cfg.bitlocker.C; if (B.status === "FullyEncrypted") throw new PSError("BitLocker is already enabled on this volume.", "InvalidOperation");
    if (!s.cfg.tpm.present) throw new PSError("A compatible Trusted Platform Module (TPM) Security Device cannot be found on this computer.", "InvalidOperation");
    if (a.RecoveryPasswordProtector) B.protectors.push({ type: "RecoveryPassword", id: guid("rp" + s.cfg.hostname), pw: "418913-208230-654687-221804-301796-571406-189530-055462" });
    if (!B.protectors.some((p) => p.type === "Tpm")) B.protectors.unshift({ type: "Tpm", id: guid("tpm" + s.cfg.hostname) });
    B.status = "FullyEncrypted"; B.protection = "On"; B.method = a.EncryptionMethod || "XtsAes128";
    if (a.RecoveryPasswordProtector) { out.line("WARNING: ACTIONS REQUIRED:", "warn"); out.line("1. Save this numerical recovery password in a secure location away from your computer:", "warn"); out.line(""); out.line("418913-208230-654687-221804-301796-571406-189530-055462", "warn"); out.line(""); out.line("To prevent data loss, save this password immediately. This password helps ensure that you can unlock the encrypted volume.", "warn"); }
    return [blv(s)];
  });
  cmd("Add-BitLockerKeyProtector", "MountPoint:s:0 RecoveryPasswordProtector:sw TpmProtector:sw", (s, a) => { const B = s.cfg.bitlocker.C; if (a.RecoveryPasswordProtector) B.protectors.push({ type: "RecoveryPassword", id: guid("rp2" + s.cfg.hostname), pw: "091355-411939-188463-505307-622226-011583-406197-262559" }); if (a.TpmProtector) B.protectors.push({ type: "Tpm", id: guid("tpm2") }); return [blv(s)]; });
  cmd("BackupToAAD-BitLockerKeyProtector", "MountPoint:s:0 KeyProtectorId:s", (s, a) => {
    const C = s.cfg; if (!(C.join === "entra" || C.join === "hybrid")) throw new PSError("The device is not joined to Microsoft Entra ID, so the key cannot be backed up there.", "InvalidOperation");
    const rp = C.bitlocker.C.protectors.find((p) => p.type === "RecoveryPassword" && (!a.KeyProtectorId || String(a.KeyProtectorId).replace(/[{}]/g, "").toLowerCase() === p.id.toLowerCase())); if (!rp) throw new PSError("The specified key protector was not found on this volume.", "ObjectNotFound");
    rp.escrowed = true; const T = s.lab.tenant; if (T) { const d = (T.devices || []).find((x) => x.deviceName.toLowerCase() === C.hostname.toLowerCase()); if (d) d.bitlockerKey = true; } return [blv(s)];
  });
  cmd("Get-LapsADPassword", "Identity:s:0 AsPlainText:sw IncludeHistory:sw", (s, a) => { const ad = AD(s); const c = ad.computers[String(a.Identity).toLowerCase()]; if (!c) throw notFound(a.Identity, "ADComputer", ad); if (!ad.laps || !c.laps) throw new PSError(`No LAPS password found for ${a.Identity}. Check that a LAPS policy applies to the computer and that it has processed policy.`, "ObjectNotFound"); return [obj({ ComputerName: c.name, DistinguishedName: c.dn, Account: "Administrator", Password: a.AsPlainText ? c.laps : "System.Security.SecureString", PasswordUpdateTime: wt(new Date()), ExpirationTimestamp: wt(new Date(Date.now() + 30 * 86400000)), Source: "EncryptedPassword", DecryptionStatus: "Success", AuthorizedDecryptor: `${ad.netbios}\\Domain Admins` }, null, { __list: true })]; });
  cmd("Update-LapsADSchema", "Confirm:sw Verbose:sw", (s, a, i, out) => { const ad = AD(s); ad.lapsSchema = true; out.line("The 'ms-LAPS-Password' schema attribute needs to be added to the AD schema.", "dim"); out.line("Adding the 'ms-LAPS-Password' schema attribute to the AD schema.", "dim"); return []; });
  cmd("Set-LapsADComputerSelfPermission", "Identity:s:0", (s, a) => { const ad = AD(s); if (!ad.lapsSchema) throw new PSError("The LAPS schema extensions are missing. Run Update-LapsADSchema first.", "InvalidOperation"); const ou = fullDn(ad, a.Identity); if (!ad.ous[ou]) throw notFound(a.Identity, "ADOrganizationalUnit", ad); (ad.lapsOus = ad.lapsOus || new Set()).add(ou); ad.laps = true; return [obj({ Name: ou.split(",")[0].slice(3), DistinguishedName: ou }, ["Name", "DistinguishedName"])]; });
  cmd("Invoke-LapsPolicyProcessing", "", (s, a, i, out) => { const dc = findDc(s); if (!dc) throw new PSError("The domain could not be contacted.", "ResourceUnavailable"); const ad = dc.dev.cfg.roles.ad; const c = ad.computers[s.cfg.hostname.toLowerCase()]; const ou = c && c.dn.split(",").slice(1).join(","); const policy = (s.cfg.policies || []).some((p) => /laps/i.test(p.label || "")); if (c && ad.laps && (ad.lapsOus || new Set()).has(ou) && policy) { c.laps = "Vt9#kQ2!mR7zLp4w"; out.line("LAPS policy processing completed: the password was updated and backed up to Active Directory.", "dim"); } else out.line("LAPS policy processing completed: no LAPS policy applies to this computer.", "dim"); return []; });
  cmd("Reset-LapsPassword", "", (s) => [] );
  cmd("Get-LapsAADPassword", "DeviceIds:a:0 IncludePasswords:sw AsPlainText:sw", { module: "Graph" }, (s, a) => { const T = s.lab.tenant; if (!T || !T.connected) throw new PSError("Authentication needed. Please call Connect-MgGraph.", "AuthenticationError"); return (a.DeviceIds || []).map((id) => { const d = (T.devices || []).find((x) => x.deviceName.toLowerCase() === String(id).toLowerCase() || x.azureADDeviceId === id); if (!d || !d.laps) throw new PSError(`No LAPS password was found for device ${id}.`, "ObjectNotFound"); return obj({ DeviceName: d.deviceName, DeviceId: d.azureADDeviceId, Account: d.lapsAccount || "Administrator", Password: a.IncludePasswords ? (a.AsPlainText ? d.laps : "System.Security.SecureString") : "", PasswordExpirationTime: wt(new Date(Date.now() + 30 * 86400000)), PasswordUpdateTime: wt(new Date(Date.now() - 2 * 86400000)) }, null, { __list: true }); }); });

  // ------------------------------------------------------------------ Autopilot and Intune on the device
  cmd("Get-WindowsAutopilotInfo", "OutputFile:s Online:sw GroupTag:s AssignedUser:s Append:sw", { module: "Autopilot" }, (s, a, i, out) => {
    const C = s.cfg; if (C.execPolicy === "Restricted") throw new PSError("File C:\\Program Files\\WindowsPowerShell\\Scripts\\Get-WindowsAutopilotInfo.ps1 cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170.", "SecurityError", "UnauthorizedAccess");
    const serial = "CND" + guid(C.hostname).replace(/-/g, "").slice(0, 7); const hash = "T0FMAwEAHAAAAAoAHgZhSgAACgCaBWFKAAAKA" + guid(serial).replace(/-/g, "") + "...";
    const rec = { "Device Serial Number": serial, "Windows Product ID": "", "Hardware Hash": hash, "Group Tag": a.GroupTag || "" };
    C.autopilot = Object.assign(C.autopilot || {}, { serial, hash, groupTag: a.GroupTag || "" });
    if (a.OutputFile) { C.files[String(a.OutputFile).toLowerCase()] = `Device Serial Number,Windows Product ID,Hardware Hash,Group Tag\n${serial},,${hash},${a.GroupTag || ""}`; out.line(`Gathered details for device with serial number: ${serial}`, "dim"); }
    if (a.Online) { const T = s.lab.tenant; if (!T) throw new PSError("Unable to connect to Intune. Check the internet connection.", "ConnectionError"); out.line("Connected to Intune tenant " + T.name + ".", "dim"); out.line(`Gathered details for device with serial number: ${serial}`, "dim"); out.line("Waiting for 1 of 1 to be imported", "dim"); out.line("All devices imported. Elapsed time to complete import: 47 seconds", "dim"); out.line("Waiting for 1 of 1 to be synced", "dim"); out.line("All devices synced. Elapsed time to complete sync: 2 seconds", "dim"); T.autopilot = (T.autopilot || []).filter((x) => x.serial !== serial).concat([{ serial, groupTag: a.GroupTag || "", user: a.AssignedUser || "" }]); C.autopilot.registered = true; return []; }
    return a.OutputFile ? [] : [obj(rec, null, { __list: true })];
  });
  native("ime-log", () => {});
  cmd("Get-ScheduledTask", "TaskName:s:0 TaskPath:s", (s, a) => { const C = s.cfg; const L = [["\\Microsoft\\Windows\\Workplace Join\\", "Automatic-Device-Join", C.join === "hybrid" ? "Ready" : C.domain ? "Disabled" : "Disabled"], ["\\Microsoft\\Windows\\EnterpriseMgmt\\", "PushLaunch", C.mdm && C.mdm.enrolled ? "Ready" : "Disabled"], ["\\Microsoft\\Windows\\WindowsUpdate\\", "Scheduled Start", "Ready"]]; return L.filter(([p, n]) => (!a.TaskName || n.toLowerCase() === String(a.TaskName).toLowerCase()) && (!a.TaskPath || p.toLowerCase().startsWith(String(a.TaskPath).replace(/\*$/, "").toLowerCase()))).map(([p, n, st]) => obj({ TaskPath: p, TaskName: n, State: C.taskState && C.taskState[n] || st }, ["TaskPath", "TaskName", "State"])); });
  cmd("Enable-ScheduledTask", "TaskName:s:0 TaskPath:s", (s, a) => { (s.cfg.taskState = s.cfg.taskState || {})[a.TaskName] = "Ready"; if (/automatic-device-join/i.test(a.TaskName)) s.cfg.hybridReady = s.cfg.hybridReady || s.cfg.sccpOk; return []; });
  cmd("Start-ScheduledTask", "TaskName:s:0 TaskPath:s", (s, a, i, out) => { const C = s.cfg; if (/automatic-device-join/i.test(a.TaskName)) { if ((C.taskState || {})["Automatic-Device-Join"] !== "Ready") throw new PSError("The task is disabled.", "InvalidOperation"); if (C.sccpOk) { C.join = "hybrid"; C.deviceId = C.deviceId || guid(C.hostname).toLowerCase(); } } if (/pushlaunch/i.test(a.TaskName) && C.mdm && C.mdm.enrolled) { C.lastSync = new Date(); evalCompliance(s.dev, s.lab); out.line("Sync requested. The device will check in with Intune within a few minutes.", "dim"); } return []; });
  // The lab's compliance policy: BitLocker on the OS volume, firewall on, real-time protection on, signatures no older than 1 day
  function complianceIssues(C) { const out = []; if (C.bitlocker.C.status !== "FullyEncrypted") out.push("BitLocker is not enabled on the OS drive"); if (!C.firewall.enabled) out.push("Windows Firewall is off"); if (!C.defender.rtp) out.push("Real-time protection is off"); if ((C.defender.sigAge || 0) > 1) out.push("Antivirus signatures are out of date"); return out; }
  function evalCompliance(dev, lab) { const T = lab && lab.tenant; const d = T && (T.devices || []).find((x) => x.deviceName.toLowerCase() === dev.cfg.hostname.toLowerCase()); if (!d) return; const issues = complianceIssues(dev.cfg); d.complianceState = issues.length ? "noncompliant" : "compliant"; d.issues = issues; d.lastSync = wt(new Date()); lab.touch(); }
  cmd("Get-AppxPackage", "Name:s:0 AllUsers:sw", (s, a) => s.cfg.apps.filter((x) => x.appx && (!a.Name || new RegExp("^" + String(a.Name).replace(/\*/g, ".*") + "$", "i").test(x.name))).map((x) => obj({ Name: x.name, Publisher: "CN=Microsoft Corporation", Version: x.version, PackageFullName: `${x.name}_${x.version}_x64__8wekyb3d8bbwe`, Status: "Ok" }, null, { __list: true })));
  cmd("Get-CimInstance", "ClassName:s:0 Namespace:s", (s, a) => { const c = String(a.ClassName).toLowerCase(); if (c === "win32_bios") return [obj({ SMBIOSBIOSVersion: "W70 Ver. 01.07.00", Manufacturer: "HP", SerialNumber: "CND" + guid(s.cfg.hostname).replace(/-/g, "").slice(0, 7), Version: "HPQOEM - 0" }, null, { __list: true })]; if (c === "win32_computersystem") return [obj({ Name: s.cfg.hostname, Domain: s.cfg.domain || "WORKGROUP", Manufacturer: "HP", Model: "HP EliteBook 840 G11", TotalPhysicalMemory: 17179869184 }, null, { __list: true })]; if (c === "win32_operatingsystem") return [obj({ SystemDirectory: "C:\\WINDOWS\\system32", Organization: "", BuildNumber: s.cfg.build.split(".")[0], Version: "10.0." + s.cfg.build.split(".")[0], Caption: s.cfg.os }, null, { __list: true })]; throw new PSError(`Invalid class "${a.ClassName}"`, "MetadataError"); });

  // ------------------------------------------------------------------ Microsoft Graph PowerShell (Intune data lives on lab.tenant)
  const T_ = (s) => { const T = s.lab.tenant; if (!T || !T.connected) throw new PSError("Authentication needed. Please call Connect-MgGraph.", "AuthenticationError", "Microsoft.Graph.PowerShell.Authentication"); return T; };
  cmd("Connect-MgGraph", "Scopes:a:0 TenantId:s NoWelcome:sw", { module: "Graph" }, (s, a, i, out) => { const T = s.lab.tenant; if (!T) throw new PSError("Could not reach login.microsoftonline.com. Check the internet connection.", "ConnectionError"); T.connected = true; T.scopes = a.Scopes || []; if (!a.NoWelcome) out.line(`Welcome to Microsoft Graph!\n\nConnected via delegated access using 14d82eec-204b-4c2f-b7e8-296a70dab67e\nReadme: https://aka.ms/graph/sdk/powershell\nSDK Docs: https://aka.ms/graph/sdk/powershell/docs\nAPI Docs: https://aka.ms/graph/docs\n\nNOTE: You can use the -NoWelcome parameter to suppress this message.`, "dim"); return []; });
  cmd("Disconnect-MgGraph", "", { module: "Graph" }, (s) => { if (s.lab.tenant) s.lab.tenant.connected = false; return []; });
  cmd("Get-MgContext", "", { module: "Graph" }, (s) => { const T = T_(s); return [obj({ ClientId: "14d82eec-204b-4c2f-b7e8-296a70dab67e", TenantId: T.id, Scopes: T.scopes, AuthType: "Delegated", Account: T.admin || "admin@northwindschools.onmicrosoft.com" }, null, { __list: true })]; });
  const needScope = (T, want) => { if (!T.scopes.some((x) => x.toLowerCase().startsWith(want.toLowerCase()))) throw new PSError(`Insufficient privileges to complete the operation. The signed-in session is missing the ${want} permission. Reconnect with Connect-MgGraph -Scopes "${want}".`, "AuthenticationError", "Authorization_RequestDenied"); };
  const mdObj = (d) => obj({ Id: d.id, DeviceName: d.deviceName, ComplianceState: d.complianceState, OperatingSystem: d.os || "Windows", OSVersion: d.osVersion || "10.0.26100.2894", UserPrincipalName: d.upn || "", LastSyncDateTime: d.lastSync || "11/26/2026 7:58:11 AM", ManagedDeviceOwnerType: d.owner || "company", EnrolledDateTime: d.enrolled || "9/2/2026 8:14:39 AM" }, ["Id", "DeviceName", "ComplianceState", "OperatingSystem", "UserPrincipalName", "LastSyncDateTime"]);
  cmd("Get-MgDeviceManagementManagedDevice", "ManagedDeviceId:s:0 Filter:s All:sw Top:n Property:a", { module: "Graph" }, (s, a) => {
    const T = T_(s); needScope(T, "DeviceManagementManagedDevices.Read"); let list = T.devices || [];
    if (a.ManagedDeviceId) { const d = list.find((x) => x.id === a.ManagedDeviceId); if (!d) throw new PSError(`Resource '${a.ManagedDeviceId}' does not exist or one of its queried reference-property objects are not present.`, "InvalidOperation", "ResourceNotFound"); return [mdObj(d)]; }
    if (a.Filter) { const m = /(\w+)\s+eq\s+'([^']*)'/i.exec(a.Filter); if (m) list = list.filter((d) => String(getProp(d, m[1]) ?? "").toLowerCase() === m[2].toLowerCase()); }
    return list.slice(0, a.Top || 999).map(mdObj);
  });
  cmd("Sync-MgDeviceManagementManagedDevice", "ManagedDeviceId:s:0", { module: "Graph" }, (s, a) => { const T = T_(s); needScope(T, "DeviceManagementManagedDevices.PrivilegedOperations"); const d = (T.devices || []).find((x) => x.id === a.ManagedDeviceId); if (!d) throw new PSError(`Resource '${a.ManagedDeviceId}' does not exist.`, "InvalidOperation", "ResourceNotFound"); d.syncRequested = new Date().toISOString(); const local = Object.values(s.lab.devices).find((x) => x.engine === "win" && x.cfg.hostname.toLowerCase() === d.deviceName.toLowerCase()); if (local && local.cfg.mdm && local.cfg.mdm.enrolled) { local.cfg.lastSync = new Date(); evalCompliance(local, s.lab); } return []; });
  cmd("Get-MgDevice", "DeviceId:s:0 Filter:s All:sw", { module: "Graph" }, (s, a) => { const T = T_(s); needScope(T, "Device.Read"); let list = T.entraDevices || (T.devices || []).map((d) => ({ id: d.azureADDeviceId || d.id, displayName: d.deviceName, trustType: d.trustType || "AzureAd", os: d.os || "Windows", physicalIds: d.groupTag ? [`[OrderId]:${d.groupTag}`] : [] })); if (a.Filter) { const m = /(\w+)\s+eq\s+'([^']*)'/i.exec(a.Filter); if (m) list = list.filter((d) => String(getProp(d, m[1]) ?? "").toLowerCase() === m[2].toLowerCase()); } return list.map((d) => obj({ DeletedDateTime: "", Id: d.id, AccountEnabled: true, DisplayName: d.displayName, OperatingSystem: d.os, TrustType: d.trustType }, ["DeletedDateTime", "Id", "AccountEnabled", "DisplayName", "OperatingSystem", "TrustType"])); });
  cmd("Get-MgGroup", "GroupId:s:0 Filter:s All:sw", { module: "Graph" }, (s, a) => { const T = T_(s); needScope(T, "Group.Read"); let list = T.groups || []; if (a.Filter) { const m = /displayName\s+eq\s+'([^']*)'/i.exec(a.Filter); if (m) list = list.filter((g) => g.displayName.toLowerCase() === m[1].toLowerCase()); } return list.map((g) => obj({ DisplayName: g.displayName, Id: g.id, MailNickname: g.mailNickname || g.displayName.replace(/\W/g, ""), Description: g.description || "", GroupTypes: g.rule ? ["DynamicMembership"] : [], MembershipRule: g.rule || "" }, ["DisplayName", "Id", "MailNickname", "Description", "GroupTypes"])); });
  cmd("New-MgGroup", "DisplayName:s:0 MailEnabled:sw MailNickname:s SecurityEnabled:sw GroupTypes:a MembershipRule:s MembershipRuleProcessingState:s Description:s", { module: "Graph" }, (s, a) => {
    const T = T_(s); needScope(T, "Group.ReadWrite"); const rule = a.MembershipRule || "";
    if (a.GroupTypes && a.GroupTypes.some((x) => /dynamic/i.test(x)) && !rule) throw new PSError("Property 'membershipRule' is required for dynamic groups.", "InvalidOperation", "Request_BadRequest");
    if (rule && !/^\(?\s*(device|user)\.\w+\s+-(eq|ne|startsWith|contains|match|in|any)\s+/i.test(rule)) throw new PSError("Dynamic membership rule validation error: Invalid property or operator.", "InvalidOperation", "Request_BadRequest");
    const g = { displayName: a.DisplayName, id: guid(a.DisplayName).toLowerCase(), rule, description: a.Description || "" };
    if (rule) g.members = groupMembers(T, g);
    (T.groups = T.groups || []).push(g); return [obj({ DisplayName: g.displayName, Id: g.id, MailNickname: a.MailNickname || "", Description: g.description, GroupTypes: a.GroupTypes || [] }, ["DisplayName", "Id", "MailNickname", "Description", "GroupTypes"])];
  });
  // Dynamic device groups re-evaluate on every read: Intune devices and Autopilot registrations both carry the [OrderID] group tag
  function groupMembers(T, g) {
    if (!g.rule) return g.members || [];
    const m = /devicePhysicalIds\s+-any\s+\(?\s*_\s+-eq\s+"\[OrderID\]:([^"]+)"/i.exec(g.rule); if (m) { const tag = m[1].toLowerCase(); const names = (T.devices || []).filter((d) => (d.groupTag || "").toLowerCase() === tag).map((d) => d.deviceName); for (const ap of T.autopilot || []) if ((ap.groupTag || "").toLowerCase() === tag && !(T.devices || []).some((d) => d.serial && d.serial === ap.serial)) names.push(ap.serial); return [...new Set(names)]; }
    const os = /device\.deviceOSType\s+-eq\s+"([^"]+)"/i.exec(g.rule); if (os) return (T.devices || []).filter((d) => (d.os || "Windows").toLowerCase() === os[1].toLowerCase()).map((d) => d.deviceName);
    return g.members || [];
  }
  cmd("Get-MgGroupMember", "GroupId:s:0 All:sw", { module: "Graph" }, (s, a) => { const T = T_(s); const g = (T.groups || []).find((x) => x.id === a.GroupId); if (!g) throw new PSError(`Resource '${a.GroupId}' does not exist.`, "InvalidOperation"); return groupMembers(T, g).map((m) => obj({ Id: guid(m).toLowerCase(), DisplayName: m, DeletedDateTime: "" }, ["Id", "DisplayName", "DeletedDateTime"])); });
  cmd("Get-MgDeviceManagementDeviceCompliancePolicy", "All:sw", { module: "Graph" }, (s) => { const T = T_(s); needScope(T, "DeviceManagementConfiguration.Read"); return (T.compliance || []).map((p) => obj({ Id: p.id || guid(p.name).toLowerCase(), DisplayName: p.name, CreatedDateTime: "9/2/2026 8:02:11 AM", LastModifiedDateTime: "11/12/2026 2:41:55 PM", Version: p.version || 3 }, ["Id", "DisplayName", "CreatedDateTime", "LastModifiedDateTime", "Version"])); });
  cmd("Invoke-MgGraphRequest", "Method:s Uri:s:0 Body:s OutputType:s", { module: "Graph" }, (s, a) => { const T = T_(s); const u = String(a.Uri); if (/managedDevices/i.test(u)) return (T.devices || []).map(mdObj); return [text(`{"@odata.context":"https://graph.microsoft.com/v1.0/$metadata","value":[]}`)]; });

  CL.engines.win = { create, Session, addAd, addDns, addDhcp, addScope, addHyperV, gpApply: (dev) => gpApply(new Session(dev)), renew: (dev, nic) => renew(new Session(dev), nic), session: (dev, o) => new Session(dev, o), CMD, NATIVE, render };
})();
