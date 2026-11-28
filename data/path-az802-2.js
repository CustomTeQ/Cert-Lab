/* AZ-802 part 2: networking, storage, security, monitoring and troubleshooting lessons, more cards, and exam questions. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D4 = "Implement and manage an on-premises and hybrid networking infrastructure", D5 = "Manage storage and file services", D6 = "Secure Windows Server infrastructure", D7 = "Monitor and troubleshoot Windows Server environments";
  const D1 = "Deploy and manage AD DS", D2 = "Manage Windows Server instances and workloads in a hybrid environment", D3 = "Manage virtual machines";
  const p = CL.data.paths.find((x) => x.id === "az802");
  const dc = (o) => (L) => { const r = K.dcAndClient(L, o); r.devices = ["DC01", "PC1"]; return r; };
  const fileServer = (files) => (L) => { const r = K.dcAndClient(L, { pcExtra: { domain: "lab.local" }, ad: { computers: [{ name: "PC1", path: "Workstations" }] } }); K.server(L, "FS01", 250, 300, { ip: "10.0.0.12", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, { domain: "lab.local", files: Object.assign({ "d:\\": "dir", "d:\\shares": "dir" }, files || {}) }); K.link(L, "SW1", G("1/0/3"), "FS01"); L.dev("DC01").cfg.roles.dns.zones["lab.local"].records.push({ name: "fs01", type: "A", data: "10.0.0.12" }); r.start = "FS01"; r.devices = ["FS01", "PC1"]; return r; };
  Object.assign(p.lessons, {
    "az-dns": { title: "DNS Server: zones, forwarding and policies", mins: 9, domain: D4, body: `
## Zone types
| Type | Holds | Notes |
| --- | --- | --- |
| Primary | The writable copy | File-based or Active Directory integrated |
| Secondary | A read-only copy via zone transfer | For DNS servers outside AD |
| Stub | Only the NS, SOA and glue records of another zone | Keeps the list of the other zone's servers current |
| Active Directory integrated | Stored in AD, replicated with it | Multi-master, secure dynamic updates; scope: forest, domain or a custom partition |

## Where unknown names go
| Mechanism | Sends |
| --- | --- |
| Forwarders | Every query the server cannot answer, to a set of upstream resolvers |
| Conditional forwarders | Queries for one domain (a partner district) to that domain's servers |
| Root hints | Iterative resolution from the root when nothing else applies |

## Housekeeping and features
- **Aging and scavenging** remove stale dynamic records. Both the zone and a server must have it on; defaults are 7 day no-refresh and 7 day refresh intervals.
- **DNS policies** answer differently by client subnet, time of day or interface: split-brain DNS and geo-location answers without separate servers.
- **DNSSEC** signs zones so clients can validate answers.
- In Azure, the **DNS Private Resolver** lets on-premises servers resolve Azure private zones and the reverse, through inbound and outbound endpoints.

[[try:condfwd]]
`, tries: { condfwd: { goal: "The partner district's domain is partner.lab with DNS at 10.9.0.5. Create a forest-wide conditional forwarder for it on DC01 and confirm it.", devices: dc(), check: (c) => ((c.dev("DC01").cfg.roles.dns.conditional || {})["partner.lab"] || []).includes(K.p("10.9.0.5")) && K.ran(c, /Get-DnsServerZone/i, "DC01"), hint: "{{Add-DnsServerConditionalForwarderZone -Name partner.lab -MasterServers 10.9.0.5 -ReplicationScope Forest}}, then {{Get-DnsServerZone}}.", solution: ["Add-DnsServerConditionalForwarderZone -Name partner.lab -MasterServers 10.9.0.5 -ReplicationScope Forest", "Get-DnsServerZone"] } },
      quiz: [
        { q: "Queries for partner.lab only should go to the partner's DNS servers. What do you configure?", c: ["A forwarder", "A conditional forwarder", "Root hints", "A secondary zone of the root"], a: 1, why: "Conditional forwarders target one namespace." },
        { q: "Stale A records from old laptops pile up in the zone. What removes them automatically?", c: ["DNSSEC", "Aging and scavenging", "A stub zone", "Zone transfers"], a: 1, why: "Scavenging deletes dynamic records whose timestamps have aged past the intervals." }
      ] },
    "az-dhcp": { title: "DHCP Server: failover, policies and IPAM", mins: 8, domain: D4, body: `
## Basics in a domain
An AD-joined Windows DHCP server must be **authorized** ({{Add-DhcpServerInDC}}) before it hands out leases. Options set at the server level are defaults; scope, policy and reservation options override them in that order.

## Failover
| Mode | Behavior | Use |
| --- | --- | --- |
| Load balance | Both servers answer, splitting clients (50/50 by default) | Two servers in the same site |
| Hot standby | The partner waits and takes over when the active one is down | A hub server backing up branches |

Key settings: **maximum client lead time (MCLT)**, one hour by default, limits how far one partner may extend a lease beyond what the other knows; a **shared secret** authenticates the partners; **state switchover interval** decides when a partner assumes the other is down.

~~~
Add-DhcpServerv4Failover -Name DC01-DHCP02 -PartnerServer dhcp02.lab.local -ScopeId 10.0.0.0 -LoadBalancePercent 50 -SharedSecret "use-a-long-secret"
~~~

## Policies and IPAM
**DHCP policies** hand out different options or ranges by vendor class, MAC prefix or user class, such as a separate range for Chromebooks. **IP Address Management (IPAM)** discovers DHCP and DNS servers through Group Policy provisioning and tracks address use across them.

[[try:failover]]
`, tries: { failover: { goal: "DC01 serves the Staff scope 10.0.0.0. Configure load balance failover with DHCP02 (dhcp02.lab.local) at 50 percent.", devices: (L) => { const r = dc({ dc: { dhcp: { authorized: true, scopes: [{ name: "Staff", start: "10.0.0.100", end: "10.0.0.200", mask: "255.255.255.0", router: "10.0.0.1", dns: ["10.0.0.5"] }] } } })(L); K.server(L, "DHCP02", 250, 300, { ip: "10.0.0.6", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, { domain: "lab.local", dhcp: { authorized: true, scopes: [] } }); K.link(L, "SW1", G("1/0/3"), "DHCP02"); L.dev("DC01").cfg.roles.dns.zones["lab.local"].records.push({ name: "dhcp02", type: "A", data: "10.0.0.6" }); r.devices = ["DC01", "DHCP02"]; return r; }, check: (c) => { const f = c.dev("DC01").cfg.roles.dhcp.failover; return !!f && /dhcp02/i.test(f.partner) && (f.scopes || []).includes("10.0.0.0") && f.mode === "LoadBalance" && !!c.dev("DHCP02").cfg.roles.dhcp.scopes["10.0.0.0"]; }, hint: "{{Add-DhcpServerv4Failover -Name DC01-DHCP02 -PartnerServer dhcp02.lab.local -ScopeId 10.0.0.0 -LoadBalancePercent 50 -SharedSecret \"Lab-Secret-2026\"}}", solution: ["Add-DhcpServerv4Failover -Name DC01-DHCP02 -PartnerServer dhcp02.lab.local -ScopeId 10.0.0.0 -LoadBalancePercent 50 -SharedSecret \"Lab-Secret-2026\"", "Get-DhcpServerv4Failover", "(DHCP02) Get-DhcpServerv4Scope"] } },
      quiz: [
        { q: "A hub server should take over a branch's leases only if the branch server fails. Which mode?", c: ["Load balance", "Hot standby", "Split scope", "Superscope"], a: 1, why: "Hot standby keeps the partner passive until failover." },
        { q: "What must happen before a domain-joined Windows DHCP server issues leases?", c: ["It must be authorized in AD", "It must hold the PDC emulator role", "It must be a global catalog", "It needs IPAM"], a: 0, why: "Authorization prevents rogue Windows DHCP servers in the domain." }
      ] },
    "az-hybrid-net": { title: "Hybrid networking with Azure", mins: 8, domain: D4, body: `
## Connecting a site to Azure
| Option | What it is | Fits |
| --- | --- | --- |
| Site-to-site VPN | IPsec tunnel from your firewall or a Windows RRAS server to an Azure **VPN gateway** | Most districts; minutes to set up |
| Point-to-site VPN | Individual devices to the VPN gateway | Admins and small teams |
| Azure Network Adapter | A point-to-site connection set up from Windows Admin Center for one server | Quick server-to-Azure links |
| ExpressRoute | A private circuit through a provider, not over the internet | Predictable latency and high bandwidth |
| Azure Relay | Exposes a service through an outbound connection, no inbound firewall rules | One application, not a whole network |

The pieces of a site-to-site VPN: a **virtual network gateway** in Azure, a **local network gateway** that describes your site (public IP and address ranges), and a **connection** with a shared key.

## Name resolution across the link
Point Azure VMs at your DCs (or DCs in Azure) for AD names, and use conditional forwarders plus the **Azure DNS Private Resolver** so each side can resolve the other's private zones.

## On-premises remote access roles
- **Routing and Remote Access (RRAS):** VPN server, NAT and LAN routing on Windows Server.
- **Network Policy Server (NPS):** Microsoft's RADIUS server for VPN, Wi-Fi and switch 802.1X authentication.
- **Network security groups** in Azure filter traffic to subnets and VM network cards; **Azure Firewall** centralizes it.

!exam: ExpressRoute does not traverse the public internet. VPN gateways do, encrypted with IPsec.
`, quiz: [
        { q: "Which Azure object describes your on-premises site's public IP and address ranges?", c: ["Virtual network gateway", "Local network gateway", "Network security group", "Route table"], a: 1, why: "The local network gateway represents your side of the tunnel." },
        { q: "Which Windows Server role acts as a RADIUS server for 802.1X?", c: ["RRAS", "NPS", "IPAM", "DFS"], a: 1, why: "Network Policy Server is Microsoft's RADIUS implementation." }
      ] },
    "az-shares": { title: "File shares and permissions", mins: 9, domain: D5, body: `
## Two layers of permissions
| Layer | Applies to | Levels |
| --- | --- | --- |
| Share permissions | Access over the network only | Read, Change, Full Control |
| NTFS permissions | Network and local access | Read, Read and execute, Modify, Full control, and more |

Over the network, the **more restrictive** of the two wins. The common practice: set share permissions broad (Authenticated Users: Change, Administrators: Full) and control access precisely in NTFS.

**Access-based enumeration (ABE)** hides folders a user cannot open, so students do not see the staff folders.

## icacls in one minute
~~~
icacls D:\\Shares\\Science                                   # show the ACL
icacls D:\\Shares\\Science /inheritance:d                    # copy inherited entries, then stop inheriting
icacls D:\\Shares\\Science /remove "BUILTIN\\Users"          # remove a broad entry
icacls D:\\Shares\\Science /grant "LAB\\DL-Science-Modify:(OI)(CI)M"   # modify for the group, inherited by files and folders
~~~
(OI) is object inherit (files), (CI) is container inherit (folders), M is modify, RX is read and execute, F is full control.

## SMB features worth knowing
- **SMB 3.1.1** encryption per share or server-wide, and signing to block relay attacks.
- **SMB over QUIC** gives remote users secure file access over UDP 443 without a VPN.
- **SMB compression** speeds up large copies over slow links.
- **Continuously available** shares on a failover cluster survive node failures.

[[try:share]]
`, tries: { share: { goal: "On FS01, create D:\\Shares\\Science, give LAB\\DL-Science-Modify Modify rights in NTFS (inherited), and share it as Science with access-based enumeration.", devices: fileServer(), check: (c) => { const C = c.dev("FS01").cfg; const sh = C.shares.science; const acl = (C.acls || {})["d:\\shares\\science"]; return !!sh && sh.abe && !!acl && acl.aces.some((x) => /dl-science-modify:\(oi\)\(ci\)\(?m\)?/i.test(x)); }, hint: "{{New-Item -Path D:\\Shares\\Science -ItemType Directory}}, {{icacls D:\\Shares\\Science /grant \"LAB\\DL-Science-Modify:(OI)(CI)M\"}}, then {{New-SmbShare -Name Science -Path D:\\Shares\\Science -ChangeAccess \"LAB\\Domain Users\" -FolderEnumerationMode AccessBased}}.", solution: ["New-Item -Path D:\\Shares\\Science -ItemType Directory", "icacls D:\\Shares\\Science /grant \"LAB\\DL-Science-Modify:(OI)(CI)M\"", "New-SmbShare -Name Science -Path D:\\Shares\\Science -ChangeAccess \"LAB\\Domain Users\" -FolderEnumerationMode AccessBased", "(PC1) Test-Path \\\\FS01\\Science"] } },
      quiz: [
        { q: "Share permission is Read; NTFS permission is Modify. What does the user get over the network?", c: ["Modify", "Read", "Full control", "No access"], a: 1, why: "Across the network the more restrictive of the two applies." },
        { q: "Which feature hides folders that a user has no permission to open?", c: ["SMB signing", "Access-based enumeration", "Offline files", "DFS referrals"], a: 1, why: "ABE filters the listing by the user's permissions." }
      ] },
    "az-fsrm-dfs": { title: "FSRM, DFS Namespaces and DFS Replication", mins: 8, domain: D5, body: `
## File Server Resource Manager (FSRM)
Install with {{Install-WindowsFeature FS-Resource-Manager -IncludeManagementTools}}.

| Feature | Does |
| --- | --- |
| Quotas | **Hard** quotas stop writes at the limit; **soft** quotas only notify. Templates and auto-apply quotas cover every new subfolder |
| File screens | **Active** screens block file types (videos in the student share); **passive** screens only log |
| Storage reports | Large files, duplicates, files by owner |
| Classification | Tags files by content or location for policies and expiration |

## DFS Namespaces
One path ({{\\\\lab.local\\Files\\Science}}) that points at folder targets on any server. **Domain-based** namespaces are stored in AD and survive a server failure; clients get **referrals** to the closest target by site.

## DFS Replication
Keeps folder targets in sync with differential compression (only changed blocks travel). Set the **staging quota** large enough for the biggest files. DFS Replication is not for files constantly open by several writers, such as databases or PST files.

!work: Moving a share to a new server is painless when users already map the DFS path: add the new target, let it replicate, then remove the old one. No logon scripts to edit.

[[try:quota]]
`, tries: { quota: { goal: "Install FSRM on FS01 and put a 2 GB hard quota on D:\\Shares\\Students.", devices: fileServer({ "d:\\shares\\students": "dir" }), check: (c) => { const C = c.dev("FS01").cfg; return C.features.has("FS-Resource-Manager") && !!(C.quotas || {})["d:\\shares\\students"]; }, hint: "{{Install-WindowsFeature FS-Resource-Manager -IncludeManagementTools}}, then {{New-FsrmQuota -Path D:\\Shares\\Students -Size 2GB}}.", solution: ["Install-WindowsFeature FS-Resource-Manager -IncludeManagementTools", "New-FsrmQuota -Path D:\\Shares\\Students -Size 2GB", "Get-FsrmQuota"] } },
      quiz: [
        { q: "Students fill the share with videos. Which FSRM feature stops .mp4 files from being saved?", c: ["Soft quota", "Active file screen", "Passive file screen", "Storage report"], a: 1, why: "Active screens block the listed file groups." },
        { q: "Why use a domain-based DFS namespace instead of mapping drives to a server name?", c: ["It encrypts files", "The path stays the same when servers change, and clients get the closest target", "It replaces backups", "It removes NTFS permissions"], a: 1, why: "The namespace decouples the path from the server." }
      ] },
    "az-storage": { title: "Storage Spaces, deduplication and Azure File Sync", mins: 9, domain: D5, body: `
## Storage Spaces resiliency
| Layout | Survives | Capacity efficiency |
| --- | --- | --- |
| Simple | Nothing | 100 percent |
| Two-way mirror | One disk | 50 percent |
| Three-way mirror | Two disks | 33 percent |
| Parity | One disk (dual parity: two) | Better, but slower writes |

**Storage Spaces Direct** pools the local disks of 2 to 16 clustered servers (Datacenter edition) into shared, resilient storage for Hyper-V and file servers.

## Other storage features
| Feature | Use |
| --- | --- |
| Data deduplication | Removes duplicate chunks; great for file shares, VDI and backup targets. Windows Server 2025 adds deduplication and compression for ReFS |
| Storage Replica | Block-level replication between servers or clusters, synchronous (no data loss, short distance) or asynchronous |
| Storage Migration Service | Inventories an old file server, copies data and identities, then cuts over |
| iSCSI Target Server | Presents block storage over the network |

## Azure File Sync
Turns a Windows file server into a cache of an Azure file share.

| Piece | Role |
| --- | --- |
| Storage Sync Service | The Azure resource that coordinates sync |
| Sync group | One cloud endpoint (the Azure file share) plus server endpoints |
| Server endpoint | A path on a registered server running the sync agent |
| Cloud tiering | Keeps hot files local; cold files become pointers recalled on access, by volume free space and date policies |

!exam: Cloud tiering is set per server endpoint, and it never applies to the system volume.
`, quiz: [
        { q: "Which Storage Spaces layout survives two simultaneous disk failures?", c: ["Simple", "Two-way mirror", "Three-way mirror", "Single parity"], a: 2, why: "Three copies of the data tolerate two losses." },
        { q: "In Azure File Sync, what keeps frequently used files local and turns rarely used files into pointers?", c: ["Deduplication", "Cloud tiering", "Storage Replica", "DFS Replication"], a: 1, why: "Cloud tiering uses volume free space and date policies." }
      ] },
    "az-privileged": { title: "Protect privileged accounts", mins: 9, domain: D6, body: `
## Tier your admins
| Tier | Controls | Rule |
| --- | --- | --- |
| Tier 0 | Domain controllers, AD, identity systems | Tier 0 accounts log on only to tier 0 systems |
| Tier 1 | Member servers and applications | Separate server admin accounts |
| Tier 2 | Workstations and devices | Help desk accounts; never domain admin |

Use **separate admin accounts** (adm-mchen) and **privileged access workstations** for tier 0 work. Your everyday account reads email; your admin account never does.

## Built-in protections
| Feature | Effect |
| --- | --- |
| Protected Users group | No NTLM, no weak Kerberos encryption, no delegation, no cached credentials, 4 hour ticket lifetime |
| Authentication policies and silos | Restrict where privileged accounts can sign in |
| Credential Guard | Isolates secrets in virtualization-based security; on by default on eligible Windows Server 2025 machines |
| Just Enough Administration (JEA) | Remote PowerShell endpoints that allow only specific commands, run as a temporary virtual account and logged |

## JEA in three files
1. A **role capability** file ({{.psrc}}) lists allowed cmdlets, such as {{Restart-Service -Name Spooler}}.
2. A **session configuration** file ({{.pssc}}) maps AD groups to roles.
3. {{Register-PSSessionConfiguration -Name PrintAdmins -Path .\\PrintAdmins.pssc}}, then users connect with {{Enter-PSSession -ComputerName PS01 -ConfigurationName PrintAdmins}}.

[[try:protected]]
`, tries: { protected: { goal: "adm-mchen is a domain admin account. Add it to Protected Users, then list the members of Domain Admins to review who else has tier 0 rights.", devices: dc({ ad: { users: [{ name: "Maya Chen", sam: "mchen", path: "Staff" }, { name: "Maya Chen (admin)", sam: "adm-mchen", path: "Staff", groups: ["Domain Admins"] }] } }), check: (c) => c.dev("DC01").cfg.roles.ad.groups["protected users"].members.has("adm-mchen") && K.ran(c, /Get-ADGroupMember\s+"?Domain Admins/i, "DC01"), hint: "{{Add-ADGroupMember -Identity \"Protected Users\" -Members adm-mchen}}, then {{Get-ADGroupMember \"Domain Admins\"}}.", solution: ["Add-ADGroupMember -Identity \"Protected Users\" -Members adm-mchen", "Get-ADGroupMember \"Domain Admins\""] } },
      quiz: [
        { q: "Which group blocks NTLM and credential caching for its members?", c: ["Domain Admins", "Protected Users", "Account Operators", "Remote Management Users"], a: 1, why: "Protected Users enforces those restrictions on supported systems." },
        { q: "Help desk staff should restart the print spooler on print servers and do nothing else. Which feature?", c: ["Credential Guard", "Just Enough Administration", "Protected Users", "LAPS"], a: 1, why: "JEA endpoints expose only the allowed commands." }
      ] },
    "az-laps": { title: "Windows LAPS", mins: 7, domain: D6, body: `
Every PC built from one image shares one local administrator password, so one leak opens every machine. **Windows LAPS** (built into Windows) gives each device a random local admin password, rotates it, and backs it up to AD or Microsoft Entra ID.

## Setting it up for AD
| Step | Command or setting |
| --- | --- |
| 1. Extend the schema (once per forest) | {{Update-LapsADSchema}} |
| 2. Let computers in an OU write their own password | {{Set-LapsADComputerSelfPermission -Identity "OU=Workstations,DC=lab,DC=local"}} |
| 3. Policy: back up to AD, complexity, length, age | GPO: Computer Configuration, Administrative Templates, System, LAPS (BackupDirectory = 2 for AD) |
| 4. Apply | {{gpupdate /force}} and {{Invoke-LapsPolicyProcessing}} on the device |
| 5. Read a password (authorized admins only) | {{Get-LapsADPassword -Identity PC1 -AsPlainText}} |

## Good habits
- Encrypt passwords in AD (needs the Windows Server 2016 domain functional level) and limit who can decrypt them.
- After using a password, rotate it: {{Reset-LapsPassword}} on the device, or let the post-authentication action do it.
- Directory Services Restore Mode passwords on DCs can be managed by LAPS too.
- Legacy Microsoft LAPS is deprecated; migrate to Windows LAPS.

[[try:laps]]
`, tries: { laps: { goal: "Prepare AD for Windows LAPS: extend the schema and let computers in the Workstations OU update their own passwords.", devices: dc(), check: (c) => { const ad = c.dev("DC01").cfg.roles.ad; return !!ad.lapsSchema && !!ad.lapsOus && [...ad.lapsOus].some((x) => /^OU=Workstations,/i.test(x)); }, hint: "{{Update-LapsADSchema}}, then {{Set-LapsADComputerSelfPermission -Identity \"OU=Workstations,DC=lab,DC=local\"}}.", solution: ["Update-LapsADSchema", "Set-LapsADComputerSelfPermission -Identity \"OU=Workstations,DC=lab,DC=local\""] } },
      quiz: [{ q: "Which cmdlet lets devices in an OU write their own LAPS password to AD?", c: ["Update-LapsADSchema", "Set-LapsADComputerSelfPermission", "Get-LapsADPassword", "Invoke-GPUpdate"], a: 1, why: "It grants the computers permission on their own password attributes." }] },
    "az-harden": { title: "Harden servers: firewall, Defender, BitLocker and baselines", mins: 9, domain: D6, body: `
## Windows Defender Firewall
Three profiles (Domain, Private, Public). Inbound is blocked unless a rule allows it. Scope rules tightly: a port **and** the remote addresses that need it.

~~~
New-NetFirewallRule -DisplayName "SQL from staff servers" -Direction Inbound -Protocol TCP -LocalPort 1433 -RemoteAddress 10.0.20.0/24 -Action Allow
~~~

**Connection security rules** add IPsec authentication or encryption between servers. Manage rules centrally with Group Policy.

## Microsoft Defender
Defender Antivirus is built in ({{Get-MpComputerStatus}}). **Defender for Servers**, enabled through Defender for Cloud and Azure Arc, adds endpoint detection and response plus vulnerability assessment.

## BitLocker on servers
Install the feature ({{Install-WindowsFeature BitLocker -IncludeAllSubFeature -Restart}}), protect data volumes, and back up recovery keys to AD. **Network Unlock** lets servers boot unattended on the trusted network.

## Baselines and protocols
- Apply Microsoft **security baselines** (Security Compliance Toolkit, or OSConfig on Windows Server 2025) and audit drift.
- Disable SMBv1, require **SMB signing**, enable SMB encryption for sensitive shares.
- Turn on advanced audit policy for logons, account management and policy changes, and forward the logs.

[[try:fw]]

!exam: A firewall rule without a remote address scope allows the whole world on that port. Expect questions that hinge on scoping.
`, tries: { fw: { goal: "On DC01 (playing a database server), allow inbound TCP 1433 only from 10.0.20.0/24, then check Defender Antivirus is running.", devices: dc(), check: (c) => (c.dev("DC01").cfg.firewall.allow || []).some((x) => x.proto === "tcp" && x.port === 1433) && K.ran(c, /Get-MpComputerStatus/i, "DC01"), hint: "{{New-NetFirewallRule -DisplayName \"SQL from staff servers\" -Direction Inbound -Protocol TCP -LocalPort 1433 -RemoteAddress 10.0.20.0/24 -Action Allow}}, then {{Get-MpComputerStatus}}.", solution: ["New-NetFirewallRule -DisplayName \"SQL from staff servers\" -Direction Inbound -Protocol TCP -LocalPort 1433 -RemoteAddress 10.0.20.0/24 -Action Allow", "Get-MpComputerStatus"] } },
      quiz: [
        { q: "Which feature lets BitLocker-protected servers boot without a PIN when they are on the trusted network?", c: ["Network Unlock", "Credential Guard", "Secure Boot", "JEA"], a: 0, why: "Network Unlock releases the key through a WDS-based service on the corporate network." },
        { q: "What adds endpoint detection and response to on-premises servers through Azure Arc?", c: ["Windows Server Backup", "Microsoft Defender for Servers", "WSUS", "DFS"], a: 1, why: "Defender for Servers is enabled through Defender for Cloud." }
      ] },
    "az-monitor": { title: "Monitor: Event Viewer, Performance Monitor and Azure Monitor", mins: 9, domain: D7, body: `
## Event logs that matter
| Log | Look here for |
| --- | --- |
| System | Service failures, unexpected shutdowns, driver issues |
| Application | Application errors |
| Security | Logons and account changes (audit policy decides what is recorded) |
| Directory Service, DNS Server, DFS Replication | Role-specific health on DCs and file servers |

| Event ID | Meaning |
| --- | --- |
| 4624 and 4625 | Successful and failed logon |
| 4740 | Account locked out (on the PDC emulator, with the caller computer name) |
| 4767 | Account unlocked |
| 1074 | Shutdown or restart started by a user or process |
| 41 | Kernel-Power: the system rebooted without shutting down cleanly |
| 5719 | Netlogon could not reach a domain controller |

**Event forwarding** (subscriptions) collects events from many servers onto one collector.

## Performance counters
| Resource | Counter | Worry when |
| --- | --- | --- |
| Processor | % Processor Time | Sustained above about 85 percent |
| Memory | Available MBytes | Persistently low, with high Pages/sec |
| Disk | Avg. Disk sec/Read and Write | Consistently above about 20 milliseconds |
| Network | Bytes Total/sec | Near the link speed |

Use a **data collector set** to record a baseline. [Resource Monitor](#tool-resmon) shows which process owns the disk or network traffic right now.

## Azure Monitor
The **Azure Monitor Agent** (on Azure VMs and Arc-enabled servers) sends events and counters to a Log Analytics workspace, configured by **data collection rules**. Query with KQL, alert on conditions, and use VM insights for dependency maps.

[[try:events]]
`, tries: { events: { goal: "Ava Brooks keeps getting locked out. On DC01, read the Security log and find which computer is sending the bad passwords.", devices: dc({ dc: { events: [{ log: "Security", id: 4740, level: "Information", time: "11/27/2026 7:41:52 AM", msg: "A user account was locked out. Account Name: abrooks. Caller Computer Name: PC1" }, { log: "Security", id: 4625, level: "Information", time: "11/27/2026 7:41:50 AM", msg: "An account failed to log on. Account Name: abrooks. Workstation Name: PC1" }, { log: "System", id: 7036, level: "Information", time: "11/27/2026 6:02:11 AM", msg: "The Windows Update service entered the running state." }] } }), check: (c) => K.ran(c, /Get-WinEvent\b.*Security|Get-EventLog\b.*Security/i, "DC01"), hint: "{{Get-WinEvent -LogName Security -MaxEvents 20}}. Event 4740 names the caller computer. In real life, check for a phone or a mapped drive with an old password on that computer.", solution: ["Get-WinEvent -LogName Security -MaxEvents 20"] } },
      quiz: [
        { q: "Which event ID records an account lockout, including the computer that caused it?", c: ["4624", "4740", "1074", "41"], a: 1, why: "4740 is logged on the DC that processed the lockout, normally the PDC emulator." },
        { q: "What configures which logs and counters the Azure Monitor Agent collects?", c: ["A data collection rule", "A WSUS group", "A GPO WMI filter", "A storage report"], a: 0, why: "Data collection rules define sources and destinations for the agent." }
      ] },
    "az-ad-troubleshoot": { title: "Troubleshoot AD: DNS, replication, time and trust", mins: 9, domain: D7, body: `
Most Active Directory problems are one of four things.

| Symptom | Likely cause | Tools |
| --- | --- | --- |
| Domain not found, Group Policy cannot read SYSVOL | Client DNS points at the wrong server, or SRV records missing | {{nltest /dsgetdc:lab.local}}, {{Resolve-DnsName -Type SRV}}, {{ipconfig /registerdns}} on the DC |
| Objects differ between DCs | Replication failing | {{repadmin /replsummary}}, {{repadmin /showrepl}}, {{dcdiag}} |
| Logons and Group Policy fail with authentication errors | Clock off by more than 5 minutes (the Kerberos default) | {{w32tm /query /status}}, {{w32tm /stripchart /computer:dc01}}, {{w32tm /resync}} |
| "The trust relationship between this workstation and the primary domain failed" | Broken computer account secure channel | {{Test-ComputerSecureChannel -Repair}}, {{nltest /sc_verify:lab.local}} |

## Time hierarchy
Members sync from DCs, DCs from the PDC emulator of the domain, and the forest root PDC emulator from a reliable external source. Configure only that one server manually.

## Order of operations
1. Can the client reach a DC and resolve the domain? (DNS)
2. Do the clocks agree? (time)
3. Does the computer account trust work? (secure channel)
4. Do DCs agree with each other? (replication)

[[try:trust]]

!work: A reimaged laptop restored from an old image is the classic broken secure channel. Repair it instead of rejoining the domain, which creates duplicate computer objects and loses group memberships.
`, tries: { trust: { goal: "PC1's Group Policy fails with a trust relationship error. Confirm the secure channel is broken, repair it, and refresh policy.", devices: dc({ pcExtra: { domain: "lab.local", secureChannel: false }, ad: { computers: [{ name: "PC1", path: "Workstations" }] } }), check: (c) => c.dev("PC1").cfg.secureChannel === true && K.ran(c, /gpupdate/i, "PC1") && K.ran(c, /Test-ComputerSecureChannel/i, "PC1"), hint: "On PC1: {{gpupdate /force}} to see the error, {{Test-ComputerSecureChannel}} returns False, then {{Test-ComputerSecureChannel -Repair -Credential LAB\\Administrator}} and {{gpupdate /force}} again.", solution: ["(PC1) gpupdate /force", "Test-ComputerSecureChannel", "Test-ComputerSecureChannel -Repair -Credential LAB\\Administrator", "gpupdate /force"] } },
      quiz: [
        { q: "Logons fail with Kerberos errors; the client clock is 9 minutes behind the DC. What is the default maximum tolerance?", c: ["1 minute", "5 minutes", "15 minutes", "1 hour"], a: 1, why: "Kerberos allows 5 minutes of skew by default." },
        { q: "Which command shows a quick replication health summary for all DCs?", c: ["repadmin /replsummary", "gpresult /r", "w32tm /resync", "ipconfig /flushdns"], a: 0, why: "It lists the largest replication deltas and failures per DC." }
      ] },
    "az-recovery": { title: "Backup, recovery and boot troubleshooting", mins: 9, domain: D7, body: `
## Back up the right things
| Tool | Covers |
| --- | --- |
| Windows Server Backup ({{wbadmin}}) | Volumes, bare metal and **system state** (AD database, SYSVOL, registry, boot files) |
| Azure Backup with the MARS agent | Files, folders and system state straight to a Recovery Services vault |
| Microsoft Azure Backup Server (MABS) | Application-aware backups of Hyper-V, SQL Server, Exchange and more |
| Azure Site Recovery | Replicates whole servers to Azure and fails over (with test failovers that touch nothing) |

## Restoring Active Directory
| Situation | Method |
| --- | --- |
| One deleted user or group | **AD Recycle Bin** ({{Restore-ADObject}}) |
| A DC died, others are healthy | Rebuild it, or a **non-authoritative** restore: it catches up from the other DCs |
| Objects deleted everywhere, no Recycle Bin | **Authoritative** restore of those objects from a system state backup with {{ntdsutil}}, booted into DSRM |

## When a server will not boot
- **Windows Recovery Environment:** Startup Repair, System Restore, command prompt ({{bcdedit}}, {{bootrec}}), uninstall the last update.
- **Safe Mode** loads minimal drivers to undo a bad driver or service.
- In Azure: **boot diagnostics** shows a screenshot of the console, the **serial console** gives a command prompt, and **Run Command** executes scripts without network logon.

[[try:restore]]
`, tries: { restore: { goal: "Nora Vance's account was deleted yesterday by mistake. The Recycle Bin is on. Find her among deleted objects and restore her.", devices: dc({ ad: { recycleBin: true, deleted: [{ name: "Nora Vance", sam: "nvance", path: "Staff", groups: ["Domain Users"] }] } }), check: (c) => !!c.dev("DC01").cfg.roles.ad.users.nvance, hint: "{{Get-ADObject -Filter 'isDeleted -eq $true' -IncludeDeletedObjects}}, then pipe her object to {{Restore-ADObject}}.", solution: ["Get-ADObject -Filter 'isDeleted -eq $true' -IncludeDeletedObjects", "Get-ADObject -Filter 'samAccountName -eq \"nvance\"' -IncludeDeletedObjects | Restore-ADObject", "Get-ADUser nvance"] } },
      quiz: [
        { q: "Every copy of an OU was deleted and the Recycle Bin is off. Which restore brings it back so other DCs do not delete it again?", c: ["Non-authoritative restore", "Authoritative restore of that OU", "System Restore", "A Hyper-V checkpoint"], a: 1, why: "Marking the objects authoritative makes the restored version win replication." },
        { q: "Which Azure feature lets you test a disaster recovery failover without touching production?", c: ["Azure Backup instant restore", "Azure Site Recovery test failover", "Azure File Sync", "Update Manager"], a: 1, why: "Test failover runs replicas in an isolated network." }
      ] }
  });
  p.cards.push(
    ["Conditional forwarder", "Sends queries for one domain to that domain's DNS servers.", D4], ["AD-integrated zone", "Stored in AD; multi-master with secure dynamic updates.", D4],
    ["Scavenging defaults", "7 day no-refresh and 7 day refresh intervals; zone and server must both enable it.", D4], ["DNS policies", "Different answers by client subnet, time or interface (split-brain, geo).", D4],
    ["DHCP failover modes", "Load balance (both active) and hot standby.", D4], ["MCLT default", "1 hour.", D4], ["Authorize a DHCP server", "Add-DhcpServerInDC", D4],
    ["Local network gateway", "Azure's description of your site: public IP and address ranges.", D4], ["NPS", "Network Policy Server: Microsoft's RADIUS server.", D4], ["ExpressRoute", "Private circuit to Azure, not over the internet.", D4],
    ["Share versus NTFS permissions", "Over the network the more restrictive wins.", D5], ["(OI)(CI)M in icacls", "Modify, inherited by files and folders.", D5], ["Access-based enumeration", "Hides folders users cannot open.", D5],
    ["SMB over QUIC", "SMB over UDP 443 with TLS 1.3, no VPN needed.", D5], ["Hard versus soft quota", "Hard blocks writes; soft only notifies.", D5], ["Active versus passive file screen", "Active blocks; passive logs.", D5],
    ["Domain-based DFS namespace", "Stored in AD; survives a namespace server failure.", D5], ["Three-way mirror", "Survives two disk failures, 33 percent efficiency.", D5], ["Storage Spaces Direct", "2 to 16 clustered nodes, Datacenter edition.", D5],
    ["Azure File Sync pieces", "Storage Sync Service, sync group, cloud endpoint, server endpoint.", D5], ["Cloud tiering policies", "Volume free space and date.", D5],
    ["Tier 0", "DCs, AD and identity systems.", D6], ["Protected Users", "No NTLM, no delegation, no cached credentials, 4 hour tickets.", D6], ["JEA files", ".psrc role capability and .pssc session configuration.", D6],
    ["Windows LAPS setup order", "Update-LapsADSchema, Set-LapsADComputerSelfPermission, GPO, gpupdate.", D6], ["Read a LAPS password", "Get-LapsADPassword -Identity PC1 -AsPlainText", D6],
    ["Firewall rule scoping", "Port plus remote address range.", D6], ["BitLocker Network Unlock", "Unattended boot on the trusted network.", D6],
    ["Event 4740", "Account locked out, with caller computer.", D7], ["Event 41", "Kernel-Power: unclean reboot.", D7], ["Event 1074", "Restart or shutdown started by a user or process.", D7],
    ["Data collection rule", "Tells the Azure Monitor Agent what to collect and where to send it.", D7], ["Kerberos clock tolerance", "5 minutes.", D7], ["Repair a broken secure channel", "Test-ComputerSecureChannel -Repair", D7],
    ["Replication health", "repadmin /replsummary and dcdiag.", D7], ["System state includes", "AD database, SYSVOL, registry, boot files.", D7], ["Authoritative restore", "ntdsutil in DSRM; restored objects win replication.", D7]
  );
  CL.addQuestions([
    { id: "az10", obj: "1.1b", difficulty: 2, scenario: true, cert: "az-802", domain: D1, q: "You promote a server as an additional DC in a branch office with poor physical security. Which parameter do you add to Install-ADDSDomainController?", c: ["-InstallDns", "-ReadOnlyReplica", "-NoGlobalCatalog", "-Force"], a: 1, why: "-ReadOnlyReplica makes it an RODC." },
    { id: "az11", obj: "1.3a", difficulty: 1, scenario: false, cert: "az-802", domain: D1, q: "Which group scope should receive NTFS permissions under AGDLP?", c: ["Global", "Universal", "Domain local", "Local computer group"], a: 2, why: "Domain local groups are for resource permissions." },
    { id: "az12", obj: "1.4a", difficulty: 2, scenario: false, cert: "az-802", domain: D1, q: "A GPO linked to the domain is Enforced, and the Students OU blocks inheritance. Does the GPO apply to students?", c: ["No, Block Inheritance wins", "Yes, Enforced links are not blocked", "Only if loopback is on", "Only to computers"], a: 1, why: "Enforced links pass through Block Inheritance." },
    { id: "az13", obj: "6.2a", difficulty: 2, scenario: true, cert: "az-802", domain: "Secure Windows Server infrastructure", q: "Admins need 15 character passwords while everyone else keeps 10. What do you create?", c: ["A second GPO linked to the Admins OU", "A fine-grained password policy applied to the admins group", "A new domain", "A WMI filter"], a: 1, why: "PSOs are the only way to vary domain account password rules." },
    { id: "az14", obj: "1.1d", difficulty: 2, scenario: false, cert: "az-802", domain: D1, q: "Which FSMO role must be online to extend the schema for Windows LAPS?", c: ["PDC emulator", "Schema master", "RID master", "Infrastructure master"], a: 1, why: "Only the schema master writes schema changes." },
    { id: "az15", obj: "L-identity", difficulty: 1, scenario: false, cert: "az-802", domain: D1, q: "Which sync option runs its engine in the cloud and supports several lightweight agents for high availability?", c: ["Microsoft Entra Connect Sync", "Microsoft Entra Cloud Sync", "AD FS", "DirSync"], a: 1, why: "Cloud Sync uses provisioning agents; Connect Sync uses one active server." },
    { id: "az20", obj: "2.2d", difficulty: 2, scenario: true, cert: "az-802", domain: D2, q: "You must patch 40 on-premises servers and 15 Azure VMs on one schedule without deploying WSUS. What do you use?", c: ["Azure Update Manager with the on-premises servers Arc-enabled", "Group Policy only", "Cluster-Aware Updating", "Windows Server Backup"], a: 0, why: "Update Manager manages Azure VMs and Arc-enabled servers together." },
    { id: "az21", obj: "2.1b", difficulty: 1, scenario: false, cert: "az-802", domain: D2, q: "Which command fans a script out to several servers at once?", c: ["Enter-PSSession", "Invoke-Command -ComputerName FS01,FS02", "Test-NetConnection", "winrm quickconfig"], a: 1, why: "Invoke-Command runs the script block on every listed computer in parallel." },
    { id: "az22", obj: "2.2a", difficulty: 2, scenario: false, cert: "az-802", domain: D2, q: "What does the Azure Connected Machine agent require from the network?", c: ["Inbound RDP", "Outbound HTTPS to Azure", "A public IP on the server", "ExpressRoute"], a: 1, why: "Arc onboarding is outbound only." },
    { id: "az30", obj: "3.1", difficulty: 2, scenario: false, cert: "az-802", domain: D3, q: "A VM must run Windows 11. Which settings are required?", c: ["Generation 1 with dynamic memory", "Generation 2 with a key protector and virtual TPM", "Any generation with nested virtualization", "Generation 1 with Secure Boot"], a: 1, why: "Windows 11 needs UEFI Secure Boot and a TPM." },
    { id: "az31", obj: "3.1h", difficulty: 1, scenario: false, cert: "az-802", domain: D3, q: "Which feature moves a running VM to another host with no downtime?", c: ["Hyper-V Replica", "Live migration", "Export and import", "Checkpoint"], a: 1, why: "Live migration moves memory and state while the VM runs." },
    { id: "az32", obj: "3.1j", difficulty: 1, scenario: false, cert: "az-802", domain: D3, q: "Which switch type isolates VMs from both the host and the physical network?", c: ["External", "Internal", "Private", "NAT"], a: 2, why: "Private switches connect only VMs to each other." },
    { id: "az40", obj: "4.2e", difficulty: 2, scenario: true, cert: "az-802", domain: D4, q: "Two DHCP servers in the same building should share the load for one scope. Which failover mode?", c: ["Hot standby", "Load balance", "Split scope", "Superscope"], a: 1, why: "Load balance mode has both servers answer clients." },
    { id: "az41", obj: "4.1e", difficulty: 1, scenario: false, cert: "az-802", domain: D4, q: "Which DNS feature answers with different records depending on the client's subnet?", c: ["Stub zone", "DNS policy", "Root hints", "Aging"], a: 1, why: "DNS policies can match on client subnet for split-brain or geo answers." },
    { id: "az42", obj: "4.1d", difficulty: 2, scenario: false, cert: "az-802", domain: D4, q: "Which Azure service lets on-premises DNS resolve names in Azure private DNS zones?", c: ["Azure DNS Private Resolver", "Azure Front Door", "Azure Bastion", "Azure Relay"], a: 0, why: "Its inbound endpoint gives on-premises servers a target for conditional forwarders." },
    { id: "az50", obj: "5.2a", difficulty: 2, scenario: true, cert: "az-802", domain: D5, q: "Users should not even see folders they cannot open on a file share. What do you enable?", c: ["SMB encryption", "Access-based enumeration", "Shadow copies", "Deduplication"], a: 1, why: "ABE hides inaccessible folders from the listing." },
    { id: "az51", obj: "5.1c", difficulty: 2, scenario: false, cert: "az-802", domain: D5, q: "Which feature keeps branch file servers small by leaving rarely used files only in Azure?", c: ["DFS Replication", "Azure File Sync cloud tiering", "Storage Replica", "FSRM classification"], a: 1, why: "Cloud tiering keeps pointers locally and recalls on access." },
    { id: "az52", obj: "5.3d", difficulty: 2, scenario: true, cert: "az-802", domain: D5, q: "You need block-level synchronous replication of a volume to a second server in the same campus. Which feature?", c: ["DFS Replication", "Storage Replica", "Azure File Sync", "Robocopy"], a: 1, why: "Storage Replica replicates blocks, synchronously or asynchronously." },
    { id: "az60", obj: "6.1g", difficulty: 2, scenario: true, cert: "az-802", domain: D6, q: "Every lab PC shares one local admin password. What fixes this at scale?", c: ["Protected Users", "Windows LAPS", "Credential Guard", "BitLocker"], a: 1, why: "Windows LAPS gives each device a unique rotating password." },
    { id: "az61", obj: "2.1b", difficulty: 2, scenario: false, cert: "az-802", domain: "Manage Windows Server instances and workloads in a hybrid environment", q: "Which feature limits remote PowerShell users to a short list of commands, running as a temporary virtual account?", c: ["JEA", "CredSSP", "WinRM HTTPS", "AppLocker"], a: 0, why: "Just Enough Administration endpoints do exactly this." },
    { id: "az62", obj: "6.2", difficulty: 2, scenario: true, cert: "az-802", domain: D6, q: "Domain admins sign in to student lab PCs to troubleshoot. Which model says this is wrong?", c: ["Least privilege only", "The tiered administration model", "AGDLP", "Zero trust networking"], a: 1, why: "Tier 0 credentials must never be exposed on tier 2 devices." },
    { id: "az70", obj: "7.2d", difficulty: 3, scenario: true, cert: "az-802", domain: D7, q: "A domain member shows Source: Local CMOS Clock and fails Kerberos authentication. What do you run after starting the Windows Time service?", c: ["gpupdate /force", "w32tm /resync", "ipconfig /renew", "repadmin /syncall"], a: 1, why: "Resync pulls time from the domain hierarchy." },
    { id: "az71", obj: "7.3a", difficulty: 2, scenario: false, cert: "az-802", domain: D7, q: "Which tool should you try first to restore a single deleted user when the Recycle Bin is enabled?", c: ["Authoritative restore", "Restore-ADObject", "Bare metal recovery", "Hyper-V checkpoint"], a: 1, why: "The Recycle Bin restores the object with attributes intact, no downtime." },
    { id: "az72", obj: "7.2", difficulty: 2, scenario: true, cert: "az-802", domain: D7, q: "An Azure VM does not respond to RDP after an update. Which tool shows its console screen?", c: ["Boot diagnostics", "Azure Advisor", "Cost Management", "Azure Policy"], a: 0, why: "Boot diagnostics captures a screenshot and serial log." }
  ]);
})();
