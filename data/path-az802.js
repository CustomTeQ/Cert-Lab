/* AZ-802 Administering Windows Server: hybrid Windows Server administration. Part 1: modules, plus lessons for AD DS, hybrid management and virtual machines. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D1 = "Deploy and manage AD DS", D2 = "Manage Windows Server instances and workloads in a hybrid environment", D3 = "Manage virtual machines";
  const D4 = "Implement and manage an on-premises and hybrid networking infrastructure", D5 = "Manage storage and file services", D6 = "Secure Windows Server infrastructure", D7 = "Monitor and troubleshoot Windows Server environments";
  const dc = (o) => (L) => { const r = K.dcAndClient(L, o); r.devices = ["DC01", "PC1"]; return r; };
  const joined = { pcExtra: { domain: "lab.local" }, ad: { computers: [{ name: "PC1", path: "Workstations" }] } };
  CL.addPath({
    id: "az802", cert: "az-802", short: "AZ-802", title: "AZ-802 Administering Windows Server", vendor: "Microsoft", color: "indigo", icon: "server", hours: 70,
    intro: "Windows Server the way districts actually run it: Active Directory, Group Policy, Hyper-V, file services and security on premises, with Azure Arc and Microsoft Entra reaching in from the cloud. The Console atlas tab shows where each task lives in the graphical tools.",
    exam: { minutes: 120, count: 50 },
    modules: [
      { id: "az-m1", title: "Active Directory Domain Services", domain: D1, summary: "Forests, domain controllers, objects, sites, Group Policy and hybrid identity.", items: ["az-ad-basics", "az-ad-deploy", "lab:az-lab-forest", "az-ad-objects", "az-ad-sites", "lab:az-lab-ou-groups", "az-gpo", "lab:az-lab-gpo", "az-ad-passwords", "az-hybrid-identity"] },
      { id: "az-m2", title: "Servers and workloads in a hybrid world", domain: D2, summary: "Remote administration, Server Core, Azure Arc and updates.", items: ["az-admin-tools", "az-server-core", "az-arc", "az-updates"] },
      { id: "az-m3", title: "Virtual machines", domain: D3, summary: "Hyper-V hosts and guests, VM security, Azure VMs and containers.", items: ["az-hyperv", "az-hyperv-ops", "az-vm-security", "lab:az-lab-hyperv", "az-azure-vms"] },
      { id: "az-m4", title: "Networking infrastructure", domain: D4, summary: "DNS, DHCP and hybrid connectivity.", items: ["az-dns", "az-dhcp", "lab:az-lab-dns-dhcp", "az-hybrid-net"] },
      { id: "az-m5", title: "Storage and file services", domain: D5, summary: "Shares and permissions, FSRM and DFS, Storage Spaces and Azure File Sync.", items: ["az-shares", "az-fsrm-dfs", "lab:az-lab-files", "az-storage"] },
      { id: "az-m6", title: "Security", domain: D6, summary: "Privileged accounts, Windows LAPS and server hardening.", items: ["az-privileged", "az-laps", "lab:az-lab-laps", "az-harden"] },
      { id: "az-m7", title: "Monitor and troubleshoot", domain: D7, summary: "Logs and counters, AD troubleshooting, backup and recovery.", items: ["az-monitor", "az-ad-troubleshoot", "lab:az-lab-trouble", "az-recovery"] }
    ],
    lessons: {
      "az-ad-basics": { title: "Active Directory building blocks", mins: 8, domain: D1, body: `
Active Directory Domain Services (AD DS) is a replicated database of users, computers and groups, plus the rules that decide who can do what.

| Piece | What it is |
| --- | --- |
| Forest | The security boundary. One schema, one configuration, one global catalog |
| Domain | A replication and administrative unit inside a forest, named with DNS (lab.local) |
| Organizational unit (OU) | A folder for objects. You **link Group Policy** and **delegate admin rights** here |
| Domain controller (DC) | A server holding a writable copy of the domain (a read-only DC holds a read-only copy) |
| Global catalog | A DC that also holds a partial copy of every domain, for forest-wide searches and logons |
| Site | A set of well-connected subnets. Controls which DC clients use and how replication flows |
| Trust | Lets users in one domain or forest use resources in another |

## DNS is not optional
Clients find domain controllers through DNS **SRV records** such as {{_ldap._tcp.dc._msdcs.lab.local}}. If a client points at the wrong DNS server, nothing AD-related works: no logon, no Group Policy, no domain join.

## Naming
Use a subdomain of a public domain you own, such as {{ad.northschools.org}}. Single-label names and made-up suffixes cause trouble with certificates and cloud sync.

## Functional levels
The domain and forest functional levels decide which features are available. Raise them only after every DC runs the newer version. Windows Server 2025 adds a new level of its own.

[[try:explore]]

!tip: The [AD Users and Computers](#tool-aduc) and [AD Sites and Services](#tool-sites) pages in the Console atlas show where these pieces live in the consoles.
`, tries: { explore: { goal: "On DC01, show the domain's DNS name, NetBIOS name and PDC emulator, then look up the SRV records clients use to find a domain controller.", devices: dc(), check: (c) => K.ran(c, /Get-ADDomain/i, "DC01") && K.ran(c, /Resolve-DnsName\s+_ldap\._tcp\.dc\._msdcs/i, "DC01"), hint: "{{Get-ADDomain | Format-List DNSRoot,NetBIOSName,PDCEmulator}}, then {{Resolve-DnsName _ldap._tcp.dc._msdcs.lab.local -Type SRV}}.", solution: ["Get-ADDomain | Format-List DNSRoot,NetBIOSName,PDCEmulator", "Resolve-DnsName _ldap._tcp.dc._msdcs.lab.local -Type SRV"] } },
      quiz: [
        { q: "Which Active Directory object is the security boundary?", c: ["Domain", "Organizational unit", "Forest", "Site"], a: 2, why: "Administrators of any domain can affect the whole forest, so the forest is the true security boundary." },
        { q: "A client cannot find a domain controller although it can ping one. What should you check first?", c: ["The client's DNS server setting", "The site link cost", "The forest functional level", "The global catalog"], a: 0, why: "Clients locate DCs through SRV records, so they must use a DNS server that hosts the AD zone." }
      ] },
      "az-ad-deploy": { title: "Deploy domain controllers", mins: 9, domain: D1, body: `
## The promotion sequence
1. Give the server a **static address** and point its DNS at an existing DC (or at itself for a brand new forest).
2. Install the role: {{Install-WindowsFeature AD-Domain-Services -IncludeManagementTools}}.
3. Promote it with the cmdlet that matches the job.

| Job | Cmdlet |
| --- | --- |
| New forest | {{Install-ADDSForest -DomainName lab.local -InstallDns}} |
| New child or tree domain | {{Install-ADDSDomain}} |
| Additional DC in an existing domain | {{Install-ADDSDomainController -DomainName lab.local -InstallDns}} |
| Read-only DC for a branch | {{Install-ADDSDomainController -ReadOnlyReplica -SiteName Annex}} |

You set a **Directory Services Restore Mode (DSRM)** password during promotion. It is the local administrator password for repairing the database offline, so store it in your password vault.

## Design rules
- At least **two DCs per domain**, ideally on different hosts and power.
- Prefer **Server Core** for DCs: smaller attack surface and fewer updates.
- Virtualized DCs are fine. Hyper-V and Azure expose a VM generation ID that protects against rollback when a snapshot is restored.
- For branch offices with weak physical security, use a **read-only DC (RODC)** and cache only the passwords that branch needs.
- **Install from media (IFM)** seeds a new DC from a backup when the link to the site is slow: {{ntdsutil "activate instance ntds" ifm "create sysvol full C:\\IFM" quit quit}}.
- A DC in Azure is a normal IaaS VM: give it a static private address, put its database on a data disk without write caching, and treat Azure as its own AD site.

[[try:promote]]
`, tries: { promote: { goal: "SRV01 is a fresh server with a static address. Install AD DS and promote it as the first domain controller of a new forest named north.lab, with DNS.", devices: (L) => { K.ios(L, "SW1", "switch", 250, 70); K.server(L, "SRV01", 250, 220, { ip: "10.0.0.10", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["127.0.0.1"] }); K.link(L, "SW1", G("1/0/1"), "SRV01"); return { start: "SRV01", devices: ["SRV01"] }; }, check: (c) => { const ad = c.dev("SRV01").cfg.roles.ad; return !!ad && ad.domain === "north.lab"; }, hint: "{{Install-WindowsFeature AD-Domain-Services -IncludeManagementTools}}, then {{Install-ADDSForest -DomainName north.lab -InstallDns}}. Enter a DSRM password twice and confirm with y.", solution: ["Install-WindowsFeature AD-Domain-Services -IncludeManagementTools", "Install-ADDSForest -DomainName north.lab -InstallDns", "Lab-Dsrm-2026!", "Lab-Dsrm-2026!", "y"] } },
      quiz: [
        { q: "Which cmdlet adds a second domain controller to an existing domain?", c: ["Install-ADDSForest", "Install-ADDSDomain", "Install-ADDSDomainController", "Add-Computer"], a: 2, why: "Install-ADDSDomainController promotes an additional DC, read-only with -ReadOnlyReplica." },
        { q: "A small branch has a closet without a lock. Which DC type fits?", c: ["A global catalog server", "A read-only domain controller", "A schema master", "A bridgehead server"], a: 1, why: "An RODC holds no writable copy and caches only the passwords you allow." }
      ] },
      "az-ad-objects": { title: "Users, groups and OUs at scale", mins: 9, domain: D1, body: `
## OU design
Build OUs around **how you manage things**, not the org chart: separate users, computers and servers so you can link different policies and delegate help desk rights cleanly.

## Group scopes
| Scope | Can contain | Can be used for permissions in | Typical use |
| --- | --- | --- | --- |
| Global | Accounts from its own domain | Any domain in the forest (and trusts) | Roles: "Science Teachers" |
| Domain local | Accounts and groups from any trusted domain | Its own domain only | Resource access: "Science share, modify" |
| Universal | Accounts and groups from any domain in the forest | Any domain in the forest | Forest-wide roles; stored in the global catalog |

**AGDLP:** Accounts go into Global groups, global groups go into Domain Local groups, domain local groups get Permissions. When a teacher joins, you touch one group, not every folder.

## PowerShell at scale
~~~
New-ADUser -Name "Cam Diaz" -SamAccountName cdiaz -Path "OU=Staff,DC=lab,DC=local" -AccountPassword (Read-Host -AsSecureString) -Enabled $true
New-ADGroup -Name G-Science-Staff -GroupScope Global -Path "OU=Staff,DC=lab,DC=local"
Add-ADGroupMember -Identity G-Science-Staff -Members cdiaz
Import-Csv .\\newstaff.csv | ForEach-Object { New-ADUser -Name $_.Name -SamAccountName $_.Sam -Path $_.OU }
~~~

## Delegation and service accounts
- Use the **Delegation of Control** wizard (or {{dsacls}}) to let the help desk reset passwords in the Students OU without making them admins.
- Run services as **group managed service accounts** (gMSA): AD rotates the password automatically. Windows Server 2025 adds **delegated managed service accounts** (dMSA) to replace old service accounts in place.

[[try:agdlp]]
`, tries: { agdlp: { goal: "Build AGDLP for the science share: a global group G-Science-Staff in the Staff OU containing Maya Chen (mchen), nested in a domain local group DL-Science-Modify.", devices: dc(), check: (c) => { const g = c.dev("DC01").cfg.roles.ad.groups; const gs = g["g-science-staff"], dl = g["dl-science-modify"]; return !!gs && !!dl && gs.scope === "Global" && dl.scope === "DomainLocal" && gs.members.has("mchen") && dl.members.has("g-science-staff"); }, hint: "{{New-ADGroup -Name G-Science-Staff -GroupScope Global -Path \"OU=Staff,DC=lab,DC=local\"}}, {{New-ADGroup -Name DL-Science-Modify -GroupScope DomainLocal}}, then two {{Add-ADGroupMember}} commands.", solution: ["New-ADGroup -Name G-Science-Staff -GroupScope Global -Path \"OU=Staff,DC=lab,DC=local\"", "New-ADGroup -Name DL-Science-Modify -GroupScope DomainLocal", "Add-ADGroupMember -Identity G-Science-Staff -Members mchen", "Add-ADGroupMember -Identity DL-Science-Modify -Members G-Science-Staff", "Get-ADGroupMember DL-Science-Modify"] } },
      quiz: [
        { q: "In AGDLP, which group receives the NTFS permission on the folder?", c: ["The global group", "The domain local group", "The universal group", "Each user account"], a: 1, why: "Domain local groups hold permissions; global groups hold people." },
        { q: "Which account type rotates its own password and can run a service on several servers?", c: ["A standard user with a long password", "A group managed service account", "The local SYSTEM account", "A disabled user"], a: 1, why: "gMSA passwords are managed by AD and retrievable only by allowed servers." }
      ] },
      "az-ad-sites": { title: "Sites, replication and operations masters", mins: 9, domain: D1, body: `
## Sites and subnets
A **site** tells AD which subnets are well connected. Clients use a DC in their own site, and replication between sites is scheduled and compressed.

| Setting | Default | Meaning |
| --- | --- | --- |
| Site link cost | 100 | Lower cost wins when there are several paths |
| Replication interval | 180 minutes | How often sites replicate over the link |
| Intrasite replication | About 15 seconds after a change | Change notification inside a site |

The **Knowledge Consistency Checker (KCC)** builds the replication topology for you. A **bridgehead** server handles a site's inter-site traffic. Every subnet must be mapped to a site, or clients may log on to a DC across the WAN.

## Operations masters (FSMO roles)
| Role | Scope | Does |
| --- | --- | --- |
| Schema master | Forest | The only DC that can change the schema |
| Domain naming master | Forest | Adds and removes domains |
| PDC emulator | Domain | Time source, password changes, lockouts, Group Policy editing target |
| RID master | Domain | Hands out pools of IDs for new objects |
| Infrastructure master | Domain | Updates references to objects in other domains |

Move a role with {{Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator}}. If the holder is gone for good, **seize** the role (add {{-Force}}) and never bring the old DC back online.

[[try:site]]

!exam: Lockouts and time problems point at the PDC emulator. Schema extensions need the schema master online.
`, tries: { site: { goal: "Create a site named Annex, map 10.2.0.0/16 to it, then show which DC holds each operations master role.", devices: dc(), check: (c) => { const s = c.dev("DC01").cfg.roles.ad.sites; return !!s.Annex && s.Annex.subnets.includes("10.2.0.0/16") && K.ran(c, /netdom\s+query\s+fsmo|Get-ADDomain|Get-ADForest/i, "DC01"); }, hint: "{{New-ADReplicationSite -Name Annex}}, {{New-ADReplicationSubnet -Name 10.2.0.0/16 -Site Annex}}, then {{netdom query fsmo}}.", solution: ["New-ADReplicationSite -Name Annex", "New-ADReplicationSubnet -Name 10.2.0.0/16 -Site Annex", "netdom query fsmo"] } },
      quiz: [
        { q: "Which operations master is the time source for the domain and processes account lockouts?", c: ["RID master", "PDC emulator", "Infrastructure master", "Schema master"], a: 1, why: "The PDC emulator sits at the top of the domain time hierarchy and handles lockouts and password changes urgently." },
        { q: "Users in a new building log on slowly to a DC in another city. The building's subnet was never added. What fixes it?", c: ["Raise the forest functional level", "Create the subnet and associate it with the building's site", "Seize the RID master", "Disable the KCC"], a: 1, why: "Without a subnet-to-site mapping the client cannot tell which DCs are local." }
      ] },
      "az-gpo": { title: "Group Policy: scope, precedence and troubleshooting", mins: 10, domain: D1, body: `
## Processing order
Local, then **Site**, then **Domain**, then **OU** (parent to child). Later wins, so the OU closest to the object has the last word. Within one container, link order 1 wins.

| Control | Effect |
| --- | --- |
| Enforced (on a link) | That GPO wins over lower links and ignores Block Inheritance |
| Block Inheritance (on an OU) | Stops GPOs from parent containers, except enforced ones |
| Security filtering | Only listed users, groups or computers apply the GPO (they need Read and Apply) |
| WMI filter | Applies only where a query is true, such as a Windows version |
| Loopback processing | Applies user settings based on the computer's OU (Merge or Replace). Classic for labs and kiosks |
| Item-level targeting | Preferences only: target single items by group, IP range and more |

**Policies** are enforced and removed when the GPO stops applying. **Preferences** are defaults users may change, and they stay behind.

## Tools
- {{gpupdate /force}} refreshes policy now. Computers refresh every 90 minutes with a random offset; DCs every 5 minutes.
- {{gpresult /r}} (or {{/h report.html}}) shows what applied and what was filtered out.
- The **central store** ({{\\\\lab.local\\SYSVOL\\lab.local\\Policies\\PolicyDefinitions}}) keeps administrative templates the same for every admin.
- [Group Policy Management](#tool-gpmc) in the Console atlas shows Group Policy Modeling and Results.

[[try:gpo]]
`, tries: { gpo: { goal: "Create a GPO named Staff Screen Lock that locks idle computers after 15 minutes (InactivityTimeoutSecs = 900), link it to the Workstations OU, then refresh PC1 and prove it applied.", devices: dc(joined), check: (c) => K.ran(c, /gpresult/i, "PC1") && (c.dev("PC1").cfg.gp.applied || []).some((g) => g.name === "Staff Screen Lock" && g.scope === "computer"), hint: "{{New-GPO -Name \"Staff Screen Lock\"}}, then {{Set-GPRegistryValue}} with key {{HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System}}, value InactivityTimeoutSecs, type DWord, value 900. Link with {{New-GPLink -Name \"Staff Screen Lock\" -Target \"OU=Workstations,DC=lab,DC=local\"}}. On PC1: {{gpupdate /force}} and {{gpresult /r /scope computer}}.", solution: ["New-GPO -Name \"Staff Screen Lock\"", "Set-GPRegistryValue -Name \"Staff Screen Lock\" -Key \"HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System\" -ValueName InactivityTimeoutSecs -Type DWord -Value 900", "New-GPLink -Name \"Staff Screen Lock\" -Target \"OU=Workstations,DC=lab,DC=local\"", "(PC1) gpupdate /force", "gpresult /r /scope computer"] } },
      quiz: [
        { q: "A GPO linked at the domain must apply even to an OU that blocks inheritance. What do you set?", c: ["Loopback processing", "Enforced on the domain link", "A WMI filter", "Link order 1 on the OU"], a: 1, why: "Enforced links pass through Block Inheritance and win conflicts." },
        { q: "Students should get locked-down user settings on lab computers, whoever logs on. Which feature?", c: ["Security filtering", "Loopback processing in Replace mode", "Block Inheritance", "Preferences"], a: 1, why: "Loopback applies user settings from the computer's OU." }
      ] },
      "az-ad-passwords": { title: "Password policies and the AD Recycle Bin", mins: 8, domain: D1, body: `
## One default, many exceptions
The password and lockout settings in a GPO linked to the **domain** (normally the Default Domain Policy) are the domain-wide default. Settings in GPOs linked to OUs do not change domain accounts.

**Fine-grained password policies** (password settings objects, PSOs) give different rules to specific users or **global groups**, such as 15 characters for admins.

| PSO setting | Example for admins |
| --- | --- |
| Precedence | 10 (lower number wins when several apply) |
| Minimum length | 15 |
| Lockout threshold | 5 attempts |
| History | 24 passwords |

Check what applies to someone with {{Get-ADUserResultantPasswordPolicy}}.

## The Recycle Bin
With the **AD Recycle Bin** enabled, a deleted user comes back with its group memberships and attributes intact.

~~~
Enable-ADOptionalFeature "Recycle Bin Feature" -Scope ForestOrConfigurationSet -Target lab.local
Get-ADObject -Filter 'isDeleted -eq $true' -IncludeDeletedObjects
Get-ADObject -Filter 'samAccountName -eq "nvance"' -IncludeDeletedObjects | Restore-ADObject
~~~

Enabling it is **irreversible** and needs the Windows Server 2008 R2 forest functional level or higher. Deleted objects stay restorable for the deleted object lifetime (180 days by default).

[[try:pso]]
`, tries: { pso: { goal: "Create a fine-grained password policy named AdminPSO (precedence 10, minimum length 15, lockout after 5 attempts) and apply it to Domain Admins.", devices: dc(), check: (c) => { const p = c.dev("DC01").cfg.roles.ad.fgpp.adminpso; return !!p && p.MinPasswordLength >= 15 && p.subjects.has("domain admins"); }, hint: "{{New-ADFineGrainedPasswordPolicy -Name AdminPSO -Precedence 10 -MinPasswordLength 15 -LockoutThreshold 5 -ComplexityEnabled $true}}, then {{Add-ADFineGrainedPasswordPolicySubject -Identity AdminPSO -Subjects \"Domain Admins\"}}.", solution: ["New-ADFineGrainedPasswordPolicy -Name AdminPSO -Precedence 10 -MinPasswordLength 15 -LockoutThreshold 5 -ComplexityEnabled $true", "Add-ADFineGrainedPasswordPolicySubject -Identity AdminPSO -Subjects \"Domain Admins\"", "Get-ADFineGrainedPasswordPolicy -Filter *"] } },
      quiz: [
        { q: "A GPO linked to the Staff OU sets a 14 character minimum. Staff domain accounts still need only 8. Why?", c: ["The GPO is not enforced", "Domain account password policy comes only from GPOs linked at the domain; use a PSO instead", "Loopback is off", "The PDC emulator is offline"], a: 1, why: "OU-linked password settings affect local accounts on computers in that OU, not domain accounts." },
        { q: "Which statement about the AD Recycle Bin is true?", c: ["It can be turned off later", "It restores objects with their attributes and group memberships", "It replaces backups of the database", "It needs a schema master in every site"], a: 1, why: "It keeps attributes during the deleted object lifetime. It is irreversible and does not replace backups." }
      ] },
      "az-hybrid-identity": { title: "Hybrid identity with Microsoft Entra", mins: 9, domain: D1, body: `
Hybrid identity means one account for on-premises resources and cloud apps, with Active Directory as the source of truth.

## Two sync engines
| | Microsoft Entra Connect Sync | Microsoft Entra Cloud Sync |
| --- | --- | --- |
| Where the engine runs | On a server you manage | In the cloud; you install lightweight agents |
| High availability | One active server, plus one in **staging mode** | Several agents at once |
| Best for | Complex topologies and advanced customization | Most new deployments, disconnected forests after mergers |

## Sign-in methods
| Method | How the password is checked | Notes |
| --- | --- | --- |
| Password hash sync (PHS) | Entra ID checks a hash of the hash | Simplest; enables leaked credential detection. The recommended default |
| Pass-through authentication (PTA) | Agents on premises check against AD | Passwords never leave; needs the agents healthy |
| Federation (AD FS) | Your federation servers issue tokens | Most moving parts; rarely needed now |

Seamless single sign-on lets domain-joined devices on the network sign in to cloud apps without typing a password.

## Before you sync
- Give every user a **routable UPN** that matches the email address (lpark@northschools.org, not lpark@lab.local).
- Clean up duplicate and invalid attributes (the IdFix tool helps).
- Scope sync to the OUs that hold real people and groups, not service accounts.
- Plan writeback: password writeback lets users reset cloud passwords that land back in AD.

[[try:upn]]
`, tries: { upn: { goal: "Before sync, list every user's UPN, then change Leo Park (lpark) to lpark@northschools.org so it matches his email.", devices: dc(), check: (c) => c.dev("DC01").cfg.roles.ad.users.lpark.upn === "lpark@northschools.org" && K.ran(c, /Get-ADUser/i, "DC01"), hint: "{{Get-ADUser -Filter * | Select-Object Name,UserPrincipalName}}, then {{Set-ADUser lpark -UserPrincipalName lpark@northschools.org}}.", solution: ["Get-ADUser -Filter * | Select-Object Name,UserPrincipalName", "Set-ADUser lpark -UserPrincipalName lpark@northschools.org"] } },
      quiz: [
        { q: "Which sign-in method lets Microsoft Entra ID authenticate users even when the on-premises network is down?", c: ["Pass-through authentication", "Federation with AD FS", "Password hash sync", "Seamless SSO alone"], a: 2, why: "With PHS the cloud holds what it needs to verify the password." },
        { q: "Users sign in to cloud apps as name@lab.local and it fails. What should you fix before syncing?", c: ["Add a routable UPN suffix and update the users' UPNs", "Disable the global catalog", "Move the PDC emulator", "Enable loopback processing"], a: 0, why: "A non-routable suffix cannot be verified in the tenant." }
      ] },
      "az-admin-tools": { title: "Remote administration: Windows Admin Center and PowerShell", mins: 8, domain: D2, body: `
Nobody should walk to a server or RDP into it for routine work.

| Tool | Good for |
| --- | --- |
| [Windows Admin Center](#tool-wac) | Browser-based management of servers, clusters and PCs; also built into the Azure portal for Azure VMs and Arc-enabled servers |
| [Server Manager](#tool-servermanager) | Server groups, role installs, quick health view |
| RSAT on a Windows 11 admin workstation | The classic consoles (ADUC, DNS, DHCP, GPMC) |
| PowerShell remoting | One server or hundreds at once |

## PowerShell remoting
Remoting uses **WinRM** on TCP 5985 (HTTP, encrypted by Kerberos in a domain) or 5986 (HTTPS). It is on by default for Windows Server; {{Enable-PSRemoting -Force}} turns it on elsewhere.

~~~
Enter-PSSession -ComputerName FS01            # one interactive session
Invoke-Command -ComputerName FS01,FS02 -ScriptBlock { Get-Service Spooler }   # fan out
Enter-PSSession -VMName SRV-TEST              # PowerShell Direct: from the Hyper-V host, no network needed
~~~

!warn: The **second hop** problem: inside a remote session you cannot use your credentials to reach a third server by default. Use resource-based Kerberos constrained delegation or pass credentials explicitly, not CredSSP everywhere.

OpenSSH Server is also built into Windows Server, which is handy for mixed Linux and Windows teams.

[[try:remoting]]
`, tries: { remoting: { goal: "Enable PowerShell remoting on FS01, then from DC01 check FS01's Print Spooler service without signing in to FS01.", devices: (L) => { const r = K.dcAndClient(L); K.server(L, "FS01", 250, 300, { ip: "10.0.0.12", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, { domain: "lab.local", remoting: false }); K.link(L, "SW1", G("1/0/3"), "FS01"); L.dev("DC01").cfg.roles.dns.zones["lab.local"].records.push({ name: "fs01", type: "A", data: "10.0.0.12" }); r.start = "FS01"; r.devices = ["FS01", "DC01"]; return r; }, check: (c) => !!c.dev("FS01").cfg.remoting && c.history.some((x) => x.dev === "DC01" && /Invoke-Command\s+-ComputerName\s+FS01/i.test(x.line) && !(x.res.lines || []).some((l) => /failed/i.test(l.t))), hint: "On FS01: {{Enable-PSRemoting -Force}}. On DC01: {{Invoke-Command -ComputerName FS01 -ScriptBlock { Get-Service Spooler }}}.", solution: ["Enable-PSRemoting -Force", "(DC01) Invoke-Command -ComputerName FS01 -ScriptBlock { Get-Service Spooler }"] } },
      quiz: [
        { q: "Which feature runs PowerShell inside a VM from its Hyper-V host with no network connection?", c: ["CredSSP", "PowerShell Direct", "WinRM over HTTPS", "OpenSSH"], a: 1, why: "PowerShell Direct uses the VM bus: Enter-PSSession -VMName." },
        { q: "Which port does PowerShell remoting use by default over HTTP?", c: ["3389", "5985", "445", "22"], a: 1, why: "WinRM listens on 5985 for HTTP and 5986 for HTTPS." }
      ] },
      "az-server-core": { title: "Server Core and first configuration", mins: 8, domain: D2, body: `
## Installation options
| | Server Core | Desktop Experience |
| --- | --- | --- |
| Interface | Command line, sconfig, remote tools | Full graphical shell |
| Attack surface and updates | Smaller, fewer reboots | Larger |
| Switch later? | No. Reinstall to change | No |

## Editions
| Edition | Virtualization rights | Notable |
| --- | --- | --- |
| Standard | 2 VMs per fully licensed host | Most features |
| Datacenter | Unlimited VMs | Storage Spaces Direct, shielded VMs, software-defined networking, full Storage Replica |
| Datacenter: Azure Edition | Runs in Azure or Azure Local | Hotpatching built in |

Licensing is per **physical core**, with minimums per processor and per server.

## The first-configuration checklist
| Step | sconfig option | PowerShell |
| --- | --- | --- |
| Static address and DNS | 8 | {{New-NetIPAddress}}, {{Set-DnsClientServerAddress}} |
| Name | 2 | {{Rename-Computer -NewName FS01 -Restart}} |
| Join the domain | 1 | {{Add-Computer -DomainName lab.local -OUPath "OU=Servers,DC=lab,DC=local" -Restart}} |
| Remote management | 4 | {{Enable-PSRemoting}} |
| Updates | 5 and 6 | Azure Update Manager or WSUS |
| Activation | 11 | {{slmgr /ato}} or automatic activation on licensed hosts |

[[try:firstconfig]]
`, tries: { firstconfig: { goal: "SRV02 is a new Server Core box. Give it 10.0.0.15/24 (gateway 10.0.0.1, DNS 10.0.0.5), then join it to lab.local in the Servers OU.", devices: (L) => { const r = K.dcAndClient(L, { ad: { ous: ["Staff", "Students", "Workstations", "Servers"] } }); K.server(L, "SRV02", 250, 300, {}); K.link(L, "SW1", G("1/0/3"), "SRV02"); r.start = "SRV02"; r.devices = ["SRV02", "DC01"]; return r; }, check: (c) => { const comp = c.dev("DC01").cfg.roles.ad.computers.srv02; return K.nicIp(c.lab, "SRV02") === "10.0.0.15" && !!comp && /OU=Servers/i.test(comp.dn); }, hint: "{{sconfig}} shows the menu. Then {{New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.0.0.15 -PrefixLength 24 -DefaultGateway 10.0.0.1}}, {{Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.0.0.5}} and {{Add-Computer}} with {{-OUPath}}.", solution: ["New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.0.0.15 -PrefixLength 24 -DefaultGateway 10.0.0.1", "Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.0.0.5", "Add-Computer -DomainName lab.local -OUPath \"OU=Servers,DC=lab,DC=local\" -Restart"] } },
      quiz: [
        { q: "A host runs 12 Windows Server VMs. Which edition avoids licensing it many times over?", c: ["Standard", "Datacenter", "Essentials", "Server Core"], a: 1, why: "Datacenter grants unlimited Windows Server VMs on a fully licensed host." },
        { q: "Can you convert a Server Core installation to Desktop Experience in place?", c: ["Yes, with Install-WindowsFeature", "No, you reinstall", "Yes, with sconfig option 15", "Only on Azure Edition"], a: 1, why: "Since Windows Server 2016 the choice is fixed at installation." }
      ] },
      "az-arc": { title: "Azure Arc for servers", mins: 8, domain: D2, body: `
**Azure Arc** projects servers that live anywhere (your datacenter, another cloud) into Azure Resource Manager. Each server becomes an Azure resource with tags, role-based access and policy, while it keeps running where it is.

## Onboarding
1. Check the server can reach the Azure endpoints over **outbound TCP 443** (directly, through a proxy, or with Private Link).
2. Generate a script in the portal, or onboard at scale with a service principal and Group Policy or Configuration Manager.
3. The **Connected Machine agent** ({{azcmagent}}) registers the server: {{azcmagent connect --resource-group rg-servers --location eastus}}.
4. Confirm with {{azcmagent show}}: Agent Status should read Connected.

## What you get once a server is Arc-enabled
| Service | Use |
| --- | --- |
| Azure Policy machine configuration | Audit or enforce settings inside the OS |
| Azure Update Manager | Assess and schedule patching alongside Azure VMs |
| Microsoft Defender for Servers | Threat protection and vulnerability assessment |
| Azure Monitor | Collect logs and metrics through the Azure Monitor Agent extension |
| Windows Admin Center in the Azure portal | Browser management without opening inbound ports |
| Extended Security Updates | Delivered and billed through Arc for older versions |

Customers with Software Assurance also get **Windows Server Management enabled by Azure Arc**, which bundles several of these management services.

!exam: Arc does not move workloads. It brings Azure management to machines that stay where they are. Inbound ports are not required; the agent connects outbound.
`, quiz: [
        { q: "What network access does the Azure Connected Machine agent need?", c: ["Inbound TCP 3389 from Azure", "Outbound TCP 443 to Azure endpoints, directly or through a proxy", "A site-to-site VPN only", "Inbound TCP 5985"], a: 1, why: "The agent initiates outbound HTTPS connections; nothing has to listen for Azure." },
        { q: "Which Arc capability audits or enforces settings inside the operating system?", c: ["Azure Policy machine configuration", "Azure Site Recovery", "Storage Sync", "ExpressRoute"], a: 0, why: "Machine configuration (formerly guest configuration) evaluates OS settings against policy." }
      ] },
      "az-updates": { title: "Updates: WSUS, Azure Update Manager and hotpatch", mins: 7, domain: D2, body: `
| Approach | How it works | Notes |
| --- | --- | --- |
| Windows Server Update Services (WSUS) | Downloads updates once; admins approve by computer group; clients pointed by Group Policy | Deprecated by Microsoft (no new features) but still supported and included |
| Azure Update Manager | Assess and patch Azure VMs and Arc-enabled servers on schedules called **maintenance configurations** | No infrastructure to run; replaced Automation Update Management |
| Hotpatching | Security updates applied in memory, no reboot except on quarterly baseline months | Built into Datacenter: Azure Edition; available for Windows Server 2025 Standard and Datacenter through Azure Arc as a subscription |
| Cluster-Aware Updating | Drains, patches and restarts cluster nodes one at a time | Keeps clustered roles online |

## A sane patch rhythm for a district
1. A pilot ring of noncritical servers takes updates first.
2. Production follows after a few days, in a maintenance window.
3. Domain controllers patch one at a time, never all at once.
4. Verify with {{Get-HotFix}} or the Update Manager compliance view, and keep an eye on the [Event Viewer](#tool-eventvwr) System log after reboots.

[[try:hotfix]]
`, tries: { hotfix: { goal: "On DC01, list the installed updates and find the most recent one.", devices: dc(), check: (c) => K.ran(c, /Get-HotFix/i, "DC01"), hint: "{{Get-HotFix | Sort-Object InstalledOn -Descending}}", solution: ["Get-HotFix"] } },
      quiz: [{ q: "Which option patches Arc-enabled on-premises servers and Azure VMs from one place without running your own update server?", c: ["WSUS", "Azure Update Manager", "Cluster-Aware Updating", "Windows Server Backup"], a: 1, why: "Azure Update Manager covers both with maintenance configurations." }] },
      "az-hyperv": { title: "Hyper-V hosts, switches and VM generations", mins: 8, domain: D3, body: `
## Host requirements
A 64-bit processor with second level address translation (SLAT) and hardware virtualization enabled in firmware. Install with {{Install-WindowsFeature Hyper-V -IncludeManagementTools -Restart}}.

## Virtual switches
| Type | VMs can reach | Use |
| --- | --- | --- |
| External | The physical network (and the host, if allowed) | Production VMs |
| Internal | Each other and the host | Labs with host access, NAT setups |
| Private | Only each other | Isolated test networks |

## Generation 1 or 2
| | Generation 1 | Generation 2 |
| --- | --- | --- |
| Firmware | BIOS | UEFI with Secure Boot |
| Boot disk | IDE | SCSI |
| Virtual TPM | No | Yes |
| Use for | Old operating systems only | Everything current, including Windows 11 |

You cannot change a VM's generation after creation.

## Disks
VHDX (up to 64 TB, resilient to power loss) beats VHD. **Fixed** disks perform predictably; **dynamically expanding** disks save space; **differencing** disks store changes against a parent, great for labs and terrible to lose the parent of.

[[try:newvm]]

!tip: The [Hyper-V Manager](#tool-hyperv) page in the Console atlas shows the same settings in the console.
`, tries: { newvm: { goal: "On HV01 (Hyper-V is installed), create an internal switch named Lab and a generation 2 VM named SRV-TEST with 4 GB of startup memory connected to it.", devices: (L) => { K.ios(L, "SW1", "switch", 250, 70); K.server(L, "HV01", 250, 220, { ip: "10.0.0.30", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, { hyperv: {} }); K.link(L, "SW1", G("1/0/1"), "HV01"); return { start: "HV01", devices: ["HV01"] }; }, check: (c) => { const hv = c.dev("HV01").cfg.hv; const v = hv.vms.find((x) => x.name.toLowerCase() === "srv-test"); return hv.switches.some((s) => s.name.toLowerCase() === "lab" && s.type === "Internal") && !!v && v.gen === 2 && String(v.switch).toLowerCase() === "lab" && v.mem >= 4294967296; }, hint: "{{New-VMSwitch -Name Lab -SwitchType Internal}}, then {{New-VM -Name SRV-TEST -MemoryStartupBytes 4GB -Generation 2 -NewVHDPath D:\\VMs\\SRV-TEST.vhdx -NewVHDSizeBytes 60GB -SwitchName Lab}}.", solution: ["New-VMSwitch -Name Lab -SwitchType Internal", "New-VM -Name SRV-TEST -MemoryStartupBytes 4GB -Generation 2 -NewVHDPath D:\\VMs\\SRV-TEST.vhdx -NewVHDSizeBytes 60GB -SwitchName Lab", "Get-VM"] } },
      quiz: [
        { q: "Which switch type lets VMs talk to each other and to the host, but not to the physical network?", c: ["External", "Internal", "Private", "Default"], a: 1, why: "Internal switches include a host virtual adapter but no physical uplink." },
        { q: "Which VM generation is required for a virtual TPM?", c: ["Generation 1", "Generation 2", "Either", "Neither"], a: 1, why: "vTPM needs UEFI firmware, which only generation 2 provides." }
      ] },
      "az-hyperv-ops": { title: "Run VMs well: memory, checkpoints and nested virtualization", mins: 9, domain: D3, body: `
## Dynamic memory
| Setting | Meaning |
| --- | --- |
| Startup | What the VM gets at boot |
| Minimum | The floor Hyper-V can reclaim down to |
| Maximum | The ceiling under load |
| Buffer | Extra headroom percentage |

Skip dynamic memory for workloads that manage their own memory (SQL Server, Exchange) and for VMs that run nested hypervisors.

## Checkpoints
**Production checkpoints** (the default) use VSS inside the guest, so applications come back consistent. **Standard checkpoints** save memory state too. Checkpoints are not backups: the disk chain grows, and deleting a checkpoint merges it.

## Moving and protecting VMs
| Feature | Does |
| --- | --- |
| Live migration | Moves a running VM between hosts (cluster or shared nothing) |
| Storage migration | Moves a running VM's disks |
| Hyper-V Replica | Asynchronously replicates a VM to another host for disaster recovery |
| Export and import | Copies a VM with its configuration |

## Nested virtualization
To run Hyper-V inside a VM: turn the VM off, run {{Set-VMProcessor -VMName X -ExposeVirtualizationExtensions $true}}, turn off dynamic memory, and enable MAC address spoofing on its network adapter so nested VMs can reach the network.

[[try:nested]]

## Integration services and enhanced session
Integration services handle heartbeat, time sync, shutdown and backup (VSS). Enhanced session mode gives clipboard and drive redirection over the VM bus.
`, tries: { nested: { goal: "SRV-TEST will host its own small Hyper-V lab. Take a checkpoint named Before nesting, turn the VM off, turn off dynamic memory and expose virtualization extensions.", devices: (L) => { K.ios(L, "SW1", "switch", 250, 70); K.server(L, "HV01", 250, 220, { ip: "10.0.0.30", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, { hyperv: { switches: [{ name: "Lab", type: "Internal" }], vms: [{ name: "SRV-TEST", state: "Running", gen: 2, dynamic: true, switch: "Lab", cpu: 2 }] } }); K.link(L, "SW1", G("1/0/1"), "HV01"); return { start: "HV01", devices: ["HV01"] }; }, check: (c) => { const v = c.dev("HV01").cfg.hv.vms[0]; return v.checkpoints.some((x) => /before nesting/i.test(x.name)) && v.nested && !v.dynamic; }, hint: "{{Checkpoint-VM -Name SRV-TEST -SnapshotName \"Before nesting\"}}, {{Stop-VM -Name SRV-TEST}}, {{Set-VMMemory -VMName SRV-TEST -DynamicMemoryEnabled $false}}, {{Set-VMProcessor -VMName SRV-TEST -ExposeVirtualizationExtensions $true}}.", solution: ["Checkpoint-VM -Name SRV-TEST -SnapshotName \"Before nesting\"", "Stop-VM -Name SRV-TEST", "Set-VMMemory -VMName SRV-TEST -DynamicMemoryEnabled $false", "Set-VMProcessor -VMName SRV-TEST -ExposeVirtualizationExtensions $true"] } },
      quiz: [
        { q: "Which checkpoint type uses VSS in the guest so applications restore consistently?", c: ["Standard", "Production", "Differencing", "Replica"], a: 1, why: "Production checkpoints are application-consistent and are the default." },
        { q: "Which feature keeps an asynchronous copy of a VM on another host for disaster recovery?", c: ["Live migration", "Hyper-V Replica", "Dynamic memory", "Storage migration"], a: 1, why: "Replica sends changes every 30 seconds, 5 minutes or 15 minutes." }
      ] },
      "az-vm-security": { title: "Secure VMs: virtual TPM and shielded VMs", mins: 7, domain: D3, body: `
## Virtual TPM
Generation 2 VMs can have a **virtual TPM**, which Windows 11 requires and BitLocker inside the guest uses. The vTPM state is protected by a **key protector**:

~~~
Set-VMKeyProtector -VMName WIN11-LAB -NewLocalKeyProtector
Enable-VMTPM -VMName WIN11-LAB
~~~

A local key protector ties the VM to that host's guardian. To move such a VM, export and import the guardian certificate too, or use a Host Guardian Service.

## Shielded VMs
A **shielded VM** is encrypted and can only run on hosts that a **Host Guardian Service (HGS)** has attested as healthy. Even a Hyper-V administrator cannot read its disks or memory or attach a console.

| Attestation mode | Trust is based on |
| --- | --- |
| TPM-trusted | The host's TPM, Secure Boot and code integrity measurements (strongest) |
| Host key | A key pair registered for each host (simpler) |

**Encryption supported** VMs are the middle ground: encrypted, but admins keep console access.

## Secure Boot templates
Windows guests use the Microsoft Windows template. Linux guests need the **Microsoft UEFI Certificate Authority** template, or Secure Boot blocks the boot loader.

[[try:vtpm]]
`, tries: { vtpm: { goal: "WIN11-LAB will not start because Windows 11 needs a TPM. Add a local key protector, enable the virtual TPM and start it.", devices: (L) => { K.ios(L, "SW1", "switch", 250, 70); K.server(L, "HV01", 250, 220, { ip: "10.0.0.30", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, { hyperv: { switches: [{ name: "Lab", type: "Internal" }], vms: [{ name: "WIN11-LAB", state: "Off", gen: 2, os: "win11", switch: "Lab", cpu: 2 }] } }); K.link(L, "SW1", G("1/0/1"), "HV01"); return { start: "HV01", devices: ["HV01"] }; }, check: (c) => { const v = c.dev("HV01").cfg.hv.vms[0]; return v.tpm && v.state === "Running"; }, hint: "Try {{Start-VM -Name WIN11-LAB}} first and read the error. Then {{Set-VMKeyProtector -VMName WIN11-LAB -NewLocalKeyProtector}} and {{Enable-VMTPM -VMName WIN11-LAB}}.", solution: ["Start-VM -Name WIN11-LAB", "Set-VMKeyProtector -VMName WIN11-LAB -NewLocalKeyProtector", "Enable-VMTPM -VMName WIN11-LAB", "Start-VM -Name WIN11-LAB"] } },
      quiz: [
        { q: "Which service attests that a Hyper-V host is healthy before it can run shielded VMs?", c: ["Key Distribution Center", "Host Guardian Service", "Network Policy Server", "Windows Deployment Services"], a: 1, why: "HGS releases keys only to attested hosts." },
        { q: "A Linux generation 2 VM fails at boot with Secure Boot on. What do you change?", c: ["Switch to generation 1", "Use the Microsoft UEFI Certificate Authority Secure Boot template", "Turn on dynamic memory", "Add a vTPM"], a: 1, why: "Linux boot loaders are signed through the UEFI CA, not the Windows template." }
      ] },
      "az-azure-vms": { title: "Windows Server in Azure, and Windows containers", mins: 8, domain: D3, body: `
## Azure VMs for Windows Server
| Decision | Options |
| --- | --- |
| Size family | B (burstable), D (general purpose), E (memory heavy), F (compute heavy) |
| Resilience | Availability set (separate racks), availability zone (separate datacenters in a region) |
| Disks | Premium SSD v2 and Premium SSD for production, Standard SSD for light use; managed disks always |
| Licensing | **Azure Hybrid Benefit** reuses your Windows Server licenses with Software Assurance |
| Access | **Azure Bastion** or just-in-time access instead of an open RDP port |
| Rescue | Boot diagnostics, the serial console and Run Command when the VM will not answer |

Extensions add agents after deployment (antimalware, Azure Monitor Agent, custom scripts). **Datacenter: Azure Edition** images add hotpatching.

## Windows containers
Containers share the host kernel, so they start in seconds and pack densely.

| Isolation | How | Use |
| --- | --- | --- |
| Process | Shares the host kernel | Trusted workloads; image version must match the host closely |
| Hyper-V | Each container gets a tiny utility VM | Untrusted or multi-tenant workloads; more version flexibility |

Base images: **Nano Server** (smallest, .NET Core apps), **Server Core** (most server apps), **Server** (full API surface). Windows Server 2025 runs containers with containerd and works with Kubernetes, including AKS enabled by Azure Arc.
`, quiz: [
        { q: "Which Azure feature lets admins reach a VM's console securely without exposing RDP to the internet?", c: ["Azure Bastion", "A public IP with port 3389 open", "ExpressRoute", "Azure Policy"], a: 0, why: "Bastion brokers RDP and SSH over TLS from the portal." },
        { q: "A container image built on an older Windows build fails to start in process isolation. What helps?", c: ["Hyper-V isolation", "Dynamic memory", "A private switch", "Generation 1"], a: 0, why: "Hyper-V isolation gives the container its own kernel, relaxing version matching." }
      ] }
    },
    cards: [
      ["Forest", "The security boundary in Active Directory.", D1], ["Clients find DCs through", "DNS SRV records, such as _ldap._tcp.dc._msdcs.<domain>.", D1],
      ["Cmdlet: first DC of a new forest", "Install-ADDSForest -DomainName lab.local -InstallDns", D1], ["Cmdlet: additional DC", "Install-ADDSDomainController (add -ReadOnlyReplica for an RODC).", D1],
      ["DSRM password", "Local admin password for Directory Services Restore Mode, set at promotion.", D1], ["AGDLP", "Accounts into Global groups, into Domain Local groups, which get Permissions.", D1],
      ["Global versus domain local group", "Global holds people from its domain; domain local holds permissions in its domain.", D1], ["gMSA", "Group managed service account: AD rotates the password.", D1],
      ["Five FSMO roles", "Schema master, domain naming master (forest); PDC emulator, RID master, infrastructure master (domain).", D1], ["PDC emulator jobs", "Domain time source, password changes, lockouts.", D1],
      ["Default site link cost and interval", "100 and 180 minutes.", D1], ["Group Policy order", "Local, site, domain, OU. Last applied wins.", D1],
      ["Enforced versus Block Inheritance", "Enforced links pass through blocks and win conflicts.", D1], ["Loopback processing", "User settings follow the computer's OU (Merge or Replace).", D1],
      ["Fine-grained password policy applies to", "Users and global security groups.", D1], ["AD Recycle Bin", "Irreversible to enable; restores objects with attributes for 180 days by default.", D1],
      ["Entra Connect Sync versus Cloud Sync", "Sync runs on your server (one active plus staging) versus in the cloud with light agents.", D1], ["Recommended hybrid sign-in method", "Password hash sync.", D1],
      ["PowerShell remoting ports", "WinRM 5985 (HTTP) and 5986 (HTTPS).", D2], ["PowerShell Direct", "Enter-PSSession -VMName from the Hyper-V host, no network needed.", D2],
      ["Server Core to Desktop Experience", "Not possible in place; reinstall.", D2], ["Standard versus Datacenter VM rights", "2 VMs per licensed host versus unlimited.", D2],
      ["Azure Arc agent", "Connected Machine agent (azcmagent), outbound HTTPS 443 only.", D2], ["Azure Update Manager", "Patches Azure VMs and Arc-enabled servers on maintenance configurations.", D2],
      ["Hotpatching", "In-memory security updates; reboots only on baseline months.", D2], ["Hyper-V switch types", "External, internal, private.", D3],
      ["Generation 2 VM", "UEFI, Secure Boot, SCSI boot, vTPM.", D3], ["Production checkpoint", "VSS-based, application consistent; the default.", D3],
      ["Nested virtualization steps", "VM off, ExposeVirtualizationExtensions, no dynamic memory, MAC spoofing.", D3], ["Enable a vTPM", "Set-VMKeyProtector -NewLocalKeyProtector, then Enable-VMTPM.", D3],
      ["Shielded VMs need", "A Host Guardian Service that attests the host.", D3], ["Process versus Hyper-V isolation", "Shared kernel versus a utility VM per container.", D3]
    ]
  });
})();
