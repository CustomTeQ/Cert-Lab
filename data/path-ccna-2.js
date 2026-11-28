/* CCNA 200-301 learning path, part 2: routing, services, security, automation and AI. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G; const p = CL.data.paths.find((x) => x.id === "ccna");
  const D1 = "Network infrastructure and connectivity", D2 = "Switching and network access", D3 = "IP routing", D4 = "Network services and security", D5 = "AI, and network operations and management";
  Object.assign(p.lessons, {
    "ccna-rib": { title: "Reading the routing table", mins: 8, domain: D3, body: `
{{show ip route}} is the single most important output on the exam. Read each line left to right.

~~~
O    10.2.2.0/24 [110/2] via 10.0.12.2, 00:04:11, GigabitEthernet0/0/0
~~~
| Part | Meaning |
| --- | --- |
| {{O}} | How it was learned: C connected, L local, S static, O OSPF, D EIGRP, B BGP, {{*}} candidate default |
| {{10.2.2.0/24}} | Destination prefix |
| {{[110/2]}} | Administrative distance / metric |
| {{via 10.0.12.2}} | Next hop |
| {{Gi0/0/0}} | Exit interface |

## How the router chooses
1. **Longest prefix match** first. A /28 beats a /24 for any address inside it, no matter the source.
2. Between sources for the **same** prefix, lowest **administrative distance** wins.
3. Within one routing protocol, lowest **metric** wins; equal metrics can load balance.

| Source | AD |
| --- | --- |
| Connected | 0 |
| Static | 1 |
| eBGP | 20 |
| EIGRP | 90 |
| OSPF | 110 |
| RIP | 120 |
| iBGP | 200 |
| DHCP-learned default | 254 |

[[try:rib]]
`, tries: { rib: { goal: "Display the routing table on R1, then show only the connected routes.", devices: (L) => K.twoRouters(L, { r1: ["interface g0/0/0", "ip address 10.0.12.1 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.1.1.1 255.255.255.0", "no shutdown"] }), check: (c) => K.ran(c, /^show ip route$/, "R1") && K.ran(c, /^show ip route connected/, "R1"), hint: "{{show ip route}}, then {{show ip route connected}}.", solution: ["show ip route", "show ip route connected"] } },
      quiz: [
        { q: "A router has routes to 10.1.0.0/16 via OSPF and 10.1.1.0/24 via RIP. A packet is going to 10.1.1.9. Which route is used?", c: ["The OSPF route, lower AD", "The RIP route, longer prefix", "Both, load balanced", "Neither"], a: 1, why: "Longest prefix match comes first. AD only compares routes to the identical prefix." },
        { q: "In [110/20], what is 20?", c: ["The administrative distance", "The metric", "The hop count limit", "The route age"], a: 1, why: "The first number is AD and the second is the metric." }
      ] },
    "ccna-static": { title: "Static and default routes", mins: 7, domain: D3, body: `
~~~
R1(config)# ip route 10.2.2.0 255.255.255.0 10.0.12.2
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
~~~
The first sends one network to a next hop. The second is the **default route**, the gateway of last resort.

| Form | Example | Notes |
| --- | --- | --- |
| Next hop | {{ip route 10.2.2.0 255.255.255.0 10.0.12.2}} | Most common |
| Exit interface | {{ip route 10.2.2.0 255.255.255.0 g0/0/0}} | Fine on point-to-point links; on Ethernet the router must ARP for every destination |
| Fully specified | {{ip route 10.2.2.0 255.255.255.0 g0/0/0 10.0.12.2}} | Both |
| Host route | {{ip route 10.2.2.50 255.255.255.255 10.0.12.2}} | A single address |

Return traffic needs a route too. Pinging from site A to site B fails if only A has a static route to B.

IPv6 works the same way: {{ipv6 route 2001:db8:2::/64 2001:db8:12::2}}.

[[try:static]]
`, tries: { static: { goal: "PC1 must reach PC2. Add a static route on R1 to 10.2.2.0/24 and on R2 to 10.1.1.0/24. The /30 link and LANs are already addressed.", devices: (L) => K.twoRouters(L, { r1: ["interface g0/0/0", "ip address 10.0.12.1 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.1.1.1 255.255.255.0", "no shutdown"], r2: ["interface g0/0/0", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.2.2.1 255.255.255.0", "no shutdown"] }), check: (c) => K.ping(c.lab, "PC1", "10.2.2.10"), hint: "On R1: {{ip route 10.2.2.0 255.255.255.0 10.0.12.2}}. On R2: {{ip route 10.1.1.0 255.255.255.0 10.0.12.1}}.", solution: ["(R1) enable", "configure terminal", "ip route 10.2.2.0 255.255.255.0 10.0.12.2", "(R2) enable", "configure terminal", "ip route 10.1.1.0 255.255.255.0 10.0.12.1"] } },
      quiz: [{ q: "Which command creates a default route?", c: ["ip route 0.0.0.0 255.255.255.255 10.0.0.1", "ip route 0.0.0.0 0.0.0.0 10.0.0.1", "ip default-network 0.0.0.0", "ip route default 10.0.0.1"], a: 1, why: "Network 0.0.0.0 with mask 0.0.0.0 matches everything." }] },
    "ccna-floating": { title: "Floating static routes", mins: 5, domain: D3, body: `
A floating static route is a backup: a static route with a **higher administrative distance** than the primary route, so it only enters the routing table when the primary disappears.

~~~
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 5
~~~
The second line, with AD 5, waits until the first next hop is unreachable (its interface goes down).

To back up an OSPF-learned route, the floating static needs an AD above 110, such as 115.

| Primary | Backup AD must be above |
| --- | --- |
| Static (1) | 1 |
| EIGRP (90) | 90 |
| OSPF (110) | 110 |

!exam: A floating static is not in {{show ip route}} while the primary is up. You will only see it in {{show running-config}}.
`, quiz: [{ q: "OSPF provides the primary path. Which AD makes a static route a correct backup?", c: ["1", "90", "100", "120"], a: 3, why: "It must be higher than OSPF's 110 to stay out of the table while OSPF works." }] },
    "ccna-ospf": { title: "OSPF in a single area", mins: 9, domain: D3, body: `
OSPF is a link-state protocol: every router in an area builds the same map (the link-state database) and runs Dijkstra's shortest path first algorithm to choose routes.

~~~
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# network 10.1.1.0 0.0.0.255 area 0
R1(config-router)# passive-interface g0/0/1
~~~
Or per interface: {{ip ospf 1 area 0}}.

- The **network** statement uses a wildcard mask and decides which interfaces run OSPF.
- **Router ID:** set it, or OSPF picks the highest loopback address, then the highest active interface address.
- **Passive interface:** advertise the LAN but send no hellos into it.
- **Cost** = reference bandwidth (100 Mbps by default) divided by interface bandwidth. Every link 100 Mbps and faster costs 1 unless you raise the reference with {{auto-cost reference-bandwidth 10000}}.

## Neighbors must agree on
Area, subnet and mask, hello and dead timers (10 and 40 seconds on Ethernet), authentication, MTU, and stub flags. Router IDs must be unique.

[[try:ospf]]
`, tries: { ospf: { goal: "Run OSPF process 1 in area 0 on both routers so PC1 can reach PC2 without static routes.", devices: (L) => K.twoRouters(L, { r1: ["interface g0/0/0", "ip address 10.0.12.1 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.1.1.1 255.255.255.0", "no shutdown"], r2: ["interface g0/0/0", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.2.2.1 255.255.255.0", "no shutdown"] }), check: (c) => K.ping(c.lab, "PC1", "10.2.2.10") && !c.dev("R1").cfg.routes.length && !c.dev("R2").cfg.routes.length, hint: "On each router: {{router ospf 1}}, then {{network 10.0.0.0 0.255.255.255 area 0}} covers every interface. Check with {{show ip ospf neighbor}}.", solution: ["(R1) enable", "configure terminal", "router ospf 1", "network 10.0.0.0 0.255.255.255 area 0", "end", "(R2) enable", "configure terminal", "router ospf 1", "network 10.0.0.0 0.255.255.255 area 0", "end", "show ip ospf neighbor"] } },
      quiz: [
        { q: "Two OSPF routers on the same link never become neighbors. One has hello 10 and dead 40, the other hello 5 and dead 20. What fixes it?", c: ["Matching the router IDs", "Matching the timers", "Making both passive", "Raising the reference bandwidth"], a: 1, why: "Hello and dead timers must match. Router IDs must be different, not the same." },
        { q: "What does passive-interface do in OSPF?", c: ["Removes the interface's network from OSPF", "Stops hellos on that interface but still advertises its network", "Makes the interface the DR", "Shuts the interface"], a: 1, why: "A passive interface is advertised but forms no neighbors." }
      ] },
    "ccna-ospf-dr": { title: "DR and BDR, states and troubleshooting", mins: 8, domain: D3, body: `
On a multiaccess segment such as Ethernet, routers elect a **designated router** and a **backup** so that everyone does not exchange updates with everyone.

1. Highest interface **priority** wins (default 1; 0 means never DR).
2. Tie: highest **router ID**.
3. The election is not preemptive. A better router added later waits until the DR fails.

Routers become **FULL** with the DR and BDR, and stay **2-WAY** with each other (DROTHER). On point-to-point links there is no election: {{ip ospf network point-to-point}}.

## States
Down, Init, 2-Way, ExStart, Exchange, Loading, Full. Stuck in **ExStart or Exchange** usually means an MTU mismatch. Stuck in **Init** means hellos arrive in one direction only.

## Troubleshooting order
| Check | Command |
| --- | --- |
| Neighbors and state | {{show ip ospf neighbor}} |
| Area, cost, timers, DR per interface | {{show ip ospf interface brief}}, {{show ip ospf interface g0/0/0}} |
| What OSPF advertises | {{show ip protocols}} |
| What made it to the table | {{show ip route ospf}} |

!exam: Default routes are not advertised automatically. The edge router needs {{default-information originate}} and its own default route; others see it as {{O*E2}}.
`, quiz: [
        { q: "Three routers share a segment with default priorities. Router IDs are 1.1.1.1, 2.2.2.2 and 3.3.3.3, all booted at once. Which is the DR?", c: ["1.1.1.1", "2.2.2.2", "3.3.3.3", "None, there is no DR on Ethernet"], a: 2, why: "Equal priorities, so the highest router ID wins." },
        { q: "Two neighbors are stuck in EXSTART. What is the most likely cause?", c: ["Area mismatch", "MTU mismatch", "Wrong router ID", "Passive interface"], a: 1, why: "An MTU mismatch stops the database description exchange." }
      ] },
    "ccna-hsrp": { title: "First hop redundancy with HSRP", mins: 8, domain: D3, body: `
Hosts have one default gateway. If that router dies, they are stranded, even when a second router is right there. First hop redundancy protocols share a **virtual IP** that moves between routers.

~~~
R1(config)# interface g0/0/1
R1(config-if)# ip address 10.0.10.2 255.255.255.0
R1(config-if)# standby 10 ip 10.0.10.1
R1(config-if)# standby 10 priority 110
R1(config-if)# standby 10 preempt
~~~
R2 gets {{standby 10 ip 10.0.10.1}} with the default priority 100. Hosts use **10.0.10.1** as their gateway.

| | HSRP | VRRP | GLBP |
| --- | --- | --- | --- |
| Standard | Cisco | Open (RFC 5798) | Cisco |
| Roles | Active and standby | Master and backup | AVG and AVFs, load balancing |
| Default priority | 100 | 100 | 100 |
| Virtual MAC | 0000.0c07.acXX (v1) | 0000.5e00.01XX | 0007.b400.XXYY |

Highest priority wins; tie goes to the highest interface IP. **Preempt** lets a higher-priority router take back the active role when it returns; without it, the current active router keeps the job.

!exam: Know the virtual MAC formats. They identify which protocol and group are in use from a packet capture.
`, quiz: [
        { q: "R1 (priority 110) and R2 (priority 100) run HSRP. R1 reboots and comes back. Without preempt configured, which is active?", c: ["R1", "R2", "Both", "Neither"], a: 1, why: "Without preempt the current active router stays active." },
        { q: "Which FHRP is an open standard?", c: ["HSRP", "GLBP", "VRRP", "CARP"], a: 2, why: "VRRP is defined by the IETF; HSRP and GLBP are Cisco protocols." }
      ] },
    "ccna-dhcp": { title: "DHCP and DHCP relay", mins: 8, domain: D4, body: `
A client with no address broadcasts **Discover**, the server answers **Offer**, the client broadcasts **Request**, the server confirms with **Ack**. DORA.

## A Cisco router as the DHCP server
~~~
R1(config)# ip dhcp excluded-address 10.0.10.1 10.0.10.9
R1(config)# ip dhcp pool STAFF
R1(dhcp-config)# network 10.0.10.0 255.255.255.0
R1(dhcp-config)# default-router 10.0.10.1
R1(dhcp-config)# dns-server 10.0.0.5
~~~

## Relay
Broadcasts do not cross routers. When the DHCP server sits in another subnet, the router interface facing the clients forwards their broadcasts as unicast:
~~~
R1(config)# interface g0/0/1.20
R1(config-subif)# ip helper-address 10.0.0.5
~~~
The relay fills in the **giaddr** field with its own interface address, which is how the server knows which scope to use.

| Verify | Command |
| --- | --- |
| Leases handed out | {{show ip dhcp binding}} |
| Pool usage | {{show ip dhcp pool}} |
| Conflicts | {{show ip dhcp conflict}} |
| A router interface as a client | {{ip address dhcp}} |

[[try:dhcp]]
`, tries: { dhcp: { goal: "Make R1 hand out addresses on 192.168.1.0/24 with gateway 192.168.1.1, excluding .1 to .9, then renew PC1.", devices: (L) => K.routerPc(L, { r1: ["interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown"], pc: {} }), check: (c) => K.inNet(c.lab, "PC1", "192.168.1.0", "255.255.255.0"), hint: "{{ip dhcp excluded-address 192.168.1.1 192.168.1.9}}, {{ip dhcp pool LAN}}, {{network 192.168.1.0 255.255.255.0}}, {{default-router 192.168.1.1}}. Then on PC1 run {{ipconfig /renew}}.", solution: ["(R1) enable", "configure terminal", "ip dhcp excluded-address 192.168.1.1 192.168.1.9", "ip dhcp pool LAN", "network 192.168.1.0 255.255.255.0", "default-router 192.168.1.1", "(PC1) ipconfig /renew"] } },
      quiz: [{ q: "Clients in VLAN 20 get APIPA addresses. The DHCP server is 10.0.0.5 in another subnet. What is missing on the VLAN 20 gateway interface?", c: ["ip dhcp snooping", "ip helper-address 10.0.0.5", "ip nat inside", "ip dhcp pool"], a: 1, why: "The relay forwards the client broadcasts to the remote server." }] },
    "ccna-nat": { title: "NAT and PAT", mins: 8, domain: D4, body: `
Private addresses cannot cross the internet, so the edge router translates them.

| Term | Meaning |
| --- | --- |
| Inside local | The host's private address |
| Inside global | The public address it appears as |
| Outside global | The internet server's address |

## Three kinds
- **Static NAT:** one private to one public, permanently. For a server reachable from outside: {{ip nat inside source static 10.0.0.50 203.0.113.10}}.
- **Dynamic NAT:** a pool of public addresses shared first come, first served.
- **PAT (overload):** everyone shares one public address, told apart by port number. What every school and home uses.

~~~
R1(config)# access-list 1 permit 10.0.0.0 0.255.255.255
R1(config)# ip nat inside source list 1 interface g0/0/0 overload
R1(config)# interface g0/0/1
R1(config-if)# ip nat inside
R1(config)# interface g0/0/0
R1(config-if)# ip nat outside
~~~

Verify with {{show ip nat translations}} and {{show ip nat statistics}}.

!exam: Swapping {{ip nat inside}} and {{ip nat outside}} is the most common broken-NAT question. Inside faces your users; outside faces the ISP.
`, quiz: [
        { q: "Which keyword turns dynamic NAT into PAT?", c: ["static", "overload", "pool", "extendable"], a: 1, why: "{{overload}} lets many inside hosts share one address by port." },
        { q: "In NAT terms, what is the private address of a PC on the inside?", c: ["Inside global", "Inside local", "Outside local", "Outside global"], a: 1, why: "Local is the address as seen inside; inside local is the PC's own private address." }
      ] },
    "ccna-services": { title: "DNS, NTP, SNMP, syslog and QoS", mins: 9, domain: D4, body: `
## DNS on a router
{{ip name-server 10.0.0.5}} lets the router resolve names; {{ip domain-lookup}} is on by default, which is why a typo at the prompt hangs while the router tries to resolve it. {{no ip domain-lookup}} stops that in labs.

## NTP
Logs and certificates are only useful with correct time. {{ntp server 10.0.0.5}} makes the router a client; {{ntp master 4}} makes it a time source at stratum 4. Lower stratum is closer to the reference clock. {{show ntp status}} and {{show ntp associations}} verify.

## SNMP
| Version | Security |
| --- | --- |
| v1, v2c | Community strings in clear text |
| v3 | Authentication and encryption per user |

Managers poll agents (UDP 161); agents send traps or informs (UDP 162). The data lives in the MIB, addressed by OIDs.

## Syslog severities
| Level | Name | Level | Name |
| --- | --- | --- | --- |
| 0 | Emergency | 4 | Warning |
| 1 | Alert | 5 | Notification |
| 2 | Critical | 6 | Informational |
| 3 | Error | 7 | Debugging |

"**E**very **A**wesome **C**isco **E**ngineer **W**ill **N**eed **I**ce cream **D**aily." {{logging host 10.0.0.9}} with {{logging trap warnings}} sends levels 0 to 4.

## QoS in one paragraph
Voice needs under 150 ms one-way delay, under 30 ms jitter and under 1% loss. QoS **classifies** and **marks** traffic (DSCP EF for voice), **queues** it (priority queue for voice), and **polices** (drops excess) or **shapes** (buffers excess) at the edge.

## Remote file transfer
TFTP (UDP 69, no authentication) and FTP (TCP 20 and 21) move IOS images and configs. SCP over SSH is the secure choice.
`, quiz: [
        { q: "Which syslog severity is Warning?", c: ["2", "3", "4", "5"], a: 2, why: "0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning." },
        { q: "Which SNMP version adds authentication and encryption?", c: ["v1", "v2c", "v3", "All of them"], a: 2, why: "SNMPv3 has user-based security; v1 and v2c send community strings in clear text." }
      ] },
    "ccna-security-concepts": { title: "Security concepts", mins: 7, domain: D4, body: `
| Term | Meaning | School example |
| --- | --- | --- |
| Vulnerability | A weakness | An unpatched camera firmware |
| Exploit | A way to use the weakness | A published script for that firmware |
| Threat | Someone or something that could exploit it | An attacker scanning the internet |
| Mitigation | What reduces the risk | Patching, VLAN isolation, ACLs |

## Common attacks
Phishing, spear phishing and whaling (aimed at executives); malware and ransomware; denial of service; man-in-the-middle through ARP spoofing; MAC flooding; DHCP spoofing with a rogue server; password guessing.

## AAA
- **Authentication:** who are you.
- **Authorization:** what you may do.
- **Accounting:** what you did.

RADIUS (UDP 1812 and 1813) encrypts only the password and is the usual choice for network access and Wi-Fi with 802.1X. TACACS+ (TCP 49) encrypts the whole payload and can authorize each command, so it is the usual choice for device administration.

## A security program
User awareness training, physical access control, and policies backed by technology. Passwords should be long; multifactor authentication combines something you know, have and are. Certificates prove identity for servers and devices.

!exam: For "authorize each command an admin types on a router", the answer is TACACS+.
`, quiz: [
        { q: "Which AAA protocol encrypts the entire packet and separates authorization from authentication?", c: ["RADIUS", "TACACS+", "LDAP", "Kerberos"], a: 1, why: "TACACS+ encrypts the whole body and supports per-command authorization." },
        { q: "An attacker sends thousands of fake source MACs to fill a switch's table so it floods all traffic. What is this?", c: ["ARP spoofing", "MAC flooding", "VLAN hopping", "DHCP starvation"], a: 1, why: "A full MAC table makes the switch flood unknown unicast frames, which the attacker can capture. Port security mitigates it." }
      ] },
    "ccna-device-access": { title: "Device access: passwords, SSH and AAA", mins: 8, domain: D4, body: `
## Lock down the basics
~~~
R1(config)# enable secret Str0ng-Enable-Pass
R1(config)# service password-encryption
R1(config)# username admin privilege 15 secret An0ther-Pass
R1(config)# line con 0
R1(config-line)# login local
~~~
{{enable secret}} is hashed. {{service password-encryption}} only scrambles other passwords with weak type 7, which is reversible.

## SSH instead of Telnet
SSH needs four things: a hostname that is not the default, a domain name, RSA keys, and vty lines that accept SSH with a login method.
~~~
R1(config)# hostname R1
R1(config)# ip domain name lab.local
R1(config)# crypto key generate rsa modulus 2048
R1(config)# ip ssh version 2
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# transport input ssh
~~~

## Limit who can connect
{{access-class 10 in}} on the vty lines, with a standard ACL listing the admin subnet.

[[try:ssh]]

!work: Modern SSH clients refuse RSA keys shorter than 1024 bits. Always use 2048 or more.
`, tries: { ssh: { goal: "Prepare R1 for SSH: domain name lab.local, a 2048-bit RSA key, user admin with a secret, and vty lines that allow only SSH with local login.", devices: (L) => K.routerPc(L, { r1: ["hostname R1", "interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown"] }), check: (c) => { const C = c.dev("R1").cfg; return C.rsa >= 2048 && C.users.admin && C.lines.vty.loginLocal && /ssh/.test(C.lines.vty.transport) && !/telnet|all/.test(C.lines.vty.transport); }, hint: "{{ip domain name lab.local}}, {{crypto key generate rsa modulus 2048}}, {{username admin secret Lab-Pass-2026}}, then {{line vty 0 4}}, {{login local}}, {{transport input ssh}}.", solution: ["enable", "configure terminal", "ip domain name lab.local", "crypto key generate rsa modulus 2048", "username admin privilege 15 secret Lab-Pass-2026", "line vty 0 4", "login local", "transport input ssh", "end"] } },
      quiz: [{ q: "Which is NOT required for SSH on a Cisco router?", c: ["A domain name", "RSA keys", "An enable password", "A login method on the vty lines"], a: 2, why: "SSH needs a hostname, domain name, keys and vty login. An enable password is good practice but not a prerequisite." }] },
    "ccna-acls": { title: "Access control lists", mins: 9, domain: D4, body: `
An ACL is an ordered list of permit and deny lines. The router checks top down, stops at the **first match**, and every ACL ends with an invisible **deny any**.

| Type | Numbers | Matches | Place it |
| --- | --- | --- | --- |
| Standard | 1 to 99, 1300 to 1999 | Source address only | Close to the destination |
| Extended | 100 to 199, 2000 to 2699 | Protocol, source, destination, ports | Close to the source |

~~~
R1(config)# ip access-list extended GUEST-IN
R1(config-ext-nacl)# deny ip 10.0.50.0 0.0.0.255 10.0.0.0 0.255.255.255
R1(config-ext-nacl)# permit ip 10.0.50.0 0.0.0.255 any
R1(config)# interface g0/0/1.50
R1(config-subif)# ip access-group GUEST-IN in
~~~

## Wildcard masks
The inverse of a subnet mask: 0 means must match, 1 means ignore. 0.0.0.255 matches a /24. {{host 10.0.0.5}} is 10.0.0.5 0.0.0.0; {{any}} is 0.0.0.0 255.255.255.255.

Each interface takes one ACL per direction per protocol. Named ACLs let you insert and delete individual lines by sequence number.

[[try:acl]]

!exam: Count the implicit deny. An ACL with only deny lines blocks everything.
`, tries: { acl: { goal: "Allow only 192.168.1.0/24 to use SSH into R1: create standard ACL 10 for that subnet and apply it to the vty lines.", devices: (L) => K.routerPc(L, { r1: ["interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown"] }), check: (c) => { const C = c.dev("R1").cfg; return C.lines.vty.accessClass === "10" && C.acls["10"] && C.acls["10"].entries.some((e) => e.action === "permit" && e.src === K.p("192.168.1.0")); }, hint: "{{access-list 10 permit 192.168.1.0 0.0.0.255}}, then {{line vty 0 4}} and {{access-class 10 in}}.", solution: ["enable", "configure terminal", "access-list 10 permit 192.168.1.0 0.0.0.255", "line vty 0 4", "access-class 10 in", "end", "show access-lists"] } },
      quiz: [
        { q: "Which wildcard mask matches the subnet 172.16.8.0/22?", c: ["0.0.3.255", "0.0.7.255", "255.255.252.0", "0.0.4.255"], a: 0, why: "A /22 mask is 255.255.252.0; subtract each octet from 255 to get 0.0.3.255." },
        { q: "Where should an extended ACL usually go?", c: ["Close to the destination", "Close to the source", "On the core switch", "On every interface"], a: 1, why: "Extended ACLs are specific enough to drop unwanted traffic early, near the source." }
      ] },
    "ccna-l2-security": { title: "Layer 2 security", mins: 8, domain: D4, body: `
## Port security
Limit the MAC addresses on an access port.
~~~
SW1(config-if)# switchport mode access
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 2
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation restrict
~~~
| Violation mode | Drops traffic | Logs and counts | Shuts the port |
| --- | --- | --- | --- |
| protect | Yes | No | No |
| restrict | Yes | Yes | No |
| shutdown (default) | Yes | Yes | Yes, err-disabled |

## DHCP snooping
Stops rogue DHCP servers. Ports are untrusted unless you say otherwise; trust only the uplink toward the real server.
~~~
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config)# interface g1/0/24
SW1(config-if)# ip dhcp snooping trust
~~~
The switch builds a **binding table** of MAC, IP, VLAN and port from real leases.

## Dynamic ARP inspection
Uses the snooping binding table to drop ARP replies that lie about IP to MAC mappings, which stops ARP spoofing: {{ip arp inspection vlan 10}}, and trust the uplink with {{ip arp inspection trust}}.

!work: A student's travel router plugged into a classroom jack is the classic rogue DHCP server. Snooping makes it harmless.
`, quiz: [
        { q: "Which port security violation mode drops traffic and logs it but leaves the port up?", c: ["protect", "restrict", "shutdown", "sticky"], a: 1, why: "Restrict drops, logs and counts. Protect drops silently. Shutdown err-disables the port." },
        { q: "What does DAI rely on to know the correct IP to MAC bindings?", c: ["The ARP cache", "The DHCP snooping binding table", "CDP", "The MAC address table"], a: 1, why: "Dynamic ARP inspection checks ARP against the snooping bindings (or static ARP ACLs)." }
      ] },
    "ccna-controllers": { title: "Controllers and software-defined networking", mins: 8, domain: D5, body: `
In a traditional network each device has its own **control plane** (deciding paths, running OSPF) and **data plane** (forwarding packets), configured one at a time over SSH. A controller centralizes the decisions.

| Plane | Job | Example |
| --- | --- | --- |
| Management | How people and tools reach the device | SSH, SNMP, APIs |
| Control | Building the tables | OSPF, STP, ARP |
| Data | Moving packets | Switching and routing in hardware |

## Interfaces of a controller
- **Northbound:** toward applications and scripts. Usually REST APIs.
- **Southbound:** toward devices. NETCONF, RESTCONF, OpenFlow, SSH, SNMP.

## Underlay, overlay and fabric
The underlay is the physical IP network. The overlay is a set of tunnels on top (VXLAN in Cisco SD-Access) that carries user traffic by policy. Together they are the fabric.

| | Traditional | Controller-based |
| --- | --- | --- |
| Configuration | Device by device | Intent pushed to many devices |
| Consistency | Drifts over time | Enforced |
| Troubleshooting | Show commands per box | Assurance views across the network |

Cisco Catalyst Center (formerly DNA Center) manages campus networks this way; Meraki does it from the cloud.
`, quiz: [{ q: "Which interface does a script use to talk to an SDN controller?", c: ["Southbound", "Northbound", "Eastbound", "Console"], a: 1, why: "Applications use the northbound API, usually REST. Southbound is controller to device." }] },
    "ccna-rest-json": { title: "REST APIs and JSON", mins: 8, domain: D5, body: `
A REST API uses HTTP verbs on URLs that name resources.

| CRUD | HTTP verb | Typical success |
| --- | --- | --- |
| Create | POST | 201 Created |
| Read | GET | 200 OK |
| Update | PUT (replace) or PATCH (change part) | 200 OK |
| Delete | DELETE | 204 No Content |

| Code | Meaning |
| --- | --- |
| 400 | Bad request, often invalid JSON |
| 401 | Not authenticated: no token or a bad one |
| 403 | Authenticated but not allowed |
| 404 | No such resource |
| 500 | The server failed |

## JSON
~~~
{
  "hostname": "SW1",
  "managementIpAddress": "10.0.99.11",
  "vlans": [10, 20, 99],
  "reachable": true
}
~~~
Objects in braces, key and value pairs separated by colons, strings in double quotes, arrays in brackets, plus numbers, true, false and null. No trailing commas, no comments.

[[try:rest]]

!exam: Expect to read a JSON snippet and pick the value of a nested key, or to spot why it is invalid (single quotes, a trailing comma).
`, tries: { rest: { goal: "Ask the lab controller at 10.0.0.50 for a token (POST with Basic authentication), then use it to GET /api/v1/network-device.", devices: (L) => { K.ios(L, "SW1", "switch", 220, 70); K.linux(L, "AUTO", 110, 210, { ip: "10.0.0.20", mask: "255.255.255.0" }, { hostname: "automation" }); L.add({ name: "CTRL", engine: "linux", type: "server", x: 330, y: 210, cfg: { hostname: "controller", nics: [{ name: "ens33", port: "eth0", mac: CL.net.macFor("ctrl1"), ip: K.p("10.0.0.50"), mask: K.p("255.255.255.0"), gw: null, dns: [] }], services: { tcp: [443], udp: [] }, firewall: { enabled: false }, api: CL.engines.linux.controller({ devices: [{ id: "a1", hostname: "SW1", managementIpAddress: "10.0.0.11", platformId: "C9200L-24P-4G", role: "ACCESS" }] }) } }); K.link(L, "SW1", G("1/0/1"), "AUTO"); K.link(L, "SW1", G("1/0/2"), "CTRL"); return { start: "AUTO", devices: ["AUTO"] }; }, check: (c) => c.history.some((x) => /network-device/.test(x.line) && x.res && x.res.lines.some((l) => /"hostname":\s*"SW1"/.test(l.t))), hint: "{{curl -k -X POST -u devnet:Lab-Pass-2026 https://10.0.0.50/api/v1/auth/token}} returns a token. Then {{curl -k -H \"X-Auth-Token: THE-TOKEN\" https://10.0.0.50/api/v1/network-device}}.", solution: ["curl -k -X POST -u devnet:Lab-Pass-2026 https://10.0.0.50/api/v1/auth/token", "curl -k -H \"X-Auth-Token: eyJhbGciOiJIUzI1NiJ9.lab-token.d7f3\" https://10.0.0.50/api/v1/network-device | python3 -m json.tool"] } },
      quiz: [
        { q: "A script gets HTTP 401 from a controller. What is wrong?", c: ["The URL does not exist", "The request is not authenticated", "The JSON is invalid", "The server crashed"], a: 1, why: "401 means missing or bad credentials or token. 404 is a missing resource." },
        { q: "Which is valid JSON?", c: ["{'vlan': 10}", "{\"vlan\": 10,}", "{\"vlan\": 10}", "{vlan: 10}"], a: 2, why: "Keys and strings need double quotes, and trailing commas are not allowed." }
      ] },
    "ccna-ansible": { title: "Configuration management with Ansible", mins: 9, domain: D5, body: `
Configuration management tools apply the same intended configuration to many devices and report what changed. CCNA v2.0 expects you to read and use Ansible, not just define it.

| | Ansible | Terraform | Puppet and Chef |
| --- | --- | --- | --- |
| Agent on device | No (SSH) | No (APIs) | Yes |
| Style | Procedural playbooks in YAML | Declarative state | Declarative |
| Typical network use | Device configuration | Cloud and controller resources | Servers |

## The pieces
- **Inventory:** the devices and their variables.
~~~
[switches]
SW1 ansible_host=10.0.99.11

[switches:vars]
ansible_network_os=cisco.ios.ios
ansible_connection=ansible.netcommon.network_cli
ansible_user=admin
ansible_password=Lab-Pass-2026
~~~
- **Playbook:** plays that target hosts and run tasks with modules.
~~~
- name: Guest VLAN everywhere
  hosts: switches
  gather_facts: false
  tasks:
    - name: Create VLAN 30
      cisco.ios.ios_config:
        parents: vlan 30
        lines:
          - name GUEST
~~~
Run it with {{ansible-playbook -i inventory.ini vlans.yml}}. Run it again and the task reports **ok** instead of **changed**: that is **idempotence**, and it is the point.

[[try:ansible]]

!tip: YAML uses spaces, never tabs, and the indentation is the structure. Most playbook errors are one misaligned line.
`, tries: { ansible: { goal: "Run the playbook in ~/ansible to create VLAN 30 on SW1, then run it a second time and notice it reports ok instead of changed.", devices: (L) => { K.ios(L, "SW1", "switch", 300, 80, ["hostname SW1", "ip domain name lab.local", "username admin privilege 15 secret Lab-Pass-2026", "crypto key generate rsa modulus 2048", "line vty 0 4", "login local", "transport input ssh", "exit", "interface vlan 1", "ip address 10.0.99.11 255.255.255.0", "no shutdown"]); K.linux(L, "AUTO", 160, 220, { ip: "10.0.99.10", mask: "255.255.255.0" }, { hostname: "automation", files: { "~/ansible/inventory.ini": "[switches]\nSW1 ansible_host=10.0.99.11\n\n[switches:vars]\nansible_network_os=cisco.ios.ios\nansible_connection=ansible.netcommon.network_cli\nansible_user=admin\nansible_password=Lab-Pass-2026\n", "~/ansible/vlans.yml": "---\n- name: Guest VLAN everywhere\n  hosts: switches\n  gather_facts: false\n  tasks:\n    - name: Create VLAN 30\n      cisco.ios.ios_config:\n        parents: vlan 30\n        lines:\n          - name GUEST\n" } }); K.link(L, "SW1", G("1/0/1"), "AUTO"); return { start: "AUTO" }; }, check: (c) => K.vlan(c.lab, "SW1", 30, "GUEST") && c.history.filter((x) => /ansible-playbook/.test(x.line)).length >= 2, hint: "{{cd ansible}}, then {{ansible-playbook -i inventory.ini vlans.yml}} twice. {{cat vlans.yml}} shows the playbook.", solution: ["cd ansible", "cat vlans.yml", "ansible-playbook -i inventory.ini vlans.yml", "ansible-playbook -i inventory.ini vlans.yml"] } },
      quiz: [
        { q: "What does Ansible use to reach Cisco IOS devices?", c: ["An agent installed on IOS", "SSH with the network_cli connection", "SNMP traps", "Telnet only"], a: 1, why: "Ansible is agentless; for IOS it uses SSH through network_cli." },
        { q: "A playbook run reports ok for every task on the second run. What does that show?", c: ["It failed silently", "Idempotence: nothing needed to change", "It ran in check mode", "The inventory is empty"], a: 1, why: "Idempotent tasks only change what differs from the intended state." }
      ] },
    "ccna-ai-ops": { title: "AI in network operations", mins: 7, domain: D5, body: `
CCNA v2.0 adds AI to the operations domain. The ideas are practical: where AI helps, what it needs, and where a human must stay in charge.

## Kinds of AI you will meet
| Kind | What it does | Network example |
| --- | --- | --- |
| Predictive and analytical (machine learning) | Learns normal behavior from telemetry, flags anomalies, forecasts | Baselines Wi-Fi onboarding times and alerts when one building degrades |
| Generative (large language models) | Produces text and code from prompts | Drafts a configuration, summarizes logs, explains an error |
| Agentic | Plans and takes multi-step actions with tools | Collects show outputs from several devices and proposes a fix |

## What makes it work
Good data: streaming telemetry, syslog, flow records and accurate inventories. AIOps platforms correlate these to cut alert noise and suggest root causes.

## Guardrails
- Treat generated configuration like code from a new colleague: review it, test it in a lab, apply it through change control.
- Never paste secrets, keys or private student data into a public AI tool.
- Watch for hallucinations: confident but wrong commands, especially syntax from the wrong platform.
- Keep a human approval step for changes, and log what an AI agent did.

!work: An assistant that drafts the ACL is useful. The person who reads every line before {{copy running-config startup-config}} is still you.
`, quiz: [
        { q: "An AI assistant suggests a configuration change for a core switch. What is the right next step?", c: ["Apply it immediately", "Review it, test it in a lab, then apply it through change control", "Ignore it", "Paste the running config into a public chatbot to double-check"], a: 1, why: "Generated configuration needs human review and testing, and secrets stay out of public tools." },
        { q: "Which kind of AI learns a baseline from telemetry and flags unusual behavior?", c: ["Generative", "Predictive or analytical machine learning", "Rule-based syslog filters", "Expert systems only"], a: 1, why: "Anomaly detection learns normal patterns and alerts on deviations." }
      ] }
  });
  p.cards.push(
    ["Routing table code O*E2", "An OSPF external type 2 default route.", D3], ["AD of OSPF, EIGRP, static, connected", "110, 90, 1, 0.", D3], ["Route selection order", "Longest prefix, then lowest AD, then lowest metric.", D3],
    ["Floating static route", "A static route with a higher AD that appears only when the primary route is gone.", D3], ["OSPF hello and dead on Ethernet", "10 and 40 seconds.", D3],
    ["OSPF neighbors must match", "Area, subnet and mask, hello and dead timers, authentication, MTU, stub flags.", D3], ["OSPF DR election", "Highest priority, then highest router ID. Not preemptive.", D3],
    ["OSPF stuck in EXSTART", "Usually an MTU mismatch.", D3], ["Advertise a default route into OSPF", "{{default-information originate}}", D3], ["HSRP default priority and preempt", "100, and preempt is off by default.", D3],
    ["HSRPv1 virtual MAC", "0000.0c07.acXX, where XX is the group in hex.", D3], ["VRRP virtual MAC", "0000.5e00.01XX.", D3],
    ["DHCP DORA", "Discover, Offer, Request, Acknowledge.", D4], ["DHCP relay command", "{{ip helper-address SERVER-IP}} on the client-facing interface.", D4], ["NAT inside local", "The inside host's private address.", D4],
    ["PAT keyword", "{{overload}}", D4], ["Show NAT entries", "{{show ip nat translations}}", D4], ["Syslog levels 0 to 7", "Emergency, Alert, Critical, Error, Warning, Notification, Informational, Debugging.", D4],
    ["SNMP ports", "UDP 161 polling, 162 traps.", D4], ["Voice QoS targets", "Under 150 ms one-way delay, 30 ms jitter, 1% loss. DSCP EF.", D4], ["RADIUS versus TACACS+", "RADIUS: UDP, password encrypted, network access. TACACS+: TCP 49, full encryption, per-command authorization.", D4],
    ["Four requirements for SSH on IOS", "Hostname, domain name, RSA keys, vty login with transport input ssh.", D4], ["Standard ACL numbers and placement", "1 to 99 and 1300 to 1999. Near the destination.", D4],
    ["Extended ACL numbers and placement", "100 to 199 and 2000 to 2699. Near the source.", D4], ["Every ACL ends with", "An implicit deny any.", D4], ["Wildcard for /24", "0.0.0.255.", D4],
    ["Port security default violation mode", "shutdown (err-disable).", D4], ["DHCP snooping trusted port", "The uplink toward the real DHCP server.", D4], ["DAI depends on", "The DHCP snooping binding table.", D4],
    ["Northbound versus southbound API", "Northbound: apps to controller (REST). Southbound: controller to devices (NETCONF, RESTCONF, OpenFlow).", D5],
    ["CRUD to HTTP", "Create POST, Read GET, Update PUT or PATCH, Delete DELETE.", D5], ["HTTP 401 versus 403", "401 not authenticated; 403 authenticated but not allowed.", D5],
    ["JSON rules", "Double quotes, no trailing commas, no comments.", D5], ["Ansible connection for IOS", "ansible.netcommon.network_cli over SSH.", D5], ["Idempotent", "Running it again changes nothing if the state is already correct.", D5],
    ["Generated configuration from AI", "Review, lab test, change control. Never paste secrets into public tools.", D5]
  );
  CL.addQuestions([
    { id: "cc10", obj: "L1.2", difficulty: 1, scenario: false, cert: "ccna", domain: D1, q: "Which statement about a collapsed core design is true?", c: ["It removes the access layer", "It merges distribution and core into one layer", "It requires spine-leaf", "It is only for data centers"], a: 1, why: "Two-tier designs combine distribution and core, common in single-building sites." },
    { id: "cc11", obj: "1.3", difficulty: 2, scenario: false, cert: "ccna", domain: D1, q: "What is the network address of 192.168.10.77/28?", c: ["192.168.10.64", "192.168.10.72", "192.168.10.76", "192.168.10.80"], a: 0, why: "Block size 16: 64, 80. .77 falls in the 64 block." },
    { id: "cc12", obj: "1.3", difficulty: 1, scenario: false, cert: "ccna", domain: D1, q: "How many /26 subnets fit in one /24?", c: ["2", "4", "8", "64"], a: 1, why: "Two extra network bits give 2 squared, which is 4 subnets of 64 addresses." },
    { id: "cc13", obj: "1.4", difficulty: 1, scenario: false, cert: "ccna", domain: D1, q: "Which IPv6 address type replaces broadcast?", c: ["Anycast", "Multicast", "Link-local", "Unique local"], a: 1, why: "IPv6 has no broadcast; multicast groups such as ff02::1 do that job." },
    { id: "cc14", obj: "1.6", difficulty: 2, scenario: true, cert: "ccna", domain: D1, q: "A Windows host shows the right IP and mask but cannot reach other subnets. Which ipconfig field do you check?", c: ["Physical Address", "Default Gateway", "DHCP Enabled", "Link-local IPv6 Address"], a: 1, why: "Traffic to other subnets goes to the default gateway; if it is missing or wrong, only the local subnet works." },
    { id: "cc15", obj: "1.1", difficulty: 1, scenario: false, cert: "ccna", domain: D1, q: "Which cable type and distance supports 10 Gbps for a full 100 meters?", c: ["Cat 5e", "Cat 6", "Cat 6A", "Cat 3"], a: 2, why: "Cat 6 runs 10 Gbps only to about 55 m; Cat 6A does the full 100 m." },
    { id: "cc20", obj: "2.4", difficulty: 1, scenario: false, cert: "ccna", domain: D2, q: "Which command shows the operational mode of a switch port and its access VLAN?", c: ["show vlan brief", "show interfaces g1/0/1 switchport", "show spanning-tree", "show cdp neighbors"], a: 1, why: "The switchport view shows administrative and operational mode, access VLAN and trunk details." },
    { id: "cc21", obj: "2.5b", difficulty: 2, scenario: false, cert: "ccna", domain: D2, q: "Which port role does Rapid PVST+ give a backup path to the root bridge?", c: ["Designated", "Alternate", "Disabled", "Edge"], a: 1, why: "An alternate port is a blocked backup to the root port." },
    { id: "cc22", obj: "2.1c", difficulty: 2, scenario: true, cert: "ccna", domain: D2, q: "An EtherChannel member shows the flag (s) in show etherchannel summary. Why?", c: ["It is the root port", "It is suspended because its settings do not match", "It is a standby LACP member", "It is shut down"], a: 1, why: "Suspended members usually differ in speed, duplex, trunk or VLAN settings." },
    { id: "cc23", obj: "1.5c", difficulty: 1, scenario: false, cert: "ccna", domain: "Network infrastructure and connectivity", q: "Which wireless security option authenticates each user against RADIUS?", c: ["WPA2-Personal", "WPA3-Personal", "WPA2-Enterprise with 802.1X", "Open with a captive portal"], a: 2, why: "Enterprise mode uses 802.1X and a RADIUS server, so every user has their own credentials." },
    { id: "cc24", obj: "2.5c", difficulty: 1, scenario: false, cert: "ccna", domain: D2, q: "Which switch command enables PortFast on every access port at once?", c: ["spanning-tree portfast default", "spanning-tree mode rapid-pvst", "spanning-tree vlan 1 root primary", "spanning-tree bpdufilter enable"], a: 0, why: "The global default applies PortFast to all access ports." },
    { id: "cc30", obj: "3.3d", difficulty: 2, scenario: false, cert: "ccna", domain: D3, q: "Which router ID does OSPF choose when none is configured and a loopback exists?", c: ["The lowest physical interface IP", "The highest loopback IP", "The interface with the most neighbors", "0.0.0.0"], a: 1, why: "Configured ID first, then highest loopback, then highest active interface." },
    { id: "cc31", obj: "3.3", difficulty: 3, scenario: true, cert: "ccna", domain: D3, q: "All links are 1 Gbps and 10 Gbps, but OSPF gives every one the same cost. Why?", c: ["OSPF ignores bandwidth", "The reference bandwidth is still 100 Mbps", "The links are passive", "The DR overrides costs"], a: 1, why: "100 Mbps reference divided by any faster link rounds to 1. Raise it with {{auto-cost reference-bandwidth}}." },
    { id: "cc32", obj: "3.2d", difficulty: 2, scenario: false, cert: "ccna", domain: D3, q: "Which command makes a static route only appear if the OSPF route disappears?", c: ["ip route 10.2.0.0 255.255.0.0 10.0.12.2", "ip route 10.2.0.0 255.255.0.0 10.0.12.2 115", "ip route 10.2.0.0 255.255.0.0 10.0.12.2 50", "ip route 10.2.0.0 255.255.0.0 null0"], a: 1, why: "An AD above 110 keeps the static route out while OSPF supplies the route." },
    { id: "cc33", obj: "3.4", difficulty: 2, scenario: true, cert: "ccna", domain: D3, q: "Hosts use 10.0.10.1 as their gateway and two routers share it with HSRP. What is 10.0.10.1?", c: ["R1's interface address", "The virtual IP", "The standby router's address", "The DHCP server"], a: 1, why: "The virtual IP belongs to whichever router is active." },
    { id: "cc40", obj: "4.3", difficulty: 3, scenario: true, cert: "ccna", domain: D4, q: "Users report every web page is slow after a change, and show ip nat translations is empty. Pings to the internet from the router itself work. What is likely wrong?", c: ["The default route", "The ip nat inside and outside interface roles", "DNS", "The DHCP pool"], a: 1, why: "If the router can reach the internet but no translations appear, NAT is not being applied, usually because inside and outside are missing or swapped." },
    { id: "cc41", obj: "L4.2", difficulty: 1, scenario: false, cert: "ccna", domain: D4, q: "Which device stratum is closer to the authoritative time source?", c: ["Stratum 1", "Stratum 8", "Stratum 15", "Stratum 16"], a: 0, why: "Lower stratum is closer to the reference clock. 16 means unsynchronized." },
    { id: "cc42", obj: "4.6", difficulty: 2, scenario: false, cert: "ccna", domain: D4, q: "An extended ACL line reads: permit tcp 10.0.50.0 0.0.0.255 any eq 443. What does it allow?", c: ["All traffic from the guest subnet", "HTTPS from the guest subnet to anywhere", "HTTPS to the guest subnet", "SSH from anywhere"], a: 1, why: "Source 10.0.50.0/24, any destination, TCP destination port 443." },
    { id: "cc43", obj: "4.7a", difficulty: 2, scenario: false, cert: "ccna", domain: D4, q: "Which feature stops a laptop on an access port from answering DHCP requests for the whole VLAN?", c: ["Port security", "DHCP snooping", "BPDU Guard", "Storm control"], a: 1, why: "Snooping drops server messages arriving on untrusted ports." },
    { id: "cc44", obj: "4.1", difficulty: 1, scenario: false, cert: "ccna", domain: D4, q: "Which password type in a Cisco configuration is reversible and should not be trusted?", c: ["Type 5", "Type 7", "Type 8", "Type 9"], a: 1, why: "Type 7 from {{service password-encryption}} is trivially reversed. Use secrets (type 8 or 9)." },
    { id: "cc50", obj: "L6.5", difficulty: 2, scenario: false, cert: "ccna", domain: D5, q: "Which HTTP method should a script use to change only the name of an existing VLAN?", c: ["GET", "POST", "PATCH", "DELETE"], a: 2, why: "PATCH updates part of a resource. PUT replaces it." },
    { id: "cc51", obj: "5.5", difficulty: 2, scenario: false, cert: "ccna", domain: D5, q: "In an Ansible inventory, what does ansible_host=10.0.99.11 do?", c: ["Names the playbook", "Sets the address Ansible connects to for that host", "Sets the enable secret", "Picks the module"], a: 1, why: "ansible_host overrides the inventory name with the address to reach." },
    { id: "cc52", obj: "5.2", difficulty: 1, scenario: false, cert: "ccna", domain: D5, q: "Which is the best use of a generative AI assistant in network operations?", c: ["Pushing changes to production without review", "Summarizing a long syslog export and drafting a hypothesis to test", "Storing device passwords", "Replacing monitoring"], a: 1, why: "Generative AI is good at summarizing and drafting; humans verify and decide." },
    { id: "cc53", obj: "5.3", difficulty: 1, scenario: false, cert: "ccna", domain: D5, q: "In controller-based networking, which layer is the physical IP network that the overlay tunnels ride on?", c: ["Fabric", "Underlay", "Northbound", "Data plane"], a: 1, why: "The underlay is the physical routed network; the overlay runs on top of it." }
  ]);
})();
