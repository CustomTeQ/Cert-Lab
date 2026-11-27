/* MD-102 Endpoint Administrator: Intune, Autopilot and Windows device management. Part 1: modules and lessons for infrastructure, device management and protection. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D1 = "Prepare infrastructure for devices", D2 = "Manage and maintain devices", D3 = "Protect devices", D4 = "Manage and secure applications", D5 = "Optimize endpoint operations by using automation, monitoring, and reporting";
  // A small Intune tenant shared by the exercises (each lab gets its own copy)
  const tenant = () => ({ name: "Northwind Schools", id: "5f3a9c1e-2b7d-4e8a-9c0f-1a2b3c4d5e6f", admin: "admin@northwindschools.onmicrosoft.com",
    devices: [
      { id: "7c1d2e3f-1111-4a5b-8c9d-0e1f2a3b4c01", deviceName: "NW-LT-0142", complianceState: "compliant", upn: "mchen@northwindschools.org", groupTag: "STAFF", serial: "CND4281KQ7" },
      { id: "7c1d2e3f-2222-4a5b-8c9d-0e1f2a3b4c02", deviceName: "NW-LT-0177", complianceState: "noncompliant", upn: "bortiz@northwindschools.org", groupTag: "STAFF", serial: "CND4281KR2" },
      { id: "7c1d2e3f-3333-4a5b-8c9d-0e1f2a3b4c03", deviceName: "NW-LAB-0310", complianceState: "compliant", upn: "", groupTag: "LAB", serial: "CND4290AA1" },
      { id: "7c1d2e3f-4444-4a5b-8c9d-0e1f2a3b4c04", deviceName: "NW-IPAD-031", complianceState: "compliant", os: "iOS", upn: "abrooks@northwindschools.org" }
    ], compliance: [{ name: "Windows: BitLocker, firewall and antivirus" }, { name: "iOS: passcode and minimum version" }] });
  CL.data.mdTenant = tenant;
  const net = { tenant: tenant() };
  const entraPc = (extra) => (L) => { K.ios(L, "SW1", "switch", 250, 70); K.pc(L, "PC1", 250, 220, { ip: "10.0.0.21", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, Object.assign({ hostname: "NW-LT-0177", join: "entra", mdm: { enrolled: true }, upn: "bortiz@northwindschools.org" }, extra || {})); K.link(L, "SW1", G("1/0/1"), "PC1"); return { start: "PC1", devices: ["PC1"] }; };
  CL.addPath({
    id: "md102", cert: "md-102", short: "MD-102", title: "MD-102 Endpoint Administrator", vendor: "Microsoft", color: "teal", icon: "device", hours: 55,
    intro: "Deploy, configure, protect and support Windows devices with Microsoft Intune, Windows Autopilot and Microsoft Entra ID, plus enough iOS, Android and macOS to manage a mixed fleet. The exercises run against a simulated Intune tenant.",
    exam: { minutes: 100, count: 50 },
    modules: [
      { id: "md-m1", title: "Prepare the infrastructure", domain: D1, summary: "Device identity, enrollment, Autopilot, groups and Windows Hello.", items: ["md-identity", "md-enrollment", "md-hybrid", "lab:md-lab-hybrid", "md-autopilot", "md-groups", "lab:md-lab-autopilot", "md-whfb"] },
      { id: "md-m2", title: "Manage and maintain devices", domain: D2, summary: "Configuration profiles, co-management, updates, device actions and other platforms.", items: ["md-profiles", "md-comanage", "md-updates", "md-lifecycle", "md-platforms"] },
      { id: "md-m3", title: "Protect devices", domain: D3, summary: "Compliance and Conditional Access, endpoint security, BitLocker and LAPS.", items: ["md-compliance", "md-endpoint-security", "md-bitlocker", "lab:md-lab-compliance", "md-laps"] },
      { id: "md-m4", title: "Apps", domain: D4, summary: "App types, Win32 packaging and app protection.", items: ["md-apps", "md-win32", "lab:md-lab-apps", "md-mam"] },
      { id: "md-m5", title: "Automate, monitor and report", domain: D5, summary: "Reports and analytics, Graph PowerShell, troubleshooting.", items: ["md-reports", "md-graph", "lab:md-lab-graph", "md-troubleshoot"] }
    ],
    lessons: {
      "md-identity": { title: "Device identity in Microsoft Entra ID", mins: 8, domain: D1, body: `
Before Intune can manage a device, Microsoft Entra ID has to know it. There are three ways a Windows device can be known.

| State | What it means | Typical device |
| --- | --- | --- |
| Microsoft Entra joined | The device belongs to the organization; users sign in with work accounts | New school laptops deployed with Autopilot |
| Microsoft Entra hybrid joined | Joined to on-premises AD **and** registered in Entra ID | Existing domain PCs that still need Group Policy and on-premises resources |
| Microsoft Entra registered | A personal device with a work account added | Staff phones and personal laptops (bring your own device) |

## Reading the state
{{dsregcmd /status}} is the first command for any identity question.

| Line | Tells you |
| --- | --- |
| AzureAdJoined | YES for Entra joined and hybrid joined devices |
| DomainJoined | YES when also joined to on-premises AD (hybrid) |
| WorkplaceJoined | YES for registered devices |
| MdmUrl | Filled in when the device is enrolled in Intune |
| AzureAdPrt | YES when the user has a primary refresh token: single sign-on to cloud apps works |

## Choosing
New devices should be **Entra joined** unless something truly needs the domain. Hybrid join is a bridge for existing fleets, not a destination.

[[try:dsreg]]
`, tries: { dsreg: { goal: "Check how PC1 is joined and whether it is enrolled in Intune.", net, devices: entraPc(), check: (c) => K.ran(c, /dsregcmd\s+\/status/i, "PC1"), hint: "{{dsregcmd /status}}: read AzureAdJoined, DomainJoined and MdmUrl.", solution: ["dsregcmd /status"] } },
      quiz: [
        { q: "dsregcmd /status shows AzureAdJoined YES and DomainJoined YES. What is the device?", c: ["Microsoft Entra registered", "Microsoft Entra joined only", "Microsoft Entra hybrid joined", "Workgroup"], a: 2, why: "Both joined states together mean hybrid join." },
        { q: "A teacher adds a work account to a personal laptop. Which state results?", c: ["Entra joined", "Entra registered", "Hybrid joined", "Domain joined"], a: 1, why: "Personal devices with a work account are Entra registered." }
      ] },
      "md-enrollment": { title: "Enrollment options and restrictions", mins: 8, domain: D1, body: `
## Ways a Windows device gets into Intune
| Method | Who starts it | Notes |
| --- | --- | --- |
| Windows Autopilot | The out-of-box experience | The standard for new corporate devices |
| Automatic enrollment at Entra join | Joining in Settings or the out-of-box experience | Needs the **MDM user scope** set to the users or groups who enroll |
| Group Policy auto-enrollment | Hybrid joined devices | "Enable automatic MDM enrollment using default Microsoft Entra credentials" creates a scheduled enrollment task |
| Co-management | Configuration Manager clients | Enrolls existing managed PCs |
| Bulk enrollment | A provisioning package from Windows Configuration Designer | Lab carts and kiosks without user accounts |
| Company Portal | The user | Personal devices and other platforms |

## Guardrails
- **Enrollment restrictions** limit platforms and versions, and can block personally owned Windows devices.
- The **device limit** restriction caps devices per user (5 by default, up to 15).
- **Device enrollment managers** can enroll up to 1,000 devices, useful for shared carts, but those devices have no assigned user.
- The **Enrollment Status Page (ESP)** holds users at setup until apps and policies install, so nobody reaches the desktop half-configured.
- **Terms and conditions** and Conditional Access can require acceptance or MFA before enrollment.

!exam: A hybrid joined device that never appears in Intune usually lacks the auto-enrollment Group Policy, or the user is outside the MDM user scope.
`, quiz: [
        { q: "Twenty shared lab laptops without assigned users must be enrolled quickly. Which method fits?", c: ["Company Portal on each device", "A provisioning package for bulk enrollment", "Device registration", "Windows Hello"], a: 1, why: "Bulk enrollment with a provisioning package needs no user." },
        { q: "What holds a new device at setup until required apps and policies finish installing?", c: ["Enrollment restrictions", "The Enrollment Status Page", "A compliance policy", "Fresh Start"], a: 1, why: "The ESP blocks the desktop until tracked items complete." }
      ] },
      "md-hybrid": { title: "Microsoft Entra hybrid join and auto-enrollment", mins: 8, domain: D1, body: `
## How a domain PC becomes hybrid joined
1. **Microsoft Entra Connect** syncs the computer object (its OU must be in sync scope).
2. A **service connection point (SCP)** in AD tells the device which tenant to join.
3. The **Automatic-Device-Join** scheduled task on the PC registers it, at sign-in or on schedule.
4. With the auto-enrollment Group Policy in place, the device then enrolls in Intune.

## Checking each link
| Check | Command |
| --- | --- |
| Join state | {{dsregcmd /status}} |
| Join task | {{Get-ScheduledTask -TaskName Automatic-Device-Join}} |
| Force a join attempt | {{dsregcmd /join}}, or start the task |
| Force auto-enrollment | {{deviceenroller /c /AutoEnrollMDM}} (what the Group Policy task runs) |
| Force a check-in | Start the **PushLaunch** task under \\Microsoft\\Windows\\EnterpriseMgmt |

!warn: A disabled Automatic-Device-Join task is a classic leftover from an old image or a well-meaning cleanup script.

[[try:hybrid]]
`, tries: { hybrid: { goal: "PC1 is domain joined but not hybrid joined. Find the disabled join task, run it, and confirm AzureAdJoined is YES.", net, devices: (L) => { const r = K.dcAndClient(L, { pcExtra: { domain: "lab.local", sccpOk: true }, ad: { computers: [{ name: "PC1", path: "Workstations" }] } }); r.start = "PC1"; r.devices = ["PC1"]; return r; }, check: (c) => c.dev("PC1").cfg.join === "hybrid" && K.ran(c, /dsregcmd\s+\/status/i, "PC1"), hint: "{{Get-ScheduledTask -TaskName Automatic-Device-Join}} shows Disabled. {{Enable-ScheduledTask}} then {{Start-ScheduledTask}} with the same name, then {{dsregcmd /status}}.", solution: ["Get-ScheduledTask -TaskName Automatic-Device-Join", "Enable-ScheduledTask -TaskName Automatic-Device-Join", "Start-ScheduledTask -TaskName Automatic-Device-Join", "dsregcmd /status"] } },
      quiz: [{ q: "What tells a domain-joined Windows device which Microsoft Entra tenant to hybrid join?", c: ["A DNS SRV record", "The service connection point in AD", "A compliance policy", "The Enrollment Status Page"], a: 1, why: "The SCP, created by Entra Connect configuration, holds the tenant information." }] },
      "md-autopilot": { title: "Windows Autopilot", mins: 10, domain: D1, body: `
Autopilot turns a new device's out-of-box experience into a managed deployment: the user connects to the network, signs in, and the device joins, enrolls and configures itself.

## Registering devices
| Source | How |
| --- | --- |
| The hardware vendor or reseller | Registered at purchase (best) |
| A CSV of hardware hashes | {{Get-WindowsAutopilotInfo -OutputFile hwid.csv}}, then import in Intune |
| Direct upload | {{Get-WindowsAutopilotInfo -Online -GroupTag STAFF}} |
| Existing Intune devices | "Convert all targeted devices to Autopilot" in the deployment profile |

A **group tag** (stored as {{[OrderID]:STAFF}}) lets dynamic groups sort registered devices into the right profile and apps.

## Deployment modes
| Mode | Use |
| --- | --- |
| User-driven | A person signs in during setup; the device is assigned to them |
| Self-deploying | No user; kiosks and shared devices (needs a TPM 2.0 with attestation) |
| Pre-provisioning | IT or a partner runs the device phase in advance; the user only finishes their part |
| Autopilot device preparation | The newer experience: no hardware hash registration, policies target a device group directly |

## After deployment
- **Autopilot reset** returns a device to a business-ready state, keeping its enrollment and Entra join.
- **Windows Autopilot for existing devices** reinstalls older PCs into the Autopilot flow with a JSON configuration file.

[[try:hash]]
`, tries: { hash: { goal: "On NEWPC, install the Autopilot script, allow scripts for this session only, and upload the device's hardware hash with group tag STAFF.", net, devices: (L) => { K.ios(L, "SW1", "switch", 250, 70); K.pc(L, "NEWPC", 250, 220, { ip: "10.0.0.40", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }); K.link(L, "SW1", G("1/0/1"), "NEWPC"); return { start: "NEWPC", devices: ["NEWPC"] }; }, check: (c) => (c.lab.tenant.autopilot || []).some((x) => x.groupTag === "STAFF"), hint: "{{Install-Script -Name Get-WindowsAutopilotInfo -Force}}, {{Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned -Force}}, then {{Get-WindowsAutopilotInfo -Online -GroupTag STAFF}}.", solution: ["Install-Script -Name Get-WindowsAutopilotInfo -Force", "Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned -Force", "Get-WindowsAutopilotInfo -Online -GroupTag STAFF"] } },
      quiz: [
        { q: "Which deployment mode suits a library kiosk with no signed-in user?", c: ["User-driven", "Self-deploying", "Pre-provisioning", "Bulk enrollment"], a: 1, why: "Self-deploying needs no user interaction." },
        { q: "A reseller can ship devices already known to your tenant. What does that replace?", c: ["Collecting and importing hardware hashes yourself", "Compliance policies", "The Enrollment Status Page", "Conditional Access"], a: 0, why: "Vendor registration uploads the hashes for you." }
      ] },
      "md-groups": { title: "Groups for devices: static, dynamic and filters", mins: 7, domain: D1, body: `
Intune assigns everything (profiles, apps, policies) to **groups**.

| Kind | Membership | Good for |
| --- | --- | --- |
| Assigned (static) | Added by hand or script | Pilot rings, exceptions |
| Dynamic device | A rule on device attributes, evaluated continuously | Autopilot group tags, operating systems, models |
| Dynamic user | A rule on user attributes | Departments, job titles |

## Useful device rules
~~~
(device.devicePhysicalIds -any (_ -eq "[OrderID]:STAFF"))        # Autopilot devices tagged STAFF
(device.devicePhysicalIds -any (_ -startsWith "[ZTDid]"))         # every Autopilot device
(device.deviceOSType -eq "Windows")                                # all Windows devices
~~~

**Filters** refine an assignment at the moment it applies (for example: only devices whose model is a certain laptop), without creating more groups. They evaluate faster than dynamic group updates.

[[try:dyngroup]]
`, tries: { dyngroup: { goal: "Connect to Graph with Group.ReadWrite.All and create a dynamic device group named Autopilot STAFF for devices with group tag STAFF.", net, devices: entraPc({ hostname: "ADMIN-PC", mdm: { enrolled: true } }), check: (c) => (c.lab.tenant.groups || []).some((g) => /\[OrderID\]:STAFF/i.test(g.rule || "")), hint: "{{Install-Module Microsoft.Graph}}, {{Connect-MgGraph -Scopes Group.ReadWrite.All}}, then {{New-MgGroup}} with {{-GroupTypes DynamicMembership}} and {{-MembershipRule}}.", solution: ["Install-Module Microsoft.Graph -Scope CurrentUser", "Connect-MgGraph -Scopes Group.ReadWrite.All", "New-MgGroup -DisplayName \"Autopilot STAFF\" -MailEnabled:$false -MailNickname autopilotstaff -SecurityEnabled -GroupTypes DynamicMembership -MembershipRule '(device.devicePhysicalIds -any (_ -eq \"[OrderID]:STAFF\"))' -MembershipRuleProcessingState On"] } },
      quiz: [{ q: "Which rule selects every Autopilot-registered device, whatever its group tag?", c: ["device.deviceOSType -eq \"Windows\"", "device.devicePhysicalIds -any (_ -startsWith \"[ZTDid]\")", "device.displayName -startsWith \"NW\"", "user.department -eq \"IT\""], a: 1, why: "Every Autopilot device carries a ZTDid physical ID." }] },
      "md-whfb": { title: "Windows Hello for Business and passwordless sign-in", mins: 7, domain: D1, body: `
**Windows Hello for Business** replaces passwords with a key pair bound to the device's TPM, unlocked by a PIN or biometrics. The PIN never leaves the device, so a stolen PIN is useless anywhere else.

## Deployment models for on-premises resources
| Model | How on-premises authentication works | Notes |
| --- | --- | --- |
| Cloud Kerberos trust | Entra ID issues partial Kerberos tickets that AD accepts | Recommended for hybrid; no certificate infrastructure |
| Key trust | AD validates the public key | Needs Windows Server 2016+ DCs with certificates |
| Certificate trust | A certificate per user from your PKI | Most complex; for smart card scenarios |

Configure it with an Intune **account protection** policy or the Windows Hello for Business enrollment setting, tenant-wide or per group.

## Related features
- **Passkeys and FIDO2 security keys** for shared devices and phishing-resistant MFA.
- **Web sign-in** and **Temporary Access Pass** for bootstrapping new users without a password.
- **Multifactor unlock** for Windows Hello can require two factors, for example a PIN plus a trusted phone nearby.

!exam: The PIN is local to the device; that is why Windows Hello is stronger than a password even when the PIN is short.
`, quiz: [{ q: "Which Windows Hello for Business model is recommended for hybrid environments without a PKI?", c: ["Certificate trust", "Key trust", "Cloud Kerberos trust", "Password hash sync"], a: 2, why: "Cloud Kerberos trust needs no certificates and works with existing DCs." }] },
      "md-profiles": { title: "Configuration profiles", mins: 8, domain: D2, body: `
## Profile types
| Type | Use |
| --- | --- |
| Settings catalog | The default: search thousands of settings, including most Group Policy equivalents |
| Templates | Grouped settings such as Wi-Fi, VPN, device restrictions, kiosk, certificates (SCEP, PKCS, trusted root) |
| Administrative templates and imported ADMX | Group Policy style settings, including third-party ADMX files |
| Custom (OMA-URI) | Any CSP setting not yet in the catalog |
| PowerShell and shell scripts | One-time actions, with output in reports |

## Assignment
Assign to user or device groups, optionally with **filters**. Conflicts between two profiles setting the same value to different values show as **conflict** and neither applies; settings from a security baseline and a profile can also collide.

## Moving from Group Policy
**Group Policy analytics** imports a GPO backup and shows which settings have an Intune equivalent, then migrates the supported ones to a settings catalog profile. On hybrid devices managed by both, the **MDM wins over GP** policy setting makes Intune take precedence.

!work: Start small. Migrate one GPO at a time to a pilot group and compare with gpresult and the Intune per-setting status before widening.
`, quiz: [
        { q: "A setting exists as a Windows CSP but not in the settings catalog yet. What do you use?", c: ["A custom OMA-URI profile", "A compliance policy", "An app protection policy", "A filter"], a: 0, why: "Custom profiles write any CSP path." },
        { q: "Which tool shows how many settings in an existing GPO can move to Intune?", c: ["Group Policy analytics", "Endpoint analytics", "Windows Autopatch", "Remediations"], a: 0, why: "It analyzes imported GPO backups for MDM equivalents." }
      ] },
      "md-comanage": { title: "Co-management with Configuration Manager", mins: 7, domain: D2, body: `
**Co-management** lets a Windows device be managed by Configuration Manager and Intune at the same time, while you move responsibilities across one **workload** at a time.

| Workload | Moves |
| --- | --- |
| Compliance policies | Device compliance evaluation |
| Device configuration | Profiles and settings |
| Endpoint Protection | Antivirus, firewall, BitLocker policies |
| Resource access | Wi-Fi, VPN, certificate profiles |
| Client apps | App deployment |
| Office Click-to-Run apps | Microsoft 365 Apps deployment |
| Windows Update policies | Update rings and feature updates |

Each workload can point to Configuration Manager, a **pilot collection** in Intune, or fully to Intune.

## Getting there
- Existing Configuration Manager clients: enable co-management and auto-enroll them (they must be hybrid joined or Entra joined).
- New Intune devices: deploy the Configuration Manager client as an app (**co-management for Autopilot** devices).
- **Tenant attach** uploads Configuration Manager devices to the Intune admin center for visibility and actions without moving workloads.

!exam: Workloads move one at a time, and a pilot collection lets you test a workload on a few devices first.
`, quiz: [{ q: "Which co-management setting sends a workload to Intune only for a test group?", c: ["Tenant attach", "Pilot Intune", "Cloud management gateway", "Bulk enrollment"], a: 1, why: "Pilot Intune uses a pilot collection for that workload." }] },
      "md-updates": { title: "Windows updates with Intune", mins: 9, domain: D2, body: `
## Policy types
| Policy | Controls |
| --- | --- |
| Update rings for Windows 10 and later | Quality and feature update deferrals, deadlines, grace periods, restart behavior; pause and uninstall |
| Feature updates | Which Windows version a device moves to and stays on |
| Quality updates | **Expedite** a security update to devices behind it |
| Driver and firmware updates | Approve drivers automatically or manually |
| Windows Autopatch | Microsoft runs the rings for you with release management and reporting |

## A sensible ring design
| Ring | Devices | Quality deferral |
| --- | --- | --- |
| Test | IT staff | 0 days |
| First | A few volunteers per building | 3 days |
| Fast | Most staff | 7 days |
| Broad | Everyone else, lab carts last | 10 days |

Use **deadlines** with a **grace period** so devices install even when users never restart, and keep the feature update policy as the single source of truth for the Windows version.

Windows 11 Enterprise can receive **hotpatch** security updates through Windows Autopatch, reducing restarts to the quarterly baseline months.
`, quiz: [
        { q: "A critical security update must reach devices now, ahead of their normal deferral. Which policy?", c: ["Update ring pause", "Quality update expedite", "Feature update profile", "Driver update policy"], a: 1, why: "Expedite overrides deferrals for that update." },
        { q: "Which setting forces installation even if a user keeps postponing restarts?", c: ["Deferral period", "Deadline with a grace period", "Pause", "Delivery Optimization"], a: 1, why: "Deadlines force install and restart once the grace period ends." }
      ] },
      "md-lifecycle": { title: "Device actions and the device lifecycle", mins: 8, domain: D2, body: `
| Action | Keeps | Removes | Use |
| --- | --- | --- | --- |
| Sync | Everything | Nothing | Force a check-in now |
| Retire | Personal data | Company data, profiles, apps, management | A staff member leaves with a personal device |
| Wipe | Optionally enrollment and user data | Everything else (factory reset) | Lost devices, reassigning corporate hardware |
| Fresh Start | User data optionally | OEM apps, everything else reinstalled | Clean up a slow or bloated corporate PC |
| Autopilot reset | Entra join, enrollment, Wi-Fi | Personal files, apps, settings | Hand a laptop to the next student |
| Remote lock and passcode reset | Data | Nothing | Lost phone |
| BitLocker key rotation | Data | The old recovery key | After a key was disclosed |
| Collect diagnostics | Everything | Nothing | Pull logs without touching the device |

**Remote Help** gives the help desk role-based, logged remote sessions to Intune devices.

## Graph equivalents
Every action has an API: for example {{Sync-MgDeviceManagementManagedDevice -ManagedDeviceId <id>}}, which needs the **DeviceManagementManagedDevices.PrivilegedOperations** permission.

[[try:sync]]
`, tries: { sync: { goal: "From ADMIN-PC, connect to Graph with the right permission and send a sync to device NW-LT-0177 (Id 7c1d2e3f-2222-4a5b-8c9d-0e1f2a3b4c02).", net, devices: entraPc({ hostname: "ADMIN-PC" }), check: (c) => !!(c.lab.tenant.devices.find((d) => d.deviceName === "NW-LT-0177") || {}).syncRequested, hint: "{{Install-Module Microsoft.Graph}}, then {{Connect-MgGraph -Scopes DeviceManagementManagedDevices.PrivilegedOperations.All}} and {{Sync-MgDeviceManagementManagedDevice -ManagedDeviceId 7c1d2e3f-2222-4a5b-8c9d-0e1f2a3b4c02}}.", solution: ["Install-Module Microsoft.Graph -Scope CurrentUser", "Connect-MgGraph -Scopes DeviceManagementManagedDevices.PrivilegedOperations.All", "Sync-MgDeviceManagementManagedDevice -ManagedDeviceId 7c1d2e3f-2222-4a5b-8c9d-0e1f2a3b4c02"] } },
      quiz: [
        { q: "A teacher leaves and keeps her personal phone. Which action removes only district data?", c: ["Wipe", "Retire", "Fresh Start", "Autopilot reset"], a: 1, why: "Retire removes company data and management but leaves personal data." },
        { q: "A student laptop goes to the next student and must stay enrolled and joined. Which action?", c: ["Wipe", "Retire", "Autopilot reset", "Delete"], a: 2, why: "Autopilot reset keeps the device joined and enrolled." }
      ] },
      "md-platforms": { title: "iOS, iPadOS, Android and macOS", mins: 8, domain: D2, body: `
## Apple
| Need | Tool |
| --- | --- |
| Talk to Apple devices at all | The **Apple MDM push certificate** (renew every year with the same Apple ID) |
| Corporate iPads and Macs enrolled automatically | **Automated Device Enrollment** through Apple Business Manager or Apple School Manager, with an enrollment program token |
| Apps bought in volume | Apps and Books (volume purchase) location tokens |
| Shared iPads in classrooms | Shared iPad mode through Apple School Manager |
| Mac disk encryption and single sign-on | FileVault policies and Platform SSO |

## Android Enterprise
| Mode | Device |
| --- | --- |
| Fully managed | Corporate, one user |
| Dedicated | Corporate, kiosk or shared (formerly COSU) |
| Corporate-owned with work profile | Corporate, personal use allowed |
| Personally owned with work profile | Personal phone; work data in a separate profile |

Android management needs your tenant connected to **managed Google Play**.

!exam: An expired Apple push certificate stops management of every Apple device. Renew it with the same Apple ID, or you must re-enroll them all.
`, quiz: [
        { q: "Which Android Enterprise mode fits a shared library tablet?", c: ["Fully managed", "Dedicated", "Personally owned with work profile", "Corporate-owned with work profile"], a: 1, why: "Dedicated devices are for kiosks and shared use." },
        { q: "What must be renewed yearly, with the same Apple ID, to keep managing Apple devices?", c: ["The enrollment program token only", "The Apple MDM push certificate", "The managed Google Play binding", "The Company Portal app"], a: 1, why: "A push certificate renewed with a different Apple ID breaks management." }
      ] },
      "md-compliance": { title: "Compliance policies and Conditional Access", mins: 9, domain: D3, body: `
A **compliance policy** describes a healthy device. **Conditional Access** uses that verdict to allow or block access to apps such as email and the learning platform.

## Typical Windows compliance settings
| Area | Setting |
| --- | --- |
| Device health | BitLocker, Secure Boot, code integrity |
| Device properties | Minimum and maximum OS version |
| System security | Firewall, antivirus, antispyware, password rules |
| Microsoft Defender for Endpoint | Machine risk score at or under a level |

## Actions for noncompliance
Mark noncompliant immediately or after a grace period, email the user, remote lock, and finally retire.

## Tenant-wide compliance settings
- **Mark devices with no compliance policy assigned as**: set it to Not compliant so unmanaged gaps are visible.
- **Compliance status validity period** (30 days by default): devices that stop checking in become noncompliant.

## The Conditional Access link
A policy such as "Require device to be marked as compliant" for Exchange Online blocks a noncompliant laptop; the user sees why in the Company Portal and can fix it, then sync.

[[try:noncompliant]]
`, tries: { noncompliant: { goal: "List only the noncompliant devices in the tenant with Graph PowerShell.", net, devices: entraPc({ hostname: "ADMIN-PC" }), check: (c) => K.ran(c, /Get-MgDeviceManagementManagedDevice\b.*noncompliant/i), hint: "{{Connect-MgGraph -Scopes DeviceManagementManagedDevices.Read.All}}, then {{Get-MgDeviceManagementManagedDevice -Filter \"complianceState eq 'noncompliant'\"}}.", solution: ["Install-Module Microsoft.Graph -Scope CurrentUser", "Connect-MgGraph -Scopes DeviceManagementManagedDevices.Read.All", "Get-MgDeviceManagementManagedDevice -Filter \"complianceState eq 'noncompliant'\""] } },
      quiz: [
        { q: "Devices with no compliance policy show as compliant and slip past Conditional Access. What do you change?", c: ["The compliance status validity period", "Mark devices with no compliance policy assigned as Not compliant", "The device limit", "The update ring"], a: 1, why: "That tenant setting closes the gap." },
        { q: "What makes a device that stopped checking in become noncompliant after a while?", c: ["The compliance status validity period", "The ESP", "Windows Autopatch", "Retire"], a: 0, why: "After the validity period without check-in, the device is marked noncompliant." }
      ] },
      "md-endpoint-security": { title: "Endpoint security policies", mins: 9, domain: D3, body: `
The **Endpoint security** node holds focused policies for security teams.

| Policy | Covers |
| --- | --- |
| Antivirus | Microsoft Defender Antivirus settings, exclusions, tamper protection |
| Disk encryption | BitLocker (Windows) and FileVault (macOS) |
| Firewall | Profiles and rules for Windows Defender Firewall |
| Endpoint detection and response | Onboarding to **Microsoft Defender for Endpoint** |
| Attack surface reduction | ASR rules, app control for business, device control (USB), exploit protection |
| Account protection | Windows Hello for Business, Credential Guard, local group membership, LAPS |
| Endpoint Privilege Management | Lets standard users elevate approved apps (an Intune Suite capability) |
| Security baselines | Microsoft's recommended configurations for Windows, Defender, Edge and more |

## Defender for Endpoint and Intune
With the connector enabled, Defender sends each device's **risk level** to Intune, and a compliance policy can require "medium or lower". A compromised laptop is then blocked by Conditional Access automatically.

!tip: Turn on **attack surface reduction rules** in audit mode first, review the reports, then switch to block.

[[try:defender]]
`, tries: { defender: { goal: "PC1's Defender signatures are 9 days old. Check the status, update the signatures and run a quick scan.", net, devices: entraPc({ defender: { rtp: true, sigAge: 9, engine: "1.1.24090.11" } }), check: (c) => c.dev("PC1").cfg.defender.sigAge === 0 && K.ran(c, /Start-MpScan/i, "PC1"), hint: "{{Get-MpComputerStatus}}, {{Update-MpSignature}}, {{Start-MpScan -ScanType QuickScan}}.", solution: ["Get-MpComputerStatus", "Update-MpSignature", "Start-MpScan -ScanType QuickScan"] } },
      quiz: [
        { q: "Which endpoint security policy onboards devices to Microsoft Defender for Endpoint?", c: ["Antivirus", "Endpoint detection and response", "Firewall", "Account protection"], a: 1, why: "The EDR policy carries the onboarding package." },
        { q: "How should you introduce attack surface reduction rules safely?", c: ["Block mode for everyone at once", "Audit mode first, review, then block", "Only through Group Policy", "Disable them on staff devices"], a: 1, why: "Audit mode shows what would be blocked without breaking work." }
      ] },
      "md-bitlocker": { title: "BitLocker with Intune", mins: 8, domain: D3, body: `
## Silent encryption
An Intune disk encryption policy can encrypt Entra joined devices **without user interaction** when the device has a TPM, the policy allows standard users to enable encryption, and the recovery key is backed up to Entra ID before encryption completes.

| Setting | Recommended |
| --- | --- |
| Encryption method (OS drive) | XTS-AES 256 |
| Startup authentication | TPM only for most fleets; TPM plus PIN for higher risk |
| Recovery key | Store in Microsoft Entra ID, and do not enable BitLocker until it is stored |
| Client-driven recovery password rotation | On, so a used key is replaced automatically |

## Recovery
Help desk staff with the right role read keys in the Intune or Entra admin center (device, then Recovery keys). Users can see their own keys at the account portal on another device.

## Doing it by hand
~~~
Enable-BitLocker -MountPoint C: -EncryptionMethod XtsAes256 -RecoveryPasswordProtector -UsedSpaceOnly
$BLV = Get-BitLockerVolume -MountPoint C:
BackupToAAD-BitLockerKeyProtector -MountPoint C: -KeyProtectorId $BLV.KeyProtector[1].KeyProtectorId
~~~

[[try:escrow]]
`, tries: { escrow: { goal: "Encrypt PC1's C: drive with XTS-AES 256 and a recovery password, then back the recovery password up to Microsoft Entra ID.", net, devices: entraPc(), check: (c) => c.dev("PC1").cfg.bitlocker.C.status === "FullyEncrypted" && !!(c.lab.tenant.devices.find((d) => d.deviceName === "NW-LT-0177") || {}).bitlockerKey, hint: "Enable it, store the volume in a variable, then pass the recovery password protector's ID ({{$BLV.KeyProtector[1].KeyProtectorId}}) to {{BackupToAAD-BitLockerKeyProtector}}.", solution: ["Enable-BitLocker -MountPoint C: -EncryptionMethod XtsAes256 -RecoveryPasswordProtector -UsedSpaceOnly", "$BLV = Get-BitLockerVolume -MountPoint C:", "BackupToAAD-BitLockerKeyProtector -MountPoint C: -KeyProtectorId $BLV.KeyProtector[1].KeyProtectorId"] } },
      quiz: [{ q: "What must be true for Intune to encrypt an Entra joined device silently?", c: ["The user is a local administrator", "A TPM is present and the policy allows standard users to enable encryption", "The device is in a workgroup", "A PIN is required at startup"], a: 1, why: "Silent encryption relies on the TPM and needs no admin rights." }] },
      "md-laps": { title: "Windows LAPS with Intune", mins: 7, domain: D3, body: `
Windows LAPS gives every device its own rotating local administrator password. With Intune and Entra joined devices, the password is backed up to **Microsoft Entra ID**.

## Setup
1. Turn on **Enable Microsoft Entra Local Administrator Password Solution** in the Entra device settings.
2. Create an **account protection, LAPS** policy in Intune: backup directory = Microsoft Entra ID, password age, complexity and length, and the post-authentication action (reset the password, optionally sign out).
3. Assign it to a device group.

## Reading and rotating
- Admins with the right role see the password on the device's **Local admin password** page in Intune or Entra.
- The **Rotate local admin password** device action forces a new one.
- Graph PowerShell: {{Connect-MgGraph -Scopes DeviceLocalCredential.Read.All}} then {{Get-LapsAADPassword -DeviceIds NW-LT-0177 -IncludePasswords -AsPlainText}}.

!work: Pair LAPS with **Endpoint Privilege Management** or a just-in-time process so the help desk rarely needs the local admin password at all.
`, quiz: [{ q: "Where does Windows LAPS store passwords for Microsoft Entra joined devices managed by Intune?", c: ["In the local SAM only", "In Microsoft Entra ID", "In a GPO", "In the Company Portal"], a: 1, why: "The backup directory for Entra joined devices is Microsoft Entra ID." }] }
    },
    cards: [
      ["Three Entra device states", "Joined, hybrid joined, registered.", D1], ["First command for device identity", "dsregcmd /status", D1], ["MdmUrl filled in", "The device is enrolled in MDM.", D1],
      ["Default device limit per user", "5 (configurable up to 15).", D1], ["Enrollment Status Page", "Holds setup until tracked apps and policies install.", D1], ["Bulk enrollment", "Provisioning package from Windows Configuration Designer.", D1],
      ["Hybrid join needs", "Entra Connect sync of the computer, a service connection point, the Automatic-Device-Join task.", D1], ["Force auto-enrollment", "deviceenroller /c /AutoEnrollMDM", D1],
      ["Upload a hardware hash", "Get-WindowsAutopilotInfo -Online -GroupTag STAFF", D1], ["Group tag in Entra", "devicePhysicalIds value [OrderID]:TAG", D1],
      ["Autopilot modes", "User-driven, self-deploying, pre-provisioning; plus Autopilot device preparation.", D1], ["Autopilot reset keeps", "Entra join, enrollment and Wi-Fi; removes user data and apps.", D1],
      ["Rule for all Autopilot devices", "(device.devicePhysicalIds -any (_ -startsWith \"[ZTDid]\"))", D1], ["Filters versus dynamic groups", "Filters refine an assignment at apply time without new groups.", D1],
      ["Recommended hybrid Windows Hello model", "Cloud Kerberos trust.", D1], ["Settings catalog", "Default profile type; searchable settings.", D2], ["Custom OMA-URI", "Writes any CSP setting.", D2],
      ["Group Policy analytics", "Shows which GPO settings have Intune equivalents.", D2], ["Co-management workloads", "Compliance, configuration, Endpoint Protection, resource access, client apps, Office apps, Windows Update.", D2],
      ["Expedite", "Quality update policy that skips deferrals for one update.", D2], ["Deadline and grace period", "Force install and restart after users delay.", D2],
      ["Retire versus wipe", "Retire removes company data; wipe factory resets.", D2], ["Fresh Start", "Reinstalls Windows without OEM apps.", D2], ["Apple MDM push certificate", "Renew yearly with the same Apple ID.", D2],
      ["Android Enterprise dedicated", "Corporate kiosk or shared device.", D2], ["Compliance status validity period", "30 days by default.", D3], ["No policy assigned setting", "Mark devices with no compliance policy as Not compliant.", D3],
      ["Defender risk in compliance", "Require machine risk score at or under a level.", D3], ["Endpoint Privilege Management", "Lets standard users elevate approved apps.", D3], ["ASR rollout", "Audit first, then block.", D3],
      ["BitLocker method", "XTS-AES 256 for the OS drive.", D3], ["Escrow a BitLocker key by hand", "BackupToAAD-BitLockerKeyProtector with the recovery password protector ID.", D3], ["Entra LAPS read permission", "DeviceLocalCredential.Read.All", D3]
    ]
  });
})();
