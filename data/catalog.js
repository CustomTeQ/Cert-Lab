/* Certification catalog. Facts checked against vendor pages on November 27, 2026. Entries with a path field link to a full learning path. */
window.CL.data.checked = "2026-11-27";
window.CL.data.catalog = [
 {
  "id": "ccna",
  "vendor": "Cisco",
  "name": "CCNA",
  "code": "200-301 v1.1 (v2.0 from Feb 3, 2027)",
  "level": "Associate",
  "role": "Network administrator",
  "watch": "v2.0 from Feb 3, 2027",
  "launched": "2024-08-20",
  "retire": null,
  "retireNote": "Same exam number. v1.1 is the live exam through February 2, 2027, and v2.0 is the only version from February 3, 2027 (Cisco published the v2.0 topics on May 20, 2026). The Cert Lab path follows the v2.0 domains and still covers everything v1.1 tests.",
  "cost": "$300",
  "format": "About 100 questions, 120 minutes. Multiple choice, drag and drop, and simulations.",
  "official": "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/associate/ccna/index.html",
  "objectives": "https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf",
  "why": "The standard network cert. For a district, VLANs per building, inter-VLAN routing, DHCP relay, ACLs and wireless controllers are everyday topics.",
  "domains": [
   [
    "Network infrastructure and connectivity",
    25
   ],
   [
    "Switching and network access",
    25
   ],
   [
    "IP routing",
    20
   ],
   [
    "Network services and security",
    20
   ],
   [
    "AI, and network operations and management",
    10
   ]
  ],
  "plan": [
   "Weeks 1-3: Infrastructure and connectivity: models, cabling, IPv4 and IPv6 addressing, subnetting every day.",
   "Weeks 4-6: Switching and access: VLANs, trunks, STP, EtherChannel, wireless, port security.",
   "Weeks 7-9: Routing: the routing table, static routes, OSPF, first hop redundancy.",
   "Weeks 10-11: Services and security: DHCP, DNS, NAT, NTP, SNMP, syslog, ACLs, AAA, DHCP snooping.",
   "Week 12: Operations and AI: REST APIs, JSON, Ansible, controllers, then full-length simulations."
  ],
  "path": "ccna",
  "domainsOld": [
   [
    "Network fundamentals",
    20
   ],
   [
    "Network access",
    20
   ],
   [
    "IP connectivity",
    25
   ],
   [
    "IP services",
    10
   ],
   [
    "Security fundamentals",
    15
   ],
   [
    "Automation and programmability",
    10
   ]
  ]
 },
 {
  "id": "encor",
  "vendor": "Cisco",
  "name": "CCNP Enterprise Core (ENCOR)",
  "code": "350-401 v1.2",
  "level": "Professional",
  "role": "Senior network engineer",
  "launched": "2026-03-19",
  "retire": null,
  "retireNote": "Version 1.2 replaced v1.1 on March 19, 2026. ENCOR is the core exam for CCNP Enterprise and earns the Cisco Certified Specialist, Enterprise Core.",
  "cost": "$400",
  "format": "About 90 to 110 questions, 120 minutes.",
  "official": "https://cisco.com/site/us/en/learn/training-certifications/exams/encor.html",
  "objectives": "https://learningcontent.cisco.com/documents/marketing/exam-topics/350-401-ENCORE-v1.2.pdf",
  "why": "The step after CCNA. Enterprise campus design, OSPF and BGP in depth, wireless architecture, SD-Access and SD-WAN, security, and automation with APIs. Take it once CCNA topics feel like second nature.",
  "domains": [
   [
    "Architecture",
    15
   ],
   [
    "Virtualization",
    10
   ],
   [
    "Infrastructure",
    30
   ],
   [
    "Network assurance",
    10
   ],
   [
    "Security",
    20
   ],
   [
    "Automation and AI",
    15
   ]
  ],
  "plan": [
   "Month 1: Architecture, campus design, QoS, virtualization (VRF, GRE, IPsec).",
   "Month 2: Infrastructure: STP variants, EtherChannel, OSPF, EIGRP, BGP, multicast basics, wireless.",
   "Month 3: Assurance, security, automation (Python, REST, NETCONF and RESTCONF, EEM), then practice exams."
  ]
 },
 {
  "id": "ccst-net",
  "vendor": "Cisco",
  "name": "CCST Networking",
  "code": "100-150",
  "level": "Entry",
  "role": "Network support",
  "launched": "2023-07-01",
  "retire": null,
  "retireNote": "Current. A good stepping stone to CCNA.",
  "cost": "$125 (delivered by Certiport)",
  "format": "About 40-50 questions, 50 minutes.",
  "official": "https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccst-networking.html",
  "objectives": "https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccst-networking.html",
  "why": "Covers addressing, cabling, and simple diagnostics. Ideal if you need to prove networking basics before committing to CCNA.",
  "domains": [
   [
    "Standards and concepts",
    17
   ],
   [
    "Addressing and subnet formats",
    17
   ],
   [
    "Endpoints and media types",
    17
   ],
   [
    "Infrastructure",
    17
   ],
   [
    "Diagnosing problems",
    16
   ],
   [
    "Security",
    16
   ]
  ],
  "plan": [
   "Week 1: TCP/IP, IPv4 and IPv6 addressing.",
   "Week 2: Cabling, Wi-Fi, switches and routers.",
   "Week 3: ping, traceroute, ipconfig, common faults, then practice."
  ]
 },
 {
  "id": "ccst-it",
  "vendor": "Cisco",
  "name": "CCST IT Support",
  "code": "100-140",
  "level": "Entry",
  "role": "Help desk and site tech",
  "launched": "2023-07-01",
  "retire": null,
  "retireNote": "Current. Cisco kept the CCST name and codes in its 2026 refresh.",
  "cost": "$125 (delivered by Certiport)",
  "format": "About 40-50 questions, 50 minutes.",
  "official": "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/entry/ccst-it-support/index.html",
  "objectives": "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/entry/ccst-it-support/index.html",
  "why": "A quick, inexpensive credential that mirrors a school help desk day: tickets, Windows apps, connectivity, basic security.",
  "domains": [
   [
    "IT support job tasks and responsibilities",
    17
   ],
   [
    "Hardware",
    17
   ],
   [
    "Connectivity and networking",
    17
   ],
   [
    "Windows OS and applications",
    17
   ],
   [
    "Security",
    16
   ],
   [
    "Troubleshooting",
    16
   ]
  ],
  "plan": [
   "Week 1: Ticketing, escalation, documentation habits.",
   "Week 2: Hardware, peripherals, connectivity.",
   "Week 3: Windows tools, accounts, security basics, then practice."
  ]
 },
 {
  "id": "netplus",
  "vendor": "CompTIA",
  "name": "Network+",
  "code": "N10-009",
  "level": "Associate",
  "role": "Network support and junior admin",
  "launched": "2024-06-20",
  "retire": null,
  "retireNote": "Not announced. Estimated around late 2027 based on the 3-year cycle.",
  "cost": "$369",
  "format": "Up to 90 questions, 90 minutes. Pass: 720 of 900.",
  "official": "https://www.comptia.org/en-us/certifications/network/",
  "objectives": "https://www.comptia.org/en-us/certifications/network/",
  "why": "Covers VLANs, DHCP, DNS, PoE, switching and Wi-Fi. This is the vocabulary you need to work tickets with the district network team.",
  "domains": [
   [
    "Networking concepts",
    23
   ],
   [
    "Network implementation",
    20
   ],
   [
    "Network operations",
    19
   ],
   [
    "Network security",
    14
   ],
   [
    "Network troubleshooting",
    24
   ]
  ],
  "plan": [
   "Week 1: OSI model, encapsulation, IPv4 subnetting until it is automatic.",
   "Week 2: Switching, VLANs, trunking, STP, PoE for APs and phones.",
   "Week 3: Routing basics, DHCP, DNS, NAT, VPN.",
   "Week 4: Wireless, security, troubleshooting tools, practice exams."
  ],
  "path": "netplus"
 },
 {
  "id": "secplus",
  "vendor": "CompTIA",
  "name": "Security+",
  "code": "SY0-801 (V8). SY0-701 available until June 11, 2027",
  "level": "Associate",
  "role": "Security-aware admin",
  "watch": "SY0-801 is live",
  "launched": "2026-11-17",
  "retire": null,
  "retireNote": "SY0-801 launched November 17, 2026. SY0-701 stays available in English until June 11, 2027 and earns the same certification, so pick one version and study its objectives.",
  "cost": "$404",
  "format": "Up to 90 questions, 90 minutes. Multiple choice and performance-based. Pass: 750 of 900.",
  "official": "https://www.comptia.org/en-us/certifications/security/",
  "objectives": "https://www.comptia.org/en-us/certifications/security/v8/",
  "why": "Districts are frequent ransomware targets and often need Security+ for sysadmin postings. It also satisfies DoD 8140 baselines if you ever move to public sector roles.",
  "domains": [
   [
    "General security concepts",
    16
   ],
   [
    "Threats, vulnerabilities, and attacks",
    24
   ],
   [
    "Security architecture",
    19
   ],
   [
    "Security operations",
    27
   ],
   [
    "Security program management and oversight",
    14
   ]
  ],
  "plan": [
   "Week 1-2: Concepts, CIA, zero trust, cryptography basics.",
   "Week 3: Threat actors, social engineering, malware, vulnerability management.",
   "Week 4-5: Architecture and operations: hardening, logging, IR, identity.",
   "Week 6: Governance, risk, policy, then practice exams."
  ],
  "domainsOld": [
   [
    "General security concepts",
    12
   ],
   [
    "Threats, vulnerabilities, mitigations",
    22
   ],
   [
    "Security architecture",
    18
   ],
   [
    "Security operations",
    28
   ],
   [
    "Security program management",
    20
   ]
  ]
 },
 {
  "id": "aplus",
  "vendor": "CompTIA",
  "name": "A+",
  "code": "220-1201 / 220-1202 (V15)",
  "level": "Entry",
  "role": "Help desk and field tech",
  "launched": "2025-03-25",
  "retire": null,
  "retireNote": "Not announced. CompTIA usually retires a version about 3 years after launch, so expect roughly late 2028.",
  "cost": "$265 per exam (two exams)",
  "format": "Up to 90 questions, 90 minutes each. Pass: 675 (Core 1), 700 (Core 2). Includes performance-based items.",
  "official": "https://www.comptia.org/en-us/certifications/a/",
  "objectives": "https://www.comptia.org/en-us/certifications/a/core-1-and-2-v15/",
  "why": "The baseline for school site techs. Core 2 maps almost directly to daily work: Windows settings, user accounts, malware cleanup, printers, documentation, and change control.",
  "domains": [
   [
    "Core 1: Mobile devices",
    13
   ],
   [
    "Core 1: Networking",
    23
   ],
   [
    "Core 1: Hardware",
    25
   ],
   [
    "Core 1: Virtualization and cloud",
    11
   ],
   [
    "Core 1: Hardware and network troubleshooting",
    28
   ],
   [
    "Core 2: Operating systems",
    28
   ],
   [
    "Core 2: Security",
    28
   ],
   [
    "Core 2: Software troubleshooting",
    23
   ],
   [
    "Core 2: Operational procedures",
    21
   ]
  ],
  "plan": [
   "Week 1-2: Core 1 hardware, networking basics, Wi-Fi standards, cables.",
   "Week 3: Core 1 troubleshooting methodology; practice daily.",
   "Week 4-5: Core 2 Windows 11 tools, control panel vs Settings, command line.",
   "Week 6: Core 2 security and malware removal steps, then full practice exams."
  ]
 },
 {
  "id": "serverplus",
  "vendor": "CompTIA",
  "name": "Server+",
  "code": "SK0-005",
  "level": "Associate",
  "role": "Server and virtualization admin",
  "launched": "2021-05-18",
  "retire": null,
  "retireNote": "Server+ does not expire and this version has no announced retirement, but it is older than other CompTIA exams. Check for a V6 announcement before you book.",
  "cost": "$369",
  "format": "Up to 90 questions, 90 minutes. Pass: 750 of 900.",
  "official": "https://www.comptia.org/en-us/certifications/server/",
  "objectives": "https://www.comptia.org/en-us/certifications/server/",
  "why": "Useful if you touch the site server closet: RAID, backups, Hyper-V hosts, UPS, and disaster recovery for the building.",
  "domains": [
   [
    "Server hardware installation and management",
    18
   ],
   [
    "Server administration",
    30
   ],
   [
    "Security and disaster recovery",
    24
   ],
   [
    "Troubleshooting",
    28
   ]
  ],
  "plan": [
   "Week 1: Hardware, RAID levels, storage, power and cooling.",
   "Week 2: Server roles, virtualization, scripting, licensing.",
   "Week 3: Backup types, DR, physical and logical security.",
   "Week 4: Troubleshooting scenarios and practice exams."
  ]
 },
 {
  "id": "az-802",
  "vendor": "Microsoft",
  "name": "Windows Server Administrator Associate",
  "code": "AZ-802",
  "level": "Associate",
  "role": "Active Directory and Windows Server admin",
  "launched": "2026-08-01",
  "retire": null,
  "retireNote": "One exam, Administering Windows Server, replaces AZ-800 and AZ-801. Domain weights below are the ranges in the official study guide.",
  "cost": "$165",
  "format": "About 40-60 questions, 120 minutes. Pass: 700 of 1000.",
  "official": "https://learn.microsoft.com/en-us/credentials/certifications/windows-server-hybrid-administrator/",
  "objectives": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-802",
  "why": "This is the Active Directory cert: domain controllers, OUs, Group Policy, DNS, DHCP, file shares, Hyper-V, backup and hybrid identity. It is the heart of district sysadmin work.",
  "domains": [
   [
    "Deploy and manage AD DS",
    23
   ],
   [
    "Manage Windows Server instances and workloads in a hybrid environment",
    13
   ],
   [
    "Manage virtual machines",
    13
   ],
   [
    "Implement and manage an on-premises and hybrid networking infrastructure",
    13
   ],
   [
    "Manage storage and file services",
    18
   ],
   [
    "Secure Windows Server infrastructure",
    13
   ],
   [
    "Monitor and troubleshoot Windows Server environments",
    18
   ]
  ],
  "plan": [
   "Weeks 1-3: AD DS: domain controllers, sites, OUs, users and groups, Group Policy processing.",
   "Weeks 4-5: Networking: DNS zones and forwarders, DHCP scopes and failover, IPAM.",
   "Weeks 6-7: Hyper-V, Azure VMs, storage, file shares, permissions, Azure Files.",
   "Weeks 8-9: Hybrid management: Windows Admin Center, Azure Arc, remoting.",
   "Weeks 10-11: Security and troubleshooting: hardening, LAPS, Defender, event logs, replication, then practice exams."
  ],
  "path": "az802",
  "ranges": [
   "20-25%",
   "10-15%",
   "10-15%",
   "10-15%",
   "15-20%",
   "10-15%",
   "15-20%"
  ]
 },
 {
  "id": "md-102",
  "vendor": "Microsoft",
  "name": "Endpoint Administrator Associate",
  "code": "MD-102",
  "level": "Associate",
  "role": "Windows 11 deployment and device management",
  "launched": "2023-05-02",
  "retire": null,
  "retireNote": "Microsoft updated the skills measured on October 27, 2026 and added a fifth area on automation, monitoring and reporting. Re-download the study guide before you book.",
  "cost": "$165",
  "format": "40-60 questions, about 100 minutes. Pass: 700 of 1000.",
  "official": "https://learn.microsoft.com/en-us/credentials/certifications/modern-desktop/",
  "objectives": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/md-102",
  "why": "The single most relevant Microsoft cert for school device work: Autopilot and Autopilot device preparation, Intune policies, Windows Update rings, Entra join vs hybrid join, app deployment, and compliance.",
  "domains": [
   [
    "Prepare infrastructure for devices",
    23
   ],
   [
    "Manage and maintain devices",
    28
   ],
   [
    "Protect devices",
    18
   ],
   [
    "Manage and secure applications",
    18
   ],
   [
    "Optimize endpoint operations by using automation, monitoring, and reporting",
    13
   ]
  ],
  "plan": [
   "Weeks 1-2: Prepare infrastructure: Entra join and hybrid join, enrollment, groups, roles, compliance and Conditional Access.",
   "Weeks 3-4: Manage and maintain: Autopilot, device preparation, configuration profiles, update rings, remote actions.",
   "Week 5: Protect: BitLocker, Defender, Windows LAPS, security baselines, endpoint security policies.",
   "Week 6: Applications: Win32 packaging, Store apps, app protection, then automation with Graph, monitoring and reporting."
  ],
  "path": "md102",
  "ranges": [
   "20-25%",
   "25-30%",
   "15-20%",
   "15-20%",
   "about 10-15% (not yet confirmed)"
  ]
 },
 {
  "id": "az-900",
  "vendor": "Microsoft",
  "name": "Azure Fundamentals",
  "code": "AZ-900",
  "level": "Fundamentals",
  "role": "Everyone",
  "launched": "2018-10-01",
  "retire": null,
  "retireNote": "Current. Updated January 14, 2026 to add AI content. Fundamentals certs do not expire.",
  "cost": "$99",
  "format": "40-60 questions, 45 minutes. Pass: 700 of 1000.",
  "official": "https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/",
  "objectives": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-900",
  "why": "Districts run Entra ID, Intune and often Azure backup or virtual desktops. AZ-900 gives you the vocabulary before MD-102 or AZ-104.",
  "domains": [
   [
    "Cloud concepts",
    28
   ],
   [
    "Azure architecture and services",
    38
   ],
   [
    "Azure management and governance",
    34
   ]
  ],
  "plan": [
   "Week 1: Cloud models, shared responsibility, regions, resource groups.",
   "Week 2: Compute, storage, networking, identity services.",
   "Week 3: Cost management, governance, monitoring, practice exams."
  ]
 },
 {
  "id": "az-104",
  "vendor": "Microsoft",
  "name": "Azure Administrator Associate",
  "code": "AZ-104",
  "level": "Associate",
  "role": "Cloud administrator",
  "launched": "2020-04-02",
  "retire": null,
  "retireNote": "Current and unchanged by the 2026 retirements.",
  "cost": "$165",
  "format": "40-60 questions, about 100 minutes. Pass: 700 of 1000.",
  "official": "https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/",
  "objectives": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104",
  "why": "If the district hosts servers, backups or Azure Virtual Desktop in Azure, this is the admin cert.",
  "domains": [
   [
    "Manage Azure identities and governance",
    22
   ],
   [
    "Implement and manage storage",
    18
   ],
   [
    "Deploy and manage compute",
    22
   ],
   [
    "Implement and manage virtual networking",
    18
   ],
   [
    "Monitor and maintain resources",
    12
   ]
  ],
  "plan": [
   "Month 1: Entra ID, RBAC, policy, subscriptions, storage accounts.",
   "Month 2: VMs, scale sets, app services, containers, VNets, NSGs, DNS.",
   "Month 3: Backup, Monitor, Log Analytics, practice exams."
  ]
 },
 {
  "id": "sc-900",
  "vendor": "Microsoft",
  "name": "Security, Compliance and Identity Fundamentals",
  "code": "SC-900",
  "level": "Fundamentals",
  "role": "Everyone",
  "launched": "2021-03-31",
  "retire": null,
  "retireNote": "Current. Fundamentals certs do not expire.",
  "cost": "$99",
  "format": "40-60 questions, 45 minutes. Pass: 700 of 1000.",
  "official": "https://learn.microsoft.com/en-us/credentials/certifications/security-compliance-and-identity-fundamentals/",
  "objectives": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-900",
  "why": "Entra ID, Conditional Access, Defender and Purview explained at the level a site tech needs when students or staff hit MFA and access problems.",
  "domains": [
   [
    "Security, compliance and identity concepts",
    12
   ],
   [
    "Microsoft Entra capabilities",
    28
   ],
   [
    "Microsoft security solutions",
    38
   ],
   [
    "Microsoft compliance solutions",
    22
   ]
  ],
  "plan": [
   "Week 1: Zero trust, identity concepts, Entra ID objects.",
   "Week 2: Authentication, Conditional Access, Defender family.",
   "Week 3: Purview, compliance, practice exams."
  ]
 },
 {
  "id": "sc-300",
  "vendor": "Microsoft",
  "name": "Identity and Access Administrator Associate",
  "code": "SC-300",
  "level": "Associate",
  "role": "Entra ID and hybrid identity",
  "launched": "2021-03-31",
  "retire": null,
  "retireNote": "Current.",
  "cost": "$165",
  "format": "40-60 questions, about 100 minutes. Pass: 700 of 1000.",
  "official": "https://learn.microsoft.com/en-us/credentials/certifications/identity-and-access-administrator/",
  "objectives": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-300",
  "why": "Districts sync on-prem AD to Entra ID with Entra Connect or Cloud Sync. SC-300 covers that sync, Conditional Access, MFA, SSO for apps like Clever and Google, and access reviews.",
  "domains": [
   [
    "Implement and manage user identities",
    22
   ],
   [
    "Implement authentication and access management",
    28
   ],
   [
    "Plan and implement workload identities and apps",
    18
   ],
   [
    "Plan and implement identity governance",
    22
   ]
  ],
  "plan": [
   "Week 1-2: Entra Connect and Cloud Sync, users, groups, licensing.",
   "Week 3-4: MFA, passwordless, Conditional Access, Identity Protection.",
   "Week 5: Enterprise apps, SSO (SAML), app registrations.",
   "Week 6: Entitlement management, access reviews, PIM, practice exams."
  ]
 },
 {
  "id": "clf",
  "vendor": "AWS",
  "name": "Cloud Practitioner",
  "code": "CLF-C02",
  "level": "Foundational",
  "role": "Anyone touching cloud",
  "launched": "2023-09-19",
  "retire": null,
  "retireNote": "Current. Only some non-English language editions retire at the end of 2026.",
  "cost": "$100",
  "format": "65 questions, 90 minutes. Pass: 700 of 1000.",
  "official": "https://aws.amazon.com/certification/certified-cloud-practitioner/",
  "objectives": "https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html",
  "why": "Many district apps and SIS vendors host on AWS. Knowing regions, IAM, S3 and the shared responsibility model helps with vendor conversations and data privacy reviews.",
  "domains": [
   [
    "Cloud concepts",
    24
   ],
   [
    "Security and compliance",
    30
   ],
   [
    "Cloud technology and services",
    34
   ],
   [
    "Billing, pricing and support",
    12
   ]
  ],
  "plan": [
   "Week 1: Cloud concepts, global infrastructure, shared responsibility.",
   "Week 2: IAM, security services, compliance programs.",
   "Week 3: Core services (EC2, S3, RDS, Lambda, VPC).",
   "Week 4: Pricing, support plans, practice exams."
  ]
 },
 {
  "id": "saa",
  "vendor": "AWS",
  "name": "Solutions Architect Associate",
  "code": "SAA-C03",
  "level": "Associate",
  "role": "Cloud architect or admin",
  "launched": "2022-08-30",
  "retire": null,
  "retireNote": "Current. No retirement announced despite recurring rumors.",
  "cost": "$150",
  "format": "65 questions, 130 minutes. Pass: 720 of 1000.",
  "official": "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
  "objectives": "https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html",
  "why": "The most requested AWS cert. Useful if the district moves backups, DR, or web services to AWS.",
  "domains": [
   [
    "Design secure architectures",
    30
   ],
   [
    "Design resilient architectures",
    26
   ],
   [
    "Design high-performing architectures",
    24
   ],
   [
    "Design cost-optimized architectures",
    20
   ]
  ],
  "plan": [
   "Month 1: IAM, VPC, EC2, EBS, S3 in depth.",
   "Month 2: Databases, load balancing, autoscaling, Route 53, CloudFront.",
   "Month 3: Resilience patterns, cost tools, practice exams."
  ]
 },
 {
  "id": "soa",
  "vendor": "AWS",
  "name": "CloudOps Engineer Associate",
  "code": "SOA-C03",
  "level": "Associate",
  "role": "Cloud operations and sysadmin",
  "launched": "2025-09-30",
  "retire": null,
  "retireNote": "Replaced SysOps Administrator SOA-C02 on September 29, 2025. No lab section anymore.",
  "cost": "$150",
  "format": "65 questions, 130 minutes. Pass: 720 of 1000.",
  "official": "https://aws.amazon.com/certification/certified-cloudops-engineer-associate/",
  "objectives": "https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html",
  "why": "The closest AWS cert to sysadmin work: monitoring, patching with Systems Manager, backups, IAM and networking.",
  "domains": [
   [
    "Monitoring, logging, analysis, remediation and performance",
    22
   ],
   [
    "Reliability and business continuity",
    22
   ],
   [
    "Deployment, provisioning and automation",
    22
   ],
   [
    "Security and compliance",
    16
   ],
   [
    "Networking and content delivery",
    18
   ]
  ],
  "plan": [
   "Month 1: CloudWatch, CloudTrail, Systems Manager, EventBridge.",
   "Month 2: Backups, multi-AZ, autoscaling, CloudFormation.",
   "Month 3: IAM policies, KMS, VPC troubleshooting, practice exams."
  ]
 },
 {
  "id": "gws-assoc",
  "vendor": "Google",
  "name": "Associate Google Workspace Administrator",
  "code": "Associate",
  "level": "Associate",
  "role": "Google Workspace admin (district email, Drive, Chromebooks)",
  "launched": "2025-01-28",
  "retire": null,
  "retireNote": "Current. It replaced the Professional Google Workspace Administrator exam, which retired December 31, 2024.",
  "cost": "$125",
  "format": "About 50-60 questions, 2 hours.",
  "official": "https://cloud.google.com/learn/certification/associate-google-workspace-administrator",
  "objectives": "https://cloud.google.com/learn/certification/guides/associate-google-workspace-administrator",
  "why": "Many school districts run Google Workspace for mail, calendar and collaboration, and students sign in to Chromebooks with district accounts. This cert covers OUs, Chrome policies, Gmail routing, DLP and troubleshooting.",
  "domains": [
   [
    "Object management (users, groups, OUs)",
    20
   ],
   [
    "Service configuration (Gmail, Drive, Meet, Chrome)",
    25
   ],
   [
    "Troubleshooting",
    20
   ],
   [
    "Data access and authentication",
    20
   ],
   [
    "Security and compliance",
    15
   ]
  ],
  "plan": [
   "Week 1: Admin console, OUs, users, groups, bulk actions.",
   "Week 2: Gmail routing and compliance, Drive sharing, Meet.",
   "Week 3: Chrome and Chromebook policies, SSO, 2-Step Verification.",
   "Week 4: Reports, audit logs, troubleshooting, practice exams."
  ]
 },
 {
  "id": "itil4",
  "vendor": "PeopleCert",
  "name": "ITIL 4 Foundation",
  "code": "ITIL 4 Foundation",
  "level": "Foundational",
  "role": "Help desk and service management",
  "launched": "2019-02-28",
  "retire": "2027-12-31",
  "retireNote": "PeopleCert plans to sunset ITIL 4 Foundation on December 31, 2027 and has introduced ITIL Foundation (Version 5) as the new exam. If you are starting fresh, check whether your training provider has moved to Version 5.",
  "cost": "About $600 including the required official course or exam bundle",
  "format": "40 questions, 60 minutes. Pass: 26 of 40 (65%).",
  "official": "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
  "objectives": "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
  "why": "The language of ticket queues: incidents, requests, problems, changes, SLAs. Helps when the district formalizes a service desk.",
  "domains": [
   [
    "Key concepts of service management",
    20
   ],
   [
    "Guiding principles",
    15
   ],
   [
    "Four dimensions",
    10
   ],
   [
    "Service value system and chain",
    20
   ],
   [
    "Practices (incident, problem, change, service desk)",
    35
   ]
  ],
  "plan": [
   "Week 1: Concepts, value, guiding principles.",
   "Week 2: Service value chain and the 15 practices, then practice exams."
  ]
 }
];
window.CL.data.omitted = [{"code": "MS-900", "why": "Retired March 31, 2026. No direct replacement; AB-900 covers Copilot administration."}, {"code": "MS-102", "why": "Retires November 30, 2026. Too close to book and study for."}, {"code": "AZ-800 / AZ-801", "why": "Retired September 30, 2026. Replaced by AZ-802."}, {"code": "AI-900", "why": "Retired June 30, 2026."}, {"code": "AZ-500", "why": "Retired August 31, 2026."}, {"code": "220-1101 / 220-1102", "why": "A+ V14 retired September 25, 2025."}, {"code": "N10-008", "why": "Network+ retired December 20, 2024."}, {"code": "SOA-C02", "why": "SysOps Administrator retired September 29, 2025. Replaced by CloudOps SOA-C03."}, {"code": "Professional Google Workspace Administrator", "why": "Retired December 31, 2024. Replaced by the Associate exam."}];
