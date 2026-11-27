# CustomTeQ Cert Lab

Hands-on certification training that runs entirely in the browser. Short lessons in exam-domain order, typed command labs that check your work as you go, flashcards on a spaced review schedule, a timed exam simulator, and progress you can carry between devices.

No accounts, no server, no build step: it is plain HTML, CSS and JavaScript.

---

## 📚 What is inside

| Path | Lessons | Try it exercises | Labs | Flashcards | Exam questions |
| --- | --- | --- | --- | --- | --- |
| Cisco CCNA 200-301 | 37 | 19 | 15 | 69 | 31 |
| CompTIA Network+ N10-009 | 22 | 10 | 6 | 38 | 27 |
| Microsoft AZ-802 Administering Windows Server | 27 | 23 | 8 | 69 | 32 |
| Microsoft MD-102 Endpoint Administrator | 21 | 12 | 5 | 50 | 25 |

Plus:

- 🗂️ **15 more certification tracks** (Security+, CCNP ENCOR, A+, Azure, AWS, ITIL and others) with exam facts, domains, a study plan and practice questions
- 🧭 **Console atlas** inside the AZ-802 path: where each task lives in Server Manager, ADUC, DNS, DHCP, Group Policy Management and more
- 🎁 **December lab calendar**: 25 daily challenges
- 🏆 **Progress and rank**: points, levels, streaks and badges, stored in your browser
- 🗓️ **Study planner** and a **roadmap** with career context

---

## 🖥️ The simulated devices

Labs run against simulated devices that answer like the real ones and keep real state.

| Device | Highlights |
| --- | --- |
| Cisco IOS XE routers and switches | VLANs, trunks, EtherChannel, spanning tree, OSPF, HSRP, ACLs, NAT, DHCP, SSH, show commands, `?` help |
| Windows 11 and Windows Server 2025 | PowerShell and cmd: AD DS, DNS, DHCP and failover, Group Policy, Hyper-V, SMB and NTFS, FSRM, BitLocker, Windows LAPS, time and trust troubleshooting |
| Ubuntu Linux and macOS shells | `ip`, netplan, `dig`, `curl` against a REST controller, `ssh`, Ansible playbooks |
| A Microsoft Intune tenant | Graph PowerShell, Autopilot registration, dynamic groups, compliance, device actions |

Most lab tasks check the live state of the devices rather than the exact commands you typed, so any correct method counts.

---

## 🚀 Use it

- **Online:** https://customteq.github.io/Cert-Lab/ once GitHub Pages is turned on (below)
- **On your computer:** download the repository and open `index.html`, or run `python3 -m http.server` in the folder and browse to `http://localhost:8000`
- **Move your progress:** Backup and restore saves everything to a file or to text you can copy and paste on another device

---

## ⚙️ Turn on GitHub Pages (one time)

1. Open the repository **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow by hand from the **Actions** tab).

The workflow in `.github/workflows/pages.yml` runs every check first, then publishes only the site files (`index.html`, `css`, `js`, `data`).

---

## 🧱 How it is built

| Folder | Contents |
| --- | --- |
| `index.html` | The page shell; loads every script in order |
| `css/` | One stylesheet: neutral greys, one blue accent, light and dark themes |
| `js/core.js` | Helpers, markdown, saved state, points, flashcard scheduling, backup |
| `js/net.js` | The network model: links, addressing, routing, ACLs, NAT, DHCP, DNS, traceroute |
| `js/ios.js`, `js/ios-show.js` | The Cisco IOS XE engine |
| `js/win.js`, `js/linux.js` | The Windows and Linux engines |
| `js/term.js` | The terminal: history, Tab completion, device switching, editor |
| `js/ui.js`, `js/app.js`, `js/views-*.js` | Navigation, pages and routes |
| `data/` | The catalog, learning paths, labs, questions, guides, atlas and challenges |
| `tools/` | Command-line checks and a browser smoke test |

### Adding content

- **Lesson:** add it to a path file in `data/` with a title, minutes, exam domain, a markdown body (write inline code as `{{code}}` and code blocks between `~~~` lines), optional Try it exercises and a short quiz.
- **Lab:** add it to a `labs-*.js` file with a scenario, a `build` function that creates the devices, and tasks whose `check` functions read the device state. Then add a plan to `tools/plans_*.js`.
- **Question:** `CL.addQuestions([...])` with four choices, the answer index and an explanation.

---

## ✅ Checks

Run every command-line check from the repository root (Node 20 or newer; the workflow uses Node 24):

```sh
sh tools/run-all.sh
```

| Check | Proves |
| --- | --- |
| `validate.js` | Every lesson, lab, card and question points at a real domain and lab; no broken markers |
| `initcheck.js` | No lab task or exercise is complete before the learner starts |
| `trycheck.js` | Every Try it exercise passes when its published answer is typed |
| `labcheck.js` | Every lab passes when its plan is typed, task by task |
| `chalcheck.js` | Every December challenge passes |

`tools/smoke.py` opens every page in headless Chrome with Playwright and reports console errors (it expects a local server on port 8765).

---

## 📝 Notes

- Exam facts (domains, weights, versions, dates) were checked on November 27, 2026. Each track links to its official page; confirm details there before booking an exam.
- All lessons, labs and questions are original. This project is not affiliated with Cisco, CompTIA, Microsoft or any other vendor. Product names belong to their owners.
