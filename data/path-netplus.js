/* CompTIA Network+ N10-009 learning path. Vendor-neutral, troubleshooting first, with Linux, Windows and Cisco exercises. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D1 = "Networking concepts", D2 = "Network implementation", D3 = "Network operations", D4 = "Network security", D5 = "Network troubleshooting";
  CL.addPath({
    id: "netplus", cert: "netplus", short: "Network+", title: "CompTIA Network+ N10-009", vendor: "CompTIA", color: "red", icon: "network", hours: 60,
    intro: "The vendor-neutral foundation: concepts, implementation, operations and security, with the heaviest weight where the exam puts it, on troubleshooting with real tools.",
    exam: { minutes: 90, count: 90 },
    modules: [
      { id: "np-m1", title: "Networking concepts", domain: D1, summary: "The OSI model, appliances, cloud, ports, media, topologies, IPv4 addressing and modern designs.", items: [] },
      { id: "np-m2", title: "Network implementation", domain: D2, summary: "Routing, NAT and first hop redundancy, switching and STP, wireless and the physical plant.", items: [] },
      { id: "np-m3", title: "Network operations", domain: D3, summary: "Documentation, life cycle, monitoring, disaster recovery, DHCP and DNS, and remote access.", items: [] },
      { id: "np-m4", title: "Network security", domain: D4, summary: "Security concepts, attacks and the defenses against them.", items: [] },
      { id: "np-m5", title: "Network troubleshooting", domain: D5, summary: "The method; cable, hardware, switching, addressing, performance and wireless problems; and the tools.", items: [] }
    ],
    // Lessons and the module item lists live in data/path-netplus-lessons.js, built from lesson sources so that every
    // official sub-objective is taught to depth (tools/depthcheck.js checks it).
    lessons: {},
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
