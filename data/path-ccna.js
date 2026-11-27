/* CCNA 200-301 learning path, part 1: infrastructure, addressing, switching and wireless. Follows the v2.0 domains. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D1 = "Network infrastructure and connectivity", D2 = "Switching and network access", D3 = "IP routing", D4 = "Network services and security", D5 = "AI, and network operations and management";
  CL.addPath({
    id: "ccna", cert: "ccna", short: "CCNA", title: "CCNA 200-301", vendor: "Cisco", color: "blue", icon: "router", hours: 90,
    intro: "From cabling and subnetting to VLANs, OSPF, ACLs and Ansible, in the order the v2.0 exam weights them. Every module ends in a lab on simulated Cisco IOS XE devices.",
    exam: { minutes: 120, count: 100 },
    modules: [
      { id: "ccna-m1", title: "How networks are built", domain: D1, summary: "The devices, the layouts and the cables.", items: ["ccna-components", "ccna-topologies", "ccna-cabling", "lab:ccna-first-router"] },
      { id: "ccna-m2", title: "Models, protocols and Ethernet", domain: D1, summary: "OSI and TCP/IP, TCP versus UDP, frames and MAC addresses.", items: ["ccna-models", "ccna-tcpudp", "ccna-ethernet"] },
      { id: "ccna-m3", title: "IPv4 addressing and subnetting", domain: D1, summary: "Private ranges, masks and fast subnetting.", items: ["ccna-ipv4", "ccna-subnetting", "ccna-hostip", "lab:ccna-subnet-school"] },
      { id: "ccna-m4", title: "IPv6", domain: D1, summary: "Address types, shortening rules and router configuration.", items: ["ccna-ipv6", "ccna-ipv6-config"] },
      { id: "ccna-m5", title: "VLANs and trunks", domain: D2, summary: "Segmenting a switch and carrying VLANs between switches and routers.", items: ["ccna-vlans", "ccna-trunks", "ccna-roas", "lab:ccna-vlans-building", "lab:ccna-roas"] },
      { id: "ccna-m6", title: "Spanning tree and EtherChannel", domain: D2, summary: "Loop prevention and bundled uplinks.", items: ["ccna-stp", "ccna-portfast", "ccna-etherchannel", "lab:ccna-etherchannel"] },
      { id: "ccna-m7", title: "Discovery and wireless", domain: D2, summary: "CDP, LLDP, RF basics and WLAN architectures.", items: ["ccna-cdp-lldp", "ccna-wireless", "ccna-wlan-arch"] },
      { id: "ccna-m8", title: "The routing table and static routes", domain: D3, summary: "How a router picks a path and how you give it one.", items: ["ccna-rib", "ccna-static", "ccna-floating", "lab:ccna-static-sites"] },
      { id: "ccna-m9", title: "OSPF", domain: D3, summary: "Single-area OSPFv2: neighbors, DR election and troubleshooting.", items: ["ccna-ospf", "ccna-ospf-dr", "lab:ccna-ospf-three"] },
      { id: "ccna-m10", title: "First hop redundancy", domain: D3, summary: "A default gateway that survives a router failure.", items: ["ccna-hsrp", "lab:ccna-hsrp"] },
      { id: "ccna-m11", title: "IP services", domain: D4, summary: "DHCP, NAT, DNS, NTP, SNMP, syslog and QoS.", items: ["ccna-dhcp", "ccna-nat", "ccna-services", "lab:ccna-dhcp-relay", "lab:ccna-pat"] },
      { id: "ccna-m12", title: "Securing the network", domain: D4, summary: "Threats, device access, ACLs and layer 2 protections.", items: ["ccna-security-concepts", "ccna-device-access", "ccna-acls", "ccna-l2-security", "lab:ccna-ssh", "lab:ccna-acl-guest", "lab:ccna-port-security"] },
      { id: "ccna-m13", title: "Automation, controllers and AI", domain: D5, summary: "APIs, JSON, Ansible, controller-based networking and AI in operations.", items: ["ccna-controllers", "ccna-rest-json", "ccna-ansible", "ccna-ai-ops", "lab:ccna-rest-api", "lab:ccna-ansible-vlans"] }
    ],
    lessons: {
      "ccna-components": { title: "What a network is made of", mins: 6, domain: D1, body: `
Every network you will ever touch is built from the same handful of parts. The exam expects you to name each one and say what it decides.

| Device | Works at | What it decides |
| --- | --- | --- |
| Switch | Layer 2 | Which port a frame leaves by, using MAC addresses |
| Router | Layer 3 | Which next hop a packet goes to, using IP addresses |
| Layer 3 switch | Layers 2 and 3 | Both, in hardware, for traffic inside a campus |
| Next-generation firewall | Layers 3 to 7 | Whether traffic is allowed, by application and user, not only port |
| Access point | Layers 1 and 2 | Bridges wireless clients onto the wired network |
| Wireless LAN controller | Management | Configuration, roaming and RF for many access points |
| Endpoints and servers | Everything | They are why the network exists |

## Power over Ethernet
Access points, phones and cameras usually get power from the switch port. PoE (802.3af) gives up to 15.4 W, PoE+ (802.3at) 30 W, and PoE++ (802.3bt) up to 90 W. A switch has a total power budget, so a new camera can fail to power up even though the port is fine.

!exam: Know which device uses which address. A switch never looks at IP addresses to forward a frame, and a router never forwards based on a destination MAC address.

!work: In a school, the closet switch powers the classroom AP and the hallway camera. When a whole room of devices loses Wi-Fi at once, check PoE power on that switch with {{show power inline}} before you blame the AP.
`, quiz: [
        { q: "Which device forwards traffic between two different IP subnets?", c: ["A layer 2 switch", "A router", "An access point", "A hub"], a: 1, why: "Moving between subnets is routing. A layer 2 switch only forwards inside one broadcast domain." },
        { q: "A new PTZ camera needs 60 W. Which PoE standard can supply it?", c: ["802.3af", "802.3at (PoE+)", "802.3bt (PoE++)", "Any of them"], a: 2, why: "802.3af stops at 15.4 W and PoE+ at 30 W. Only 802.3bt goes to 60 and 90 W." }
      ] },
      "ccna-topologies": { title: "Topologies and architectures", mins: 6, domain: D1, body: `
How the boxes are arranged matters as much as the boxes themselves.

## Campus designs
- **Three-tier:** access (where users plug in), distribution (policy and routing between closets), core (fast transport). Used on large campuses.
- **Collapsed core, or two-tier:** distribution and core merged into one layer. Typical for a single school building or a small district office.
- **Spine-leaf:** every leaf switch connects to every spine switch. Built for data centers, where most traffic flows server to server (east-west), and every path is the same number of hops.

## Beyond the campus
- **WAN:** connects sites. Leased lines, MPLS, broadband with SD-WAN on top.
- **SOHO:** one box that is router, switch, firewall and access point at once.
- **On-premises versus cloud:** on-premises means you own the hardware; in the cloud, a provider runs it and you rent capacity, often reached over a VPN or a dedicated link.

| Design | Best for | Watch out for |
| --- | --- | --- |
| Three-tier | Large campus | More devices to manage |
| Two-tier | Small or medium sites | The core is also policy, so it is busy |
| Spine-leaf | Data centers | Needs many cables and identical paths |

!exam: Spine switches never connect to each other, and leaves never connect to each other. If a question shows leaf-to-leaf links, it is not spine-leaf.
`, quiz: [
        { q: "In a spine-leaf design, what connects to each leaf switch?", c: ["Only one spine", "Every spine switch", "Other leaf switches", "The internet edge only"], a: 1, why: "Every leaf links to every spine, which gives equal-cost paths between any two leaves." },
        { q: "A single school building with one main closet and five IDFs usually uses which design?", c: ["Spine-leaf", "Two-tier collapsed core", "Full mesh", "Three-tier"], a: 1, why: "A collapsed core keeps cost and complexity down at that size." }
      ] },
      "ccna-cabling": { title: "Cabling, interfaces and their errors", mins: 7, domain: D1, body: `
## Copper and fiber
| Medium | Typical reach | Notes |
| --- | --- | --- |
| Cat 6 copper | 100 m | 1 Gbps, 10 Gbps up to 55 m |
| Cat 6A copper | 100 m | 10 Gbps for the full 100 m |
| Multimode fiber | Hundreds of meters | Cheaper optics, inside buildings |
| Single-mode fiber | Kilometers | Between buildings and sites |

Modern switch ports use auto-MDIX, so straight-through versus crossover rarely matters now, but the exam still asks: crossover connects like devices (switch to switch) on old gear.

## Speed and duplex
Both ends should autonegotiate. If one side is hard-coded to 100/full and the other is left on auto, the auto side detects the speed but falls back to **half duplex**. That is a duplex mismatch: the link works, slowly, and the counters show the damage.

[[try:duplex]]

## Reading interface errors
| Counter | Usually means |
| --- | --- |
| CRC, input errors | Bad cable, connector, or electrical noise |
| Late collisions | Duplex mismatch |
| Runts and giants | Frames below 64 bytes or above the maximum, often a NIC or MTU problem |
| Output drops | The interface is congested |

!work: A classroom PC that is "slow only on big downloads" is often a duplex mismatch on the jack. Check {{show interfaces}} for late collisions on that switch port.
`, tries: {
        duplex: { goal: "Look at Gi0/0/0 on R1 with show interfaces, then set it back to speed auto and duplex auto.", devices: (L) => K.routerPc(L, { r1: ["interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "speed 100", "duplex full", "no shutdown"] }), check: (c) => { const i = K.ifc(c.lab, "R1", "Gi0/0/0"); return i.speed === "auto" && i.duplex === "auto"; }, hint: "Enter interface configuration with {{interface g0/0/0}}, then {{speed auto}} and {{duplex auto}}. You need {{enable}} and {{configure terminal}} first.", solution: ["enable", "show interfaces g0/0/0", "configure terminal", "interface g0/0/0", "speed auto", "duplex auto", "end"] }
      }, quiz: [
        { q: "A switch port shows a rising count of late collisions. What is the most likely cause?", c: ["A bad cable", "A duplex mismatch", "Too many VLANs", "STP blocking"], a: 1, why: "Late collisions happen when one side runs half duplex while the other runs full." },
        { q: "Which medium connects two buildings 2 km apart?", c: ["Cat 6A", "Multimode fiber", "Single-mode fiber", "Cat 5e"], a: 2, why: "Copper stops at 100 m, and multimode is a building-scale medium. Single-mode reaches kilometers." }
      ] },
      "ccna-models": { title: "The OSI and TCP/IP models", mins: 6, domain: D1, body: `
Models give everyone the same words for where a problem lives.

| OSI layer | Name | Data unit | Examples |
| --- | --- | --- | --- |
| 7 | Application | Data | HTTP, DNS, SSH |
| 6 | Presentation | Data | TLS encryption, encoding |
| 5 | Session | Data | Session setup and teardown |
| 4 | Transport | Segment | TCP, UDP, port numbers |
| 3 | Network | Packet | IPv4, IPv6, routers |
| 2 | Data link | Frame | Ethernet, 802.11, MAC addresses, switches |
| 1 | Physical | Bits | Cables, optics, radio |

The TCP/IP model folds 5, 6 and 7 into one Application layer, and 1 and 2 into Link (some books keep Physical separate).

## Encapsulation
On the way down, each layer wraps the data from the layer above: data, then a TCP segment, then an IP packet, then an Ethernet frame. The receiving side removes the wrappers in reverse order.

!tip: Troubleshoot bottom up. Lights and cable (1), then the switch port and VLAN (2), then the IP address and gateway (3), then the application. Most help desk tickets end at layer 3.
`, quiz: [
        { q: "A switch makes forwarding decisions at which OSI layer?", c: ["Layer 1", "Layer 2", "Layer 3", "Layer 4"], a: 1, why: "A layer 2 switch reads destination MAC addresses in frames." },
        { q: "What is the data unit at the transport layer called?", c: ["Frame", "Packet", "Segment", "Bit"], a: 2, why: "Transport is segments (TCP) or datagrams (UDP), network is packets, data link is frames." }
      ] },
      "ccna-tcpudp": { title: "TCP, UDP and port numbers", mins: 6, domain: D1, body: `
| | TCP | UDP |
| --- | --- | --- |
| Connection | Three-way handshake (SYN, SYN-ACK, ACK) | None |
| Reliability | Acknowledgments and retransmission | None |
| Order | Sequence numbers | Not guaranteed |
| Flow control | Windowing | None |
| Used for | Web, SSH, file transfer, email | DNS lookups, DHCP, voice, video, SNMP, syslog |

## Ports worth memorizing
| Port | Protocol | Port | Protocol |
| --- | --- | --- | --- |
| 20, 21 | FTP | 69 | TFTP (UDP) |
| 22 | SSH and SCP | 80 | HTTP |
| 23 | Telnet | 123 | NTP (UDP) |
| 25 | SMTP | 161, 162 | SNMP and traps (UDP) |
| 53 | DNS (UDP, and TCP for zone transfers) | 443 | HTTPS |
| 67, 68 | DHCP server and client (UDP) | 514 | Syslog (UDP) |

!exam: Voice and video use UDP because a late retransmitted packet is worse than a lost one. Expect at least one question that hinges on this.

[[try:ports]]
`, tries: {
        ports: { goal: "From the Linux host, test which TCP ports are open on the server at 10.0.0.5. Use nc or nmap.", devices: (L) => { K.ios(L, "SW1", "switch", 220, 70); K.linux(L, "AUTO", 110, 210, { ip: "10.0.0.20", mask: "255.255.255.0" }); K.server(L, "SRV1", 330, 210, { ip: "10.0.0.5", mask: "255.255.255.0" }, { cfg: { services: { tcp: [22, 53, 443], udp: [53] } } }); K.link(L, "SW1", G("1/0/1"), "AUTO"); K.link(L, "SW1", G("1/0/2"), "SRV1"); return { start: "AUTO", devices: ["AUTO"] }; }, check: (c) => K.ran(c, /^(nc|nmap)\b.*10\.0\.0\.5/), hint: "Try {{nc -zv 10.0.0.5 443}} or {{nmap -p 22,23,80,443 10.0.0.5}}.", solution: ["nmap -p 22,23,80,443 10.0.0.5"] }
      }, quiz: [
        { q: "Which protocol uses UDP port 123?", c: ["SNMP", "NTP", "TFTP", "Syslog"], a: 1, why: "NTP is UDP 123. SNMP is 161 and 162, TFTP 69, syslog 514." },
        { q: "What is the correct order of the TCP three-way handshake?", c: ["ACK, SYN, SYN-ACK", "SYN, ACK, SYN-ACK", "SYN, SYN-ACK, ACK", "SYN-ACK, SYN, ACK"], a: 2, why: "The client sends SYN, the server answers SYN-ACK, the client confirms with ACK." }
      ] },
      "ccna-ethernet": { title: "Ethernet frames and MAC learning", mins: 6, domain: D1, body: `
A MAC address is 48 bits, written as 12 hex digits. The first 24 bits are the vendor's OUI. Cisco writes them as {{0011.2233.4455}}, Windows as {{00-11-22-33-44-55}}, Linux as {{00:11:22:33:44:55}}.

## How a switch learns
1. A frame arrives. The switch records the **source** MAC and the port it came in on.
2. It looks up the **destination** MAC.
3. Known destination: send it out that one port (forward). Unknown destination, broadcast or most multicast: send it out every port in the VLAN except the one it came in on (flood).
4. Entries age out after 300 seconds of silence.

Broadcasts ({{ffff.ffff.ffff}}) stay inside one VLAN. A VLAN is a broadcast domain, and every switch port is its own collision domain.

[[try:mac]]

!exam: The switch learns from the source address and forwards by the destination address. A question that reverses them is testing exactly this.
`, tries: {
        mac: { goal: "Make PC1 ping PC2 through SW1, then look at the MAC address table on SW1.", devices: (L) => K.switchPcs(L, { start: "PC1" }), check: (c) => K.ran(c, /^show mac address-table/, "SW1") && K.ran(c, /ping/i, "PC1"), hint: "On PC1 run {{ping 10.0.10.12}}. Then switch to SW1 and run {{show mac address-table}}.", solution: ["ping 10.0.10.12", "(SW1) show mac address-table"] }
      }, quiz: [
        { q: "A switch receives a frame for a MAC address that is not in its table. What does it do?", c: ["Drops it", "Floods it out every port in that VLAN except the incoming one", "Sends it to the router", "Sends it back"], a: 1, why: "Unknown unicast is flooded within the VLAN, and the reply teaches the switch where that MAC lives." },
        { q: "Which part of a frame does a switch use to build its MAC address table?", c: ["Destination MAC", "Source MAC", "Destination IP", "EtherType"], a: 1, why: "It learns where each source lives so it can later forward frames sent to that address." }
      ] },
      "ccna-ipv4": { title: "IPv4 addresses and private ranges", mins: 6, domain: D1, body: `
An IPv4 address is 32 bits in four octets. The mask (or prefix length) says how many bits are the network part.

## Private ranges (RFC 1918)
| Range | Prefix | Typical use |
| --- | --- | --- |
| 10.0.0.0 to 10.255.255.255 | 10.0.0.0/8 | Enterprises and districts |
| 172.16.0.0 to 172.31.255.255 | 172.16.0.0/12 | Often VPNs and labs |
| 192.168.0.0 to 192.168.255.255 | 192.168.0.0/16 | Homes and small offices |

Private addresses are not routed on the internet, so NAT translates them at the edge.

## Other addresses you should recognize
- {{127.0.0.0/8}}: loopback, the device talking to itself.
- {{169.254.0.0/16}}: APIPA, which a Windows client gives itself when DHCP does not answer. Seeing it means "DHCP failed", not "the network is down".
- {{100.64.0.0/10}}: carrier-grade NAT space at ISPs.
- Classes A, B and C are history, but the exam still uses the first-octet ranges: A is 1 to 126, B is 128 to 191, C is 192 to 223.

!work: A student laptop with a 169.254 address on a working jack points at DHCP: the scope may be full, or snooping may be dropping the offer.
`, quiz: [
        { q: "Which address is private?", c: ["172.32.10.5", "172.20.10.5", "192.169.1.1", "11.0.0.1"], a: 1, why: "172.16.0.0/12 covers 172.16 through 172.31, so 172.20 is private and 172.32 is not." },
        { q: "A Windows PC shows 169.254.33.7. What does that tell you?", c: ["It has a static address", "It could not reach a DHCP server", "It is on the guest VLAN", "Its DNS is wrong"], a: 1, why: "APIPA is self-assigned after DHCP fails." }
      ] },
      "ccna-subnetting": { title: "Subnetting step by step", mins: 9, domain: D1, body: `
You will subnet on almost every page of the exam. Do it the same way every time.

## The method
1. Find the **interesting octet**: the one where the mask is not 255 or 0.
2. **Block size** = 256 minus the mask value in that octet.
3. Subnets start at multiples of the block size. The broadcast is one less than the next subnet.
4. Usable hosts = 2 to the power of host bits, minus 2.

## Example: 10.4.37.200/27
- /27 is 255.255.255.**224**. Block size 256 minus 224 = **32**.
- Multiples of 32: 0, 32, 64 ... 192, 224. The address 200 falls in the **192** block.
- Network 10.4.37.192, broadcast 10.4.37.223, usable .193 to .222, 30 hosts.

| Prefix | Mask | Block | Hosts |
| --- | --- | --- | --- |
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | .128 | 128 | 126 |
| /26 | .192 | 64 | 62 |
| /27 | .224 | 32 | 30 |
| /28 | .240 | 16 | 14 |
| /29 | .248 | 8 | 6 |
| /30 | .252 | 4 | 2 |

/31 has no network or broadcast address and is used on point-to-point links (RFC 3021). /32 is a single host, as on a loopback.

[[try:mask]]

!tip: The [subnetting sprint](#sprint) drills exactly this. Ten a day for two weeks makes it automatic.
`, tries: {
        mask: { goal: "PC1 is 192.168.1.10 and must reach R1. Give R1's Gi0/0/0 the first usable address of the /26 that contains PC1, and bring it up.", devices: (L) => K.routerPc(L, { pc: { ip: "192.168.1.10", mask: "255.255.255.192", gw: "192.168.1.1" } }), check: (c) => K.ifIp(c.lab, "R1", "Gi0/0/0", "192.168.1.1", "255.255.255.192") && K.ping(c.lab, "PC1", "192.168.1.1"), hint: "A /26 mask is 255.255.255.192. The block containing .10 starts at .0, so the first usable address is .1.", solution: ["enable", "configure terminal", "interface g0/0/0", "ip address 192.168.1.1 255.255.255.192", "no shutdown", "end"] }
      }, quiz: [
        { q: "What is the broadcast address of 172.16.5.70/26?", c: ["172.16.5.63", "172.16.5.127", "172.16.5.95", "172.16.5.255"], a: 1, why: "Block size 64: subnets at 0, 64, 128. .70 is in the 64 block, so the broadcast is .127." },
        { q: "Which prefix gives at least 50 usable hosts with the least waste?", c: ["/25", "/26", "/27", "/28"], a: 1, why: "/26 gives 62 hosts. /27 gives only 30." }
      ] },
      "ccna-hostip": { title: "Verify IP settings on any host", mins: 6, domain: D1, body: `
The exam asks you to verify IP parameters on Windows, macOS and Linux. The commands differ; the four things you check do not: **address, mask, gateway, DNS**.

| Task | Windows | Linux | macOS |
| --- | --- | --- | --- |
| Address and mask | {{ipconfig}} | {{ip a}} | {{ifconfig en0}} or {{ipconfig getifaddr en0}} |
| Everything, including DNS and DHCP server | {{ipconfig /all}} | {{nmcli dev show}}, {{resolvectl status}} | {{networksetup -getinfo Wi-Fi}} |
| Default gateway | {{ipconfig}} or {{route print}} | {{ip route}} | {{netstat -rn}} |
| Renew DHCP | {{ipconfig /renew}} | {{sudo dhclient}} | Turn the interface off and on |

[[try:host]]

!tip: If ping by IP works and ping by name fails, stop looking at the network. It is DNS.
`, tries: {
        host: { goal: "PC1 cannot reach anything outside its subnet. Find out why with ipconfig, then fix its default gateway to 10.0.10.1.", devices: (L) => { const r = K.routerSwitch(L, { r1: ["interface g0/0/1", "ip address 10.0.10.1 255.255.255.0", "no shutdown"], pc1: { ip: "10.0.10.10", mask: "255.255.255.0", gw: "10.0.10.254" } }); r.start = "PC1"; r.devices = ["PC1"]; return r; }, check: (c) => c.dev("PC1").cfg.nics[0].gw === K.p("10.0.10.1"), hint: "In PowerShell remove the wrong gateway with {{Remove-NetRoute -InterfaceAlias Ethernet -DestinationPrefix 0.0.0.0/0 -Confirm:$false}}, then {{New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.0.10.10 -PrefixLength 24 -DefaultGateway 10.0.10.1}} after removing the old address with {{Remove-NetIPAddress -InterfaceAlias Ethernet -Confirm:$false}}.", solution: ["ipconfig", "Remove-NetIPAddress -InterfaceAlias Ethernet -Confirm:$false", "New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.0.10.10 -PrefixLength 24 -DefaultGateway 10.0.10.1", "ping 10.0.10.1"] }
      }, quiz: [
        { q: "Which Linux command shows the default gateway?", c: ["ip a", "ip route", "ip link", "nmcli general"], a: 1, why: "{{ip route}} lists the routing table, including the default route." },
        { q: "Ping 8.8.8.8 works but ping www.example.org fails. Where is the problem?", c: ["The default gateway", "The cable", "DNS", "The subnet mask"], a: 2, why: "IP connectivity is fine; only name resolution is failing." }
      ] },
      "ccna-ipv6": { title: "IPv6 addresses and types", mins: 7, domain: D1, body: `
An IPv6 address is 128 bits written as eight groups of four hex digits.

## Shortening rules
1. Drop leading zeros in any group: {{2001:0db8:0000:0042::}} becomes {{2001:db8:0:42::}}.
2. Replace **one** run of all-zero groups with {{::}}. Only once per address, or it becomes ambiguous.

## Types you must know
| Type | Prefix | Purpose |
| --- | --- | --- |
| Global unicast | 2000::/3 | Routable on the internet |
| Unique local | fc00::/7 (fd00::/8 in practice) | Private, like RFC 1918 |
| Link-local | fe80::/10 | Every IPv6 interface has one; used for neighbor discovery and as the next hop |
| Multicast | ff00::/8 | ff02::1 all nodes, ff02::2 all routers |
| Anycast | Any unicast | Same address on many devices; the nearest answers |
| Loopback | ::1 | The device itself |

There is no broadcast in IPv6.

## EUI-64
A host can build its interface ID from its MAC: split the MAC in half, insert {{fffe}} in the middle, and flip the seventh bit. MAC {{0011.2233.4455}} becomes {{0211:22ff:fe33:4455}}.

!exam: SLAAC needs a /64 prefix. A router advertisement tells hosts the prefix, and they build the rest themselves.
`, quiz: [
        { q: "Which is the correct compression of 2001:0db8:0000:0000:0000:00ff:0000:0001?", c: ["2001:db8::ff::1", "2001:db8::ff:0:1", "2001:db8:0:0:0:ff::1", "2001:db8::ff:1"], a: 1, why: "Only one {{::}} is allowed. Compress the longest run of zeros (three groups) and drop leading zeros elsewhere." },
        { q: "Which prefix identifies link-local addresses?", c: ["fc00::/7", "fe80::/10", "ff00::/8", "2000::/3"], a: 1, why: "fe80::/10 is link-local; fc00::/7 is unique local; ff00::/8 is multicast." }
      ] },
      "ccna-ipv6-config": { title: "Configure IPv6 on a router", mins: 7, domain: D1, body: `
Two commands make a Cisco router an IPv6 router:

~~~
R1(config)# ipv6 unicast-routing
R1(config)# interface g0/0/0
R1(config-if)# ipv6 address 2001:db8:acad:1::1/64
~~~

Without {{ipv6 unicast-routing}} the router has addresses but will not route IPv6 or send router advertisements, so SLAAC clients never learn a prefix.

| Command | What it does |
| --- | --- |
| {{ipv6 address 2001:db8:1::1/64}} | Static global address |
| {{ipv6 address 2001:db8:1::/64 eui-64}} | Interface ID from the MAC |
| {{ipv6 address fe80::1 link-local}} | A readable link-local, handy as a gateway |
| {{ipv6 enable}} | Link-local only |
| {{show ipv6 interface brief}} | Verify |
| {{ipv6 route ::/0 2001:db8:ff::1}} | IPv6 default route |

[[try:v6]]
`, tries: {
        v6: { goal: "Turn on IPv6 routing on R1 and give Gi0/0/0 the address 2001:db8:acad:1::1/64.", devices: (L) => K.routerPc(L, { r1: ["interface g0/0/0", "no shutdown"] }), check: (c) => { const C = c.dev("R1").cfg; const i = C.ifs[G("0/0/0")]; return C.ipv6Routing && (i.ip6 || []).some((a) => CL.net.v6.str(a.addr).toLowerCase() === "2001:db8:acad:1::1" && a.len === 64); }, hint: "{{ipv6 unicast-routing}} in global configuration, then {{ipv6 address 2001:db8:acad:1::1/64}} under the interface.", solution: ["enable", "configure terminal", "ipv6 unicast-routing", "interface g0/0/0", "ipv6 address 2001:db8:acad:1::1/64", "end", "show ipv6 interface brief"] }
      }, quiz: [
        { q: "IPv6 clients on a segment get link-local addresses but no global address from SLAAC. The router has a global address on that interface. What is missing?", c: ["ipv6 enable", "ipv6 unicast-routing", "A DHCPv6 pool", "An IPv6 ACL"], a: 1, why: "Without {{ipv6 unicast-routing}} the router does not send router advertisements, so clients never learn the prefix." }
      ] },
      "ccna-vlans": { title: "VLANs: one switch, many networks", mins: 7, domain: D2, body: `
A VLAN splits a switch into separate broadcast domains. Staff, students, phones and printers can share hardware without sharing broadcasts or, with ACLs, access.

~~~
SW1(config)# vlan 10
SW1(config-vlan)# name STAFF
SW1(config)# interface g1/0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
~~~

- Every port starts in VLAN 1. Leave VLAN 1 unused for anything that matters.
- {{switchport mode access}} stops the port from negotiating a trunk with whatever is plugged in.
- A **voice VLAN** lets one port carry a phone (tagged) and the PC behind it (untagged): {{switchport voice vlan 110}}.

## Verify
- {{show vlan brief}}: VLANs and their access ports.
- {{show interfaces g1/0/1 switchport}}: the port's mode and VLAN.

[[try:vlan]]

!exam: If you assign a port to a VLAN that does not exist yet, IOS creates it with a default name. The exam likes to ask what {{show vlan brief}} then shows.
`, tries: {
        vlan: { goal: "Create VLAN 10 named STAFF and put Gi1/0/1 in it as an access port.", devices: (L) => K.switchPcs(L), check: (c) => K.vlan(c.lab, "SW1", 10, "STAFF") && K.access(c.lab, "SW1", "Gi1/0/1", 10), hint: "{{vlan 10}}, {{name STAFF}}, then {{interface g1/0/1}}, {{switchport mode access}}, {{switchport access vlan 10}}.", solution: ["enable", "configure terminal", "vlan 10", "name STAFF", "interface g1/0/1", "switchport mode access", "switchport access vlan 10", "end", "show vlan brief"] }
      }, quiz: [
        { q: "PC1 is in VLAN 10 and PC2 in VLAN 20 on the same switch. With no router, can they ping each other?", c: ["Yes, they share a switch", "No, each VLAN is a separate network and needs routing", "Only if both use the same gateway", "Only with a trunk"], a: 1, why: "VLANs are separate broadcast domains. Moving between them needs a router or a layer 3 switch." },
        { q: "Which command stops an access port from forming a trunk with a connected device?", c: ["switchport nonegotiate", "switchport mode access", "spanning-tree portfast", "no cdp enable"], a: 1, why: "Static access mode means the port never becomes a trunk." }
      ] },
      "ccna-trunks": { title: "Trunks and 802.1Q tags", mins: 7, domain: D2, body: `
A trunk carries many VLANs on one link by adding a 4-byte 802.1Q tag with the VLAN ID to each frame.

~~~
SW1(config)# interface g1/1/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport trunk native vlan 99
~~~

## Dynamic Trunking Protocol
| Local mode | Peer: trunk | Peer: desirable | Peer: auto | Peer: access |
| --- | --- | --- | --- | --- |
| trunk | Trunk | Trunk | Trunk | Mismatch |
| dynamic desirable | Trunk | Trunk | Trunk | Access |
| dynamic auto | Trunk | Trunk | **Access** | Access |

Two ports left on dynamic auto never form a trunk. Set trunks explicitly and add {{switchport nonegotiate}} to stop DTP entirely.

## Native VLAN
Frames in the native VLAN cross untagged. Both ends must agree, or traffic leaks between VLANs and CDP logs a native VLAN mismatch. Use an unused VLAN as the native VLAN.

[[try:trunk]]
`, tries: {
        trunk: { goal: "Make Gi1/1/1 a trunk on both switches so VLAN 10 works across them. PC1 and PC2 are already in VLAN 10.", devices: (L) => K.twoSwitches(L, { sw1: ["vlan 10", "interface g1/0/1", "switchport mode access", "switchport access vlan 10"], sw2: ["vlan 10", "interface g1/0/1", "switchport mode access", "switchport access vlan 10"] }), check: (c) => K.trunk(c.lab, "SW1", "Gi1/1/1") && K.ping(c.lab, "PC1", "10.0.10.12"), hint: "On each switch: {{interface g1/1/1}} then {{switchport mode trunk}}. Check with {{show interfaces trunk}}.", solution: ["(SW1) enable", "configure terminal", "interface g1/1/1", "switchport mode trunk", "end", "(SW2) the same four commands"] }
      }, quiz: [
        { q: "Two switches connect with both ports set to dynamic auto. What happens?", c: ["They form a trunk", "The link stays an access link", "The ports err-disable", "STP blocks the link"], a: 1, why: "Auto only answers DTP; it never asks. Two auto ports both wait, so the link stays access." },
        { q: "What is true about the native VLAN on an 802.1Q trunk?", c: ["Its frames are tagged twice", "Its frames are sent untagged", "It must be VLAN 1", "It carries only CDP"], a: 1, why: "Native VLAN traffic is untagged, which is why both ends must agree." }
      ] },
      "ccna-roas": { title: "Routing between VLANs", mins: 8, domain: D2, body: `
Each VLAN is its own subnet, so traffic between VLANs needs a router. Two common designs:

## Router on a stick
One router interface, trunked to the switch, with a subinterface per VLAN:
~~~
R1(config)# interface g0/0/1
R1(config-if)# no shutdown
R1(config)# interface g0/0/1.10
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 10.0.10.1 255.255.255.0
~~~
The switch port facing the router must be a trunk. Cheap, but every inter-VLAN packet crosses that one link twice.

## Switched virtual interfaces on a layer 3 switch
~~~
SW1(config)# ip routing
SW1(config)# interface vlan 10
SW1(config-if)# ip address 10.0.10.1 255.255.255.0
~~~
Routing happens in switch hardware. This is the normal design in a school's core switch. An SVI only comes up when the VLAN exists and at least one port in it is up.

!exam: Forgetting {{ip routing}} on a layer 3 switch is a classic distractor. The SVIs come up and answer pings, but nothing routes between them.

!work: "Students cannot print to the office copier" is often an inter-VLAN routing or ACL question, not a printer question.
`, quiz: [
        { q: "On a router-on-a-stick design, what must the switch port toward the router be?", c: ["An access port in VLAN 1", "A trunk", "A routed port", "An EtherChannel"], a: 1, why: "The router's subinterfaces expect tagged frames for each VLAN, so the link must be a trunk." },
        { q: "A layer 3 switch has SVIs for VLANs 10 and 20 that are up, but hosts cannot reach each other across VLANs. What is likely missing?", c: ["ip routing", "A trunk", "spanning-tree portfast", "ip helper-address"], a: 0, why: "Without {{ip routing}} the switch does not route between its SVIs." }
      ] },
      "ccna-stp": { title: "Spanning tree: why loops are fatal", mins: 8, domain: D2, body: `
Ethernet frames have no time-to-live. A loop between switches lets broadcasts circle forever, saturating links and corrupting MAC tables. Spanning Tree Protocol blocks redundant paths until they are needed.

## The election
1. **Root bridge:** lowest bridge ID (priority, then MAC). Default priority 32768 plus the VLAN number.
2. **Root port** on every other switch: lowest cost path to the root.
3. **Designated port** on every segment: the side closer to the root.
4. Everything else is **blocked** (alternate).

| Speed | Cost (short method) |
| --- | --- |
| 10 Gbps | 2 |
| 1 Gbps | 4 |
| 100 Mbps | 19 |

## Rapid PVST+
Cisco's default today. One Rapid STP instance per VLAN, converging in seconds instead of 30 to 50. Port roles add **alternate** (a backup root port) and **backup**.

Pick your root on purpose: {{spanning-tree vlan 10 priority 4096}} or {{spanning-tree vlan 10 root primary}}. Otherwise the oldest switch with the lowest MAC may win.

[[try:root]]
`, tries: {
        root: { goal: "Make SW1 the root bridge for VLAN 1 by setting its priority to 4096. Verify with show spanning-tree.", devices: (L) => K.twoSwitches(L, { pair: true }), check: (c) => (c.dev("SW1").cfg.stp.prio[1] || 32768) <= 4096, hint: "{{spanning-tree vlan 1 priority 4096}} in global configuration on SW1.", solution: ["enable", "configure terminal", "spanning-tree vlan 1 priority 4096", "end", "show spanning-tree vlan 1"] }
      }, quiz: [
        { q: "Which switch becomes the root bridge?", c: ["The one with the highest priority", "The one with the lowest bridge ID", "The one with the most ports", "The newest one"], a: 1, why: "Lowest bridge ID wins: priority first, then the lowest MAC as a tiebreaker." },
        { q: "What is the default STP mode on current Cisco Catalyst switches?", c: ["PVST+", "Rapid PVST+", "MST", "802.1D"], a: 1, why: "Rapid PVST+ is the default." }
      ] },
      "ccna-portfast": { title: "PortFast, BPDU Guard and friends", mins: 6, domain: D2, body: `
A normal port waits through STP states before forwarding. That delay breaks DHCP and PXE boots on PCs. **PortFast** skips the wait on ports that face end devices.

~~~
SW1(config)# interface range g1/0/1 - 24
SW1(config-if-range)# spanning-tree portfast
SW1(config-if-range)# spanning-tree bpduguard enable
~~~

**BPDU Guard** err-disables the port the moment it hears a BPDU, which means someone plugged a switch into a classroom jack. Recover with {{shutdown}} then {{no shutdown}}, or {{errdisable recovery cause bpduguard}}.

| Feature | Protects against |
| --- | --- |
| PortFast | Slow startup on edge ports |
| BPDU Guard | Rogue switches on edge ports |
| Root Guard | A downstream switch trying to become root |
| Loop Guard | A one-way link that would otherwise unblock |

Globally: {{spanning-tree portfast default}} and {{spanning-tree portfast bpduguard default}} apply to every access port.

[[try:guard]]

!work: The err-disabled classroom port after a teacher brings in a little desk switch is BPDU Guard doing its job. Remove the switch, then bounce the port.
`, tries: {
        guard: { goal: "Enable PortFast and BPDU Guard on Gi1/0/1 and Gi1/0/2.", devices: (L) => K.switchPcs(L), check: (c) => ["Gi1/0/1", "Gi1/0/2"].every((n) => { const i = K.ifc(c.lab, "SW1", n); return i.pf && i.bpduguard === true; }), hint: "{{interface range g1/0/1 - 2}}, {{spanning-tree portfast}}, {{spanning-tree bpduguard enable}}.", solution: ["enable", "configure terminal", "interface range g1/0/1 - 2", "spanning-tree portfast", "spanning-tree bpduguard enable", "end"] }
      }, quiz: [
        { q: "A user plugs a small switch into a wall jack and the port goes err-disabled. Which feature did that?", c: ["PortFast", "BPDU Guard", "Root Guard", "Port security"], a: 1, why: "BPDU Guard shuts an edge port when it receives a BPDU." }
      ] },
      "ccna-etherchannel": { title: "EtherChannel: bundle the uplinks", mins: 7, domain: D2, body: `
Two links between switches would normally have one blocked by STP. EtherChannel bundles them into one logical link, so both carry traffic and STP sees a single port.

## Protocols and modes
| Protocol | Modes that form a channel |
| --- | --- |
| LACP (802.3ad, open standard) | active with active, active with passive |
| PAgP (Cisco) | desirable with desirable, desirable with auto |
| Static | on with on only |

passive with passive, or auto with auto, never forms a bundle.

~~~
SW1(config)# interface range g1/1/1 - 2
SW1(config-if-range)# channel-group 1 mode active
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk
~~~

Member ports must match: speed, duplex, mode, allowed and native VLANs. A mismatch suspends the port ({{(s)}} in {{show etherchannel summary}}).

!exam: Read {{show etherchannel summary}} flags: P bundled, s suspended, D down, SU means a layer 2 channel in use, RU a layer 3 one.
`, quiz: [
        { q: "One switch uses LACP passive. What must the other side use to form a channel?", c: ["passive", "active", "on", "desirable"], a: 1, why: "Passive only answers; one side must be active." },
        { q: "Why does an EtherChannel help with STP?", c: ["It disables STP", "STP treats the bundle as one link, so nothing in it is blocked", "It makes the switch the root", "It speeds up BPDUs"], a: 1, why: "The port-channel is one logical interface to STP." }
      ] },
      "ccna-cdp-lldp": { title: "CDP and LLDP: who is on the other end", mins: 5, domain: D2, body: `
Discovery protocols tell you what is connected to each port without walking to the closet.

| | CDP | LLDP |
| --- | --- | --- |
| Vendor | Cisco only | Open standard (802.1AB) |
| Default on Cisco | On | Off |
| Enable globally | {{cdp run}} | {{lldp run}} |
| See neighbors | {{show cdp neighbors}} | {{show lldp neighbors}} |
| Full details | {{show cdp neighbors detail}} | {{show lldp neighbors detail}} |

The detail views show the neighbor's IP address, model and software version, which is gold for documentation and equally useful to an attacker. Turn them off on ports that face the outside: {{no cdp enable}} on the interface.

[[try:cdp]]
`, tries: {
        cdp: { goal: "Find out which port on SW2 connects to SW1, using a discovery protocol on SW1.", devices: (L) => K.twoSwitches(L), check: (c) => K.ran(c, /^show (cdp|lldp) neighbors/, "SW1"), hint: "{{show cdp neighbors}} on SW1. The Port ID column is the port on the far switch.", solution: ["show cdp neighbors", "show cdp neighbors detail"] }
      }, quiz: [
        { q: "You need neighbor discovery between a Cisco switch and a non-Cisco phone. What do you use?", c: ["CDP", "LLDP", "STP", "DTP"], a: 1, why: "LLDP is the vendor-neutral standard." }
      ] },
      "ccna-wireless": { title: "Wireless fundamentals", mins: 8, domain: D2, body: `
## Bands and channels
| Band | Non-overlapping channels | Trade-off |
| --- | --- | --- |
| 2.4 GHz | 3 (1, 6, 11) | Longer range, crowded, slow |
| 5 GHz | About 25 | Faster, shorter range |
| 6 GHz (Wi-Fi 6E and 7) | Up to 59 at 20 MHz | Fastest, shortest range, newer clients only |

## Terms
- **SSID:** the network name. **BSSID:** the AP radio's MAC. An **ESS** is many APs sharing one SSID so clients roam.
- **RSSI** measures received signal strength (closer to 0 dBm is stronger); **SNR** is signal minus noise.
- Wider channels (40, 80, 160 MHz) are faster but leave fewer non-overlapping channels.

## Security
| Standard | Encryption | Notes |
| --- | --- | --- |
| WPA2-Personal | AES-CCMP | One shared passphrase |
| WPA2-Enterprise | AES-CCMP | 802.1X with RADIUS, a login per user |
| WPA3-Personal | AES with SAE | Resists offline password guessing |
| WPA3-Enterprise | 192-bit mode available | Strongest |

!work: Student Chromebooks on WPA2 or WPA3-Enterprise with 802.1X mean a leaked password affects one account, not the whole building.
`, quiz: [
        { q: "Which 2.4 GHz channels do not overlap?", c: ["1, 5, 9", "1, 6, 11", "2, 7, 12", "1, 4, 8"], a: 1, why: "In North America the three non-overlapping 2.4 GHz channels are 1, 6 and 11." },
        { q: "What does WPA3-Personal use instead of the WPA2 four-way PSK exchange?", c: ["TKIP", "SAE", "WEP", "LEAP"], a: 1, why: "Simultaneous Authentication of Equals makes offline dictionary attacks against a captured handshake impractical." }
      ] },
      "ccna-wlan-arch": { title: "WLAN architectures and controllers", mins: 7, domain: D2, body: `
| Architecture | How it works | Where you see it |
| --- | --- | --- |
| Autonomous | Each AP is configured on its own | Small offices |
| Lightweight with a WLC | APs tunnel to a wireless LAN controller with CAPWAP | Campuses, districts |
| Cloud-managed | APs are managed from a vendor cloud dashboard | Meraki and similar |
| Embedded or mobility express | One AP acts as the controller | Small sites |

## CAPWAP
Lightweight APs build two tunnels to the controller: **control** (UDP 5246) and **data** (UDP 5247). The AP handles real-time work such as beacons and acknowledgments; the controller handles configuration, authentication and roaming. This is called split MAC.

## AP modes
Local (serves clients), FlexConnect (switches traffic locally if the WAN to the controller fails), Monitor, Sniffer, Rogue detector, Bridge.

## Connecting a WLC
Controller ports usually connect to the switch with a LAG (EtherChannel in mode on) and trunks, because every WLAN maps to a VLAN. Management access to the controller is by HTTPS, SSH and console.

!exam: A WLC LAG is static. It does not run LACP or PAgP, so the switch side must use {{channel-group 1 mode on}}.
`, quiz: [
        { q: "Which UDP ports does CAPWAP use?", c: ["5246 control, 5247 data", "1812 and 1813", "161 and 162", "4500 and 500"], a: 0, why: "CAPWAP control is 5246 and data 5247." },
        { q: "A branch AP must keep serving local traffic if its WAN link to the controller fails. Which mode?", c: ["Local", "Monitor", "FlexConnect", "Sniffer"], a: 2, why: "FlexConnect can switch client traffic locally and keep working when the controller is unreachable." }
      ] }
    },
    cards: [
      ["Which device forwards by MAC address?", "A switch (layer 2).", D1], ["PoE, PoE+ and PoE++ maximum power at the port", "15.4 W, 30 W, 90 W (802.3af, at, bt).", D1],
      ["Late collisions on a port usually mean", "A duplex mismatch.", D1], ["CRC errors usually mean", "A bad cable or connector, or interference.", D1],
      ["Copper Ethernet maximum distance", "100 meters.", D1], ["OSI layer of routers and IP", "Layer 3, network.", D1],
      ["TCP handshake", "SYN, SYN-ACK, ACK.", D1], ["Ports: SSH, Telnet, DNS, HTTPS", "22, 23, 53, 443.", D1],
      ["Ports: DHCP, TFTP, NTP, SNMP, syslog", "UDP 67/68, 69, 123, 161/162, 514.", D1], ["MAC address aging time on Cisco switches", "300 seconds.", D1],
      ["RFC 1918 ranges", "10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.", D1], ["169.254.x.x on a Windows client", "APIPA: DHCP did not answer.", D1],
      ["Block size for a /27", "32 (256 minus 224).", D1], ["Usable hosts in a /28", "14.", D1], ["Mask for /26", "255.255.255.192.", D1],
      ["IPv6 link-local prefix", "fe80::/10.", D1], ["IPv6 all-routers multicast", "ff02::2.", D1], ["Command that makes a Cisco router route IPv6", "{{ipv6 unicast-routing}}", D1],
      ["Show access ports per VLAN", "{{show vlan brief}}", D2], ["Show trunks and allowed VLANs", "{{show interfaces trunk}}", D2],
      ["dynamic auto plus dynamic auto", "No trunk: the link stays access.", D2], ["802.1Q tag size", "4 bytes.", D2], ["Native VLAN frames are", "Untagged.", D2],
      ["Root bridge election", "Lowest bridge ID: priority, then MAC.", D2], ["Default STP priority", "32768 (plus the VLAN ID in the extended system ID).", D2],
      ["STP cost of 1 Gbps (short method)", "4.", D2], ["BPDU Guard does what", "Err-disables an edge port that receives a BPDU.", D2],
      ["LACP modes", "active and passive. At least one side active.", D2], ["PAgP modes", "desirable and auto. At least one side desirable.", D2],
      ["CDP versus LLDP", "CDP is Cisco only and on by default; LLDP is the open standard, off by default on Cisco.", D2],
      ["2.4 GHz non-overlapping channels", "1, 6, 11.", D2], ["CAPWAP ports", "UDP 5246 control, 5247 data.", D2], ["WPA3-Personal key exchange", "SAE.", D2]
    ]
  });
})();
