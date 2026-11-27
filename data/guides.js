/* Home lab guides: step-by-step builds for your own Hyper-V lab, Packet Tracer or a free trial tenant. Nothing here touches production. */
window.CL.data.guideRules = [
 "Use an isolated lab: a Hyper-V internal or private switch, Windows Sandbox, Packet Tracer, or a personal free-tier cloud account.",
 "Never connect a lab domain controller, DHCP server or rogue switch to the district network.",
 "Use throwaway accounts and fake data. No real student or staff information in a lab.",
 "Commands marked read-only are safe to run on a work PC to observe. Everything else stays in the lab.",
 "Snapshot (checkpoint) the VM before each lab so you can roll back."
];
window.CL.data.guides = [
 {
  "id": "lab-hyperv",
  "area": "Lab foundation",
  "title": "Build a free Windows lab on your own PC with Hyper-V",
  "certs": [
   "az-802",
   "md-102",
   "serverplus",
   "aplus"
  ],
  "time": "60-90 min",
  "goal": "A reusable lab: one Windows Server 2025 evaluation VM and one Windows 11 Enterprise evaluation VM on a private virtual switch.",
  "steps": [
   {
    "k": "do",
    "t": "Enable Hyper-V on a Windows 11 Pro, Enterprise or Education PC with 16 GB RAM or more (Settings > Optional features > More Windows features > Hyper-V). Reboot."
   },
   {
    "k": "cmd",
    "t": "New-VMSwitch -Name LabInternal -SwitchType Internal",
    "note": "Internal switch: VMs talk to each other and the host only. Nothing reaches the district network."
   },
   {
    "k": "do",
    "t": "Download evaluation ISOs from the Microsoft Evaluation Center: Windows Server 2025 (180-day) and Windows 11 Enterprise (90-day)."
   },
   {
    "k": "cmd",
    "t": "New-VM -Name DC01 -MemoryStartupBytes 4GB -Generation 2 -NewVHDPath C:\\Lab\\DC01.vhdx -NewVHDSizeBytes 60GB -SwitchName LabInternal\nAdd-VMDvdDrive -VMName DC01 -Path C:\\ISO\\WindowsServer2025.iso\nSet-VMFirmware -VMName DC01 -FirstBootDevice (Get-VMDvdDrive -VMName DC01)"
   },
   {
    "k": "cmd",
    "t": "New-VM -Name WIN11-01 -MemoryStartupBytes 4GB -Generation 2 -NewVHDPath C:\\Lab\\WIN11-01.vhdx -NewVHDSizeBytes 60GB -SwitchName LabInternal\nSet-VMKeyProtector -VMName WIN11-01 -NewLocalKeyProtector\nEnable-VMTPM -VMName WIN11-01",
    "note": "Windows 11 needs a virtual TPM. Generation 2 plus Enable-VMTPM satisfies the installer."
   },
   {
    "k": "do",
    "t": "Install both operating systems. Give DC01 a static IP of 192.168.50.10/24 with DNS pointing to itself. Give WIN11-01 DHCP for now."
   },
   {
    "k": "check",
    "t": "From WIN11-01, ping 192.168.50.10. From the host, confirm Get-VM shows both running."
   },
   {
    "k": "cmd",
    "t": "Checkpoint-VM -Name DC01 -SnapshotName 'Clean install'\nCheckpoint-VM -Name WIN11-01 -SnapshotName 'Clean install'",
    "note": "Every lab below starts from these checkpoints."
   }
  ]
 },
 {
  "id": "lab-ad",
  "area": "Active Directory",
  "title": "Promote a domain controller, build OUs, and apply your first Group Policy",
  "certs": [
   "az-802",
   "serverplus"
  ],
  "time": "60 min",
  "goal": "A working lab domain (lab.local) with a school-style OU structure and one GPO you can verify with gpresult.",
  "steps": [
   {
    "k": "cmd",
    "t": "Install-WindowsFeature AD-Domain-Services -IncludeManagementTools\nInstall-ADDSForest -DomainName lab.local -DomainNetbiosName LAB -InstallDns -SafeModeAdministratorPassword (Read-Host -AsSecureString 'DSRM password')",
    "note": "Run on DC01. It reboots when done. The DSRM password is for Directory Services Restore Mode; store it in the lab notes."
   },
   {
    "k": "cmd",
    "t": "New-ADOrganizationalUnit -Name 'Schools' -Path 'DC=lab,DC=local'\nNew-ADOrganizationalUnit -Name 'Lincoln ES' -Path 'OU=Schools,DC=lab,DC=local'\n'Staff','Students','Computers','Labs' | ForEach-Object { New-ADOrganizationalUnit -Name $_ -Path 'OU=Lincoln ES,OU=Schools,DC=lab,DC=local' }"
   },
   {
    "k": "cmd",
    "t": "New-ADUser -Name 'Test Teacher' -SamAccountName tteacher -Path 'OU=Staff,OU=Lincoln ES,OU=Schools,DC=lab,DC=local' -AccountPassword (Read-Host -AsSecureString 'pw') -Enabled $true\nNew-ADUser -Name 'Test Student' -SamAccountName tstudent -Path 'OU=Students,OU=Lincoln ES,OU=Schools,DC=lab,DC=local' -AccountPassword (Read-Host -AsSecureString 'pw') -Enabled $true"
   },
   {
    "k": "cmd",
    "t": "New-GPO -Name 'Students - Lock screen timeout' | New-GPLink -Target 'OU=Students,OU=Lincoln ES,OU=Schools,DC=lab,DC=local'\nSet-GPRegistryValue -Name 'Students - Lock screen timeout' -Key 'HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop' -ValueName ScreenSaveTimeOut -Type String -Value 300\nSet-GPRegistryValue -Name 'Students - Lock screen timeout' -Key 'HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop' -ValueName ScreenSaverIsSecure -Type String -Value 1",
    "note": "A user-side GPO. It applies to user objects in the Students OU, not to computers. That is the AZ-802 trap."
   },
   {
    "k": "cmd",
    "t": "Add-Computer -DomainName lab.local -OUPath 'OU=Labs,OU=Lincoln ES,OU=Schools,DC=lab,DC=local' -Credential LAB\\Administrator -Restart",
    "note": "Run on WIN11-01 after setting its DNS to 192.168.50.10. This is the domain join."
   },
   {
    "k": "check",
    "t": "Log on to WIN11-01 as LAB\\tstudent and run: gpresult /r   (read-only). The Students GPO should be listed under Applied Group Policy Objects for the user."
   },
   {
    "k": "check",
    "t": "On DC01 run: Get-ADComputer WIN11-01 | Select DistinguishedName   (read-only). Confirm it landed in the Labs OU."
   },
   {
    "k": "cleanup",
    "t": "Restore-VMCheckpoint when you want to redo the lab, or keep this state as your 'Domain built' checkpoint."
   }
  ]
 },
 {
  "id": "lab-domainjoin",
  "area": "Domain joins",
  "title": "Troubleshoot a failing domain join and use offline domain join",
  "certs": [
   "az-802",
   "ccst-it",
   "aplus"
  ],
  "time": "40 min",
  "goal": "Reproduce the three common join failures (DNS, time skew, duplicate name) and practice djoin for devices imaged off-network.",
  "steps": [
   {
    "k": "do",
    "t": "On WIN11-01 (a clone from the clean checkpoint), set DNS to 8.8.8.8 and attempt to join lab.local. Read the error: it cannot find a DC. This is what happens when a PC keeps a public DNS server."
   },
   {
    "k": "cmd",
    "t": "nslookup -type=SRV _ldap._tcp.dc._msdcs.lab.local",
    "note": "Read-only. With the wrong DNS this fails; with 192.168.50.10 it returns DC01. Memorize this check."
   },
   {
    "k": "cmd",
    "t": "w32tm /query /status\nw32tm /stripchart /computer:192.168.50.10 /samples:3",
    "note": "Read-only. Kerberos tolerates 5 minutes of skew by default. Set the VM clock 10 minutes off and watch the join fail."
   },
   {
    "k": "cmd",
    "t": "djoin /provision /domain lab.local /machine LAB-PC-07 /machineou 'OU=Labs,OU=Lincoln ES,OU=Schools,DC=lab,DC=local' /savefile C:\\Lab\\LAB-PC-07.txt",
    "note": "Run on DC01. Creates the computer object and a blob you can apply to a PC that is not yet on the network (imaging bench)."
   },
   {
    "k": "cmd",
    "t": "djoin /requestODJ /loadfile C:\\Lab\\LAB-PC-07.txt /windowspath %SystemRoot% /localos",
    "note": "Run on the target PC, then reboot. The PC is joined without ever contacting the DC during setup."
   },
   {
    "k": "check",
    "t": "Test-ComputerSecureChannel -Verbose   (read-only on the joined PC). True means the trust is healthy. Add -Repair -Credential LAB\\Administrator to fix a broken secure channel without unjoining."
   }
  ]
 },
 {
  "id": "lab-imaging",
  "area": "Imaging and deployment",
  "title": "Modern deployment without MDT: provisioning packages and Autopilot device preparation",
  "certs": [
   "md-102",
   "aplus"
  ],
  "time": "60 min",
  "goal": "Understand the three current deployment paths for Windows 11 and try the two you can do for free.",
  "steps": [
   {
    "k": "do",
    "t": "Know the landscape: MDT is deprecated and does not support Windows 11 24H2 and later. Current options are (1) Windows Autopilot device preparation with Intune, (2) provisioning packages from Windows Configuration Designer, (3) third-party or community tools like OSDCloud for bare-metal reinstalls."
   },
   {
    "k": "do",
    "t": "Install Windows Configuration Designer from the Microsoft Store on your host. Create a 'Provision desktop devices' package: rename PC with a serial-based pattern, set a local admin, add a Wi-Fi profile, and optionally join a lab domain."
   },
   {
    "k": "do",
    "t": "Copy the .ppkg to a USB stick. Boot WIN11-01 from a clean checkpoint to the out-of-box experience and insert the USB. Windows offers to apply the package. Watch what it configures."
   },
   {
    "k": "do",
    "t": "Sign up for a free Microsoft 365 Developer or Intune trial tenant (personal, not district). In Intune, create an Autopilot device preparation policy, a device group and a user group. Read the required OS version and the 'Autopilot device preparation' prerequisites page."
   },
   {
    "k": "cmd",
    "t": "Install-Script Get-WindowsAutopilotInfo -Force\nGet-WindowsAutopilotInfo -OutputFile C:\\Lab\\hash.csv",
    "note": "Run inside the Windows 11 VM at the OOBE command prompt (Shift+F10). This collects the hardware hash for classic Autopilot registration. Device preparation does not need the hash, which is one reason Microsoft is pushing it."
   },
   {
    "k": "check",
    "t": "Explain in one sentence each: when you would use device preparation vs a provisioning package vs a bare-metal tool. Ask the assistant to check your answer."
   },
   {
    "k": "cleanup",
    "t": "Delete the trial tenant devices when done; the trial expires on its own."
   }
  ]
 },
 {
  "id": "lab-gpo-printers",
  "area": "Printer policies",
  "title": "Deploy printers with Group Policy Preferences and test Windows protected print",
  "certs": [
   "az-802",
   "aplus",
   "md-102"
  ],
  "time": "45 min",
  "goal": "Deploy a shared printer to a user group with item-level targeting, then see what Windows protected print mode blocks.",
  "steps": [
   {
    "k": "do",
    "t": "On DC01, add the Print and Document Services role and install a printer using the 'Microsoft Print to PDF' or a generic IPP driver on a fake TCP/IP port (192.168.50.200). Share it as LAB-LINCOLN-OFFICE."
   },
   {
    "k": "do",
    "t": "Create a GPO 'Printers - Lincoln ES' linked to the Lincoln ES OU. Under User Configuration > Preferences > Control Panel Settings > Printers, add a Shared Printer action 'Update' pointing to \\\\DC01\\LAB-LINCOLN-OFFICE. In Common, enable Item-level targeting for a security group 'Lincoln-Staff'."
   },
   {
    "k": "cmd",
    "t": "gpupdate /force\nGet-Printer | Select Name, PortName, DriverName",
    "note": "Run on WIN11-01 as tteacher (after adding tteacher to Lincoln-Staff). Read-only list. The printer should appear only for group members."
   },
   {
    "k": "do",
    "t": "Now enable Computer Configuration > Policies > Administrative Templates > Printers > 'Configure Windows protected print' on a test GPO linked to the Labs OU. Reboot WIN11-01."
   },
   {
    "k": "check",
    "t": "Try to install a vendor driver (any .inf) on WIN11-01. It is blocked: protected print mode allows only the inbox IPP class driver. Note which of your real printers would break. This is what Microsoft is moving toward as the default."
   },
   {
    "k": "cmd",
    "t": "Get-PrinterDriver | Select Name, Manufacturer, DriverVersion\nGet-WmiObject Win32_Printer | Select Name, PortName, Shared",
    "note": "Read-only. Fine to run on a work PC to inventory which drivers are third-party today."
   },
   {
    "k": "cleanup",
    "t": "Unlink the protected print GPO before moving on, or keep a separate checkpoint."
   }
  ]
 },
 {
  "id": "lab-win11-troubleshoot",
  "area": "Troubleshooting",
  "title": "Windows 11 troubleshooting toolkit: boot, profile, update and network faults",
  "certs": [
   "aplus",
   "ccst-it",
   "md-102"
  ],
  "time": "45 min",
  "goal": "Practice the diagnostic commands you will use on real tickets, inside a VM where breaking things is fine.",
  "steps": [
   {
    "k": "cmd",
    "t": "Get-WinEvent -LogName System -MaxEvents 50 | Where-Object LevelDisplayName -in 'Error','Critical' | Format-Table TimeCreated, Id, ProviderName, Message -Wrap",
    "note": "Read-only. Your first look at any 'it just stopped working' ticket."
   },
   {
    "k": "cmd",
    "t": "DISM /Online /Cleanup-Image /RestoreHealth\nsfc /scannow",
    "note": "Repairs component store and system files. Safe, but takes 10-20 minutes."
   },
   {
    "k": "cmd",
    "t": "Get-WindowsUpdateLog\nGet-HotFix | Sort InstalledOn -Descending | Select -First 10",
    "note": "Read-only. Lists recent updates so you can correlate a problem with a KB."
   },
   {
    "k": "cmd",
    "t": "ipconfig /all\nipconfig /flushdns\nnslookup lab.local\nTest-NetConnection 192.168.50.10 -Port 389\nnetsh wlan show wlanreport",
    "note": "Read-only diagnostics except flushdns, which is harmless. wlanreport creates an HTML timeline of Wi-Fi disconnects."
   },
   {
    "k": "do",
    "t": "Break it on purpose: rename C:\\Users\\tstudent to tstudent.old while logged in as Administrator, then log in as tstudent and observe the temporary profile message. Fix it by deleting the profile under System Properties > Advanced > User Profiles."
   },
   {
    "k": "cmd",
    "t": "bcdedit /enum\nreagentc /info",
    "note": "Read-only. Confirms the boot configuration and whether Windows RE is enabled before you need it."
   },
   {
    "k": "check",
    "t": "Write a one-line ticket note for each fault you reproduced: symptom, cause, fix. That habit is on the A+ Core 2 operational procedures objectives."
   }
  ]
 },
 {
  "id": "lab-network",
  "area": "Networking",
  "title": "Build a two-building school network in Cisco Packet Tracer",
  "certs": [
   "ccna",
   "ccst-net",
   "netplus"
  ],
  "time": "90 min",
  "goal": "Two sites, VLANs for staff, students and devices, a router-on-a-stick, DHCP relay and an ACL that keeps students off staff systems.",
  "steps": [
   {
    "k": "do",
    "t": "Install Cisco Packet Tracer (free with a Skills for All account). Place two 2960 switches, one router, one server and six PCs."
   },
   {
    "k": "cmd",
    "t": "vlan 10\n name Staff\nvlan 20\n name Students\nvlan 30\n name Devices\ninterface range fa0/1-8\n switchport mode access\n switchport access vlan 20\ninterface gi0/1\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30",
    "note": "Access switch config. Trunk to the router carries all three VLANs."
   },
   {
    "k": "cmd",
    "t": "interface gi0/0.10\n encapsulation dot1Q 10\n ip address 10.1.10.1 255.255.255.0\ninterface gi0/0.20\n encapsulation dot1Q 20\n ip address 10.1.20.1 255.255.254.0\n ip helper-address 10.1.10.50",
    "note": "Router-on-a-stick. Students get a /23 (510 hosts). The helper address relays DHCP broadcasts to the server in the staff VLAN."
   },
   {
    "k": "cmd",
    "t": "ip access-list extended STUDENT-IN\n permit udp any host 10.1.10.50 eq 67\n permit udp any host 10.1.10.50 eq 53\n deny ip 10.1.20.0 0.0.1.255 10.1.10.0 0.0.0.255\n permit ip any any\ninterface gi0/0.20\n ip access-group STUDENT-IN in",
    "note": "Students can reach DHCP and DNS on the server but nothing else in the staff VLAN. Order matters: permits before the deny."
   },
   {
    "k": "check",
    "t": "From a student PC: ping the staff server (should fail) and ping 8.8.8.8 via a simulated ISP (should pass). Run 'show ip dhcp binding' on the server and 'show interfaces trunk' on the switch."
   },
   {
    "k": "cmd",
    "t": "ip dhcp snooping\nip dhcp snooping vlan 20\ninterface gi0/1\n ip dhcp snooping trust",
    "note": "Stretch goal: stop a rogue DHCP server plugged into a classroom jack."
   }
  ]
 },
 {
  "id": "lab-intune",
  "area": "Device management",
  "title": "Intune trial: compliance, Conditional Access and a Win32 app",
  "certs": [
   "md-102",
   "sc-300",
   "sc-900"
  ],
  "time": "60 min",
  "goal": "In a personal trial tenant, enroll the Windows 11 VM, require BitLocker for compliance, block Outlook on non-compliant devices, and deploy one app.",
  "steps": [
   {
    "k": "do",
    "t": "Use a free Microsoft 365 E5 developer tenant or Intune trial. Never use district credentials. Create a test user and license them for Intune and Entra ID P1."
   },
   {
    "k": "do",
    "t": "On WIN11-01 (clean checkpoint, not domain joined), sign in during OOBE with the test user to Entra-join and auto-enroll. Confirm the device appears in Intune > Devices."
   },
   {
    "k": "do",
    "t": "Create a compliance policy: require BitLocker, Secure Boot, Defender antivirus on. Assign to All Devices. Mark non-compliant after 1 day."
   },
   {
    "k": "do",
    "t": "Create a Conditional Access policy: users = test user; cloud apps = Office 365; grant = require device to be marked compliant. Report-only first, then On."
   },
   {
    "k": "cmd",
    "t": "IntuneWinAppUtil.exe -c C:\\Lab\\7zip -s 7z2409-x64.exe -o C:\\Lab\\Out",
    "note": "Run on the host with the Win32 Content Prep Tool. Then upload the .intunewin, set install command '7z2409-x64.exe /S' and a detection rule on the uninstall registry key."
   },
   {
    "k": "check",
    "t": "On the VM run: dsregcmd /status   (read-only). AzureAdJoined should be YES and MDM URL populated. Open Company Portal and sync; the app should install within minutes."
   },
   {
    "k": "cmd",
    "t": "Get-BitLockerVolume | Select MountPoint, VolumeStatus, ProtectionStatus\nGet-MpComputerStatus | Select AMServiceEnabled, RealTimeProtectionEnabled",
    "note": "Read-only. These are the exact signals the compliance policy reads."
   }
  ]
 },
 {
  "id": "lab-aws",
  "area": "Cloud",
  "title": "AWS Free Tier: IAM, S3 lifecycle and a patched EC2 instance",
  "certs": [
   "clf",
   "saa",
   "soa"
  ],
  "time": "60 min",
  "goal": "A personal AWS account with MFA on root, an IAM user with least privilege, an S3 bucket with lifecycle to Glacier, and one EC2 instance managed by Systems Manager. Then tear it all down.",
  "steps": [
   {
    "k": "do",
    "t": "Create a personal AWS account. Immediately enable MFA on the root user and create a billing alarm (AWS Budgets, $5 threshold)."
   },
   {
    "k": "do",
    "t": "Create an IAM user 'labadmin' in a group with AdministratorAccess for the lab, with MFA. Stop using root."
   },
   {
    "k": "cmd",
    "t": "aws s3 mb s3://certlab-backups-$RANDOM --region us-west-2\naws s3api put-bucket-lifecycle-configuration --bucket <bucket> --lifecycle-configuration '{\"Rules\":[{\"ID\":\"to-deep-archive\",\"Status\":\"Enabled\",\"Filter\":{},\"Transitions\":[{\"Days\":30,\"StorageClass\":\"DEEP_ARCHIVE\"}]}]}'",
    "note": "AWS CLI with the labadmin profile. Replace <bucket> with the name printed by the first command."
   },
   {
    "k": "do",
    "t": "Launch a t3.micro (free tier) Windows or Amazon Linux instance with an IAM role that includes AmazonSSMManagedInstanceCore. No key pair needed: connect through Session Manager."
   },
   {
    "k": "cmd",
    "t": "aws ssm describe-instance-information --query 'InstanceInformationList[].{Id:InstanceId,Ping:PingStatus,Platform:PlatformName}'\naws ssm send-command --document-name AWS-RunPatchBaseline --targets Key=instanceids,Values=<instance-id> --parameters Operation=Scan",
    "note": "Read-only scan. This is the CloudOps way to patch at scale."
   },
   {
    "k": "check",
    "t": "In CloudWatch, create an alarm on CPUUtilization > 80% for 5 minutes with an SNS email. Stress the instance and confirm the email arrives."
   },
   {
    "k": "cleanup",
    "t": "Terminate the instance, empty and delete the bucket, delete the alarm. Check Billing the next day to confirm $0."
   }
  ]
 },
 {
  "id": "lab-azure",
  "area": "Cloud",
  "title": "Azure free account: resource groups, a VNet, a VM and Azure Backup",
  "certs": [
   "az-900",
   "az-104",
   "az-802"
  ],
  "time": "60 min",
  "goal": "Deploy a small Windows Server VM in a locked-down VNet, back it up with a Recovery Services vault, then delete the resource group in one step.",
  "steps": [
   {
    "k": "do",
    "t": "Create a personal Azure free account. Set a budget alert in Cost Management for $5."
   },
   {
    "k": "cmd",
    "t": "az group create -n rg-lab -l westus2\naz network vnet create -g rg-lab -n vnet-lab --address-prefix 10.50.0.0/16 --subnet-name snet-servers --subnet-prefix 10.50.1.0/24\naz network nsg create -g rg-lab -n nsg-servers\naz network nsg rule create -g rg-lab --nsg-name nsg-servers -n allow-rdp-from-me --priority 100 --source-address-prefixes $(curl -s ifconfig.me) --destination-port-ranges 3389 --access Allow --protocol Tcp",
    "note": "Azure CLI. RDP is allowed only from your current public IP."
   },
   {
    "k": "cmd",
    "t": "az vm create -g rg-lab -n vm-lab-dc -image Win2025Datacenter --size Standard_B2s --vnet-name vnet-lab --subnet snet-servers --nsg nsg-servers --admin-username labadmin",
    "note": "B2s is in the free trial allowance for a limited number of hours. Deallocate when idle."
   },
   {
    "k": "do",
    "t": "In the portal, create a Recovery Services vault in rg-lab and enable backup for the VM with the default policy. Run an on-demand backup."
   },
   {
    "k": "check",
    "t": "az vm list -g rg-lab -d --query '[].{Name:name,IP:publicIps,State:powerState}' -o table   (read-only). RDP in, then confirm the backup job completed in the vault."
   },
   {
    "k": "cleanup",
    "t": "Disable backup and delete backup data in the vault first (soft delete may hold it 14 days), then: az group delete -n rg-lab --yes"
   }
  ]
 }
];
