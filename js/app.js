/* CustomTeQ Cert Lab: page shell, navigation, search, display settings, dashboard and the router. Loaded last. */
(function () {
  "use strict";
  const CL = window.CL; const { $, $$, h, icon, tile, ls, todayKey } = CL;

  // ---------- display preferences ----------
  const HOST_THEME = document.documentElement.getAttribute("data-theme");
  const THEMES = [["system", "Automatic"], ["light", "Light"], ["dark", "Dark"]];
  const SIZES = [[0.9, "Small"], [1, "Default"], [1.12, "Large"], [1.25, "Larger"]];
  const prefs = Object.assign({ theme: "system", size: 1, rail: null }, ls.get("cl.display", {}));
  if (!THEMES.some(([v]) => v === prefs.theme)) prefs.theme = "system";
  const savePrefs = () => ls.set("cl.display", prefs);
  const mqTablet = window.matchMedia("(max-width: 1100px)");
  const mqPhone = window.matchMedia("(max-width: 860px)");
  function applyDisplay() {
    const root = document.documentElement;
    if (prefs.theme === "light" || prefs.theme === "dark") root.setAttribute("data-theme", prefs.theme);
    else if (HOST_THEME) root.setAttribute("data-theme", HOST_THEME); else root.removeAttribute("data-theme");
    root.style.setProperty("--fs", String(prefs.size)); requestAnimationFrame(moveIndicator);
  }
  function setupDisplay() {
    applyDisplay();
    const btn = $("#displayBtn"), pop = $("#displayPop"); const commit = () => { savePrefs(); applyDisplay(); };
    pop.append(
      h("div", { class: "stack", style: "gap:6px" }, h("div", { class: "small muted" }, "Appearance"), CL.segmented(THEMES, prefs.theme, (v) => { prefs.theme = v; commit(); }, "Appearance")),
      h("div", { class: "stack", style: "gap:6px" }, h("div", { class: "small muted" }, "Text size"), CL.segmented(SIZES, prefs.size, (v) => { prefs.size = v; commit(); }, "Text size"), h("div", { class: "size-preview" }, "Which command shows the trunk ports on a switch?")),
      h("div", { class: "small muted" }, "Automatic follows your device. Saved in this browser."));
    const setOpen = (o) => { pop.hidden = !o; btn.setAttribute("aria-expanded", String(o)); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(pop.hidden); });
    document.addEventListener("click", (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { e.preventDefault(); setOpen(false); btn.focus(); } });
  }

  // ---------- router ----------
  const RESERVED = new Set(["settings", "sidebar", "customize", "upgrade", "downloads"]);
  const currentRoute = () => { const r = (location.hash || "#home").slice(1); return RESERVED.has(r) || !/^[A-Za-z0-9-]+$/.test(r) ? "home" : r; };
  let lastRoute = null, cleanup = null;
  CL.rerender = () => render(currentRoute(), false);
  CL.currentRoute = currentRoute;
  window.addEventListener("hashchange", () => { closeRail(); render(currentRoute()); });
  function render(route, animate) {
    const alias = CL.resolveAlias(route); if (alias) { try { history.replaceState(null, "", "#" + alias); } catch { /* sandboxed frames may block history */ } route = alias; }
    const changed = route !== lastRoute; lastRoute = route;
    if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
    const view = $("#view"); view.replaceChildren(); view.className = "view";
    let hit = null, m = null;
    for (const r of CL.routes) { m = r.rx.exec(route); if (m) { hit = r; break; } }
    if (!hit) { hit = CL.routes.find((r) => r.rx.test("home")); m = ["home"]; }
    let sec = null;
    try { cleanup = hit.fn(view, m) || null; } catch (e) { console.error(e); view.replaceChildren(CL.head("Something went wrong", "This page hit an error in the simulator. Your progress is safe. Go back to the dashboard and try again."), h("pre", { class: "code" }, String(e && e.stack || e))); }
    sec = CL.sectionById(typeof hit.meta.section === "function" ? hit.meta.section(m) : hit.meta.section) || CL.sectionById("home");
    const crumbText = (view.querySelector("h1") || {}).textContent || sec.label;
    setCrumb(tile(sec.tile, sec.icon, "sm"), crumbText);
    document.title = (crumbText && crumbText !== "Dashboard" ? crumbText + " · " : "") + "CustomTeQ Cert Lab";
    [...view.children].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 8)));
    if (animate ?? changed) { view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter"); }
    if (!searchQuery) renderTracks();
    markActive(route, sec.id); updateBadges(); renderTopStatus(); watchTitle();
    if (changed) window.scrollTo(0, 0);
  }

  // ---------- navigation ----------
  const openGroups = new Set(ls.get("cl.groups", null) || CL.vendors());
  const saveGroups = () => ls.set("cl.groups", [...openGroups]);
  function renderNav() {
    const main = $("#navMain"); main.replaceChildren(h("span", { class: "nav-indicator", id: "navIndicator", "aria-hidden": "true" }));
    for (const s of CL.SECTIONS) main.append(h("a", { href: "#" + s.id, class: "nav-item", "data-route": s.id }, tile(s.tile, s.icon), h("span", { class: "label" }, s.label), h("span", { class: "badge", "data-badge": s.id, hidden: true })));
    const bar = $("#tabbar"); bar.replaceChildren();
    for (const id of CL.TABS) { const s = CL.sectionById(id); bar.append(h("a", { href: "#" + id, class: "tab", "data-route": id }, h("span", { class: "tab-ico" }, icon(s.icon), h("span", { class: "badge", "data-badge": id, hidden: true })), h("span", {}, s.short))); }
    bar.append(h("button", { class: "tab", type: "button", id: "moreTab", "aria-label": "More sections and certification tracks", onclick: openRail }, h("span", { class: "tab-ico" }, icon("more"), h("span", { class: "badge", "data-badge": "more", hidden: true })), h("span", {}, "More")));
    $("#railFoot").textContent = `Exam facts checked ${CL.fmtDate(CL.data.checked || todayKey())}. Simulated devices run in your browser; nothing touches a real network.`;
    $("#todayLabel").textContent = new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    $("#searchKbd").textContent = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K";
    if ("ResizeObserver" in window) new ResizeObserver(() => moveIndicator()).observe(main);
  }
  function renderTracks() {
    const nav = $("#trackNav"); nav.replaceChildren(); $("#tracksTitle").textContent = "Certification tracks";
    for (const v of CL.vendors()) {
      const list = CL.visibleCerts().filter((c) => c.vendor === v); const open = openGroups.has(v);
      const headBtn = h("button", { class: "group-head", type: "button", "aria-expanded": String(open), onclick: (e) => toggleGroup(v, e.currentTarget) }, CL.vendorTile(v), h("span", { class: "label" }, v), h("span", { class: "count" }, list.length), icon("chevron", "chev"));
      nav.append(h("div", { class: "group", "data-vendor": v }, headBtn, h("div", { class: "group-body" + (open ? " open" : "") }, h("div", { class: "group-inner" }, ...list.map(trackRow)))));
    }
    updateGroupsToggle();
  }
  function trackRow(c) {
    const p = CL.pathForCert(c.id); const status = CL.certStatus(c);
    const pct = p ? CL.pathProgress(p).pct : CL.statsFor((a) => a.cert === c.id).acc;
    return h("a", { href: "#" + (p ? "path-" + p.id : "cert-" + c.id), class: "track", "data-route": p ? "path-" + p.id : "cert-" + c.id, title: `${c.vendor} ${c.name}, ${CL.shortCode(c)}${p ? ", full learning path" : ""}` },
      CL.ring(pct, 20, 2.6, p ? `${pct}% of the path done` : pct != null ? `${pct}% accuracy` : "Not started"),
      h("span", { class: "label" }, c.name),
      p ? h("span", { class: "pill sm new" }, "Path") : status !== "current" ? h("span", { class: "pill sm " + status }, CL.STATUS_SHORT[status]) : h("span", { class: "code" }, CL.shortCode(c).split(" ")[0]));
  }
  function toggleGroup(v, btn) { const open = !openGroups.has(v); if (open) openGroups.add(v); else openGroups.delete(v); saveGroups(); btn.setAttribute("aria-expanded", String(open)); btn.nextElementSibling.classList.toggle("open", open); updateGroupsToggle(); }
  function updateGroupsToggle() { const b = $("#groupsToggle"); const allOpen = CL.vendors().every((v) => openGroups.has(v)); b.textContent = allOpen ? "Collapse all" : "Expand all"; b.hidden = !!searchQuery; }
  function markActive(route, secId) {
    const pathRoute = /^(path|lesson|lab)-/.test(route) ? (() => { const p = route.startsWith("path-") ? route.split("-")[1] : route.startsWith("lesson-") ? (CL.lessonRef(route.slice(7)) || {}).path?.id : (CL.labById(route.slice(4)) || {}).path; return p ? "path-" + p : null; })() : null;
    $$("[data-route]").forEach((el) => { const on = el.dataset.route === route || el.dataset.route === secId || (pathRoute && el.dataset.route === pathRoute); el.classList.toggle("active", on); if (on) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); });
    $$("#navMain .nav-item").forEach((el) => el.classList.toggle("active", el.dataset.route === secId));
    const more = $("#moreTab"); if (more) more.classList.toggle("active", !CL.TABS.includes(secId));
    requestAnimationFrame(moveIndicator);
  }
  function moveIndicator() { const ind = $("#navIndicator"), main = $("#navMain"); if (!ind || !main) return; const act = $("#navMain .nav-item.active"); if (!act) { ind.style.opacity = "0"; return; } ind.style.opacity = "1"; ind.style.transform = `translateY(${act.offsetTop}px)`; ind.style.height = act.offsetHeight + "px"; if (!main.classList.contains("ready")) requestAnimationFrame(() => main.classList.add("ready")); }
  function updateBadges() {
    const set = (id, text, info) => $$(`[data-badge="${id}"]`).forEach((el) => { el.hidden = !text; el.textContent = text || ""; el.classList.toggle("info", !!info); });
    const d = CL.dueCards(CL.allCards()); const due = d.due.length; set("review", due ? String(due) : "");
    const missed = CL.missedQids().length; set("practice", missed ? String(missed) : "");
    const dec = CL.decemberToday ? CL.decemberToday() : null; set("december", dec && !CL.state.challenge[dec] ? "Today" : "", true);
    set("more", due ? String(due) : "");
  }
  function setCrumb(tileEl, text) { $("#crumb").replaceChildren(tileEl, h("span", {}, text)); }
  let titleIO = null;
  function watchTitle() { const bar = $("#topbar"); const t = $("#view h1"); if (titleIO) titleIO.disconnect(); if (!t || !("IntersectionObserver" in window)) { bar.classList.add("scrolled"); return; } titleIO = new IntersectionObserver(([e]) => bar.classList.toggle("scrolled", !e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" }); titleIO.observe(t); }
  function renderTopStatus() {
    const el = $("#topStatus"); const r = CL.rankFor(CL.state.points.total); const st = CL.streakNow();
    el.replaceChildren(...[
      h("a", { class: "pill current", href: "#progress", title: `Rank ${r.level}: ${r.name}. ${CL.state.points.total} points${r.next ? `, ${r.next - CL.state.points.total} to ${r.nextName}` : ""}` }, `${r.name} · ${CL.state.points.total.toLocaleString()} pts`),
      h("a", { class: "pill " + (st ? "retiring" : ""), href: "#progress", title: st ? `${st} day streak` : "Study today to start a streak" }, icon("flame"), st ? `${st} day${st === 1 ? "" : "s"}` : "No streak"),
      CL.storageOK ? null : h("span", { class: "pill retired", title: "This browser is not saving progress. Use Backup to keep a copy." }, "Not saving")].filter(Boolean));
  }
  CL.on("points", () => { renderTopStatus(); updateBadges(); });
  CL.on("progress", () => updateBadges());

  // ---------- rail, sheet and search ----------
  const railCollapsed = () => prefs.rail === "collapsed" || (prefs.rail == null && mqTablet.matches);
  function applyRail() { const collapsed = !mqPhone.matches && railCollapsed(); $("#app").classList.toggle("rail-collapsed", collapsed); const t = $("#railToggle"); const lbl = collapsed ? "Expand sidebar" : "Collapse sidebar"; t.setAttribute("aria-label", lbl); t.title = lbl; setTimeout(moveIndicator, 300); }
  function openRail() { if (!mqPhone.matches) { $("#trackSearch").focus(); return; } const rail = $("#rail"); rail.classList.add("open"); $("#scrim").hidden = false; document.body.style.overflow = "hidden"; setTimeout(() => rail.querySelector(".nav-item.active, .nav-item")?.focus({ preventScroll: true }), 50); }
  function closeRail() { const rail = $("#rail"); if (!rail.classList.contains("open")) return; rail.classList.remove("open"); $("#scrim").hidden = true; document.body.style.overflow = ""; }
  let searchQuery = "";
  function searchIndex() {
    const out = [];
    for (const p of CL.data.paths) { out.push({ kind: "Path", title: p.title, sub: p.intro, href: "path-" + p.id, color: p.color, icon: p.icon }); for (const m of p.modules) for (const it of m.items) { if (typeof it === "string" && it.startsWith("lab:")) continue; const l = p.lessons[it]; if (l) out.push({ kind: "Lesson", title: l.title, sub: `${p.short} · ${m.title}`, href: "lesson-" + it, color: p.color, icon: "book", text: l.body }); } }
    for (const l of CL.data.labs) out.push({ kind: "Lab", title: l.title, sub: `${(CL.pathById(l.path) || {}).short || ""} · ${l.summary || ""}`, href: "lab-" + l.id, color: "teal", icon: "terminal", text: (l.tasks || []).map((t) => t.t).join(" ") });
    for (const c of CL.visibleCerts()) out.push({ kind: "Exam", title: `${c.vendor} ${c.name}`, sub: c.code, href: CL.pathForCert(c.id) ? "path-" + CL.pathForCert(c.id).id : "cert-" + c.id, color: "gray", icon: "cert", text: c.role });
    for (const g of CL.data.guides || []) out.push({ kind: "Guide", title: g.title, sub: g.area || "Home lab guide", href: "guides", color: "gray", icon: "flask" });
    return out;
  }
  let IDX = null;
  function renderSearch() {
    const q = searchQuery.trim().toLowerCase(); const nav = $("#trackNav"); if (!q) { renderTracks(); return; }
    IDX = IDX || searchIndex(); const words = q.split(/\s+/);
    const scored = IDX.map((x) => { const t = x.title.toLowerCase(), s = (x.sub || "").toLowerCase(), b = (x.text || "").toLowerCase(); let sc = 0; for (const w of words) { if (t.includes(w)) sc += 5; else if (s.includes(w)) sc += 2; else if (b.includes(w)) sc += 1; else return null; } return [sc, x]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 24).map((x) => x[1]);
    $("#tracksTitle").textContent = scored.length ? `${scored.length} result${scored.length === 1 ? "" : "s"}` : "No results";
    nav.replaceChildren(...(scored.length ? scored.map((x) => h("a", { class: "track", href: "#" + x.href, title: x.sub || "" }, tile(x.color || "gray", x.icon || "book", "sm"), h("span", { class: "label" }, x.title), h("span", { class: "code" }, x.kind))) : [h("div", { class: "empty-note" }, `Nothing matches "${searchQuery.trim()}". Try a topic like OSPF, DHCP, Autopilot or Group Policy.`)]));
    updateGroupsToggle();
  }
  function setupRail() {
    $("#railToggle").addEventListener("click", () => { prefs.rail = railCollapsed() ? "expanded" : "collapsed"; savePrefs(); applyRail(); });
    $("#sheetClose").addEventListener("click", closeRail); $("#scrim").addEventListener("click", closeRail);
    $("#groupsToggle").addEventListener("click", () => { const allOpen = CL.vendors().every((v) => openGroups.has(v)); openGroups.clear(); if (!allOpen) CL.vendors().forEach((v) => openGroups.add(v)); saveGroups(); renderTracks(); markActive(currentRoute(), null); });
    const search = $("#trackSearch");
    search.addEventListener("input", () => { searchQuery = search.value; renderSearch(); });
    search.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); search.value = ""; searchQuery = ""; renderTracks(); search.blur(); }
      if (e.key === "Enter") { const first = $("#trackNav .track"); if (first) { location.hash = first.getAttribute("href"); search.blur(); } }
    });
    $("#trackNav").addEventListener("click", (e) => { if (e.target.closest("a.track") && searchQuery) { search.value = ""; searchQuery = ""; setTimeout(renderTracks, 0); } });
    const rail = $("#rail"); let x0 = null, dx = 0, pid = null;
    rail.addEventListener("pointerdown", (e) => { if (!rail.classList.contains("open") || e.pointerType === "mouse") return; x0 = e.clientX; dx = 0; pid = e.pointerId; });
    rail.addEventListener("pointermove", (e) => { if (x0 == null || e.pointerId !== pid) return; dx = Math.min(0, e.clientX - x0); if (dx < -6) { rail.style.transition = "none"; rail.style.transform = `translateX(${dx}px)`; } });
    const end = () => { if (x0 == null) return; rail.style.transition = ""; rail.style.transform = ""; if (dx < -70) closeRail(); x0 = null; };
    rail.addEventListener("pointerup", end); rail.addEventListener("pointercancel", end);
    const onMq = () => { if (!mqPhone.matches) closeRail(); applyRail(); };
    mqTablet.addEventListener?.("change", onMq); mqPhone.addEventListener?.("change", onMq);
    document.addEventListener("keydown", (e) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (mqPhone.matches) openRail(); search.focus(); return; }
      if (e.key === "/" && !CL.typingInField()) { e.preventDefault(); if (mqPhone.matches) openRail(); search.focus(); return; }
      if (e.key === "Escape" && $("#rail").classList.contains("open")) { e.preventDefault(); closeRail(); }
    });
  }

  // ---------- dashboard ----------
  const greeting = () => { const hr = new Date().getHours(); return hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"; };
  CL.pathCard = function (p) {
    const pr = CL.pathProgress(p); const c = CL.certById(p.cert);
    return h("a", { href: "#path-" + p.id, class: "card link path-card" },
      h("div", { class: "top" }, tile(p.color, p.icon, "md"), h("div", { class: "stack", style: "gap:2px;min-width:0" }, h("span", { class: "small muted" }, `${p.vendor}${c ? " · " + CL.shortCode(c) : ""}`), h("h3", {}, p.title)), CL.ring(pr.pct, 38, 4, `${pr.pct}% complete`)),
      h("p", { class: "small muted" }, p.intro),
      h("div", { class: "stats" }, h("div", { class: "stat-cell" }, h("b", {}, `${pr.lessonsDone}/${pr.lessonsTotal}`), h("span", {}, "lessons")), h("div", { class: "stat-cell" }, h("b", {}, `${pr.labsDone}/${pr.labsTotal}`), h("span", {}, "labs")), h("div", { class: "stat-cell" }, h("b", {}, String(CL.dueCards(CL.cardsFor(p)).due.length)), h("span", {}, "cards due"))));
  };
  CL.route(/^home$/, (view) => {
    const S = CL.state; const r = CL.rankFor(S.points.total); const st = CL.streakNow(); const cards = CL.dueCards(CL.allCards());
    const lastPath = CL.lastActivePath() || CL.data.paths[0]; const next = lastPath ? CL.nextItem(lastPath) : null;
    const labsDone = Object.values(S.labs).filter((l) => l.done).length; const lessonsDone = Object.keys(S.lessons).length;
    view.append(CL.head("Dashboard", `${greeting()}${S.profile.name ? ", " + S.profile.name : ""}. Learn a little, type real commands, and let the review schedule do the remembering.`, "home"));
    view.append(h("section", { class: "card summary" },
      h("div", { class: "rank-card", style: "display:flex;flex-direction:column;align-items:center;gap:6px;min-width:120px" }, CL.rankEmblem(r.level, 76), h("strong", {}, r.name), h("span", { class: "small muted" }, r.next ? `${r.next - S.points.total} points to ${r.nextName}` : "Top rank reached")),
      h("div", { class: "summary-stats" },
        CL.miniStat(S.points.total.toLocaleString(), "Points", "purple", "star"),
        CL.miniStat(st ? `${st} day${st === 1 ? "" : "s"}` : "None yet", "Study streak", "orange", "flame"),
        CL.miniStat(String(cards.due.length + cards.fresh.length), "Cards ready today", "pink", "cards"),
        CL.miniStat(`${lessonsDone} · ${labsDone}`, "Lessons · labs done", "teal", "check")),
      h("div", { class: "summary-actions" },
        next ? h("a", { class: "btn primary", href: "#" + CL.itemHref(next) }, icon("play"), next.kind === "lab" ? "Continue: lab" : "Continue: next lesson") : null,
        h("a", { class: "btn", href: "#review" }, cards.due.length ? `Review ${cards.due.length} due card${cards.due.length === 1 ? "" : "s"}` : "Learn new cards"),
        h("button", { class: "btn", type: "button", onclick: () => CL.startPractice({ cert: "all", n: 10, mode: "study" }) }, "Quick 10 questions"),
        h("a", { class: "btn", href: "#exam" }, "Exam simulator"))));
    if (next) view.append(h("section", { class: "card stack" }, CL.cardHead("Pick up where you left off", lastPath.color, lastPath.icon, h("span", { class: "small muted" }, lastPath.title)),
      h("a", { class: "change-row", href: "#" + CL.itemHref(next) }, tile(next.kind === "lab" ? "teal" : "blue", next.kind === "lab" ? "terminal" : "book", "md"), h("div", { class: "stack", style: "gap:3px;min-width:0;flex:1" }, h("strong", {}, CL.itemTitle(next)), h("span", { class: "small muted" }, `${next.module.title} · ${next.kind === "lab" ? "hands-on lab" : (lastPath.lessons[next.id].mins || 6) + " minute lesson"}`)), icon("chevron", "row-chev")),
      CL.meter(CL.pathProgress(lastPath).pct, `${CL.pathProgress(lastPath).pct}% of the path`)));
    view.append(h("section", { class: "stack", style: "gap:14px" }, h("div", { class: "row between" }, h("h2", {}, "Learning paths"), h("a", { class: "btn sm", href: "#paths" }, "All paths")), h("div", { class: "path-grid" }, ...CL.data.paths.map(CL.pathCard))));
    const dec = CL.decemberCard ? CL.decemberCard() : null;
    view.append(h("div", { class: "grid two" },
      h("section", { class: "card stack" }, CL.cardHead("This week", "purple", "chart", h("a", { class: "small", href: "#progress" }, "Progress")), CL.weekBars(), h("p", { class: "small muted" }, "Points come from lessons, labs, quick checks, correct answers and card reviews. Daily caps on practice and cards keep the score honest.")),
      dec || h("section", { class: "card stack" }, CL.cardHead("Free console", "gray", "grid"), h("p", { class: "muted" }, "A router, two switches, a Windows server, a Windows client and a Linux automation host, all wired up and blank. Break things on purpose."), h("div", {}, h("a", { class: "btn sm", href: "#sandbox" }, "Open the console")))));
    const notices = CL.visibleCerts().filter((c) => CL.certStatus(c) !== "current" || c.watch);
    if (notices.length) view.append(h("section", { class: "card stack" }, CL.cardHead("Exam changes to know about", "indigo", "flag"),
      h("div", { class: "change-list" }, ...notices.map((c) => { const s2 = CL.certStatus(c); const p = CL.pathForCert(c.id); return h("a", { class: "change-row", href: "#" + (p ? "path-" + p.id : "cert-" + c.id) }, CL.vendorTile(c.vendor, "md"), h("div", { class: "stack", style: "gap:3px;min-width:0;flex:1" }, h("div", { class: "row", style: "gap:8px" }, h("strong", {}, `${c.vendor} ${c.name}`), s2 !== "current" ? CL.pill(s2) : null, c.watch ? h("span", { class: "pill new" }, c.watch) : null), h("span", { class: "small muted" }, c.retireNote)), icon("chevron", "row-chev")); }))));
  }, { section: "home" });

  // ---------- boot ----------
  setupDisplay(); renderNav(); setupRail(); applyRail(); CL.checkAwards();
  render(currentRoute(), true);
})();
