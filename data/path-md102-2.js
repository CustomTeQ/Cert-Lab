/* MD-102 part 2: apps, automation, monitoring and troubleshooting lessons, more cards, and exam questions. */
(function () {
  const CL = window.CL; const K = CL.kit; const G = K.G;
  const D1 = "Prepare infrastructure for devices", D2 = "Manage and maintain devices", D3 = "Protect devices", D4 = "Manage and secure applications", D5 = "Optimize endpoint operations by using automation, monitoring, and reporting";
  const p = CL.data.paths.find((x) => x.id === "md102");
  const net = { tenant: CL.data.mdTenant() };
  const pc = (extra, files) => (L) => { K.ios(L, "SW1", "switch", 250, 70); K.pc(L, "PC1", 250, 220, { ip: "10.0.0.21", mask: "255.255.255.0", gw: "10.0.0.1", dns: ["10.0.0.5"] }, Object.assign({ hostname: "NW-LT-0177", join: "entra", mdm: { enrolled: true }, upn: "bortiz@northwindschools.org", files: files || {} }, extra || {})); K.link(L, "SW1", G("1/0/1"), "PC1"); return { start: "PC1", devices: ["PC1"] }; };
  Object.assign(p.lessons, {
    "md-apps": { title: "App types and assignments", mins: 9, domain: D4, body: `
## What you can deploy to Windows
| Type | Notes |
| --- | --- |
| Microsoft Store app (new) | Backed by **winget**; updates automatically; works for Store and many Win32 catalog apps |
| Microsoft 365 Apps | Built-in app type: channel, languages, which apps to include |
| Microsoft Edge | Built-in app type with channel choice |
| Windows app (Win32) | Any installer wrapped as **.intunewin**; detection rules, requirements, dependencies, supersedence |
| Line-of-business | Single MSI, MSIX or APPX files |
| Enterprise App Catalog | Prepackaged Win32 apps maintained by Microsoft (Enterprise App Management in the Intune Suite) |
| Web link | A shortcut to a web app |

## Assignment intents
| Intent | Result |
| --- | --- |
| Required | Installs automatically |
| Available for enrolled devices | Listed in the Company Portal for self-service |
| Uninstall | Removes it |

Use **filters** and **exclusion groups** to fine-tune, and **Delivery Optimization** so devices share downloads on the same network instead of each pulling from the internet.

[[try:winget]]

!work: Classroom carts are a great fit for **Available** assignments: teachers install the subject apps they need from the Company Portal without a ticket.
`, tries: { winget: { goal: "Install Mozilla Firefox on PC1 silently with winget, then confirm it appears in the installed list.", net, devices: pc(), check: (c) => c.dev("PC1").cfg.apps.some((a) => /firefox/i.test(a.name)) && K.ran(c, /winget\s+list/i, "PC1"), hint: "{{winget install --id Mozilla.Firefox --silent}} then {{winget list}}. This is the same engine the Microsoft Store app type uses.", solution: ["winget install --id Mozilla.Firefox --silent", "winget list"] } },
      quiz: [
        { q: "Which intent lists an app in the Company Portal without installing it?", c: ["Required", "Available for enrolled devices", "Uninstall", "Filter"], a: 1, why: "Available assignments are self-service." },
        { q: "Which app type is backed by winget and keeps itself updated?", c: ["Line-of-business MSI", "Microsoft Store app (new)", "Web link", "Win32 with a custom detection script"], a: 1, why: "The new Store app type uses the Windows Package Manager." }
      ] },
    "md-win32": { title: "Win32 apps: packaging, detection and supersedence", mins: 9, domain: D4, body: `
## Packaging
The **Microsoft Win32 Content Prep Tool** wraps a setup folder into one encrypted file:

~~~
IntuneWinAppUtil.exe -c C:\\Source\\Maps -s MapSetup.msi -o C:\\Output
~~~

## The settings that make or break it
| Setting | Get it right |
| --- | --- |
| Install command | Silent: {{msiexec /i MapSetup.msi /qn}} or the vendor's silent switch |
| Uninstall command | Silent too: {{msiexec /x {PRODUCT-CODE} /qn}} |
| Install behavior | System (for all users) or User |
| Requirements | Architecture, minimum Windows version, disk space, or a custom script |
| Detection rule | MSI product code, a file or folder, a registry value, or a script that writes to output and exits 0 |
| Dependencies | Install other apps first (a runtime, for example) |
| Supersedence | Replace or update an older app, optionally uninstalling it |

The **Intune Management Extension** installs Win32 apps and logs to {{C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs}} (IntuneManagementExtension.log and AppWorkload.log).

!exam: Most "install failed" or "installs every few hours" problems are a **detection rule** that never finds what the installer created.

[[try:package]]
`, tries: { package: { goal: "Package the mapping software in C:\\Source\\Maps (setup file MapSetup.msi) into C:\\Output.", net, devices: pc({}, { "c:\\source": "dir", "c:\\source\\maps": "dir", "c:\\source\\maps\\mapsetup.msi": "file" }), check: (c) => !!c.dev("PC1").cfg.files["c:\\output\\mapsetup.intunewin"], hint: "{{IntuneWinAppUtil -c C:\\Source\\Maps -s MapSetup.msi -o C:\\Output}}", solution: ["Get-ChildItem C:\\Source\\Maps", "IntuneWinAppUtil -c C:\\Source\\Maps -s MapSetup.msi -o C:\\Output"] } },
      quiz: [
        { q: "A Win32 app reinstalls every few hours and Intune reports it as not detected. What is the likely fault?", c: ["The install command", "The detection rule", "The assignment intent", "Delivery Optimization"], a: 1, why: "If detection never succeeds, Intune keeps trying to install." },
        { q: "Which feature replaces version 5 of an app with version 6, removing the old one?", c: ["Dependencies", "Supersedence", "Requirements", "Filters"], a: 1, why: "Supersedence updates or replaces apps, with optional uninstall." }
      ] },
    "md-mam": { title: "App protection and app configuration policies", mins: 8, domain: D4, body: `
## App protection policies (MAM)
They protect district data **inside apps**, with or without device enrollment: ideal for personal phones.

| Control | Example |
| --- | --- |
| Data transfer | Block copy and paste from Outlook to personal apps; save only to OneDrive or SharePoint |
| Access | Require an app PIN or biometrics; block jailbroken or rooted devices |
| Conditional launch | Minimum app or OS version; wipe data after too many failed PINs or long offline periods |
| Selective wipe | Remove only district data from the apps when someone leaves |

Policies exist for iOS and Android apps built with the Intune SDK (Outlook, Teams, OneDrive, Edge) and for **Microsoft Edge on Windows** for unmanaged personal PCs.

Pair them with Conditional Access **"Require app protection policy"** so only protected apps reach district email.

## App configuration policies
They pre-configure apps: server addresses, accounts, allowed sign-in domains.
- **Managed devices** channel for enrolled devices.
- **Managed apps** channel for MAM-only devices.

!exam: App protection works without enrollment. If a question says personal phones must not be enrolled, the answer is app protection plus Conditional Access.
`, quiz: [
        { q: "Staff use personal phones that must not be enrolled, but district email must stay in protected apps. What do you deploy?", c: ["A device compliance policy", "App protection policies with Conditional Access requiring them", "Automated Device Enrollment", "A Wi-Fi profile"], a: 1, why: "MAM protects data in apps without managing the device." },
        { q: "A staff member leaves. Which action removes district data from Outlook on her personal phone only?", c: ["Wipe", "Selective wipe through app protection", "Autopilot reset", "Fresh Start"], a: 1, why: "Selective wipe affects only managed app data." }
      ] },
    "md-reports": { title: "Reports, Endpoint analytics and remediations", mins: 8, domain: D5, body: `
## Where to look
| Report | Answers |
| --- | --- |
| Device compliance and noncompliant devices | Which devices fail which setting |
| Windows Update reports (feature, quality, expedite) | Who is behind and why |
| App install status | Per device and per user failures with error codes |
| Endpoint analytics | Startup performance, app reliability, battery health and Work from anywhere readiness, with scores against a baseline |
| Advanced analytics | Device query and anomaly detection (Intune Suite) |

## Remediations
A **detection script** checks for a problem; if it exits with code 1, the **remediation script** fixes it. Schedule them hourly or daily and watch results in the report. Common uses: restart a stuck service, clear a full cache, fix a registry value. Remediations need a Windows Enterprise (E3 or E5) or Education A3 or A5 license.

## Data out
Send Intune audit and operational logs to a **Log Analytics** workspace through diagnostic settings, query with KQL, or pull data with **Microsoft Graph** and the Intune data warehouse into Power BI.

!tip: Copilot in Intune can summarize a device's state and explain settings and error codes in plain language, which speeds up triage.
`, quiz: [
        { q: "Which feature runs a detection script and, if it finds a problem, a fix script on a schedule?", c: ["Platform scripts", "Remediations", "Configuration profiles", "Filters"], a: 1, why: "Remediations pair detection and remediation scripts." },
        { q: "Which report compares boot and sign-in times against a baseline?", c: ["Endpoint analytics startup performance", "Compliance report", "App install status", "Audit logs"], a: 0, why: "Startup performance is part of Endpoint analytics." }
      ] },
    "md-graph": { title: "Automate with Microsoft Graph PowerShell", mins: 9, domain: D5, body: `
Everything in the Intune admin center is an API call to **Microsoft Graph**. The Graph PowerShell SDK lets you script it.

~~~
Install-Module Microsoft.Graph -Scope CurrentUser
Connect-MgGraph -Scopes DeviceManagementManagedDevices.Read.All
Get-MgDeviceManagementManagedDevice -Filter "complianceState eq 'noncompliant'"
~~~

## Permissions are scopes
| Task | Scope |
| --- | --- |
| Read managed devices | DeviceManagementManagedDevices.Read.All |
| Sync, wipe, retire | DeviceManagementManagedDevices.PrivilegedOperations.All |
| Read configuration and compliance | DeviceManagementConfiguration.Read.All |
| Create groups | Group.ReadWrite.All |
| Read LAPS passwords | DeviceLocalCredential.Read.All |

Ask only for what the script needs (least privilege). An **Insufficient privileges** error means reconnecting with the missing scope. For unattended scripts, use an **app registration** with certificate authentication or a managed identity instead of your own account.

[[try:graph]]
`, tries: { graph: { goal: "Connect to Graph with read access to managed devices and list every device in the tenant.", net, devices: pc({ hostname: "ADMIN-PC" }), check: (c) => c.history.some((x) => /^Get-MgDeviceManagementManagedDevice\b/i.test(x.line) && (x.res.lines || []).some((l) => /NW-LT-0142/.test(l.t))), hint: "{{Install-Module Microsoft.Graph -Scope CurrentUser}}, {{Connect-MgGraph -Scopes DeviceManagementManagedDevices.Read.All}}, then {{Get-MgDeviceManagementManagedDevice}}.", solution: ["Install-Module Microsoft.Graph -Scope CurrentUser", "Connect-MgGraph -Scopes DeviceManagementManagedDevices.Read.All", "Get-MgDeviceManagementManagedDevice"] } },
      quiz: [{ q: "A script can list devices but fails to sync one with Insufficient privileges. What fixes it?", c: ["Reinstall the module", "Reconnect with DeviceManagementManagedDevices.PrivilegedOperations.All", "Use Get-MgDevice instead", "Enroll the admin PC"], a: 1, why: "Device actions need the privileged operations scope." }] },
    "md-troubleshoot": { title: "Troubleshoot enrollment, policy and apps", mins: 9, domain: D5, body: `
## A path through most tickets
| Question | Where to look |
| --- | --- |
| Is the device joined and enrolled? | {{dsregcmd /status}} (AzureAdJoined, MdmUrl), Settings, Accounts, Access work or school |
| Did it check in recently? | Device page in Intune (last check-in); force with Sync |
| Did the policy arrive and apply? | Per-setting status in the profile, **Event Viewer** under Applications and Services Logs, Microsoft, Windows, DeviceManagement-Enterprise-Diagnostics-Provider, Admin |
| Did the app install? | App install status report; IME logs in C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs |
| Is it compliant? | Device compliance page per setting; the Company Portal tells the user what to fix |
| Autopilot problem? | The ESP error, then the Autopilot diagnostics page during setup (Ctrl+Shift+D) |

## Collecting logs
- {{MdmDiagnosticsTool.exe -area "DeviceEnrollment;DeviceProvisioning;Autopilot" -cab C:\\Temp\\diag.cab}} gathers enrollment and Autopilot data.
- The **Collect diagnostics** device action uploads logs from a device to Intune without anyone touching it.

[[try:diag]]

!work: Write the ticket as you go: what dsregcmd showed, what the event log said, what you changed. The next person with the same model will thank you.
`, tries: { diag: { goal: "Collect enrollment and Autopilot diagnostics from PC1 into C:\\Temp\\diag.cab.", net, devices: pc(), check: (c) => !!c.dev("PC1").cfg.files["c:\\temp\\diag.cab"], hint: "{{MdmDiagnosticsTool -area \"DeviceEnrollment;DeviceProvisioning;Autopilot\" -cab C:\\Temp\\diag.cab}}", solution: ["MdmDiagnosticsTool -area \"DeviceEnrollment;DeviceProvisioning;Autopilot\" -cab C:\\Temp\\diag.cab"] } },
      quiz: [
        { q: "Which event log shows MDM policy processing errors on Windows?", c: ["System", "DeviceManagement-Enterprise-Diagnostics-Provider Admin", "Security", "Directory Service"], a: 1, why: "MDM policy delivery and errors are logged there." },
        { q: "Where do Win32 app installation logs live on the device?", c: ["C:\\Windows\\Logs\\CBS", "C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs", "C:\\Users\\Public\\Documents", "The registry Run key"], a: 1, why: "The Intune Management Extension writes IntuneManagementExtension.log and AppWorkload.log there." }
      ] }
  });
  p.cards.push(
    ["Microsoft Store app (new)", "winget-backed; updates itself.", D4], ["Win32 packaging tool", "IntuneWinAppUtil.exe -c source -s setup -o output", D4], ["Detection rule types", "MSI product code, file, registry, script.", D4],
    ["Supersedence", "Updates or replaces an app, optionally uninstalling the old one.", D4], ["Assignment intents", "Required, Available for enrolled devices, Uninstall.", D4], ["IME log folder", "C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs", D4],
    ["App protection policy", "Protects data inside apps, with or without enrollment.", D4], ["Selective wipe", "Removes only district data from managed apps.", D4], ["App configuration channels", "Managed devices and managed apps.", D4],
    ["Remediations", "Detection script plus remediation script on a schedule.", D5], ["Endpoint analytics", "Startup performance, app reliability, battery health, Work from anywhere.", D5],
    ["Graph scope to sync or wipe", "DeviceManagementManagedDevices.PrivilegedOperations.All", D5], ["Graph scope to read devices", "DeviceManagementManagedDevices.Read.All", D5],
    ["Unattended Graph scripts", "App registration with a certificate or a managed identity.", D5], ["MDM event log", "DeviceManagement-Enterprise-Diagnostics-Provider, Admin.", D5],
    ["Collect enrollment logs", "MdmDiagnosticsTool -area ... -cab path", D5], ["Autopilot diagnostics during setup", "Ctrl+Shift+D on the ESP.", D5]
  );
  CL.addQuestions([
    { id: "md10", obj: "2.1e", difficulty: 2, scenario: true, cert: "md-102", domain: "Manage and maintain devices", q: "New laptops should join Microsoft Entra ID, enroll in Intune and install apps before the user reaches the desktop. What do you configure?", c: ["Bulk enrollment and a device limit", "An Autopilot profile with the Enrollment Status Page", "Hybrid join and Group Policy", "A compliance policy"], a: 1, why: "Autopilot plus the ESP delivers a ready device." },
    { id: "md11", obj: "1.1d", difficulty: 2, scenario: false, cert: "md-102", domain: D1, q: "Which dynamic membership rule groups Autopilot devices registered with group tag LAB?", c: ["(device.displayName -startsWith \"LAB\")", "(device.devicePhysicalIds -any (_ -eq \"[OrderID]:LAB\"))", "(device.deviceOSType -eq \"LAB\")", "(user.department -eq \"LAB\")"], a: 1, why: "Group tags appear as [OrderID] physical IDs." },
    { id: "md12", obj: "1.2b", difficulty: 3, scenario: true, cert: "md-102", domain: D1, q: "Hybrid joined PCs never appear in Intune. Users are in the MDM user scope. What is most likely missing?", c: ["The Apple push certificate", "The Group Policy for automatic MDM enrollment", "A feature update profile", "A device limit restriction"], a: 1, why: "Hybrid joined devices enroll through the auto-enrollment Group Policy task." },
    { id: "md13", obj: "2.1b", difficulty: 2, scenario: true, cert: "md-102", domain: "Manage and maintain devices", q: "Shared library kiosks must deploy without anyone signing in. Which Autopilot mode?", c: ["User-driven", "Self-deploying", "Pre-provisioning", "Existing devices"], a: 1, why: "Self-deploying mode needs no user." },
    { id: "md20", obj: "2.2", difficulty: 2, scenario: false, cert: "md-102", domain: D2, q: "Two profiles set the same setting to different values on a device. What does Intune report?", c: ["The newest wins", "A conflict, and neither applies", "The device-targeted one wins", "The user-targeted one wins"], a: 1, why: "Conflicting values are reported as a conflict." },
    { id: "md21", obj: "L2.x", difficulty: 2, scenario: false, cert: "md-102", domain: D2, q: "Which co-management capability shows Configuration Manager devices in the Intune admin center without moving workloads?", c: ["Pilot Intune", "Tenant attach", "Bulk enrollment", "Autopatch"], a: 1, why: "Tenant attach uploads device records for visibility and actions." },
    { id: "md22", obj: "3.2b", difficulty: 2, scenario: true, cert: "md-102", domain: "Protect devices", q: "Devices must stay on Windows 11 24H2 until IT approves the next version. Which policy controls this?", c: ["An update ring deferral", "A feature updates policy", "A quality update expedite", "A driver update policy"], a: 1, why: "Feature update policies pin the version." },
    { id: "md23", obj: "2.4a", difficulty: 2, scenario: true, cert: "md-102", domain: D2, q: "A corporate laptop full of OEM software should be cleaned while keeping the user's files. Which action?", c: ["Wipe", "Fresh Start with user data retained", "Retire", "Delete"], a: 1, why: "Fresh Start reinstalls Windows without OEM apps and can keep user data." },
    { id: "md30", obj: "1.3e", difficulty: 1, scenario: true, cert: "md-102", domain: "Prepare infrastructure for devices", q: "Only compliant devices may open district email. What enforces this?", c: ["A compliance policy alone", "A compliance policy plus Conditional Access requiring a compliant device", "An app configuration policy", "A device limit"], a: 1, why: "Compliance reports the state; Conditional Access acts on it." },
    { id: "md31", obj: "3.1b", difficulty: 1, scenario: false, cert: "md-102", domain: D3, q: "Where should BitLocker recovery keys for Entra joined devices be stored?", c: ["A file share", "Microsoft Entra ID", "The local registry", "An Intune app configuration policy"], a: 1, why: "Disk encryption policies back keys up to Entra ID." },
    { id: "md32", obj: "3.1f", difficulty: 2, scenario: true, cert: "md-102", domain: D3, q: "A laptop with an active threat should lose access automatically. What connects the threat to access control?", c: ["Defender for Endpoint risk level in the compliance policy", "A Wi-Fi profile", "An update ring", "A filter"], a: 0, why: "Defender sends the risk level to Intune; compliance and Conditional Access act on it." },
    { id: "md33", obj: "1.3g", difficulty: 2, scenario: false, cert: "md-102", domain: "Prepare infrastructure for devices", q: "Which Graph permission reads Windows LAPS passwords stored in Microsoft Entra ID?", c: ["Device.Read.All", "DeviceLocalCredential.Read.All", "Group.Read.All", "DeviceManagementApps.Read.All"], a: 1, why: "LAPS passwords are device local credentials." },
    { id: "md40", obj: "4.1b", difficulty: 2, scenario: true, cert: "md-102", domain: D4, q: "A Win32 app needs the Visual C++ runtime installed first. What do you configure?", c: ["Supersedence", "A dependency", "A requirement rule", "A filter"], a: 1, why: "Dependencies install other apps before this one." },
    { id: "md41", obj: "4.1a", difficulty: 1, scenario: false, cert: "md-102", domain: D4, q: "Which file format does Intune need for a Windows app (Win32)?", c: [".msix", ".intunewin", ".appx", ".zip"], a: 1, why: "The Content Prep Tool wraps the installer into .intunewin." },
    { id: "md42", obj: "4.2a", difficulty: 2, scenario: true, cert: "md-102", domain: D4, q: "Copy and paste from Outlook to personal apps must be blocked on personal phones. Which policy?", c: ["Device configuration", "App protection policy", "Compliance policy", "Enrollment restriction"], a: 1, why: "Data transfer restrictions are part of app protection." },
    { id: "md50", obj: "5.2c", difficulty: 2, scenario: true, cert: "md-102", domain: D5, q: "A service on student laptops keeps stopping. You want it detected and restarted automatically each day. What do you use?", c: ["A platform script", "Remediations", "A compliance policy", "Endpoint analytics"], a: 1, why: "Remediations detect and fix on a schedule." },
    { id: "md51", obj: "5.1a", difficulty: 2, scenario: true, cert: "md-102", domain: D5, q: "A nightly Graph script must run without anyone signing in. How should it authenticate?", c: ["With a help desk account and password", "With an app registration using a certificate, or a managed identity", "With device code flow each night", "It cannot"], a: 1, why: "Unattended automation uses application identities." },
    { id: "md52", obj: "2.4g", difficulty: 1, scenario: false, cert: "md-102", domain: "Manage and maintain devices", q: "Which tool collects enrollment, provisioning and Autopilot logs into a single cab file on the device?", c: ["dsregcmd /status", "MdmDiagnosticsTool", "gpresult", "winget"], a: 1, why: "MdmDiagnosticsTool gathers MDM diagnostics by area." }
  ]);
})();
