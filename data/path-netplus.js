/* CompTIA Network+ N10-009 learning path. Vendor-neutral, troubleshooting first, with Linux, Windows and Cisco exercises. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D1 = "Networking concepts", D2 = "Network implementation", D3 = "Network operations", D4 = "Network security", D5 = "Network troubleshooting";
  CL.addPath({
    id: "netplus", cert: "netplus", short: "Network+", title: "CompTIA Network+ N10-009", vendor: "CompTIA", color: "red", icon: "network", hours: 60,
    intro: "The vendor-neutral foundation: concepts, implementation, operations and security, with the heaviest weight where the exam puts it, on troubleshooting with real tools.",
    exam: { minutes: 90, count: 90 },
    modules: [
      { id: "np-m1", title: "Networking concepts", domain: D1, summary: "Appliances, ports, media, cloud and modern designs.", items: ["np-appliances", "np-ports", "np-media", "np-cloud", "np-modern"] },
      { id: "np-m2", title: "Network implementation", domain: D2, summary: "Routing, switching, wireless and the physical plant.", items: ["np-routing", "np-switching", "np-wireless", "np-physical", "lab:np-linux-netplan", "lab:np-switch-vlans"] },
      { id: "np-m3", title: "Network operations", domain: D3, summary: "Documentation, monitoring, recovery, services and remote access.", items: ["np-docs", "np-monitoring", "np-dr", "np-services", "np-access", "lab:np-dhcp-dns"] },
      { id: "np-m4", title: "Network security", domain: D4, summary: "Concepts, attacks and defenses.", items: ["np-sec-concepts", "np-attacks", "np-defense", "lab:np-harden-switch"] },
      { id: "np-m5", title: "Network troubleshooting", domain: D5, summary: "The method, the usual causes and the tools.", items: ["np-methodology", "np-cable-issues", "np-service-issues", "np-performance", "np-tools", "lab:np-troubleshoot-client", "lab:np-troubleshoot-path"] }
    ],
    lessons: {
      "np-appliances": { title: "Appliances and what they do", mins: 7, domain: D1, body: `
Network+ starts with the job each box does, often in OSI terms.

| Appliance or function | Layer | Job |
| --- | --- | --- |
| Router | 3 | Moves packets between networks |
| Switch | 2 (or 3) | Moves frames inside a network |
| Firewall | 3 to 7 | Allows or blocks traffic by rule; next-generation firewalls see applications and users |
| IDS and IPS | 3 to 7 | IDS detects and alerts; IPS sits inline and blocks |
| Load balancer | 4 or 7 | Spreads requests across servers and checks their health |
| Proxy | 7 | Makes requests on a client's behalf, filters and caches |
| NAS | Network file storage | File shares (SMB, NFS) over the LAN |
| SAN | Block storage | Disks presented to servers over Fibre Channel or iSCSI |
| Wireless controller and AP | 2 | Manage and serve Wi-Fi |
| Content delivery network | 7 | Caches content close to users |
| VPN concentrator | 3 | Terminates many remote access tunnels |
| QoS and TTL | 3 | Prioritize traffic; limit how far a packet travels |

## Virtual versions
Network functions virtualization (NFV) runs firewalls, routers and load balancers as virtual machines. A virtual switch connects VMs on one host.

!exam: IDS is passive (out of band, alerts). IPS is inline and can drop traffic. If the question says "stop" the attack, it wants IPS.
`, quiz: [
        { q: "Which device spreads web requests across a pool of servers and removes a failed server from the pool?", c: ["Proxy", "Load balancer", "IDS", "NAS"], a: 1, why: "Load balancers distribute traffic and run health checks." },
        { q: "Which storage type presents block-level disks to servers over iSCSI?", c: ["NAS", "SAN", "CDN", "DAS over SMB"], a: 1, why: "A SAN serves blocks; a NAS serves files." }
      ] },
      "np-ports": { title: "Ports and protocols", mins: 8, domain: D1, body: `
Expect several questions that are simply "which port". Learn these in groups.

| Port | Protocol | Port | Protocol |
| --- | --- | --- | --- |
| 20, 21 | FTP | 389 | LDAP |
| 22 | SSH, SFTP, SCP | 443 | HTTPS |
| 23 | Telnet | 445 | SMB |
| 25 | SMTP | 514 | Syslog |
| 53 | DNS | 587 | SMTP submission (TLS) |
| 67, 68 | DHCP | 636 | LDAPS |
| 69 | TFTP | 1433 | Microsoft SQL Server |
| 80 | HTTP | 3389 | RDP |
| 123 | NTP | 5060, 5061 | SIP, SIP over TLS |
| 161, 162 | SNMP and traps | 993, 995 | IMAPS, POP3S |

## IP protocol types
Not every protocol uses ports. ICMP (ping), GRE (tunnels), and ESP and AH (IPsec) are carried directly in IP. TCP is connection oriented; UDP is connectionless.

[[try:ports]]

!tip: Pair each insecure protocol with its secure replacement: Telnet to SSH, FTP to SFTP, HTTP to HTTPS, LDAP to LDAPS, SNMPv2c to SNMPv3.
`, tries: { ports: { goal: "Find which of ports 22, 23, 80, 443 and 3389 are open on the server at 10.0.0.5, using nmap from the Linux host.", devices: (L) => { K.ios(L, "SW1", "switch", 220, 70); K.linux(L, "TECH", 110, 210, { ip: "10.0.0.20", mask: "255.255.255.0" }); K.server(L, "SRV1", 330, 210, { ip: "10.0.0.5", mask: "255.255.255.0" }, { services: { tcp: [22, 443, 3389], udp: [] } }); K.link(L, "SW1", G("1/0/1"), "TECH"); K.link(L, "SW1", G("1/0/2"), "SRV1"); return { start: "TECH", devices: ["TECH"] }; }, check: (c) => K.ran(c, /^nmap\b.*10\.0\.0\.5/), hint: "{{nmap -p 22,23,80,443,3389 10.0.0.5}}", solution: ["nmap -p 22,23,80,443,3389 10.0.0.5"] } },
      quiz: [
        { q: "Which port does RDP use?", c: ["22", "443", "3389", "5060"], a: 2, why: "Remote Desktop Protocol listens on TCP 3389." },
        { q: "Which protocol is the secure replacement for LDAP on port 389?", c: ["LDAPS on 636", "Kerberos on 88", "SMB on 445", "SFTP on 22"], a: 0, why: "LDAP over TLS uses 636." }
      ] },
      "np-media": { title: "Traffic types and transmission media", mins: 8, domain: D1, body: `
## Traffic types
| Type | One to | Example |
| --- | --- | --- |
| Unicast | One | A web request |
| Broadcast | Everyone in the subnet (IPv4 only) | ARP request, DHCP discover |
| Multicast | A subscribed group | Video streaming, OSPF hellos |
| Anycast | The nearest of many | Public DNS resolvers |

## Media
| Medium | Notes |
| --- | --- |
| Copper twisted pair | Cat 5e (1 Gbps), Cat 6 (10 Gbps to 55 m), Cat 6A (10 Gbps to 100 m), Cat 8 (25 to 40 Gbps, 30 m, data centers) |
| Coaxial and twinaxial | Cable internet; twinax direct attach cables between racks |
| Multimode fiber | LEDs or VCSELs, shorter runs, often orange or aqua |
| Single-mode fiber | Lasers, kilometers, usually yellow |
| 802.11 wireless | Unlicensed 2.4, 5 and 6 GHz |
| Cellular | 4G and 5G for backup links and remote sites |
| Satellite | Geostationary (high latency, about 600 ms round trip) and low earth orbit (much lower latency) |

## Connectors and transceivers
RJ45 for copper; LC, SC and ST for fiber (LC is the small one in most modern SFPs). SFP is 1 Gbps, SFP+ 10 Gbps, QSFP+ 40 Gbps, QSFP28 100 Gbps. Both ends of a fiber link need matching optics: same wavelength and fiber type.

!work: A fiber uplink that will not come up after a switch swap is often a mismatched optic, such as a multimode SFP on single-mode fiber.
`, quiz: [
        { q: "Which traffic type does DHCP discover use?", c: ["Unicast", "Multicast", "Broadcast", "Anycast"], a: 2, why: "The client has no address and does not know the server, so it broadcasts." },
        { q: "Which transceiver supports 10 Gbps?", c: ["SFP", "SFP+", "GBIC", "RJ11"], a: 1, why: "SFP+ is the 10 Gbps form factor." }
      ] },
      "np-cloud": { title: "Cloud concepts", mins: 7, domain: D1, body: `
## Service models
| Model | You manage | Provider manages | Example |
| --- | --- | --- | --- |
| IaaS | OS, apps, data | Hardware, virtualization | Virtual machines |
| PaaS | Apps and data | Everything under them | A managed database |
| SaaS | Your data and users | Everything else | Email, office apps |

## Deployment models
Public, private, hybrid (both, connected), and community (shared by organizations with common needs, such as several districts).

## Cloud networking terms
- **VPC:** your private network inside a public cloud, with its own subnets and route tables.
- **Network security groups:** stateful allow rules attached to instances or subnets. **Network security lists** or ACLs: stateless rules on a subnet.
- **Internet gateway** for public traffic, **NAT gateway** so private instances can reach out without being reachable.
- **Connectivity:** site-to-site VPN over the internet, or a direct private link (Direct Connect, ExpressRoute).
- **Elasticity and scalability:** add capacity automatically; **multitenancy:** many customers share the hardware, isolated by software.

!exam: "Users only log in to the application; the provider patches everything" describes SaaS.
`, quiz: [
        { q: "A district rents virtual machines and patches the operating systems itself. Which model is this?", c: ["SaaS", "PaaS", "IaaS", "On-premises"], a: 2, why: "With IaaS you run the OS and up; the provider runs the hardware and hypervisor." },
        { q: "Which cloud component lets private instances reach the internet without being reachable from it?", c: ["Internet gateway", "NAT gateway", "Load balancer", "VPC peering"], a: 1, why: "NAT gateways allow outbound connections only." }
      ] },
      "np-modern": { title: "Modern network environments", mins: 8, domain: D1, body: `
| Term | What it means |
| --- | --- |
| SDN | Control is centralized in a controller; devices forward |
| SD-WAN | Policy-based WAN over many transports (broadband, LTE, MPLS), choosing the best path per application |
| VXLAN | Layer 2 segments carried over a layer 3 network, with a 24-bit ID (16 million segments) |
| Zero trust | Never trust by location; verify every request by identity, device health and policy, with least privilege |
| SASE and SSE | Security delivered from the cloud close to users: secure web gateway, cloud access security broker, zero trust network access, plus SD-WAN for SASE |
| Infrastructure as code | Configuration kept as files, versioned in Git and applied by tools such as Ansible or Terraform |
| IPv6 transition | Dual stack, tunneling (6to4, Teredo), and NAT64 for IPv6-only clients reaching IPv4 servers |

## IP addressing review
Private ranges (10/8, 172.16/12, 192.168/16), APIPA 169.254/16, loopback 127/8. VLSM means different mask lengths in one design, sized to need. CIDR notation replaces the old classes.

[[try:v6]]

!work: Infrastructure as code turns "what changed on the core switch?" into a Git log with a name, a date and a reason.
`, tries: { v6: { goal: "On the Linux host, show the IPv6 link-local address of ens33 and the IPv4 routes.", devices: (L) => { K.ios(L, "SW1", "switch", 220, 70); K.linux(L, "TECH", 220, 210, { ip: "10.0.0.20", mask: "255.255.255.0", gw: "10.0.0.1" }); K.link(L, "SW1", G("1/0/1"), "TECH"); return { start: "TECH", devices: ["TECH"] }; }, check: (c) => K.ran(c, /^ip (-br )?a/) && K.ran(c, /^ip r(oute)?/), hint: "{{ip a}} shows addresses (look for inet6 fe80::), {{ip route}} shows routes.", solution: ["ip a", "ip route"] } },
      quiz: [
        { q: "Which technology picks the best WAN path per application across broadband and LTE links?", c: ["VXLAN", "SD-WAN", "MPLS", "GRE"], a: 1, why: "SD-WAN steers traffic by policy over multiple transports." },
        { q: "What is the core idea of zero trust?", c: ["Trust everything inside the firewall", "Verify every request regardless of network location", "Use only VPNs", "Block all cloud apps"], a: 1, why: "Zero trust removes implicit trust based on location." }
      ] },
      "np-routing": { title: "Routing and addressing services", mins: 8, domain: D2, body: `
## Static versus dynamic
Static routes are simple and predictable; dynamic protocols adapt to failures.

| Protocol | Type | Metric | Used for |
| --- | --- | --- | --- |
| RIP | Distance vector | Hop count (max 15) | Legacy, small networks |
| OSPF | Link state | Cost (bandwidth) | Enterprise interior routing |
| EIGRP | Advanced distance vector | Bandwidth and delay | Cisco networks |
| BGP | Path vector | Path attributes | Between organizations and on the internet |

**Route selection:** longest prefix match, then administrative distance, then metric.

## Related services
- **NAT and PAT** translate private addresses at the edge.
- **First hop redundancy** (HSRP, VRRP) shares a virtual gateway between routers.
- **Subinterfaces** let one router port route for many VLANs (router on a stick).

[[try:route]]
`, tries: { route: { goal: "The Linux server has no default route. Add one through 10.0.0.1 and ping 10.9.9.9 on the far network.", devices: (L) => { K.ios(L, "R1", "router", 300, 70, ["interface g0/0/0", "ip address 10.0.0.1 255.255.255.0", "no shutdown", "interface loopback 9", "ip address 10.9.9.9 255.255.255.255"]); K.linux(L, "SRV", 300, 210, { ip: "10.0.0.30", mask: "255.255.255.0" }, { hostname: "web01" }); K.link(L, "R1", G("0/0/0"), "SRV"); return { start: "SRV", devices: ["SRV"] }; }, check: (c) => c.dev("SRV").cfg.nics[0].gw === K.p("10.0.0.1") && K.ping(c.lab, "SRV", "10.9.9.9"), hint: "{{sudo ip route add default via 10.0.0.1}} (the password is student), then {{ping -c 2 10.9.9.9}}.", solution: ["sudo ip route add default via 10.0.0.1", "student", "ping -c 2 10.9.9.9"] } },
      quiz: [{ q: "Which protocol routes between internet service providers?", c: ["OSPF", "RIP", "BGP", "EIGRP"], a: 2, why: "BGP is the exterior gateway protocol of the internet." }] },
      "np-switching": { title: "Switching features", mins: 8, domain: D2, body: `
| Feature | Why it matters |
| --- | --- |
| VLANs | Separate broadcast domains on shared hardware |
| 802.1Q trunks | Carry many VLANs on one link with tags; the native VLAN is untagged |
| Voice VLAN | Phones tagged in their own VLAN, the PC behind them untagged |
| Spanning tree | Blocks loops; the root bridge has the lowest bridge ID |
| Link aggregation (LACP) | Bundles links for bandwidth and redundancy |
| Speed and duplex | Let both ends autonegotiate; a mismatch causes late collisions |
| MTU and jumbo frames | 1500 bytes standard; 9000 byte jumbo frames for storage networks, which must match end to end |
| Port mirroring (SPAN) | Copies traffic to an analyzer port |
| PoE | 802.3af 15.4 W, 802.3at 30 W, 802.3bt up to 90 W |

[[try:vlan]]

!exam: If storage traffic fails only for large transfers after enabling jumbo frames on servers, look for one switch in the path still at MTU 1500.
`, tries: { vlan: { goal: "PC2 is in the wrong VLAN. Put Gi1/0/2 in VLAN 10 with PC1 so they can ping each other.", devices: (L) => K.switchPcs(L, { sw: ["vlan 10", "name STAFF", "vlan 20", "name STUDENTS", "interface g1/0/1", "switchport mode access", "switchport access vlan 10", "interface g1/0/2", "switchport mode access", "switchport access vlan 20"] }), check: (c) => K.access(c.lab, "SW1", "Gi1/0/2", 10) && K.ping(c.lab, "PC1", "10.0.10.12"), hint: "{{show vlan brief}} shows the problem. Fix it with {{interface g1/0/2}} and {{switchport access vlan 10}}.", solution: ["enable", "show vlan brief", "configure terminal", "interface g1/0/2", "switchport access vlan 10", "end"] } },
      quiz: [{ q: "Which feature copies all traffic from one switch port to another for a packet analyzer?", c: ["Port security", "Port mirroring", "Trunking", "PoE"], a: 1, why: "Port mirroring (SPAN) sends a copy to the analyzer port." }] },
      "np-wireless": { title: "Wireless implementation", mins: 8, domain: D2, body: `
| Standard | Name | Bands | Notes |
| --- | --- | --- | --- |
| 802.11n | Wi-Fi 4 | 2.4 and 5 GHz | MIMO |
| 802.11ac | Wi-Fi 5 | 5 GHz | MU-MIMO downstream |
| 802.11ax | Wi-Fi 6 and 6E | 2.4, 5 and 6 GHz (6E) | OFDMA, better in crowds |
| 802.11be | Wi-Fi 7 | 2.4, 5 and 6 GHz | 320 MHz channels, multi-link operation |

## Design choices
- **Channels:** 1, 6 and 11 on 2.4 GHz. Wider channels on 5 and 6 GHz trade channel count for speed.
- **Antennas:** omnidirectional for coverage in a room; directional (Yagi, patch) for point-to-point links.
- **SSIDs:** each maps to a VLAN. Keep the count low; every SSID adds beacon overhead.
- **Security:** WPA3 or WPA2 with AES. Personal uses a passphrase; Enterprise uses 802.1X and RADIUS.
- **Guest access:** an isolated VLAN with a captive portal and client isolation.
- **Architecture:** autonomous APs, lightweight APs with a controller, or cloud-managed.

!work: A classroom with 30 Chromebooks needs capacity more than coverage. Smaller cells on 5 GHz with more APs beat one powerful AP in the hallway.
`, quiz: [
        { q: "Which Wi-Fi generation added the 6 GHz band?", c: ["Wi-Fi 5", "Wi-Fi 6", "Wi-Fi 6E", "Wi-Fi 4"], a: 2, why: "Wi-Fi 6E is Wi-Fi 6 extended into 6 GHz." },
        { q: "Which antenna type would link two buildings 300 m apart?", c: ["Omnidirectional", "Directional", "Dipole inside each room", "Patch inside the ceiling"], a: 1, why: "Directional antennas focus energy for point-to-point links." }
      ] },
      "np-physical": { title: "The physical plant", mins: 7, domain: D2, body: `
## Installation
- **Main and intermediate distribution frames (MDF and IDF):** the main closet and the floor or wing closets.
- **Racks:** measured in rack units (1U is 1.75 inches). Two-post and four-post racks; plan airflow front to back, with hot and cold aisles.
- **Patch panels and fiber distribution panels:** permanent runs end here; patch cables are the only thing you move.
- **Lockable cabinets** and labeled cables.

## Power
| Item | Job |
| --- | --- |
| UPS | Battery bridge through short outages, clean power |
| PDU | Distributes power in the rack, often metered or switched per outlet |
| Generator | Long outages, with the UPS covering the start-up gap |
| Power load and voltage | Budget amps per circuit; know 120 V versus 208 V |

## Environment
Keep temperature and humidity in range (too dry builds static, too damp corrodes). Fire suppression in a server room uses clean agents rather than water sprinklers where possible.

!exam: A UPS covers seconds to minutes. If the question needs hours, the answer is a generator.
`, quiz: [{ q: "What is a rack unit?", c: ["1 inch", "1.75 inches", "19 inches", "2 inches"], a: 1, why: "1U is 1.75 inches tall; racks are 19 inches wide." }] },
      "np-docs": { title: "Documentation and life cycle", mins: 7, domain: D3, body: `
| Document | Answers |
| --- | --- |
| Physical diagram | Where things are: racks, rooms, cable runs |
| Logical diagram | How it works: subnets, VLANs, routing |
| Rack diagram | What sits in each U |
| Cable map | Which jack goes to which panel port and switch port |
| IP address management (IPAM) | Which addresses are used, by what |
| Wireless survey and heat map | Where signal is strong and weak |
| Asset inventory | Hardware, software, licensing, warranty |
| SLA | Promised availability and response times |
| Baseline and golden configuration | Normal performance; the approved configuration to compare against |

## Life cycle
End of life (EOL) and end of support (EOS) dates drive replacement plans. Firmware and software management includes patching and decommissioning (wipe and dispose properly).

## Change management
Request, impact analysis, approval, scheduled window, rollback plan, documentation afterward. Unplanned changes cause most outages.

!work: A cable map turns "the jack in room 112 is dead" into a two-minute fix instead of tracing cables with a toner.
`, quiz: [
        { q: "Which document shows VLANs, subnets and routing relationships?", c: ["Physical diagram", "Logical diagram", "Rack diagram", "Floor plan"], a: 1, why: "Logical diagrams show how traffic flows, not where devices sit." },
        { q: "What should every approved change request include in case the change fails?", c: ["A vendor quote", "A rollback plan", "A new SLA", "A heat map"], a: 1, why: "A rollback (back-out) plan restores service quickly." }
      ] },
      "np-monitoring": { title: "Monitoring and visibility", mins: 8, domain: D3, body: `
| Method | What you learn |
| --- | --- |
| SNMP | Interface counters, CPU, temperature; traps for events. Use v3 for security |
| Flow data (NetFlow, IPFIX, sFlow) | Who talked to whom, how much, on which ports |
| Packet capture | Every byte of a conversation (Wireshark, tcpdump) |
| Syslog and log aggregation | Events from many devices in one place |
| SIEM | Correlates logs and alerts on security patterns |
| API integration | Pulling metrics from controllers and cloud dashboards |
| Port mirroring | A copy of traffic for analysis |

## Baselines
Know normal before you can spot abnormal: typical bandwidth, CPU, error rates and latency by time of day. Alert on thresholds, and on anomalies against the baseline.

[[try:snmp]]
`, tries: { snmp: { goal: "On R1, send syslog to 10.0.0.9 at the warnings level and set an SNMPv2c read-only community named LabRead.", devices: (L) => K.routerPc(L, { r1: ["interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown"] }), check: (c) => { const C = c.dev("R1").cfg; return (C.logging.hosts || []).includes(K.p("10.0.0.9")) && /^(warnings|4)$/.test(String(C.logging.trap)) && Object.keys(C.snmp.communities || {}).includes("LabRead"); }, hint: "{{logging host 10.0.0.9}}, {{logging trap warnings}}, {{snmp-server community LabRead RO}}.", solution: ["enable", "configure terminal", "logging host 10.0.0.9", "logging trap warnings", "snmp-server community LabRead RO", "end"] } },
      quiz: [{ q: "Which tool answers 'which hosts used the most bandwidth yesterday'?", c: ["Ping", "Flow data such as NetFlow", "A cable tester", "DHCP logs"], a: 1, why: "Flow records summarize conversations and volumes." }] },
      "np-dr": { title: "High availability and disaster recovery", mins: 7, domain: D3, body: `
| Metric | Meaning |
| --- | --- |
| RPO | Recovery point objective: how much data you can lose (time since the last good backup) |
| RTO | Recovery time objective: how long until service is back |
| MTTR | Mean time to repair |
| MTBF | Mean time between failures |

## Sites
| Site | Ready | Cost |
| --- | --- | --- |
| Cold | Space and power only | Lowest |
| Warm | Hardware in place, data restored when needed | Middle |
| Hot | Running and synchronized, switch over fast | Highest |

## Availability designs
Active-active (both carry traffic) and active-passive (one waits). Redundant power supplies, links, routers (FHRP) and paths remove single points of failure.

## Testing
Tabletop exercises talk through a scenario; validation tests actually fail over. A plan that was never tested is a hope, not a plan.
`, quiz: [
        { q: "Backups run every night at 1 a.m. A failure at 4 p.m. loses the day's work. Which metric does that describe?", c: ["RTO", "RPO", "MTBF", "MTTR"], a: 1, why: "RPO is the acceptable data loss, measured back to the last recovery point." },
        { q: "Which recovery site is running and synchronized, ready to take over within minutes?", c: ["Cold", "Warm", "Hot", "Cloud archive"], a: 2, why: "Hot sites mirror production." }
      ] },
      "np-services": { title: "DHCP, DNS and time", mins: 9, domain: D3, body: `
## DHCP
| Term | Meaning |
| --- | --- |
| Scope | The address range for a subnet |
| Exclusion | Addresses in the scope the server will not hand out |
| Reservation | Always the same address for one MAC |
| Lease time | How long the address is loaned |
| Options | Gateway (3), DNS servers (6), domain name (15), and others |
| Relay (IP helper) | Forwards client broadcasts to a server in another subnet |

IPv6 hosts can use SLAAC instead, or DHCPv6.

## DNS
| Record | Purpose |
| --- | --- |
| A and AAAA | Name to IPv4 and IPv6 |
| CNAME | Alias to another name |
| MX | Mail servers for a domain |
| PTR | Address to name (reverse lookup) |
| NS | The name servers for a zone |
| SOA | Zone authority and timers |
| TXT | Text: SPF, DKIM, verification |
| SRV | Services: domain controllers advertise LDAP and Kerberos this way |

Recursive servers chase the answer for clients; authoritative servers hold the zone. Secondary zones copy from a primary. DNSSEC signs records; DNS over HTTPS (DoH) and over TLS (DoT) encrypt queries. The hosts file is checked before DNS.

## Time
NTP keeps clocks within milliseconds (stratum levels); PTP gets to sub-microsecond for specialized networks; NTS adds authentication to NTP.

[[try:dns]]
`, tries: { dns: { goal: "On DC01, add an A record for printer01 at 10.0.0.50 in lab.local, then resolve it from PC1.", devices: (L) => K.dcAndClient(L, { pc: { ip: "10.0.0.21", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"], suffix: "lab.local" } }), check: (c) => K.ran(c, /(nslookup|Resolve-DnsName)\s+printer01/i, "PC1") && (c.dev("DC01").cfg.roles.dns.zones["lab.local"].records || []).some((r) => r.name === "printer01" && r.data === "10.0.0.50"), hint: "{{Add-DnsServerResourceRecordA -ZoneName lab.local -Name printer01 -IPv4Address 10.0.0.50}} on DC01, then {{nslookup printer01}} on PC1.", solution: ["Add-DnsServerResourceRecordA -ZoneName lab.local -Name printer01 -IPv4Address 10.0.0.50", "(PC1) nslookup printer01"] } },
      quiz: [
        { q: "Which DNS record lets clients find domain controllers?", c: ["MX", "SRV", "PTR", "TXT"], a: 1, why: "Domain controllers register SRV records such as _ldap._tcp.dc._msdcs." },
        { q: "A printer must always get 10.0.0.50 from DHCP. What do you create?", c: ["An exclusion", "A reservation", "A new scope", "A relay"], a: 1, why: "A reservation ties the address to the printer's MAC." }
      ] },
      "np-access": { title: "Remote access and management", mins: 7, domain: D3, body: `
## VPNs
| Type | Use |
| --- | --- |
| Site-to-site | Joins two networks permanently, router to router or firewall to firewall |
| Client-to-site | A remote user to the network, with a VPN client |
| Clientless | Through a web browser over TLS |
| Full tunnel | All the user's traffic goes through the VPN |
| Split tunnel | Only company traffic uses the VPN; internet traffic goes direct |

IPsec (with IKE) and TLS are the common protocols.

## Ways to manage devices
SSH, a web GUI over HTTPS, APIs, and the serial console. A **jump box** (bastion host) is the one hardened system admins connect through. **In-band** management uses the production network; **out-of-band** uses a separate path (a console server or a cellular modem) so you can still reach a device when the network is down.

!exam: "Reach the core switch when the network is down" means out-of-band management.
`, quiz: [{ q: "Remote staff should use the VPN only for district resources and go direct to the internet for everything else. Which setting?", c: ["Full tunnel", "Split tunnel", "Clientless", "Site-to-site"], a: 1, why: "Split tunnel sends only internal traffic through the VPN." }] },
      "np-sec-concepts": { title: "Security concepts", mins: 8, domain: D4, body: `
## Foundations
- **CIA:** confidentiality, integrity, availability.
- **Encryption** in transit (TLS, IPsec, SSH) and at rest (disk and database encryption).
- **PKI:** certificate authorities issue certificates that bind a public key to a name.
- **Least privilege** and **role-based access**.

## Identity and access
| Term | Meaning |
| --- | --- |
| AAA | Authentication, authorization, accounting |
| MFA | Two or more of: something you know, have, are, or somewhere you are |
| SSO | One sign-in for many applications (SAML, OpenID Connect) |
| RADIUS | Network access authentication (Wi-Fi, VPN, 802.1X) |
| TACACS+ | Device administration with per-command authorization |
| LDAP | Directory queries (Active Directory) |
| Time-based and geofenced access | Allowed only at certain hours or places |

## Risk language
Vulnerability (a weakness), threat (who or what could exploit it), exploit (the method), risk (likelihood times impact). **Honeypots** lure attackers to watch them.

## Compliance
Audits check controls against rules: PCI DSS for card payments, GDPR for European personal data, plus data locality laws. Schools also deal with student privacy laws such as FERPA.
`, quiz: [
        { q: "A user signs in once and reaches email, the learning platform and the help desk. What is this?", c: ["MFA", "SSO", "RADIUS", "Geofencing"], a: 1, why: "Single sign-on reuses one authentication across applications." },
        { q: "Which protocol authenticates users for 802.1X Wi-Fi?", c: ["TACACS+", "RADIUS", "SNMP", "Kerberos only"], a: 1, why: "802.1X authenticators talk to a RADIUS server." }
      ] },
      "np-attacks": { title: "Attacks you must recognize", mins: 8, domain: D4, body: `
| Attack | What happens | Defense |
| --- | --- | --- |
| DoS and DDoS | Overwhelm a service | Upstream filtering, rate limits, CDN |
| VLAN hopping | Double tagging or switch spoofing reaches other VLANs | Unused native VLAN, static access ports, no DTP |
| MAC flooding | Fills the MAC table so the switch floods | Port security |
| ARP poisoning | Fake ARP replies redirect traffic (on-path) | Dynamic ARP inspection |
| DNS poisoning and spoofing | Fake answers send users to the wrong site | DNSSEC, trusted resolvers |
| Rogue DHCP | A fake server hands out a bad gateway | DHCP snooping |
| Rogue AP and evil twin | Fake Wi-Fi with a trusted name | Wireless intrusion prevention, 802.1X |
| On-path (man in the middle) | Intercepts and changes traffic | Encryption, certificate validation |
| Social engineering | Phishing, shoulder surfing, tailgating, dumpster diving | Training, badges, shredding |
| Malware | Ransomware, worms, trojans | Patching, endpoint protection, backups |

!work: The phone call "this is IT, read me the code we just texted you" is social engineering aimed at MFA. Real IT never asks for the code.
`, quiz: [
        { q: "Users get the right IP settings but a gateway that sends traffic through a student's laptop. Which attack, and which defense?", c: ["MAC flooding, port security", "Rogue DHCP, DHCP snooping", "DNS poisoning, DNSSEC", "Evil twin, WPA3"], a: 1, why: "A rogue DHCP server handed out its own gateway; snooping blocks offers on untrusted ports." },
        { q: "Someone follows a teacher through a badge door without badging in. What is this?", c: ["Shoulder surfing", "Tailgating", "Phishing", "Vishing"], a: 1, why: "Tailgating (piggybacking) bypasses physical access control." }
      ] },
      "np-defense": { title: "Defenses and hardening", mins: 8, domain: D4, body: `
## Device hardening
- Change default passwords and disable default accounts.
- Disable unused ports and put them in an unused "parking" VLAN.
- Turn off unused services (Telnet, HTTP management, CDP or LLDP on edge ports).
- Patch firmware; keep configuration backups.

## Network access control
| Control | How it works |
| --- | --- |
| Port security | Limits MAC addresses per port |
| 802.1X | Authenticates the device or user before the port opens |
| MAC filtering | Allow lists of MACs; easy to spoof, so weak alone |
| NAC posture | Checks patches and antivirus before granting access |

## Traffic controls
ACLs, URL and content filtering, and segmentation into zones: trusted, untrusted, and a **screened subnet** (DMZ) for public-facing servers.

## Key management
Protect, rotate and revoke keys and certificates; store them in a hardware security module or a managed key vault.

[[try:harden]]
`, tries: { harden: { goal: "Shut down unused ports Gi1/0/10 through Gi1/0/24 on SW1 and put them in VLAN 999.", devices: (L) => K.switchPcs(L, { sw: ["vlan 999", "name PARKING"] }), check: (c) => Array.from({ length: 15 }, (_, i) => `Gi1/0/${i + 10}`).every((n) => { const i = K.ifc(c.lab, "SW1", n); return i.shut && i.accessVlan === 999; }), hint: "{{interface range g1/0/10 - 24}}, {{switchport mode access}}, {{switchport access vlan 999}}, {{shutdown}}.", solution: ["enable", "configure terminal", "interface range g1/0/10 - 24", "switchport mode access", "switchport access vlan 999", "shutdown", "end"] } },
      quiz: [{ q: "Where do public-facing web servers belong?", c: ["The internal LAN", "A screened subnet (DMZ)", "The management VLAN", "The guest VLAN"], a: 1, why: "A screened subnet limits what a compromised public server can reach." }] },
      "np-methodology": { title: "The troubleshooting method", mins: 7, domain: D5, body: `
CompTIA's seven steps appear on the exam in order. Learn them exactly.

1. **Identify the problem.** Gather information, question users, identify symptoms, determine if anything changed, duplicate the problem, approach multiple problems one at a time.
2. **Establish a theory of probable cause.** Question the obvious; work top to bottom or bottom to top in the OSI model, or divide and conquer.
3. **Test the theory.** If confirmed, determine the next steps. If not, establish a new theory or escalate.
4. **Establish a plan of action** to resolve the problem and identify potential effects.
5. **Implement the solution or escalate** as necessary.
6. **Verify full system functionality** and implement preventive measures if applicable.
7. **Document** findings, actions, outcomes and lessons learned.

!exam: The trap answers put "implement" before "test the theory" or skip "verify". Documenting comes last, every time.

!work: Your ticket format already mirrors this: Issue Reported, Findings, Steps Taken, Resolution, Next Step. That is steps 1, 2 and 3, 5, 6 and 7.
`, quiz: [
        { q: "A technician confirms the theory that a bad patch cable caused the outage. What is the next step?", c: ["Document the findings", "Establish a plan of action", "Verify full functionality", "Question the user"], a: 1, why: "After the theory is confirmed comes the plan of action, then implementation, verification and documentation." },
        { q: "Which step comes last?", c: ["Verify full system functionality", "Implement the solution", "Document findings, actions and outcomes", "Escalate"], a: 2, why: "Documentation closes every troubleshooting effort." }
      ] },
      "np-cable-issues": { title: "Cabling and interface problems", mins: 8, domain: D5, body: `
| Symptom | Likely cause |
| --- | --- |
| No link light | Bad cable, wrong cable type, port disabled, transceiver mismatch |
| Link but CRC errors | Damaged cable, bad termination, interference (EMI) |
| Late collisions | Duplex mismatch |
| Intermittent drops on a long run | Attenuation: the run exceeds 100 m for copper |
| Crosstalk (NEXT, FEXT) | Untwisted pairs at the termination |
| Fiber link down after a move | Dirty connector, bend radius exceeded, TX and RX swapped |
| Port err-disabled | Port security, BPDU Guard or a link flap triggered a shutdown |
| Device not powering | PoE budget exhausted or the wrong PoE class |

## Interface counters
CRC and input errors (physical), runts (too small) and giants (too large), output drops (congestion), and discards.

[[try:errdis]]
`, tries: { errdis: { goal: "Gi1/0/2 is err-disabled after a BPDU Guard violation and the desk switch has been removed. Find it and bring the port back.", devices: (L) => { const r = K.switchPcs(L, { sw: ["interface g1/0/2", "spanning-tree portfast", "spanning-tree bpduguard enable"] }); const i = L.dev("SW1").cfg.ifs[G("1/0/2")]; i.err = "bpduguard"; L.touch(); return r; }, check: (c) => { const i = K.ifc(c.lab, "SW1", "Gi1/0/2"); return !i.err && !i.shut && K.ping(c.lab, "PC1", "10.0.10.12"); }, hint: "{{show interfaces status err-disabled}}, then {{interface g1/0/2}}, {{shutdown}}, {{no shutdown}}.", solution: ["enable", "show interfaces status err-disabled", "configure terminal", "interface g1/0/2", "shutdown", "no shutdown", "end"] } },
      quiz: [{ q: "A 130 m copper run between buildings drops packets. What is the likely cause?", c: ["Duplex mismatch", "Attenuation beyond the 100 m limit", "Wrong VLAN", "DNS"], a: 1, why: "Copper Ethernet is rated to 100 m; beyond that the signal degrades." }] },
      "np-service-issues": { title: "Addressing, switching and routing problems", mins: 8, domain: D5, body: `
| Symptom | Check |
| --- | --- |
| 169.254.x.x address | DHCP: server down, scope exhausted, relay missing, snooping blocking |
| Can ping local hosts only | Default gateway missing or wrong |
| Some hosts on the subnet unreachable | Wrong subnet mask on one side |
| "Duplicate IP address" warnings | A static address inside the DHCP range |
| Can ping by IP, not by name | DNS server setting or the DNS service |
| One VLAN cannot reach another | Inter-VLAN routing, trunk allowed list, ACL |
| Network crawls and switches peg CPU | A switching loop: check STP and recent cabling |
| Traffic takes an odd path | Routing table, a missing route, or an unexpected default route |

[[try:dhcpsvc]]
`, tries: { dhcpsvc: { goal: "PC1 shows a 169.254 address. Find out why and get it a real lease from SRV1.", devices: (L) => { K.ios(L, "SW1", "switch", 250, 70); K.server(L, "SRV1", 120, 220, { ip: "10.0.10.5", mask: "255.255.255.0", gw: "10.0.10.1", dns: ["10.0.10.5"] }, { dhcp: { authorized: true, needsAuth: false, scopes: [{ name: "Staff", start: "10.0.10.100", end: "10.0.10.200", mask: "255.255.255.0", router: "10.0.10.1", dns: ["10.0.10.5"], domain: "lab.local" }] } }); K.pc(L, "PC1", 380, 220, {}); K.link(L, "SW1", G("1/0/1"), "SRV1"); K.link(L, "SW1", G("1/0/2"), "PC1"); L.dev("SRV1").cfg.roles.dhcp.stopped = true; L.touch(); return { start: "PC1", devices: ["PC1", "SRV1"] }; }, check: (c) => K.inNet(c.lab, "PC1", "10.0.10.0", "255.255.255.0"), hint: "On SRV1 run {{Get-Service DHCPServer}}. Start it with {{Start-Service DHCPServer}}, then run {{ipconfig /renew}} on PC1.", solution: ["ipconfig /renew", "(SRV1) Get-Service DHCPServer", "(SRV1) Start-Service DHCPServer", "(PC1) ipconfig /renew"] } },
      quiz: [{ q: "New laptops get 169.254 addresses but older ones with leases work. The DHCP server is up. What is likely?", c: ["DNS is down", "The scope is exhausted", "The gateway is wrong", "A duplex mismatch"], a: 1, why: "Existing leases keep working; new clients find no free addresses." }] },
      "np-performance": { title: "Performance and wireless problems", mins: 7, domain: D5, body: `
## Performance terms
| Term | Meaning |
| --- | --- |
| Bandwidth | Capacity of the link |
| Throughput | What actually gets through |
| Latency | Delay, one way or round trip |
| Jitter | Variation in delay; ruins voice and video |
| Packet loss | Drops from congestion or errors |
| Bottleneck | The slowest link in the path |
| Congestion and contention | Too many talkers for the capacity |

## Wireless problems
| Symptom | Cause |
| --- | --- |
| Slow in a crowded room | Too many clients per AP, co-channel interference |
| Drops near the microwave | 2.4 GHz interference |
| Weak signal at the edge | Coverage gap, wrong antenna, power too low |
| Disconnects when walking | Roaming misconfiguration, sticky clients |
| Cannot join at all | Wrong passphrase, unsupported security mode, RADIUS failure |
| Works for some devices | Band or channel width the old clients do not support |

!tip: Measure before changing anything. A Wi-Fi analyzer and an RSSI reading beat guessing.
`, quiz: [{ q: "Video calls break up although the speed test shows plenty of bandwidth. Which metric should you check?", c: ["Throughput", "Jitter", "MTU", "Lease time"], a: 1, why: "Real-time media suffers from variation in delay even on fast links." }] },
      "np-tools": { title: "The troubleshooting toolbox", mins: 8, domain: D5, body: `
## Command line
| Task | Windows | Linux and macOS | Cisco |
| --- | --- | --- | --- |
| Reachability | {{ping}} | {{ping -c 4}} | {{ping}} |
| Path | {{tracert}} | {{traceroute}} | {{traceroute}} |
| Name lookup | {{nslookup}} | {{dig}}, {{nslookup}} | {{ping name}} |
| IP settings | {{ipconfig /all}} | {{ip a}}, {{ifconfig}} | {{show ip interface brief}} |
| Connections | {{netstat -an}} | {{ss -tulpn}} | {{show tcp brief}} |
| ARP cache | {{arp -a}} | {{ip neigh}} | {{show arp}} |
| Packet capture | Wireshark | {{tcpdump}} | Embedded packet capture |
| Port scan | nmap | {{nmap}} | |
| Neighbors | | lldpd | {{show cdp neighbors}}, {{show lldp neighbors}} |

## Hardware
Cable tester and certifier, tone generator and probe (toner), loopback plug, TDR and OTDR (find breaks in copper and fiber), visual fault locator (red light for fiber), Wi-Fi analyzer, network tap, spectrum analyzer.

[[try:trace]]
`, tries: { trace: { goal: "TECH cannot reach the server at 10.2.2.10. Trace the path, find the router that stops answering, and fix it so the trace completes.", devices: (L) => { K.ios(L, "R1", "router", 170, 80, ["interface g0/0/0", "ip address 10.0.12.1 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.1.1.1 255.255.255.0", "no shutdown", "ip route 10.2.2.0 255.255.255.0 10.0.12.2"]); K.ios(L, "R2", "router", 450, 80, ["interface g0/0/0", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.2.2.1 255.255.255.0", "no shutdown"]); K.link(L, "R1", G("0/0/0"), "R2", G("0/0/0")); K.linux(L, "TECH", 170, 230, { ip: "10.1.1.20", mask: "255.255.255.0", gw: "10.1.1.1" }); K.server(L, "SRV2", 450, 230, { ip: "10.2.2.10", mask: "255.255.255.0", gw: "10.2.2.1" }); K.link(L, "R1", G("0/0/1"), "TECH"); K.link(L, "R2", G("0/0/1"), "SRV2"); return { start: "TECH", devices: ["TECH", "R1", "R2"] }; }, check: (c) => K.ran(c, /^trace(route|path)\s+10\.2\.2\.10/, "TECH") && K.ping(c.lab, "TECH", "10.2.2.10"), hint: "{{traceroute 10.2.2.10}} answers at hop 1 (R1) and then shows stars. R2 got the probes but has no route back to 10.1.1.0/24, so its replies go nowhere. On R2: {{ip route 10.1.1.0 255.255.255.0 10.0.12.1}}.", solution: ["traceroute 10.2.2.10", "(R2) enable", "configure terminal", "ip route 10.1.1.0 255.255.255.0 10.0.12.1", "end", "(TECH) traceroute 10.2.2.10"] } },
      quiz: [{ q: "Which tool finds the exact distance to a break in a long fiber run?", c: ["Toner", "OTDR", "Loopback plug", "Multimeter"], a: 1, why: "An optical time-domain reflectometer measures reflections to locate faults." }] }
    },
    cards: [
      ["IDS versus IPS", "IDS detects and alerts; IPS is inline and blocks.", D1], ["SAN versus NAS", "SAN serves blocks (iSCSI, Fibre Channel); NAS serves files (SMB, NFS).", D1],
      ["Ports: SMB, RDP, LDAPS, SQL Server", "445, 3389, 636, 1433.", D1], ["Ports: SIP, SIP over TLS", "5060, 5061.", D1], ["Ports: IMAPS, POP3S, SMTP submission", "993, 995, 587.", D1],
      ["Anycast", "Many devices share an address; the nearest answers.", D1], ["SFP, SFP+, QSFP+, QSFP28", "1, 10, 40, 100 Gbps.", D1], ["Single-mode fiber color and use", "Usually yellow; long distances with lasers.", D1],
      ["IaaS, PaaS, SaaS", "You run OS and up; you run apps; you just use it.", D1], ["NAT gateway in the cloud", "Outbound access for private instances, no inbound.", D1], ["VXLAN segment ID", "24 bits, about 16 million segments.", D1],
      ["SASE", "Cloud-delivered security (SWG, CASB, ZTNA) plus SD-WAN.", D1], ["Route selection order", "Longest prefix, administrative distance, metric.", D2], ["BGP", "Path vector protocol between autonomous systems.", D2],
      ["Jumbo frame size", "About 9000 bytes; must match end to end.", D2], ["Wi-Fi 6E and Wi-Fi 7", "802.11ax in 6 GHz; 802.11be with 320 MHz channels and multi-link.", D2], ["1U", "1.75 inches.", D2],
      ["UPS versus generator", "UPS bridges minutes; generator covers hours.", D2], ["RPO versus RTO", "RPO: data loss allowed. RTO: downtime allowed.", D3], ["Cold, warm, hot site", "Space only; hardware ready; running and synchronized.", D3],
      ["DHCP options 3, 6, 15", "Router, DNS servers, domain name.", D3], ["PTR record", "Reverse lookup: address to name.", D3], ["SRV records in Active Directory", "Let clients find domain controllers (_ldap._tcp.dc._msdcs).", D3],
      ["Split versus full tunnel", "Split: only company traffic in the VPN. Full: everything.", D3], ["Out-of-band management", "A separate path, such as a console server, to reach devices when the network is down.", D3],
      ["Flow data", "NetFlow, IPFIX, sFlow: who talked to whom and how much.", D3], ["RADIUS versus TACACS+", "RADIUS for network access; TACACS+ for device admin with per-command authorization.", D4],
      ["Screened subnet", "The DMZ: public servers isolated from the internal network.", D4], ["DHCP snooping blocks", "Rogue DHCP servers on untrusted ports.", D4], ["Dynamic ARP inspection blocks", "ARP poisoning, using the snooping bindings.", D4],
      ["Evil twin", "A rogue AP using a trusted SSID.", D4], ["Troubleshooting steps", "Identify, theory, test, plan, implement or escalate, verify, document.", D5],
      ["CRC errors mean", "Physical problems: cable, termination, interference.", D5], ["169.254 address means", "DHCP failed.", D5], ["Ping by IP works, by name fails", "DNS.", D5],
      ["Jitter", "Variation in delay; hurts voice and video.", D5], ["OTDR", "Finds the distance to a fiber fault.", D5], ["Toner and probe", "Traces which cable is which.", D5]
    ]
  });
  CL.addQuestions([
    { id: "np10", obj: "1.2a", difficulty: 1, scenario: false, cert: "netplus", domain: D1, q: "Which device inspects traffic inline and can block an attack as it happens?", c: ["IDS", "IPS", "Proxy", "Load balancer"], a: 1, why: "An IPS sits in the traffic path; an IDS watches a copy." },
    { id: "np11", obj: "1.4a", difficulty: 1, scenario: false, cert: "netplus", domain: D1, q: "Which port must be open for SMB file sharing?", c: ["139 only", "445", "3389", "2049"], a: 1, why: "Modern SMB runs directly over TCP 445. NFS is 2049." },
    { id: "np12", obj: "1.5a", difficulty: 1, scenario: false, cert: "netplus", domain: D1, q: "Which satellite type offers the lowest latency?", c: ["Geostationary", "Low earth orbit", "Medium earth orbit", "All are the same"], a: 1, why: "LEO satellites are close to Earth, so round-trip times are far lower than geostationary links." },
    { id: "np13", obj: "1.3g", difficulty: 1, scenario: false, cert: "netplus", domain: D1, q: "Which cloud model gives a district a database it uses without managing servers or the database engine?", c: ["IaaS", "PaaS", "SaaS", "Colocation"], a: 1, why: "PaaS supplies the platform; you bring the data and the app." },
    { id: "np20", obj: "2.2d", difficulty: 3, scenario: true, cert: "netplus", domain: D2, q: "Large file copies to the storage array fail after jumbo frames were enabled on the servers. Small transfers work. What is the likely cause?", c: ["DNS", "An MTU mismatch on a switch in the path", "Duplex mismatch", "Spanning tree"], a: 1, why: "Every device in the path must support the larger MTU." },
    { id: "np21", obj: "2.3a", difficulty: 1, scenario: false, cert: "netplus", domain: D2, q: "Which 2.4 GHz channel plan avoids overlap?", c: ["1, 4, 8, 11", "1, 6, 11", "2, 6, 10", "1, 7, 13"], a: 1, why: "In North America 1, 6 and 11 are the non-overlapping channels." },
    { id: "np22", obj: "2.4b", difficulty: 1, scenario: false, cert: "netplus", domain: D2, q: "Which device distributes power to equipment in a rack and can report per-outlet load?", c: ["UPS", "Metered PDU", "Generator", "Patch panel"], a: 1, why: "Metered and switched PDUs distribute power within the rack." },
    { id: "np23", obj: "2.1b", difficulty: 1, scenario: false, cert: "netplus", domain: D2, q: "Which routing protocol uses hop count with a maximum of 15?", c: ["OSPF", "RIP", "EIGRP", "BGP"], a: 1, why: "RIP considers 16 hops unreachable." },
    { id: "np30", obj: "3.1a", difficulty: 1, scenario: false, cert: "netplus", domain: D3, q: "Which document shows which patch panel port connects to which wall jack?", c: ["Logical diagram", "Cable map", "SLA", "Heat map"], a: 1, why: "Cable maps tie physical ports end to end." },
    { id: "np31", obj: "3.4a", difficulty: 2, scenario: true, cert: "netplus", domain: D3, q: "Users in the annex get no DHCP address. The server is in the main building on another subnet. What is required on the annex gateway?", c: ["A DHCP reservation", "A DHCP relay (IP helper)", "A new DNS zone", "A CNAME"], a: 1, why: "Relays forward DHCP broadcasts across routers." },
    { id: "np32", obj: "3.3d", difficulty: 1, scenario: false, cert: "netplus", domain: D3, q: "What does a tabletop exercise test?", c: ["The physical failover of servers", "Whether staff know the disaster recovery plan, by talking through a scenario", "Battery runtime", "Cable continuity"], a: 1, why: "Tabletops walk through the plan without touching systems." },
    { id: "np33", obj: "3.4b", difficulty: 1, scenario: false, cert: "netplus", domain: D3, q: "Which protocol encrypts DNS queries inside HTTPS?", c: ["DNSSEC", "DoH", "DoT", "LDAPS"], a: 1, why: "DNS over HTTPS uses port 443. DNSSEC signs records but does not encrypt them." },
    { id: "np40", obj: "4.2b", difficulty: 2, scenario: false, cert: "netplus", domain: D4, q: "Which attack sends frames with two 802.1Q tags to reach another VLAN?", c: ["MAC flooding", "VLAN hopping by double tagging", "ARP poisoning", "Evil twin"], a: 1, why: "The outer tag matches the native VLAN and is stripped; the inner tag delivers the frame to the target VLAN." },
    { id: "np41", obj: "4.3b", difficulty: 1, scenario: false, cert: "netplus", domain: D4, q: "Which control authenticates a device before its switch port forwards any traffic?", c: ["MAC filtering", "802.1X", "Port mirroring", "VLAN pruning"], a: 1, why: "802.1X keeps the port closed until the supplicant authenticates through RADIUS." },
    { id: "np42", obj: "4.2i", difficulty: 1, scenario: true, cert: "netplus", domain: D4, q: "A caller claiming to be from IT asks a teacher for the MFA code on her phone. What is this?", c: ["Tailgating", "Vishing (voice phishing)", "Shoulder surfing", "DNS spoofing"], a: 1, why: "Phishing by phone is vishing; legitimate IT never asks for MFA codes." },
    { id: "np50", obj: "5.1f", difficulty: 2, scenario: true, cert: "netplus", domain: D5, q: "A technician replaced a cable and the user can work again. What is the next step?", c: ["Close the ticket", "Verify full system functionality and implement preventive measures", "Establish a theory", "Escalate"], a: 1, why: "Verification follows implementation, then documentation." },
    { id: "np51", obj: "5.3e", difficulty: 2, scenario: true, cert: "netplus", domain: D5, q: "Several PCs show 'duplicate IP address'. What is the most likely cause?", c: ["A static address assigned inside the DHCP scope", "A DNS outage", "A bad cable", "STP"], a: 0, why: "Static addresses should be excluded from DHCP ranges or reserved." },
    { id: "np52", obj: "5.5b", difficulty: 1, scenario: false, cert: "netplus", domain: D5, q: "Which tool helps you find which cable in a bundle connects to wall jack 214?", c: ["OTDR", "Toner and probe", "Spectrum analyzer", "Loopback plug"], a: 1, why: "The toner puts a signal on the cable; the probe finds it." },
    { id: "np53", obj: "5.2b", difficulty: 2, scenario: true, cert: "netplus", domain: D5, q: "A switch port shows rising input errors and CRC errors. Where do you start?", c: ["DNS records", "The cable and the connectors", "The DHCP scope", "The routing table"], a: 1, why: "CRC errors point to the physical layer." },
    { id: "np54", obj: "5.5a", difficulty: 1, scenario: false, cert: "netplus", domain: D5, q: "Which Linux command lists listening TCP and UDP ports with their processes?", c: ["ip route", "ss -tulpn", "dig", "arp -a"], a: 1, why: "{{ss -tulpn}} shows sockets, ports and the owning processes." }
  ]);
})();
