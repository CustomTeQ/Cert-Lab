/* Question bank: four choices, one answer, an explanation. Path files add more with CL.addQuestions. */
window.CL.data.questions = [
{
"id": "ap01",
"obj": "C1-2.2",
"difficulty": 2,
"scenario": true,
"cert": "aplus",
"domain": "Core 1: Networking",
"q": "A classroom projector connects to the teacher PC over the school Wi-Fi and drops every few minutes. Thirty student laptops in the same room are fine. What should you check first?",
"c": [
"Replace the projector's HDMI cable",
"Whether the projector is on 2.4 GHz while the laptops use 5 GHz, and move it to 5 GHz if supported",
"Reinstall the Wi-Fi driver on the teacher PC",
"Change the DHCP lease time on the classroom VLAN"
],
"a": 1,
"why": "2.4 GHz is congested in dense rooms (and by neighboring classrooms). Band and channel are the first thing to rule out when one device drops and others stay connected."
},
{
"id": "ap02",
"obj": "C1-5.1",
"difficulty": 2,
"scenario": true,
"cert": "aplus",
"domain": "Core 1: Hardware and network troubleshooting",
"q": "A lab PC powers on, fans spin, but there is no display and it beeps repeatedly. Most likely cause?",
"c": [
"Failed power supply",
"Memory not seated or failed",
"Dead CMOS battery",
"Unplugged front-panel USB header"
],
"a": 1,
"why": "Repeating beeps with no video is the classic POST memory error. Reseat or swap RAM before anything else. A dead PSU would not spin fans."
},
{
"id": "ap03",
"obj": "C2-1.4",
"difficulty": 1,
"scenario": true,
"cert": "aplus",
"domain": "Core 2: Operating systems",
"q": "You need to see which startup programs slow down a staff laptop running Windows 11. Which tool shows startup impact?",
"c": [
"msconfig > Startup tab",
"Task Manager > Startup apps",
"Services console",
"Event Viewer"
],
"a": 1,
"why": "Since Windows 8 the Startup tab lives in Task Manager (and Settings > Apps > Startup). msconfig's Startup tab only redirects there."
},
{
"id": "ap04",
"obj": "C2-2.5",
"difficulty": 2,
"scenario": true,
"cert": "aplus",
"domain": "Core 2: Security",
"q": "A teacher reports a pop-up saying their PC is infected and to call a phone number. What is the correct first step from the CompTIA malware removal process?",
"c": [
"Run a full antivirus scan immediately",
"Quarantine the system by disconnecting it from the network",
"Disable System Restore",
"Educate the user"
],
"a": 1,
"why": "The order is: identify symptoms, quarantine, disable System Restore, remediate (update and scan), schedule scans, enable System Restore and create a restore point, educate the user. Quarantine comes right after identification."
},
{
"id": "ap05",
"obj": "C2-4.2",
"difficulty": 2,
"scenario": true,
"cert": "aplus",
"domain": "Core 2: Operational procedures",
"q": "Before re-imaging a shared office PC during the school day, what should you do per change-management best practice?",
"c": [
"Just do it; imaging is routine",
"Notify affected users, confirm backups, and have a rollback plan",
"Email the principal afterward",
"Disable the account of the last logged-in user"
],
"a": 1,
"why": "Even routine changes need a communication step, a backup check and a rollback plan. That is the essence of change management on the Core 2 objectives."
},
{
"id": "ap06",
"obj": "C2-1.5",
"difficulty": 1,
"scenario": false,
"cert": "aplus",
"domain": "Core 2: Operating systems",
"q": "Which command shows the current IP address, default gateway and DNS servers on a Windows PC in one output?",
"c": [
"ipconfig",
"ipconfig /all",
"netstat -r",
"nslookup"
],
"a": 1,
"why": "Plain ipconfig omits DNS servers and MAC. ipconfig /all includes DNS, DHCP server, lease times and physical address."
},
{
"id": "ap07",
"obj": "C1-5.6",
"difficulty": 2,
"scenario": true,
"cert": "aplus",
"domain": "Core 1: Hardware and network troubleshooting",
"q": "A network printer prints a test page from its panel but jobs from PCs never arrive. Which is the most useful next check?",
"c": [
"Replace the toner",
"Ping the printer's IP from a PC and confirm the print queue's port matches that IP",
"Power cycle the switch",
"Reinstall Windows on the PC"
],
"a": 1,
"why": "A local test page proves the engine works. The failure is on the network path or the queue configuration, so verify connectivity and the TCP/IP port address."
},
{
"id": "ap08",
"obj": "C2-2.2",
"difficulty": 1,
"scenario": true,
"cert": "aplus",
"domain": "Core 2: Security",
"q": "Which Windows feature should be enabled on staff laptops that leave the building so a lost device does not expose student data?",
"c": [
"Windows Firewall",
"BitLocker drive encryption",
"User Account Control",
"Windows Hello"
],
"a": 1,
"why": "Full-disk encryption protects data at rest on lost or stolen devices. Store recovery keys in Entra ID or AD, not on the device."
},
{
"id": "np01",
"obj": "1.7b",
"difficulty": 2,
"scenario": false,
"cert": "netplus",
"domain": "Networking concepts",
"q": "How many usable host addresses are in 10.20.4.0/23?",
"c": [
"254",
"510",
"512",
"1022"
],
"a": 1,
"why": "/23 leaves 9 host bits: 2^9 = 512 addresses minus network and broadcast = 510 usable. A /23 is common for a building's student VLAN."
},
{
"id": "np02",
"obj": "5.2c",
"difficulty": 2,
"scenario": true,
"cert": "netplus",
"domain": "Network troubleshooting",
"q": "Phones and APs in a new wing power on intermittently. The switch is PoE. Most likely issue?",
"c": [
"Wrong VLAN on the ports",
"The switch's PoE power budget is exceeded",
"Duplex mismatch",
"STP blocking the ports"
],
"a": 1,
"why": "Random power loss across PoE devices on one switch points to the power budget. Check total draw vs the switch's PoE capacity (802.3af 15.4 W, 802.3at 30 W, 802.3bt 60-90 W per port)."
},
{
"id": "np03",
"obj": "3.4a",
"difficulty": 3,
"scenario": true,
"cert": "netplus",
"domain": "Network operations",
"q": "A student VLAN gets addresses but cannot reach the internet, while the staff VLAN works. Devices show a gateway of 0.0.0.0. What is wrong?",
"c": [
"DNS is down",
"The DHCP scope for that VLAN is missing the router (option 3)",
"The firewall blocks the VLAN",
"The switch trunk is down"
],
"a": 1,
"why": "A missing default gateway in the lease means DHCP option 003 (Router) is not set for that scope. Without it, hosts can only talk locally."
},
{
"id": "np04",
"obj": "4.3b",
"difficulty": 2,
"scenario": true,
"cert": "netplus",
"domain": "Network security",
"q": "Which control stops a student from plugging a personal switch into a classroom jack and flooding the network?",
"c": [
"802.1X or port security with a MAC limit",
"Enabling jumbo frames",
"A longer DHCP lease",
"Static IPs on classroom PCs"
],
"a": 0,
"why": "Port security limits MAC addresses per port and 802.1X requires authentication before access. Both block rogue devices at the edge."
},
{
"id": "np05",
"obj": "5.2b",
"difficulty": 2,
"scenario": true,
"cert": "netplus",
"domain": "Network troubleshooting",
"q": "Users in one room have slow, erratic connections. The switch port shows thousands of CRC errors. Likely cause?",
"c": [
"IP address conflict",
"Bad cable or connector, or EMI near the run",
"Wrong subnet mask",
"DNS misconfiguration"
],
"a": 1,
"why": "CRC errors are a physical-layer symptom: damaged cabling, bad terminations or interference. Logical misconfigurations do not corrupt frames."
},
{
"id": "np06",
"obj": "1.4a",
"difficulty": 1,
"scenario": false,
"cert": "netplus",
"domain": "Networking concepts",
"q": "Which protocol and port does a secure LDAP bind to a domain controller use?",
"c": [
"LDAP, TCP 389",
"LDAPS, TCP 636",
"Kerberos, UDP 88",
"SMB, TCP 445"
],
"a": 1,
"why": "LDAPS wraps LDAP in TLS on TCP 636. Plain LDAP is 389; Kerberos is 88; SMB is 445. Many vendor integrations (filters, print servers) ask for 636."
},
{
"id": "np07",
"obj": "1.5c",
"difficulty": 2,
"scenario": true,
"cert": "netplus",
"domain": "Networking concepts",
"q": "Two buildings are connected with a 300 m fiber run between switches. Which transceiver type is appropriate?",
"c": [
"10GBASE-T copper",
"Multimode SFP+ (SR)",
"Single-mode SFP+ (LR) only",
"Coaxial"
],
"a": 1,
"why": "Multimode short-reach optics handle up to about 300-400 m at 10 Gb on OM3/OM4. Single-mode works too but is not required at that distance."
},
{
"id": "sp01",
"obj": "4.7",
"difficulty": 2,
"scenario": true,
"cert": "secplus",
"domain": "Security operations",
"q": "A staff member clicked a link and entered their district password on a fake Google sign-in. Which immediate action most reduces risk?",
"c": [
"Delete the email",
"Reset the password and revoke active sessions and tokens",
"Run a disk defragment",
"Block the sender's domain only"
],
"a": 1,
"why": "Compromised credentials must be rotated and existing sessions invalidated (Entra 'Revoke sessions' or Google 'Sign out of all sessions'). Blocking the sender does not help an already-captured password."
},
{
"id": "sp02",
"obj": "2.5",
"difficulty": 2,
"scenario": false,
"cert": "secplus",
"domain": "Threats, vulnerabilities, and attacks",
"q": "Which attack does enabling MFA with number matching specifically mitigate?",
"c": [
"SQL injection",
"MFA fatigue (push bombing)",
"ARP poisoning",
"Buffer overflow"
],
"a": 1,
"why": "Number matching forces the user to type a code shown on the sign-in screen, so blindly approving a flood of push prompts no longer works."
},
{
"id": "sp03",
"obj": "3.1",
"difficulty": 2,
"scenario": true,
"cert": "secplus",
"domain": "Security architecture",
"q": "Student Chromebooks, staff laptops and HVAC controllers share a building. Which design best limits lateral movement?",
"c": [
"Put everything on one flat VLAN for simplicity",
"Network segmentation with separate VLANs and firewall rules between them",
"Use static IPs everywhere",
"Disable Wi-Fi"
],
"a": 1,
"why": "Segmentation (and ideally zero-trust access controls) means a compromised IoT device cannot reach staff systems. It is a core architecture concept."
},
{
"id": "sp04",
"obj": "4.5",
"difficulty": 2,
"scenario": true,
"cert": "secplus",
"domain": "Security operations",
"q": "Which concept is violated when a former contractor's account can still open the SIS six months after they left?",
"c": [
"Availability",
"Least privilege and timely deprovisioning",
"Non-repudiation",
"Integrity"
],
"a": 1,
"why": "Offboarding is part of identity lifecycle management. Stale accounts are a top finding in school audits and a frequent ransomware entry point."
},
{
"id": "sp05",
"obj": "5.1",
"difficulty": 1,
"scenario": false,
"cert": "secplus",
"domain": "Security program management and oversight",
"q": "Which document tells staff what they may and may not do on district devices and networks?",
"c": [
"Business impact analysis",
"Acceptable use policy",
"Disaster recovery plan",
"Service level agreement"
],
"a": 1,
"why": "The AUP sets user obligations. Schools usually require students and staff to sign it annually."
},
{
"id": "sp06",
"obj": "4.8",
"difficulty": 2,
"scenario": false,
"cert": "secplus",
"domain": "Security operations",
"q": "Which log source would show a user repeatedly failing to log on to a domain-joined PC?",
"c": [
"DHCP server log",
"Domain controller Security log, event ID 4625",
"DNS debug log",
"Printer spooler log"
],
"a": 1,
"why": "Event 4625 is a failed logon. On a domain, the DC records it; 4740 shows the lockout. Centralize these in a SIEM when possible."
},
{
"id": "sv01",
"obj": "1.2",
"difficulty": 2,
"scenario": true,
"cert": "serverplus",
"domain": "Server hardware installation and management",
"q": "A site file server has four 4 TB drives. You want to survive two simultaneous drive failures. Which RAID level?",
"c": [
"RAID 0",
"RAID 5",
"RAID 6",
"RAID 1"
],
"a": 2,
"why": "RAID 6 uses double parity and tolerates two failed drives. RAID 5 tolerates one; RAID 1 with four drives is really RAID 10 and tolerates one per mirror."
},
{
"id": "sv02",
"obj": "3.7",
"difficulty": 1,
"scenario": false,
"cert": "serverplus",
"domain": "Security and disaster recovery",
"q": "Which backup strategy follows the 3-2-1 rule?",
"c": [
"Three copies on the same NAS",
"Three copies, on two different media types, one off-site",
"One copy, tested twice, kept one year",
"Two copies, both in the server room"
],
"a": 1,
"why": "3-2-1 means three copies total, two different media, one off-site (or immutable cloud). It protects against ransomware hitting the primary and local backup."
},
{
"id": "sv03",
"obj": "4.3",
"difficulty": 2,
"scenario": true,
"cert": "serverplus",
"domain": "Troubleshooting",
"q": "A Hyper-V host shows high disk latency and every VM is slow. Which is the best first diagnostic?",
"c": [
"Reboot every VM",
"Check Performance Monitor disk queue length and which VM is generating I/O",
"Add more RAM",
"Disable Windows Update"
],
"a": 1,
"why": "Measure before changing. Disk queue and per-VM I/O identify the noisy neighbor or failing storage."
},
{
"id": "sv04",
"obj": "2.3",
"difficulty": 1,
"scenario": false,
"cert": "serverplus",
"domain": "Server administration",
"q": "Which Windows Server feature lets you manage several servers from a browser without logging into each one?",
"c": [
"Server Manager only",
"Windows Admin Center",
"Remote Desktop",
"PowerShell ISE"
],
"a": 1,
"why": "Windows Admin Center is a browser-based tool for managing servers, clusters and Hyper-V, and it is the preferred modern replacement for many MMC consoles."
},
{
"id": "ci01",
"obj": "1.3",
"difficulty": 1,
"scenario": true,
"cert": "ccst-it",
"domain": "IT support job tasks and responsibilities",
"q": "A teacher's ticket says 'computer broken'. What should you do first?",
"c": [
"Close the ticket as insufficient information",
"Ask clarifying questions to identify the actual symptom and when it started",
"Re-image the computer",
"Escalate to the network team"
],
"a": 1,
"why": "Troubleshooting starts with identifying the problem: gather information and reproduce if possible. Escalation and fixes come after."
},
{
"id": "ci02",
"obj": "4.1",
"difficulty": 2,
"scenario": true,
"cert": "ccst-it",
"domain": "Operating system and application issues",
"q": "A student profile on a shared Windows PC is corrupted. Which approach fixes it with minimal impact to other users?",
"c": [
"Reinstall Windows",
"Delete and recreate that user profile",
"Delete every profile on the PC",
"Change the BIOS settings"
],
"a": 1,
"why": "Profile corruption is per-user. Removing that profile via System Properties > User Profiles and letting it recreate on next logon avoids touching anyone else."
},
{
"id": "ci03",
"obj": "3.3",
"difficulty": 2,
"scenario": true,
"cert": "ccst-it",
"domain": "Connectivity and resource access issues",
"q": "A laptop shows 'No internet, secured' on the school Wi-Fi. ipconfig shows 169.254.x.x. What does that mean?",
"c": [
"The laptop is on the correct subnet",
"It failed to get a DHCP address (APIPA)",
"DNS is misconfigured",
"The firewall blocked it"
],
"a": 1,
"why": "169.254.0.0/16 is Automatic Private IP Addressing, assigned when no DHCP response arrives. Check the AP, VLAN or DHCP scope exhaustion."
},
{
"id": "ci04",
"obj": "5.3",
"difficulty": 1,
"scenario": true,
"cert": "ccst-it",
"domain": "Common threats and preventions",
"q": "Which practice best protects a shared front-office PC from unauthorized access during the day?",
"c": [
"Leaving it logged in for convenience",
"Screen lock with a short inactivity timeout and individual accounts",
"A sticky note with the password",
"Disabling antivirus for speed"
],
"a": 1,
"why": "Individual accounts give accountability; auto-lock limits exposure when staff step away. Both are Group Policy or Intune settings."
},
{
"id": "cn01",
"obj": "2.1",
"difficulty": 1,
"scenario": false,
"cert": "ccst-net",
"domain": "Addressing and subnet formats",
"q": "Which address is a private IPv4 address?",
"c": [
"172.33.0.5",
"192.169.1.10",
"10.255.0.1",
"8.8.8.8"
],
"a": 2,
"why": "Private ranges are 10.0.0.0/8, 172.16.0.0/12 (172.16-172.31) and 192.168.0.0/16. 172.33 and 192.169 fall outside them."
},
{
"id": "cn02",
"obj": "5.3",
"difficulty": 2,
"scenario": true,
"cert": "ccst-net",
"domain": "Diagnosing problems",
"q": "ping 8.8.8.8 works but ping google.com fails. What is broken?",
"c": [
"The default gateway",
"DNS resolution",
"The physical cable",
"The Wi-Fi password"
],
"a": 1,
"why": "Reaching an external IP proves routing works. Name resolution failing isolates the fault to DNS settings or servers."
},
{
"id": "cn03",
"obj": "4.5",
"difficulty": 1,
"scenario": false,
"cert": "ccst-net",
"domain": "Infrastructure",
"q": "Which device makes forwarding decisions based on MAC addresses?",
"c": [
"Router",
"Switch",
"Firewall",
"Modem"
],
"a": 1,
"why": "Switches operate at layer 2 and forward based on MAC tables. Routers forward based on IP (layer 3)."
},
{
"id": "cn04",
"obj": "3.1",
"difficulty": 1,
"scenario": false,
"cert": "ccst-net",
"domain": "Endpoints and media types",
"q": "What is the maximum recommended length of a Cat6 copper run for 1 Gb Ethernet?",
"c": [
"55 m",
"100 m",
"300 m",
"1 km"
],
"a": 1,
"why": "Twisted pair Ethernet is limited to 100 m including patch cords. Cat6 at 10 Gb is limited to about 55 m; Cat6A reaches 100 m at 10 Gb."
},
{
"id": "cc01",
"obj": "1.7",
"difficulty": 3,
"scenario": true,
"cert": "ccna",
"domain": "Network infrastructure and connectivity",
"q": "Student PCs on VLAN 20 in Building B can't reach the DHCP server in the data center on VLAN 10. The access switch is fine. What is most likely missing on the Building B router interface?",
"c": [
"An ACL permitting ICMP",
"An 'ip helper-address' pointing to the DHCP server",
"A static default route",
"Port security"
],
"a": 1,
"why": "DHCP discovers are broadcasts and do not cross routers. ip helper-address (DHCP relay) forwards them as unicast to the server."
},
{
"id": "cc02",
"obj": "3.3a",
"difficulty": 1,
"scenario": false,
"cert": "ccna",
"domain": "IP routing",
"q": "Which OSPF state indicates two routers have fully exchanged their databases?",
"c": [
"Init",
"2-Way",
"ExStart",
"Full"
],
"a": 3,
"why": "Full is the final adjacency state. 2-Way is normal between DROthers on a multi-access segment, but Full is expected with the DR/BDR."
},
{
"id": "cc03",
"obj": "2.1b",
"difficulty": 2,
"scenario": true,
"cert": "ccna",
"domain": "Switching and network access",
"q": "A trunk between two switches carries VLANs 10, 20 and 30 but devices in VLAN 30 cannot talk across it. What should you check?",
"c": [
"switchport trunk allowed vlan on both ends",
"The DHCP scope",
"The router's default route",
"The AP's SSID"
],
"a": 0,
"why": "A trunk only carries VLANs allowed on both sides, and the VLAN must exist in each switch's VLAN database. 'show interfaces trunk' confirms."
},
{
"id": "cc04",
"obj": "4.7a",
"difficulty": 2,
"scenario": false,
"cert": "ccna",
"domain": "Network services and security",
"q": "Which command sequence enables DHCP snooping protection on VLAN 20 and trusts the uplink?",
"c": [
"ip dhcp snooping; ip dhcp snooping vlan 20; interface g0/1; ip dhcp snooping trust",
"ip dhcp relay vlan 20",
"switchport port-security maximum 1",
"ip arp inspection trust"
],
"a": 0,
"why": "Snooping must be enabled globally and per VLAN, then the port toward the real DHCP server is marked trusted so rogue DHCP on student ports is dropped."
},
{
"id": "cc05",
"obj": "1.3",
"difficulty": 2,
"scenario": false,
"cert": "ccna",
"domain": "Network infrastructure and connectivity",
"q": "What is the network address and broadcast for host 192.168.37.77/26?",
"c": [
"192.168.37.0 and 192.168.37.63",
"192.168.37.64 and 192.168.37.127",
"192.168.37.64 and 192.168.37.95",
"192.168.37.0 and 192.168.37.255"
],
"a": 1,
"why": "/26 has block size 64: subnets start at .0, .64, .128, .192. Host .77 falls in .64-.127, so broadcast is .127."
},
{
"id": "cc06",
"obj": "L4.2",
"difficulty": 1,
"scenario": false,
"cert": "ccna",
"domain": "Network services and security",
"q": "Which protocol keeps switch and router clocks aligned so logs across buildings can be correlated?",
"c": [
"SNMP",
"NTP",
"Syslog",
"CDP"
],
"a": 1,
"why": "NTP synchronizes time. Syslog ships logs, SNMP monitors, CDP discovers neighbors."
},
{
"id": "cc07",
"obj": "5.3",
"difficulty": 1,
"scenario": false,
"cert": "ccna",
"domain": "AI, and network operations and management",
"q": "In CCNA terms, what distinguishes a controller-based (SDN) network from a traditional one?",
"c": [
"No switches are needed",
"The control plane is centralized in a controller and devices are configured through APIs",
"All traffic is encrypted",
"It only works wirelessly"
],
"a": 1,
"why": "SDN separates control from data plane. Catalyst Center (formerly DNA Center) is Cisco's example; northbound REST APIs expose intent, southbound protocols program devices."
},
{
"id": "cl01",
"obj": "2.1",
"difficulty": 1,
"scenario": false,
"cert": "clf",
"domain": "Security and compliance",
"q": "Under the AWS shared responsibility model, who patches the operating system of an EC2 instance?",
"c": [
"AWS",
"The customer",
"The ISP",
"Nobody; it is automatic"
],
"a": 1,
"why": "AWS secures the cloud (hardware, hypervisor, facilities). The customer secures what is in the cloud, including guest OS patching, IAM and data."
},
{
"id": "cl02",
"obj": "3.6",
"difficulty": 2,
"scenario": true,
"cert": "clf",
"domain": "Cloud technology and services",
"q": "The district wants to store nightly SIS exports cheaply and keep them for seven years with rare access. Which storage class fits?",
"c": [
"S3 Standard",
"S3 Glacier Deep Archive",
"EBS gp3",
"EFS Standard"
],
"a": 1,
"why": "Deep Archive is the lowest-cost class for long-term retention with retrieval in hours. Lifecycle rules can move objects there automatically."
},
{
"id": "cl03",
"obj": "3.2",
"difficulty": 1,
"scenario": false,
"cert": "clf",
"domain": "Cloud technology and services",
"q": "What is the main benefit of deploying across multiple Availability Zones?",
"c": [
"Lower data transfer cost",
"High availability if one data center fails",
"Faster DNS",
"Cheaper instances"
],
"a": 1,
"why": "AZs are physically separate data centers within a region. Spreading resources across them protects against a single-facility failure."
},
{
"id": "cl04",
"obj": "4.2",
"difficulty": 1,
"scenario": false,
"cert": "clf",
"domain": "Billing, pricing and support",
"q": "Which AWS tool lets you set a monthly spend threshold and get alerted when forecasted costs exceed it?",
"c": [
"AWS Trusted Advisor",
"AWS Budgets",
"AWS Config",
"CloudTrail"
],
"a": 1,
"why": "AWS Budgets sends alerts on actual or forecasted spend. Cost Explorer visualizes; Trusted Advisor recommends; CloudTrail logs API calls."
},
{
"id": "cl05",
"obj": "2.2",
"difficulty": 1,
"scenario": false,
"cert": "clf",
"domain": "Security and compliance",
"q": "Which service provides a single place to find AWS compliance reports such as SOC 2 and FERPA-related documentation?",
"c": [
"AWS Artifact",
"AWS Shield",
"Amazon Inspector",
"AWS WAF"
],
"a": 0,
"why": "Artifact is the self-service portal for compliance reports and agreements. Shield is DDoS protection; Inspector scans workloads; WAF filters web traffic."
},
{
"id": "sa01",
"obj": "2.2",
"difficulty": 2,
"scenario": true,
"cert": "saa",
"domain": "Design resilient architectures",
"q": "A district web app runs on EC2 behind an ALB in one AZ. Users see outages during maintenance. Cheapest change for resilience?",
"c": [
"Move to a bigger instance",
"Run instances in at least two AZs behind the ALB with an Auto Scaling group",
"Add a CloudFront distribution",
"Switch to a static IP"
],
"a": 1,
"why": "Multi-AZ Auto Scaling behind a load balancer survives an AZ or instance failure and lets you patch without downtime."
},
{
"id": "sa02",
"obj": "1.1",
"difficulty": 2,
"scenario": true,
"cert": "saa",
"domain": "Design secure architectures",
"q": "An application on EC2 needs to read from an S3 bucket. Most secure way to grant access?",
"c": [
"Hardcode an access key in the app config",
"Attach an IAM role to the instance with a least-privilege policy",
"Make the bucket public",
"Share the root account credentials"
],
"a": 1,
"why": "Instance roles deliver temporary credentials automatically. Hardcoded keys leak; public buckets expose data."
},
{
"id": "sa03",
"obj": "4.2",
"difficulty": 1,
"scenario": false,
"cert": "saa",
"domain": "Design cost-optimized architectures",
"q": "Which purchasing option fits a batch job that can be interrupted and rerun overnight?",
"c": [
"On-Demand",
"Spot Instances",
"Dedicated Hosts",
"Reserved Instances"
],
"a": 1,
"why": "Spot offers up to 90% discount for interruptible workloads. Reserved suits steady 24x7 loads; Dedicated Hosts address licensing."
},
{
"id": "sa04",
"obj": "3.3",
"difficulty": 2,
"scenario": true,
"cert": "saa",
"domain": "Design high-performing architectures",
"q": "A relational database is read-heavy during the school day. Which option scales reads without changing the write path?",
"c": [
"Add RDS read replicas",
"Enable Multi-AZ",
"Switch to DynamoDB",
"Increase EBS size"
],
"a": 0,
"why": "Read replicas offload reads. Multi-AZ is for failover, not read scaling."
},
{
"id": "sa05",
"obj": "1.2",
"difficulty": 1,
"scenario": false,
"cert": "saa",
"domain": "Design secure architectures",
"q": "Which VPC component lets private-subnet instances download OS updates without accepting inbound internet connections?",
"c": [
"Internet Gateway attached to the private subnet",
"NAT Gateway in a public subnet",
"VPC peering",
"Security group allowing all inbound"
],
"a": 1,
"why": "A NAT Gateway allows outbound-only traffic from private subnets. An internet gateway would make them publicly addressable."
},
{
"id": "so01",
"obj": "3.2",
"difficulty": 2,
"scenario": true,
"cert": "soa",
"domain": "Deployment, provisioning and automation",
"q": "You must patch 40 Windows EC2 instances on a schedule with reporting. Which service?",
"c": [
"AWS Systems Manager Patch Manager",
"AWS Config",
"Amazon Inspector",
"AWS Backup"
],
"a": 0,
"why": "Patch Manager applies patch baselines on a maintenance window and reports compliance. Config records configuration; Inspector finds vulnerabilities."
},
{
"id": "so02",
"obj": "1.1",
"difficulty": 2,
"scenario": false,
"cert": "soa",
"domain": "Monitoring, logging, analysis, remediation and performance",
"q": "Which combination alerts you when an instance's CPU stays above 90% for 10 minutes?",
"c": [
"CloudTrail + SNS",
"CloudWatch alarm on CPUUtilization + SNS topic",
"AWS Config rule",
"VPC Flow Logs"
],
"a": 1,
"why": "CloudWatch metrics and alarms handle thresholds over periods; SNS delivers the notification. CloudTrail is for API audit, not metrics."
},
{
"id": "so03",
"obj": "2.3",
"difficulty": 1,
"scenario": false,
"cert": "soa",
"domain": "Reliability and business continuity",
"q": "Which service centrally schedules and retains EBS, RDS and EFS backups with a single policy?",
"c": [
"AWS Backup",
"S3 Versioning",
"AWS DataSync",
"Amazon Glacier"
],
"a": 0,
"why": "AWS Backup applies backup plans across services, with vault lock for immutability, which matters for ransomware recovery."
},
{
"id": "so04",
"obj": "4.1",
"difficulty": 2,
"scenario": true,
"cert": "soa",
"domain": "Security and compliance",
"q": "An admin's access key was committed to a public GitHub repo. What should happen first?",
"c": [
"Rotate the key immediately and review CloudTrail for misuse",
"Delete the repo",
"Email AWS support",
"Nothing; it is a test account"
],
"a": 0,
"why": "Exposed keys are used within minutes. Deactivate or rotate, then audit CloudTrail. Prefer roles so no long-lived keys exist."
},
{
"id": "so05",
"obj": "5.3",
"difficulty": 3,
"scenario": true,
"cert": "soa",
"domain": "Networking and content delivery",
"q": "An EC2 instance in a private subnet cannot reach an S3 bucket even though the NAT gateway works for other traffic. Cheapest fix that also avoids NAT charges?",
"c": [
"Add an S3 gateway endpoint to the route table",
"Give the instance a public IP",
"Create a second NAT gateway",
"Enable S3 Transfer Acceleration"
],
"a": 0,
"why": "Gateway endpoints route S3 and DynamoDB traffic privately at no data-processing charge, and a route-table or endpoint-policy gap is the usual cause."
},
{
"id": "md01",
"obj": "2.1d",
"difficulty": 2,
"scenario": true,
"cert": "md-102",
"domain": "Manage and maintain devices",
"q": "You receive 500 new Windows 11 laptops and want students to get a configured, Entra-joined device at first sign-in without imaging. Which approach is current Microsoft guidance?",
"c": [
"Create a custom WIM with MDT and PXE boot each device",
"Register the devices and use Windows Autopilot device preparation with an Intune deployment policy",
"Use a USB provisioning package on each device",
"Join each to the on-prem domain manually"
],
"a": 1,
"why": "Autopilot device preparation (Autopilot v2) is the current zero-touch path. MDT is deprecated and not supported for Windows 11 24H2 and later."
},
{
"id": "md02",
"obj": "1.3e",
"difficulty": 2,
"scenario": true,
"cert": "md-102",
"domain": "Prepare infrastructure for devices",
"q": "Staff laptops should not open Outlook unless they are compliant (encrypted, Defender on). Which two features together enforce this?",
"c": [
"Group Policy and WSUS",
"Intune compliance policy and Entra Conditional Access",
"BitLocker and Windows Hello",
"Autopilot and Settings Catalog"
],
"a": 1,
"why": "Compliance policies evaluate the device; Conditional Access requires a compliant device to grant access to Microsoft 365 apps."
},
{
"id": "md03",
"obj": "3.2b",
"difficulty": 2,
"scenario": true,
"cert": "md-102",
"domain": "Protect devices",
"q": "You need to delay feature updates for staff devices by 60 days but let a pilot group receive them immediately. Which Intune object controls this?",
"c": [
"Compliance policy",
"Windows Update rings (and optionally feature update policies) assigned to different groups",
"Device configuration profile for BitLocker",
"App protection policy"
],
"a": 1,
"why": "Update rings set deferral and deadlines per group. Feature update policies pin a version; Autopatch can automate rings."
},
{
"id": "md04",
"obj": "4.1a",
"difficulty": 2,
"scenario": true,
"cert": "md-102",
"domain": "Manage and secure applications",
"q": "You must deploy a vendor's .exe installer silently to lab PCs through Intune. What must you do?",
"c": [
"Upload the .exe as a Line-of-business app",
"Package it as a Win32 app (.intunewin) with install and detection rules",
"Use the Microsoft Store app type",
"Push it with a PowerShell script only"
],
"a": 1,
"why": "LOB apps only accept MSI, MSIX and APPX. EXE installers are wrapped with the Win32 Content Prep Tool and need detection rules."
},
{
"id": "md05",
"obj": "2.2a",
"difficulty": 2,
"scenario": false,
"cert": "md-102",
"domain": "Manage and maintain devices",
"q": "Which Intune feature lets you deploy a Group Policy-style setting that has no dedicated template, by searching the full list of CSP settings?",
"c": [
"Administrative Templates",
"Settings Catalog",
"Endpoint security baseline",
"Remediations"
],
"a": 1,
"why": "The Settings Catalog exposes thousands of configuration service provider settings, including those migrated from Group Policy ADMX."
},
{
"id": "md06",
"obj": "2.1f",
"difficulty": 3,
"scenario": true,
"cert": "md-102",
"domain": "Manage and maintain devices",
"q": "Devices on Windows 11 23H2 Enterprise and Education stop receiving security updates on November 10, 2026. What is the smallest-footprint way to move 24H2 devices to 26H2?",
"c": [
"Full OS reinstall",
"The 26H2 enablement package through Windows Update or an Intune feature update policy",
"A new Autopilot profile",
"Reset the device"
],
"a": 1,
"why": "24H2 and 25H2 share a servicing branch with 26H2, so the enablement package is a small download and one restart. 26H1 devices are excluded because they run a different core."
},
{
"id": "md07",
"obj": "1.1a",
"difficulty": 2,
"scenario": true,
"cert": "md-102",
"domain": "Prepare infrastructure for devices",
"q": "A school still has on-prem Active Directory and also uses Intune. Which join type lets devices use both domain Group Policy and Intune?",
"c": [
"Entra joined",
"Entra hybrid joined",
"Entra registered",
"Workgroup"
],
"a": 1,
"why": "Hybrid join keeps the AD domain join and registers the device in Entra ID. Microsoft recommends new devices be Entra joined where possible, but hybrid supports the transition."
},
{
"id": "az01",
"obj": "1.2b",
"difficulty": 2,
"scenario": true,
"cert": "az-802",
"domain": "Deploy and manage AD DS",
"q": "A new elementary school opens. Users there complain of slow logons and authentication to a DC across the WAN. What AD feature fixes this with no new domain?",
"c": [
"Create a child domain",
"Create an AD site for the school with its own subnet and place a DC (or RODC) there",
"Add the users to a new OU",
"Increase the Kerberos ticket lifetime"
],
"a": 1,
"why": "Sites map subnets to local DCs so clients authenticate locally and replication is scheduled over the WAN. A read-only DC is common for branch sites."
},
{
"id": "az02",
"obj": "1.4a",
"difficulty": 3,
"scenario": true,
"cert": "az-802",
"domain": "Deploy and manage AD DS",
"q": "A GPO linked to the Students OU is not applying to lab PCs. 'gpresult /r' shows it filtered out. The lab PCs are in a sub-OU and the GPO is set to apply to Authenticated Users. Most likely cause?",
"c": [
"Replication delay",
"The GPO contains only User settings and the lab PCs are computer objects",
"DNS is down",
"The GPO is enforced"
],
"a": 1,
"why": "User Configuration settings apply to user objects, not to computers in the OU. Either put user settings where the users are, or use loopback processing."
},
{
"id": "az03",
"obj": "4.1b",
"difficulty": 3,
"scenario": true,
"cert": "az-802",
"domain": "Implement and manage an on-premises and hybrid networking infrastructure",
"q": "Clients in a building intermittently fail to join the domain with 'domain could not be contacted'. nslookup for _ldap._tcp.dc._msdcs.yourdomain fails. What is wrong?",
"c": [
"DHCP scope exhausted",
"Clients are using a non-domain DNS server (for example 8.8.8.8) and cannot resolve the DC SRV records",
"The time is off by two minutes",
"The PC name is too long"
],
"a": 1,
"why": "Domain join and logon depend on SRV records served by AD-integrated DNS. Clients must point to internal DNS; forward external lookups from there."
},
{
"id": "az04",
"obj": "6.2f",
"difficulty": 2,
"scenario": true,
"cert": "az-802",
"domain": "Secure Windows Server infrastructure",
"q": "You want a technician to be able to join computers to the domain and reset student passwords, but nothing else. Best practice?",
"c": [
"Make them Domain Admins",
"Delegate control on the relevant OUs for those specific tasks",
"Give them the DSRM password",
"Add them to Enterprise Admins"
],
"a": 1,
"why": "The Delegation of Control wizard grants granular rights on an OU. Tiered admin and least privilege keep Domain Admins tiny."
},
{
"id": "az05",
"obj": "6.1g",
"difficulty": 2,
"scenario": false,
"cert": "az-802",
"domain": "Secure Windows Server infrastructure",
"q": "Which built-in protection prevents an attacker who steals one local admin password from using it on every PC in a school?",
"c": [
"BitLocker",
"Windows LAPS (Local Administrator Password Solution)",
"Credential Guard",
"SmartScreen"
],
"a": 1,
"why": "Windows LAPS rotates a unique local admin password per device and stores it in AD or Entra ID. It is built into current Windows releases."
},
{
"id": "az06",
"obj": "1.3",
"difficulty": 1,
"scenario": false,
"cert": "az-802",
"domain": "Deploy and manage AD DS",
"q": "Which PowerShell command joins a computer to the domain and places it in a specific OU in one step?",
"c": [
"Add-Computer -DomainName school.local -OUPath 'OU=Labs,OU=Computers,DC=school,DC=local' -Credential school\\jointech -Restart",
"New-ADComputer -Name PC1",
"djoin /requestODJ",
"Set-ADComputer -Identity PC1 -Path Labs"
],
"a": 0,
"why": "Add-Computer handles the join and OU placement. djoin is for offline domain join blobs; New-ADComputer pre-stages an object but does not join."
},
{
"id": "az07",
"obj": "6.2g",
"difficulty": 2,
"scenario": false,
"cert": "az-802",
"domain": "Secure Windows Server infrastructure",
"q": "Microsoft's NTLM roadmap for Windows Server 2025 and Windows 11 24H2 and later is in which phase as of late 2026?",
"c": [
"NTLM fully removed from all editions",
"Enhanced auditing available; Phase 2 tools (IAKerb, local KDC) rolling out; disabled-by-default planned for the next major Server release",
"Nothing has changed",
"Kerberos has been deprecated"
],
"a": 1,
"why": "NTLMv1 is removed in Server 2025 and 24H2; NTLMv2 still works. Audit NTLM use now (Group Policy: Network security: Restrict NTLM: Audit) so you can find legacy printers and apps before enforcement."
},
{
"id": "az08",
"obj": "5.2c",
"difficulty": 2,
"scenario": true,
"cert": "az-802",
"domain": "Manage storage and file services",
"q": "Teachers at three schools need one \\\\school\\shares path that resolves to a local file server in their building. Which feature?",
"c": [
"iSCSI",
"DFS Namespaces with site-aware referrals (plus DFS Replication)",
"Storage Spaces Direct",
"BranchCache only"
],
"a": 1,
"why": "DFS-N gives a single namespace and refers clients to the closest target by AD site; DFS-R keeps the copies in sync."
},
{
"id": "a901",
"obj": "1.3",
"difficulty": 1,
"scenario": false,
"cert": "az-900",
"domain": "Cloud concepts",
"q": "Which cloud model describes running Intune and Entra ID, where Microsoft manages the platform and you manage configuration?",
"c": [
"IaaS",
"PaaS",
"SaaS",
"On-premises"
],
"a": 2,
"why": "Intune and Entra ID are software-as-a-service: you consume the application; Microsoft runs everything below it."
},
{
"id": "a902",
"obj": "2.1",
"difficulty": 1,
"scenario": false,
"cert": "az-900",
"domain": "Azure architecture and services",
"q": "Which Azure feature groups resources so you can delete or apply RBAC to them together?",
"c": [
"Availability set",
"Resource group",
"Virtual network",
"Tag"
],
"a": 1,
"why": "Resource groups are the logical container for lifecycle and access management. Tags add metadata but do not scope deletion."
},
{
"id": "a903",
"obj": "2.3",
"difficulty": 1,
"scenario": false,
"cert": "az-900",
"domain": "Azure architecture and services",
"q": "Which service provides durable file shares accessible over SMB from on-prem Windows servers?",
"c": [
"Azure Blob Storage",
"Azure Files",
"Azure Queue Storage",
"Azure Table Storage"
],
"a": 1,
"why": "Azure Files exposes SMB and NFS shares, and Azure File Sync can tier a school file server to the cloud."
},
{
"id": "a904",
"obj": "3.1",
"difficulty": 1,
"scenario": false,
"cert": "az-900",
"domain": "Azure management and governance",
"q": "Which tool estimates monthly cost before you deploy anything?",
"c": [
"Azure Advisor",
"Azure Pricing Calculator",
"Azure Monitor",
"Microsoft Purview"
],
"a": 1,
"why": "The Pricing Calculator models cost up front. Advisor recommends optimizations on existing resources; Cost Management tracks actual spend."
},
{
"id": "sc01",
"obj": "2.3",
"difficulty": 1,
"scenario": true,
"cert": "sc-900",
"domain": "Microsoft Entra capabilities",
"q": "Which Entra feature blocks sign-ins from outside the United States for staff accounts?",
"c": [
"Self-service password reset",
"Conditional Access with a location condition",
"Entra Connect",
"Access reviews"
],
"a": 1,
"why": "Conditional Access policies evaluate signals like location, device compliance and risk, then grant, block or require MFA."
},
{
"id": "sc02",
"obj": "1.1",
"difficulty": 1,
"scenario": false,
"cert": "sc-900",
"domain": "Security, compliance and identity concepts",
"q": "Which principle says 'verify explicitly, use least privilege, assume breach'?",
"c": [
"Defense in depth",
"Zero Trust",
"Shared responsibility",
"Separation of duties"
],
"a": 1,
"why": "Those are the three Zero Trust principles Microsoft uses across Entra, Intune and Defender."
},
{
"id": "sc03",
"obj": "4.3",
"difficulty": 1,
"scenario": false,
"cert": "sc-900",
"domain": "Microsoft compliance solutions",
"q": "Which Microsoft solution classifies and protects documents containing student records with sensitivity labels?",
"c": [
"Microsoft Purview Information Protection",
"Microsoft Defender for Endpoint",
"Azure Firewall",
"Microsoft Sentinel"
],
"a": 0,
"why": "Purview Information Protection applies labels and encryption to files and emails; Defender for Endpoint protects devices; Sentinel is the SIEM."
},
{
"id": "sc04",
"obj": "3.4",
"difficulty": 1,
"scenario": false,
"cert": "sc-900",
"domain": "Microsoft security solutions",
"q": "Which product collects security signals across the tenant and lets analysts hunt across devices, identities and email in one portal?",
"c": [
"Microsoft Defender XDR",
"Windows Firewall",
"Entra ID Protection only",
"Azure Bastion"
],
"a": 0,
"why": "Defender XDR correlates Defender for Endpoint, Office 365, Identity and Cloud Apps into incidents."
},
{
"id": "a104a",
"obj": "1.2",
"difficulty": 2,
"scenario": true,
"cert": "az-104",
"domain": "Manage Azure identities and governance",
"q": "You need to let a vendor manage only the VMs in one resource group. Which role and scope?",
"c": [
"Owner at subscription",
"Virtual Machine Contributor at the resource group",
"Contributor at the management group",
"Reader at the resource"
],
"a": 1,
"why": "Assign the narrowest built-in role at the narrowest scope that covers the task. VM Contributor manages VMs without granting network or storage rights."
},
{
"id": "a104b",
"obj": "4.2",
"difficulty": 1,
"scenario": false,
"cert": "az-104",
"domain": "Implement and manage virtual networking",
"q": "Which object filters traffic to a subnet by source, destination, port and protocol?",
"c": [
"Route table",
"Network security group",
"Public IP",
"DNS zone"
],
"a": 1,
"why": "NSGs are stateful allow/deny rules at the subnet or NIC level. Route tables direct traffic; they do not filter."
},
{
"id": "a104c",
"obj": "5.2",
"difficulty": 1,
"scenario": false,
"cert": "az-104",
"domain": "Monitor and maintain resources",
"q": "Which service backs up Azure VMs and on-prem Windows servers with a retention policy and soft delete?",
"c": [
"Azure Site Recovery",
"Azure Backup (Recovery Services vault)",
"Azure Monitor",
"Storage account snapshots"
],
"a": 1,
"why": "Azure Backup handles backup and retention. Site Recovery is for replication and failover, not point-in-time backups."
},
{
"id": "a104d",
"obj": "3.2",
"difficulty": 2,
"scenario": true,
"cert": "az-104",
"domain": "Deploy and manage compute",
"q": "A VM must survive planned host maintenance and unplanned hardware failure within one data center at minimal cost. What do you deploy it into?",
"c": [
"Availability set",
"Availability zone in another region",
"A scale set with one instance",
"A proximity placement group"
],
"a": 0,
"why": "Availability sets spread VMs across fault and update domains within a data center. Zones protect against whole-facility failure."
},
{
"id": "s301",
"obj": "1.4",
"difficulty": 2,
"scenario": false,
"cert": "sc-300",
"domain": "Implement and manage user identities",
"q": "Which lightweight agent syncs on-prem AD users to Entra ID without a dedicated server and supports multiple disconnected forests?",
"c": [
"Entra Connect Sync",
"Entra Cloud Sync",
"Entra Domain Services",
"ADFS"
],
"a": 1,
"why": "Cloud Sync uses a small provisioning agent and is managed in the portal. Connect Sync is the full on-prem engine with richer filtering."
},
{
"id": "s302",
"obj": "2.2",
"difficulty": 3,
"scenario": true,
"cert": "sc-300",
"domain": "Implement authentication and access management",
"q": "Students must not be prompted for MFA on school Chromebooks on campus, but staff must use MFA everywhere. How?",
"c": [
"One policy for all users",
"Separate Conditional Access policies scoped by group, with a trusted named location excluded for the student policy",
"Disable MFA tenant-wide",
"Use security defaults"
],
"a": 1,
"why": "Conditional Access policies target users and groups with conditions like named locations. Security defaults cannot be scoped."
},
{
"id": "s303",
"obj": "3.2",
"difficulty": 2,
"scenario": true,
"cert": "sc-300",
"domain": "Plan and implement workload identities",
"q": "A learning platform supports SAML. Where do you configure SSO so staff sign in with district credentials?",
"c": [
"Entra ID Enterprise applications (gallery or non-gallery SAML app)",
"Intune app protection",
"Azure Key Vault",
"Entra Domain Services"
],
"a": 0,
"why": "Enterprise applications host SAML and OIDC SSO configurations, user assignment and provisioning for third-party apps."
},
{
"id": "s304",
"obj": "4.2",
"difficulty": 2,
"scenario": false,
"cert": "sc-300",
"domain": "Plan and automate identity governance",
"q": "Which feature periodically asks group owners to confirm who should still be in the 'SIS Admins' group?",
"c": [
"Access reviews",
"Password protection",
"Dynamic groups",
"Administrative units"
],
"a": 0,
"why": "Access reviews automate recertification and can remove users who are not approved. They need Entra ID P2 or Governance licensing."
},
{
"id": "gw01",
"obj": "1.2",
"difficulty": 2,
"scenario": true,
"cert": "gws-assoc",
"domain": "Managing user accounts, domains, and Directory",
"q": "Students should have Gmail disabled but teachers should keep it. Where is this configured?",
"c": [
"Per-user settings for each account",
"Organizational units with Gmail turned off on the student OU",
"Groups",
"Google Vault"
],
"a": 1,
"why": "Services and policies in the Admin console are applied per OU and inherited. Groups can override some settings but OUs are the primary structure."
},
{
"id": "gw02",
"obj": "5.2",
"difficulty": 2,
"scenario": true,
"cert": "gws-assoc",
"domain": "Managing browsers and endpoints",
"q": "Chromebooks must force students to sign in with district accounts only and block guest mode. Which setting?",
"c": [
"Chrome user settings > Incognito",
"Device settings > Sign-in restriction and Guest mode disabled in the Chrome device policy for the student OU",
"Gmail routing",
"Drive sharing settings"
],
"a": 1,
"why": "Device policies under Devices > Chrome > Settings > Device control sign-in restrictions and guest mode, and they apply to enrolled devices by OU."
},
{
"id": "gw03",
"obj": "4.2",
"difficulty": 2,
"scenario": true,
"cert": "gws-assoc",
"domain": "Managing security policies and access controls",
"q": "A teacher cannot see a shared Drive folder a colleague shared. Which tool shows the sharing events and permissions history?",
"c": [
"Google Vault",
"Admin console Reporting > Audit and investigation > Drive log events",
"Gmail settings",
"Chrome policy list"
],
"a": 1,
"why": "Drive log events show sharing changes, who made them and when. Vault is for retention and eDiscovery."
},
{
"id": "gw04",
"obj": "4.1",
"difficulty": 2,
"scenario": true,
"cert": "gws-assoc",
"domain": "Managing security policies and access controls",
"q": "Which setting enforces 2-Step Verification for all staff while giving them a two-week enrollment window?",
"c": [
"Security > Authentication > 2-Step Verification: Enforcement on, with an enforcement date",
"Password length",
"Less secure apps",
"Context-aware access"
],
"a": 0,
"why": "2SV enforcement can be scheduled by OU with a date, letting users enroll before lockout."
},
{
"id": "it01",
"obj": "4.5",
"difficulty": 2,
"scenario": true,
"cert": "itil4",
"domain": "The ITIL value system",
"q": "Five teachers report the attendance system is down. Each ticket is an incident. What should the recurring root cause be tracked as?",
"c": [
"A service request",
"A problem",
"A change",
"An event"
],
"a": 1,
"why": "A problem is the cause of one or more incidents. Problem management finds workarounds and permanent fixes."
},
{
"id": "it02",
"obj": "4.5",
"difficulty": 1,
"scenario": true,
"cert": "itil4",
"domain": "The ITIL value system",
"q": "A teacher asks for a new mouse. In ITIL terms this is a...",
"c": [
"Incident",
"Service request",
"Problem",
"Major incident"
],
"a": 1,
"why": "A service request is a pre-approved, standard ask. An incident is an unplanned interruption or quality reduction."
},
{
"id": "it03",
"obj": "4.5",
"difficulty": 1,
"scenario": false,
"cert": "itil4",
"domain": "The ITIL value system",
"q": "Which change type is low-risk, pre-authorized and follows a documented procedure, like a monthly firmware update on a known model?",
"c": [
"Standard change",
"Normal change",
"Emergency change",
"Unplanned change"
],
"a": 0,
"why": "Standard changes are pre-approved. Normal changes go through assessment; emergency changes are expedited."
},
{
"id": "it04",
"obj": "4.2",
"difficulty": 1,
"scenario": false,
"cert": "itil4",
"domain": "The ITIL value system",
"q": "Which ITIL guiding principle says to use what you already have before building something new?",
"c": [
"Focus on value",
"Start where you are",
"Progress iteratively with feedback",
"Keep it simple and practical"
],
"a": 1,
"why": "'Start where you are' means assess current services and tools objectively rather than starting from scratch."
}
];
/* ENCOR 350-401 v1.2 and Security+ SY0-801 additions */
window.CL.addQuestions([
  { id: "en01", obj: "L1.1c", difficulty: 1, scenario: false, cert: "encor", domain: "Architecture", q: "Lightweight access points tunnel their control traffic to a wireless controller. Which protocol and ports do they use?", c: ["LWAPP on TCP 12222", "CAPWAP on UDP 5246 for control and 5247 for data", "GRE on IP protocol 47", "RADIUS on UDP 1812"], a: 1, why: "CAPWAP control runs on UDP 5246 and data on UDP 5247 between APs and the controller." },
  { id: "en02", obj: "2.2", difficulty: 1, scenario: false, cert: "encor", domain: "Virtualization", q: "Which feature gives one router several independent routing tables so overlapping customer networks can coexist?", c: ["VRF", "HSRP", "PBR", "NAT"], a: 0, why: "Virtual routing and forwarding instances keep separate routing tables on the same device." },
  { id: "en03", obj: "2.2", difficulty: 1, scenario: false, cert: "encor", domain: "Virtualization", q: "What does a plain GRE tunnel not provide on its own?", c: ["Multicast support", "Encryption", "Routing protocol adjacency", "Encapsulation of many protocols"], a: 1, why: "GRE encapsulates but does not encrypt; pair it with IPsec when confidentiality matters." },
  { id: "en04", obj: "3.2", difficulty: 2, scenario: false, cert: "encor", domain: "Infrastructure", q: "On a Cisco router, which BGP attribute is compared first when choosing the best path?", c: ["AS path length", "Local preference", "Weight", "MED"], a: 2, why: "Cisco checks the highest weight first; it is local to the router. Local preference follows." },
  { id: "en05", obj: "3.3", difficulty: 1, scenario: false, cert: "encor", domain: "Infrastructure", q: "Which first hop redundancy protocol load balances across several routers with a single virtual IP address?", c: ["HSRP", "VRRP", "GLBP", "OSPF"], a: 2, why: "GLBP gives each router a virtual MAC and answers ARP requests in turn." },
  { id: "en06", obj: "4.3", difficulty: 2, scenario: true, cert: "encor", domain: "Network assurance", q: "You need a copy of traffic from a switch in another building sent to your analyzer across the routed network. Which feature?", c: ["Local SPAN", "RSPAN", "ERSPAN", "NetFlow"], a: 2, why: "ERSPAN encapsulates mirrored traffic in GRE so it can cross Layer 3." },
  { id: "en07", obj: "5.2", difficulty: 1, scenario: false, cert: "encor", domain: "Security", q: "Which feature limits how much traffic can reach a router's CPU to protect it from floods?", c: ["Control plane policing", "Port security", "uRPF", "DHCP snooping"], a: 0, why: "CoPP applies QoS policy to traffic destined to the control plane." },
  { id: "en08", obj: "4.6", difficulty: 1, scenario: false, cert: "encor", domain: "Network assurance", q: "Which TCP port does NETCONF over SSH use by default?", c: ["22", "443", "830", "8080"], a: 2, why: "NETCONF over SSH listens on 830; RESTCONF uses HTTPS on 443." },
  { id: "en09", obj: "6.5", difficulty: 1, scenario: false, cert: "encor", domain: "Automation and artificial intelligence", q: "A REST API call creates a new object successfully. Which HTTP status code is expected?", c: ["200 OK", "201 Created", "204 No Content", "401 Unauthorized"], a: 1, why: "201 means the request created a resource; 401 means authentication is missing or invalid." },
  { id: "sp10", obj: "1.1", difficulty: 1, scenario: true, cert: "secplus", domain: "General security concepts", q: "A help desk technician can reset student passwords but not change staff accounts. Which principle is applied?", c: ["Separation of duties", "Least privilege", "Defense in depth", "Non-repudiation"], a: 1, why: "Least privilege grants only the access needed for the job." },
  { id: "sp11", obj: "2.5", difficulty: 1, scenario: true, cert: "secplus", domain: "Threats, vulnerabilities, and attacks", q: "Staff receive email from a lookalike domain that swaps a letter in the district's name. What is this technique?", c: ["Typosquatting", "Pharming", "Whaling", "Watering hole"], a: 0, why: "Typosquatting relies on domains that look like the real one at a glance." },
  { id: "sp12", obj: "4.6", difficulty: 1, scenario: false, cert: "secplus", domain: "Security operations", q: "What does a SOAR platform add to a security operations team?", c: ["Encrypted backups", "Automated, repeatable response playbooks", "Physical access control", "Wireless site surveys"], a: 1, why: "Security orchestration, automation and response runs playbooks across tools." },
  { id: "sp13", obj: "5.3", difficulty: 1, scenario: false, cert: "secplus", domain: "Security program management and oversight", q: "Which document sets the minimum service levels a vendor must meet?", c: ["NDA", "SLA", "MOU", "AUP"], a: 1, why: "A service level agreement defines measurable commitments such as uptime and response times." }
]);
