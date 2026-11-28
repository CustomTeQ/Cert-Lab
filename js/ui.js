/* CustomTeQ Cert Lab: shared view helpers, content indexes and progress math. Loaded after content, before views. */
(function () {
  "use strict";
  const CL = window.CL; const { h, icon, tile, todayKey, parseKey, daysBetween } = CL;

  // ---------- routes ----------
  CL.routes = [];
  // CL.route(/^lesson-(.+)$/, (view, match) => cleanupFn?, { section: "paths", title })
  CL.route = (rx, fn, meta) => CL.routes.push({ rx, fn, meta: meta || {} });
  CL.SECTIONS = [
    { id: "home", label: "Dashboard", short: "Home", tile: "blue", icon: "home" },
    { id: "paths", label: "Learning paths", short: "Paths", tile: "indigo", icon: "route" },
    { id: "labs", label: "Labs", short: "Labs", tile: "teal", icon: "terminal" },
    { id: "review", label: "Flashcards", short: "Cards", tile: "pink", icon: "cards" },
    { id: "exam", label: "Exam simulator", short: "Exam", tile: "green", icon: "timer" },
    { id: "practice", label: "Practice", short: "Practice", tile: "orange", icon: "check" },
    { id: "progress", label: "Progress and rank", short: "Progress", tile: "purple", icon: "trophy" },
    { id: "roadmap", label: "Roadmap and career", short: "Roadmap", tile: "blue", icon: "compass" },
    { id: "coverage", label: "Exam coverage", short: "Coverage", tile: "teal", icon: "target" },
    { id: "planner", label: "Study planner", short: "Planner", tile: "green", icon: "calendar" },
    { id: "december", label: "December lab calendar", short: "December", tile: "red", icon: "gift" },
    { id: "sandbox", label: "Free console", short: "Console", tile: "gray", icon: "grid" },
    { id: "backup", label: "Backup and restore", short: "Backup", tile: "gray", icon: "disk" }
  ];
  CL.TABS = ["home", "paths", "labs", "practice"];
  // Names people type or bookmark for each main section. Unknown hashes used to fall back to the dashboard;
  // these land where a person expects. Real routes always win over an alias.
  CL.ROUTE_ALIASES = {
    dashboard: "home", start: "home", index: "home", main: "home", today: "home",
    path: "paths", learn: "paths", learning: "paths", "learning-paths": "paths", courses: "paths", course: "paths", lessons: "paths", tracks: "paths",
    lab: "labs", "hands-on": "labs", handson: "labs", tickets: "labs",
    flashcards: "review", flashcard: "review", cards: "review", card: "review", deck: "review", decks: "review", "spaced-review": "review", srs: "review",
    simulator: "exam", "exam-simulator": "exam", exams: "exam", simulation: "exam", simulations: "exam", "practice-exam": "exam", "mock-exam": "exam", mock: "exam", test: "exam", tests: "exam",
    quiz: "practice", quizzes: "practice", questions: "practice", "practice-questions": "practice", bank: "practice", drills: "practice",
    rank: "progress", ranks: "progress", badges: "progress", badge: "progress", points: "progress", stats: "progress", streak: "progress", awards: "progress", achievements: "progress",
    career: "roadmap", ladder: "roadmap", "career-ladder": "roadmap", careers: "roadmap",
    "exam-coverage": "coverage", objectives: "coverage", blueprint: "coverage", blueprints: "coverage", matrix: "coverage",
    plan: "planner", plans: "planner", "study-planner": "planner", "study-plan": "planner", schedule: "planner",
    calendar: "december", advent: "december", "lab-calendar": "december", "advent-calendar": "december", "december-calendar": "december",
    console: "sandbox", "free-console": "sandbox", terminal: "sandbox", cli: "sandbox", playground: "sandbox",
    restore: "backup", export: "backup", import: "backup", "backup-and-restore": "backup",
    "subnet-sprint": "sprint", subnetting: "sprint", subnet: "sprint"
  };
  CL.resolveAlias = function (route) {
    if (CL.routes.some((r) => r.rx.test(route))) return null;
    const k = String(route).toLowerCase();
    if (CL.ROUTE_ALIASES[k]) return CL.ROUTE_ALIASES[k];
    if (k !== route && CL.routes.some((r) => r.rx.test(k))) return k;
    const p = CL.data.paths.find((x) => x.id === k || x.cert === k); if (p) return "path-" + p.id;
    const c = CL.data.catalog.find((x) => x.id === k); if (c) return "cert-" + c.id;
    return null;
  };
  CL.sectionById = (id) => CL.SECTIONS.find((s) => s.id === id);
  CL.go = (hash) => { if (location.hash === "#" + hash) CL.rerender(); else location.hash = "#" + hash; };

  // ---------- common pieces ----------
  CL.head = function (title, sub, sectionId, extra) {
    const s = sectionId ? CL.sectionById(sectionId) : null;
    return h("header", { class: "view-head" }, h("div", { class: "title-row" }, s ? tile(s.tile, s.icon, "lg") : null, h("h1", {}, title), extra || null), sub ? h("p", {}, sub) : null);
  };
  CL.cardHead = (title, color, ico, extra) => h("div", { class: "card-head" }, tile(color, ico, "sm"), h("h2", {}, title), extra || null);
  CL.miniStat = (n, label, color, ico) => h("div", { class: "mini-stat" }, tile(color, ico, "md"), h("div", {}, h("div", { class: "n" }, n), h("div", { class: "small muted" }, label)));
  CL.meter = (pct, label, cls) => h("div", { class: "meter" }, h("div", { class: "bar" + (cls ? " " + cls : "") }, h("span", { style: `width:${Math.max(0, Math.min(100, pct || 0))}%` })), h("span", { class: "v" }, label != null ? label : (pct || 0) + "%"));
  CL.segmented = function (options, current, onPick, label) {
    const g = h("div", { class: "seg", role: "group", "aria-label": label });
    options.forEach(([val, text]) => g.append(h("button", { type: "button", "aria-pressed": String(val === current), onclick: () => { onPick(val); [...g.children].forEach((b, i) => b.setAttribute("aria-pressed", String(options[i][0] === val))); } }, text)));
    return g;
  };
  // Tabs that are links (each tab is its own route) so the back button and deep links work.
  CL.tabLinks = (items, current, label) => h("nav", { class: "tabs", "aria-label": label || "Sections" }, ...items.map(([href, text, count]) => h("a", { href: "#" + href, "aria-selected": String(href === current), "aria-current": href === current ? "page" : null }, text, count != null ? h("span", { class: "count" }, count) : null)));
  CL.empty = (text, action) => h("div", { class: "empty" }, h("p", { class: "muted" }, text), action || null);
  CL.confirm = (title, body, okLabel, onOk, danger) => CL.dialog({ title, body, actions: [{ label: "Cancel" }, { label: okLabel, primary: !danger, danger: !!danger, onClick: onOk }] });

  // ---------- catalog ----------
  const today = () => parseKey(todayKey());
  CL.certById = (id) => CL.data.catalog.find((c) => c.id === id);
  CL.shortCode = (c) => String(c.code || "").split(" (")[0];
  CL.certStatus = function (c) {
    const t = today();
    if (c.retire && parseKey(c.retire) < t) return "retired";
    if (c.retire && daysBetween(todayKey(), c.retire) <= 120) return "retiring";
    if (c.launched && parseKey(c.launched) > t) return "upcoming";
    if (c.launched && daysBetween(c.launched, todayKey()) <= 120) return "new";
    return "current";
  };
  CL.STATUS_LABEL = { current: "Current", retiring: "Retiring soon", upcoming: "Launches soon", new: "New", retired: "Retired" };
  CL.STATUS_SHORT = { retiring: "Retiring", upcoming: "Soon", new: "New", retired: "Retired" };
  CL.pill = (st) => h("span", { class: "pill " + st }, CL.STATUS_LABEL[st] || st);
  CL.visibleCerts = () => CL.data.catalog.filter((c) => CL.certStatus(c) !== "retired");
  CL.VENDOR_ORDER = ["Cisco", "CompTIA", "Microsoft", "AWS", "Google", "PeopleCert"];
  CL.vendors = () => { const vis = CL.visibleCerts(); return CL.VENDOR_ORDER.concat([...new Set(vis.map((c) => c.vendor))].filter((v) => !CL.VENDOR_ORDER.includes(v))).filter((v) => vis.some((c) => c.vendor === v)); };

  // ---------- content indexes ----------
  let IDX = null;
  CL.index = function () {
    if (IDX) return IDX;
    IDX = { lessons: {}, labs: {}, order: {}, items: {} };
    for (const l of CL.data.labs) IDX.labs[l.id] = l;
    for (const p of CL.data.paths) {
      const order = []; const items = [];
      p.modules.forEach((m, mi) => m.items.forEach((it) => {
        if (typeof it === "string" && it.startsWith("lab:")) { const id = it.slice(4); items.push({ kind: "lab", id, path: p, module: m, mi }); if (IDX.labs[id]) IDX.labs[id].pathRef = p; return; }
        const l = p.lessons[it]; if (!l) { console.warn("Missing lesson", it); return; }
        IDX.lessons[it] = { id: it, l, path: p, module: m, mi }; order.push(it); items.push({ kind: "lesson", id: it, path: p, module: m, mi });
      }));
      IDX.order[p.id] = order; IDX.items[p.id] = items;
    }
    return IDX;
  };
  CL.pathById = (id) => CL.data.paths.find((p) => p.id === id);
  // A path can serve more than one exam (A+ pairs Core 1 and Core 2), listed in certs.
  CL.pathForCert = (certId) => CL.data.paths.find((p) => p.cert === certId || (p.certs || []).includes(certId));
  CL.lessonRef = (id) => CL.index().lessons[id] || null;
  CL.labById = (id) => CL.index().labs[id] || null;
  CL.labsFor = (pathId) => CL.data.labs.filter((l) => l.path === pathId);
  CL.itemDone = (it) => it.kind === "lab" ? !!(CL.state.labs[it.id] && CL.state.labs[it.id].done) : !!CL.state.lessons[it.id];
  CL.pathProgress = function (p) {
    const items = CL.index().items[p.id] || []; const done = items.filter(CL.itemDone).length;
    const lessons = items.filter((i) => i.kind === "lesson"), labs = items.filter((i) => i.kind === "lab");
    return { done, total: items.length, pct: items.length ? Math.round((100 * done) / items.length) : 0, lessonsDone: lessons.filter(CL.itemDone).length, lessonsTotal: lessons.length, labsDone: labs.filter(CL.itemDone).length, labsTotal: labs.length };
  };
  CL.moduleProgress = (p, m) => { const items = (CL.index().items[p.id] || []).filter((i) => i.module === m); const done = items.filter(CL.itemDone).length; return { done, total: items.length, pct: items.length ? Math.round((100 * done) / items.length) : 0 }; };
  CL.nextItem = (p) => (CL.index().items[p.id] || []).find((i) => !CL.itemDone(i)) || null;
  CL.itemHref = (it) => (it.kind === "lab" ? "lab-" : "lesson-") + it.id;
  CL.itemTitle = (it) => it.kind === "lab" ? (CL.labById(it.id) || { title: it.id }).title : CL.lessonRef(it.id).l.title;
  CL.lastActivePath = function () {
    const S = CL.state; let best = null, when = "";
    for (const p of CL.data.paths) for (const it of CL.index().items[p.id] || []) { const t = it.kind === "lab" ? (S.labs[it.id] && (S.labs[it.id].done || Object.values(S.labs[it.id].tasks || {}).sort().pop())) : S.lessons[it.id]; if (t && t > when) { when = t; best = p; } }
    return best;
  };
  CL.cardsFor = (p) => (p.cards || []).map(([f, b, d], i) => ({ id: `${p.id}-c${i + 1}`, front: f, back: b, domain: d || "", path: p }));
  CL.allCards = () => CL.data.paths.flatMap(CL.cardsFor);
  CL.dueCards = function (cards) {
    const day = todayKey(); const S = CL.state.cards;
    const due = cards.filter((c) => S[c.id] && S[c.id].due && S[c.id].due <= day);
    const fresh = cards.filter((c) => !S[c.id]);
    const room = Math.max(0, (CL.state.prefs.newCards || 20) - CL.newCardsToday());
    return { due, fresh: fresh.slice(0, room), freshTotal: fresh.length };
  };

  // ---------- question stats ----------
  CL.allQuestions = () => CL.data.questions;
  CL.statsFor = function (filterFn) {
    let c = 0, w = 0; for (const [id, a] of Object.entries(CL.state.answers)) { if (filterFn && !filterFn(a, id)) continue; c += a.c || 0; w += a.w || 0; }
    const attempts = c + w; return { attempts, correct: c, acc: attempts ? Math.round((100 * c) / attempts) : null };
  };
  CL.missedQids = () => Object.entries(CL.state.answers).filter(([, a]) => (a.w || 0) > 0 && (a.w || 0) >= (a.c || 0)).map(([id]) => id).filter((id) => CL.data.questions.some((q) => q.id === id));
  CL.weakDomains = function (certId) {
    const by = {}; for (const a of Object.values(CL.state.answers)) { if (certId && a.cert !== certId) continue; const k = a.cert + "|" + a.domain; const x = (by[k] = by[k] || { cert: a.cert, domain: a.domain, c: 0, w: 0 }); x.c += a.c || 0; x.w += a.w || 0; }
    return Object.values(by).filter((x) => x.c + x.w >= 3).map((x) => Object.assign(x, { acc: Math.round((100 * x.c) / (x.c + x.w)) })).sort((a, b) => a.acc - b.acc);
  };

  // ---------- small charts ----------
  CL.weekBars = function () {
    const S = CL.state.points.byDay; const days = []; for (let i = 6; i >= 0; i--) days.push(CL.addDays(todayKey(), -i));
    const max = Math.max(20, ...days.map((d) => S[d] || 0));
    return h("div", { class: "week-bars", role: "img", "aria-label": "Points earned each day this week: " + days.map((d) => `${CL.fmtDate(d, { weekday: "short" })} ${S[d] || 0}`).join(", ") },
      ...days.map((d) => h("div", { class: "b" + (d === todayKey() ? " today" : "") }, h("i", { style: `height:${Math.round((100 * (S[d] || 0)) / max)}%`, title: `${S[d] || 0} points` }), h("span", {}, CL.fmtDate(d, { weekday: "narrow" })))));
  };
  CL.rankEmblem = (level, size) => h("span", { class: "rank-emblem", style: size ? `width:${size}px;height:${size}px` : null, "aria-hidden": "true", html: `<svg viewBox="0 0 40 40"><path d="M20 3 35 11.5v17L20 37 5 28.5v-17z" fill="currentColor" opacity=".16"/><path d="M20 3 35 11.5v17L20 37 5 28.5v-17z" fill="none" stroke="currentColor" stroke-width="2"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor" font-family="inherit">${level}</text></svg>` });

  // ---------- topology drawing for labs and the console ----------
  const SHAPES = {
    router: '<circle cx="0" cy="0" r="17" class="shape"/><path d="M-8 -3h16M4 -7l4 4-4 4M8 3H-8M-4 -1l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    switch: '<rect x="-20" y="-13" width="40" height="26" rx="5" class="shape"/><path d="M-11 -4h18M3 -8l4 4-4 4M11 4H-7M-3 0l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    l3switch: '<rect x="-20" y="-13" width="40" height="26" rx="5" class="shape"/><circle cx="0" cy="0" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M-14 0h8M6 0h8" stroke="currentColor" stroke-width="2"/>',
    server: '<rect x="-13" y="-17" width="26" height="34" rx="4" class="shape"/><path d="M-7 -8h14M-7 0h14M-7 8h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pc: '<rect x="-17" y="-13" width="34" height="22" rx="3" class="shape"/><path d="M-6 15h12M0 9v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    linux: '<rect x="-17" y="-13" width="34" height="26" rx="4" class="shape"/><path d="m-9 -3 5 4-5 4M1 6h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mac: '<rect x="-17" y="-12" width="34" height="21" rx="3" class="shape"/><path d="M-20 13h40" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    cloud: '<path d="M-16 10h30a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-6 21z" class="shape"/>',
    ap: '<circle cx="0" cy="4" r="12" class="shape"/><path d="M-9 -8a13 13 0 0 1 18 0M-5 -4a7 7 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  };
  const shapeOf = (d) => d.engine === "ios" ? d.cfg.kind : d.engine === "cloud" ? "cloud" : d.type === "server" ? "server" : d.type === "mac" ? "mac" : d.engine === "linux" ? "linux" : d.type === "ap" ? "ap" : "pc";
  CL.topology = function (lab, opts) {
    opts = opts || {}; const devs = Object.values(lab.devices); const W = opts.w || 640, H = opts.h || 300;
    const pos = {}; devs.forEach((d, i) => { pos[d.name] = { x: d.x != null ? d.x : 80 + (i % 5) * 120, y: d.y != null ? d.y : 70 + Math.floor(i / 5) * 110 }; });
    const shortIf = (dev, port) => { const d = lab.devices[dev]; if (d.engine === "ios") return CL.engines.ios.shortIf(port); return port; };
    const N = lab.net; let links = "";
    for (const l of lab.links) {
      const a = pos[l.a.dev], b = pos[l.b.dev]; if (!a || !b) continue;
      const up = l.state === "up"; const cls = up ? "link up" : "link down"; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      links += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${cls}"><title>${l.a.dev} ${l.a.port} to ${l.b.dev} ${l.b.port}: ${up ? "up" : l.state || "down"}</title></line>`;
      const lab1 = (t, p, q) => { const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1; const f = Math.min(0.45, 46 / len); const x = p.x + dx * f + (-dy / len) * 9, y = p.y + dy * f + (dx / len) * 9 + 3; return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" class="ifl" text-anchor="middle">${CL.esc(t)}</text>`; };
      links += lab1(shortIf(l.a.dev, l.a.port), a, b) + lab1(shortIf(l.b.dev, l.b.port), b, a); void mx; void my;
    }
    let nodes = "";
    for (const d of devs) {
      const p = pos[d.name]; const sub = d.engine === "ios" ? (d.cfg.hostname !== d.name && !/^(Router|Switch)$/.test(d.cfg.hostname) ? d.cfg.hostname : "") : d.engine === "cloud" ? "" : (() => { const e = N.endpoints.find((x) => x.dev === d.name && x.ip != null); return e ? CL.net.v4.str(e.ip) : "no address"; })();
      nodes += `<g class="node k-${shapeOf(d)}" transform="translate(${p.x},${p.y})" data-dev="${CL.esc(d.name)}" tabindex="0" role="button" aria-label="Open ${CL.esc(d.label || d.name)} terminal">${SHAPES[shapeOf(d)] || SHAPES.pc}<text y="34" class="node-label" text-anchor="middle">${CL.esc(d.label || d.name)}</text>${sub ? `<text y="48" class="node-sub" text-anchor="middle">${CL.esc(sub)}</text>` : ""}</g>`;
    }
    const el = h("div", { class: "topo", html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lab topology">${links}${nodes}</svg>` });
    if (opts.onPick) el.addEventListener("click", (e) => { const g = e.target.closest(".node"); if (g) opts.onPick(g.dataset.dev); });
    if (opts.onPick) el.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".node")) { e.preventDefault(); opts.onPick(e.target.closest(".node").dataset.dev); } });
    return el;
  };

  // ---------- helpers used by content checks ----------
  // Content files describe checks with these so a check reads like the task it tests.
  CL.chk = {
    ios: (L, n) => L.dev(n).cfg,
    ifc: (L, n, ifc) => { const d = L.dev(n); const k = CL.engines.ios.resolveIf ? CL.engines.ios.resolveIf(d, ifc) : ifc; return d.cfg.ifs[k] || d.cfg.ifs[ifc] || null; },
    ping: (L, from, ip) => L.flow(from, CL.net.v4.parse(ip), { proto: "icmp" }).ok,
    tcp: (L, from, ip, port) => L.flow(from, CL.net.v4.parse(ip), { proto: "tcp", dport: port }).ok,
    nic: (L, n) => L.dev(n).cfg.nics[0],
    ip: (L, n) => { const x = L.dev(n).cfg.nics[0].ip; return x == null ? null : CL.net.v4.str(x); },
    ran: (ctx, rx) => ctx.history.some((x) => rx.test(x.line))
  };
})();
