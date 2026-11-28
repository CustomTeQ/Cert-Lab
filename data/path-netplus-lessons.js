/* netplus lessons. Every official sub-objective has its own section (heading tagged with the objective), an exam-trap note
   and at least two quick checks or an exercise; tools/depthcheck.js verifies it. Lesson ids, quick-check order and Try it ids
   from the first version are kept so saved progress still points at the same items. */
(function () {
const CL = window.CL; const K = CL.kit; const G = K.G; const p = CL.data.paths.find((x) => x.id === "netplus");
  const D1 = "Networking concepts", D2 = "Network implementation", D3 = "Network operations", D4 = "Network security", D5 = "Network troubleshooting";
  Object.assign(p.lessons, {
    "np-osi": { title: "The OSI model, layer by layer",
      mins: 11,
      domain: D1,
      covers: ["1.1a","1.1b","1.1c","1.1d","1.1e","1.1f","1.1g"],
      body: `
The OSI model splits networking into seven layers so you can say exactly where a problem lives. The exam uses it two ways: "which layer does this belong to?" and "which layer should you check next?".

| Layer | Name | Unit of data | You will see |
| --- | --- | --- | --- |
| 7 | Application | Data | HTTP, DNS, SMTP, SSH |
| 6 | Presentation | Data | Encoding, compression, encryption |
| 5 | Session | Data | Opening and closing sessions, RPC |
| 4 | Transport | Segment (TCP) or datagram (UDP) | Ports, TCP, UDP |
| 3 | Network | Packet | IP addresses, routers |
| 2 | Data link | Frame | MAC addresses, switches, VLANs |
| 1 | Physical | Bits | Cables, connectors, light, radio |

Sending data walks down the stack and each layer adds its header (encapsulation). Receiving walks back up and each layer removes its header (decapsulation).

## Layer 1, physical [1.1a]
The physical layer moves raw bits as voltage on copper, light in fiber or radio waves in the air. It defines cables, connectors, pinouts, signal levels and speeds. Hubs, repeaters, media converters and the cable itself live here.

**Example:** a link light that stays dark, a crushed cable or a dirty fiber connector are layer 1 faults. Nothing above layer 1 can work until bits arrive.

!exam[1.1a]: A hub is a layer 1 device. It repeats bits out every port and understands nothing about addresses, so it cannot be the answer to "which device forwards by MAC address".

## Layer 2, data link [1.1b]
The data link layer frames bits and delivers them between devices on the same local network using MAC addresses. Switches, bridges, wireless access points and network cards work here, and so do VLAN tags (802.1Q) and ARP's job of linking IP to MAC.

| Item | Detail |
| --- | --- |
| Address | 48-bit MAC, such as 00:1b:44:11:3a:b7 |
| Unit | Frame, with a header and a trailer that holds the FCS (CRC) |
| Devices | Switch, bridge, access point, NIC |

!exam[1.1b]: CRC errors are detected by the frame check sequence at layer 2, but their cause is almost always layer 1: a bad cable, connector or interference.

## Layer 3, network [1.1c]
The network layer moves packets between networks using logical addresses (IPv4 and IPv6) and chooses paths. Routers, layer 3 switches and firewalls that route make their decisions here. ICMP, which ping uses, is a layer 3 protocol.

**Example:** a PC that has a link light and appears in the switch's MAC table but cannot reach its gateway by IP has a layer 3 problem, such as a wrong address, mask or gateway.

!exam[1.1c]: Routers separate broadcast domains; switches do not, unless you add VLANs. A question about stopping broadcasts at a boundary points to layer 3.

## Layer 4, transport [1.1d]
The transport layer delivers data between applications using port numbers. TCP is connection oriented: a three-way handshake (SYN, SYN-ACK, ACK), sequencing, acknowledgments and retransmission. UDP is connectionless and lighter, used where speed matters more than guaranteed delivery.

| | TCP | UDP |
| --- | --- | --- |
| Setup | Three-way handshake | None |
| Delivery | Acknowledged, retransmitted | Best effort |
| Typical use | Web, email, file transfer, SSH | DNS queries, VoIP, video, DHCP, TFTP, syslog |

!exam[1.1d]: Port numbers are a layer 4 idea. If the question mentions a port, segmentation, windowing or flow control, the answer is the transport layer.

## Layer 5, session [1.1e]
The session layer sets up, manages and tears down the dialog between two applications, including checkpoints so a long exchange can resume. Remote procedure calls and the session control inside some database and conferencing protocols belong here.

**Example:** a video call that keeps one logical conversation going while audio and video streams come and go is managed at layer 5.

!exam[1.1e]: Session (5) and transport (4) are easy to mix up. Transport moves segments between ports; session manages the conversation itself.

## Layer 6, presentation [1.1f]
The presentation layer translates data between the application's format and the network's format: character encoding (ASCII, Unicode), compression, and encryption and decryption. File formats such as JPEG and MPEG are often listed here too.

**Example:** two systems with different character sets still read each other's text because layer 6 converts it.

!exam[1.1f]: CompTIA places encryption and formatting at layer 6. Real TLS spans layers 5 to 7, but when a question asks where encryption or encoding happens, answer presentation.

## Layer 7, application [1.1g]
The application layer is where network services meet software: HTTP and HTTPS, DNS, DHCP, SMTP, FTP, SSH, SNMP. It is not the program itself but the protocols the program uses to talk over the network.

**Example:** an HTTP 404 or 500 error, a DNS NXDOMAIN reply or an SMTP rejection are all layer 7 answers, which proves layers 1 to 6 delivered the request.

!exam[1.1g]: "Application layer" does not mean the user's app is broken. If a server returns an error code, the network did its job; the fault is in the service.

[[drill:osi]]
`,
      quiz: [

      ],
      drills: {
        "osi": { title: "Place it on the layer", goal: "Pick the OSI layer for each item. Two rounds per layer.", obj: ["1.1a","1.1b","1.1c","1.1d","1.1e","1.1f","1.1g"], rounds: [
          {"q":"A crushed cable stops all signal on a desk run.","c":["Layer 1, physical","Layer 4, transport","Layer 2, data link","Layer 3, network"],"a":0,"why":"Signal on the wire is layer 1.","obj":"1.1a"},
          {"q":"Which device works only at layer 1, repeating bits out every port?","c":["Hub","Router","Switch","Access point"],"a":0,"why":"A hub has no idea of addresses; it repeats electrical signals.","obj":"1.1a"},
          {"q":"A switch looks up a destination MAC address to choose a port.","c":["Layer 3, network","Layer 1, physical","Layer 7, application","Layer 2, data link"],"a":3,"why":"MAC-based forwarding is layer 2.","obj":"1.1b"},
          {"q":"Which unit of data belongs to the data link layer?","c":["Packet","Bit","Frame","Segment"],"a":2,"why":"Layer 2 builds frames, with a header and an FCS trailer.","obj":"1.1b"},
          {"q":"A router chooses the next hop toward 10.40.0.0/16.","c":["Layer 5, session","Layer 3, network","Layer 4, transport","Layer 2, data link"],"a":1,"why":"Routing by IP address is layer 3.","obj":"1.1c"},
          {"q":"Ping uses ICMP. At which layer does ICMP operate?","c":["Layer 7, application","Layer 4, transport","Layer 2, data link","Layer 3, network"],"a":3,"why":"ICMP is carried directly in IP and belongs to layer 3.","obj":"1.1c"},
          {"q":"TCP retransmits a segment that was never acknowledged.","c":["Layer 3, network","Layer 5, session","Layer 6, presentation","Layer 4, transport"],"a":3,"why":"Reliable delivery between applications is a transport job.","obj":"1.1d"},
          {"q":"A firewall rule allows UDP port 53. Which layer's information does the port number come from?","c":["Layer 2, data link","Layer 7, application","Layer 3, network","Layer 4, transport"],"a":3,"why":"Port numbers live in the TCP or UDP header at layer 4.","obj":"1.1d"},
          {"q":"An application opens, keeps and closes a dialog with a remote service, with checkpoints to resume.","c":["Layer 3, network","Layer 5, session","Layer 6, presentation","Layer 4, transport"],"a":1,"why":"Session management is layer 5.","obj":"1.1e"},
          {"q":"Remote procedure calls are usually placed at which layer?","c":["Layer 4, transport","Layer 1, physical","Layer 2, data link","Layer 5, session"],"a":3,"why":"RPC manages calls within a session between programs.","obj":"1.1e"},
          {"q":"Data is converted from one character encoding to another before it is sent.","c":["Layer 5, session","Layer 3, network","Layer 6, presentation","Layer 7, application"],"a":2,"why":"Encoding and format translation are layer 6.","obj":"1.1f"},
          {"q":"According to CompTIA, at which layer do encryption and compression happen?","c":["Layer 1, physical","Layer 2, data link","Layer 4, transport","Layer 6, presentation"],"a":3,"why":"CompTIA assigns encryption and compression to the presentation layer.","obj":"1.1f"},
          {"q":"A web server answers with \"HTTP 503 Service Unavailable\".","c":["Layer 4, transport","Layer 7, application","Layer 1, physical","Layer 3, network"],"a":1,"why":"The HTTP response itself is an application layer message.","obj":"1.1g"},
          {"q":"Which protocol is an application layer protocol?","c":["Ethernet","ICMP","ARP","DNS"],"a":3,"why":"DNS is a service applications use; ARP is layer 2 and ICMP is layer 3.","obj":"1.1g"}
        ] }
      } },
    "np-appliances": { title: "Appliances, applications and network functions",
      mins: 8,
      domain: D1,
      covers: ["1.2a","1.2b","1.2c"],
      body: `
Network+ expects you to know the job of each box, whether it is a physical appliance or a virtual machine running the same software.

## Physical and virtual appliances [1.2a]
An appliance is a device built for one network job. Most of them now also come as virtual appliances, which run as virtual machines, and the general idea of replacing hardware with software is network functions virtualization (NFV).

| Appliance | Layer | Job |
| --- | --- | --- |
| Router | 3 | Moves packets between networks |
| Switch | 2 (or 3) | Moves frames inside a network |
| Firewall | 3 to 7 | Allows or blocks traffic by rule; next-generation firewalls also see applications and users |
| IDS | 3 to 7 | Watches a copy of traffic and alerts |
| IPS | 3 to 7 | Sits inline and can drop attacks |
| Load balancer | 4 or 7 | Spreads requests across servers and removes failed ones |
| Proxy | 7 | Makes requests for clients, filters and caches |
| NAS | Files | Shares files over SMB or NFS |
| SAN | Blocks | Presents disks to servers over iSCSI or Fibre Channel |
| Wireless controller | 2 | Manages many lightweight access points |
| Access point | 2 | Bridges wireless clients onto the wired network |

**Example:** a district that wants to filter traffic between servers inside its virtualization cluster can deploy a virtual firewall on the hypervisor instead of buying hardware.

!exam[1.2a]: IDS detects and alerts; IPS is inline and blocks. If the question says the device must "stop" or "prevent" an attack as it happens, choose IPS. NAS is file storage; SAN is block storage.

## Applications: the content delivery network [1.2b]
A content delivery network (CDN) is a service, not a box: a provider places copies of content on edge servers around the world, and DNS or anycast sends each user to a nearby copy. The origin server sees only a fraction of the requests.

| Without a CDN | With a CDN |
| --- | --- |
| Every viewer downloads from the district's server | Viewers download from the nearest edge server |
| The district's internet link carries every stream | The district's link mainly refreshes the edge caches |

**Example:** when families stream a recorded board meeting, a CDN keeps the district's own internet link from saturating.

!exam[1.2b]: A CDN improves speed and absorbs load for content served to the public. It does not speed up traffic between your own internal sites; that is a WAN design question.

## Functions: VPN, QoS and TTL [1.2c]
These are functions that many appliances perform.

| Function | What it does | Example |
| --- | --- | --- |
| VPN | Builds an encrypted tunnel across an untrusted network | A teacher connects from home |
| QoS | Classifies and queues traffic so important flows go first | Voice is prioritized over backups |
| TTL | A counter in each IP packet that every router lowers by one; at zero the packet is dropped | A routing loop cannot circulate a packet forever |

**Example:** a traceroute works by sending packets with TTL 1, 2, 3 and so on, and reading the "time exceeded" message each router sends when TTL reaches zero.

!exam[1.2c]: TTL in an IP packet counts hops, not seconds, even though its name says time. DNS also uses a TTL, and there it really is a cache lifetime in seconds.
`,
      quiz: [
        {"q":"Which device spreads web requests across a pool of servers and removes a failed server from the pool?","c":["Proxy","Load balancer","IDS","NAS"],"a":1,"why":"Load balancers distribute traffic and run health checks.","obj":"1.2a"},
        {"q":"Which storage type presents block-level disks to servers over iSCSI?","c":["NAS","SAN","CDN","DAS over SMB"],"a":1,"why":"A SAN serves blocks; a NAS serves files.","obj":"1.2a"},
        {"q":"Which appliance sits inline and can drop an attack as it happens?","c":["A network-attached storage device","An intrusion detection system","A wireless controller","An intrusion prevention system"],"a":3,"why":"An IPS is placed in the traffic path. An IDS only sees a copy and raises alerts.","obj":"1.2a"},
        {"q":"What is the main benefit of a content delivery network for a district that publishes video to families?","c":["Staff traffic between schools gets faster","Viewers download from edge servers near them, so the district's own link carries far less traffic","Video is encrypted end to end without certificates","The district no longer needs DNS"],"a":1,"why":"The CDN caches content close to viewers. Internal WAN traffic is unaffected.","obj":"1.2b"},
        {"q":"A news site is suddenly popular and its single origin server is overwhelmed. Which service spreads the load to servers near the readers?","c":["A content delivery network","A NAS","A VPN concentrator","A spanning tree root bridge"],"a":0,"why":"CDNs cache content at many edge locations, so most requests never reach the origin.","obj":"1.2b"},
        {"q":"What happens to an IP packet whose TTL reaches zero?","c":["The router sends it back to the source","The packet is delivered anyway","The router discards it and can send an ICMP time exceeded message","The router resets the TTL to 255"],"a":2,"why":"TTL limits how many routers a packet can cross, which stops endless loops.","obj":"1.2c"},
        {"q":"Voice calls break up whenever large file copies run. Which function fixes this?","c":["QoS that prioritizes voice traffic","A content delivery network","A longer TTL","A NAS"],"a":0,"why":"QoS queues delay-sensitive voice ahead of bulk transfers when the link is busy.","obj":"1.2c"}
      ] },
    "np-cloud": { title: "Cloud networking: NFV, VPCs, filtering and gateways",
      mins: 8,
      domain: D1,
      covers: ["1.3a","1.3b","1.3c","1.3d"],
      body: `
Cloud networks use the same ideas as on-premises networks, with new names. This lesson covers the building blocks; the next one covers models and connectivity.

## Network functions virtualization [1.3a]
NFV runs network functions such as routing, firewalling and load balancing as software on standard servers instead of on dedicated appliances. Cloud providers offer these functions as services you turn on.

| Traditional | Virtualized |
| --- | --- |
| A hardware firewall in a rack | A virtual firewall instance or a provider firewall service |
| Weeks to buy and install | Minutes to deploy, and easy to copy or scale |

**Example:** a district's cloud tenant gets a virtual router and firewall during setup, with no hardware shipped.

!exam[1.3a]: NFV is about the functions becoming software. Do not confuse it with SDN, which separates the control plane from the data plane and centralizes control.

## Virtual private cloud [1.3b]
A virtual private cloud (VPC, called a virtual network in Azure) is your isolated network inside a public cloud. You choose its address range, divide it into subnets, set route tables and attach gateways.

~~~
VPC 10.50.0.0/16
  public subnet   10.50.1.0/24   route 0.0.0.0/0 -> internet gateway
  private subnet  10.50.2.0/24   route 0.0.0.0/0 -> NAT gateway
~~~

!exam[1.3b]: A VPC is logically isolated, not a separate building. Plan its address range like any private network so it does not overlap with on-premises subnets you will connect to it.

## Network security groups and lists [1.3c]
Clouds filter traffic in two places. Security groups attach to instances or their network interfaces and are stateful: return traffic for an allowed connection is allowed automatically. Network security lists or network ACLs attach to subnets; in AWS they are stateless, so return traffic needs its own rule.

| | Security group | Subnet ACL (for example, AWS network ACL) |
| --- | --- | --- |
| Applies to | Instances or interfaces | A whole subnet |
| State | Stateful | Stateless (in AWS) |
| Rules | Allow rules | Allow and deny, checked in number order |

!exam[1.3c]: If replies are blocked even though the inbound rule exists, suspect a stateless list that lacks the return rule for the high client ports.

## Cloud gateways [1.3d]
Gateways connect a VPC to other networks.

| Gateway | Purpose |
| --- | --- |
| Internet gateway | Two-way internet access for public subnets |
| NAT gateway | Lets private instances start outbound connections without being reachable from the internet |
| VPN gateway | Terminates site-to-site VPN tunnels from on-premises networks |

**Example:** database servers sit in a private subnet. A NAT gateway lets them download updates while nothing on the internet can open a connection to them.

!exam[1.3d]: "Private instances need outbound internet but no inbound access" is the description of a NAT gateway. An internet gateway would make them reachable if they had public addresses.
`,
      quiz: [
        {"q":"A district rents virtual machines and patches the operating systems itself. Which model is this?","c":["SaaS","PaaS","IaaS","On-premises"],"a":2,"why":"With IaaS you run the OS and up; the provider runs the hardware and hypervisor.","obj":"1.3g"},
        {"q":"Which cloud component lets private instances reach the internet without being reachable from it?","c":["Internet gateway","NAT gateway","Load balancer","VPC peering"],"a":1,"why":"NAT gateways allow outbound connections only.","obj":"1.3d"},
        {"q":"What does network functions virtualization replace?","c":["Dedicated network appliances, with network functions running as software on standard servers","IPv4, with IPv6","Fiber cabling, with wireless links","DNS, with a hosts file"],"a":0,"why":"NFV turns firewalls, routers and load balancers into software that can be deployed and scaled quickly.","obj":"1.3a"},
        {"q":"A district deploys a load balancer in its cloud tenant in minutes, with no hardware. Which concept makes this possible?","c":["Multitenancy","Spine and leaf","Network functions virtualization","A cold site"],"a":2,"why":"The load balancer is a virtual network function.","obj":"1.3a"},
        {"q":"What does a district control inside its virtual private cloud?","c":["The provider's physical switches","The provider's power and cooling","Other customers' networks","Its address range, subnets, route tables and gateways"],"a":3,"why":"The VPC is yours to design; the hardware underneath stays with the provider.","obj":"1.3b"},
        {"q":"Why should a VPC's address range be planned with the on-premises network in mind?","c":["The provider assigns the range and it cannot be changed","VPCs can only use public addresses","VPCs cannot use private address ranges","Overlapping ranges cause routing problems once the VPC is connected by VPN or a direct link"],"a":3,"why":"Overlapping subnets on both sides of a connection make routing ambiguous.","obj":"1.3b"},
        {"q":"Which cloud filter is stateful and attaches to instances or interfaces?","c":["A security group","A route table","An internet gateway","A subnet-level network ACL in AWS"],"a":0,"why":"Security groups track connections, so replies to allowed traffic pass automatically.","obj":"1.3c"},
        {"q":"Inbound HTTPS to a subnet is allowed by its stateless network ACL, but clients never receive replies. What is missing?","c":["An outbound rule allowing the return traffic to the clients' high ports","A DNS record","A security group on the client side","A second internet gateway"],"a":0,"why":"Stateless filters judge each direction separately, so the return path needs its own rule.","obj":"1.3c"},
        {"q":"Which gateway gives instances in a public subnet two-way internet access?","c":["A NAT gateway","A VPN gateway","A DHCP relay","An internet gateway"],"a":3,"why":"An internet gateway routes traffic both ways for instances with public addresses. A NAT gateway allows only outbound connections.","obj":"1.3d"}
      ] },
    "np-cloud-models": { title: "Cloud connectivity, deployment and service models",
      mins: 7,
      domain: D1,
      covers: ["1.3e","1.3f","1.3g","1.3h"],
      body: `
This lesson covers how you reach the cloud, who owns it, how much of it you manage and how it grows.

## Connectivity options [1.3e]
| Option | How it works | Trade-off |
| --- | --- | --- |
| Site-to-site VPN | Encrypted tunnel over the internet between your firewall and the provider's VPN gateway | Cheap and quick; performance depends on the internet |
| Direct connection | A private circuit into the provider, such as AWS Direct Connect or Azure ExpressRoute | Steady latency and bandwidth; costs more and takes longer to order |

**Example:** the district starts with a VPN to its cloud tenant, then orders a direct connection when the student information system moves to the cloud and needs predictable performance.

!exam[1.3e]: "Dedicated", "private" and "consistent latency" point to a direct connection. "Quick", "low cost" and "over the internet" point to a VPN.

## Deployment models [1.3f]
| Model | Who uses the infrastructure |
| --- | --- |
| Public | Many customers share the provider's infrastructure |
| Private | One organization, on premises or hosted |
| Hybrid | On-premises systems connected and working with public cloud |
| Community | Several organizations with common needs share it, such as a group of school districts |

!exam[1.3f]: Hybrid means integrated, not just "we also have some cloud apps". The exam describes hybrid as on-premises and cloud connected and working together.

## Service models [1.3g]
The model tells you where the provider's responsibility stops.

| Model | You manage | Provider manages | Example |
| --- | --- | --- | --- |
| IaaS | Operating system, apps, data | Hardware, network, virtualization | Virtual machines |
| PaaS | Your application and data | Everything under them, including the runtime | An app platform or managed database |
| SaaS | Your data and users | The whole application | Email, office suites |

**Example:** a district that patches the operating system on its cloud servers is using IaaS. If it only uploads its web code, it is using PaaS.

!exam[1.3g]: "Users only sign in and use it; the provider patches everything" is SaaS. "We install and patch the operating system" is IaaS.

## Scalability, elasticity and multitenancy [1.3h]
| Term | Meaning |
| --- | --- |
| Scalability | The ability to grow, by adding resources (scale out) or making them bigger (scale up) |
| Elasticity | Growing and shrinking automatically with demand |
| Multitenancy | Many customers share the same physical infrastructure, isolated logically |

**Example:** the registration portal adds servers automatically during enrollment week and removes them afterward. That is elasticity.

!exam[1.3h]: Elasticity implies automatic and in both directions. A design that can grow only when someone adds capacity by hand is scalable but not elastic.
`,
      quiz: [
        {"q":"A district needs a private link to its cloud provider with steady latency. Which option fits?","c":["A guest Wi-Fi network","A client VPN on each server","A direct connection service such as ExpressRoute or Direct Connect","A site-to-site VPN over the internet"],"a":2,"why":"Direct connections use private circuits instead of the public internet.","obj":"1.3e"},
        {"q":"Which cloud connection is quickest and cheapest to set up?","c":["A leased line between two schools","A dedicated circuit into the provider","A site-to-site VPN over the internet","A satellite link to the provider"],"a":2,"why":"A VPN needs only internet access and a gateway on each side.","obj":"1.3e"},
        {"q":"Several school districts share cloud infrastructure built for their common needs. Which deployment model is this?","c":["Public cloud","Community cloud","Hybrid cloud","Private cloud"],"a":1,"why":"A community cloud is shared by organizations with common requirements.","obj":"1.3f"},
        {"q":"The district's on-premises directory and file servers are connected to and work with its public cloud tenant. Which deployment model is this?","c":["Private cloud","Community cloud","Hybrid cloud","Public cloud only"],"a":2,"why":"Hybrid means on-premises and cloud systems integrated together.","obj":"1.3f"},
        {"q":"The district uploads its own application code, and the provider runs the operating system, runtime and servers. Which model is this?","c":["PaaS","IaaS","On-premises","SaaS"],"a":0,"why":"PaaS provides the platform; the customer brings the application.","obj":"1.3g"},
        {"q":"Staff only sign in to the district's email service; the provider runs and patches everything. Which model is this?","c":["PaaS","IaaS","SaaS","Private cloud"],"a":2,"why":"With SaaS the provider delivers the complete application.","obj":"1.3g"},
        {"q":"Which term describes resources that grow and shrink automatically with demand?","c":["Scalability by hand","Hybrid","Multitenancy","Elasticity"],"a":3,"why":"Elastic resources follow demand in both directions without manual work.","obj":"1.3h"},
        {"q":"What does multitenancy mean in a public cloud?","c":["Each customer gets dedicated hardware","Many customers share the same physical infrastructure, kept apart logically","One customer owns a whole data center","Customers share one login"],"a":1,"why":"Logical isolation lets providers serve many tenants on shared hardware.","obj":"1.3h"}
      ] },
    "np-ports": { title: "Ports, protocols and IP protocol types",
      mins: 9,
      domain: D1,
      covers: ["1.4a","1.4b"],
      body: `
Expect several questions that are simply "which port". Learn them in groups, with the secure version next to the plain one.

## The port and protocol table [1.4a]
A port number identifies the service a TCP or UDP segment is meant for. Servers listen on well-known ports (0 to 1023) and registered ports; clients use high, temporary ports.

| Port | Protocol | Port | Protocol |
| --- | --- | --- | --- |
| 20, 21 | FTP (data, control) | 389 | LDAP |
| 22 | SSH, SFTP | 443 | HTTPS |
| 23 | Telnet | 445 | SMB |
| 25 | SMTP (server to server) | 514 | Syslog |
| 53 | DNS | 587 | SMTPS (secure submission) |
| 67, 68 | DHCP server, client | 636 | LDAPS |
| 69 | TFTP | 1433 | Microsoft SQL Server |
| 80 | HTTP | 3389 | RDP |
| 123 | NTP | 5060, 5061 | SIP, SIP over TLS |
| 161, 162 | SNMP, SNMP traps | | |

**Example:** a firewall rule for Remote Desktop must allow TCP 3389. A rule for 3398 does nothing for RDP.

[[try:ports]]

!exam[1.4a]: Pair each insecure protocol with its secure replacement: Telnet 23 to SSH 22, FTP 20/21 to SFTP 22, HTTP 80 to HTTPS 443, LDAP 389 to LDAPS 636, SNMPv2c to SNMPv3 (same ports 161 and 162).

## IP protocol types [1.4b]
Not everything uses ports. Some protocols ride directly in IP, identified by the protocol number in the IP header.

| Protocol | IP protocol number | Purpose |
| --- | --- | --- |
| ICMP | 1 | Ping, unreachable and time exceeded messages |
| TCP | 6 | Reliable, connection-oriented transport |
| UDP | 17 | Fast, connectionless transport |
| GRE | 47 | Generic tunnels, no encryption by itself |
| ESP | 50 | IPsec encryption and integrity |
| AH | 51 | IPsec integrity only, no encryption |

IPsec also uses IKE, on UDP 500 (and 4500 through NAT), to agree on keys.

!exam[1.4b]: GRE tunnels are not encrypted. If a question needs a private, encrypted tunnel, GRE alone is wrong; GRE over IPsec, or IPsec itself, is right.
`,
      quiz: [
        {"q":"Which port does RDP use?","c":["22","443","3389","5060"],"a":2,"why":"Remote Desktop Protocol listens on TCP 3389.","obj":"1.4a"},
        {"q":"Which protocol is the secure replacement for LDAP on port 389?","c":["LDAPS on 636","Kerberos on 88","SMB on 445","SFTP on 22"],"a":0,"why":"LDAP over TLS uses 636.","obj":"1.4a"},
        {"q":"Which port does SNMP use for traps sent by devices to the manager?","c":["TCP 514","UDP 161","UDP 162","TCP 389"],"a":2,"why":"Managers poll agents on 161; agents send traps to the manager on 162.","obj":"1.4a"},
        {"q":"Which secure protocol replaces Telnet for device management?","c":["LDAPS on port 636","SFTP on port 990","SSH on port 22","HTTPS on port 443"],"a":2,"why":"SSH encrypts the whole session. Telnet sends everything, including passwords, in clear text.","obj":"1.4a"},
        {"q":"Which IP protocol provides encryption for IPsec?","c":["ESP","AH","GRE","ICMP"],"a":0,"why":"ESP encrypts and authenticates. AH only protects integrity.","obj":"1.4b"},
        {"q":"A site-to-site tunnel built with GRE alone carries confidential data. What is the problem?","c":["GRE only works on IPv6","GRE does not encrypt, so the data crosses the internet readable","GRE cannot carry IP packets","GRE uses TCP port 47, which is blocked"],"a":1,"why":"GRE is protocol 47, not a port, and has no encryption. Add IPsec for confidentiality.","obj":"1.4b"}
      ],
      tries: { "ports": { "goal": "Find which of ports 22, 23, 80, 443 and 3389 are open on the server at 10.0.0.5, using nmap from the Linux host.", "devices": (L) => { K.ios(L, "SW1", "switch", 220, 70); K.linux(L, "TECH", 110, 210, { ip: "10.0.0.20", mask: "255.255.255.0" }); K.server(L, "SRV1", 330, 210, { ip: "10.0.0.5", mask: "255.255.255.0" }, { services: { tcp: [22, 443, 3389], udp: [] } }); K.link(L, "SW1", G("1/0/1"), "TECH"); K.link(L, "SW1", G("1/0/2"), "SRV1"); return { start: "TECH", devices: ["TECH"] }; }, "check": (c) => K.ran(c, /^nmap\b.*10\.0\.0\.5/), "hint": "{{nmap -p 22,23,80,443,3389 10.0.0.5}}", "solution": ["nmap -p 22,23,80,443,3389 10.0.0.5"], "obj": ["1.4a"] } } },
    "np-media": { title: "Traffic types, wireless media and wired media",
      mins: 7,
      domain: D1,
      covers: ["1.4c","1.5a","1.5b"],
      body: `
## Traffic types [1.4c]
Traffic type describes how many receivers one transmission is meant for.

| Type | One sender to | Example |
| --- | --- | --- |
| Unicast | One receiver | A web request |
| Broadcast | Every host in the local subnet (IPv4 only) | ARP request, DHCP discover |
| Multicast | Hosts that joined a group | IPTV, OSPF hellos to 224.0.0.5 |
| Anycast | The nearest of several devices sharing one address | Public DNS resolvers, CDNs |

**Example:** a campus video system sends one multicast stream; only classrooms that join the group receive it, and switches with IGMP snooping keep it off other ports.

!exam[1.4c]: IPv6 has no broadcast. Jobs that used broadcast in IPv4 use multicast in IPv6, such as neighbor discovery sent to solicited-node multicast addresses.

## Wireless media [1.5a]
| Medium | Notes |
| --- | --- |
| 802.11 Wi-Fi | Unlicensed 2.4, 5 and 6 GHz bands |
| Cellular (4G LTE, 5G) | Carrier networks; good for backup links, buses and remote sites |
| Satellite | Geostationary: wide coverage but about 600 ms round trip. Low earth orbit: much lower latency |

| Standard | Name | Bands | Notable feature |
| --- | --- | --- | --- |
| 802.11n | Wi-Fi 4 | 2.4 and 5 GHz | MIMO, 40 MHz channels |
| 802.11ac | Wi-Fi 5 | 5 GHz only | 80 and 160 MHz channels, downlink MU-MIMO |
| 802.11ax | Wi-Fi 6 | 2.4 and 5 GHz | OFDMA for busy networks |
| 802.11ax | Wi-Fi 6E | adds 6 GHz | Clean spectrum, WPA3 required |
| 802.11be | Wi-Fi 7 | 2.4, 5 and 6 GHz | 320 MHz channels, multi-link operation |

!exam[1.5a]: 802.11ac is 5 GHz only. A dual-band question about Wi-Fi 5 is a trap; 802.11n and 802.11ax are the dual-band standards.

## Wired media [1.5b]
| Medium | Speed and reach | Notes |
| --- | --- | --- |
| Cat 5e | 1 Gbps, 100 m | Minimum for gigabit |
| Cat 6 | 1 Gbps at 100 m; 10 Gbps to about 55 m | |
| Cat 6A | 10 Gbps, 100 m | Common for new installs |
| Cat 8 | 25 or 40 Gbps, 30 m | Data center runs |
| Multimode fiber (OM3, OM4) | 10 Gbps to 300 to 400 m | Orange or aqua jacket |
| Single-mode fiber (OS2) | 10 Gbps to 10 km and beyond | Usually yellow |
| Direct attach copper (twinax) | 10 to 100 Gbps, a few meters | Inside or between racks |
| Coaxial (RG-6) | Cable internet | F-type connectors |

Jackets matter too: plenum-rated cable for air-handling spaces above ceilings, riser-rated for vertical runs between floors.

**Example:** two buildings 300 m apart need 10 Gbps. Copper stops at 100 m, so the answer is OM4 multimode with SR optics or single-mode with LR optics.

!exam[1.5b]: Twisted pair is limited to 100 m for Ethernet whatever the category. A run longer than that needs fiber or a switch in between, never a higher category of copper.
`,
      quiz: [
        {"q":"Which traffic type does DHCP discover use?","c":["Unicast","Multicast","Broadcast","Anycast"],"a":2,"why":"The client has no address and does not know the server, so it broadcasts.","obj":"1.4c"},
        {"q":"Which transceiver supports 10 Gbps?","c":["SFP","SFP+","GBIC","RJ11"],"a":1,"why":"SFP+ is the 10 Gbps form factor.","obj":"1.5c"},
        {"q":"Which traffic type sends one stream that only the hosts that joined a group receive?","c":["Anycast","Broadcast","Multicast","Unicast"],"a":2,"why":"Multicast delivers to group members only. Broadcast reaches every host in the subnet.","obj":"1.4c"},
        {"q":"Which Wi-Fi standard works only in the 5 GHz band?","c":["802.11ax (Wi-Fi 6)","802.11ac (Wi-Fi 5)","802.11g","802.11n (Wi-Fi 4)"],"a":1,"why":"Wi-Fi 5 is 5 GHz only. Wi-Fi 4 and Wi-Fi 6 use both 2.4 and 5 GHz.","obj":"1.5a"},
        {"q":"A bus garage needs a backup internet link quickly, and it has strong 5G coverage. Which medium fits?","c":["Cat 8 copper","Infrared","Cellular","Geostationary satellite"],"a":2,"why":"Cellular routers give fast, cheap failover where coverage is good.","obj":"1.5a"},
        {"q":"Which cable is required in the air-return space above a drop ceiling?","c":["Non-plenum PVC cable","Direct burial cable","Plenum-rated cable","Coaxial cable"],"a":2,"why":"Plenum jackets resist fire and give off less toxic smoke in spaces that move building air.","obj":"1.5b"},
        {"q":"What is the longest standard Ethernet run over Cat 6A?","c":["300 meters","100 meters","55 meters","1 kilometer"],"a":1,"why":"Every twisted pair category is limited to 100 m for Ethernet. Cat 6A supports 10 Gbps over that full distance.","obj":"1.5b"}
      ] },
    "np-transceivers": { title: "Transceivers and connectors",
      mins: 5,
      domain: D1,
      covers: ["1.5c","1.5d"],
      body: `
## Transceivers [1.5c]
A transceiver is the pluggable module that turns a switch port's signals into light or electrical signals for a specific medium. Two things must match: the protocol (Ethernet or Fibre Channel) and, for fiber, the wavelength and fiber type at both ends.

| Form factor | Typical speed |
| --- | --- |
| SFP | 1 Gbps |
| SFP+ | 10 Gbps |
| SFP28 | 25 Gbps |
| QSFP+ | 40 Gbps |
| QSFP28 | 100 Gbps |

| Optic | Fiber | Wavelength | Reach |
| --- | --- | --- | --- |
| SR (short range) | Multimode | 850 nm | Hundreds of meters |
| LR (long range) | Single-mode | 1310 nm | About 10 km |
| ER (extended range) | Single-mode | 1550 nm | About 40 km |

**Example:** a new link has an SR optic on one switch and an LR optic on the other. The link never comes up, because the wavelengths and fiber types do not match.

!exam[1.5c]: Transceivers are protocol specific. A Fibre Channel SFP+ will not bring up an Ethernet port even though it fits the slot, and an SR optic cannot talk to an LR optic.

## Connector types [1.5d]
| Connector | Medium | How to recognize it |
| --- | --- | --- |
| RJ45 | Twisted pair | Eight pins, Ethernet |
| RJ11 | Twisted pair | Four or six positions, phone and DSL lines |
| LC | Fiber | Small, square, latch; used on SFP modules |
| SC | Fiber | Larger square push-pull connector |
| ST | Fiber | Round bayonet twist-lock, older installs |
| MPO | Fiber | Many fibers in one rectangular ferrule, for 40 and 100 Gbps |
| F-type | Coaxial | Threaded, cable modems and TV |
| BNC | Coaxial | Bayonet twist-lock, older networks and video |

!exam[1.5d]: LC is the small fiber connector found on SFP and SFP+ modules. SC is the larger push-pull connector, and ST is the round twist-lock one; do not mix them up in picture questions.
`,
      quiz: [
        {"q":"Which transceiver form factor carries 100 Gbps?","c":["SFP+","QSFP28","QSFP+","SFP"],"a":1,"why":"QSFP28 is 100 Gbps; QSFP+ is 40 Gbps.","obj":"1.5c"},
        {"q":"A link has a short-range optic at one end and a long-range optic at the other. What happens?","c":["The link does not come up because the optics use different wavelengths and fiber types","The link works but only one way","The link runs at the lower speed","The link works after a reboot"],"a":0,"why":"Both ends must use matching optics for the installed fiber.","obj":"1.5c"},
        {"q":"Which fiber connector is small, square and latched, and is used on most SFP modules?","c":["SC","BNC","LC","ST"],"a":2,"why":"LC connectors are the small form factor connectors on SFP modules.","obj":"1.5d"},
        {"q":"Which connector carries many fibers in one ferrule for 40 and 100 Gbps links?","c":["MPO","ST","F-type","RJ45"],"a":0,"why":"MPO connectors bundle 12 or more fibers, which parallel optics need.","obj":"1.5d"}
      ] },
    "np-topologies": { title: "Topologies, architectures and traffic flows",
      mins: 9,
      domain: D1,
      covers: ["1.6a","1.6b","1.6c","1.6d","1.6e"],
      body: `
## Mesh, star and hybrid [1.6a]
| Topology | Shape | Strength | Weakness |
| --- | --- | --- | --- |
| Star, or hub and spoke | Every node connects to a center | Simple, cheap, easy to manage | The center is a single point of failure |
| Full mesh | Every node connects to every other | Most redundancy | Needs n(n-1)/2 links |
| Partial mesh | Only important nodes interconnect | Balances cost and redundancy | Some paths take more hops |
| Hybrid | A mix, such as stars joined by a mesh core | Fits real networks | More to document |

**Worked example:** five sites in a full mesh need 5 times 4 divided by 2, which is 10 links. Ten sites would need 45.

!exam[1.6a]: Hub and spoke is the WAN name for a star. If the question says every branch connects only to headquarters, the answer is hub and spoke, not mesh.

## Spine and leaf [1.6b]
Spine and leaf is a data center design. Every leaf switch (where servers connect) links to every spine switch, and leaves never link to each other. Any server reaches any other in the same number of hops, which gives predictable latency for server-to-server traffic.

~~~
spine1 links to: leaf1 leaf2 leaf3
spine2 links to: leaf1 leaf2 leaf3
leaf to leaf:    no links
spine to spine:  no links
~~~

!exam[1.6b]: Spine and leaf is built for east-west traffic between servers. Three-tier designs were built for north-south traffic from users to the core.

## Point to point [1.6c]
A point-to-point link joins exactly two endpoints, such as a leased line between two buildings or a wireless bridge across a parking lot. One central radio serving several remote sites is point to multipoint.

**Example:** a /30 or /31 subnet on a router-to-router link is a point-to-point design: only two addresses are needed.

!exam[1.6c]: Two directional antennas aimed at each other across a campus make a point-to-point link; adding a third building to the same central radio makes it point to multipoint.

## Three-tier and collapsed core [1.6d]
| Layer | Job |
| --- | --- |
| Core | Fast transport between distribution blocks, no filtering |
| Distribution | Routing between VLANs, policy, redundancy toward access |
| Access | Where users and devices connect; PoE, port security |

A collapsed core merges core and distribution into one redundant pair of switches. Small and medium sites use it to save hardware.

!exam[1.6d]: Policy and inter-VLAN routing belong at the distribution layer. The core should only move traffic quickly, so "apply ACLs at the core" is usually the wrong answer.

## Traffic flows [1.6e]
| Flow | Direction | Example |
| --- | --- | --- |
| North-south | In and out of the data center or network | A student opening a cloud app |
| East-west | Between systems inside the data center | A web server querying a database |

!exam[1.6e]: Modern data centers carry more east-west than north-south traffic, which is why spine and leaf replaced three-tier designs there.
`,
      quiz: [
        {"q":"How many links does a full mesh of six sites need?","c":["15","12","30","6"],"a":0,"why":"n(n-1)/2 = 6 times 5 divided by 2 = 15.","obj":"1.6a"},
        {"q":"Every school connects only to the district office, which is a single point of failure. Which topology is this?","c":["Spine and leaf","Partial mesh","Hub and spoke","Full mesh"],"a":2,"why":"All traffic between spokes passes through the hub.","obj":"1.6a"},
        {"q":"In a spine and leaf design, what does each leaf switch connect to?","c":["Every other leaf switch","Every spine switch","Only one spine switch","Only the internet router"],"a":1,"why":"Full leaf-to-spine connections give every server the same hop count to every other server.","obj":"1.6b"},
        {"q":"Which traffic pattern is spine and leaf designed for?","c":["Wireless roaming","North-south traffic from users only","Dial-up access","East-west traffic between servers"],"a":3,"why":"It keeps server-to-server latency low and predictable.","obj":"1.6b"},
        {"q":"A single radio link connects the high school to the stadium press box. Which topology is this?","c":["Point to multipoint","Full mesh","Spine and leaf","Point to point"],"a":3,"why":"Exactly two endpoints make a point-to-point link.","obj":"1.6c"},
        {"q":"Why is a /31 or /30 subnet enough for a router-to-router WAN link?","c":["Routers cannot use larger subnets","WAN links need no addresses","A point-to-point link has only two endpoints that need addresses","It improves the link's speed"],"a":2,"why":"Two endpoints need two usable addresses.","obj":"1.6c"},
        {"q":"Which layer of the three-tier model handles inter-VLAN routing and policy?","c":["Physical","Core","Access","Distribution"],"a":3,"why":"Distribution aggregates access switches and applies policy; the core just moves traffic fast.","obj":"1.6d"},
        {"q":"What is a collapsed core?","c":["A wireless-only core","A core switch that failed","A design with no redundancy at all","A design where one pair of switches does both core and distribution work"],"a":3,"why":"Smaller sites merge the two upper layers to save cost.","obj":"1.6d"},
        {"q":"A web server sends a query to a database server in the same data center. What kind of traffic is this?","c":["Broadcast","North-south","Out of band","East-west"],"a":3,"why":"Traffic between systems inside the data center is east-west.","obj":"1.6e"},
        {"q":"A student's laptop reaches a cloud-hosted learning platform. Relative to the district data center, what flow is this?","c":["North-south","Point to point","Multicast","East-west"],"a":0,"why":"Traffic entering or leaving the network or data center is north-south.","obj":"1.6e"}
      ] },
    "np-ipv4": { title: "IPv4 addressing, subnetting and classes",
      mins: 6,
      domain: D1,
      covers: ["1.7a","1.7b","1.7c"],
      body: `
## Public, private and special addresses [1.7a]
Public addresses are unique on the internet. Private addresses (RFC 1918) can be reused inside any organization and reach the internet through NAT.

| Range | Use |
| --- | --- |
| 10.0.0.0/8 | Private |
| 172.16.0.0/12 (172.16.0.0 to 172.31.255.255) | Private |
| 192.168.0.0/16 | Private |
| 169.254.0.0/16 | APIPA: self-assigned when DHCP fails |
| 127.0.0.0/8 | Loopback, tests the local TCP/IP stack |

**Example:** a laptop showing 169.254.33.7 never reached a DHCP server. Check the DHCP service, the relay and the VLAN before anything else.

!exam[1.7a]: 172.32.0.1 is public. The private 172 range stops at 172.31.255.255, a favorite distractor.

## Subnetting and VLSM [1.7b]
A subnet mask splits an address into network bits and host bits. Usable hosts = 2 to the power of host bits, minus 2 (network and broadcast).

| Prefix | Mask | Block size | Usable hosts |
| --- | --- | --- | --- |
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /29 | 255.255.255.248 | 8 | 6 |
| /30 | 255.255.255.252 | 4 | 2 |

**Worked example:** find the subnet of 172.16.45.200/20. A /20 mask is 255.255.240.0, so the third octet moves in blocks of 256 minus 240, which is 16: 0, 16, 32, 48. The value 45 sits in the block starting at 32, so the network is 172.16.32.0 and the broadcast is 172.16.47.255.

VLSM (variable length subnet masking) gives each subnet the size it needs. Assign the biggest subnets first so the blocks line up.

**Worked example:** split 192.168.50.0/24 for 60, 25 and 10 hosts. 60 hosts need a /26 (.0 to .63), 25 need a /27 (.64 to .95) and 10 need a /28 (.96 to .111). The rest of the /24 stays free.

!exam[1.7b]: Subtract 2 for usable hosts, except on /31 point-to-point links, which use both addresses. "How many hosts in a /27?" is 30, not 32.

## Address classes [1.7c]
Classful addressing is obsolete (CIDR replaced it), but the exam still asks about it.

| Class | First octet | Default mask | Use |
| --- | --- | --- | --- |
| A | 1 to 126 | /8 | Large networks |
| B | 128 to 191 | /16 | Medium networks |
| C | 192 to 223 | /24 | Small networks |
| D | 224 to 239 | none | Multicast |
| E | 240 to 255 | none | Experimental |

!exam[1.7c]: 127 belongs to no usable class because it is reserved for loopback, so class A ends at 126 in most answer choices.
`,
      quiz: [
        {"q":"A PC has the address 169.254.10.20. What does it mean?","c":["The PC is in the loopback range","The PC did not get a DHCP lease and assigned itself an automatic private address","The PC is using a multicast address","The PC has a valid public address"],"a":1,"why":"APIPA addresses only work on the local link.","obj":"1.7a"},
        {"q":"Which address is private?","c":["11.0.0.1","172.20.5.9","172.32.5.9","192.169.1.1"],"a":1,"why":"172.16.0.0 to 172.31.255.255 is private; the others are public.","obj":"1.7a"},
        {"q":"What is the network address of 10.10.77.130/26?","c":["10.10.77.128","10.10.77.130","10.10.77.192","10.10.77.64"],"a":0,"why":"/26 blocks are 64 wide: .0, .64, .128, .192. 130 falls in the .128 block.","obj":"1.7b"},
        {"q":"Which mask gives at least 500 hosts with the least waste?","c":["255.255.254.0 (/23)","255.255.255.0 (/24)","255.255.252.0 (/22)","255.255.255.128 (/25)"],"a":0,"why":"A /23 gives 510 hosts. A /24 gives only 254, and a /22 wastes more than 500 addresses.","obj":"1.7b"},
        {"q":"What is the default mask of a class B address such as 150.10.4.1?","c":["255.255.255.255","255.255.0.0","255.255.255.0","255.0.0.0"],"a":1,"why":"Class B (128 to 191) defaults to /16.","obj":"1.7c"},
        {"q":"Which class is reserved for multicast?","c":["Class C","Class A","Class D","Class E"],"a":2,"why":"224 to 239 is the multicast range, class D.","obj":"1.7c"}
      ] },
    "np-modern": { title: "SDN, SD-WAN, VXLAN, zero trust and IPv6 use cases",
      mins: 11,
      domain: D1,
      covers: ["1.8a","1.8b","1.8c","1.8f"],
      body: `
## SDN and SD-WAN [1.8a]
Software-defined networking separates the control plane (deciding where traffic goes) from the data plane (forwarding it) and centralizes control in a controller. SD-WAN applies that idea to the WAN.

| SD-WAN feature | Meaning |
| --- | --- |
| Application aware | Recognizes apps and steers each by policy |
| Transport agnostic | Uses broadband, LTE, MPLS or anything else, together |
| Central policy management | Rules are set once in the controller |
| Zero-touch provisioning | A new edge device configures itself when plugged in |

**Example:** video calls go over the best-performing link at each moment while backups use the cheapest one.

!exam[1.8a]: SD-WAN is about choosing paths across many transports by policy. It does not encrypt by itself, and it is not a replacement for VLANs.

## VXLAN [1.8b]
VXLAN carries layer 2 frames inside UDP packets (port 4789) across a layer 3 network. Its 24-bit segment ID (VNI) allows about 16 million segments, far more than the 4,094 VLANs of 802.1Q.

| | VLAN | VXLAN |
| --- | --- | --- |
| ID size | 12 bits (4,094 usable) | 24 bits (about 16 million) |
| Travels over | Layer 2 trunks | Any IP network |
| Typical use | Campus segmentation | Data center interconnect, multitenant clouds |

!exam[1.8b]: VXLAN stretches layer 2 over layer 3, not the other way around. If the question says "extend a layer 2 segment between data centers over a routed network", the answer is VXLAN.

## Zero trust architecture [1.8c]
Zero trust drops the idea that the inside network is safe. Every request is authenticated and authorized by policy, using identity, device health and context, with least privilege access.

| Principle | In practice |
| --- | --- |
| Policy-based authentication | Sign-in checks identity, device and risk every time |
| Authorization | Access to one app at a time, not the whole network |
| Least privilege | Users get only what their role needs |

!exam[1.8c]: A VPN that puts users "on the network" with broad access is the opposite of zero trust. Zero trust grants access per application after verification.

## IPv6 addressing use cases [1.8f]
IPv6 exists mainly because IPv4 ran out of addresses. Its 128-bit addresses are written as eight groups of four hex digits.

| IPv6 term | Example or range | Notes |
| --- | --- | --- |
| Global unicast | 2000::/3 | Routable on the internet |
| Link-local | fe80::/10 | Automatic on every interface, never routed |
| Unique local | fc00::/7 (in practice fd00::/8) | Private addressing |
| Multicast | ff00::/8 | Replaces broadcast |
| Abbreviation | 2001:db8:0:0:0:0:0:1 = 2001:db8::1 | Drop leading zeros; use :: once |

Networks run IPv4 and IPv6 together during the transition:

| Method | How it helps |
| --- | --- |
| Dual stack | Devices run both protocols side by side |
| Tunneling | IPv6 rides inside IPv4 across IPv4-only networks |
| NAT64 | Lets IPv6-only clients reach IPv4-only servers |

[[try:v6]]

!exam[1.8f]: The double colon may appear only once in an address. 2001:db8::1::2 is invalid because nobody could tell how many zero groups each :: hides.
`,
      quiz: [
        {"q":"Which technology picks the best WAN path per application across broadband and LTE links?","c":["VXLAN","SD-WAN","MPLS","GRE"],"a":1,"why":"SD-WAN steers traffic by policy over multiple transports.","obj":"1.8a"},
        {"q":"What is the core idea of zero trust?","c":["Trust everything inside the firewall","Verify every request regardless of network location","Use only VPNs","Block all cloud apps"],"a":1,"why":"Zero trust removes implicit trust based on location.","obj":"1.8c"},
        {"q":"What does zero-touch provisioning mean for SD-WAN?","c":["A new edge device downloads its configuration and policy automatically when plugged in","The device has no management interface","The WAN never needs any devices","Policies are typed by hand on each router"],"a":0,"why":"ZTP lets a non-technical person plug in the box at a new site.","obj":"1.8a"},
        {"q":"How many segment IDs can VXLAN address?","c":["4,094, the same as VLANs","About 65,000","256","About 16 million, with a 24-bit VNI"],"a":3,"why":"The 24-bit VNI is why VXLAN scales in large data centers and clouds.","obj":"1.8b"},
        {"q":"What does VXLAN carry across an IP network?","c":["DNS zone transfers","Wi-Fi beacons","Layer 2 frames, encapsulated in UDP","Layer 3 routes, encapsulated in TCP"],"a":2,"why":"VXLAN wraps Ethernet frames in UDP so a layer 2 segment can span a routed network.","obj":"1.8b"},
        {"q":"Under zero trust, how is a request from inside the district network treated?","c":["It is blocked automatically","It is verified and authorized like any other request","It is trusted because it comes from inside","It bypasses multifactor authentication"],"a":1,"why":"Location grants no trust; identity, device and policy decide.","obj":"1.8c"},
        {"q":"Which IPv6 transition method lets IPv6-only clients reach IPv4-only servers?","c":["NAT64","VXLAN","Link-local addressing","Dual stack"],"a":0,"why":"NAT64 translates between the two protocols at a gateway.","obj":"1.8f"},
        {"q":"Which IPv6 address type is created automatically on every interface and never routed?","c":["Link-local, in fe80::/10","Multicast, in ff00::/8","Unique local, in fd00::/8","Global unicast, in 2000::/3"],"a":0,"why":"Link-local addresses are used for neighbor discovery and next hops on the local link.","obj":"1.8f"}
      ],
      tries: { "v6": { "goal": "On the Linux host, show the IPv6 link-local address of ens33 and the IPv4 routes.", "devices": (L) => { K.ios(L, "SW1", "switch", 220, 70); K.linux(L, "TECH", 220, 210, { ip: "10.0.0.20", mask: "255.255.255.0", gw: "10.0.0.1" }); K.link(L, "SW1", G("1/0/1"), "TECH"); return { start: "TECH", devices: ["TECH"] }; }, "check": (c) => K.ran(c, /^ip (-br )?a/) && K.ran(c, /^ip r(oute)?/), "hint": "{{ip a}} shows addresses (look for inet6 fe80::), {{ip route}} shows routes.", "solution": ["ip a", "ip route"], "obj": ["1.8f"] } } },
    "np-modern-2": { title: "SASE, SSE and infrastructure as code",
      mins: 4,
      domain: D1,
      covers: ["1.8d","1.8e"],
      body: `
## SASE and SSE [1.8d]
Secure access service edge (SASE) delivers networking and security together from the cloud, close to users wherever they are. Security service edge (SSE) is the security half on its own.

| Component | SSE | SASE |
| --- | --- | --- |
| Secure web gateway (filtering web traffic) | Yes | Yes |
| Cloud access security broker (controlling cloud app use) | Yes | Yes |
| Zero trust network access (per-app access instead of VPN) | Yes | Yes |
| Firewall as a service | Often | Yes |
| SD-WAN | No | Yes |

**Example:** staff laptops at home and in schools send web traffic to the same cloud security service, so filtering and policy are identical everywhere without backhauling traffic to the district office.

!exam[1.8d]: SASE equals SD-WAN plus SSE. If the option includes SD-WAN, it is SASE; if it is only cloud-delivered security, it is SSE.

## Infrastructure as code [1.8e]
Infrastructure as code (IaC) keeps network and server configuration as files and applies them with tools such as Ansible or Terraform.

| Practice | What it gives you |
| --- | --- |
| Playbooks, templates, reusable tasks | The same change applied the same way every time |
| Configuration drift detection | Devices that no longer match the code are flagged |
| Dynamic inventories | The device list comes from a live source instead of a hand-made list |
| Version control in a central repository | Every change has an author, a date and a reason, and can be rolled back |
| Branching and conflict identification | Changes are tested on a branch and conflicts are caught before merging |

**Example:** NTP servers for 200 switches change. One edit to a template, reviewed on a branch and merged, updates every switch the same way, and the history shows who changed it.

!exam[1.8e]: IaC does not remove the need for testing or backups. It makes changes repeatable and reviewable; a bad change in code spreads quickly, so test it first.
`,
      quiz: [
        {"q":"What does SASE add on top of SSE?","c":["SD-WAN networking","A secure web gateway","A cloud access security broker","Zero trust network access"],"a":0,"why":"SSE is the security set; SASE adds SD-WAN.","obj":"1.8d"},
        {"q":"Which SSE component controls which cloud applications staff may use and what data they can upload?","c":["An internet gateway","A DHCP relay","A cloud access security broker","A spine switch"],"a":2,"why":"A CASB sits between users and cloud apps to enforce policy.","obj":"1.8d"},
        {"q":"Which infrastructure as code practice shows who changed a configuration and lets you roll it back?","c":["Keeping the configuration in a version control repository","Making changes directly on each device","Disabling logging","Emailing configuration files"],"a":0,"why":"Version control records each change and its author, and old versions can be restored.","obj":"1.8e"},
        {"q":"A switch's running configuration no longer matches the template in the repository. What is this called?","c":["Jitter","Multitenancy","Elasticity","Configuration drift"],"a":3,"why":"Drift detection compares devices with the source of truth and flags differences.","obj":"1.8e"}
      ] },
    "np-routing": { title: "Static routing, dynamic routing and route selection",
      mins: 10,
      domain: D2,
      covers: ["2.1a","2.1b","2.1c"],
      body: `
A router forwards each packet by looking up its destination in the routing table. Routes get there three ways: directly connected interfaces, static routes typed by an administrator, and dynamic routes learned from a routing protocol.

## Static routing [2.1a]
A static route is a fixed entry: destination network, mask and next hop (or exit interface). A default route, 0.0.0.0/0, matches anything with no better route.

~~~
ip route 10.30.0.0 255.255.0.0 10.0.12.2     (network route)
ip route 0.0.0.0 0.0.0.0 203.0.113.1         (default route to the provider)
sudo ip route add default via 10.0.0.1       (the same idea on Linux)
~~~

| Good fit | Poor fit |
| --- | --- |
| A branch with one way out | Large networks that change often |
| A default route to the internet provider | Networks with several redundant paths |

[[try:route]]

!exam[2.1a]: Static routes do not adapt. If the next hop fails, traffic is dropped unless a backup route exists, such as a floating static route with a higher administrative distance.

## Dynamic routing [2.1b]
Routing protocols let routers share what they know and adjust when links fail.

| Protocol | Type | Metric | Where |
| --- | --- | --- | --- |
| RIP | Distance vector | Hop count (max 15) | Legacy, small networks |
| OSPF | Link state | Cost from bandwidth | Inside an organization, multi-vendor |
| EIGRP | Advanced distance vector | Bandwidth and delay | Inside an organization, originally Cisco |
| BGP | Path vector | Path attributes | Between organizations and on the internet |

**Example:** a district with 30 schools runs OSPF internally so new subnets appear everywhere automatically, and uses BGP only if it connects to two internet providers.

!exam[2.1b]: BGP is the only exterior gateway protocol on the list. If the question mentions routing between ISPs or autonomous systems, answer BGP, never OSPF or EIGRP.

## Route selection [2.1c]
When several routes could match, a router decides in this order:

1. **Longest prefix:** the most specific match wins, whatever its source.
2. **Administrative distance:** for the same prefix from different sources, the most trusted source wins.
3. **Metric:** for the same prefix from the same protocol, the lowest metric wins; ties can load-balance.

| Source | Default administrative distance (Cisco) |
| --- | --- |
| Connected | 0 |
| Static | 1 |
| eBGP | 20 |
| EIGRP | 90 |
| OSPF | 110 |
| RIP | 120 |

**Worked example:** a router has 10.20.0.0/16 from OSPF with cost 20 and 10.20.40.0/24 from OSPF with cost 30. A packet to 10.20.40.25 uses the /24, because prefix length is checked before metric.

!exam[2.1c]: Administrative distance only breaks ties between routes to the same prefix and length. A /24 static route never "loses" to a /16 OSPF route; they are different prefixes.
`,
      quiz: [
        {"q":"Which protocol routes between internet service providers?","c":["OSPF","RIP","BGP","EIGRP"],"a":2,"why":"BGP is the exterior gateway protocol of the internet.","obj":"2.1b"},
        {"q":"What does the route 0.0.0.0/0 match?","c":["Only private addresses","Only multicast traffic","Only the 0.0.0.0 address","Any destination that no more specific route matches"],"a":3,"why":"The default route catches everything else, usually toward the internet.","obj":"2.1a"},
        {"q":"The next hop of a static route goes down and there is no other route. What happens to traffic for that network?","c":["It is sent to the DNS server","The router floods it out every interface","It is dropped, because static routes do not reroute by themselves","A routing protocol finds a new path automatically"],"a":2,"why":"Static routes need a backup route configured if failover is wanted.","obj":"2.1a"},
        {"q":"Which routing protocol uses hop count and stops at 15 hops?","c":["RIP","EIGRP","BGP","OSPF"],"a":0,"why":"RIP's hop limit is why it suits only small networks.","obj":"2.1b"},
        {"q":"A router has the same prefix from EIGRP (distance 90) and OSPF (distance 110). Which is installed?","c":["Neither","The EIGRP route","The OSPF route","Both, load-balanced"],"a":1,"why":"Lower administrative distance is more trusted.","obj":"2.1c"},
        {"q":"Which is compared first when a router picks a route for a packet?","c":["The age of the route","The administrative distance","The metric","The longest matching prefix"],"a":3,"why":"Prefix length decides first; distance and metric only compare routes to the same prefix.","obj":"2.1c"}
      ],
      tries: { "route": { "goal": "The Linux server has no default route. Add one through 10.0.0.1 and ping 10.9.9.9 on the far network.", "devices": (L) => { K.ios(L, "R1", "router", 300, 70, ["interface g0/0/0", "ip address 10.0.0.1 255.255.255.0", "no shutdown", "interface loopback 9", "ip address 10.9.9.9 255.255.255.255"]); K.linux(L, "SRV", 300, 210, { ip: "10.0.0.30", mask: "255.255.255.0" }, { hostname: "web01" }); K.link(L, "R1", G("0/0/0"), "SRV"); return { start: "SRV", devices: ["SRV"] }; }, "check": (c) => c.dev("SRV").cfg.nics[0].gw === K.p("10.0.0.1") && K.ping(c.lab, "SRV", "10.9.9.9"), "hint": "{{sudo ip route add default via 10.0.0.1}} (the password is student), then {{ping -c 2 10.9.9.9}}.", "solution": ["sudo ip route add default via 10.0.0.1", "student", "ping -c 2 10.9.9.9"], "obj": ["2.1a"] } } },
    "np-nat-fhrp": { title: "NAT, first hop redundancy, virtual IPs and subinterfaces",
      mins: 7,
      domain: D2,
      covers: ["2.1d","2.1e","2.1f","2.1g"],
      body: `
## Network and port address translation [2.1d]
NAT rewrites addresses as packets cross a router or firewall, usually so private addresses can use the internet.

| Type | Mapping | Example |
| --- | --- | --- |
| Static NAT | One private to one public, permanently | A web server always at 203.0.113.10 |
| Dynamic NAT | Private addresses borrow from a public pool | Eight public addresses shared one at a time |
| PAT (NAT overload) | Many private to one public, told apart by port | Every student device behind one address |

**Worked example:** 10.1.20.15:51522 becomes 203.0.113.2:4512 on the way out, and 10.1.20.31:50110 becomes 203.0.113.2:4513. The router's translation table maps the replies back.

!exam[2.1d]: Dynamic NAT without overload runs out when the pool is used up; the ninth device on an eight-address pool fails. PAT is the fix when many hosts share few addresses.

## First hop redundancy protocols [2.1e]
Hosts have one default gateway. A first hop redundancy protocol (FHRP) lets two or more routers share a virtual gateway address so hosts keep working if one router fails.

| Protocol | Standard | Roles |
| --- | --- | --- |
| VRRP | Open standard | Master and backup |
| HSRP | Cisco | Active and standby |
| GLBP | Cisco | Active virtual gateway and forwarders, with load balancing |

**Example:** two distribution switches share 10.0.10.1 for VLAN 10. When the active one reloads, the standby takes over the virtual address and MAC, and hosts never change their settings.

!exam[2.1e]: Hosts point to the virtual IP, never to either router's real address. Configuring a router's own interface address as the gateway defeats the redundancy.

## Virtual IP addresses [2.1f]
A virtual IP (VIP) is an address that is not tied to one physical device. FHRP groups use one for the gateway, and load balancers use one for a pool of servers.

| Where | VIP represents |
| --- | --- |
| FHRP group | The default gateway shared by several routers |
| Load balancer | A service, such as a website, served by many servers |

!exam[2.1f]: DNS for a load-balanced website points to the load balancer's VIP, not to an individual server's address; otherwise a single server failure breaks the site.

## Subinterfaces [2.1g]
A subinterface is a logical interface on one physical port, each with its own VLAN tag and IP address. One router port on an 802.1Q trunk can then route between many VLANs, which is called router on a stick.

~~~
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.0.10.1 255.255.255.0
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 10.0.20.1 255.255.255.0
~~~

!exam[2.1g]: The subinterface number (.10) is only a label. The encapsulation command decides which VLAN it serves, so a mismatch there breaks the VLAN even when the numbers look right.
`,
      quiz: [
        {"q":"Every student device shares one public address, and the router tracks sessions by port. Which translation is this?","c":["PAT (NAT overload)","NAT64","Dynamic NAT without overload","Static NAT"],"a":0,"why":"PAT maps many inside addresses to one public address using ports.","obj":"2.1d"},
        {"q":"A web server must keep the same public address so DNS can point to it. Which NAT type fits?","c":["PAT","No NAT; use APIPA","Dynamic NAT from a pool","Static NAT"],"a":3,"why":"Static NAT gives a fixed one-to-one mapping.","obj":"2.1d"},
        {"q":"Which first hop redundancy protocol is an open standard?","c":["OSPF","HSRP","VRRP","GLBP"],"a":2,"why":"VRRP works across vendors; HSRP and GLBP are Cisco protocols.","obj":"2.1e"},
        {"q":"What do hosts use as their default gateway when two routers run an FHRP?","c":["The DHCP server's address","The standby router's real interface address","The active router's real interface address","The group's virtual IP address"],"a":3,"why":"The virtual IP moves to whichever router is active.","obj":"2.1e"},
        {"q":"A load balancer fronts four web servers. Which address should the website's DNS record point to?","c":["All four server addresses in rotation, bypassing the load balancer","The first web server's address","The load balancer's virtual IP","The router's loopback address"],"a":2,"why":"Clients reach the VIP; the load balancer picks a healthy server.","obj":"2.1f"},
        {"q":"What makes an address a virtual IP?","c":["It can only be used on loopback interfaces","It is always an IPv6 address","It is assigned by APIPA","It represents a service or group rather than one physical device"],"a":3,"why":"VIPs move between devices or front many devices.","obj":"2.1f"},
        {"q":"How does a router with one physical port route between three VLANs on a trunk?","c":["With three separate routers","With spanning tree","With one 802.1Q subinterface per VLAN, each with an IP address","With three IP addresses on the physical port"],"a":2,"why":"Router on a stick uses tagged subinterfaces.","obj":"2.1g"},
        {"q":"Subinterface Gi0/0.20 has \"encapsulation dot1Q 30\". Which VLAN does it serve?","c":["VLAN 30","Both VLANs 20 and 30","VLAN 20","VLAN 1"],"a":0,"why":"The encapsulation command, not the subinterface number, sets the VLAN.","obj":"2.1g"}
      ] },
    "np-switching": { title: "VLANs and switch interface configuration",
      mins: 8,
      domain: D2,
      covers: ["2.2a","2.2b"],
      body: `
## VLANs, the VLAN database and SVIs [2.2a]
A VLAN is a separate layer 2 network inside a switch, and each VLAN is its own broadcast domain. Switches keep VLAN numbers and names in a VLAN database. To route between VLANs on a multilayer switch, you give each VLAN a switched virtual interface (SVI), which acts as its default gateway.

~~~
vlan 10
 name STAFF
interface vlan 10
 ip address 10.0.10.1 255.255.255.0
interface GigabitEthernet1/0/5
 switchport mode access
 switchport access vlan 10
~~~

[[try:vlan]]

!exam[2.2a]: A device gets its IP address from the VLAN of its switch port. A user in the wrong subnet after moving desks usually has a port in the wrong VLAN, not a broken laptop.

## Interface configuration [2.2b]
| Setting | Meaning |
| --- | --- |
| Access port | Belongs to one VLAN; frames leave untagged |
| Trunk port (802.1Q) | Carries many VLANs; frames are tagged with a 4-byte VLAN tag |
| Native VLAN | The one VLAN sent untagged on a trunk; must match on both ends |
| Voice VLAN | A second VLAN on an access port that IP phones tag their traffic with |
| Link aggregation (LACP, 802.3ad) | Bundles links into one logical link for bandwidth and redundancy |
| Speed and duplex | Must match; auto on both ends is best |

**Example:** a desk port for a phone with a PC behind it uses access VLAN 20 for the PC and voice VLAN 150 for the phone. The phone tags its own traffic; the PC's frames stay untagged.

!exam[2.2b]: When one end is hard-coded to full duplex and the other is on auto, the auto side falls back to half duplex. The half-duplex side then logs late collisions and the full-duplex side logs CRC errors and runts.
`,
      quiz: [
        {"q":"Which feature copies all traffic from one switch port to another for a packet analyzer?","c":["Port security","Port mirroring","Trunking","PoE"],"a":1,"why":"Port mirroring (SPAN) sends a copy to the analyzer port.","obj":"3.2a"},
        {"q":"What gives a VLAN a default gateway on a multilayer switch?","c":["A native VLAN","The VLAN database","A switched virtual interface with an IP address","A trunk port"],"a":2,"why":"interface vlan 10 with an address routes for VLAN 10.","obj":"2.2a"},
        {"q":"What is true of each VLAN?","c":["It shares broadcasts with every other VLAN","It must use a public address range","It needs its own physical switch","It is its own broadcast domain"],"a":3,"why":"Traffic between VLANs must be routed.","obj":"2.2a"},
        {"q":"Which setting must match on both ends of an 802.1Q trunk?","c":["The switch host name","The number of access ports","The native VLAN","The port description"],"a":2,"why":"A native VLAN mismatch leaks untagged traffic between VLANs.","obj":"2.2b"},
        {"q":"Which protocol bundles several physical links into one logical link?","c":["STP","VRRP","CDP","LACP"],"a":3,"why":"LACP (802.3ad) negotiates link aggregation groups.","obj":"2.2b"}
      ],
      tries: { "vlan": { "goal": "PC2 is in the wrong VLAN. Put Gi1/0/2 in VLAN 10 with PC1 so they can ping each other.", "devices": (L) => K.switchPcs(L, { sw: ["vlan 10", "name STAFF", "vlan 20", "name STUDENTS", "interface g1/0/1", "switchport mode access", "switchport access vlan 10", "interface g1/0/2", "switchport mode access", "switchport access vlan 20"] }), "check": (c) => K.access(c.lab, "SW1", "Gi1/0/2", 10) && K.ping(c.lab, "PC1", "10.0.10.12"), "hint": "{{show vlan brief}} shows the problem. Fix it with {{interface g1/0/2}} and {{switchport access vlan 10}}.", "solution": ["enable", "show vlan brief", "configure terminal", "interface g1/0/2", "switchport access vlan 10", "end"], "obj": ["2.2a"] } } },
    "np-stp-mtu": { title: "Spanning tree and MTU",
      mins: 5,
      domain: D2,
      covers: ["2.2c","2.2d"],
      body: `
## Spanning tree [2.2c]
Ethernet frames have no TTL, so a loop between switches makes broadcasts circle forever: a broadcast storm. The spanning tree protocol (802.1D, and the faster RSTP 802.1w) prevents this by keeping one active path and blocking redundant ones until they are needed.

| Step | What happens |
| --- | --- |
| Root bridge election | Lowest bridge ID (priority, then MAC address) wins |
| Root ports | Each switch picks its best path toward the root |
| Designated ports | Each link gets one forwarding port |
| Blocked ports | Everything else blocks; RSTP calls them alternate or backup |

| 802.1D state | Forwards? | Learns MACs? |
| --- | --- | --- |
| Blocking | No | No |
| Listening | No | No |
| Learning | No | Yes |
| Forwarding | Yes | Yes |

**Example:** an old switch with default priority and a low MAC address is added in a closet and becomes root. Traffic between buildings now detours through it. Setting a low priority on the core switches keeps the root where it belongs.

!exam[2.2c]: A blocked port in spanning tree is not a failure. Questions that show one uplink with "BLK" or "Altn" status are describing normal loop prevention.

## MTU and jumbo frames [2.2d]
The maximum transmission unit (MTU) is the largest payload a link carries in one frame: 1500 bytes on standard Ethernet. Jumbo frames, often 9000 bytes, reduce overhead for storage and backup traffic, but every device on the path must support the same size.

| Situation | Symptom |
| --- | --- |
| Server sends jumbo frames, switch port is 1500 | Giants or drops; large transfers fail, small ones work |
| Tunnel (GRE, IPsec) adds headers | Full-size packets exceed the path MTU and stall |

**Example:** web pages load over a new GRE tunnel but large file copies stall. Lowering the tunnel MTU (or the TCP MSS) fixes it, because the tunnel headers no longer push packets over 1500 bytes.

!exam[2.2d]: "Small packets work, large ones fail" is the classic MTU symptom. Check jumbo frame settings end to end and the overhead added by tunnels before blaming the cable.
`,
      quiz: [
        {"q":"How is the spanning tree root bridge chosen?","c":["Highest IP address","First switch powered on","Lowest bridge ID: priority first, then MAC address","Most ports"],"a":2,"why":"Set a low priority on the switch that should be root.","obj":"2.2c"},
        {"q":"Which 802.1D port state learns MAC addresses but does not yet forward frames?","c":["Listening","Blocking","Forwarding","Learning"],"a":3,"why":"The port fills its MAC table before it starts forwarding.","obj":"2.2c"},
        {"q":"What is the standard Ethernet MTU?","c":["576 bytes","64 bytes","1500 bytes","9000 bytes"],"a":2,"why":"Jumbo frames go above 1500, usually to 9000 bytes.","obj":"2.2d"},
        {"q":"Storage traffic fails after jumbo frames are enabled on the servers only. Why?","c":["The servers need new IP addresses","The switches on the path still use a 1500-byte MTU and drop the larger frames","Spanning tree blocks jumbo frames","Jumbo frames need IPv6"],"a":1,"why":"Every device on the path must support the same frame size.","obj":"2.2d"}
      ] },
    "np-wireless": { title: "Wireless channels, bands, SSIDs and network types",
      mins: 8,
      domain: D2,
      covers: ["2.3a","2.3b","2.3c","2.3d"],
      body: `
## Channels and channel width [2.3a]
| Band | Non-overlapping 20 MHz channels | Notes |
| --- | --- | --- |
| 2.4 GHz | 1, 6, 11 (North America) | Crowded, longest range |
| 5 GHz | About 25 | Some channels use DFS to avoid radar |
| 6 GHz | 59 | Wi-Fi 6E and 7, clean spectrum |

Wider channels (40, 80, 160 MHz) bond 20 MHz channels for more speed but leave fewer separate channels, so dense deployments use 20 or 40 MHz. Regulations matter too: 802.11h requires dynamic frequency selection (DFS) and transmit power control (TPC) on channels shared with radar.

**Example:** three neighboring classrooms on 2.4 GHz get channels 1, 6 and 11. Channel 3 would overlap both 1 and 6.

!exam[2.3a]: Only 1, 6 and 11 avoid overlap in 2.4 GHz. Wider channels raise one client's top speed, but in a crowded room they lower everyone's throughput.

## Frequency options and band steering [2.3b]
| Band | Range | Capacity |
| --- | --- | --- |
| 2.4 GHz | Longest, best through walls | Few channels, most interference |
| 5 GHz | Medium | Many channels |
| 6 GHz | Shortest | Most channels, needs WPA3 |

Band steering nudges dual-band clients from 2.4 GHz to 5 GHz, leaving 2.4 GHz for older devices.

!exam[2.3b]: Higher frequency means more capacity but shorter range. If coverage through thick walls is the problem, 2.4 GHz reaches farther; if capacity is the problem, 5 or 6 GHz helps.

## SSID, BSSID and ESSID [2.3c]
| Term | Meaning |
| --- | --- |
| SSID | The network name users see |
| BSSID | The MAC address of one AP radio serving that SSID |
| ESSID | One SSID served by many APs, so clients can roam |

**Example:** the staff SSID is broadcast by 40 APs. A Wi-Fi analyzer shows 40 BSSIDs under one name, which together form the extended service set.

!exam[2.3c]: Hiding the SSID is not security. The name still appears in client probe requests and any analyzer can reveal it.

## Network types [2.3d]
| Type | How it works |
| --- | --- |
| Infrastructure | Clients connect through access points; normal enterprise Wi-Fi |
| Ad hoc | Devices connect directly with no AP |
| Mesh | APs relay traffic to each other wirelessly; only a root AP needs a cable |
| Point to point | Two radios link two sites |

!exam[2.3d]: Mesh solves "no cable to every AP"; point to point solves "link two buildings". Ad hoc is device to device and rarely the right answer for an enterprise design.
`,
      quiz: [
        {"q":"Which Wi-Fi generation added the 6 GHz band?","c":["Wi-Fi 5","Wi-Fi 6","Wi-Fi 6E","Wi-Fi 4"],"a":2,"why":"Wi-Fi 6E is Wi-Fi 6 extended into 6 GHz.","obj":"2.3b"},
        {"q":"Which antenna type would link two buildings 300 m apart?","c":["Omnidirectional","Directional","Dipole inside each room","Patch inside the ceiling"],"a":1,"why":"Directional antennas focus energy for point-to-point links.","obj":"2.3h"},
        {"q":"Which 2.4 GHz channel plan avoids overlap in North America?","c":["1, 3 and 5","6 only","1, 6 and 11","2, 7 and 12"],"a":2,"why":"These three 20 MHz channels do not overlap.","obj":"2.3a"},
        {"q":"What does 802.11h require on some 5 GHz channels?","c":["WPA3-Enterprise","A wired backhaul","160 MHz channels","Dynamic frequency selection and transmit power control"],"a":3,"why":"DFS and TPC protect radar systems that share those channels.","obj":"2.3a"},
        {"q":"What does band steering do?","c":["Moves APs to different channels at night","Encourages dual-band clients to use 5 GHz instead of 2.4 GHz","Steers antennas toward clients","Blocks 6 GHz clients"],"a":1,"why":"It frees the crowded 2.4 GHz band for older clients.","obj":"2.3b"},
        {"q":"What is a BSSID?","c":["The network name users see","The MAC address of one access point radio","The IP address of the controller","The password for the network"],"a":1,"why":"Many BSSIDs can share one SSID.","obj":"2.3c"},
        {"q":"Several access points broadcast the same SSID so clients can roam. What is this group called?","c":["A point-to-point link","An ad hoc network","A basic service set with one AP","An extended service set (ESSID)"],"a":3,"why":"The ESS lets clients move between APs without changing networks.","obj":"2.3c"},
        {"q":"Which network type lets access points relay traffic to each other wirelessly?","c":["Infrastructure with wired APs only","Mesh","Point to point","Ad hoc"],"a":1,"why":"Mesh APs backhaul over the air to a wired root AP.","obj":"2.3d"},
        {"q":"Two laptops share files directly over Wi-Fi with no access point. Which network type is this?","c":["Mesh","Ad hoc","Point to multipoint","Infrastructure"],"a":1,"why":"Ad hoc networks need no AP.","obj":"2.3d"}
      ] },
    "np-wireless-sec": { title: "Wireless security, guests, antennas and AP types",
      mins: 8,
      domain: D2,
      covers: ["2.3e","2.3f","2.3g","2.3h","2.3i"],
      body: `
## Encryption: WPA2 and WPA3 [2.3e]
| Standard | Personal mode | Encryption |
| --- | --- | --- |
| WPA2 | Pre-shared key (PSK) | AES-CCMP |
| WPA3 | SAE (Simultaneous Authentication of Equals) | AES-CCMP or GCMP, protected management frames required |

WPA3's SAE resists offline guessing of the passphrase. Transition mode lets WPA2 and WPA3 clients share one SSID while older devices are replaced.

!exam[2.3e]: WEP and WPA with TKIP are broken and never the right answer. If the question asks for the most secure option a modern AP supports, choose WPA3.

## Guest networks and captive portals [2.3f]
A guest network gives visitors internet access only. Good practice puts it in its own VLAN, blocks internal subnets, turns on client isolation and shows a captive portal for terms of use or sign-in.

| Control | Purpose |
| --- | --- |
| Separate VLAN and firewall rules | Keep guests off internal systems |
| Client isolation | Stop guests from reaching each other's devices |
| Captive portal | Show terms, collect acceptance or a code |
| Bandwidth limits | Protect the district's internet link |

!exam[2.3f]: A captive portal controls who may use the network; it does not encrypt traffic. Open guest networks need Enhanced Open (OWE) for encryption.

## Authentication: PSK versus Enterprise [2.3g]
| | Personal (PSK or SAE) | Enterprise (802.1X) |
| --- | --- | --- |
| Credential | One shared passphrase | Each user's or device's own credential or certificate |
| Server | None | RADIUS server, often tied to the directory |
| Revoking one person | Change the passphrase for everyone | Disable that one account |

!exam[2.3g]: "Users sign in with their own directory accounts" and "revoke one user without changing anything for others" both mean WPA2 or WPA3-Enterprise with RADIUS.

## Antennas [2.3h]
| Type | Pattern | Use |
| --- | --- | --- |
| Omnidirectional | All around the antenna | Ceiling APs in rooms and halls |
| Directional (Yagi, patch, parabolic) | Focused in one direction | Building-to-building links, long hallways |

**Example:** two directional antennas aimed at each other link buildings 400 m apart; omnidirectional antennas would waste most of their energy.

!exam[2.3h]: Directional antennas add gain in one direction by giving up coverage elsewhere. They are wrong for covering a whole room from its center.

## Autonomous versus lightweight access points [2.3i]
| | Autonomous | Lightweight |
| --- | --- | --- |
| Configuration | Each AP on its own | Pushed from a wireless controller or cloud |
| Scale | A handful of APs | Dozens to thousands |
| Radio management | Manual | Controller plans channels and power |

!exam[2.3i]: A lightweight AP without its controller cannot serve clients normally. When many APs must stay consistent, choose a controller-based design.
`,
      quiz: [
        {"q":"What does WPA3-Personal use to protect the passphrase?","c":["A captive portal","TKIP","SAE","WEP keys"],"a":2,"why":"SAE makes offline dictionary attacks against the passphrase impractical.","obj":"2.3e"},
        {"q":"Older devices support only WPA2 and new ones support WPA3. How can one SSID serve both during the move?","c":["WEP on the same SSID","An open SSID with MAC filtering","Two SSIDs with the same passphrase and no encryption","WPA2/WPA3 transition mode"],"a":3,"why":"Transition mode lets each client use the best method it supports.","obj":"2.3e"},
        {"q":"Visitors must accept the acceptable use policy before browsing. What provides this?","c":["WPA3-Enterprise","A directional antenna","Band steering","A captive portal"],"a":3,"why":"The portal intercepts the first web request and shows the terms.","obj":"2.3f"},
        {"q":"Which setting stops guest devices from reaching each other on the guest network?","c":["DFS","Band steering","A longer DHCP lease","Client isolation"],"a":3,"why":"Client isolation blocks traffic between wireless clients on the same SSID.","obj":"2.3f"},
        {"q":"Which Wi-Fi authentication lets the district revoke one person's access without affecting anyone else?","c":["WPA2-Personal","WPA3-Personal","WPA2 or WPA3-Enterprise with 802.1X","An open network with a captive portal"],"a":2,"why":"Enterprise mode checks each user's own credential through RADIUS.","obj":"2.3g"},
        {"q":"Which server checks staff credentials for WPA3-Enterprise?","c":["A syslog server","A DHCP server","A DNS server","A RADIUS server"],"a":3,"why":"The AP or controller passes 802.1X requests to RADIUS.","obj":"2.3g"},
        {"q":"Which antenna fits a ceiling AP in the middle of a classroom?","c":["Omnidirectional","Directional patch aimed at the door","Parabolic dish","Yagi"],"a":0,"why":"It covers all around the AP.","obj":"2.3h"},
        {"q":"Which antenna fits a link between two buildings 400 meters apart?","c":["No antenna; use band steering","The laptop's internal antenna","An omnidirectional antenna at each end","A directional antenna at each end, aimed at each other"],"a":3,"why":"Directional antennas focus energy along the path between the two sites.","obj":"2.3h"},
        {"q":"Which AP type is configured individually without a controller?","c":["Mesh root","Lightweight","Autonomous","Cloud-managed"],"a":2,"why":"Autonomous APs hold their full configuration locally.","obj":"2.3i"},
        {"q":"The district is deploying 60 APs that must share settings and coordinate channels. Which design fits?","c":["Autonomous APs configured one by one","Consumer routers in each room","Lightweight APs managed by a controller or cloud","Ad hoc networks in each room"],"a":2,"why":"Central management keeps many APs consistent.","obj":"2.3i"}
      ] },
    "np-physical": { title: "Physical installation: closets, racks, power and environment",
      mins: 6,
      domain: D2,
      covers: ["2.4a","2.4b","2.4c"],
      body: `
## Installation implications [2.4a]
| Item | What to know |
| --- | --- |
| MDF | Main distribution frame: main wiring room, core equipment, provider demarcation |
| IDF | Intermediate distribution frame: closet serving a floor or wing, cabled to the MDF |
| Rack size | Measured in rack units (1U = 1.75 inches); standard width 19 inches |
| Airflow | Port-side intake or port-side exhaust models must match hot and cold aisle layout |
| Patch panel | Terminates horizontal copper runs so ports are patched to switches |
| Fiber distribution panel | Terminates and organizes fiber between closets |
| Lockable racks and rooms | Physical security for equipment |

**Example:** switches installed with their fans blowing into the cold aisle overheat. The fix is the right airflow model for the rack orientation.

!exam[2.4a]: The MDF usually holds the core and the provider's handoff; each IDF serves its own area and connects back to the MDF, usually over fiber.

## Power [2.4b]
| Item | Purpose |
| --- | --- |
| UPS | Battery that bridges outages and smooths power problems |
| PDU | Distributes power in the rack; managed PDUs report per-outlet load |
| Power load | Total watts the equipment draws, which sizes the UPS and circuits |
| Voltage | Equipment needs the right voltage (for example 120 V or 208 V) and plug |

**Worked example:** a closet draws 900 W. A UPS rated 1500 W gives headroom; its runtime chart shows how many minutes it lasts at 900 W, which must cover a generator start or a clean shutdown.

!exam[2.4b]: A PDU distributes power; it does not keep anything running in an outage. Only a UPS (or generator) does that.

## Environmental factors [2.4c]
| Factor | Risk | Control |
| --- | --- | --- |
| Temperature | Heat shortens life and causes shutdowns | Cooling, ventilation, monitoring |
| Humidity | Too low: static. Too high: condensation and corrosion | Keep a moderate band, often 40 to 60 percent |
| Fire | Water damages electronics | Clean agent suppression, pre-action sprinklers |

!exam[2.4c]: Low humidity is the static electricity risk, not high humidity. High humidity is the condensation and corrosion risk.
`,
      quiz: [
        {"q":"What is a rack unit?","c":["1 inch","1.75 inches","19 inches","2 inches"],"a":1,"why":"1U is 1.75 inches tall; racks are 19 inches wide.","obj":"2.4a"},
        {"q":"Which wiring closet holds the core switches and the provider's handoff?","c":["The MDF","An IDF","A patch panel","A demilitarized zone"],"a":0,"why":"The MDF is the main distribution point; IDFs serve individual areas.","obj":"2.4a"},
        {"q":"What terminates horizontal copper runs in a wiring closet?","c":["A PDU","A UPS","A fiber transceiver","A patch panel"],"a":3,"why":"Patch cords then connect panel ports to switch ports.","obj":"2.4a"},
        {"q":"Which device keeps network equipment running during a short power outage?","c":["A surge-only power strip","A patch panel","A UPS","A PDU without a battery"],"a":2,"why":"The UPS battery carries the load until power returns or a generator starts.","obj":"2.4b"},
        {"q":"What determines the UPS size for a closet?","c":["The DHCP lease time","The number of VLANs","The length of the cable runs","The total power load of the equipment and the runtime needed"],"a":3,"why":"Load and runtime decide capacity.","obj":"2.4b"},
        {"q":"Which risk rises when an equipment room's humidity is very low?","c":["Condensation on circuit boards","Longer cable runs","Faster fiber links","Static discharge that can damage components"],"a":3,"why":"Dry air encourages static electricity.","obj":"2.4c"},
        {"q":"Which fire suppression suits a server room?","c":["Opening the windows","Portable water extinguishers","Standard wet sprinklers alone","A clean agent gas system"],"a":3,"why":"Clean agents put out fires without water damage.","obj":"2.4c"}
      ] },
    "np-docs": { title: "Network documentation",
      mins: 4,
      domain: D3,
      covers: ["3.1a"],
      body: `
Good documentation turns a two-hour outage into a ten-minute fix. Network+ lists the documents a team should keep and what each one is for.

## The documents and what they show [3.1a]
| Document | Shows | Used when |
| --- | --- | --- |
| Physical diagram | Devices, ports and cable paths | Tracing a cable, planning a move |
| Logical diagram | Subnets, VLANs, routing between them | Troubleshooting reachability, planning addressing |
| Rack diagram | Each device and its position by rack unit | Remote hands, installs, audits |
| Cable map | Which patch panel port goes to which wall jack | Patching a new user, finding a jack |
| Layer 1, 2 and 3 network diagrams | The network at each layer | Explaining a design, finding where a fault lives |
| Asset inventory | Hardware, software, licensing, warranty and support dates | Renewals, audits, replacement planning |
| IP address management (IPAM) | Every subnet and address: used, reserved, free | Assigning addresses without conflicts |
| Service level agreement (SLA) | Uptime and response commitments from a provider | Holding a vendor to its promises |
| Wireless survey and heat map | Signal strength across the building | Placing APs, finding dead zones |

**Example:** two technicians gave printers the same static address. An IPAM tool that records every assignment, ideally linked to DHCP and DNS, prevents the repeat.

!exam[3.1a]: Physical diagrams show where things are and how they are cabled; logical diagrams show how traffic flows between subnets. If the question mentions VLANs and routing, it wants the logical diagram.
`,
      quiz: [
        {"q":"Which document shows VLANs, subnets and routing relationships?","c":["Physical diagram","Logical diagram","Rack diagram","Floor plan"],"a":1,"why":"Logical diagrams show how traffic flows, not where devices sit.","obj":"3.1a"},
        {"q":"What should every approved change request include in case the change fails?","c":["A vendor quote","A rollback plan","A new SLA","A heat map"],"a":1,"why":"A rollback (back-out) plan restores service quickly.","obj":"3.1c"},
        {"q":"Which document records each device's warranty and support end dates?","c":["The logical diagram","The asset inventory","The heat map","The cable map"],"a":1,"why":"Asset inventories track hardware, software, licensing and warranty information.","obj":"3.1a"},
        {"q":"Before placing new access points, which document shows where coverage is weak?","c":["A change request","A rack diagram","An SLA","A wireless survey heat map"],"a":3,"why":"Heat maps show measured signal strength across the floor plan.","obj":"3.1a"}
      ] },
    "np-lifecycle": { title: "Life-cycle, change and configuration management",
      mins: 5,
      domain: D3,
      covers: ["3.1b","3.1c","3.1d"],
      body: `
## Life-cycle management [3.1b]
| Stage or term | Meaning |
| --- | --- |
| End of sale (EOS in some vendors' terms) | The product can no longer be bought |
| End of life (EOL) or end of support | No more fixes, firmware or security patches |
| Software management | Applying patches and bug fixes to operating systems and firmware on a schedule |
| Decommissioning | Removing a device: wipe its configuration and data, update inventory and monitoring, dispose of it properly |

**Example:** the vendor announces end of support for the access switches in 18 months. The team budgets replacements now, because running past that date leaves known vulnerabilities unpatched.

!exam[3.1b]: Vendors use EOL and EOS differently, so read the question's wording. The point CompTIA tests is the same: after support ends, no security patches arrive, so plan replacement before that date.

## Change management [3.1c]
Change management controls how changes reach production so they do not cause surprise outages.

1. Submit a change request: what, why, impact, risk, rollback plan and timing.
2. Review and approve, often by a change advisory board.
3. Schedule into a maintenance window and notify users.
4. Implement, test and document; roll back if it fails.

**Example:** reconfiguring the core switch during school hours without a request skips every safeguard. The same change in an approved evening window, with a tested rollback, is routine.

!exam[3.1c]: Every change request needs a rollback (backout) plan. An option that implements first and asks for approval later is always wrong.

## Configuration management [3.1d]
| Term | Meaning |
| --- | --- |
| Production configuration | What is running on the device now |
| Backup configuration | Saved copies, taken automatically and before changes |
| Baseline or golden configuration | The approved standard that devices are compared against |

**Example:** a nightly job backs up every switch and compares it with the golden configuration. One switch shows Telnet re-enabled, and the alert names the device before anyone exploits it.

!exam[3.1d]: The golden configuration is the approved standard, not the factory default and not simply the newest backup.
`,
      quiz: [
        {"q":"After a product's end-of-support date, what stops arriving from the vendor?","c":["The device's MAC address","Fixes and security patches","Network traffic","Electricity to the device"],"a":1,"why":"The device keeps working but becomes riskier every month.","obj":"3.1b"},
        {"q":"Which step belongs in decommissioning a router?","c":["Wiping its configuration and stored data before disposal","Removing it from documentation before it is unplugged","Leaving it in the rack powered on","Copying its passwords to the new router"],"a":0,"why":"Retired devices can leak secrets; wipe them and update records.","obj":"3.1b"},
        {"q":"What must every change request include in case the change fails?","c":["A list of user passwords","A new IP address scheme","A packet capture","A rollback plan"],"a":3,"why":"The rollback plan says how to restore service quickly.","obj":"3.1c"},
        {"q":"A change is urgent but nobody has reviewed it yet. What does change management require?","c":["Ask a user to approve it","Implement it now and document it later","Review and approval, even if through an emergency change process","Skip testing because it is urgent"],"a":2,"why":"Emergency changes still get review, just faster.","obj":"3.1c"},
        {"q":"What is a golden configuration?","c":["The factory default configuration","Any configuration that is currently running","The approved standard configuration that devices are checked against","The configuration with the most commands"],"a":2,"why":"Comparing against it reveals drift.","obj":"3.1d"},
        {"q":"When should a backup of a device's configuration be taken?","c":["Never, because configurations do not change","Only when the device fails","Only once, when it is installed","Automatically on a schedule and before every change"],"a":3,"why":"Fresh backups make recovery fast and accurate.","obj":"3.1d"}
      ] },
    "np-monitoring": { title: "Monitoring methods: SNMP, flows, captures, logs and APIs",
      mins: 8,
      domain: D3,
      covers: ["3.2a"],
      body: `
You cannot fix what you cannot see. Network+ lists the methods that feed a monitoring system; the next lesson covers what the system does with them.

## Monitoring methods [3.2a]
| Method | What it gives you | Notes |
| --- | --- | --- |
| SNMP polling | Counters and status on a schedule (utilization, errors, temperature) | Managers poll agents on UDP 161 |
| SNMP traps | Immediate notice of events | Agents send to the manager on UDP 162 |
| Flow data (NetFlow, IPFIX, sFlow) | Who talked to whom, ports, bytes, times | Far smaller than full captures |
| Packet capture | Every byte of selected traffic | Needed to see protocol details |
| Baseline metrics | What normal looks like | Required for anomaly alerts |
| Log aggregation (syslog collector, SIEM) | Messages from every device in one place | A SIEM adds correlation and alerting |
| API integration | Data pulled from controllers and cloud platforms | REST APIs, webhooks |
| Port mirroring (SPAN) | A copy of a port's or VLAN's traffic sent to a sensor | A network tap is the hardware alternative |

SNMP details: the MIB organizes values and each value has an object identifier (OID). SNMPv1 and v2c use community strings sent in clear text; SNMPv3 adds per-user authentication and encryption.

**Example:** the switch sends a trap the moment an uplink goes down, polling graphs show the uplink was running at 98 percent for an hour before, and flow data shows which hosts filled it.

[[try:snmp]]

!exam[3.2a]: SNMPv2c community strings are effectively passwords sent in clear text. When a question asks how to secure SNMP, the answer is SNMPv3 with authentication and privacy (authPriv), not a longer community string.
`,
      quiz: [
        {"q":"Which tool answers 'which hosts used the most bandwidth yesterday'?","c":["Ping","Flow data such as NetFlow","A cable tester","DHCP logs"],"a":1,"why":"Flow records summarize conversations and volumes.","obj":"3.2b"},
        {"q":"Which SNMP message does a device send by itself when a link goes down?","c":["A MIB","A trap","A poll","A get request"],"a":1,"why":"Traps are unsolicited notifications to the manager.","obj":"3.2a"},
        {"q":"Which data source shows conversations, ports and byte counts without storing packet contents?","c":["Flow data such as NetFlow or IPFIX","An SNMP trap","A rack diagram","Full packet capture"],"a":0,"why":"Flow records summarize each conversation.","obj":"3.2a"},
        {"q":"Which method copies a switch port's traffic to a monitoring sensor?","c":["SNMP polling","Link aggregation","A captive portal","Port mirroring"],"a":3,"why":"Mirroring (SPAN) sends copies of frames to the sensor's port.","obj":"3.2a"}
      ],
      tries: { "snmp": { "goal": "On R1, send syslog to 10.0.0.9 at the warnings level and set an SNMPv2c read-only community named LabRead.", "devices": (L) => K.routerPc(L, { r1: ["interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown"] }), "check": (c) => { const C = c.dev("R1").cfg; return (C.logging.hosts || []).includes(K.p("10.0.0.9")) && /^(warnings|4)$/.test(String(C.logging.trap)) && Object.keys(C.snmp.communities || {}).includes("LabRead"); }, "hint": "{{logging host 10.0.0.9}}, {{logging trap warnings}}, {{snmp-server community LabRead RO}}.", "solution": ["enable", "configure terminal", "logging host 10.0.0.9", "logging trap warnings", "snmp-server community LabRead RO", "end"], "obj": ["3.2a"] } } },
    "np-monitoring-solutions": { title: "Monitoring solutions: discovery, traffic, performance, availability and configuration",
      mins: 4,
      domain: D3,
      covers: ["3.2b"],
      body: `
## What monitoring solutions do [3.2b]
| Solution | Question it answers | Typical data |
| --- | --- | --- |
| Network discovery (ad hoc or scheduled) | What is on the network? | Ping sweeps, SNMP, LLDP and CDP, ARP tables |
| Traffic analysis | Who and what uses the bandwidth? | Flow data, top talkers, top applications |
| Performance monitoring | Is it healthy and fast enough? | Utilization, latency, errors, loss over time |
| Availability monitoring | Is it up right now? | Ping, service checks, uptime percentage |
| Configuration monitoring | Has anything changed? | Config backups compared with the baseline |

**Example:** the internet link is saturated every afternoon. Availability monitoring only says the link is up; traffic analysis from flow data shows that one video site in the student VLAN uses 70 percent of it.

!exam[3.2b]: Match the question to the solution: "is it up" is availability, "is it slow" is performance, "who is using it" is traffic analysis, "what changed" is configuration monitoring and "what devices exist" is discovery.
`,
      quiz: [
        {"q":"Which solution alerts the team the moment a core switch stops answering?","c":["A rack diagram","Configuration monitoring","Availability monitoring","Traffic analysis"],"a":2,"why":"Availability checks run continuously and alert on failure.","obj":"3.2b"},
        {"q":"Which solution flags that a switch's running configuration no longer matches its baseline?","c":["Configuration monitoring","Network discovery","Port mirroring","Performance monitoring"],"a":0,"why":"Configuration monitoring compares current configurations with the approved baseline.","obj":"3.2b"},
        {"q":"A scheduled job finds three switches nobody documented. Which solution found them?","c":["Availability monitoring","Network discovery","A captive portal","Traffic analysis"],"a":1,"why":"Discovery scans the network for devices on demand or on a schedule.","obj":"3.2b"}
      ] },
    "np-dr": { title: "Disaster recovery and high availability",
      mins: 7,
      domain: D3,
      covers: ["3.3a","3.3b","3.3c","3.3d"],
      body: `
## Disaster recovery metrics [3.3a]
| Metric | Question | Better when |
| --- | --- | --- |
| RPO, recovery point objective | How much data, measured in time, can we lose? | Smaller |
| RTO, recovery time objective | How long can the service be down? | Smaller |
| MTTR, mean time to repair | How long does a repair take on average? | Smaller |
| MTBF, mean time between failures | How long does it run between failures? | Larger |

**Worked example:** backups run nightly at 11 PM. A failure at 4 PM loses 17 hours of work, so a one-hour RPO needs hourly backups or continuous replication.

!exam[3.3a]: RPO looks backward at lost data; RTO looks forward at downtime. "We can lose at most one hour of data" is an RPO; "service back within two hours" is an RTO.

## Disaster recovery sites [3.3b]
| Site | Ready state | Recovery time | Cost |
| --- | --- | --- | --- |
| Hot | Running equipment, current data | Minutes | Highest |
| Warm | Equipment ready, data restored after the disaster | Hours to a day | Medium |
| Cold | Space, power and connectivity only | Days or weeks | Lowest |

!exam[3.3b]: A warm site has the hardware; a cold site does not. If equipment must be bought or shipped after the disaster, it is a cold site.

## High-availability approaches [3.3c]
| Approach | How it works |
| --- | --- |
| Active-active | All units carry traffic and share load; each must handle the full load if the other fails |
| Active-passive | One unit carries traffic; the standby takes over on failure, usually with synchronized state |

**Example:** two firewalls in active-passive mode share session state, so when the active one fails, existing connections continue through the standby.

!exam[3.3c]: Active-active does not double safe capacity. If both units run at 70 percent, one failure leaves 140 percent of the load on one unit.

## Testing [3.3d]
| Test | What happens |
| --- | --- |
| Tabletop exercise | The team talks through a scenario step by step; no systems are touched |
| Validation test | Recovery steps are actually performed, such as restoring a backup to a test server |

!exam[3.3d]: A plan that has never been tested is a hope. A tabletop finds gaps in roles and communication; only a validation test proves the backups restore.
`,
      quiz: [
        {"q":"Backups run every night at 1 a.m. A failure at 4 p.m. loses the day's work. Which metric does that describe?","c":["RTO","RPO","MTBF","MTTR"],"a":1,"why":"RPO is the acceptable data loss, measured back to the last recovery point.","obj":"3.3a"},
        {"q":"Which recovery site is running and synchronized, ready to take over within minutes?","c":["Cold","Warm","Hot","Cloud archive"],"a":2,"why":"Hot sites mirror production.","obj":"3.3b"},
        {"q":"Leadership says the phone system must be back within two hours of a disaster. Which metric is this?","c":["MTTR","MTBF","RTO","RPO"],"a":2,"why":"RTO is the maximum acceptable downtime.","obj":"3.3a"},
        {"q":"Which metric describes reliability, where higher is better?","c":["RPO","RTO","MTBF","MTTR"],"a":2,"why":"Mean time between failures measures how long components run.","obj":"3.3a"},
        {"q":"A site has servers installed but data must be restored before services run. Which type is this?","c":["Hot site","Active-active cluster","Warm site","Cold site"],"a":2,"why":"Warm sites have hardware but need data and final setup.","obj":"3.3b"},
        {"q":"Two firewalls both pass traffic all the time and share the load. Which design is this?","c":["Cold standby","Tabletop","Active-active","Active-passive"],"a":2,"why":"Both units are active.","obj":"3.3c"},
        {"q":"In an active-passive pair, what does the passive unit do?","c":["Carries half of the traffic","Runs only at night","Filters only IPv6","Waits, with synchronized state, and takes over if the active unit fails"],"a":3,"why":"The standby keeps in sync so failover is quick.","obj":"3.3c"},
        {"q":"The team restores last night's backup to a test server to prove it works. Which test is this?","c":["A tabletop exercise","An availability check","A validation test","A penetration test"],"a":2,"why":"Validation tests perform the recovery steps for real.","obj":"3.3d"},
        {"q":"What happens in a tabletop exercise?","c":["Power is cut to the data center","Backups are restored to production","The team walks through a disaster scenario in discussion without touching systems","Users are asked to test their own PCs"],"a":2,"why":"Tabletops reveal gaps in the plan and the roles cheaply.","obj":"3.3d"}
      ] },
    "np-services": { title: "Dynamic addressing with DHCP and SLAAC",
      mins: 9,
      domain: D3,
      covers: ["3.4a"],
      body: `
## DHCP and SLAAC in depth [3.4a]
**DHCP** hands out IPv4 settings from a scope. A client broadcasts a Discover, servers Offer, the client Requests and the server Acknowledges (DORA).

| DHCP setting | What it does |
| --- | --- |
| Scope | The range of addresses for one subnet |
| Exclusions | Addresses in the range that are never handed out (static devices) |
| Reservations | Always give one MAC address the same address |
| Lease time | How long a client keeps an address; short for guests, longer for staff |
| Options | Extra settings: router (3), DNS servers (6), domain name (15) |
| Relay (IP helper) | A router interface that forwards client broadcasts as unicast to a server in another subnet |

**Worked example:** clients in VLAN 20 get no address because the DHCP server is in VLAN 10. Adding "ip helper-address 10.0.10.5" on the VLAN 20 gateway relays their broadcasts. The relay fills in the giaddr field so the server picks the VLAN 20 scope.

**SLAAC** (stateless address autoconfiguration) builds IPv6 addresses without a server:

1. The host creates its link-local address (fe80::/64 plus an interface ID).
2. It sends a Router Solicitation; the router answers with a Router Advertisement carrying the /64 prefix and itself as the gateway.
3. The host adds its own 64-bit interface ID to the prefix.

The interface ID is either random (privacy addresses, the default on Windows and macOS) or built with **EUI-64** from the MAC address: split the MAC in half, insert FFFE in the middle and flip the seventh bit of the first byte.

| Step | MAC 00:1A:2B:3C:4D:5E |
| --- | --- |
| Split and insert FFFE | 001A:2BFF:FE3C:4D5E |
| Flip the seventh bit (00 becomes 02) | 021A:2BFF:FE3C:4D5E |
| With prefix 2001:db8:10:20::/64 | 2001:db8:10:20:21a:2bff:fe3c:4d5e |

SLAAC needs a /64 prefix. DNS server settings come from the Router Advertisement (RDNSS) or from stateless DHCPv6; stateful DHCPv6 assigns the addresses themselves, much like DHCPv4.

DHCP and DNS work together: clients get their DNS server from DHCP option 6, and many DHCP servers register client names in DNS. Practice the DNS side on a Windows server here; the next lesson covers DNS in depth.

[[try:dns]]

!exam[3.4a]: EUI-64 is not named in the N10-009 objectives, but it is how SLAAC can form the interface ID, so know the FFFE insert and the seventh-bit flip. A non-/64 prefix silently breaks SLAAC.
`,
      quiz: [
        {"q":"Which DNS record lets clients find domain controllers?","c":["MX","SRV","PTR","TXT"],"a":1,"why":"Domain controllers register SRV records such as _ldap._tcp.dc._msdcs.","obj":"3.4b"},
        {"q":"A printer must always get 10.0.0.50 from DHCP. What do you create?","c":["An exclusion","A reservation","A new scope","A relay"],"a":1,"why":"A reservation ties the address to the printer's MAC.","obj":"3.4a"},
        {"q":"Clients in VLAN 30 get APIPA addresses; the DHCP server is on another subnet and works for other VLANs. What is missing?","c":["A DHCP relay (IP helper) on the VLAN 30 gateway","A DNS PTR record","A reservation for each client","A longer lease time"],"a":0,"why":"Broadcasts do not cross routers; the relay forwards them as unicast.","obj":"3.4a"},
        {"q":"Using EUI-64, which interface ID does MAC address 00:1A:2B:3C:4D:5E produce?","c":["021A:2BFF:FE3C:4D5E","001A:2BFF:FE3C:4D5E","021A:2B3C:4D5E:0000","001A:2B3C:4D5E:FFFE"],"a":0,"why":"Insert FFFE in the middle and flip the seventh bit of the first byte.","obj":"3.4a"},
        {"q":"What does an IPv6 host need from a router to build a SLAAC address?","c":["A Router Advertisement with a /64 prefix","An ARP reply","A DNS PTR record","A DHCPv4 offer"],"a":0,"why":"The advertised prefix plus the host's interface ID forms the address.","obj":"3.4a"}
      ],
      tries: { "dns": { "goal": "On DC01, add an A record for printer01 at 10.0.0.50 in lab.local, then resolve it from PC1.", "devices": (L) => K.dcAndClient(L, { pc: { ip: "10.0.0.21", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"], suffix: "lab.local" } }), "check": (c) => K.ran(c, /(nslookup|Resolve-DnsName)\s+printer01/i, "PC1") && (c.dev("DC01").cfg.roles.dns.zones["lab.local"].records || []).some((r) => r.name === "printer01" && r.data === "10.0.0.50"), "hint": "{{Add-DnsServerResourceRecordA -ZoneName lab.local -Name printer01 -IPv4Address 10.0.0.50}} on DC01, then {{nslookup printer01}} on PC1.", "solution": ["Add-DnsServerResourceRecordA -ZoneName lab.local -Name printer01 -IPv4Address 10.0.0.50", "(PC1) nslookup printer01"], "obj": ["3.4b"] } } },
    "np-dns": { title: "DNS, the hosts file and time protocols",
      mins: 5,
      domain: D3,
      covers: ["3.4b","3.4c"],
      body: `
## Name resolution: DNS and the hosts file [3.4b]
| Record | Holds |
| --- | --- |
| A | IPv4 address for a name |
| AAAA | IPv6 address for a name |
| CNAME | Alias to another name |
| MX | Mail server for a domain |
| TXT | Text, such as SPF policies and domain verification |
| NS | Authoritative name servers for a zone |
| PTR | Name for an address (reverse lookup) |
| SRV | Service location, such as domain controllers (_ldap._tcp) |

| Zone and server terms | Meaning |
| --- | --- |
| Forward and reverse zones | Name to address, and address to name (in-addr.arpa) |
| Authoritative answer | From a server that hosts the zone |
| Non-authoritative answer | From a resolver's cache |
| Primary and secondary | Writable copy, and read-only copy kept by zone transfer |
| Recursive resolver | Chases the answer through other servers for the client |
| DNSSEC | Signs records so resolvers can verify them |
| DoH and DoT | DNS encrypted inside HTTPS (443) or TLS (853) |

The **hosts file** on each computer is checked before DNS. A stale entry there overrides correct DNS records on that one machine.

!exam[3.4b]: DNSSEC proves records are authentic but does not hide them; DoH and DoT hide queries but do not prove authenticity. A question about tampered answers wants DNSSEC.

## Time protocols: NTP, PTP and NTS [3.4c]
| Protocol | Accuracy | Use |
| --- | --- | --- |
| NTP (UDP 123) | Milliseconds | Logs, authentication (Kerberos), certificates |
| PTP (IEEE 1588) | Sub-microsecond, with hardware timestamps | Industrial control, finance, broadcast |
| NTS | Same as NTP | Adds cryptographic authentication to NTP |

NTP sources form strata: stratum 0 is the reference clock, stratum 1 servers connect to it, and each hop adds one.

**Example:** firewall and switch logs disagree by four minutes, so the incident timeline makes no sense. Pointing every device at the same NTP servers fixes it, and NTS stops anyone from spoofing the time.

!exam[3.4c]: Kerberos fails when clocks drift more than five minutes apart by default, so "users cannot sign in to the domain and the PC clock is wrong" is a time problem, not a password problem.
`,
      quiz: [
        {"q":"Which DNS record maps a name to an IPv6 address?","c":["AAAA","A","MX","PTR"],"a":0,"why":"A records hold IPv4 addresses; AAAA records hold IPv6 addresses.","obj":"3.4b"},
        {"q":"Which feature lets a resolver verify that a DNS answer was not forged?","c":["DNS over HTTPS","DNSSEC","A longer TTL","A CNAME record"],"a":1,"why":"DNSSEC uses digital signatures on records.","obj":"3.4b"},
        {"q":"One PC resolves the intranet to an old address, and flushing its DNS cache does not help. What should you check?","c":["The NTP server","The DHCP scope options","The MX records","The PC's hosts file"],"a":3,"why":"The hosts file is read before DNS.","obj":"3.4b"},
        {"q":"Which protocol adds authentication to network time so clocks cannot be spoofed?","c":["SNMP","NTS","PTP","DHCP"],"a":1,"why":"Network Time Security protects NTP with cryptography.","obj":"3.4c"},
        {"q":"Which time protocol reaches sub-microsecond accuracy with hardware timestamping?","c":["NTS","SNTP on a laptop","NTP","PTP"],"a":3,"why":"The Precision Time Protocol needs supporting hardware.","obj":"3.4c"}
      ] },
    "np-access": { title: "Remote access and management methods",
      mins: 8,
      domain: D3,
      covers: ["3.5a","3.5b","3.5c","3.5d","3.5e"],
      body: `
## Site-to-site VPN [3.5a]
A site-to-site VPN joins two networks through their routers or firewalls, usually with IPsec over the internet. Users need no software; the tunnel is always up.

**Example:** a new school connects to the district office with an IPsec tunnel between the two firewalls until a fiber circuit is installed.

!exam[3.5a]: Site-to-site tunnels are built between gateways, not on user devices. If the question says "the whole branch network", choose site-to-site.

## Client-to-site VPN [3.5b]
A client-to-site (remote access) VPN starts from one device.

| Option | Meaning |
| --- | --- |
| Full tunnel | All traffic goes through the VPN, so the district can inspect and filter it |
| Split tunnel | Only district-bound traffic uses the VPN; internet traffic goes directly |
| Clientless | Browser-based access to selected web apps through a TLS portal, no software installed |

!exam[3.5b]: Split tunneling saves bandwidth but lets internet traffic bypass the district's security stack. If policy requires inspecting everything, the answer is full tunnel.

## Connection methods [3.5c]
| Method | Use |
| --- | --- |
| Console | Direct cable to the device; works before any IP settings exist |
| SSH | Encrypted command line over the network |
| GUI | Web or application interface, ideally over HTTPS |
| API | Programmatic access for automation and tools |

!exam[3.5c]: A brand-new or unreachable device is configured through its console port. SSH needs an IP address, credentials and keys first.

## Jump box [3.5d]
A jump box (jump host) is one hardened, monitored server that administrators must pass through to reach management interfaces. Firewalls allow management traffic only from it.

**Example:** device SSH is allowed only from the jump box in the management segment, every session there is logged, and admin laptops never talk to switches directly.

!exam[3.5d]: The jump box concentrates and logs administrative access. It is not a honeypot (a decoy) and not a proxy for users.

## In-band versus out-of-band management [3.5e]
| | In-band | Out-of-band |
| --- | --- | --- |
| Path | The production network | A separate path: management network, console server, cellular modem |
| During an outage | Lost with the network | Still available |

!exam[3.5e]: Out-of-band management exists for the day the production network is down. If the question asks how to reach devices during an outage, choose out-of-band.
`,
      quiz: [
        {"q":"Remote staff should use the VPN only for district resources and go direct to the internet for everything else. Which setting?","c":["Full tunnel","Split tunnel","Clientless","Site-to-site"],"a":1,"why":"Split tunnel sends only internal traffic through the VPN.","obj":"3.5b"},
        {"q":"A new school needs constant access to district servers over the internet, with no software on user devices. Which connection fits?","c":["A site-to-site VPN between the firewalls","A clientless portal","A client VPN on every device","Telnet to the core router"],"a":0,"why":"The gateways carry the tunnel for the whole site.","obj":"3.5a"},
        {"q":"Which protocol suite commonly protects site-to-site VPN tunnels?","c":["IPsec","TFTP","SNMPv2c","HTTP"],"a":0,"why":"IPsec provides encryption and integrity for site-to-site tunnels.","obj":"3.5a"},
        {"q":"Which VPN option gives a contractor browser access to two web apps with nothing installed?","c":["A site-to-site VPN","A full-tunnel client VPN","A clientless VPN portal","Out-of-band management"],"a":2,"why":"Clientless VPNs work through a TLS web portal.","obj":"3.5b"},
        {"q":"Which method configures a switch that has no IP address yet?","c":["SSH","A REST API","SNMP","The console port"],"a":3,"why":"Console access needs no network settings.","obj":"3.5c"},
        {"q":"Which management method suits automation scripts that change many devices?","c":["The console port","An API","A GUI clicked by hand","A wireless survey"],"a":1,"why":"APIs give programmatic, repeatable access.","obj":"3.5c"},
        {"q":"Administrators must reach device management interfaces only from one hardened, logged server. What is it called?","c":["A jump box","A load balancer","A honeypot","A captive portal"],"a":0,"why":"Jump boxes concentrate and record administrative access.","obj":"3.5d"},
        {"q":"Why do firewalls often allow SSH to network devices only from the jump box?","c":["SSH does not work from laptops","The jump box speeds up SSH","It limits management access to one controlled and monitored source","It replaces the need for passwords"],"a":2,"why":"One path is easier to secure and audit than many.","obj":"3.5d"},
        {"q":"How can administrators reach the core switches when the production network is completely down?","c":["Through the DHCP server","Through the guest Wi-Fi","Through out-of-band management, such as console servers on a separate network or cellular link","Through in-band SSH"],"a":2,"why":"Out-of-band paths do not depend on the production network.","obj":"3.5e"},
        {"q":"Management traffic that travels over the same network it manages is called what?","c":["Split tunneling","In-band management","Port mirroring","Out-of-band management"],"a":1,"why":"In-band shares the production path and fails with it.","obj":"3.5e"}
      ] },
    "np-sec-concepts": { title: "Logical security: encryption, certificates, identity and access",
      mins: 4,
      domain: D4,
      covers: ["4.1a"],
      body: `
## Logical security in depth [4.1a]
**Encryption** protects data in two states. Data in transit is protected by TLS, IPsec, SSH and WPA3; data at rest by full-disk encryption (such as BitLocker) and encrypted storage.

**Certificates** prove identity for TLS. A public key infrastructure (PKI) issues them from a certificate authority that devices trust. A self-signed certificate is signed by its own server, so nothing trusts it by default and browsers warn.

**Identity and access management (IAM)** decides who you are and what you may do.

| Authentication | Meaning |
| --- | --- |
| Multifactor (MFA) | Two or more factor types: something you know, have or are |
| Single sign-on (SSO) | Sign in once, reach many apps |
| RADIUS | Network access authentication for Wi-Fi, VPN and 802.1X |
| TACACS+ | Device administration, with command authorization and accounting |
| LDAP | Directory queries (LDAPS on 636 encrypts them) |
| SAML | Web SSO federation between an identity provider and apps |
| Time-based one-time passwords | Codes that change every 30 seconds |

| Authorization | Meaning |
| --- | --- |
| Least privilege | Only the access a role needs |
| Role-based access control (RBAC) | Permissions attached to roles, and users added to roles |

**Geofencing** allows or blocks access by location, such as blocking administrator sign-ins from outside the country.

**Example:** help desk staff are added to a role that can reset passwords but not edit firewall rules. A stolen help desk account therefore cannot open the firewall.

!exam[4.1a]: RADIUS is for users getting onto the network; TACACS+ is for administrators managing devices. "Authorize each command an admin types" means TACACS+.
`,
      quiz: [
        {"q":"A user signs in once and reaches email, the learning platform and the help desk. What is this?","c":["MFA","SSO","RADIUS","Geofencing"],"a":1,"why":"Single sign-on reuses one authentication across applications.","obj":"4.1a"},
        {"q":"Which protocol authenticates users for 802.1X Wi-Fi?","c":["TACACS+","RADIUS","SNMP","Kerberos only"],"a":1,"why":"802.1X authenticators talk to a RADIUS server.","obj":"4.1a"},
        {"q":"Full-disk encryption protects data in which state?","c":["In transit","At rest","In DNS","In memory only"],"a":1,"why":"Disk encryption protects stored data on lost or stolen devices.","obj":"4.1a"},
        {"q":"Why do browsers warn about a self-signed certificate?","c":["It is valid only for email","It expired the moment it was created","It uses too strong encryption","It was not issued by a certificate authority the browser trusts"],"a":3,"why":"Trust comes from a chain to a known CA.","obj":"4.1a"},
        {"q":"Which approach lets help desk staff reset passwords but not change firewall rules?","c":["One shared administrator account","Role-based access control with least privilege","A captive portal","Geofencing"],"a":1,"why":"Roles carry only the permissions the job needs.","obj":"4.1a"}
      ] },
    "np-sec-concepts-2": { title: "Physical security, deception, terms, compliance and segmentation",
      mins: 8,
      domain: D4,
      covers: ["4.1b","4.1c","4.1d","4.1e","4.1f"],
      body: `
## Physical security [4.1b]
| Control | Purpose |
| --- | --- |
| Cameras | Deter and record who entered |
| Locks and badge readers | Control and log access to rooms and racks |
| Access control vestibule | Two doors so only one person enters at a time, stopping tailgating |

**Example:** the server room door logs every badge, and a camera records the door, so the team can see who entered before a cable went missing.

!exam[4.1b]: A badge reader alone cannot stop tailgating; a vestibule or a guard can. Cameras deter and record but do not prevent entry.

## Deception technologies [4.1c]
A honeypot is a decoy system that looks valuable. Nobody legitimate uses it, so any connection to it is suspicious. A honeynet is a network of decoys.

**Example:** a fake "payroll" server in the server VLAN alerts the team when a compromised laptop starts probing it.

!exam[4.1c]: Honeypots detect and study attackers; they do not block anything. Never place real data on one.

## Common security terminology [4.1d]
| Term | Meaning |
| --- | --- |
| Vulnerability | A weakness, such as an unpatched service |
| Threat | Someone or something that could exploit it |
| Exploit | The code or technique that uses the weakness |
| Risk | Likelihood times impact of a threat exploiting a vulnerability |
| Confidentiality, integrity, availability (CIA) | Keep data secret, accurate and usable |

**Worked example:** an internet-facing server runs an old remote desktop version (vulnerability), attackers scan for it (threat) with a public attack tool (exploit). Patching removes the vulnerability and lowers the risk.

!exam[4.1d]: Ransomware that locks data hits availability first; data theft hits confidentiality; tampering hits integrity.

## Audits and regulatory compliance [4.1e]
| Requirement | Applies to |
| --- | --- |
| Data locality | Laws that require data to stay in a country or region |
| PCI DSS | Any system that stores, processes or transmits payment card data |
| GDPR | Personal data of people in the European Union |

!exam[4.1e]: PCI DSS is an industry standard enforced through card brand contracts, not a government law. GDPR is a law. Both may apply to the same organization.

## Network segmentation enforcement [4.1f]
Segmentation puts different kinds of devices into separate networks with rules between them.

| Segment | Why |
| --- | --- |
| IoT and IIoT | Cameras, sensors and building systems are hard to patch |
| SCADA, ICS and OT | Industrial control must never be reachable from user networks |
| Guest | Visitors get internet only |
| BYOD | Personal devices get limited access |

!exam[4.1f]: Segmentation limits lateral movement. A compromised camera on its own VLAN with tight rules cannot reach the student information system.
`,
      quiz: [
        {"q":"Which physical control stops one person from following another through a secure door?","c":["A security camera","A honeypot","A badge reader alone","An access control vestibule"],"a":3,"why":"Vestibules admit one person at a time.","obj":"4.1b"},
        {"q":"Which control records who entered the server room and when?","c":["Badge locks that log entries, with a camera on the door","A spanning tree root bridge","A screened subnet","WPA3"],"a":0,"why":"Logs and video show who entered.","obj":"4.1b"},
        {"q":"What is a honeynet?","c":["A backup site","A wireless mesh network","A network of decoy systems used to detect and study attackers","A cluster of production servers"],"a":2,"why":"Any activity in the honeynet is suspicious by design.","obj":"4.1c"},
        {"q":"Why is a connection to a honeypot a strong warning sign?","c":["No legitimate user has a reason to use it","It blocks attackers automatically","It is the only server with real data","It always carries malware"],"a":0,"why":"Decoys have no business purpose, so traffic to them is suspicious.","obj":"4.1c"},
        {"q":"A weakness in an unpatched service is called what?","c":["An exploit","A vulnerability","A threat","A risk register"],"a":1,"why":"The vulnerability is the weakness itself.","obj":"4.1d"},
        {"q":"Attackers alter grades in a database without being noticed. Which part of the CIA triad is harmed?","c":["Accounting","Confidentiality","Integrity","Availability"],"a":2,"why":"Unauthorized changes break integrity.","obj":"4.1d"},
        {"q":"The cafeteria's card terminals must meet which standard?","c":["GDPR","SAML","802.1X","PCI DSS"],"a":3,"why":"PCI DSS covers card payment data.","obj":"4.1e"},
        {"q":"A law requires that certain student records stay within the country. What is this requirement called?","c":["Geofencing","Elasticity","Data locality","Multitenancy"],"a":2,"why":"Data locality rules say where data may be stored.","obj":"4.1e"},
        {"q":"Why put building cameras and HVAC controllers on their own segment?","c":["Segmentation makes them faster to install","They cannot use IP addresses","They need more bandwidth than PCs","They are hard to patch, so isolating them limits what an attacker can reach"],"a":3,"why":"Segmentation contains a compromise.","obj":"4.1f"},
        {"q":"Which segment gives personal devices limited access?","c":["The SCADA network","The server VLAN","The management network","A BYOD network"],"a":3,"why":"Personal devices are kept apart from managed systems.","obj":"4.1f"}
      ] },
    "np-attacks": { title: "Attacks: DoS, VLAN hopping, MAC flooding, ARP and DNS",
      mins: 9,
      domain: D4,
      covers: ["4.2a","4.2b","4.2c","4.2d","4.2e"],
      body: `
## Denial of service [4.2a]
A denial of service (DoS) attack overwhelms a service so legitimate users cannot reach it. A distributed DoS (DDoS) uses thousands of compromised machines, which makes blocking by address impractical.

| Defense | How it helps |
| --- | --- |
| Upstream scrubbing or DDoS protection service | Absorbs the flood before it reaches you |
| CDN | Spreads public content across many edge servers |
| Rate limiting | Caps requests per source |

!exam[4.2a]: Sudden traffic from thousands of unrelated sources far above the baseline is an attack; slow growth over months is capacity planning.

## VLAN hopping [4.2b]
| Method | How it works | Defense |
| --- | --- | --- |
| Switch spoofing | The attacker's device negotiates a trunk with DTP | Static access ports, trunk negotiation off |
| Double tagging | Two 802.1Q tags; the first is stripped on a native VLAN trunk | Unused native VLAN on trunks, never assign it to users |

!exam[4.2b]: Double tagging only works one way and only when the attacker's access VLAN matches a trunk's native VLAN, which is why best practice moves the native VLAN to an unused number.

## MAC flooding [4.2c]
The attacker sends frames from thousands of fake MAC addresses until the switch's MAC table is full. The switch then floods unknown frames out every port, where the attacker can capture them.

**Example:** port security with a maximum of two MAC addresses on each access port shuts down the attacker's port within seconds.

!exam[4.2c]: The defense for MAC flooding is port security (limit MACs per port), not DHCP snooping or DNSSEC.

## ARP poisoning and spoofing [4.2d]
ARP has no authentication. An attacker sends unsolicited ARP replies saying "the gateway's IP is at my MAC". Victims then send their traffic through the attacker, an on-path attack.

| Defense | How it helps |
| --- | --- |
| Dynamic ARP inspection (DAI) | Drops ARP replies that do not match DHCP snooping bindings |
| Static ARP entries | For a few critical hosts |

!exam[4.2d]: ARP attacks stay inside one subnet, because ARP never crosses a router. A remote attacker needs a foothold on the local segment first.

## DNS poisoning and spoofing [4.2e]
DNS cache poisoning plants false records in a resolver's cache, so everyone using it is sent to the attacker's address. DNS spoofing forges answers to a victim's queries.

**Example:** users who type the bank's name reach a convincing fake site because the local resolver cached a forged record.

!exam[4.2e]: DNSSEC validation lets resolvers reject forged answers. Encrypting queries with DoH or DoT hides them but does not prove that the answers are genuine.
`,
      quiz: [
        {"q":"Users get the right IP settings but a gateway that sends traffic through a student's laptop. Which attack, and which defense?","c":["MAC flooding, port security","Rogue DHCP, DHCP snooping","DNS poisoning, DNSSEC","Evil twin, WPA3"],"a":1,"why":"A rogue DHCP server handed out its own gateway; snooping blocks offers on untrusted ports.","obj":"4.2f"},
        {"q":"Someone follows a teacher through a badge door without badging in. What is this?","c":["Shoulder surfing","Tailgating","Phishing","Vishing"],"a":1,"why":"Tailgating (piggybacking) bypasses physical access control.","obj":"4.2i"},
        {"q":"Thousands of compromised devices flood the district's portal until it stops responding. Which attack is this?","c":["Dumpster diving","A distributed denial of service","ARP spoofing","An evil twin"],"a":1,"why":"Many sources at once make it a DDoS.","obj":"4.2a"},
        {"q":"Which defense absorbs a large DDoS before it reaches the district's own link?","c":["A captive portal","Port security","An upstream scrubbing or DDoS protection service","A longer DHCP lease"],"a":2,"why":"The flood must be stopped upstream, before it fills your link.","obj":"4.2a"},
        {"q":"How does switch spoofing let an attacker hop VLANs?","c":["It forges DNS answers","It cracks the Wi-Fi passphrase","The attacker's device negotiates a trunk with the switch","It floods the MAC table"],"a":2,"why":"A trunk carries every VLAN; static access ports prevent it.","obj":"4.2b"},
        {"q":"Which practice defeats double-tagging attacks?","c":["Using VLAN 1 for all users","Enabling Telnet","Turning off spanning tree","Using an unused VLAN as the native VLAN on trunks"],"a":3,"why":"The attack depends on the user VLAN matching the native VLAN.","obj":"4.2b"},
        {"q":"What does a MAC flooding attack make a switch do?","c":["Drop all broadcasts","Flood frames out every port after its MAC table fills","Shut down every port","Change its IP address"],"a":1,"why":"A full table makes the switch behave like a hub for unknown destinations.","obj":"4.2c"},
        {"q":"Which feature stops MAC flooding at the access port?","c":["Port security with a MAC address limit","DNSSEC","A honeypot","NAT"],"a":0,"why":"Limiting MACs per port blocks the flood.","obj":"4.2c"},
        {"q":"Which feature drops forged ARP replies on access ports?","c":["Dynamic ARP inspection","Storm control","Band steering","BPDU guard"],"a":0,"why":"DAI compares ARP messages with trusted DHCP bindings.","obj":"4.2d"},
        {"q":"What does an attacker gain by poisoning ARP caches with the gateway's IP and the attacker's MAC?","c":["The switch reboots","The attacker gets a DHCP lease","The attacker joins the Wi-Fi","Victims' traffic passes through the attacker, an on-path position"],"a":3,"why":"The attacker can read or alter traffic before forwarding it.","obj":"4.2d"},
        {"q":"Which defense lets a resolver reject forged DNS records?","c":["A longer TTL","DNS over HTTPS alone","A hosts file on the server","DNSSEC validation"],"a":3,"why":"Signatures prove the records came from the zone owner.","obj":"4.2e"},
        {"q":"Everyone using one resolver is sent to a fake website for a real domain. Which attack is this?","c":["MAC flooding","Tailgating","DNS cache poisoning","VLAN hopping"],"a":2,"why":"The resolver's cache holds a forged record.","obj":"4.2e"}
      ] },
    "np-attacks-2": { title: "Rogue devices, evil twins, on-path attacks, social engineering and malware",
      mins: 9,
      domain: D4,
      covers: ["4.2f","4.2g","4.2h","4.2i","4.2j"],
      body: `
## Rogue devices and services [4.2f]
| Rogue | Effect | Defense |
| --- | --- | --- |
| Rogue DHCP server | Hands out a wrong gateway or DNS server | DHCP snooping (offers only from trusted ports) |
| Rogue access point | Opens a backdoor into the wired network | 802.1X on wired ports, wireless intrusion prevention |

**Example:** a teacher plugs a home router into a classroom jack. Nearby PCs get the gateway 192.168.0.1 and lose network access until DHCP snooping blocks the router's offers.

!exam[4.2f]: A rogue AP is plugged into your network; an evil twin is an outsider's AP imitating your SSID. The defenses differ: port control for rogues, user awareness and WPA3 or certificates for evil twins.

## Evil twin [4.2g]
An evil twin is an access point that broadcasts a legitimate SSID so users connect to it. It can show fake sign-in pages and capture traffic.

**Example:** a laptop in the parking lot broadcasts the district's guest SSID at high power. Phones near the entrance join it, and a fake portal asks for staff credentials.

| Defense | How it helps |
| --- | --- |
| 802.1X with server certificate validation | Clients refuse an AP that cannot present the real RADIUS certificate |
| Wireless intrusion prevention | Detects an SSID broadcast from an unknown AP |
| User awareness | Staff report unexpected sign-in prompts |

!exam[4.2g]: Enterprise Wi-Fi with server certificate validation defeats evil twins, because the fake AP cannot present the district's RADIUS certificate.

## On-path attack [4.2h]
In an on-path attack (formerly man-in-the-middle), the attacker secretly relays traffic between two parties and can read or change it. ARP poisoning, rogue access points and DNS spoofing are common ways in.

**Example:** after poisoning ARP, an attacker downgrades a victim's connections to plain HTTP where it can.

!exam[4.2h]: TLS with valid certificates is the main protection: an on-path attacker cannot present a trusted certificate for the real site, so users see a warning if they look.

## Social engineering [4.2i]
| Technique | What it is |
| --- | --- |
| Phishing | Fraudulent email that tricks users into giving credentials or running malware |
| Dumpster diving | Searching discarded documents and equipment |
| Shoulder surfing | Watching someone type a password or PIN |
| Tailgating | Following an authorized person through a secure door |

!exam[4.2i]: A caller who claims to be IT and asks for an MFA code is social engineering (vishing), not a technical attack. No legitimate IT staff need your code.

## Malware [4.2j]
| Type | Behavior |
| --- | --- |
| Virus | Attaches to files, needs a user action to spread |
| Worm | Spreads by itself across the network |
| Ransomware | Encrypts data and demands payment |
| Trojan | Looks legitimate, carries a hidden payload |
| Rootkit | Hides itself deep in the system |
| Spyware and keyloggers | Steal information |

!exam[4.2j]: Worms spread without user action by exploiting network services, which is why patching exposed services matters more than user training against them.
`,
      quiz: [
        {"q":"PCs in one room get a wrong gateway from a device someone plugged in. Which feature stops this?","c":["DHCP snooping","NTP","Band steering","Port mirroring"],"a":0,"why":"Snooping allows DHCP offers only on trusted ports.","obj":"4.2f"},
        {"q":"An unauthorized access point plugged into a wall jack creates an open way into the network. What is it called?","c":["A honeypot","A jump box","An evil twin","A rogue access point"],"a":3,"why":"Rogue APs are attached to your network without approval.","obj":"4.2f"},
        {"q":"An AP in the parking lot broadcasts the district's SSID name and shows a fake sign-in page. Which attack is this?","c":["An evil twin","DNSSEC","MAC flooding","A rogue DHCP server"],"a":0,"why":"It impersonates a real network.","obj":"4.2g"},
        {"q":"Which setting defeats evil twins on staff Wi-Fi?","c":["MAC filtering","A shorter DHCP lease","802.1X with clients that validate the RADIUS server certificate","Hiding the SSID"],"a":2,"why":"A fake AP cannot present the trusted server certificate.","obj":"4.2g"},
        {"q":"What defines an on-path attack?","c":["The attacker floods a server with requests","The attacker steals a laptop","The attacker guesses passwords offline","The attacker secretly relays traffic between two parties and can read or change it"],"a":3,"why":"The attacker sits in the middle of the conversation.","obj":"4.2h"},
        {"q":"Which protection makes an on-path attacker's fake website show a certificate warning?","c":["TLS with certificates from a trusted authority","Storm control","A longer DHCP lease","Port mirroring"],"a":0,"why":"The attacker cannot present a trusted certificate for the real site.","obj":"4.2h"},
        {"q":"Someone watches a teacher type her password at the front desk. Which technique is this?","c":["Phishing","Shoulder surfing","Dumpster diving","Tailgating"],"a":1,"why":"Observing input directly is shoulder surfing.","obj":"4.2i"},
        {"q":"Someone follows a staff member through a badge door without badging in. What is this?","c":["Shoulder surfing","Tailgating","Phishing","Spoofing"],"a":1,"why":"Entering on someone else's badge is tailgating.","obj":"4.2i"},
        {"q":"Which malware spreads across the network by itself without user action?","c":["A Trojan","Adware","A worm","A virus"],"a":2,"why":"Worms exploit network services to copy themselves.","obj":"4.2j"},
        {"q":"Files are encrypted and a note demands payment. Which malware is this?","c":["Spyware","Ransomware","A keylogger","A rootkit"],"a":1,"why":"Ransomware holds data for ransom.","obj":"4.2j"}
      ] },
    "np-defense": { title: "Defenses: hardening, NAC, keys, rules and zones",
      mins: 11,
      domain: D4,
      covers: ["4.3a","4.3b","4.3c","4.3d","4.3e"],
      body: `
## Device hardening [4.3a]
| Step | Why |
| --- | --- |
| Change default passwords | Defaults are published online |
| Disable unused services (Telnet, HTTP, unused SNMP) | Fewer ways in |
| Shut down unused ports or put them in an unused VLAN | No rogue devices on spare jacks |
| Update firmware | Close known vulnerabilities |

[[try:harden]]

!exam[4.3a]: "Disable unused ports" and "change default credentials" are the two hardening answers the exam reaches for first. Enabling everything "for troubleshooting" is always wrong.

## Network access control [4.3b]
| Control | How it works | Strength |
| --- | --- | --- |
| Port security | Limits and learns MAC addresses per port | Stops MAC flooding and casual plug-ins |
| 802.1X | Supplicant, authenticator (switch or AP) and RADIUS server; the port opens only after authentication | Strong, per user or device |
| MAC filtering | Allows listed MAC addresses | Weak: MACs are easy to spoof |
| Posture assessment | Checks patches and antivirus before granting access | Quarantines unhealthy devices |

!exam[4.3b]: In 802.1X the switch is the authenticator, not the authentication server. The RADIUS server makes the decision.

## Key management [4.3c]
Keys and certificates must be generated securely, stored with limited access (hardware security modules, key vaults), rotated on a schedule and revoked when compromised.

**Example:** when a network technician leaves, the team rotates the Wi-Fi passphrase, SNMPv3 keys and any shared device passwords the technician knew.

!exam[4.3c]: The strongest encryption is useless once its key leaks. Rotation and access control for keys are part of security, not optional extras.

## Security rules [4.3d]
| Rule type | Filters by |
| --- | --- |
| Access control list (ACL) | Addresses, protocols and ports |
| URL filtering | Specific sites or URLs |
| Content filtering | Categories and content types, such as gambling or malware |

Rules are checked top down; the first match wins, and anything that matches no rule hits the implicit deny.

**Example:** a guest rule "allow any to any" placed above "deny guest to 10.0.0.0/8" lets guests reach internal servers, because the allow matches first.

!exam[4.3d]: Order matters. Put specific denies above broad allows, and remember the implicit deny at the end of every list.

## Security zones [4.3e]
| Zone | Trust | Contents |
| --- | --- | --- |
| Trusted (internal) | High | Staff networks, servers |
| Untrusted | None | The internet |
| Screened subnet (DMZ) | Partial | Public servers, reachable from the internet but cut off from the inside |

!exam[4.3e]: Public-facing servers belong in the screened subnet. Rules from it to the inside should allow only the specific ports a service needs, such as one database port.
`,
      quiz: [
        {"q":"Where do public-facing web servers belong?","c":["The internal LAN","A screened subnet (DMZ)","The management VLAN","The guest VLAN"],"a":1,"why":"A screened subnet limits what a compromised public server can reach.","obj":"4.3e"},
        {"q":"Which step hardens a new switch?","c":["Put every port in VLAN 1","Shut down unused ports and disable Telnet and the HTTP server","Keep the default administrator password","Enable every service for later"],"a":1,"why":"Hardening removes unused ways in.","obj":"4.3a"},
        {"q":"In 802.1X, which device decides whether a user may connect?","c":["The RADIUS authentication server","The switch acting as authenticator","The DHCP server","The user's laptop"],"a":0,"why":"The authenticator only relays; the server decides.","obj":"4.3b"},
        {"q":"Why is MAC filtering weak on its own?","c":["MAC addresses change every hour","MAC addresses are easy to observe and spoof","It requires IPv6","It only works on fiber"],"a":1,"why":"An attacker can copy an allowed MAC.","obj":"4.3b"},
        {"q":"A technician who knew the SNMPv3 keys leaves the district. What should happen?","c":["Nothing, if the account is disabled","Turn off SNMP permanently","Publish the keys so everyone knows them","Rotate the keys and other shared secrets the technician knew"],"a":3,"why":"Shared secrets survive account removal, so they must change.","obj":"4.3c"},
        {"q":"Where should encryption keys be stored?","c":["In a protected store with limited access, such as a hardware security module or key vault","In email","In a shared spreadsheet","On the rack diagram"],"a":0,"why":"Access to keys must be tightly controlled.","obj":"4.3c"},
        {"q":"Which control blocks whole categories of websites, such as gambling?","c":["Port security","Spanning tree","Content filtering","A static route"],"a":2,"why":"Content filters classify sites into categories.","obj":"4.3d"},
        {"q":"A firewall's first rule allows everything from the guest network; the second denies guests to internal subnets. What happens?","c":["Guests are blocked, because deny rules always win","The firewall merges the rules","The second rule is checked first","Guests reach internal subnets, because the first matching rule wins"],"a":3,"why":"Rules are evaluated in order; move the deny above the allow.","obj":"4.3d"},
        {"q":"Which zone is the internet in a firewall design?","c":["Trusted","Untrusted","Management","Screened subnet"],"a":1,"why":"Traffic from the internet is denied unless a rule allows it.","obj":"4.3e"}
      ],
      tries: { "harden": { "goal": "Shut down unused ports Gi1/0/10 through Gi1/0/24 on SW1 and put them in VLAN 999.", "devices": (L) => K.switchPcs(L, { sw: ["vlan 999", "name PARKING"] }), "check": (c) => Array.from({ length: 15 }, (_, i) => `Gi1/0/${i + 10}`).every((n) => { const i = K.ifc(c.lab, "SW1", n); return i.shut && i.accessVlan === 999; }), "hint": "{{interface range g1/0/10 - 24}}, {{switchport mode access}}, {{switchport access vlan 999}}, {{shutdown}}.", "solution": ["enable", "configure terminal", "interface range g1/0/10 - 24", "switchport mode access", "switchport access vlan 999", "shutdown", "end"], "obj": ["4.3a"] } } },
    "np-methodology": { title: "The troubleshooting method",
      mins: 12,
      domain: D5,
      covers: ["5.1a","5.1b","5.1c","5.1d","5.1e","5.1f","5.1g"],
      body: `
CompTIA's seven steps appear on the exam in order. Learn them exactly, then practice naming the step from what a technician is doing.

## Step 1: Identify the problem [5.1a]
| Action | What it sounds like |
| --- | --- |
| Gather information | Read the ticket, check monitoring and logs |
| Question users | "What exactly happens? Since when? Who else?" |
| Identify symptoms | Error messages, which apps fail, which rooms |
| Determine if anything changed | Updates, moves, new devices, configuration changes |
| Duplicate the problem, if possible | Sign in from your own device in the same room |
| Approach multiple problems individually | Split "Wi-Fi is slow and printing fails" into two issues |

**Example:** a teacher reports "the internet is down". Questions show that only her classroom is affected and that the room was rearranged yesterday. That change is the strongest lead.

!exam[5.1a]: "Determine if anything has changed" and "approach multiple problems individually" both belong to step 1. A question that lists several symptoms wants them handled one at a time.

## Step 2: Establish a theory of probable cause [5.1b]
| Approach | How it works |
| --- | --- |
| Question the obvious | Power, cables, link lights, the simple things first |
| Top to bottom (OSI) | Start at the application and work down |
| Bottom to top (OSI) | Start at the cable and work up |
| Divide and conquer | Start in the middle (for example, ping the gateway) and go up or down from the result |

**Example:** after the room move, the obvious theory is a cable left unplugged or plugged into a dead wall jack.

!exam[5.1b]: Step 2 only forms the theory. Swapping parts to see what happens is step 3, testing the theory.

## Step 3: Test the theory to determine the cause [5.1c]
| Result | Next move |
| --- | --- |
| Theory confirmed | Determine the next steps to resolve the problem |
| Theory not confirmed | Establish a new theory or escalate |

**Example:** you plug the PC into a known-good jack. The link light comes on and the PC gets an address, so the theory (dead wall jack) is confirmed.

!exam[5.1c]: When the test does not confirm the theory, the answer is "establish a new theory or escalate", never "implement the fix anyway".

## Step 4: Establish a plan of action [5.1d]
Plan the fix and identify its potential effects: who loses service, for how long, whether a change request is needed, and how to roll back.

| Question | Example answer |
| --- | --- |
| What will the fix touch? | The patch panel and switch port for that room |
| Who is affected? | One classroom, for about five minutes |
| When is it allowed? | During the teacher's planning period |
| How do we undo it? | Repatch to the original port |

!exam[5.1d]: Identifying potential effects belongs to step 4, before anything changes.

## Step 5: Implement the solution or escalate [5.1e]
| Escalate when | Example |
| --- | --- |
| The fix needs access you do not have | A firewall or core switch change |
| The fix needs a vendor | A failed circuit from the provider |
| The fix needs authority | Downtime for a whole building during school hours |

**Example:** the jack is dead because the cable inside the wall is cut. Pulling a new run needs the cabling contractor, so you escalate with your findings and a temporary patch.

!exam[5.1e]: Escalating with good notes is a correct step, not a failure.

## Step 6: Verify full system functionality [5.1f]
Confirm that everything works for the user, not just that the first symptom is gone, and add preventive measures where they make sense.

| Verify | Prevent |
| --- | --- |
| User signs in, opens the attendance app, prints | Label the jack and the patch panel port |
| The switch port shows no errors | Update the cable map |

!exam[5.1f]: Preventive measures are part of step 6. "Verify full system functionality" means the whole job the user does, not one ping.

## Step 7: Document findings, actions and outcomes [5.1g]
Record the findings, actions, outcomes and lessons learned. CompTIA says to document throughout the process, and documentation is still the last step listed.

| Ticket field | Steps it records |
| --- | --- |
| Issue reported, findings | Steps 1 to 3 |
| Steps taken, resolution | Steps 4 and 5 |
| Next step | Steps 6 and 7 |

!work: Your ticket format already mirrors this: Issue Reported, Findings, Steps Taken, Resolution, Next Step.

!exam[5.1g]: The trap answers put "implement" before "test the theory" or skip "verify". Documenting comes last, every time.

[[drill:steps]]
`,
      quiz: [
        {"q":"A technician confirms the theory that a bad patch cable caused the outage. What is the next step?","c":["Document the findings","Establish a plan of action","Verify full functionality","Question the user"],"a":1,"why":"After the theory is confirmed comes the plan of action, then implementation, verification and documentation.","obj":"5.1d"},
        {"q":"Which step comes last?","c":["Verify full system functionality","Implement the solution","Document findings, actions and outcomes","Escalate"],"a":2,"why":"Documentation closes every troubleshooting effort.","obj":"5.1g"},
        {"q":"A user reports that Wi-Fi is slow and that the printer is offline. What should the technician do first?","c":["Reboot the access point and the printer together","Treat them as two problems and work on them one at a time","Escalate both to the network team","Document both as resolved"],"a":1,"why":"Step 1 says to approach multiple problems individually.","obj":"5.1a"},
        {"q":"Which approach starts by pinging the default gateway and moves up or down the OSI model from the result?","c":["Bottom to top","Question the obvious","Divide and conquer","Top to bottom"],"a":2,"why":"Divide and conquer starts in the middle of the model.","obj":"5.1b"},
        {"q":"A technician tests the theory that a switch port is bad, but the device fails on a known-good port too. What comes next?","c":["Document the issue as resolved","Verify full system functionality","Establish a new theory or escalate","Implement the switch replacement anyway"],"a":2,"why":"An unconfirmed theory sends you back to form a new one or escalate.","obj":"5.1c"},
        {"q":"A technician confirms that a provider's circuit has failed. What is the right action in step 5?","c":["Close the ticket","Escalate to the provider with the findings","Replace the district's router","Establish a new theory"],"a":1,"why":"The fix is beyond the technician's control, so step 5 is to escalate.","obj":"5.1e"},
        {"q":"After replacing a patch cable, what does \"verify full system functionality\" include?","c":["Closing the ticket immediately","Confirming the user can do their normal work and adding preventive measures such as labels","Questioning the user again","Pinging the gateway once"],"a":1,"why":"Verification covers the whole job, plus prevention where it applies.","obj":"5.1f"}
      ],
      drills: {
        "steps": { title: "Name the step", goal: "Read what the technician is doing and pick the step of the CompTIA method.", obj: ["5.1a","5.1b","5.1c","5.1d","5.1e","5.1f","5.1g"], rounds: [
          {"q":"A teacher reports that the projector stopped working. You ask whether anything changed in the room since yesterday.","c":["Document","Establish a theory of probable cause","Identify the problem","Test the theory"],"a":2,"why":"Asking about recent changes is part of identifying the problem.","obj":"5.1a"},
          {"q":"You decide the most likely cause is the HDMI cable that was replaced last week, and you plan to start at layer 1.","c":["Establish a plan of action","Identify the problem","Establish a theory of probable cause","Test the theory"],"a":2,"why":"Choosing a likely cause and an approach is forming the theory.","obj":"5.1b"},
          {"q":"You swap in a known-good cable to see whether the symptom goes away.","c":["Test the theory","Verify full system functionality","Establish a theory of probable cause","Implement the solution or escalate"],"a":0,"why":"Swapping a part to confirm or rule out the cause tests the theory.","obj":"5.1c"},
          {"q":"Before replacing the classroom switch, you check which rooms will lose service and when the change is allowed.","c":["Test the theory","Implement the solution or escalate","Establish a plan of action","Document"],"a":2,"why":"Planning the fix and its effects is step 4.","obj":"5.1d"},
          {"q":"The fix needs a firewall change you have no access to, so you hand the ticket to the network engineer with your notes.","c":["Implement the solution or escalate","Verify full system functionality","Establish a plan of action","Identify the problem"],"a":0,"why":"Escalating when the fix is beyond your access is step 5.","obj":"5.1e"},
          {"q":"After the fix, the teacher signs in, opens the attendance app and prints a test page, and you label the cable.","c":["Verify full system functionality and implement preventive measures","Test the theory","Implement the solution or escalate","Document"],"a":0,"why":"Checking the whole job and preventing a repeat is step 6.","obj":"5.1f"},
          {"q":"You record the cause, what you changed and what you learned in the ticket.","c":["Document findings, actions, outcomes and lessons learned","Verify full system functionality","Establish a plan of action","Identify the problem"],"a":0,"why":"Recording the outcome closes the process.","obj":"5.1g"}
        ] }
      } },
    "np-cable-issues": { title: "Cable and interface problems",
      mins: 10,
      domain: D5,
      covers: ["5.2a","5.2b"],
      body: `
## Cable issues [5.2a]
| Problem | Symptom | Fix |
| --- | --- | --- |
| Wrong fiber type: multimode patch on single-mode optics, or the reverse | Link down or heavy errors | Match the fiber to the optics: single-mode (OS1, OS2) for long runs, multimode (OM3, OM4) for short ones |
| Wrong category | A 10GBASE-T link only reaches 1 Gbps, or errors | Category 6A for 10 Gbps at 100 m (Category 6 reaches only about 55 m) |
| UTP beside electrical noise | Errors near motors, lights or elevator equipment | Shielded twisted pair (STP) with proper grounding, or reroute |
| Crosstalk (NEXT, FEXT) | Errors on a run that tests short and close | Re-terminate, keeping the twists right up to the connector |
| Attenuation | Drops on a long run | Keep copper runs at 100 m or less, including patch cords; use fiber or add a switch |
| Improper termination | Wire map fails: open, short or split pair | Re-terminate both ends to the same standard, usually T568B |
| TX and RX transposed | Fiber link down, no light received | Swap the pair so each transmitter feeds the far receiver |

| Category | Common rating |
| --- | --- |
| Category 5e | 1 Gbps at 100 m |
| Category 6 | 1 Gbps at 100 m, 10 Gbps to about 55 m |
| Category 6A | 10 Gbps at 100 m |
| Category 7 | 10 Gbps at 100 m, shielded, not a TIA standard |
| Category 8 | 25 or 40 Gbps to 30 m, data center runs |

**Example:** after a room move, a new 10GBASE-T uplink only links at 1 Gbps. The run is old Category 5e; replacing it with Category 6A fixes the speed.

!exam[5.2a]: Shielding fights interference, not attenuation; only a shorter run or fiber fixes distance. A fiber link that dies after a move points to swapped TX and RX, a dirty connector or the wrong fiber type.

## Interface issues: counters and port status [5.2b]
| Counter | Means | Usual cause |
| --- | --- | --- |
| CRC errors | Frames arrived damaged | Bad cable, interference, duplex mismatch |
| Runts | Frames smaller than 64 bytes | Collisions, duplex mismatch |
| Giants | Frames larger than 1518 bytes | MTU mismatch, jumbo frames on one side only |
| Drops | Frames thrown away by a full queue | Congestion on that port |
| Late collisions | Collisions after the first 64 bytes | The half-duplex side of a duplex mismatch |

| Port status | Means | Fix |
| --- | --- | --- |
| Administratively down | Someone typed {{shutdown}} | {{no shutdown}} |
| Error disabled | Port security, BPDU Guard or a link flap shut it | Fix the cause, then {{shutdown}} and {{no shutdown}} |
| Suspended | An EtherChannel member does not match the bundle | Make speed, duplex, VLANs and channel mode match |
| Down, not connected | No cable or the far end is off | Check the cable and the device |

~~~
SW1# show interfaces g1/0/2
GigabitEthernet1/0/2 is up, line protocol is up
  Full-duplex, 100Mb/s, media type is 10/100/1000BaseTX
     412 runts, 0 giants, 0 throttles
     1893 input errors, 1481 CRC, 0 frame, 0 overrun, 0 ignored
~~~
Runts and CRC errors on a full-duplex port, with late collisions on the far end, mean a duplex mismatch. Set both ends to auto, or both to the same fixed values.

[[try:errdis]]

!exam[5.2b]: Rising CRC errors point to layer 1; rising drops point to congestion; late collisions point to a duplex mismatch. "Suspended" is the EtherChannel answer.
`,
      quiz: [
        {"q":"A 130 m copper run between buildings drops packets. What is the likely cause?","c":["Duplex mismatch","Attenuation beyond the 100 m limit","Wrong VLAN","DNS"],"a":1,"why":"Copper Ethernet is rated to 100 m; beyond that the signal degrades.","obj":"5.2a"},
        {"q":"A fiber uplink between two closets stays down after both switches were reinstalled. The optics and cable test fine separately. What is the likely cause?","c":["The DHCP scope is exhausted","The transmit and receive strands are transposed","The copper run is longer than 100 m","The VLAN is wrong"],"a":1,"why":"Each transmitter must feed the far receiver; swapping the pair fixes it.","obj":"5.2a"},
        {"q":"A switch port shows rising runts and CRC errors, and the server on that port reports late collisions. What should you check?","c":["The PoE budget","Speed and duplex settings on both ends","The DNS server address","The wireless channel"],"a":1,"why":"These counters together are the signature of a duplex mismatch.","obj":"5.2b"},
        {"q":"A port that is part of an EtherChannel shows the status \"suspended\". What does that mean?","c":["Someone typed shutdown on it","Its settings do not match the other members of the bundle","BPDU Guard shut it down","The cable is unplugged"],"a":1,"why":"Members must match the bundle in speed, duplex, VLANs and mode.","obj":"5.2b"}
      ],
      tries: { "errdis": { "goal": "Gi1/0/2 is err-disabled after a BPDU Guard violation and the desk switch has been removed. Find it and bring the port back.", "devices": (L) => { const r = K.switchPcs(L, { sw: ["interface g1/0/2", "spanning-tree portfast", "spanning-tree bpduguard enable"] }); const i = L.dev("SW1").cfg.ifs[G("1/0/2")]; i.err = "bpduguard"; L.touch(); return r; }, "check": (c) => { const i = K.ifc(c.lab, "SW1", "Gi1/0/2"); return !i.err && !i.shut && K.ping(c.lab, "PC1", "10.0.10.12"); }, "hint": "{{show interfaces status err-disabled}}, then {{interface g1/0/2}}, {{shutdown}}, {{no shutdown}}.", "solution": ["enable", "show interfaces status err-disabled", "configure terminal", "interface g1/0/2", "shutdown", "no shutdown", "end"], "obj": ["5.2b"] } } },
    "np-hardware-issues": { title: "PoE and transceiver problems",
      mins: 8,
      domain: D5,
      covers: ["5.2c"],
      body: `
## Hardware issues: PoE and transceivers [5.2c]
### Power over Ethernet
| Standard | Name | Power at the switch port | Power at the device |
| --- | --- | --- | --- |
| 802.3af | PoE (Type 1) | 15.4 W | 12.95 W |
| 802.3at | PoE+ (Type 2) | 30 W | 25.5 W |
| 802.3bt Type 3 | PoE++ | 60 W | 51 W |
| 802.3bt Type 4 | PoE++ | 90 W | 71.3 W |

Two PoE problems appear on the exam:
- **Power budget exceeded.** A switch has a total PoE budget. When the connected devices ask for more than it has, new devices do not power up, or low-priority ports lose power.
- **Incorrect standard.** A device that needs PoE+ gets only 802.3af power, so it runs with reduced features or does not start. Passive PoE injectors also do not talk to 802.3af or 802.3at devices.

~~~
SW1# show power inline
Module   Available     Used     Remaining
          (Watts)     (Watts)    (Watts)
------   ---------   --------   ---------
1           370.0      362.4         7.6
~~~
**Example:** a new access point that needs 25.5 W will not start on this switch, because only 7.6 W remain. Move some cameras to another switch, set power priorities, or add a power supply.

### Transceivers
| Problem | Symptom | Fix |
| --- | --- | --- |
| Mismatch: wrong type | Short-reach (850 nm) optic at one end, long-reach (1310 nm) at the other: no link | Same type and wavelength on both ends |
| Mismatch: wrong speed | A 1 Gbps SFP at one end, a 10 Gbps SFP+ at the other | Match the speeds |
| Unsupported optic | The port refuses it or shuts down | Use an optic the switch supports |
| Signal strength too low | Errors or flapping; receive power below the optic's rated range | Clean the connectors, check splices and bends |
| Signal strength too high | Errors on a very short run with long-reach optics | Add an attenuator or use short-reach optics |

[[try:poe]]

!exam[5.2c]: Know the PoE numbers: 802.3af 15.4 W, 802.3at 30 W, 802.3bt up to 60 or 90 W at the switch port. "Some PoE devices work and new ones do not" points to the power budget; "the device starts but with features missing" points to the wrong standard.
`,
      quiz: [
        {"q":"A new PoE+ camera does not power up, while older cameras on the same switch work. The switch reports almost no remaining PoE power. What is the cause?","c":["The switch's PoE power budget is exceeded","The DHCP lease is too long","The camera needs a crossover cable","The VLAN is wrong"],"a":0,"why":"The total budget is used up, so new devices get no power.","obj":"5.2c"},
        {"q":"Which PoE standard provides up to 30 W at the switch port?","c":["802.11ax","802.3bt Type 4","802.3at (PoE+)","802.3af"],"a":2,"why":"PoE+ (802.3at) provides 30 W at the port and 25.5 W at the device.","obj":"5.2c"},
        {"q":"A fiber link shows rising errors, and the receive power is below the optic's rated range. What should you do first?","c":["Clean and inspect the connectors","Change the VLAN","Lower the DHCP lease time","Replace the switch"],"a":0,"why":"Dirty connectors are the most common cause of low receive power.","obj":"5.2c"}
      ],
      tries: { poe: { goal: "The new access point on Gi1/0/2 has no power, while the camera on Gi1/0/1 works. Find out why with a show command and get the access point powered.",
    devices: (L) => { K.ios(L, "SW1", "switch", 230, 70, ["interface g1/0/2", "power inline never"]); K.pc(L, "CAM1", 110, 220, { ip: "10.0.30.21", mask: "255.255.255.0" }, { type: "ap", label: "Camera", poe: { watts: 12.9, name: "CAM1", cls: "3" } }); K.pc(L, "AP1", 350, 220, { ip: "10.0.30.22", mask: "255.255.255.0" }, { type: "ap", label: "Access point", poe: { watts: 25.5, name: "AP1", cls: "4" } }); K.link(L, "SW1", G("1/0/1"), "CAM1"); K.link(L, "SW1", G("1/0/2"), "AP1"); return { start: "SW1", devices: ["SW1"] }; },
    check: (c) => { const i = K.ifc(c.lab, "SW1", "Gi1/0/2"); return !!i && i.poe !== "never" && !i.shut && K.ran(c, /^show power inline/, "SW1"); },
    hint: "{{show power inline}} lists each port. Gi1/0/2 shows Admin never: PoE is turned off on that port. Fix it with {{interface g1/0/2}} and {{power inline auto}}.",
    solution: ["enable", "show power inline", "configure terminal", "interface g1/0/2", "power inline auto", "end", "show power inline"] } } },
    "np-switching-issues": { title: "Switching and routing problems",
      mins: 9,
      domain: D5,
      covers: ["5.3a","5.3b"],
      body: `
## Switching issues [5.3a]
| Symptom | Likely cause | Check |
| --- | --- | --- |
| Network crawls, switch CPU at 100%, MAC addresses flap between ports | A switching loop: STP off or blocked, or an unmanaged switch cabled in a loop | {{show spanning-tree}}, recent cabling changes |
| Traffic takes a slow path through an old access switch | Wrong root bridge | {{show spanning-tree}}; set the core switch's priority lower |
| A port never forwards | It is the alternate (blocking) port, or still in listening or learning | Port roles and states |
| One PC has a link but reaches nothing in its subnet | Incorrect VLAN assignment on its port | {{show vlan brief}}, {{show interfaces status}} |
| Routing works but one application is blocked | An access control list (ACL) | {{show access-lists}} and its hit counters |

| STP term | Values |
| --- | --- |
| Root bridge | The switch with the lowest bridge ID: priority first (default 32768), then MAC address |
| Port roles | Root port (best path to the root), designated port (forwards on a segment), alternate or backup port (blocked) |
| Port states | 802.1D: blocking, listening, learning, forwarding. RSTP: discarding, learning, forwarding |

**Example:** nobody set STP priorities, so an old access switch with the lowest MAC address became root. Traffic between two core switches now crosses a 1 Gbps closet switch. Setting the core switch's priority to 4096 moves the root back.

[[try:wrongvlan]]

!exam[5.3a]: With default priorities, the oldest switch (lowest MAC) often wins the root election. A port in the wrong VLAN still shows a link light and can even get an address from the wrong scope.

## Route selection [5.3b]
A router picks a route in this order:

| Order | Rule |
| --- | --- |
| 1 | Longest prefix match: the most specific route wins |
| 2 | Administrative distance (AD), only between routes to the same prefix and length: connected 0, static 1, EIGRP 90, OSPF 110, RIP 120 |
| 3 | Metric, between routes from the same protocol |

The default route (0.0.0.0/0) is used only when nothing more specific matches.

~~~
R1# show ip route
Gateway of last resort is 203.0.113.1 to network 0.0.0.0
S*    0.0.0.0/0 [1/0] via 203.0.113.1
O     10.20.0.0/16 [110/2] via 10.0.12.2, GigabitEthernet0/0/0
S     10.20.30.0/24 [1/0] via 10.0.13.3
~~~
**Example:** traffic to 10.20.30.7 follows the static /24 through 10.0.13.3, not the OSPF /16, because the longer prefix wins. A missing default route breaks internet access while internal routes still work.

!exam[5.3b]: Longest prefix match beats administrative distance. AD only breaks ties between routes to the same prefix and length.
`,
      quiz: [
        {"q":"Users report the network crawls. Switch CPUs are at 100% and logs show MAC addresses moving between ports. What is the likely cause?","c":["A duplex mismatch on one PC","An exhausted DHCP scope","A wrong default gateway","A switching loop"],"a":3,"why":"Broadcast storms and MAC flapping are loop symptoms.","obj":"5.3a"},
        {"q":"Which switch becomes the STP root bridge?","c":["The one with the lowest bridge ID: lowest priority, then lowest MAC address","The switch with the most ports","The newest switch on the network","The one with the highest priority"],"a":0,"why":"Lowest bridge ID wins; set priorities so the core switch wins on purpose.","obj":"5.3a"},
        {"q":"A router has an OSPF route to 10.20.0.0/16 and a static route to 10.20.30.0/24. Which does traffic to 10.20.30.7 use?","c":["The OSPF /16, because OSPF is dynamic","The default route","Both, load balanced","The static /24, because the longest prefix wins"],"a":3,"why":"Prefix length is compared first; AD only matters for equal prefixes.","obj":"5.3b"},
        {"q":"Users can reach every internal subnet but no internet sites. The routing table shows no \"Gateway of last resort\". What is missing?","c":["The default route","The DNS server","A VLAN","An STP root bridge"],"a":0,"why":"Without 0.0.0.0/0, traffic to unknown networks is dropped.","obj":"5.3b"}
      ],
      tries: { wrongvlan: { goal: "PC2 has a link light but cannot reach PC1, which is in the same subnet. Use show commands on SW1 to find out why, then fix it.",
    devices: (L) => K.switchPcs(L, { sw: ["vlan 10", "name STAFF", "vlan 20", "name GUEST", "interface g1/0/1", "switchport mode access", "switchport access vlan 10", "interface g1/0/2", "switchport mode access", "switchport access vlan 20"] }),
    check: (c) => K.access(c.lab, "SW1", "Gi1/0/2", 10) && K.ping(c.lab, "PC2", "10.0.10.11"),
    hint: "{{show vlan brief}} shows Gi1/0/1 in VLAN 10 and Gi1/0/2 in VLAN 20. Put Gi1/0/2 in VLAN 10: {{interface g1/0/2}}, {{switchport access vlan 10}}.",
    solution: ["enable", "show vlan brief", "configure terminal", "interface g1/0/2", "switchport access vlan 10", "end", "show vlan brief"] } } },
    "np-service-issues": { title: "Address problems: pools, gateways, addresses and masks",
      mins: 11,
      domain: D5,
      covers: ["5.3c","5.3d","5.3e","5.3f"],
      body: `
Most "the network is down for me" tickets end in one of these four sections. Start with {{ipconfig /all}} on Windows or {{ip a}} and {{ip route}} on Linux.

## Address pool exhaustion [5.3c]
When a DHCP scope runs out, new clients get no lease. Windows then assigns itself an APIPA address (169.254.x.x). Clients that already have leases keep working until their leases expire.

| Cause | Fix |
| --- | --- |
| Scope too small for the devices (BYOD, guests) | A larger subnet or a second scope |
| Long leases on a busy guest network | Shorter leases, such as one hour |
| Stale leases from devices that left | Shorter leases, clean up old leases |

**Example:** 300 visitors join a guest network with a /24 scope and eight-day leases. By noon nobody new gets an address. One-hour leases and a /22 scope fix it for the next event.

A 169.254 address only says that no DHCP offer arrived. A stopped DHCP service gives the same symptom; troubleshoot that one here:

[[try:dhcpsvc]]

!exam[5.3c]: If devices with leases still work and only new ones fail, the pool is exhausted. If nobody gets a lease, the server, the relay or the path to it is down.

## Incorrect default gateway [5.3d]
| Test | Result with a wrong gateway |
| --- | --- |
| Ping a host in the same subnet | Works |
| Ping the configured gateway | Fails, or it is not a router |
| Ping anything in another subnet | Fails |

**Example:** a PC at 10.0.10.25/24 has the gateway 10.0.10.254, but the router interface is 10.0.10.1. Local file shares work; the internet and other buildings do not.

!exam[5.3d]: "Local works, remote fails" points to the default gateway first. The gateway must be an address in the host's own subnet.

## Incorrect IP address and duplicate addresses [5.3e]
| Problem | Symptom |
| --- | --- |
| Address from another subnet (a device moved rooms with a static address) | Nothing outside the cable works |
| Duplicate IP address | "Duplicate IP address" warnings; both devices drop in and out; the ARP entry for that address keeps changing MAC address |

**Example:** a printer was set by hand to 10.0.10.120, inside the DHCP range .100 to .200. When a laptop later leases .120, both devices start dropping off the network. Excluding the printer's address from the scope, or replacing the static setting with a DHCP reservation, stops it.

!exam[5.3e]: Duplicate addresses cause intermittent problems for both devices. Prevent them with exclusions or reservations for every static device, and record them in IPAM.

## Incorrect subnet mask [5.3f]
**Worked example:** the network is 10.0.10.0/24, but one PC has 10.0.10.25 with mask 255.255.0.0 (/16).

| Destination | What the PC decides | Result |
| --- | --- | --- |
| 10.0.10.40 | Local | Works |
| 10.0.20.5 (another VLAN) | Local, because it is inside 10.0.0.0/16, so it ARPs instead of using the gateway | Fails |
| 8.8.8.8 | Remote, sent to the gateway | Works |

!exam[5.3f]: A wrong mask breaks some destinations and not others, so it looks intermittent. Compare the mask with the IPAM record and with a working neighbor.
`,
      quiz: [
        {"q":"New laptops get 169.254 addresses but older ones with leases work. The DHCP server is up. What is likely?","c":["DNS is down","The scope is exhausted","The gateway is wrong","A duplex mismatch"],"a":1,"why":"Existing leases keep working; new clients find no free addresses.","obj":"5.3c"},
        {"q":"A Windows laptop shows the address 169.254.33.7. What does that tell you?","c":["DNS failed","It received no DHCP offer","It has a static address","The default gateway is wrong"],"a":1,"why":"APIPA is assigned when DHCP gets no answer; find out why next.","obj":"5.3c"},
        {"q":"A PC can open a file share on its own subnet but cannot reach any other network. Its address and mask are correct. What should you check next?","c":["The default gateway setting","The PoE budget","The STP root bridge","The DNS suffix"],"a":0,"why":"Local success with remote failure points to the gateway.","obj":"5.3d"},
        {"q":"A host is 192.168.5.40/24 with the default gateway 192.168.6.1. What is wrong?","c":["The mask is too long","The gateway is not in the host's subnet","The address is APIPA","Nothing; this works"],"a":1,"why":"A host can only reach a gateway inside its own subnet.","obj":"5.3d"},
        {"q":"Two devices drop off the network at random, and Windows reports an address conflict. What is the likely cause?","c":["A wrong subnet mask on the router","Late collisions","A duplicate IP address","An exhausted scope"],"a":2,"why":"Both devices claim one address, so traffic flips between them.","obj":"5.3e"},
        {"q":"How do you stop static devices from colliding with DHCP clients?","c":["Exclude their addresses from the scope or use DHCP reservations","Give every device the same gateway","Lengthen every lease","Turn off DHCP"],"a":0,"why":"Exclusions and reservations keep the pool from handing out those addresses.","obj":"5.3e"},
        {"q":"A PC with a /16 mask on a /24 network reaches the internet but not a server in another local VLAN. Why?","c":["The DHCP scope is exhausted","The switch port is err-disabled","It thinks the server is local and never sends the traffic to the gateway","The server's DNS record is wrong"],"a":2,"why":"The wide mask makes nearby subnets look local.","obj":"5.3f"},
        {"q":"Which symptom best fits an incorrect subnet mask?","c":["Some remote destinations work while others fail","Every destination fails, including the local subnet","Only DNS names fail","The link light is off"],"a":0,"why":"A wrong mask misjudges which addresses are local.","obj":"5.3f"}
      ],
      tries: { "dhcpsvc": { "goal": "PC1 shows a 169.254 address. Find out why and get it a real lease from SRV1.", "devices": (L) => { K.ios(L, "SW1", "switch", 250, 70); K.server(L, "SRV1", 120, 220, { ip: "10.0.10.5", mask: "255.255.255.0", gw: "10.0.10.1", dns: ["10.0.10.5"] }, { dhcp: { authorized: true, needsAuth: false, scopes: [{ name: "Staff", start: "10.0.10.100", end: "10.0.10.200", mask: "255.255.255.0", router: "10.0.10.1", dns: ["10.0.10.5"], domain: "lab.local" }] } }); K.pc(L, "PC1", 380, 220, {}); K.link(L, "SW1", G("1/0/1"), "SRV1"); K.link(L, "SW1", G("1/0/2"), "PC1"); L.dev("SRV1").cfg.roles.dhcp.stopped = true; L.touch(); return { start: "PC1", devices: ["PC1", "SRV1"] }; }, "check": (c) => K.inNet(c.lab, "PC1", "10.0.10.0", "255.255.255.0"), "hint": "On SRV1 run {{Get-Service DHCPServer}}. Start it with {{Start-Service DHCPServer}}, then run {{ipconfig /renew}} on PC1.", "solution": ["ipconfig /renew", "(SRV1) Get-Service DHCPServer", "(SRV1) Start-Service DHCPServer", "(PC1) ipconfig /renew"], "obj": ["3.4a"] } } },
    "np-performance": { title: "Performance problems",
      mins: 11,
      domain: D5,
      covers: ["5.4a","5.4b","5.4c","5.4d","5.4e","5.4f"],
      body: `
Users say "slow". Your job is to turn that into a measurement, then find which of these six is actually wrong.

!tip: Measure before changing anything. Interface graphs, ping, traceroute and a speed test beat guessing.

## Congestion and contention [5.4a]
Congestion is more traffic than a link can carry. Contention is many devices competing for one shared resource: an uplink, an access point's airtime, a server.

| Sign | Where to look |
| --- | --- |
| Slow at the same time every day | Utilization graphs from SNMP monitoring |
| Rising output drops | {{show interfaces}} on the busy port |
| Voice breaks up only when busy | Queues and QoS settings |

**Example:** 30 Chromebooks start an online test at 9:00 and the building's uplink hits 100%. QoS for the test traffic, more uplink capacity, or moving updates to the evening fixes it.

!exam[5.4a]: The fixes for congestion are more capacity, QoS or spreading the load. A faster single client does not help.

## Bottlenecks [5.4b]
The slowest point in the path limits the whole path.

| Hop | Speed |
| --- | --- |
| PC to access switch | 1 Gbps |
| Access switch to core | 10 Gbps |
| Core to backup server | 100 Mbps (the NIC negotiated low) |

**Example:** backups crawl at about 90 Mbps on a 10 Gbps core. The server's NIC is the bottleneck; fixing its speed and duplex fixes the backups.

!exam[5.4b]: Upgrading any link other than the bottleneck changes nothing. Look for the lowest speed or the one device at 100%.

## Bandwidth and throughput [5.4c]
| Term | Meaning | Measured with |
| --- | --- | --- |
| Bandwidth | The capacity of the link, its throughput capacity | The link's rating: 1 Gbps, 10 Gbps |
| Throughput | What actually gets through after overhead, retransmissions and contention | A speed test, iperf |

**Example:** a 1 Gbps internet circuit tests at 940 Mbps on a wired PC (normal overhead) and 300 Mbps on Wi-Fi. The circuit is fine; the Wi-Fi link is the limit.

!exam[5.4c]: Bandwidth is the size of the pipe; throughput is what flows through it. A result a little under the rating is normal; far under it means a problem in the path.

## Latency [5.4d]
Latency is the delay for a packet to cross the network, measured one way or as round-trip time (RTT) with ping.

| Source of delay | Example |
| --- | --- |
| Distance | A cloud region on another continent |
| Satellite links | Geostationary satellite: about 600 ms round trip; low earth orbit: tens of milliseconds |
| Queuing | Packets waiting on a congested link |
| Processing | Overloaded firewalls, VPNs that send traffic the long way |

**Example:** a cloud app answers in 15 ms from the district office and 180 ms from one school. Traceroute shows the jump at that school's backup wireless link.

!exam[5.4d]: Latency that never changes points to distance or the link type. Latency that rises only when the network is busy points to queuing from congestion. Voice needs one-way delay under about 150 ms.

## Packet loss [5.4e]
Packets that never arrive. TCP resends them, which slows transfers; voice and video over UDP just lose that audio or picture.

| Cause | Check |
| --- | --- |
| Congestion | Output drops on interfaces |
| Errors on a link | CRC errors: cable, interference, duplex |
| Wi-Fi interference | Retries in the Wi-Fi analyzer |

**Example:** pathping shows loss starting at hop 3 and continuing to the destination, so the problem is at hop 3. Loss at one middle hop only, with clean hops after it, usually means that router gives ping replies low priority.

!exam[5.4e]: Real loss continues to the destination. Loss at a single middle hop is usually ICMP rate limiting, not a problem.

## Jitter [5.4f]
Jitter is variation in delay from packet to packet. Real-time voice and video need steady delivery; a jitter buffer absorbs a little, but above about 30 ms calls break up.

| Packet | Arrived after |
| --- | --- |
| 1 | 20 ms |
| 2 | 22 ms |
| 3 | 61 ms |
| 4 | 19 ms |

**Example:** that uneven arrival makes a video call stutter even though the speed test shows plenty of bandwidth. QoS that prioritizes voice and video (DSCP EF for voice) and less congestion fix it.

!exam[5.4f]: Choppy calls with a good speed test mean jitter or loss, not bandwidth. QoS is the usual fix.
`,
      quiz: [
        {"q":"Video calls break up although the speed test shows plenty of bandwidth. Which metric should you check?","c":["Throughput","Jitter","MTU","Lease time"],"a":1,"why":"Real-time media suffers from variation in delay even on fast links.","obj":"5.4f"},
        {"q":"Every weekday at 9:00 the building uplink reaches 100% and interface drops climb. Which problem is this?","c":["A duplicate IP address","Congestion","Jitter caused by a bad cable","A wrong subnet mask"],"a":1,"why":"Too much traffic for the link at a predictable time is congestion.","obj":"5.4a"},
        {"q":"Which fix addresses contention on a shared uplink without adding capacity?","c":["A new SSID","A faster laptop","A longer DHCP lease","QoS that prioritizes the important traffic"],"a":3,"why":"QoS decides who goes first when the link is full.","obj":"5.4a"},
        {"q":"A 10 Gbps core feeds a server whose NIC negotiated 100 Mbps. What limits backup speed?","c":["The server NIC, the bottleneck","The core switch","DNS","The access switches"],"a":0,"why":"The slowest point in the path sets the speed.","obj":"5.4b"},
        {"q":"Which change will not speed up a path whose bottleneck is a 100 Mbps link?","c":["Upgrading a different link from 1 Gbps to 10 Gbps","Replacing the 100 Mbps link with 1 Gbps","Fixing a speed mismatch on that link","Moving traffic off that link"],"a":0,"why":"Only the bottleneck limits the path.","obj":"5.4b"},
        {"q":"A 500 Mbps circuit tests at 470 Mbps from a wired PC. What does this show?","c":["A failed circuit","Normal throughput after protocol overhead","A duplex mismatch","High jitter"],"a":1,"why":"Throughput is a little below bandwidth because of overhead.","obj":"5.4c"},
        {"q":"What is the difference between bandwidth and throughput?","c":["Bandwidth is measured only on Wi-Fi","They mean the same thing","Bandwidth is the link's capacity; throughput is what actually gets through","Throughput is always higher than bandwidth"],"a":2,"why":"Throughput is what a speed test measures.","obj":"5.4c"},
        {"q":"A school's only link is a geostationary satellite. Ping shows about 600 ms round trip at all hours. What is the cause?","c":["A duplex mismatch","The distance to the satellite and back","Congestion","An exhausted DHCP scope"],"a":1,"why":"Constant high latency points to the link type, not load.","obj":"5.4d"},
        {"q":"Latency to the data center is 5 ms at night and 90 ms during the school day. What is the likely cause?","c":["Queuing on a congested link","The speed of light","A cable over 100 m","A wrong subnet mask"],"a":0,"why":"Delay that rises with load comes from packets waiting in queues.","obj":"5.4d"},
        {"q":"Pathping shows 40% loss at hop 3 that continues all the way to the destination. Where is the problem?","c":["At the destination only","At the first hop","Nowhere; this is normal ICMP rate limiting","At or just before hop 3"],"a":3,"why":"Loss that continues to the destination is real and starts at hop 3.","obj":"5.4e"},
        {"q":"Traceroute shows loss only at hop 4, with no loss at hops 5 to 8. What is the most likely explanation?","c":["The cable at hop 8 is bad","Hop 4 gives ping replies low priority; traffic passes normally","The destination is overloaded","Hop 4 is down"],"a":1,"why":"A later hop without loss proves traffic gets through hop 4.","obj":"5.4e"},
        {"q":"Which QoS marking is normally used to prioritize voice traffic?","c":["An access VLAN","DSCP EF (Expedited Forwarding)","DSCP 0 (best effort)","A DHCP reservation"],"a":1,"why":"EF is the standard marking for voice.","obj":"5.4f"}
      ] },
    "np-wireless-issues": { title: "Wireless performance problems",
      mins: 6,
      domain: D5,
      covers: ["5.4g"],
      body: `
## Wireless problems and their causes [5.4g]
| Problem | Symptom | Check | Fix |
| --- | --- | --- | --- |
| Interference: channel overlap | Slow everywhere in an area, many retries | Wi-Fi analyzer: neighboring APs on overlapping or the same channels | 2.4 GHz channels 1, 6 and 11 only; lower power; use 5 or 6 GHz |
| Interference: non-Wi-Fi sources | Drops near the kitchen or at certain times | Spectrum analyzer: microwave ovens, cordless phones, Bluetooth | Move the AP or the source; use 5 GHz |
| Signal degradation or loss | Works near the AP, fails across the room | Signal strength (RSSI) and SNR | Account for concrete, metal lockers, water and people; move or add APs |
| Insufficient wireless coverage | Dead zones in parts of the building | A survey heat map | Add APs where the survey shows gaps |
| Client disassociation issues | Clients drop and reconnect over and over | AP logs, client event logs, deauthentication floods | Fix authentication or driver issues; enable protected management frames |
| Roaming misconfiguration | Calls drop or apps freeze when walking between rooms | Same SSID, security and VLAN on every AP? 802.11r, 802.11k and 802.11v support? | Make APs match; lower AP power so clients roam to the nearer AP |

| Signal strength (RSSI) | Good enough for |
| --- | --- |
| Minus 30 dBm | Excellent, next to the AP |
| Minus 67 dBm | Voice and video |
| Minus 70 dBm | Reliable data |
| Minus 80 dBm | Barely connected |

**Example:** students lose Wi-Fi walking from the library to the cafeteria, though the survey shows both areas covered. The library APs run at full power, so laptops cling to them (sticky clients). Lowering transmit power and raising the minimum data rate makes clients roam.

!exam[5.4g]: In 2.4 GHz only channels 1, 6 and 11 do not overlap. "Works near the AP, fails farther away" is signal or coverage; "slow in a crowded room" is contention or co-channel interference; "drops when walking" is roaming.

[[drill:wifi]]
`,
      quiz: [
        {"q":"Which 2.4 GHz channels do not overlap in North America?","c":["36, 40 and 44","1, 5 and 9","1, 2 and 3","1, 6 and 11"],"a":3,"why":"Channels 1, 6 and 11 are 25 MHz apart, enough to avoid overlap.","obj":"5.4g"},
        {"q":"Clients stay connected to a distant AP with a weak signal instead of moving to the nearer one. What helps?","c":["Hiding the SSID","Lowering transmit power on the APs and setting a minimum data rate","Using a longer DHCP lease","Raising every AP to full power"],"a":1,"why":"Sticky clients roam when the far AP stops looking attractive.","obj":"5.4g"}
      ],
      drills: {
        "wifi": { title: "Diagnose the Wi-Fi complaint", goal: "Read each complaint and pick the most likely cause.", obj: ["5.4g"], rounds: [
          {"q":"Three neighboring APs all use 2.4 GHz channel 3, 4 and 6. Everyone nearby gets slow, retry-heavy Wi-Fi.","c":["Insufficient coverage","An exhausted DHCP scope","Channel overlap","Roaming misconfiguration"],"a":2,"why":"Channels 3, 4 and 6 overlap; use 1, 6 and 11.","obj":"5.4g"},
          {"q":"Wi-Fi in the staff lounge drops every time someone heats lunch.","c":["A roaming misconfiguration","Interference from a microwave oven in 2.4 GHz","A duplicate IP address","A wrong default gateway"],"a":1,"why":"Microwave ovens leak energy into the 2.4 GHz band.","obj":"5.4g"},
          {"q":"A new wing has no access points, and tablets there show no signal at all.","c":["Jitter","Insufficient wireless coverage","Client disassociation","Channel overlap"],"a":1,"why":"No AP within range means a coverage gap.","obj":"5.4g"},
          {"q":"Laptops behind a row of metal lockers show minus 82 dBm, though the AP is only 15 meters away.","c":["Signal degradation from the metal","A wrong subnet mask","Roaming misconfiguration","An exhausted DHCP scope"],"a":0,"why":"Metal reflects and absorbs Wi-Fi, so the signal drops.","obj":"5.4g"},
          {"q":"Every device on one AP keeps getting kicked off and reconnecting, and the logs show a flood of deauthentication frames.","c":["A bad patch cable","Client disassociation from a deauthentication attack","Insufficient coverage","Channel overlap"],"a":1,"why":"Forged deauthentication frames disconnect clients; protected management frames help.","obj":"5.4g"},
          {"q":"Video calls freeze for several seconds whenever a teacher walks from one classroom to the next. Each AP uses a different SSID.","c":["Insufficient coverage","Roaming misconfiguration","Signal degradation from water","Channel overlap"],"a":1,"why":"Clients can only roam smoothly between APs with the same SSID and security.","obj":"5.4g"}
        ] }
      } },
    "np-tools": { title: "Software tools and commands",
      mins: 10,
      domain: D5,
      covers: ["5.5a"],
      body: `
## Software troubleshooting tools [5.5a]
| Task | Windows | Linux and macOS | Cisco |
| --- | --- | --- | --- |
| Reachability | {{ping}} | {{ping -c 4}} | {{ping}} |
| Path | {{tracert}} | {{traceroute}} | {{traceroute}} |
| Name lookup | {{nslookup}} | {{dig}}, {{nslookup}} | {{ping name}} |
| IP settings | {{ipconfig /all}} | {{ip a}}, {{ifconfig}} | {{show ip interface brief}} |
| Connections and listening ports | {{netstat -an}} | {{netstat -tulpn}}, {{ss -tulpn}} | {{show tcp brief}} |
| ARP cache | {{arp -a}} | {{ip neigh}}, {{arp -n}} | {{show arp}} |
| Packet capture | Wireshark | {{tcpdump}} | Embedded packet capture |
| Port scan | nmap | {{nmap}} | |
| Neighbors | | lldpd | {{show cdp neighbors}}, {{show lldp neighbors}} |

| Tool | Answers |
| --- | --- |
| Protocol analyzer (Wireshark, tcpdump) | What exactly is on the wire, packet by packet |
| Nmap | Which hosts are up and which ports they have open (only with permission) |
| LLDP and CDP | Which switch and port a device connects to, with its name and model. LLDP is the vendor-neutral standard; CDP is Cisco's |
| Speed tester | How much throughput the path really delivers |

~~~
$ sudo tcpdump -ni eth0 port 67 or port 68
10:02:11.120 IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request (Discover)
10:02:15.124 IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request (Discover)
~~~
**Example:** the capture shows Discover messages with no Offer coming back. The client works; the DHCP server or the relay does not answer.

[[try:trace]]

Hardware tools such as toners and cable testers have their own lesson after the show commands.

!exam[5.5a]: Match the tool to the question: reachable (ping), where it stops (traceroute), what a name resolves to (nslookup or dig), what is listening (netstat), what is on the wire (protocol analyzer), what is plugged into this port (LLDP or CDP), which ports are open on a host (Nmap).

[[drill:pickcmd]]
`,
      quiz: [
        {"q":"Which tool finds the exact distance to a break in a long fiber run?","c":["Toner","OTDR","Loopback plug","Multimeter"],"a":1,"why":"An optical time-domain reflectometer measures reflections to locate faults.","obj":"5.5b"},
        {"q":"What is the difference between LLDP and CDP?","c":["LLDP is a vendor-neutral standard; CDP is Cisco's own neighbor protocol","They are the same protocol","CDP is encrypted; LLDP is not","LLDP is for Wi-Fi; CDP is for fiber"],"a":0,"why":"Both discover directly connected neighbors.","obj":"5.5a"},
        {"q":"A speed test shows 85 Mbps on a 1 Gbps circuit from every wired PC. Which tool measured this?","c":["A speed tester, which measures throughput","netstat","A protocol analyzer","Nmap"],"a":0,"why":"Speed testers measure what the path delivers, not its rating.","obj":"5.5a"}
      ],
      tries: { "trace": { "goal": "TECH cannot reach the server at 10.2.2.10. Trace the path, find the router that stops answering, and fix it so the trace completes.", "devices": (L) => { K.ios(L, "R1", "router", 170, 80, ["interface g0/0/0", "ip address 10.0.12.1 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.1.1.1 255.255.255.0", "no shutdown", "ip route 10.2.2.0 255.255.255.0 10.0.12.2"]); K.ios(L, "R2", "router", 450, 80, ["interface g0/0/0", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "interface g0/0/1", "ip address 10.2.2.1 255.255.255.0", "no shutdown"]); K.link(L, "R1", G("0/0/0"), "R2", G("0/0/0")); K.linux(L, "TECH", 170, 230, { ip: "10.1.1.20", mask: "255.255.255.0", gw: "10.1.1.1" }); K.server(L, "SRV2", 450, 230, { ip: "10.2.2.10", mask: "255.255.255.0", gw: "10.2.2.1" }); K.link(L, "R1", G("0/0/1"), "TECH"); K.link(L, "R2", G("0/0/1"), "SRV2"); return { start: "TECH", devices: ["TECH", "R1", "R2"] }; }, "check": (c) => K.ran(c, /^trace(route|path)\s+10\.2\.2\.10/, "TECH") && K.ping(c.lab, "TECH", "10.2.2.10"), "hint": "{{traceroute 10.2.2.10}} answers at hop 1 (R1) and then shows stars. R2 got the probes but has no route back to 10.1.1.0/24, so its replies go nowhere. On R2: {{ip route 10.1.1.0 255.255.255.0 10.0.12.1}}.", "solution": ["traceroute 10.2.2.10", "(R2) enable", "configure terminal", "ip route 10.1.1.0 255.255.255.0 10.0.12.1", "end", "(TECH) traceroute 10.2.2.10"], "obj": ["5.5a"] } },
      drills: {
        "pickcmd": { title: "Pick the tool for the question", goal: "Choose the software tool or command that answers each question fastest.", obj: ["5.5a"], rounds: [
          {"q":"Which switch port is the new printer plugged into? You have access to the printer's network page only.","c":["ipconfig /all","A speed tester","nslookup","LLDP neighbor information"],"a":3,"why":"Many printers and phones report their LLDP neighbor: the switch name and port.","obj":"5.5a"},
          {"q":"Does the name intranet.school.example resolve to the new server's address?","c":["Nmap","arp -a","nslookup or dig","netstat"],"a":2,"why":"Name resolution questions are DNS tools.","obj":"5.5a"},
          {"q":"Is the web service on SRV1 actually listening on port 443?","c":["netstat on SRV1","arp -a","A speed tester","tracert"],"a":0,"why":"netstat lists listening ports and connections.","obj":"5.5a"},
          {"q":"Which hop between the school and the data center stops answering?","c":["ipconfig","nslookup","ping","traceroute or tracert"],"a":3,"why":"Traceroute shows each hop on the path.","obj":"5.5a"},
          {"q":"Which IP address does the MAC address on the PC's own subnet belong to, according to the PC?","c":["Nmap","arp -a","netstat -an","dig"],"a":1,"why":"The ARP cache maps IP addresses to MAC addresses.","obj":"5.5a"},
          {"q":"You need to see whether DHCP Offers reach a client at all.","c":["nslookup","A protocol analyzer such as Wireshark or tcpdump","traceroute","A speed tester"],"a":1,"why":"Only a capture shows which packets actually arrive.","obj":"5.5a"},
          {"q":"With approval, you need to list every device on a subnet that has Telnet (port 23) open.","c":["Nmap","arp -a","ping","LLDP"],"a":0,"why":"Nmap scans hosts and ports.","obj":"5.5a"}
        ] }
      } },
    "np-show": { title: "Switch and router show commands",
      mins: 9,
      domain: D5,
      covers: ["5.5c"],
      body: `
## Device show commands [5.5c]
The exam uses generic names; Cisco IOS spells them a little differently.

| Exam name | Cisco IOS | Answers |
| --- | --- | --- |
| show mac-address-table | {{show mac address-table}} | Which port a MAC address is on |
| show route | {{show ip route}} | Which routes exist and the gateway of last resort |
| show interface | {{show interfaces}} | Status, speed, duplex and error counters |
| show config | {{show running-config}} | The configuration in use right now |
| show arp | {{show arp}} or {{show ip arp}} | Which MAC address an IP address has |
| show vlan | {{show vlan brief}} | Which VLANs exist and which ports are in each |
| show power | {{show power inline}} | PoE budget and power per port |

**Worked example:** find where 10.0.10.57 is plugged in.
1. On the router or layer 3 switch: {{show arp}} gives its MAC address, 0050.7966.6857.
2. On the access switch: {{show mac address-table address 0050.7966.6857}} gives the port, Gi1/0/14.
3. {{show interfaces g1/0/14}} shows errors on that port, and {{show vlan brief}} confirms its VLAN.

~~~
SW1# show mac address-table address 0050.7966.6857
          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  10    0050.7966.6857    DYNAMIC     Gi1/0/14
~~~

[[try:findmac]]

!exam[5.5c]: Map the question to what it needs to see: a port for a MAC (MAC table), an IP to MAC (ARP), a missing route (routing table), errors (interface), VLAN membership (VLAN), PoE (power), the current settings (configuration).

[[drill:showcmd]]
`,
      quiz: [
        {"q":"A user's PC has the right address but the wrong VLAN's network. Which command shows the port's VLAN on the switch?","c":["show power inline","show ip route","show vlan brief","show arp"],"a":2,"why":"VLAN membership is listed per port.","obj":"5.5c"},
        {"q":"Which command shows the router's gateway of last resort?","c":["show ip route","show vlan brief","show mac address-table","show power inline"],"a":0,"why":"The routing table shows the default route at the top.","obj":"5.5c"}
      ],
      tries: { findmac: { goal: "A laptop with MAC address 0050.7966.6813 is flooding the network. Find its switch port on SW1 with a show command, then shut down that port and no other.",
    devices: (L) => { K.ios(L, "SW1", "switch", 300, 60); [["PC1", "0050.7966.6811", 90], ["PC2", "0050.7966.6812", 230], ["PC3", "0050.7966.6813", 370], ["PC4", "0050.7966.6814", 510]].forEach(([n, mac, x], k) => { K.pc(L, n, x, 220, { ip: "10.0.10." + (11 + k), mask: "255.255.255.0", mac }); K.link(L, "SW1", G("1/0/" + (k + 1)), n); }); return { start: "SW1", devices: ["SW1"] }; },
    check: (c) => { const shut = (n) => { const i = K.ifc(c.lab, "SW1", "Gi1/0/" + n); return !!i && i.shut; }; return shut(3) && !shut(1) && !shut(2) && !shut(4) && K.ran(c, /^show mac address-table/, "SW1"); },
    hint: "{{show mac address-table address 0050.7966.6813}} shows the port, Gi1/0/3. Then {{interface g1/0/3}} and {{shutdown}}.",
    solution: ["enable", "show mac address-table address 0050.7966.6813", "configure terminal", "interface g1/0/3", "shutdown", "end"] } },
      drills: {
        "showcmd": { title: "Which show command?", goal: "Pick the show command that answers each question.", obj: ["5.5c"], rounds: [
          {"q":"Which port is the device with MAC address 0050.7966.6812 on?","c":["show power inline","show mac address-table","show vlan brief","show ip route"],"a":1,"why":"The MAC address table maps MAC addresses to ports.","obj":"5.5c"},
          {"q":"Does the router have a route to 10.40.0.0/16?","c":["show arp","show mac address-table","show interfaces","show ip route"],"a":3,"why":"The routing table lists every known route.","obj":"5.5c"},
          {"q":"Is Gi1/0/7 logging CRC errors?","c":["show ip route","show running-config","show interfaces g1/0/7","show vlan brief"],"a":2,"why":"Error counters are in the interface output.","obj":"5.5c"},
          {"q":"Did your configuration change take effect?","c":["show power inline","show mac address-table","show arp","show running-config"],"a":3,"why":"The running configuration is what the device uses now.","obj":"5.5c"},
          {"q":"Which MAC address does 10.0.10.57 have, as the router sees it?","c":["show power inline","show arp","show vlan brief","show interfaces"],"a":1,"why":"The ARP table maps IP addresses to MAC addresses.","obj":"5.5c"},
          {"q":"Is Gi1/0/9 in VLAN 30?","c":["show arp","show power inline","show vlan brief","show ip route"],"a":2,"why":"The VLAN table lists each VLAN with its access ports.","obj":"5.5c"},
          {"q":"Why is a new phone not powering up, and how much PoE does the switch have left?","c":["show power inline","show arp","show vlan brief","show ip route"],"a":0,"why":"The PoE output shows the budget and each port's power.","obj":"5.5c"}
        ] }
      } },
    "np-hw-tools": { title: "Hardware tools: name them and pick the right one",
      mins: 9,
      domain: D5,
      covers: ["5.5b"],
      body: `
## Hardware tools on the N10-009 list [5.5b]
| Tool | What it does | Use it when |
| --- | --- | --- |
| Toner (tone generator and probe) | Puts a tone on a cable; the probe hears it at the other end | Tracing an unlabeled jack to its patch panel port |
| Cable tester | Checks each wire: opens, shorts, crossed and split pairs (the wire map) | Proving a cable is built right |
| Tap | An inline device that copies all traffic to a monitoring port | Feeding a protocol analyzer or IDS without dropping packets |
| Wi-Fi analyzer | Shows SSIDs, channels and signal strength | Surveys, channel planning, finding overlap |
| Visual fault locator (VFL) | Shines visible red light into fiber; it glows at breaks and tight bends | Finding a break or bend in a short fiber run, checking which strand is which |

**Example:** an unlabeled jack in a classroom needs patching. Connect the tone generator at the jack, then run the probe along the patch panel in the closet until it sings.

!exam[5.5b]: Toner traces where a cable goes; a cable tester checks whether the wires inside are right; a VFL finds breaks in fiber with visible light; a tap copies traffic for capture. A tap sees everything, while a switch's mirror (SPAN) port can drop copies when busy.

## Tools beyond the N10-009 list
!note: These are not in the N10-009 objectives. They are here because you will use them on the job, A+ Core 1 (220-1201) objective 2.8 lists several of them, and older study material still asks about them.

| Tool | What it does |
| --- | --- |
| Crimper | Attaches an RJ45 connector to the end of a cable (A+ Core 1) |
| Cable stripper | Removes the outer jacket without nicking the pairs |
| Punchdown tool | Seats wires into a 110 block, patch panel or keystone jack (A+ Core 1) |
| Loopback plug | Loops transmit back to receive to test a port or NIC (A+ Core 1) |
| Cable certifier | Tests a run against its category standard and prints a pass or fail report |
| OTDR | Sends light pulses down fiber and measures reflections, showing the distance to breaks, splices and connectors |
| Multimeter | Measures voltage, current, resistance and continuity |
| Spectrum analyzer | Shows all radio energy, including non-Wi-Fi sources such as microwave ovens |

[[drill:nametool]]

[[drill:picktool]]
`,
      quiz: [
        {"q":"Which tool from the N10-009 list finds a break in a short fiber patch run by shining visible light into it?","c":["Toner and probe","Cable tester","Wi-Fi analyzer","Visual fault locator"],"a":3,"why":"The red light leaks out at the break or bend.","obj":"5.5b"},
        {"q":"A cable tester shows pins 1 and 2 swapped with 3 and 6 at one end. What does it report?","c":["Crosstalk","Attenuation","A PoE fault","A crossed pair in the wire map"],"a":3,"why":"A tester's wire map shows opens, shorts and crossed or split pairs.","obj":"5.5b"}
      ],
      drills: {
        "nametool": { title: "Name the tool", goal: "Look at the drawing and pick the tool's name.", obj: ["5.5b"], rounds: [
          {"q":"Which tool is this?","c":["Multimeter","Network tap","Toner and probe","Cable tester"],"a":2,"why":"The tone generator plugs into the cable; the wand-shaped probe listens for the tone.","obj":"5.5b","art":"toner"},
          {"q":"Name this tool.","c":["Toner and probe","Cable tester","OTDR","Loopback plug"],"a":1,"why":"A main unit and a remote unit light up each of the eight wires in order.","obj":"5.5b","art":"cable_tester"},
          {"q":"What is this tool called?","c":["Cable certifier","Wi-Fi analyzer","Punchdown tool","Network tap"],"a":3,"why":"A tap sits inline and has extra ports that copy the traffic.","obj":"5.5b","art":"tap"},
          {"q":"Identify this tool.","c":["Wi-Fi analyzer","Crimper","Visual fault locator","Spectrum analyzer"],"a":0,"why":"It shows networks, channels and signal bars.","obj":"5.5b","art":"wifi_analyzer"},
          {"q":"Which tool is shown here?","c":["Toner and probe","OTDR","Multimeter","Visual fault locator"],"a":3,"why":"A pen-shaped light source that shines red light into fiber.","obj":"5.5b","art":"vfl"},
          {"q":"What do you call this tool?","c":["Crimper","Punchdown tool","Cable stripper","Loopback plug"],"a":0,"why":"The jaws press the RJ45 connector's pins onto the wires. It is on the A+ list, not N10-009.","obj":"5.5b","art":"crimper"},
          {"q":"Name the tool in the drawing.","c":["Toner and probe","Cable stripper","Crimper","Punchdown tool"],"a":3,"why":"It pushes each wire into the block's slot and trims it. It is on the A+ list, not N10-009.","obj":"5.5b","art":"punchdown"}
        ] },
        "picktool": { title: "Pick the tool", goal: "Read the job and pick the tool you would bring.", obj: ["5.5b"], rounds: [
          {"q":"The contractor must prove that a new Category 6A run meets the standard, with a printed report.","c":["toner","multimeter","certifier","cable_tester"],"a":2,"why":"A certifier tests performance against the category standard; a basic tester only checks the wire map.","obj":"5.5b"},
          {"q":"A 4 km fiber run between buildings is down. You need the distance to the break.","c":["wifi_analyzer","vfl","otdr","cable_tester"],"a":2,"why":"An OTDR measures reflections over long runs and reports the distance to each fault.","obj":"5.5b"},
          {"q":"You need to know whether a switch port itself works, with no cable or device attached.","c":["loopback","toner","stripper","tap"],"a":0,"why":"A loopback plug sends the port's own signal back to it.","obj":"5.5b"},
          {"q":"Wi-Fi in one room fails near a lab full of equipment, and the Wi-Fi analyzer shows no other networks there.","c":["wifi_analyzer","crimper","multimeter","spectrum"],"a":3,"why":"A spectrum analyzer sees non-Wi-Fi interference that a Wi-Fi analyzer cannot name.","obj":"5.5b"},
          {"q":"Before terminating a new run, you need to remove the outer jacket without damaging the pairs.","c":["crimper","stripper","certifier","punchdown"],"a":1,"why":"A stripper scores and removes the jacket cleanly.","obj":"5.5b"},
          {"q":"You need to check whether a wall outlet in the closet supplies the right voltage.","c":["loopback","cable_tester","tap","multimeter"],"a":3,"why":"A multimeter measures voltage, current and resistance.","obj":"5.5b"},
          {"q":"Which patch panel port in the closet serves room 214? Nothing is labeled.","c":["otdr","certifier","toner","spectrum"],"a":2,"why":"Put tone on the room's jack and probe the panel. This one is on the N10-009 list.","obj":"5.5b"},
          {"q":"The security team needs a full copy of the traffic on an uplink for their IDS, with nothing dropped.","c":["vfl","loopback","tap","stripper"],"a":2,"why":"A tap copies every frame on the link. This one is on the N10-009 list.","obj":"5.5b"}
        ] }
      } }
  });
  p.modules.find((m) => m.id === "np-m1").items = ["np-osi","np-appliances","np-cloud","np-cloud-models","np-ports","np-media","np-transceivers","np-topologies","np-ipv4","np-modern","np-modern-2"];
  p.modules.find((m) => m.id === "np-m2").items = ["np-routing","np-nat-fhrp","np-switching","np-stp-mtu","np-wireless","np-wireless-sec","np-physical","lab:np-linux-netplan","lab:np-switch-vlans"];
  p.modules.find((m) => m.id === "np-m3").items = ["np-docs","np-lifecycle","np-monitoring","np-monitoring-solutions","np-dr","np-services","np-dns","np-access","lab:np-dhcp-dns"];
  p.modules.find((m) => m.id === "np-m4").items = ["np-sec-concepts","np-sec-concepts-2","np-attacks","np-attacks-2","np-defense","lab:np-harden-switch"];
  p.modules.find((m) => m.id === "np-m5").items = ["np-methodology","np-cable-issues","np-hardware-issues","np-switching-issues","np-service-issues","np-performance","np-wireless-issues","np-tools","np-show","np-hw-tools","lab:np-troubleshoot-client","lab:np-troubleshoot-path"];
})();
