/* CustomTeQ Cert Lab: Cisco IOS XE show commands, computed from the live network model.
   Output follows the shape of real IOS XE output closely enough to practise reading it. */
(function () {
  "use strict";
  const CL = window.CL; const { v4, v6 } = CL.net; const IOS = CL.engines.ios;
  const { def, runningConfig, ifState, shortIf, cdpIf, fmtVlist, aclText } = IOS;
  const EXEC = "user priv", PRIV = "priv";
  const pad = (s, n) => String(s ?? "").padEnd(n);
  const lpad = (s, n) => String(s ?? "").padStart(n);
  const vstr = v4.str;
  const orderIfs = (d) => Object.values(d.cfg.ifs).sort((a, b) => rank(d, a.name) - rank(d, b.name) || a.name.localeCompare(b.name, undefined, { numeric: true }));
  const rank = (d, n) => d.cfg.kind !== "router" ? (/^Vlan/.test(n) ? 0 : /Ethernet/.test(n) ? 1 : /^Port-channel/.test(n) ? 2 : 3) : (/Ethernet/.test(n) ? 0 : /^Loopback/.test(n) ? 1 : 2);
  const portIndex = (d, name) => { const phys = Object.keys(d.cfg.ifs).filter((n) => /Ethernet/.test(n) && !n.includes(".")); const i = phys.indexOf(name); return i >= 0 ? i + 1 : /^Port-channel(\d+)/.test(name) ? 2087 + +name.slice(12) : 0; };
  const vlanName = (d, v) => (d.cfg.vlans[v] && d.cfg.vlans[v].name) || "";
  const eps = (s) => s.lab.net.endpoints.filter((e) => e.dev === s.dev.name);
  const now = () => new Date();

  // ------------------------------------------------------------------ configuration and system
  def(PRIV, "show running-config", (s, p, out) => runningConfig(s.dev).forEach((l) => out.line(l)));
  def(PRIV, "show running-config interface <ifc:iface>", (s, p, out) => runningConfig(s.dev, p.ifc).forEach((l) => out.line(l)));
  def(PRIV, "show startup-config", (s, p, out) => {
    if (!s.cfg.saved) { out.line("startup-config is not present", "err"); return; }
    const tmp = { name: s.dev.name, cfg: IOS.unsnap(s.cfg.saved), lab: s.lab }; tmp.cfg.saved = s.cfg.saved;
    const lines = runningConfig(tmp).slice(1); lines[1] = lines[1].replace("Current", "Using") + " "; lines.forEach((l) => out.line(l));
  });
  def(EXEC, "show version", (s, p, out) => {
    const C = s.cfg; const P = IOS.PLATFORM[C.kind]; const phys = Object.keys(C.ifs).filter((n) => /Ethernet/.test(n) && !n.includes("."));
    out.text(`Cisco IOS XE Software, Version 17.09.04a
Cisco IOS Software [Cupertino], ${C.kind === "router" ? "ISR Software (X86_64_LINUX_IOSD-UNIVERSALK9-M)" : "Catalyst L3 Switch Software (CAT9K_LITE_IOSXE)"}, Version 17.9.4a, RELEASE SOFTWARE (fc3)
Technical Support: http://www.cisco.com/techsupport
Copyright (c) 1986-2023 by Cisco Systems, Inc.

ROM: IOS-XE ROMMON

${C.hostname} uptime is 3 hours, 12 minutes
Uptime for this control processor is 3 hours, 14 minutes
System returned to ROM by Reload Command
System image file is "bootflash:packages.conf"
Last reload reason: Reload Command

cisco ${P.model} (1RU) processor with 1795999K/6147K bytes of memory.
Processor board ID FDO2${(s.dev.baseMac || "0000").replace(/\./g, "").slice(-6).toUpperCase()}
${phys.length} ${C.kind === "router" ? "Gigabit Ethernet" : "Ethernet"} interfaces
32768K bytes of non-volatile configuration memory.
8388608K bytes of physical memory.

Configuration register is 0x2102`);
  });
  def(EXEC, "show clock", (s, p, out) => { const d = now(); const synced = ntpSynced(s); out.line(`${synced ? "" : "*"}${d.toTimeString().slice(0, 8)}.${String(d.getMilliseconds()).padStart(3, "0")} EST ${d.toDateString().replace(/ (\d{4})$/, " $1")}`); });
  def(EXEC, "show history", (s, p, out) => s.hist.forEach((h) => out.line("  " + h)));
  def(EXEC, "show users", (s, p, out) => { out.line("    Line       User       Host(s)              Idle       Location"); out.line(`*  0 con 0     ${pad(s.user || "", 10)} idle                 00:00:00`); out.line(""); out.line("  Interface    User               Mode         Idle     Peer Address"); });
  def(EXEC, "show ip ssh", (s, p, out) => {
    const C = s.cfg; if (C.rsa) { out.line(`SSH Enabled - version ${C.rsa >= 768 && C.sshVer !== 1 ? "2.0" : "1.99"}`); out.line("Authentication methods:publickey,keyboard-interactive,password"); out.line("Authentication timeout: 120 secs; Authentication retries: 3"); out.line(`Minimum expected Diffie Hellman key size : 2048 bits`); out.line(`IOS Keys in SECSH format(ssh-rsa, base64 encoded): ${C.hostname}.${C.domain}`); }
    else { out.line("SSH Disabled - version 1.99"); out.line("%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2)."); }
  });
  def(PRIV, "show crypto key mypubkey rsa", (s, p, out) => { if (!s.cfg.rsa) return; out.line(`% Key pair was generated at: ${now().toTimeString().slice(0, 8)} EST ${now().toDateString()}`); out.line(`Key name: ${s.cfg.hostname}.${s.cfg.domain}`); out.line(`Key type: RSA KEYS ${s.cfg.rsa} bits`); out.line(" Storage Device: private-config"); out.line(" Usage: General Purpose Key"); out.line(" Key is not exportable. Redundancy enabled."); });
  def(EXEC, "show vtp status", (s, p, out) => { out.text(`VTP Version capable             : 1 to 3\nVTP version running             : 1\nVTP Domain Name                 : \nVTP Pruning Mode                : Disabled\nVTP Traps Generation            : Disabled\nDevice ID                       : ${s.dev.baseMac}\n\nFeature VLAN:\n--------------\nVTP Operating Mode                : ${s.cfg.vtp[0].toUpperCase() + s.cfg.vtp.slice(1)}\nMaximum VLANs supported locally   : 4096\nNumber of existing VLANs          : ${Object.keys(s.cfg.vlans).length}`); }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show errdisable recovery", (s, p, out) => { out.line("ErrDisable Reason            Timer Status"); out.line("-----------------            --------------"); for (const c of ["arp-inspection", "bpduguard", "dhcp-rate-limit", "link-flap", "psecure-violation", "udld"]) out.line(pad(c, 29) + (s.cfg.errRecovery.causes.includes(c) ? "Enabled" : "Disabled")); out.line(""); out.line(`Timer interval: ${s.cfg.errRecovery.interval} seconds`); }, { kinds: ["switch", "l3switch"] });

  // ------------------------------------------------------------------ interfaces
  function ipBrief(s, out, six) {
    if (six) {
      for (const i of orderIfs(s.dev)) { if (i.sw) continue; const [st, pr] = ifState(s.dev, i.name); out.line(pad(i.name, 30) + `[${st === "administratively down" ? "administratively down/down" : st + "/" + pr}]`); const ep = eps(s).find((e) => e.ifc === i.name); const ll = ep && ep.ll6; if (ll) out.line("    " + v6.str(ll)); else if (!i.ip6.length) out.line("    unassigned"); for (const a of i.ip6) out.line("    " + v6.str(a.addr)); }
      return;
    }
    out.line("Interface              IP-Address      OK? Method Status                Protocol");
    for (const i of orderIfs(s.dev)) {
      const [st, pr] = ifState(s.dev, i.name);
      const ip = i.ip != null ? vstr(i.ip) : "unassigned"; const method = i.ipDhcp ? "DHCP" : i.ip != null ? "manual" : "unset";
      const c1 = i.name.length >= 23 ? i.name + " " : pad(i.name, 23); const over = c1.length - 23;
      out.line(`${c1}${pad(ip, Math.max(ip.length + 1, 16 - over))}YES ${pad(method, 7)}${pad(st, 22)}${pr}`);
    }
  }
  def(EXEC, "show ip interface brief", (s, p, out) => ipBrief(s, out));
  def(EXEC, "show ipv6 interface brief", (s, p, out) => ipBrief(s, out, true));
  def(EXEC, "show interfaces description", (s, p, out) => { out.line("Interface                      Status         Protocol Description"); for (const i of orderIfs(s.dev)) { const [st, pr] = ifState(s.dev, i.name); out.line(`${pad(shortIf(i.name), 31)}${pad(st === "administratively down" ? "admin down" : st, 15)}${pad(pr, 9)}${i.desc}`); } });
  function linkInfo(s, name) {
    const L = s.lab; const peer = L.peer(s.dev.name, name); if (!peer) return null;
    const l = L.links.find((x) => (x.a.dev === s.dev.name && x.a.port === name) || (x.b.dev === s.dev.name && x.b.port === name));
    const ng = L.negotiate(l); const mine = l.a.dev === s.dev.name && l.a.port === name ? ng.a : ng.b; return { peer, l, ng, mine };
  }
  def(EXEC, "show interfaces <ifc:iface>", (s, p, out) => showIf(s, p.ifc, out));
  def(EXEC, "show interfaces", (s, p, out) => orderIfs(s.dev).forEach((i) => showIf(s, i.name, out)));
  function showIf(s, name, out) {
    const i = s.cfg.ifs[name]; const [st, pr] = ifState(s.dev, name);
    const reason = i.err ? " (err-disabled)" : st === "down" && /Ethernet/.test(name) && !name.includes(".") ? " (notconnect)" : "";
    out.line(`${name} is ${st}, line protocol is ${pr}${reason}`);
    const hw = /^Vlan/.test(name) ? "EtherSVI" : /^Loopback/.test(name) ? "Loopback" : /^Port-channel/.test(name) ? "EtherChannel" : IOS.PLATFORM[s.cfg.kind].hw;
    if (!/^Loopback/.test(name)) out.line(`  Hardware is ${hw}, address is ${i.mac} (bia ${i.mac})`); else out.line(`  Hardware is ${hw}`);
    if (i.desc) out.line(`  Description: ${i.desc}`);
    if (i.ip != null) out.line(`  Internet address is ${vstr(i.ip)}/${v4.len(i.mask)}`);
    out.line(`  MTU ${i.mtu} bytes, BW ${i.bw || (/^Te/.test(name) ? 10000000 : /^Loopback/.test(name) ? 8000000 : 1000000)} Kbit/sec, DLY 10 usec,`);
    out.line("     reliability 255/255, txload 1/255, rxload 1/255");
    out.line(`  Encapsulation ${i.encap ? `802.1Q Virtual LAN, Vlan ID  ${i.encap.vid}.` : "ARPA, loopback not set"}`);
    if (/Ethernet/.test(name) && !name.includes(".")) {
      const li = linkInfo(s, name); const up = st === "up";
      const sp = i.speed !== "auto" ? i.speed : up && li ? li.mine.speed : "auto"; const dp = i.duplex !== "auto" ? i.duplex : up && li ? li.mine.duplex : "auto";
      const auto = (x, y) => (x === "auto" ? (up ? "a-" : "") : "");
      out.line(`  ${up ? (dp === "half" ? "Half-duplex" : "Full-duplex") : "Auto-duplex"}, ${up ? sp + "Mb/s" : "Auto-speed"}, media type is 10/100/1000BaseTX`);
      const mm = up && li && li.ng.mismatch; const half = dp === "half";
      const c = i.counters || { in: 18233 + i.name.length * 37, out: 15120 + i.name.length * 29 };
      out.line("  input flow-control is unsupported output flow-control is unsupported");
      out.line("  ARP type: ARPA, ARP Timeout 04:00:00");
      out.line("  Last input 00:00:01, output 00:00:00, output hang never");
      out.line("  5 minute input rate 2000 bits/sec, 3 packets/sec");
      out.line("  5 minute output rate 3000 bits/sec, 4 packets/sec");
      out.line(`     ${c.in} packets input, ${c.in * 112} bytes, 0 no buffer`);
      out.line(`     Received ${Math.round(c.in / 9)} broadcasts (0 IP multicasts)`);
      out.line(`     ${mm && !half ? 412 : 0} runts, 0 giants, 0 throttles`);
      out.line(`     ${mm && !half ? 1893 : 0} input errors, ${mm && !half ? 1481 : 0} CRC, 0 frame, 0 overrun, 0 ignored`);
      out.line(`     ${c.out} packets output, ${c.out * 98} bytes, 0 underruns`);
      out.line(`     0 output errors, ${mm && half ? 2240 : 0} collisions, 1 interface resets`);
      out.line(`     0 unknown protocol drops`);
      out.line(`     0 babbles, ${mm && half ? 861 : 0} late collision, ${mm && half ? 117 : 0} deferred`);
      out.line("     0 lost carrier, 0 no carrier, 0 pause output");
    }
  }
  def(EXEC, "show interfaces status", (s, p, out) => statusTable(s, out, null), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show interfaces status err-disabled", (s, p, out) => { out.line("Port         Name               Status       Reason               Err-disabled Vlans"); for (const i of orderIfs(s.dev)) if (i.err) out.line(`${pad(shortIf(i.name), 13)}${pad(i.desc.slice(0, 18), 19)}${pad("err-disabled", 13)}${i.err}`); }, { kinds: ["switch", "l3switch"] });
  function statusTable(s, out) {
    out.line("Port         Name               Status       Vlan       Duplex  Speed Type");
    for (const i of orderIfs(s.dev)) {
      if (!/Ethernet|Port-channel/.test(i.name) || i.name.includes(".")) continue;
      const [st, pr] = ifState(s.dev, i.name); const L = s.lab;
      let status = i.err ? "err-disabled" : st === "administratively down" ? "disabled" : st === "up" && pr === "up" ? "connected" : st === "up" ? "suspended" : "notconnect";
      let vlan = "1";
      if (!i.sw) vlan = "routed";
      else { const peer = L.peer(s.dev.name, i.name); const sp = st === "up" ? L.swPort(s.dev, i.name, peer && L.devices[peer.dev], peer && peer.port) : null; vlan = sp && sp.mode === "trunk" ? "trunk" : String(i.mode === "trunk" ? "trunk" : i.accessVlan); }
      const li = /^Port-channel/.test(i.name) ? null : linkInfo(s, i.name); const up = status === "connected";
      const dup = up && li ? (i.duplex === "auto" ? "a-" : "") + li.mine.duplex : i.duplex === "auto" ? "auto" : i.duplex;
      const spd = up && li ? (i.speed === "auto" ? "a-" : "") + li.mine.speed : i.speed === "auto" ? "auto" : i.speed;
      out.line(`${pad(shortIf(i.name), 13)}${pad(i.desc.slice(0, 18), 19)}${pad(status, 13)}${pad(vlan, 11)}${lpad(dup, 6)} ${lpad(spd, 6)} ${/^Port-channel/.test(i.name) ? "" : /^Te/.test(i.name) ? "10GBase-SR" : "10/100/1000BaseTX"}`);
    }
  }
  def(EXEC, "show interfaces trunk", (s, p, out) => {
    const L = s.lab; const rows = [];
    for (const i of orderIfs(s.dev)) {
      if (!i.sw || i.chan && L.bundleState(s.dev, i.name).state === "bundled") { if (!/^Port-channel/.test(i.name)) continue; }
      if (!i.sw) continue;
      let sp;
      if (/^Port-channel/.test(i.name)) { const m = Object.values(s.cfg.ifs).find((x) => x.chan && "Port-channel" + x.chan.group === i.name && L.bundleState(s.dev, x.name).state === "bundled"); if (!m) continue; const peer = L.peer(s.dev.name, m.name); sp = L.swPort(s.dev, m.name, L.devices[peer.dev], peer.port); }
      else { const [st] = ifState(s.dev, i.name); if (st !== "up") continue; const peer = L.peer(s.dev.name, i.name); sp = L.swPort(s.dev, i.name, peer && L.devices[peer.dev], peer && peer.port); }
      if (!sp || sp.mode !== "trunk") continue;
      const src = sp.src || i; const allowed = src.allowed ? fmtVlist(src.allowed) || "none" : "1-4094";
      const active = fmtVlist([...sp.tagged, ...(sp.untagged != null ? [sp.untagged] : [])]) || "none";
      rows.push({ port: shortIf(i.name), mode: src.mode === "trunk" ? "on" : src.mode.replace("dynamic ", ""), native: src.native, allowed, active });
    }
    if (!rows.length) return;
    out.line("Port        Mode             Encapsulation  Status        Native vlan");
    rows.forEach((r) => out.line(`${pad(r.port, 12)}${pad(r.mode, 17)}${pad("802.1q", 15)}${pad("trunking", 14)}${r.native}`));
    out.line(""); out.line("Port        Vlans allowed on trunk"); rows.forEach((r) => out.line(`${pad(r.port, 12)}${r.allowed}`));
    out.line(""); out.line("Port        Vlans allowed and active in management domain"); rows.forEach((r) => out.line(`${pad(r.port, 12)}${r.active}`));
    out.line(""); out.line("Port        Vlans in spanning tree forwarding state and not pruned"); rows.forEach((r) => out.line(`${pad(r.port, 12)}${r.active}`));
  }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show interfaces <ifc:iface> switchport", (s, p, out) => {
    const i = s.cfg.ifs[p.ifc]; const L = s.lab;
    if (!i.sw) { out.line(`Name: ${shortIf(i.name)}`); out.line("Switchport: Disabled"); return; }
    const [st] = ifState(s.dev, i.name); const peer = L.peer(s.dev.name, i.name); const sp = st === "up" ? L.swPort(s.dev, i.name, peer && L.devices[peer.dev], peer && peer.port) : null;
    const op = !sp ? "down" : sp.mode === "trunk" ? "trunk" : "static access";
    out.text(`Name: ${shortIf(i.name)}
Switchport: Enabled
Administrative Mode: ${i.mode === "access" ? "static access" : i.mode}
Operational Mode: ${op}
Administrative Trunking Encapsulation: dot1q
Operational Trunking Encapsulation: ${op === "trunk" ? "dot1q" : "native"}
Negotiation of Trunking: ${i.nonego || i.mode === "access" ? "Off" : "On"}
Access Mode VLAN: ${i.accessVlan} (${vlanName(s.dev, i.accessVlan) || "Inactive"})
Trunking Native Mode VLAN: ${i.native} (${vlanName(s.dev, i.native) || "Inactive"})
Administrative Native VLAN tagging: enabled
Voice VLAN: ${i.voiceVlan ? i.voiceVlan + " (" + vlanName(s.dev, i.voiceVlan) + ")" : "none"}
Administrative private-vlan host-association: none
Operational private-vlan: none
Trunking VLANs Enabled: ${i.allowed ? fmtVlist(i.allowed) || "NONE" : "ALL"}
Pruning VLANs Enabled: 2-1001
Capture Mode Disabled
Protected: false
Unknown unicast blocked: disabled
Unknown multicast blocked: disabled
Appliance trust: none`);
  }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show ip interface <ifc:iface>", (s, p, out) => showIpIf(s, p.ifc, out));
  def(EXEC, "show ip interface", (s, p, out) => orderIfs(s.dev).filter((i) => !i.sw).forEach((i) => showIpIf(s, i.name, out)));
  function showIpIf(s, name, out) {
    const i = s.cfg.ifs[name]; const [st, pr] = ifState(s.dev, name);
    out.line(`${name} is ${st}, line protocol is ${pr}`);
    if (i.ip == null) { out.line("  Internet protocol processing disabled"); return; }
    out.line(`  Internet address is ${vstr(i.ip)}/${v4.len(i.mask)}`); out.line("  Broadcast address is 255.255.255.255"); out.line("  Address determined by " + (i.ipDhcp ? "DHCP" : "setup command"));
    out.line(`  MTU is ${i.mtu} bytes`);
    out.line(i.helper.length ? `  Helper addresses are ${i.helper.map(vstr).join(" ")}` : "  Helper address is not set");
    out.line("  Directed broadcast forwarding is disabled");
    out.line("  Outgoing Common access list is not set "); out.line(`  Outgoing access list is ${i.aclOut || "not set"}`);
    out.line("  Inbound Common access list is not set "); out.line(`  Inbound  access list is ${i.aclIn || "not set"}`);
    out.line("  Proxy ARP is enabled"); out.line("  Local Proxy ARP is disabled"); out.line("  Security level is default"); out.line("  ICMP redirects are always sent"); out.line("  ICMP unreachables are always sent");
    out.line(`  IP fast switching is enabled`); out.line(`  Network address translation is ${i.natRole ? "enabled, interface in domain " + i.natRole : "disabled"}`);
    out.line(`  Policy routing is disabled`); out.line(`  WCCP Redirect outbound is disabled`);
  }

  // ------------------------------------------------------------------ VLANs and MAC addresses
  def(EXEC, "show vlan brief", (s, p, out) => vlanTable(s, out, true), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show vlan", (s, p, out) => vlanTable(s, out, false), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show vlan id <v:num:1-4094>", (s, p, out) => vlanTable(s, out, false, p.v), { kinds: ["switch", "l3switch"] });
  function vlanTable(s, out, brief, only) {
    const d = s.dev; const C = s.cfg; const L = s.lab;
    const ports = {};
    for (const i of orderIfs(d)) {
      if (!i.sw || !/Ethernet/.test(i.name) || i.name.includes(".")) continue;
      if (i.chan && L.bundleState(d, i.name).state === "bundled") continue;
      const peer = L.peer(d.name, i.name); const [st] = ifState(d, i.name);
      const sp = st === "up" ? L.swPort(d, i.name, peer && L.devices[peer.dev], peer && peer.port) : null;
      if (sp && sp.mode === "trunk") continue;
      if (!sp && i.mode === "trunk") continue;
      (ports[i.accessVlan] = ports[i.accessVlan] || []).push(shortIf(i.name));
      if (i.voiceVlan) (ports[i.voiceVlan] = ports[i.voiceVlan] || []).push(shortIf(i.name));
    }
    out.line(""); out.line("VLAN Name                             Status    Ports"); out.line("---- -------------------------------- --------- -------------------------------");
    for (const v of Object.keys(C.vlans).map(Number).sort((a, b) => a - b)) {
      if (only && v !== only) continue;
      const x = C.vlans[v]; const list = ports[v] || [];
      const status = x.unsup ? "act/unsup" : x.shut ? "act/lshut" : "active";
      const chunks = []; for (let k = 0; k < list.length; k += 4) chunks.push(list.slice(k, k + 4).join(", "));
      out.line(`${pad(v, 5)}${pad(x.name, 33)}${pad(status, 10)}${chunks[0] || ""}`);
      chunks.slice(1).forEach((c) => out.line(" ".repeat(48) + c));
    }
    if (!brief) { out.line(""); out.line("VLAN Type  SAID       MTU   Parent RingNo BridgeNo Stp  BrdgMode Trans1 Trans2"); out.line("---- ----- ---------- ----- ------ ------ -------- ---- -------- ------ ------"); for (const v of Object.keys(C.vlans).map(Number).sort((a, b) => a - b)) if (!only || v === only) out.line(`${pad(v, 5)}enet  ${pad(100000 + v, 11)}1500  -      -      -        -    -        0      0`); }
  }
  function macTable(s, filter) {
    const L = s.lab; const N = L.net; const d = s.dev; const rows = [];
    const logical = (sw, port) => { const i = sw.cfg.ifs[port]; return i && i.chan && L.bundleState(sw, port).state === "bundled" ? "Port-channel" + i.chan.group : port; };
    for (const e of N.endpoints) {
      if (!e.up || e.dev === d.name || !e.mac) continue;
      let att = e.att; if (e.svi != null) att = { sw: e.dev, port: null, vlan: e.svi };
      if (!att) continue;
      let port = null;
      if (att.sw === d.name) port = att.port;
      else { const path = L.l2path(d.name, att.sw, att.vlan); if (!path || path.length < 2) continue; port = path[1].outPort; }
      if (!port) continue;
      rows.push({ vlan: att.vlan, mac: e.mac, type: "DYNAMIC", port: logical(d, port) });
    }
    for (const i of Object.values(d.cfg.ifs)) for (const m of (i.psec && i.psec.macs) || []) { const ix = rows.findIndex((r) => r.mac === m.mac); if (ix >= 0) rows.splice(ix, 1); rows.push({ vlan: i.accessVlan, mac: m.mac, type: "STATIC", port: i.name }); }
    return rows.filter((r) => (!filter.vlan || r.vlan === filter.vlan) && (!filter.ifc || r.port === filter.ifc) && (!filter.dyn || r.type === "DYNAMIC") && (!filter.mac || r.mac === filter.mac)).sort((a, b) => a.vlan - b.vlan || a.port.localeCompare(b.port, undefined, { numeric: true }));
  }
  function showMac(s, out, f) {
    const rows = macTable(s, f);
    out.line("          Mac Address Table"); out.line("-------------------------------------------"); out.line(""); out.line("Vlan    Mac Address       Type        Ports"); out.line("----    -----------       --------    -----");
    rows.forEach((r) => out.line(`${lpad(r.vlan, 4)}    ${pad(r.mac, 18)}${pad(r.type, 12)}${shortIf(r.port)}`));
    out.line(`Total Mac Addresses for this criterion: ${rows.length}`);
  }
  def(EXEC, "show mac address-table", (s, p, out) => showMac(s, out, {}), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show mac address-table dynamic", (s, p, out) => showMac(s, out, { dyn: true }), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show mac address-table interface <ifc:iface>", (s, p, out) => showMac(s, out, { ifc: p.ifc }), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show mac address-table vlan <v:num:1-4094>", (s, p, out) => showMac(s, out, { vlan: p.v }), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show mac address-table address <m:mac>", (s, p, out) => showMac(s, out, { mac: p.m }), { kinds: ["switch", "l3switch"] });

  // ------------------------------------------------------------------ spanning tree
  function stpCompute(L, vlan) {
    const N = L.net; const sws = Object.values(L.devices).filter((d) => d.engine === "ios" && d.cfg.kind !== "router" && d.cfg.vlans[vlan] && !d.cfg.vlans[vlan].shut);
    const macNum = (m) => parseInt(String(m).replace(/\./g, ""), 16);
    const bid = (d) => { const base = d.cfg.stp.prio[vlan] ?? 32768; return { base, prio: base + vlan, mac: d.baseMac, key: (base + vlan) * 2 ** 48 + macNum(d.baseMac) }; };
    const logical = (d, port) => { const i = d.cfg.ifs[port]; return i && i.chan && L.bundleState(d, port).state === "bundled" ? "Port-channel" + i.chan.group : port; };
    const costOf = (d, port) => { const i = d.cfg.ifs[port]; if (i && i.stpCost) return i.stpCost; if (/^Port-channel/.test(port)) return 3; return /^Te/.test(port) ? 2 : /^Fa/.test(port) ? 19 : 4; };
    const edges = []; const seen = new Set();
    for (const e of N.l2edges) {
      if (!e.vlans.has(vlan)) continue; const A = L.devices[e.a.dev], Bd = L.devices[e.b.dev];
      const pa = logical(A, e.a.port), pb = logical(Bd, e.b.port); const k = [A.name, pa, Bd.name, pb].join("|"); if (seen.has(k)) continue; seen.add(k);
      edges.push({ a: A.name, pa, b: Bd.name, pb });
    }
    const info = {}; for (const d of sws) info[d.name] = { d, bid: bid(d), rpc: Infinity, rootPort: null, ports: {} };
    // components and root election
    const adj = {}; for (const d of sws) adj[d.name] = []; for (const e of edges) { if (!adj[e.a] || !adj[e.b]) continue; adj[e.a].push({ to: e.b, my: e.pa, their: e.pb }); adj[e.b].push({ to: e.a, my: e.pb, their: e.pa }); }
    const comp = {}; let cid = 0;
    for (const d of sws) { if (comp[d.name] != null) continue; const q = [d.name]; comp[d.name] = cid; while (q.length) { const u = q.shift(); for (const x of adj[u]) if (comp[x.to] == null) { comp[x.to] = cid; q.push(x.to); } } cid++; }
    const roots = {}; for (const d of sws) { const c = comp[d.name]; if (!roots[c] || info[d.name].bid.key < info[roots[c]].bid.key) roots[c] = d.name; }
    for (const r of Object.values(roots)) info[r].rpc = 0;
    for (let iter = 0; iter < sws.length + 2; iter++) for (const d of sws) for (const x of adj[d.name]) { const c = info[x.to].rpc + costOf(d, x.my); if (c < info[d.name].rpc) info[d.name].rpc = c; }
    const pid = (d, p) => (d.cfg.ifs[p] ? d.cfg.ifs[p].stpPrio : 128) * 10000 + portIndex(d, p);
    for (const d of sws) {
      const me = info[d.name]; me.root = roots[comp[d.name]];
      if (me.root === d.name) continue;
      let best = null;
      for (const x of adj[d.name]) {
        const cand = { x, c: info[x.to].rpc + costOf(d, x.my), nb: info[x.to].bid.key, np: pid(L.devices[x.to], x.their), lp: pid(d, x.my) };
        if (!best || cand.c < best.c || (cand.c === best.c && (cand.nb < best.nb || (cand.nb === best.nb && (cand.np < best.np || (cand.np === best.np && cand.lp < best.lp)))))) best = cand;
      }
      if (best) { me.rootPort = best.x.my; const gi = d.cfg.ifs[best.x.my]; if (gi && gi.guard === "root") me.rootInc = best.x.my; }
    }
    for (const e of edges) {
      const A = info[e.a], Bi = info[e.b]; if (!A || !Bi) continue;
      let aRole, bRole;
      if (A.rootPort === e.pa) { aRole = "Root"; bRole = "Desg"; }
      else if (Bi.rootPort === e.pb) { bRole = "Root"; aRole = "Desg"; }
      else {
        const ka = [A.rpc, A.bid.key, pid(A.d, e.pa)], kb = [Bi.rpc, Bi.bid.key, pid(Bi.d, e.pb)];
        const aWins = ka[0] < kb[0] || (ka[0] === kb[0] && (ka[1] < kb[1] || (ka[1] === kb[1] && ka[2] < kb[2])));
        aRole = aWins ? "Desg" : "Altn"; bRole = aWins ? "Altn" : "Desg";
      }
      A.ports[e.pa] = { role: aRole, cost: costOf(A.d, e.pa) }; Bi.ports[e.pb] = { role: bRole, cost: costOf(Bi.d, e.pb) };
    }
    return info;
  }
  function showStp(s, out, onlyVlan) {
    const L = s.lab; const d = s.dev; const C = s.cfg;
    const vlans = Object.keys(C.vlans).map(Number).filter((v) => v < 1002 && !C.vlans[v].shut && (!onlyVlan || v === onlyVlan)).sort((a, b) => a - b);
    let printed = 0;
    for (const v of vlans) {
      // ports in this VLAN on this switch
      const rows = [];
      for (const i of orderIfs(d)) {
        if (!i.sw || !(/Ethernet/.test(i.name) || /^Port-channel/.test(i.name)) || i.name.includes(".")) continue;
        if (i.chan && L.bundleState(d, i.name).state === "bundled") continue;
        let carries = false, pf = false;
        if (/^Port-channel/.test(i.name)) { const m = Object.values(C.ifs).find((x) => x.chan && "Port-channel" + x.chan.group === i.name && L.bundleState(d, x.name).state === "bundled"); if (!m) continue; const peer = L.peer(d.name, m.name); const sp = L.swPort(d, m.name, L.devices[peer.dev], peer.port); carries = sp && (sp.untagged === v || sp.tagged.has(v)); }
        else { const [st, pr] = ifState(d, i.name); if (st !== "up" || pr !== "up") continue; const peer = L.peer(d.name, i.name); const sp = L.swPort(d, i.name, L.devices[peer.dev], peer.port); carries = sp && (sp.untagged === v || sp.tagged.has(v)); pf = i.pf && sp && sp.mode === "access" || (C.stp.pfDefault && sp && sp.mode === "access"); }
        if (carries) rows.push({ i, pf });
      }
      if (!rows.length) continue;
      const info = stpCompute(L, v); const me = info[d.name]; if (!me) continue; const root = info[me.root];
      printed++;
      out.line(""); out.line(`VLAN${String(v).padStart(4, "0")}`);
      out.line(`  Spanning tree enabled protocol ${C.stp.mode === "rapid-pvst" ? "rstp" : "ieee"}`);
      out.line(`  Root ID    Priority    ${root.bid.prio}`); out.line(`             Address     ${root.bid.mac}`);
      if (me.root === d.name) out.line("             This bridge is the root");
      else { out.line(`             Cost        ${me.rpc}`); out.line(`             Port        ${portIndex(d, me.rootPort)} (${me.rootPort})`); }
      out.line("             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec"); out.line("");
      out.line(`  Bridge ID  Priority    ${me.bid.prio}  (priority ${me.bid.base} sys-id-ext ${v})`); out.line(`             Address     ${me.bid.mac}`); out.line("             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec"); out.line("             Aging Time  300 sec"); out.line("");
      out.line("Interface           Role Sts Cost      Prio.Nbr Type"); out.line("------------------- ---- --- --------- -------- --------------------------------");
      for (const { i, pf } of rows) {
        const pr = me.ports[i.name]; let role = pr ? pr.role : "Desg"; let sts = role === "Altn" ? "BLK" : "FWD"; let type = "P2p";
        const li = /Ethernet/.test(i.name) ? linkInfo(s, i.name) : null; if (li && li.mine.duplex === "half") type = "Shr";
        if (!pr && pf) type += " Edge";
        if (me.rootInc === i.name) { role = "Desg"; sts = "BKN*"; type += " *ROOT_Inc"; }
        const cost = pr ? pr.cost : /^Te/.test(i.name) ? 2 : /^Port-channel/.test(i.name) ? 3 : 4;
        out.line(`${pad(shortIf(i.name), 20)}${pad(role, 5)}${pad(sts, 4)}${pad(cost, 10)}${pad(i.stpPrio + "." + portIndex(d, i.name), 9)}${type}`);
      }
    }
    if (!printed && onlyVlan) out.line(`Spanning tree instance(s) for vlan ${onlyVlan} does not exist.`, "err");
  }
  def(EXEC, "show spanning-tree", (s, p, out) => showStp(s, out), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show spanning-tree vlan <v:num:1-4094>", (s, p, out) => showStp(s, out, p.v), { kinds: ["switch", "l3switch"] });
  def(EXEC, "show spanning-tree summary", (s, p, out) => { const C = s.cfg; out.line(`Switch is in ${C.stp.mode} mode`); const roots = Object.keys(C.vlans).map(Number).filter((v) => v < 1002 && (stpCompute(s.lab, v)[s.dev.name] || {}).root === s.dev.name); out.line(`Root bridge for: ${roots.length ? roots.map((v) => "VLAN" + String(v).padStart(4, "0")).join(", ") : "none"}`); out.line(`EtherChannel misconfig guard            is enabled`); out.line(`Extended system ID                      is enabled`); out.line(`Portfast Default                        is ${C.stp.pfDefault ? "enabled" : "disabled"}`); out.line(`PortFast BPDU Guard Default             is ${C.stp.bpduguardDefault ? "enabled" : "disabled"}`); out.line("Loopguard Default                       is disabled"); out.line("Pathcost method used                    is short"); }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show etherchannel summary", (s, p, out) => {
    const L = s.lab; const C = s.cfg; const groups = {};
    for (const i of orderIfs(s.dev)) if (i.chan) (groups[i.chan.group] = groups[i.chan.group] || []).push(i);
    out.text(`Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator

        M - not in use, minimum links not met
        u - unsuitable for bundling
        w - waiting to be aggregated
        d - default port

        A - formed by Auto LAG

Number of channel-groups in use: ${Object.keys(groups).length}
Number of aggregators:           ${Object.keys(groups).length}

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------`);
    for (const [g, members] of Object.entries(groups)) {
      const po = C.ifs["Port-channel" + g]; const states = members.map((m) => L.bundleState(s.dev, m.name)); const anyUp = states.some((x) => x.state === "bundled");
      const proto = /active|passive/.test(members[0].chan.mode) ? "LACP" : /desirable|auto/.test(members[0].chan.mode) ? "PAgP" : "-";
      const flag = `(${po && !po.sw ? "R" : "S"}${anyUp ? "U" : "D"})`;
      const ms = members.map((m, k) => `${shortIf(m.name)}(${states[k].state === "bundled" ? "P" : states[k].state === "down" ? "D" : "s"})`).join("     ");
      out.line(`${pad(g, 7)}${pad("Po" + g + flag, 14)}${pad(proto, 12)}${ms}`);
    }
  }, { kinds: ["switch", "l3switch"] });

  // ------------------------------------------------------------------ discovery protocols
  function neighbors(s, proto) {
    const L = s.lab; const d = s.dev; const rows = [];
    for (const l of L.links) {
      const mine = l.a.dev === d.name ? l.a : l.b.dev === d.name ? l.b : null; if (!mine) continue; const other = mine === l.a ? l.b : l.a;
      if (!L.linkUp(l)) continue; const od = L.devices[other.dev]; const mi = d.cfg.ifs[mine.port];
      if (proto === "cdp") { if (!d.cfg.cdp || !mi || !mi.cdp) continue; if (od.engine === "ios") { const oi = od.cfg.ifs[other.port]; if (!od.cfg.cdp || !oi || !oi.cdp) continue; } else if (!od.cfg.cdp) continue; }
      else { if (!d.cfg.lldp || !mi || !mi.lldpRx) continue; if (od.engine === "ios") { const oi = od.cfg.ifs[other.port]; if (!od.cfg.lldp || !oi || !oi.lldpTx) continue; } else if (!od.cfg.lldp) continue; }
      rows.push({ l, mine, other, od });
    }
    return rows;
  }
  const capCdp = (od) => od.engine === "ios" ? (od.cfg.kind === "router" ? "R B S I" : od.cfg.kind === "l3switch" ? "R S I" : "S I") : (od.cfg.cdp && od.cfg.cdp.cap) || "H";
  const platform = (od) => od.engine === "ios" ? IOS.PLATFORM[od.cfg.kind].model.slice(0, 9) : (od.cfg.cdp && od.cfg.cdp.platform) || od.cfg.platform || "Host";
  const devId = (od) => od.engine === "ios" ? od.cfg.hostname + (od.cfg.domain ? "." + od.cfg.domain : "") : (od.cfg.hostname || od.name);
  const mgmtIp = (od) => { const e = od.lab.net.endpoints.find((x) => x.dev === od.name && x.ip != null && x.up); return e ? vstr(e.ip) : null; };
  const portId = (od, port) => od.engine === "ios" ? port : (od.cfg.nics.find((n) => n.port === port) || {}).portId || port;
  def(EXEC, "show cdp neighbors", (s, p, out) => {
    if (!s.cfg.cdp) { out.line("% CDP is not enabled", "err"); return; }
    const rows = neighbors(s, "cdp");
    out.text(`Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID`);
    rows.forEach((r) => { const id = devId(r.od); out.line(id.length > 16 ? id : pad(id, 17) + `${pad(cdpIf(r.mine.port), 18)}${pad(150 - (r.mine.port.length % 20), 11)}${pad(capCdp(r.od), 12)}${pad(platform(r.od), 10)}${cdpIf(portId(r.od, r.other.port))}`); if (id.length > 16) out.line(" ".repeat(17) + `${pad(cdpIf(r.mine.port), 18)}${pad(150 - (r.mine.port.length % 20), 11)}${pad(capCdp(r.od), 12)}${pad(platform(r.od), 10)}${cdpIf(portId(r.od, r.other.port))}`); });
    out.line(""); out.line(`Total cdp entries displayed : ${rows.length}`);
  });
  def(EXEC, "show cdp neighbors detail", (s, p, out) => {
    if (!s.cfg.cdp) { out.line("% CDP is not enabled", "err"); return; }
    const rows = neighbors(s, "cdp");
    for (const r of rows) {
      const od = r.od; const ip = mgmtIp(od); const oi = od.engine === "ios" ? od.cfg.ifs[r.other.port] : null;
      out.line("-------------------------"); out.line(`Device ID: ${devId(od)}`); out.line("Entry address(es): "); if (ip) out.line(`  IP address: ${ip}`);
      out.line(`Platform: ${od.engine === "ios" ? "cisco " + IOS.PLATFORM[od.cfg.kind].model : platform(od)},  Capabilities: ${od.engine === "ios" ? (od.cfg.kind === "router" ? "Router Source-Route-Bridge Switch IGMP" : od.cfg.kind === "l3switch" ? "Router Switch IGMP" : "Switch IGMP") : "Host"}`);
      out.line(`Interface: ${r.mine.port},  Port ID (outgoing port): ${portId(od, r.other.port)}`); out.line(`Holdtime : 142 sec`); out.line("");
      if (od.engine === "ios") { out.line("Version :"); out.line(`Cisco IOS Software [Cupertino], ${od.cfg.kind === "router" ? "ISR Software" : "Catalyst L3 Switch Software"}, Version 17.9.4a, RELEASE SOFTWARE (fc3)`); out.line(""); }
      out.line("advertisement version: 2"); if (oi && oi.sw) out.line(`Native VLAN: ${oi.native}`); out.line(`Duplex: ${s.lab.negotiate(r.l).a.duplex}`);
      if (ip) { out.line("Management address(es): "); out.line(`  IP address: ${ip}`); } out.line("");
    }
    out.line(""); out.line(`Total cdp entries displayed : ${rows.length}`);
  });
  def(EXEC, "show lldp neighbors", (s, p, out) => {
    if (!s.cfg.lldp) { out.line("% LLDP is not enabled", "err"); return; }
    const rows = neighbors(s, "lldp");
    out.text(`Capability codes:
    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device
    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other

Device ID           Local Intf     Hold-time  Capability      Port ID`);
    rows.forEach((r) => out.line(`${pad(devId(r.od).slice(0, 19), 20)}${pad(shortIf(r.mine.port), 15)}${pad(120, 11)}${pad(r.od.engine === "ios" ? (r.od.cfg.kind === "router" ? "R" : "B,R") : (r.od.cfg.lldp.cap || "S"), 16)}${shortIf(portId(r.od, r.other.port))}`));
    out.line(""); out.line(`Total entries displayed: ${rows.length}`);
  });
  def(EXEC, "show lldp neighbors detail", (s, p, out) => {
    if (!s.cfg.lldp) { out.line("% LLDP is not enabled", "err"); return; }
    for (const r of neighbors(s, "lldp")) { const ip = mgmtIp(r.od); out.line("------------------------------------------------"); out.line(`Local Intf: ${shortIf(r.mine.port)}`); out.line(`Chassis id: ${r.od.engine === "ios" ? r.od.baseMac : (r.od.cfg.nics[0] || {}).mac}`); out.line(`Port id: ${shortIf(portId(r.od, r.other.port))}`); out.line(`System Name: ${devId(r.od)}`); out.line(""); out.line("System Description: "); out.line(r.od.engine === "ios" ? "Cisco IOS Software [Cupertino], Version 17.9.4a" : (r.od.cfg.lldp.desc || r.od.cfg.platform || "Host")); out.line(""); out.line(`System Capabilities: ${r.od.engine === "ios" ? "B,R" : (r.od.cfg.lldp.cap || "S")}`); if (ip) { out.line("Management Addresses:"); out.line(`    IP: ${ip}`); } out.line(""); }
  });

  // ------------------------------------------------------------------ routing
  const CODES = `Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP
       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area
       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2
       E1 - OSPF external type 1, E2 - OSPF external type 2, m - OMP
       n - NAT, Ni - NAT inside, No - NAT outside, Nd - NAT DIA
       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2
       ia - IS-IS inter area, * - candidate default, U - per-user static route
       H - NHRP, G - NHRP registered, g - NHRP registration summary
       o - ODR, P - periodic downloaded static route, l - LISP
       a - application route
       + - replicated route, % - next hop override, p - overrides from PfR
       & - replicated local route overrides by connected
`;
  function routeLine(r, indent) {
    const head = indent ? pad(r.code, 9) : pad(r.code, 6);
    const pfx = `${vstr(r.net)}/${r.len}`;
    if (r.code === "C" || r.code === "L") return `${head}${pfx} is directly connected, ${r.ifc}`;
    if ((r.code === "S" || r.code === "S*") && r.nh == null) return `${head}${pfx} is directly connected, ${r.ifc}`;
    return `${head}${pfx} [${r.ad}/${r.metric}] via ${vstr(r.nh)}${r.code.startsWith("O") ? `, ${r.age || "00:01:12"}, ${r.ifc}` : ""}`;
  }
  function showRoutes(s, out, only) {
    const L = s.lab; const d = s.dev;
    if (!L.routes(d)) { const gw = d.cfg.defaultGateway; out.line(gw != null ? `Default gateway is ${vstr(gw)}` : "Default gateway is not set"); out.line(""); out.line("Host               Gateway           Last Use    Total Uses  Interface"); out.line("ICMP redirect cache is empty"); if (d.cfg.kind === "l3switch") out.hint = "This switch is not routing yet. On a multilayer switch, ip routing turns routing on."; return; }
    const rib = (L.net.rib[d.name] || []).filter((r) => !only || only(r));
    out.text(CODES);
    const def0 = (L.net.rib[d.name] || []).find((r) => r.len === 0);
    out.line(def0 ? `Gateway of last resort is ${def0.nh != null ? vstr(def0.nh) : "0.0.0.0"} to network 0.0.0.0` : "Gateway of last resort is not set"); out.line("");
    const groups = new Map(); const solo = [];
    for (const r of rib) { const cl = v4.classfulLen(r.net); if (r.len > cl) { const key = vstr(v4.net(r.net, v4.mask(cl))) + "/" + cl; if (!groups.has(key)) groups.set(key, { cl, base: v4.net(r.net, v4.mask(cl)), routes: [] }); groups.get(key).routes.push(r); } else solo.push(r); }
    const all = [...solo.map((r) => ({ sort: r.net, solo: r })), ...[...groups.values()].map((g) => ({ sort: g.base, g }))].sort((a, b) => a.sort - b.sort || (a.solo ? -1 : 1));
    for (const item of all) {
      if (item.solo) { printEcmp(item.solo, false); continue; }
      const g = item.g; const masks = new Set(g.routes.map((r) => r.len)); const subnets = new Set(g.routes.map((r) => r.net + "/" + r.len)).size;
      out.line(masks.size === 1 ? `      ${vstr(g.base)}/${[...masks][0]} is subnetted, ${subnets} subnet${subnets > 1 ? "s" : ""}` : `      ${vstr(g.base)}/${g.cl} is variably subnetted, ${subnets} subnets, ${masks.size} masks`);
      const sorted = g.routes.slice().sort((a, b) => a.net - b.net || a.len - b.len || (a.code === "C" ? -1 : 1));
      const done = new Set(); for (const r of sorted) { const k = r.net + "/" + r.len + r.code; if (done.has(k)) continue; done.add(k); printEcmp(r, true, sorted.filter((x) => x.net === r.net && x.len === r.len && x.code === r.code)); }
    }
    function printEcmp(r, indent, same) {
      same = same || rib.filter((x) => x.net === r.net && x.len === r.len && x.code === r.code);
      out.line(routeLine(same[0], indent));
      for (const x of same.slice(1)) out.line(" ".repeat(indent ? 19 + vstr(x.net).length : 16) + `[${x.ad}/${x.metric}] via ${vstr(x.nh)}${x.code.startsWith("O") ? `, ${x.age || "00:01:12"}, ${x.ifc}` : ""}`);
    }
  }
  def(EXEC, "show ip route", (s, p, out) => showRoutes(s, out));
  def(EXEC, "show ip route {ospf|static|connected}", (s, p, out) => showRoutes(s, out, (r) => p.$0 === "ospf" ? r.code.startsWith("O") : p.$0 === "static" ? r.code.startsWith("S") : r.code === "C" || r.code === "L"));
  def(EXEC, "show ip route <ip:ip>", (s, p, out) => {
    const r = s.lab.lookup(s.dev.name, p.ip, 4); if (!r || !r.route) { out.line("% Network not in table", "err"); return; }
    const x = r.route; out.line(`Routing entry for ${vstr(x.net)}/${x.len}`); out.line(`  Known via "${x.code.startsWith("O") ? "ospf 1" : x.code.startsWith("S") ? "static" : "connected"}", distance ${x.ad}, metric ${x.metric}${x.code === "C" ? " (connected, via interface)" : ""}`); out.line("  Routing Descriptor Blocks:"); out.line(`  * ${x.nh != null && x.code !== "C" && x.code !== "L" ? vstr(x.nh) + ", from " + vstr(x.nh) + ", via " + x.ifc : "directly connected, via " + x.ifc}`); out.line(`      Route metric is ${x.metric}, traffic share count is 1`);
  });
  def(EXEC, "show ipv6 route", (s, p, out) => {
    const L = s.lab; const rib = L.net.rib6[s.dev.name] || [];
    out.line(`IPv6 Routing Table - default - ${rib.length + 1} entries`);
    out.text(`Codes: C - Connected, L - Local, S - Static, U - Per-user Static route
       B - BGP, R - RIP, H - NHRP, I1 - ISIS L1
       I2 - ISIS L2, IA - ISIS interarea, IS - ISIS summary, D - EIGRP
       EX - EIGRP external, ND - ND Default, NDp - ND Prefix, DCE - Destination
       NDr - Redirect, O - OSPF Intra, OI - OSPF Inter, OE1 - OSPF ext 1
       OE2 - OSPF ext 2, ON1 - OSPF NSSA ext 1, ON2 - OSPF NSSA ext 2
       a - Application`);
    for (const r of rib.slice().sort((a, b) => (a.net < b.net ? -1 : a.net > b.net ? 1 : a.len - b.len))) {
      const code = r.code === "O*E2" ? "OE2" : r.code === "S*" ? "S" : r.code;
      out.line(`${pad(code, 4)}${v6.str(r.net)}/${r.len} [${r.ad}/${r.metric}]`);
      out.line(r.code === "C" ? `     via ${r.ifc}, directly connected` : r.code === "L" ? `     via ${r.ifc}, receive` : `     via ${r.nh != null ? v6.str(r.nh) + (r.ifc && r.code !== "S" ? ", " + r.ifc : "") : r.ifc}`);
    }
    out.line("L   FF00::/8 [0/0]"); out.line("     via Null0, receive");
    if (!s.cfg.ipv6Routing) out.hint = "IPv6 routing between interfaces needs ipv6 unicast-routing in global configuration.";
  }, { kinds: ["router", "l3switch"] });
  function ospfNbrs(s, out, six) {
    const N = s.lab.net; const O = six ? N.ospf6 : N.ospf; const list = O.nbrs[s.dev.name] || [];
    out.line(""); out.line("Neighbor ID     Pri   State           Dead Time   Address         Interface");
    for (const n of list) {
      const st = n.role === "p2p" ? `${n.state}/  -` : `${n.state}/${n.role}`;
      out.line(`${pad(v4.str(n.rid), 16)}${lpad(n.prio, 3)}   ${pad(st, 16)}00:00:${String(Math.max(30, n.dead - 7)).padStart(2, "0")}    ${pad(six ? s.cfg.ifs[n.ifc] ? n.ifc.split("/").pop() : "" : vstr(n.addr), 16)}${n.ifc}`);
    }
    const issue = (O.issues || []).find((x) => x.a === s.dev.name || x.b === s.dev.name);
    if (issue && !list.length) out.hint = `No adjacency formed with ${issue.a === s.dev.name ? issue.b : issue.a}: ${issue.why}.`;
  }
  def(EXEC, "show ip ospf neighbor", (s, p, out) => ospfNbrs(s, out));
  def(EXEC, "show ipv6 ospf neighbor", (s, p, out) => ospfNbrs(s, out, true));
  def(EXEC, "show ip ospf interface brief", (s, p, out) => {
    const O = s.lab.net.ospf; const me = O.routers[s.dev.name]; if (!me) return;
    out.line("Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C");
    const nb = O.nbrs[s.dev.name] || [];
    for (const f of me.ifs) {
      const mine = nb.filter((n) => n.ifc === f.e.ifc); const full = mine.filter((n) => n.state === "FULL").length;
      const myRole = f.type === "loopback" ? "LOOP" : f.type === "point-to-point" ? "P2P" : mine[0] ? mine[0].myRole === "DROTHER" ? "DROTH" : mine[0].myRole : "DR";
      out.line(`${pad(shortIf(f.e.ifc), 13)}${pad(me.pid, 6)}${pad(f.area, 16)}${pad(vstr(f.e.ip) + "/" + v4.len(f.e.mask), 19)}${pad(f.cost, 6)}${pad(myRole, 6)}${full}/${mine.length}`);
    }
  });
  def(EXEC, "show ip ospf interface <ifc:iface>", (s, p, out) => {
    const O = s.lab.net.ospf; const me = O.routers[s.dev.name]; const f = me && me.ifs.find((x) => x.e.ifc === p.ifc);
    const [st, pr] = ifState(s.dev, p.ifc); out.line(`${p.ifc} is ${st}, line protocol is ${pr}`);
    if (!f) { out.line("  OSPF not enabled on this interface"); return; }
    out.line(`  Internet Address ${vstr(f.e.ip)}/${v4.len(f.e.mask)}, Interface ID ${portIndex(s.dev, p.ifc) + 7}, Area ${f.area}`);
    out.line(`  Process ID ${me.pid}, Router ID ${vstr(me.rid)}, Network Type ${f.type === "point-to-point" ? "POINT_TO_POINT" : f.type === "loopback" ? "LOOPBACK" : "BROADCAST"}, Cost: ${f.cost}`);
    out.line(`  Timer intervals configured, Hello ${f.hello}, Dead ${f.dead}, Wait ${f.dead}, Retransmit 5`);
    if (f.passive) out.line("    No Hellos (Passive interface)");
    const nb = (O.nbrs[s.dev.name] || []).filter((n) => n.ifc === p.ifc); out.line(`  Neighbor Count is ${nb.length}, Adjacent neighbor count is ${nb.filter((n) => n.state === "FULL").length}`);
  });
  def(EXEC, "show ip ospf", (s, p, out) => { const me = s.lab.net.ospf.routers[s.dev.name]; if (!me) { out.line("%OSPF: No router process is configured", "err"); return; } out.line(` Routing Process "ospf ${me.pid}" with ID ${vstr(me.rid)}`); out.line(" Start time: 00:00:21.512, Time elapsed: 03:11:52.611"); out.line(" Supports only single TOS(TOS0) routes"); out.line(` Reference bandwidth unit is ${me.P.refBw} mbps`); out.line(` Number of areas in this router is ${new Set(me.ifs.map((f) => f.area)).size}. ${new Set(me.ifs.map((f) => f.area)).size} normal 0 stub 0 nssa`); });
  def(EXEC, "show ip protocols", (s, p, out) => {
    const C = s.cfg; const O = s.lab.net.ospf; out.line("*** IP Routing is NSF aware ***"); out.line("");
    for (const [pid, P] of Object.entries(C.ospf)) {
      const me = O.routers[s.dev.name];
      out.line(`Routing Protocol is "ospf ${pid}"`); out.line("  Outgoing update filter list for all interfaces is not set"); out.line("  Incoming update filter list for all interfaces is not set");
      out.line(`  Router ID ${me && me.rid != null ? vstr(me.rid) : "0.0.0.0"}`);
      if (P.defOrig) out.line("  It is an autonomous system boundary router");
      const areas = me ? new Set(me.ifs.map((f) => f.area)) : new Set(); out.line(`  Number of areas in this router is ${areas.size}. ${areas.size} normal 0 stub 0 nssa`);
      out.line("  Maximum path: 4"); out.line("  Routing for Networks:"); P.networks.forEach((n) => out.line(`    ${vstr(n.net)} ${vstr(n.wild)} area ${n.area}`));
      const explicit = Object.values(C.ifs).filter((i) => String(i.ospf.pid) === String(pid)); if (explicit.length) { out.line("  Routing on Interfaces Configured Explicitly (Area " + explicit[0].ospf.area + "):"); explicit.forEach((i) => out.line("    " + i.name)); }
      if (me) { const pas = me.ifs.filter((f) => f.passive && !f.e.lo); if (pas.length) { out.line("  Passive Interface(s):"); pas.forEach((f) => out.line("    " + f.e.ifc)); } }
      out.line("  Routing Information Sources:"); out.line("    Gateway         Distance      Last Update");
      for (const n of O.nbrs[s.dev.name] || []) if (n.state === "FULL") out.line(`    ${pad(vstr(n.rid), 16)}${lpad(110, 8)}      00:0${2 + (n.rid % 7)}:1${n.rid % 10}`);
      out.line("  Distance: (default is 110)"); out.line("");
    }
  });

  // ------------------------------------------------------------------ first hop redundancy
  function fhrpRows(s, kind) { return (s.lab.net.fhrp || []).filter((g) => g.kind === kind && g.members.some((m) => m.ep.dev === s.dev.name)); }
  def(EXEC, "show standby brief", (s, p, out) => {
    out.line("                     P indicates configured to preempt."); out.line("                     |"); out.line("Interface   Grp  Pri P State   Active          Standby         Virtual IP");
    for (const g of fhrpRows(s, "hsrp")) { const me = g.members.find((m) => m.ep.dev === s.dev.name); const state = g.active === me ? "Active" : g.standby === me ? "Standby" : "Listen"; out.line(`${pad(shortIf(me.ep.ifc), 12)}${pad(g.group, 5)}${lpad(me.x.prio, 3)} ${me.x.preempt ? "P" : " "} ${pad(state, 8)}${pad(g.active === me ? "local" : vstr(g.active.ep.ip), 16)}${pad(g.standby ? (g.standby === me ? "local" : vstr(g.standby.ep.ip)) : "unknown", 16)}${vstr(g.vip)}`); }
  });
  def(EXEC, "show standby", (s, p, out) => {
    for (const g of fhrpRows(s, "hsrp")) { const me = g.members.find((m) => m.ep.dev === s.dev.name); const state = g.active === me ? "Active" : g.standby === me ? "Standby" : "Listen"; out.line(`${me.ep.ifc} - Group ${g.group}`); out.line(`  State is ${state}`); out.line(`  Virtual IP address is ${vstr(g.vip)}`); out.line(`  Active virtual MAC address is 0000.0c07.ac${g.group.toString(16).padStart(2, "0")} (MAC In Use)`); out.line("  Hello time 3 sec, hold time 10 sec"); out.line(`  Preemption ${me.x.preempt ? "enabled" : "disabled"}`); out.line(`  Active router is ${g.active === me ? "local" : vstr(g.active.ep.ip)}`); out.line(`  Standby router is ${g.standby ? (g.standby === me ? "local" : vstr(g.standby.ep.ip)) : "unknown"}`); out.line(`  Priority ${me.x.prio} (${me.x.prio === 100 ? "default 100" : "configured " + me.x.prio})`); out.line(""); }
  });
  def(EXEC, "show vrrp brief", (s, p, out) => {
    out.line("Interface          Grp Pri Time  Own Pre State   Master addr     Group addr");
    for (const g of fhrpRows(s, "vrrp")) { const me = g.members.find((m) => m.ep.dev === s.dev.name); out.line(`${pad(shortIf(me.ep.ifc), 19)}${pad(g.group, 4)}${pad(me.x.prio, 4)}${pad(3609, 6)}${pad(me.ep.ip === g.vip ? "Y" : "N", 4)}${pad(me.x.preempt ? "Y" : "N", 4)}${pad(g.active === me ? "Master" : "Backup", 8)}${pad(vstr(g.active.ep.ip), 16)}${vstr(g.vip)}`); }
  });

  // ------------------------------------------------------------------ services
  def(EXEC, "show ip dhcp binding", (s, p, out) => {
    out.line("Bindings from all pools not associated with VRF:"); out.line("IP address      Client-ID/              Lease expiration        Type       State      Interface"); out.line("                Hardware address/"); out.line("                User name");
    const exp = new Date(Date.now() + 86400000); const when = exp.toLocaleString("en-US", { month: "short", day: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit" }).replace(",", "").replace(",", "");
    for (const b of s.cfg.dhcp.bindings) { const ep = s.lab.net.endpoints.find((e) => e.ip != null && s.cfg.dhcp.pools[b.pool] && v4.inNet(e.ip, s.cfg.dhcp.pools[b.pool].net, s.cfg.dhcp.pools[b.pool].mask) && e.dev === s.dev.name); out.line(`${pad(vstr(b.ip), 16)}${pad(("01" + b.mac.replace(/\./g, "")).match(/.{1,4}/g).join("."), 24)}${pad(when, 24)}${pad("Automatic", 11)}${pad("Active", 11)}${ep ? ep.ifc : "Unknown"}`); }
  });
  def(EXEC, "show ip dhcp pool", (s, p, out) => {
    for (const [n, P] of Object.entries(s.cfg.dhcp.pools)) {
      if (P.net == null) { out.line(`Pool ${n} :`); out.line(" Utilization mark (high/low)    : 100 / 0"); out.line(" Total addresses                : 0"); continue; }
      const total = v4.bcast(P.net, P.mask) - P.net - 1; const leased = s.cfg.dhcp.bindings.filter((b) => b.pool === n).length;
      const excl = s.cfg.dhcp.excluded.reduce((a, [x, y]) => a + (v4.inNet(x, P.net, P.mask) ? (y ?? x) - x + 1 : 0), 0);
      out.line(""); out.line(`Pool ${n} :`); out.line(" Utilization mark (high/low)    : 100 / 0"); out.line(" Subnet size (first/next)       : 0 / 0 "); out.line(` Total addresses                : ${total}`); out.line(` Leased addresses               : ${leased}`); out.line(` Excluded addresses             : ${excl}`); out.line(" Pending event                  : none"); out.line(" 1 subnet is currently in the pool :"); out.line(" Current index        IP address range                    Leased/Excluded/Total");
      out.line(` ${pad(vstr(P.net + 1 + leased + excl), 21)}${pad(vstr(P.net + 1), 17)}- ${pad(vstr(v4.bcast(P.net, P.mask) - 1), 18)}${lpad(leased, 3)}    / ${lpad(excl, 3)}  / ${total}`);
    }
  });
  def(EXEC, "show ip dhcp snooping", (s, p, out) => {
    const C = s.cfg; out.line(`Switch DHCP snooping is ${C.snoop.enabled ? "enabled" : "disabled"}`); out.line("Switch DHCP gleaning is disabled"); out.line("DHCP snooping is configured on following VLANs:"); out.line(C.snoop.vlans.size ? fmtVlist([...C.snoop.vlans]) : "none"); out.line("DHCP snooping is operational on following VLANs:"); out.line(C.snoop.enabled && C.snoop.vlans.size ? fmtVlist([...C.snoop.vlans]) : "none");
    out.line(`Insertion of option 82 is ${C.snoop.opt82 === false ? "disabled" : "enabled"}`); out.line(""); out.line("Interface                  Trusted    Allow option    Rate limit (pps)"); out.line("-----------------------    -------    ------------    ----------------");
    for (const i of orderIfs(s.dev)) if (i.snoopTrust || i.snoopRate) out.line(`${pad(i.name, 27)}${pad(i.snoopTrust ? "yes" : "no", 11)}${pad(i.snoopTrust ? "yes" : "no", 16)}${i.snoopRate || "unlimited"}`);
  }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show ip dhcp snooping binding", (s, p, out) => { const b = s.cfg.snoop.bindings || []; out.line("MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface"); out.line("------------------  ---------------  ----------  -------------  ----  --------------------"); b.forEach((x) => out.line(`${pad(CL.net.macColons(x.mac), 20)}${pad(vstr(x.ip), 17)}${pad(x.lease, 12)}${pad("dhcp-snooping", 15)}${pad(x.vlan, 6)}${x.port}`)); out.line(`Total number of bindings: ${b.length}`); }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show ip nat translations", (s, p, out) => {
    const T = s.cfg.nat.translations; out.line("Pro  Inside global         Inside local          Outside local         Outside global");
    for (const t of T) out.line(`${pad(t.proto, 5)}${pad(vstr(t.global) + ":" + t.gport, 22)}${pad(vstr(t.local) + ":" + t.lport, 22)}${pad(vstr(t.outside) + ":" + (t.dport || t.lport), 22)}${vstr(t.outside)}:${t.dport || t.gport}`);
    for (const r of s.cfg.nat.rules) if (r.type === "static") out.line(`${pad("---", 5)}${pad(vstr(r.global), 22)}${pad(vstr(r.local), 22)}${pad("---", 22)}---`);
    out.line(`Total number of translations: ${T.length + s.cfg.nat.rules.filter((r) => r.type === "static").length}`);
  });
  def(EXEC, "show ip nat statistics", (s, p, out) => {
    const C = s.cfg; const T = C.nat.translations; const ins = Object.values(C.ifs).filter((i) => i.natRole === "inside").map((i) => i.name); const outs = Object.values(C.ifs).filter((i) => i.natRole === "outside").map((i) => i.name);
    out.line(`Total active translations: ${T.length} (${C.nat.rules.filter((r) => r.type === "static").length} static, ${T.length} dynamic; ${T.length} extended)`); out.line("Outside interfaces:"); out.line("  " + (outs.join(", ") || "")); out.line("Inside interfaces: "); out.line("  " + (ins.join(", ") || "")); out.line(`Hits: ${T.length * 5}  Misses: ${T.length}`);
    out.line("Dynamic mappings:"); for (const r of C.nat.rules) if (r.type !== "static") out.line(`-- Inside Source\n[Id: 1] access-list ${r.acl} ${r.ifc ? "interface " + r.ifc : "pool " + r.pool} refcount ${T.length}`);
  });
  function showAcls(s, out, only) {
    for (const [id, a] of Object.entries(s.cfg.acls)) {
      if (only && only !== id) continue;
      out.line(`${a.kind === "standard" ? "Standard" : "Extended"} IP access list ${id}`);
      for (const e of a.entries) { if (e.remark) continue; let t = aclText(a, e); if (a.kind === "standard" && e.src != null && e.swild) t = t.replace(` ${vstr(e.src)} ${vstr(e.swild)}`, ` ${vstr(e.src)}, wildcard bits ${vstr(e.swild)}`); out.line(`    ${e.seq} ${t}${e.hits ? ` (${e.hits} match${e.hits > 1 ? "es" : ""})` : ""}`); }
    }
  }
  def(EXEC, "show access-lists", (s, p, out) => showAcls(s, out));
  def(EXEC, "show access-lists <id:word>", (s, p, out) => showAcls(s, out, p.id));
  def(EXEC, "show ip access-lists", (s, p, out) => showAcls(s, out));
  def(EXEC, "show ip access-lists <id:word>", (s, p, out) => showAcls(s, out, p.id));
  def(EXEC, "show port-security", (s, p, out) => {
    out.line("Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action"); out.line("                (Count)       (Count)          (Count)"); out.line("---------------------------------------------------------------------------");
    for (const i of orderIfs(s.dev)) if (i.psec.on) out.line(`${lpad(shortIf(i.name), 12)}${lpad(i.psec.max, 15)}${lpad(i.psec.macs.length, 13)}${lpad(i.psec.count, 19)}         ${i.psec.violation[0].toUpperCase() + i.psec.violation.slice(1)}`);
    out.line("---------------------------------------------------------------------------"); out.line("Total Addresses in System (excluding one mac per port)     : 0"); out.line("Max Addresses limit in System (excluding one mac per port) : 4096");
  }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show port-security interface <ifc:iface>", (s, p, out) => {
    const i = s.cfg.ifs[p.ifc]; const P = i.psec; const status = !P.on ? "Secure-down" : i.err === "psecure-violation" ? "Secure-shutdown" : ifState(s.dev, i.name)[0] === "up" ? "Secure-up" : "Secure-down";
    out.text(`Port Security              : ${P.on ? "Enabled" : "Disabled"}
Port Status                : ${status}
Violation Mode             : ${P.violation[0].toUpperCase() + P.violation.slice(1)}
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : ${P.max}
Total MAC Addresses        : ${P.macs.length}
Configured MAC Addresses   : ${P.macs.filter((m) => !m.sticky).length}
Sticky MAC Addresses       : ${P.macs.filter((m) => m.sticky).length}
Last Source Address:Vlan   : ${P.lastSrc ? P.lastSrc + ":" + i.accessVlan : "0000.0000.0000:0"}
Security Violation Count   : ${P.count}`);
  }, { kinds: ["switch", "l3switch"] });
  def(EXEC, "show power inline", (s, p, out) => {
    const L = s.lab; let used = 0; const rows = [];
    for (const i of orderIfs(s.dev)) { if (!/^GigabitEthernet1\/0\//.test(i.name)) continue; const peer = L.peer(s.dev.name, i.name); const pd = peer && L.devices[peer.dev]; const poe = pd && pd.cfg && pd.cfg.poe; const on = poe && i.poe !== "never" && !i.shut && !i.err; if (on) used += poe.watts; rows.push(`${pad(shortIf(i.name), 10)}${pad(i.poe, 7)}${pad(on ? "on" : "off", 11)}${pad(on ? poe.watts.toFixed(1) : "0.0", 8)}${pad(on ? poe.name : "n/a", 20)}${pad(on ? poe.cls : "n/a", 6)}30.0`); }
    out.line("Module   Available     Used     Remaining"); out.line("          (Watts)     (Watts)    (Watts)"); out.line("------   ---------   --------   ---------"); out.line(`1           370.0     ${lpad(used.toFixed(1), 6)}      ${(370 - used).toFixed(1)}`);
    out.line("Interface Admin  Oper       Power   Device              Class Max"); out.line("                            (Watts)"); out.line("--------- ------ ---------- ------- ------------------- ----- ----"); rows.forEach((r) => out.line(r));
  }, { kinds: ["switch", "l3switch"] });
  function arpRows(s) {
    const N = s.lab.net; const rows = [];
    for (const e of N.endpoints) if (e.dev === s.dev.name && e.up && e.ip != null) {
      rows.push({ ip: e.ip, age: "-", mac: e.mac, ifc: e.ifc });
      for (const o of N.endpoints) if (o.seg === e.seg && o !== e && o.up && o.ip != null && v4.inNet(o.ip, e.ip, e.mask)) rows.push({ ip: o.ip, age: String(1 + (o.ip % 17)), mac: o.mac, ifc: e.ifc });
    }
    const seen = new Set(); return rows.filter((r) => { const k = r.ip + r.ifc; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.ip - b.ip);
  }
  const showArp = (s, out) => { out.line("Protocol  Address          Age (min)  Hardware Addr   Type   Interface"); arpRows(s).forEach((r) => out.line(`Internet  ${pad(vstr(r.ip), 17)}${lpad(r.age, 9)}   ${pad(r.mac, 16)}ARPA   ${r.ifc}`)); };
  def(EXEC, "show ip arp", (s, p, out) => showArp(s, out));
  def(EXEC, "show arp", (s, p, out) => showArp(s, out));
  def(EXEC, "show ipv6 neighbors", (s, p, out) => { out.line("IPv6 Address                              Age Link-layer Addr State Interface"); const N = s.lab.net; for (const e of N.endpoints) if (e.dev === s.dev.name && e.up && e.ll6) for (const o of N.endpoints) if (o.seg === e.seg && o !== e && o.up && o.ll6) out.line(`${pad(v6.str(o.ll6), 42)}${lpad(0, 3)} ${pad(o.mac, 15)}REACH ${e.ifc}`); });

  // ------------------------------------------------------------------ logging, time, management
  function ntpSynced(s) {
    const C = s.cfg; if (C.ntp.master) return true;
    return C.ntp.servers.some((ip) => { const fl = s.lab.flow(s.dev.name, ip, { proto: "udp", dport: 123 }); return fl.ok; });
  }
  def(EXEC, "show ntp status", (s, p, out) => {
    const C = s.cfg; const sync = C.ntp.servers.find((ip) => s.lab.flow(s.dev.name, ip, { proto: "udp", dport: 123 }).ok);
    if (C.ntp.master) { out.line(`Clock is synchronized, stratum ${C.ntp.master}, reference is 127.127.1.1`); return; }
    if (sync != null) { const srv = s.lab.devices[s.lab.flow(s.dev.name, sync, { proto: "udp", dport: 123 }).at]; out.line(`Clock is synchronized, stratum ${((srv.cfg.ntp && srv.cfg.ntp.master) || 2) + 1}, reference is ${vstr(sync)}`); out.line("nominal freq is 250.0000 Hz, actual freq is 249.9998 Hz, precision is 2**10"); out.line("ntp uptime is 1140 (1/100 of seconds), resolution is 4000"); return; }
    out.line("Clock is unsynchronized, stratum 16, no reference clock"); if (C.ntp.servers.length) out.hint = "The configured NTP server is not answering. Check reachability with ping, and that the server is running NTP.";
  });
  def(EXEC, "show ntp associations", (s, p, out) => {
    out.line(""); out.line("  address         ref clock       st   when   poll reach  delay  offset   disp");
    for (const ip of s.cfg.ntp.servers) { const fl = s.lab.flow(s.dev.name, ip, { proto: "udp", dport: 123 }); out.line(`${fl.ok ? "*~" : " ~"}${pad(vstr(ip), 16)}${pad(fl.ok ? "127.127.1.1" : ".INIT.", 16)}${lpad(fl.ok ? 3 : 16, 2)}   ${lpad(fl.ok ? 22 : "-", 5)}     64   ${fl.ok ? "377" : "  0"}  ${fl.ok ? "1.234" : "0.000"}   ${fl.ok ? "0.012" : "0.000"}  ${fl.ok ? "0.201" : "15937."}`); }
    out.line(" * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured");
  });
  def(EXEC, "show logging", (s, p, out) => {
    const G = s.cfg.logging; const n = G.buffer.length;
    out.line("Syslog logging: enabled (0 messages dropped, 0 messages rate-limited, 0 flushes, 0 overruns, xml disabled, filtering disabled)"); out.line(""); out.line("No Active Message Discriminator."); out.line(""); out.line("No Inactive Message Discriminator."); out.line("");
    out.line(`    Console logging: level debugging, ${n} messages logged, xml disabled,`); out.line("                     filtering disabled"); out.line(`    Monitor logging: level debugging, 0 messages logged, xml disabled,`); out.line(`    Buffer logging:  level ${G.bufLevel || "debugging"}, ${n} messages logged, xml disabled,`); out.line(`    Trap logging: level ${G.trap}, ${n + 3} message lines logged`);
    for (const h of G.hosts) out.line(`        Logging to ${vstr(h)}  (udp port 514, audit disabled,\n              link up),\n              ${n} message lines logged, \n              0 message lines rate-limited, \n              0 message lines dropped-by-MD, \n              xml disabled, sequence number disabled\n              filtering disabled`);
    out.line(""); out.line(`Log Buffer (4096 bytes):`); out.line(""); G.buffer.forEach((l) => out.line(l));
  });
  def(EXEC, "show snmp community", (s, p, out) => { for (const [c, x] of Object.entries(s.cfg.snmp.communities)) { out.line(""); out.line(`Community name: ${c}`); out.line("Community Index: " + c); out.line("Community SecurityName: " + c); out.line(`storage-type: nonvolatile        active  access: ${x.mode === "RW" ? "read-write" : "read-only"}`); } });
  def(EXEC, "show aaa servers", (s, p, out) => { for (const [n, x] of Object.entries(s.cfg.aaa.radius)) { const fl = x.ip != null && s.lab.flow(s.dev.name, x.ip, { proto: "udp", dport: 1812 }); out.line(`RADIUS: id 1, priority 1, host ${x.ip != null ? vstr(x.ip) : "unknown"}, auth-port ${x.auth}, acct-port ${x.acct}, hostname ${n}`); out.line(`     State: current ${fl && fl.ok ? "UP" : "DEAD"}, duration 1140s, previous duration 0s`); } for (const [n, x] of Object.entries(s.cfg.aaa.tacacs)) { const fl = x.ip != null && s.lab.flow(s.dev.name, x.ip, { proto: "tcp", dport: 49 }); out.line(`TACACS+: id 2, priority 2, host ${x.ip != null ? vstr(x.ip) : "unknown"}, port 49, hostname ${n}`); out.line(`     State: current ${fl && fl.ok ? "UP" : "DEAD"}`); } });
})();
