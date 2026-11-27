// Runs December challenge plans and checks; also flags lab challenges whose check is already true. Usage: node chalcheck.js <root>
const { load } = require('./harness'); const path = require('path'); const fs = require('fs');
const root = process.argv[2];
const files = ['js/core.js','js/net.js','js/ios.js','js/ios-show.js','js/win.js','js/linux.js','data/catalog.js','data/questions.js','data/kit.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); for (const m of html.matchAll(/src="(data\/(?:path|labs)-[^"]+\.js)"/g)) files.push(m[1]);
files.push('data/extras.js', 'js/ui.js');
const ctx = load(root, files); ctx.btoa = (x) => Buffer.from(x, 'binary').toString('base64'); ctx.atob = (x) => Buffer.from(x, 'base64').toString('binary'); const CL = ctx.CL; let fails = 0;
const cfg = (...l) => ['enable', 'configure terminal', ...l, 'end'];
const plans = {
  1: [['R1', cfg('interface g0/0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown')], ['PC1', ['ping 192.168.1.1']]],
  3: [['PC1', ['Get-DnsClientServerAddress', 'Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.0.0.5', 'Resolve-DnsName dc01.lab.local']]],
  5: [['SW1', cfg('vlan 20', 'name LIBRARY', 'interface g1/0/5', 'switchport mode access', 'switchport access vlan 20')]],
  7: [['AUTO', ['ip route', 'sudo ip route add default via 10.0.0.1', 'student', 'ip route']]],
  9: [['DC01', ['Search-ADAccount -LockedOut', 'Unlock-ADAccount -Identity mchen']]],
  11: [['R1', cfg('ip route 0.0.0.0 0.0.0.0 203.0.113.1')]],
  13: [['DC01', ['Add-DnsServerResourceRecordA -ZoneName lab.local -Name printer01 -IPv4Address 10.0.0.50']]],
  15: [['SW1', cfg('hostname SW1', 'ip domain name lab.local', 'crypto key generate rsa modulus 2048')]],
  17: [['DC01', ['Add-DhcpServerv4Scope -Name Annex -StartRange 10.0.0.100 -EndRange 10.0.0.200 -SubnetMask 255.255.255.0 -State Active']]],
  19: [['DC01', ['New-ADOrganizationalUnit -Name Chromebooks -Path "DC=lab,DC=local"']]],
  21: [['R1', cfg('access-list 10 permit 10.0.0.0 0.0.0.255', 'line vty 0 4', 'access-class 10 in')]],
  23: [['AUTO', ['curl -k -X POST -u devnet:Lab-Pass-2026 https://10.0.0.50/api/v1/auth/token', 'curl -k -H "X-Auth-Token: eyJhbGciOiJIUzI1NiJ9.lab-token.d7f3" https://10.0.0.50/api/v1/network-device']]],
  24: [['R1', cfg('ip dhcp excluded-address 192.168.1.1 192.168.1.9', 'ip dhcp pool LAN', 'network 192.168.1.0 255.255.255.0', 'default-router 192.168.1.1')], ['PC1', ['ipconfig /renew']]]
};
for (const ch of CL.data.challenges) {
  if (!ch.lab) { if (!ch.q || !(ch.q.a >= 0 && ch.q.a < ch.q.c.length)) { fails++; console.log(`FAIL day ${ch.day}: quiz shape`); } continue; }
  const mk = () => { const L = new CL.net.Lab(ch.net || {}); const r = ch.lab(L, CL.engines) || {}; return { L, r }; };
  { const { L } = mk(); let v = false; try { v = !!ch.check({ lab: L, history: [], dev: (n) => L.dev(n) }); } catch (e) {} if (v) { fails++; console.log(`TRUE AT START day ${ch.day}`); } }
  const plan = plans[ch.day]; if (!plan) { fails++; console.log(`NO PLAN day ${ch.day}`); continue; }
  const { L, r } = mk(); const history = []; const stacks = {}; const tr = [];
  const sess = (d) => { if (!stacks[d]) { const dev = L.dev(d); stacks[d] = [CL.engines[dev.engine].session(dev, {})]; } return stacks[d][stacks[d].length - 1]; };
  for (const [d, cmds] of plan) for (const line of cmds) { const s = sess(d); const res = s.exec(line); history.push({ dev: d, line, canon: res.canon || '', res }); tr.push(`${d}> ${line}`); res.lines.forEach((l) => tr.push('   ' + l.t)); if (res.push) stacks[d].push(res.push); if (res.pop && stacks[d].length > 1) stacks[d].pop(); }
  let ok = false, err = ''; try { ok = !!ch.check({ lab: L, history, dev: (n) => L.dev(n) }); } catch (e) { err = e.message; }
  if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} day ${ch.day}: ${ch.title}${err ? ' (' + err + ')' : ''}`); if (!ok && process.env.V) console.log(tr.slice(-30).join('\n'));
}
console.log(fails ? `${fails} problems` : 'all challenges pass'); process.exitCode = fails ? 1 : 0;
