/* CustomTeQ Cert Lab: shared utilities, icons, Markdown-lite renderer and the progress store.
   Plain DOM, no framework, no build step. Everything hangs off window.CL. */
(function () {
  "use strict";
  const CL = (window.CL = window.CL || {});

  // ---------- content registry (data files call these) ----------
  CL.data = { catalog: [], omitted: [], checked: "", questions: [], paths: [], labs: [], guides: [], guideRules: [], atlas: null, challenges: [], career: null, ladder: [] };
  CL.addPath = (p) => CL.data.paths.push(p);
  CL.addLabs = (arr) => CL.data.labs.push(...arr);
  CL.addQuestions = (arr) => CL.data.questions.push(...arr);
  CL.engines = {};

  // ---------- DOM insertion guard ----------
  // append, prepend, replaceChildren, before and after turn null or undefined into the text "null" or "undefined".
  // Views often pass optional pieces such as "cond ? el : null", so drop empty values before they reach the DOM.
  const keep = (x) => x != null && x !== false && x !== true;
  if (typeof Element !== "undefined") for (const proto of [Element.prototype, DocumentFragment.prototype]) for (const m of ["append", "prepend", "replaceChildren", "before", "after"]) {
    const orig = proto[m]; if (typeof orig !== "function" || orig.__clGuard) continue;
    const wrapped = function (...a) { return orig.apply(this, a.filter(keep)); }; wrapped.__clGuard = true; proto[m] = wrapped;
  }

  // ---------- DOM helpers ----------
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "hidden") el.hidden = !!v;
      else if (k === "disabled") el.disabled = !!v;
      else if (k === "value") el.value = v;
      else if (k === "checked") el.checked = !!v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  Object.assign(CL, { $, $$, esc, h });

  // ---------- dates ----------
  const DAY = 86400000;
  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => (typeof k === "string" && /^\d{4}-\d{2}-\d{2}/.test(k)) ? new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) : new Date(k);
  const todayKey = () => keyOf(new Date());
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / DAY);
  const fmtDate = (d, opts) => parseKey(d).toLocaleDateString(undefined, opts || { year: "numeric", month: "short", day: "numeric" });
  const fmtDuration = (secs) => { secs = Math.max(0, Math.round(secs)); const m = Math.floor(secs / 60), s = secs % 60; return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m ? `${m} min ${s ? s + " s" : ""}`.trim() : `${s} s`; };
  const clock = (secs) => { secs = Math.max(0, Math.ceil(secs)); const hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60; return (hh ? hh + ":" + pad(mm) : mm) + ":" + pad(ss); };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + "s")}`;
  Object.assign(CL, { DAY, keyOf, parseKey, todayKey, addDays, daysBetween, fmtDate, fmtDuration, clock, shuffle, plural });

  // ---------- storage (may be missing or throw inside sandboxed frames) ----------
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch {} }
  };
  CL.ls = ls;

  // ---------- toast and dialogs (alert, confirm and prompt are blocked in some frames) ----------
  let toastT;
  CL.toast = function (msg) {
    let t = $("#toast"); if (t) t.remove();
    t = h("div", { class: "toast", id: "toast", role: "status" }, msg);
    document.body.append(t);
    clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2900);
  };
  CL.dialog = function ({ title, body, actions }) {
    const close = () => { scrim.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const acts = h("div", { class: "acts" }, ...(actions || [{ label: "OK", primary: true }]).map((a) => h("button", { class: "btn" + (a.primary ? " primary" : "") + (a.danger ? " danger" : ""), type: "button", onclick: () => { close(); a.onClick && a.onClick(); } }, a.label)));
    const scrim = h("div", { class: "modal-scrim", onclick: (e) => { if (e.target === scrim) close(); } },
      h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": title }, h("h2", {}, title), body ? (body.nodeType ? body : h("p", { class: "muted" }, body)) : null, acts));
    document.body.append(scrim); document.addEventListener("keydown", onKey);
    setTimeout(() => acts.querySelector(".primary, button")?.focus(), 30);
    return close;
  };
  CL.copyText = function (text, btn) {
    const done = () => { if (btn) { const o = btn.textContent; btn.textContent = "Copied"; setTimeout(() => (btn.textContent = o), 1300); } };
    const fallback = () => { const ta = h("textarea", { style: "position:fixed;opacity:0" }, text); document.body.append(ta); ta.select(); try { document.execCommand("copy"); done(); } catch { CL.toast("Copy is blocked here. Select the text and copy it yourself."); } ta.remove(); };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch { fallback(); }
  };
  CL.typingInField = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;

  // ---------- icons ----------
  const ICONS = {
    home: '<path d="M3.5 9.2 10 4l6.5 5.2V16a1 1 0 0 1-1 1H12v-4.5H8V17H4.5a1 1 0 0 1-1-1z"/>',
    check: '<circle cx="10" cy="10" r="7"/><path d="m6.8 10.2 2.2 2.2 4.4-4.8"/>',
    tick: '<path d="m5 10.5 3.2 3.2L15 6.5"/>',
    chart: '<path d="M3.5 16.5h13M6 13.5V10M10 13.5V5.5M14 13.5v-5"/>',
    flask: '<path d="M8 3.5v5.2L4.2 15a1.2 1.2 0 0 0 1 1.8h9.6a1.2 1.2 0 0 0 1-1.8L12 8.7V3.5M7 3.5h6M6.2 12.5h7.6"/>',
    layers: '<path d="M10 3.5 17 7l-7 3.5L3 7z"/><path d="m3 10.5 7 3.5 7-3.5M3 14l7 3.5 7-3.5"/>',
    flag: '<path d="M5 17V3.5M5 4.2h9.5l-2.2 3.3 2.2 3.3H5"/>',
    users: '<circle cx="7.5" cy="7.5" r="2.5"/><path d="M3 15.5c.5-2.5 2.3-3.8 4.5-3.8s4 1.3 4.5 3.8"/><circle cx="13.5" cy="8" r="2"/><path d="M13 11.8c1.8 0 3.3 1 3.8 3.2"/>',
    link: '<path d="M8.5 11.5 11.5 8.5M7 9.5l-1.8 1.8a2.6 2.6 0 0 0 3.7 3.7L10.7 13M13 10.5l1.8-1.8a2.6 2.6 0 0 0-3.7-3.7L9.3 7"/>',
    disk: '<rect x="3.5" y="4" width="13" height="12" rx="2"/><circle cx="10" cy="10" r="2.6"/><path d="M13.5 13.5h.01"/>',
    printer: '<path d="M6 8V3.8h8V8"/><rect x="3.5" y="8" width="13" height="6" rx="1.5"/><path d="M6 12.5h8v4H6z"/>',
    wrench: '<path d="M12.5 3.8a3.5 3.5 0 0 0-3.3 4.6L4 13.6a1.6 1.6 0 0 0 2.3 2.3l5.2-5.2a3.5 3.5 0 0 0 4.6-3.3l-2.1 2.1-2.2-.6-.6-2.2z"/>',
    network: '<rect x="8" y="3" width="4" height="3.5" rx=".8"/><rect x="3" y="13.5" width="4" height="3.5" rx=".8"/><rect x="13" y="13.5" width="4" height="3.5" rx=".8"/><path d="M10 6.5v3.5M5 13.5V10h10v3.5"/>',
    device: '<rect x="3" y="4" width="14" height="9.5" rx="1.5"/><path d="M7.5 16.5h5M10 13.5v3"/>',
    cloud: '<path d="M6 15.5h8.5a3 3 0 0 0 .4-6A4.5 4.5 0 0 0 6.3 8.6 3.5 3.5 0 0 0 6 15.5z"/>',
    chevron: '<path d="m7.5 5 5 5-5 5"/>',
    more: '<circle cx="5" cy="10" r="1.4" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1.4" fill="currentColor" stroke="none"/>',
    play: '<path d="M7 4.9v10.2a.9.9 0 0 0 1.4.8l8-5.1a.9.9 0 0 0 0-1.6l-8-5.1A.9.9 0 0 0 7 4.9z" fill="currentColor" stroke="none"/>',
    bolt: '<path d="M11 2.8 4.5 11h5l-1 6.2L15.5 9h-5z"/>',
    target: '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3.8"/><circle cx="10" cy="10" r=".9" fill="currentColor"/>',
    timer: '<circle cx="10" cy="11" r="6"/><path d="M10 8v3l2 1.5M8 2.8h4"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v12.5H5.5A1.5 1.5 0 0 0 4 17z"/><path d="M4 17a1.5 1.5 0 0 0 1.5 1H16v-2.5M7.5 6.5h5"/>',
    terminal: '<rect x="2.8" y="3.8" width="14.4" height="12.4" rx="2"/><path d="m6 8 2.5 2L6 12M10.5 12.5H14"/>',
    cards: '<rect x="5.5" y="3.5" width="11" height="13" rx="1.8"/><path d="M3.5 6v9.5A1.5 1.5 0 0 0 5 17h7.5"/>',
    map: '<path d="M3 5.5 7.5 3.8l5 1.8 4.5-1.8v10.7l-4.5 1.7-5-1.7L3 16.2z"/><path d="M7.5 3.8v10.7M12.5 5.6v10.6"/>',
    trophy: '<path d="M6.5 3.5h7v4a3.5 3.5 0 0 1-7 0z"/><path d="M6.5 5H4a2.5 2.5 0 0 0 2.6 3.2M13.5 5H16a2.5 2.5 0 0 1-2.6 3.2M10 11v2.8M7 16.5h6M8 13.8h4l.5 2.7h-5z"/>',
    flame: '<path d="M10 17.2c-3 0-5-2-5-4.8 0-2.5 1.8-4 2.7-6 .6 1.4 1.3 2.2 2.1 2.6.2-2.4 1.3-4.4 3.1-5.8-.2 2.4.7 4.1 2 5.7.9 1.1 1.2 2.2 1.2 3.4 0 2.9-2.3 4.9-6.1 4.9z"/>',
    star: '<path d="m10 3.2 2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 14l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z"/>',
    calendar: '<rect x="3.5" y="4.5" width="13" height="12" rx="2"/><path d="M3.5 8.5h13M7 3v3M13 3v3"/>',
    download: '<path d="M10 3.5v9M6.5 9l3.5 3.5L13.5 9M4 16.5h12"/>',
    upload: '<path d="M10 12.5v-9M6.5 7 10 3.5 13.5 7M4 16.5h12"/>',
    gear: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M4.9 15.1l1.4-1.4M13.7 6.3l1.4-1.4"/>',
    lock: '<rect x="4.5" y="9" width="11" height="8" rx="1.8"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/>',
    server: '<rect x="3.5" y="3.5" width="13" height="5.5" rx="1.3"/><rect x="3.5" y="11" width="13" height="5.5" rx="1.3"/><path d="M6.5 6.2h.01M6.5 13.8h.01" stroke-width="2.4"/>',
    shield: '<path d="M10 3 4.5 5v4.8c0 3.4 2.4 6 5.5 7.2 3.1-1.2 5.5-3.8 5.5-7.2V5z"/>',
    router: '<rect x="3" y="10.5" width="14" height="5.5" rx="1.5"/><path d="M6 13.2h.01M9 13.2h.01" stroke-width="2.4"/><path d="M10 10.5V6M7 6.5a4.2 4.2 0 0 1 6 0M5.2 4.6a7 7 0 0 1 9.6 0"/>',
    switch: '<rect x="2.8" y="6.5" width="14.4" height="7" rx="1.5"/><path d="M5.5 10h.01M8 10h.01M10.5 10h.01M13 10h.01" stroke-width="2.2"/>',
    refresh: '<path d="M15.5 8.5a5.5 5.5 0 0 0-10-2.2M4.5 11.5a5.5 5.5 0 0 0 10 2.2"/><path d="M5.3 3.5v3h3M14.7 16.5v-3h-3"/>',
    eye: '<path d="M2.5 10s2.7-5 7.5-5 7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5z"/><circle cx="10" cy="10" r="2.3"/>',
    x: '<path d="m5.5 5.5 9 9M14.5 5.5l-9 9"/>',
    plus: '<path d="M10 4.5v11M4.5 10h11"/>',
    arrow: '<path d="M4 10h11M11 6l4 4-4 4"/>',
    back: '<path d="M16 10H5M9 6l-4 4 4 4"/>',
    key: '<circle cx="7" cy="12.5" r="3"/><path d="m9.2 10.3 6.3-6.3M13.5 6l2 2M11.8 7.7l1.6 1.6"/>',
    globe: '<circle cx="10" cy="10" r="7"/><path d="M3 10h14M10 3a10.5 10.5 0 0 1 0 14M10 3a10.5 10.5 0 0 0 0 14"/>',
    wifi: '<path d="M3.5 8a9.5 9.5 0 0 1 13 0M6 10.8a6 6 0 0 1 8 0M8.4 13.4a2.5 2.5 0 0 1 3.2 0"/><path d="M10 16h.01" stroke-width="2.6"/>',
    award: '<circle cx="10" cy="8" r="4.5"/><path d="m7.5 11.8-1.3 5 3.8-1.8 3.8 1.8-1.3-5"/>',
    route: '<circle cx="5" cy="15" r="2"/><circle cx="15" cy="5" r="2"/><path d="M7 15h5.5a2.5 2.5 0 0 0 0-5h-5a2.5 2.5 0 0 1 0-5H13"/>',
    cert: '<rect x="3" y="3.5" width="14" height="10" rx="1.5"/><path d="M6 7h8M6 10h5"/><circle cx="13.5" cy="14.5" r="2.2"/><path d="m12.5 16.4-.5 2 1.5-.8 1.5.8-.5-2"/>',
    grid: '<rect x="3.5" y="3.5" width="5" height="5" rx="1"/><rect x="11.5" y="3.5" width="5" height="5" rx="1"/><rect x="3.5" y="11.5" width="5" height="5" rx="1"/><rect x="11.5" y="11.5" width="5" height="5" rx="1"/>',
    gift: '<rect x="3.5" y="8" width="13" height="8.5" rx="1.3"/><path d="M2.8 5.5h14.4V8H2.8zM10 5.5v11M10 5.5c-1.5-2.8-4.5-2.8-4.5-.8 0 1 1.5.8 4.5.8zM10 5.5c1.5-2.8 4.5-2.8 4.5-.8 0 1-1.5.8-4.5.8z"/>',
    bulb: '<path d="M7.5 14h5M8 16.5h4M10 3a4.5 4.5 0 0 0-2.7 8.1c.5.4.7.9.7 1.5V14h4v-1.4c0-.6.2-1.1.7-1.5A4.5 4.5 0 0 0 10 3z"/>',
    info: '<circle cx="10" cy="10" r="7"/><path d="M10 9v4.5M10 6.5h.01" stroke-width="2"/>',
    warn: '<path d="M10 3.5 2.8 16h14.4z"/><path d="M10 8.5v3.5M10 14h.01" stroke-width="2"/>',
    briefcase: '<rect x="3" y="6.5" width="14" height="9.5" rx="1.6"/><path d="M7.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 12.5 5v1.5M3 10.5h14"/>',
    compass: '<circle cx="10" cy="10" r="7"/><path d="m12.8 7.2-1.6 4-4 1.6 1.6-4z"/>',
    list: '<path d="M7.5 5.5h9M7.5 10h9M7.5 14.5h9"/><path d="M3.8 5.5h.01M3.8 10h.01M3.8 14.5h.01" stroke-width="2.4"/>'
  };
  const svg = (name) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const icon = (name, cls) => h("span", { class: "ico" + (cls ? " " + cls : ""), "aria-hidden": "true", html: svg(name) });
  const tile = (color, name, size) => h("span", { class: `tile t-${color}${size ? " " + size : ""}`, "aria-hidden": "true", html: svg(name) });
  const VENDORS = {
    Microsoft: { mono: "MS", cls: "v-ms" }, CompTIA: { mono: "Co", cls: "v-comptia" }, Cisco: { mono: "Ci", cls: "v-cisco" },
    AWS: { mono: "aws", cls: "v-aws" }, Google: { mono: "G", cls: "v-google" }, PeopleCert: { mono: "PC", cls: "v-peoplecert" }
  };
  const vendorTile = (v, size) => { const m = VENDORS[v] || { mono: String(v || "?").slice(0, 2), cls: "t-gray" }; return h("span", { class: `tile mono ${m.cls}${size ? " " + size : ""}`, "aria-hidden": "true" }, m.mono); };
  function ring(pct, size, sw, title) {
    const r = (size - sw) / 2, cx = size / 2, C = 2 * Math.PI * r;
    const has = pct != null; const val = has ? Math.max(0, Math.min(100, pct)) : 0;
    const cls = !has ? "" : pct >= 80 ? "good" : pct >= 60 ? "" : "low";
    const valCircle = has && val > 0 ? `<circle class="ring-val" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - val / 100)).toFixed(2)}" transform="rotate(-90 ${cx} ${cx})" style="--c:${C.toFixed(2)}"/>` : "";
    return h("span", { class: "ring-wrap", title: title || null, html: `<svg class="ring ${cls}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="ring-track" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${sw}"/>${valCircle}</svg>` });
  }
  function bigRing(pct, size, caption, label) {
    return h("div", { class: "big-ring", style: `width:${size}px;height:${size}px`, role: "img", "aria-label": `${pct == null ? 0 : pct} percent ${caption || ""}` },
      ring(pct, size, Math.max(7, Math.round(size / 11))),
      h("div", { class: "big-ring-label" }, h("strong", {}, label != null ? label : (pct == null ? 0 : pct) + "%"), caption ? h("span", {}, caption) : null));
  }
  const bar = (pct, cls) => h("div", { class: "bar" + (cls ? " " + cls : "") }, h("span", { style: `width:${Math.max(0, Math.min(100, pct || 0))}%` }));
  Object.assign(CL, { ICONS, svg, icon, tile, vendorTile, ring, bigRing, bar });

  // ---------- Markdown-lite for lesson text ----------
  // Supports: ## and ### headings, paragraphs, - and 1. lists (one nested level), | tables |,
  // ```fenced code```, callouts "!exam:", "!work:", "!tip:", "!warn:", "!note:", and inline **bold**, _italic_, `code`, [text](url).
  function inline(s) {
    const codes = [];
    let t = esc(s).replace(/`([^`]+)`|\{\{(.+?)\}\}/g, (m, a, b) => { codes.push(a != null ? a : b); return `\u0000${codes.length - 1}\u0000`; });
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|#[A-Za-z0-9-]+)\)/g, (m, txt, url) => url.startsWith("#") ? `<a href="${url}">${txt}</a>` : `<a href="${url}" target="_blank" rel="noopener">${txt}</a>`);
    return t.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[+i]}</code>`);
  }
  // Lesson sections and exam-trap notes can name the official objectives they teach: "## Spine and leaf [1.6b]" or
  // "!exam[1.6b]: ...". The ids render as small chips and let tools/depthcheck.js verify the depth rule.
  const OBJ_TAG = /\s*\[((?:\d+\.\d+[a-z]?)(?:\s*,\s*\d+\.\d+[a-z]?)*)\]\s*$/;
  const objChips = (ids) => ids.split(/\s*,\s*/).map((x) => ` <span class="obj-chip" title="Official objective ${esc(x)}">${esc(x)}</span>`).join("");
  CL.OBJ_TAG = OBJ_TAG;
  const CALLOUT = { exam: ["blue", "target", "On the exam"], work: ["green", "briefcase", "At work"], tip: ["indigo", "bulb", "Tip"], warn: ["orange", "warn", "Watch out"], note: ["gray", "info", "Note"] };
  function md(src) {
    const raw = String(src || "").replace(/\r/g, "").replace(/\t/g, "  ").split("\n");
    const ind = Math.min(...raw.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length), 99);
    const L = raw.map((l) => l.slice(Math.min(ind, l.match(/^ */)[0].length)));
    const out = []; let i = 0;
    const isBlockStart = (l) => /^(#{2,4})\s|^```|^~~~|^!(exam|work|tip|warn|note)\b|^\s*\||^\s*[-*]\s+|^\s*\d+\.\s+/.test(l);
    while (i < L.length) {
      const line = L[i];
      if (!line.trim()) { i++; continue; }
      let m = line.match(/^(```|~~~)\s*([\w-]*)\s*$/);
      if (m) { const fence = m[1]; m = [m[0], m[2]]; const buf = []; i++; while (i < L.length && L[i].trim() !== fence) buf.push(L[i++]); i++; out.push(`<pre class="code" data-lang="${esc(m[1])}">${esc(buf.join("\n"))}</pre>`); continue; }
      m = line.match(/^(#{2,4})\s+(.+)$/);
      if (m) { const lv = m[1].length + 1; const t = m[2].match(OBJ_TAG); const text = t ? m[2].slice(0, t.index) : m[2]; out.push(`<h${lv}>${inline(text)}${t ? objChips(t[1]) : ""}</h${lv}>`); i++; continue; }
      m = line.match(/^!(exam|work|tip|warn|note)(?:\[([^\]]+)\])?\s*:?\s*(.*)$/);
      if (m) {
        const buf = [m[3]]; i++;
        while (i < L.length && L[i].trim() && !isBlockStart(L[i])) buf.push(L[i++].trim());
        const [c, ic, label0] = CALLOUT[m[1]]; const label = m[1] === "exam" && m[2] ? "Exam trap" : label0;
        out.push(`<div class="callout ${m[1]}"><span class="tile sm t-${c}" aria-hidden="true">${svg(ic)}</span><div><strong class="k">${label}${m[2] ? objChips(m[2]) : ""}</strong>${inline(buf.join(" "))}</div></div>`);
        continue;
      }
      if (/^\s*\|/.test(line)) {
        const rows = []; while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++]);
        const cells = (r) => r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        const head = cells(rows[0]); const body = rows.slice(1).filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r)).map(cells);
        out.push(`<div class="tbl-wrap scroll"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
        continue;
      }
      if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
        const ordered = /^\s*\d+\.\s+/.test(line); const items = [];
        while (i < L.length && (/^\s*([-*]|\d+\.)\s+/.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && items.length))) {
          const l = L[i]; const nested = /^\s{2,}/.test(l);
          const text = l.replace(/^\s*([-*]|\d+\.)\s+/, "");
          if (nested && items.length) { const last = items[items.length - 1]; if (/^\s*([-*]|\d+\.)\s+/.test(l)) last.sub.push(text); else last.text += " " + l.trim(); }
          else items.push({ text, sub: [] });
          i++;
        }
        const tag = ordered ? "ol" : "ul";
        out.push(`<${tag}>${items.map((it) => `<li>${inline(it.text)}${it.sub.length ? `<ul>${it.sub.map((s) => `<li>${inline(s)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</${tag}>`);
        continue;
      }
      const buf = [line.trim()]; i++;
      while (i < L.length && L[i].trim() && !isBlockStart(L[i])) buf.push(L[i++].trim());
      out.push(`<p>${inline(buf.join(" "))}</p>`);
    }
    return out.join("\n");
  }
  function addCopyButtons(root) {
    $$("pre.code", root).forEach((pre) => {
      if (pre.querySelector(".copy")) return;
      const text = pre.textContent;
      pre.append(h("button", { class: "copy", type: "button", onclick: (e) => CL.copyText(text, e.currentTarget) }, "Copy"));
    });
    return root;
  }
  CL.md = md; CL.inline = inline;
  CL.mdEl = (src, cls) => addCopyButtons(h("div", { class: "prose" + (cls ? " " + cls : ""), html: md(src) }));
  CL.addCopyButtons = addCopyButtons;

  // ---------- progress store ----------
  const KEY = "cl.state.v1";
  const blank = () => ({
    v: 1, created: new Date().toISOString(), profile: { name: "" },
    answers: {}, sessions: [], lessons: {}, tries: {}, quizzes: {}, labs: {}, cards: {}, exams: [], examCycle: {},
    points: { total: 0, byDay: {}, cat: {}, log: [] }, streak: { last: null, count: 0, best: 0 },
    awards: {}, ladder: {}, plans: {}, challenge: {}, prefs: { newCards: 20 }
  });
  function load() { const s = ls.get(KEY, null); return s && s.v === 1 ? Object.assign(blank(), s) : blank(); }
  CL.state = load();
  CL.storageOK = ls.set("cl.probe", 1);
  let saveT;
  CL.save = () => { clearTimeout(saveT); saveT = setTimeout(() => ls.set(KEY, CL.state), 250); };
  CL.saveNow = () => { clearTimeout(saveT); ls.set(KEY, CL.state); };
  window.addEventListener("pagehide", () => CL.saveNow());

  // Ranks are the personal version of a leaderboard: points earned by learning, never by time spent.
  CL.RANKS = [
    ["Patch Cable", 0], ["Link Light", 150], ["Access Port", 400], ["Trunk Link", 800], ["Default Gateway", 1400],
    ["Routing Table", 2200], ["Area Zero", 3200], ["Root Bridge", 4500], ["Core Layer", 6000], ["Network Architect", 8000]
  ];
  CL.rankFor = function (pts) {
    let i = 0; while (i + 1 < CL.RANKS.length && pts >= CL.RANKS[i + 1][1]) i++;
    const [name, min] = CL.RANKS[i]; const next = CL.RANKS[i + 1];
    return { level: i + 1, name, min, next: next ? next[1] : null, nextName: next ? next[0] : null, pct: next ? Math.round((100 * (pts - min)) / (next[1] - min)) : 100 };
  };
  const CAPS = { practice: 150, cards: 120, exam: 150 };
  CL.award = function (n, why, cat) {
    const S = CL.state; const day = todayKey();
    if (cat && CAPS[cat]) { const k = day + ":" + cat; const used = S.points.cat[k] || 0; n = Math.max(0, Math.min(n, CAPS[cat] - used)); S.points.cat[k] = used + n; }
    touchStreak(day);
    if (!n) { CL.save(); return 0; }
    const before = CL.rankFor(S.points.total).level;
    S.points.total += n; S.points.byDay[day] = (S.points.byDay[day] || 0) + n;
    S.points.log.push({ d: day, p: n, w: why }); if (S.points.log.length > 400) S.points.log = S.points.log.slice(-400);
    for (const k of Object.keys(S.points.cat)) if (!k.startsWith(day)) delete S.points.cat[k];
    const after = CL.rankFor(S.points.total);
    if (after.level > before) setTimeout(() => CL.toast(`New rank: ${after.name}`), 900);
    CL.checkAwards(); CL.save(); CL.emit("points");
    return n;
  };
  function touchStreak(day) {
    const st = CL.state.streak; if (st.last === day) return;
    st.count = st.last && daysBetween(st.last, day) === 1 ? st.count + 1 : 1;
    st.last = day; st.best = Math.max(st.best, st.count);
  }
  CL.streakNow = () => { const st = CL.state.streak; if (!st.last) return 0; const gap = daysBetween(st.last, todayKey()); return gap <= 1 ? st.count : 0; };

  // ---------- events (views refresh badges and status when progress changes) ----------
  const subs = {};
  CL.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
  CL.emit = (ev, data) => (subs[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.warn(e); } });

  // ---------- learning records ----------
  CL.lessonDone = (id) => { if (CL.state.lessons[id]) return false; CL.state.lessons[id] = new Date().toISOString(); CL.award(10, "Lesson finished"); CL.emit("progress"); return true; };
  CL.tryDone = (id) => { if (CL.state.tries[id]) return false; CL.state.tries[id] = new Date().toISOString(); CL.award(5, "Try it exercise"); return true; };
  CL.quizDone = (id, ok) => { const had = CL.state.quizzes[id]; CL.state.quizzes[id] = had || ok; if (ok && !had) CL.award(5, "Quick check"); else CL.save(); };
  CL.recordAnswer = function (q, ok) {
    const a = (CL.state.answers[q.id] = CL.state.answers[q.id] || { c: 0, w: 0, cert: q.cert, domain: q.domain });
    a.cert = q.cert; a.domain = q.domain;
    if (ok) a.c++; else a.w++; a.last = new Date().toISOString();
    if (ok) CL.award(2, "Correct answer", "practice"); else { touchStreak(todayKey()); CL.save(); }
    CL.emit("progress");
  };
  CL.labState = (id) => (CL.state.labs[id] = CL.state.labs[id] || { tasks: {}, done: null, best: null, hints: 0 });
  CL.labTaskDone = function (labId, idx, pts) { const s = CL.labState(labId); if (s.tasks[idx]) return false; s.tasks[idx] = new Date().toISOString(); CL.award(pts || 10, "Lab task"); return true; };
  CL.labFinished = function (labId, secs) {
    const s = CL.labState(labId); const first = !s.done;
    s.done = s.done || new Date().toISOString(); s.best = s.best ? Math.min(s.best, secs) : secs;
    if (first) CL.award(25, "Lab complete"); else CL.save();
    CL.emit("progress"); return first;
  };
  CL.challengeDone = (day) => { if (CL.state.challenge[day]) return false; CL.state.challenge[day] = new Date().toISOString(); CL.award(30, "Daily challenge"); return true; };

  // ---------- spaced review for flashcards (a light SM-2) ----------
  CL.cardState = (id) => CL.state.cards[id] || null;
  CL.previewIntervals = function (c) {
    c = c || { ivl: 0, ease: 2.5, reps: 0 };
    const base = (r) => {
      if (r === 0) return 0;
      if (!c.reps) return r === 1 ? 1 : r === 2 ? 2 : 4;
      if (c.reps === 1) return r === 1 ? 2 : r === 2 ? 4 : 7;
      return Math.max(1, Math.round(c.ivl * (r === 1 ? 1.2 : r === 2 ? c.ease : c.ease * 1.35)));
    };
    return [0, 1, 2, 3].map(base);
  };
  CL.reviewCard = function (id, rating) {
    const c = CL.state.cards[id] || { ivl: 0, ease: 2.5, reps: 0, lapses: 0, seen: todayKey() };
    const ivl = CL.previewIntervals(c)[rating];
    if (rating === 0) { c.lapses++; c.reps = 0; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); }
    else { c.ivl = ivl; c.reps++; c.ease = Math.min(3, Math.max(1.3, c.ease + (rating === 1 ? -0.15 : rating === 3 ? 0.12 : 0))); }
    c.due = addDays(todayKey(), rating === 0 ? 0 : ivl); c.last = todayKey();
    CL.state.cards[id] = c;
    CL.award(1, "Flashcard review", "cards");
    return c;
  };
  CL.newCardsToday = () => Object.values(CL.state.cards).filter((c) => c.seen === todayKey()).length;

  // ---------- awards (achievements) ----------
  const count = (o) => Object.keys(o || {}).length;
  CL.AWARDS = [
    { id: "first-lesson", name: "First lesson", desc: "Finish any lesson", tile: "blue", icon: "book", test: (S) => count(S.lessons) >= 1 },
    { id: "ten-lessons", name: "Ten lessons", desc: "Finish 10 lessons", tile: "blue", icon: "layers", test: (S) => count(S.lessons) >= 10 },
    { id: "fifty-lessons", name: "Fifty lessons", desc: "Finish 50 lessons", tile: "indigo", icon: "star", test: (S) => count(S.lessons) >= 50 },
    { id: "first-lab", name: "Hands on", desc: "Complete a browser lab", tile: "teal", icon: "terminal", test: (S) => Object.values(S.labs).some((l) => l.done) },
    { id: "five-labs", name: "Lab regular", desc: "Complete 5 browser labs", tile: "teal", icon: "flask", test: (S) => Object.values(S.labs).filter((l) => l.done).length >= 5 },
    { id: "no-hints", name: "No hints needed", desc: "Finish a lab without opening a hint", tile: "purple", icon: "bulb", test: (S) => Object.values(S.labs).some((l) => l.done && l.cleanRun) },
    { id: "streak-3", name: "Three in a row", desc: "Study 3 days in a row", tile: "orange", icon: "flame", test: (S) => S.streak.best >= 3 },
    { id: "streak-7", name: "Full week", desc: "Study 7 days in a row", tile: "orange", icon: "flame", test: (S) => S.streak.best >= 7 },
    { id: "streak-30", name: "Habit formed", desc: "Study 30 days in a row", tile: "red", icon: "flame", test: (S) => S.streak.best >= 30 },
    { id: "cards-100", name: "Card counter", desc: "Review 100 flashcards", tile: "pink", icon: "cards", test: (S) => Object.values(S.cards).reduce((a, c) => a + (c.reps || 0) + (c.lapses || 0), 0) >= 100 },
    { id: "exam-80", name: "Exam ready", desc: "Score 80% or more in a timed simulation", tile: "green", icon: "timer", test: (S) => S.exams.some((e) => e.mode === "sim" && e.pct >= 80 && e.n >= 10) },
    { id: "exam-full", name: "Full length", desc: "Finish a full-length simulation", tile: "green", icon: "trophy", test: (S) => S.exams.some((e) => e.full) },
    { id: "subnet-20", name: "Subnet sprinter", desc: "Answer 20 subnetting drills correctly", tile: "indigo", icon: "bolt", test: (S) => (S.sprint || 0) >= 20 },
    { id: "booked", name: "Date on the calendar", desc: "Set an exam date in the planner", tile: "blue", icon: "calendar", test: (S) => Object.values(S.plans).some((p) => p.examDate) },
    { id: "challenge-7", name: "Week of challenges", desc: "Finish 7 December challenges", tile: "red", icon: "gift", test: (S) => count(S.challenge) >= 7 },
    { id: "challenge-24", name: "December complete", desc: "Finish all 24 December challenges", tile: "red", icon: "trophy", test: (S) => count(S.challenge) >= 24 }
  ];
  CL.checkAwards = function () {
    const S = CL.state; let fresh = [];
    for (const a of CL.AWARDS) if (!S.awards[a.id] && a.test(S)) { S.awards[a.id] = todayKey(); fresh.push(a); }
    for (const a of CL.data.paths) if (!S.awards["path-" + a.id] && CL.pathProgress && CL.pathProgress(a).pct === 100) { S.awards["path-" + a.id] = todayKey(); fresh.push({ name: a.short + " path complete" }); }
    fresh.forEach((a, i) => setTimeout(() => CL.toast(`Award earned: ${a.name}`), 1400 + i * 1600));
  };

  // ---------- backup (export and import) ----------
  // The backup carries the progress store plus any unfinished simulation and the last score report, so a restore on
  // another device can resume a run. Backups made before these extras existed restore exactly as before.
  const EXTRAS = ["cl.examRun", "cl.examLast"];
  CL.exportText = () => { const extras = {}; for (const k of EXTRAS) { const v = ls.get(k, null); if (v != null) extras[k] = v; } return JSON.stringify({ app: "CustomTeQ Cert Lab", format: 1, exported: new Date().toISOString(), state: CL.state, extras }); };
  CL.importText = function (text) {
    let obj; try { obj = JSON.parse(text); } catch { throw new Error("That text is not a Cert Lab backup. It must be the full text you copied or downloaded."); }
    const st = obj && obj.state; if (!st || st.v !== 1 || typeof st.points !== "object") throw new Error("This file is not a Cert Lab backup, or it comes from a newer version.");
    CL.state = Object.assign(blank(), st); CL.saveNow();
    if (obj.extras && typeof obj.extras === "object") for (const k of EXTRAS) { if (obj.extras[k] != null) ls.set(k, obj.extras[k]); else ls.del(k); }
    CL.emit("progress"); CL.emit("points");
  };
  CL.resetAll = () => { CL.state = blank(); CL.saveNow(); CL.emit("progress"); CL.emit("points"); };
})();
