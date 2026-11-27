/* CustomTeQ Cert Lab: the terminal window shared by lessons, labs and the free console.
   One tab per device, each with its own session stack (SSH and PowerShell remoting push a session),
   history, Tab completion, IOS "?" help, masked password prompts, console log messages, and an editor overlay. */
(function () {
  "use strict";
  const CL = window.CL; const { h, icon } = CL;
  const KIND_COLOR = { router: "#7cb7ff", switch: "#7fd99a", l3switch: "#5fd0c5", server: "#ffcf6e", pc: "#c5a3ff", laptop: "#c5a3ff", linux: "#ff9f7a", mac: "#e0e0e0", cloud: "#9aa3ad" };

  function newSession(dev) {
    const E = CL.engines[dev.engine];
    if (!E) return null;
    if (dev.engine === "ios") return E.session(dev, { priv: !!dev.startPriv });
    if (dev.engine === "win") return E.session(dev, { shell: dev.shell || "ps" });
    return E.session(dev, {});
  }

  CL.Term = function (o) {
    const lab = o.lab; const names = (o.devices || Object.keys(lab.devices)).filter((n) => lab.devices[n] && CL.engines[lab.devices[n].engine]);
    const T = { el: null, cur: null, tabs: {}, destroyed: false };
    const chipBar = h("div", { class: "term-bar", role: "tablist", "aria-label": "Devices" });
    const outEl = h("div", { class: "term-out", role: "log", "aria-live": "polite", tabindex: "-1" });
    const pr = h("span", { class: "pr" });
    const input = h("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Command", enterkeyhint: "send", placeholder: o.placeholder || "" });
    const inRow = h("div", { class: "term-in" }, pr, input);
    const keys = h("div", { class: "term-keys", "aria-label": "Terminal keys" });
    const editorBox = h("div", { class: "editor", hidden: true });
    const tools = h("div", { class: "term-tools" },
      h("button", { type: "button", title: "Copy this device's output", onclick: () => { const st = T.tabs[T.cur]; CL.copyText(st.buf.map((l) => l.t).join("\n"), null); CL.toast("Output copied"); } }, "Copy"),
      h("button", { type: "button", title: "Clear the screen", onclick: () => { T.tabs[T.cur].buf = []; render(); input.focus(); } }, "Clear"));
    T.el = h("div", { class: "term" + (o.mini ? " mini" : "") }, h("div", { class: "term-bar-wrap", style: "display:contents" }, chipBar), outEl, inRow, editorBox, keys);
    chipBar.append(tools);

    for (const n of names) {
      const dev = lab.devices[n]; const sess = newSession(dev);
      T.tabs[n] = { dev, stack: [sess], buf: [], hi: null, draft: "", shownPrompt: null };
      const chip = h("button", { type: "button", class: "term-chip", role: "tab", "aria-selected": "false", onclick: () => select(n) }, h("span", { class: "k", style: `color:${KIND_COLOR[dev.cfg && dev.cfg.kind] || KIND_COLOR[dev.type] || "#9aa3ad"}` }), dev.label || n);
      T.tabs[n].chip = chip; chipBar.insertBefore(chip, tools);
      if (o.banner !== false) intro(n);
    }
    if (names.length <= 1 && o.mini) chipBar.querySelectorAll(".term-chip").forEach((c) => c.setAttribute("tabindex", "-1"));

    function intro(n) {
      const st = T.tabs[n]; const d = st.dev;
      if (d.engine === "ios") { st.buf.push({ t: `${d.name} console. Press Enter to start. Type ? for help at any prompt.`, c: "dim" }); }
      else if (d.engine === "win") { if ((d.shell || "ps") === "ps") { st.buf.push({ t: "Windows PowerShell", c: "" }, { t: "Copyright (C) Microsoft Corporation. All rights reserved.", c: "" }, { t: "", c: "" }); } else st.buf.push({ t: `Microsoft Windows [Version 10.0.${d.cfg.build}]`, c: "" }, { t: "(c) Microsoft Corporation. All rights reserved.", c: "" }, { t: "", c: "" }); }
      else if (d.engine === "linux") { st.buf.push(d.cfg.flavor === "mac" ? { t: `Last login: ${new Date().toDateString()} on ttys000`, c: "dim" } : { t: "Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64)", c: "dim" }, { t: "", c: "" }); }
    }
    const sess = () => { const st = T.tabs[T.cur]; return st.stack[st.stack.length - 1]; };
    function push(n, lines) { const st = T.tabs[n]; for (const l of lines) st.buf.push(l); if (st.buf.length > 900) st.buf.splice(0, st.buf.length - 900); }
    function lineEl(l) { return h("div", { class: "ln-" + (l.c === "err" ? "err" : l.c === "ok" ? "ok" : l.c === "warn" ? "warn" : l.c === "dim" ? "dim" : l.c === "sys" ? "sys" : "in") }, l.t === "" ? " " : l.t); }
    function render() { const st = T.tabs[T.cur]; outEl.replaceChildren(...st.buf.map(lineEl)); syncPrompt(); outEl.scrollTop = outEl.scrollHeight; }
    function append(n, lines) { push(n, lines); if (n === T.cur) { for (const l of lines) outEl.append(lineEl(l)); while (outEl.childElementCount > 900) outEl.firstChild.remove(); outEl.scrollTop = outEl.scrollHeight; } }
    function syncPrompt() {
      const s = sess(); let p = s.prompt(); const st = T.tabs[T.cur];
      if (p.includes("\n")) { const parts = p.split("\n"); const head = parts.slice(0, -1).join("\n"); if (st.shownPrompt !== p) { append(T.cur, head.split("\n").map((t) => ({ t, c: "" }))); st.shownPrompt = p; } p = parts[parts.length - 1]; } else st.shownPrompt = null;
      pr.textContent = p; input.type = s.masked() ? "password" : "text";
      keys.querySelectorAll("[data-ios]").forEach((b) => (b.hidden = s.engine !== "ios"));
    }
    function select(n) {
      if (!T.tabs[n]) return; T.cur = n;
      for (const [k, st] of Object.entries(T.tabs)) st.chip.setAttribute("aria-selected", String(k === n));
      closeEditor(true); render(); if (o.autofocus !== false) setTimeout(() => input.focus({ preventScroll: true }), 0);
      o.onSelect && o.onSelect(n);
    }
    function run(line, opts) {
      opts = opts || {}; const n = T.cur; const st = T.tabs[n]; const s = sess();
      const masked = s.masked(); const shown = pr.textContent;
      if (!opts.silentEcho) append(n, [{ t: shown + (masked ? "" : line), c: "" }]);
      let res; try { res = s.exec(line); } catch (e) { console.error(e); res = { lines: [{ t: "simulator error: " + e.message, c: "err" }] }; }
      if (res.clear) { st.buf = []; outEl.replaceChildren(); }
      append(n, res.lines || []);
      if (res.hint) append(n, [{ t: "Tip: " + res.hint, c: "sys" }]);
      if (res.push) st.stack.push(res.push);
      if (res.pop && st.stack.length > 1) { st.stack.pop(); }
      if (res.edit) openEditor(res.edit);
      st.hi = null; input.value = res.keepInput != null ? res.keepInput : "";
      syncPrompt();
      try { o.onResult && o.onResult(n, line, res, s); } catch (e) { console.warn(e); }
      return res;
    }
    function pullLogs(n) { const st = T.tabs[n]; if (!st) return; const d = st.dev; if (!d.console || !d.console.length) return; const lines = d.console.splice(0).map((t) => ({ t, c: "warn" })); append(n, lines); }
    const watcher = (kind, devName) => { if (T.destroyed) return; if (kind === "log") pullLogs(devName); };
    lab.onChange(watcher);

    // editor overlay (nano, vi)
    let editState = null;
    function openEditor(ed) {
      editState = ed; const ta = h("textarea", { spellcheck: "false", "aria-label": "File contents", value: ed.text });
      const msg = h("div", { class: "small", style: "color:var(--t-dim);font:12px var(--f-mono)" }, ed.readOnly ? "[ Read-only: you opened this file without sudo ]" : "Edit, then Save. Spaces only in YAML, never tabs.");
      ta.addEventListener("keydown", (e) => { if (e.key === "Tab") { e.preventDefault(); const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + "  " + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = p + 2; } if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "o")) { e.preventDefault(); save(); } if (e.key === "Escape" || ((e.ctrlKey) && e.key === "x")) { e.preventDefault(); closeEditor(); } });
      const save = () => { const r = ed.save(ta.value); append(T.cur, [{ t: r || "[ Saved ]", c: /Error/.test(r || "") ? "err" : "dim" }]); if (!/Error/.test(r || "")) closeEditor(); else msg.textContent = r; o.onResult && o.onResult(T.cur, "", { lines: [], saved: ed.title }, sess()); };
      editorBox.replaceChildren(h("div", { style: "font:600 12px var(--f-mono);color:var(--t-acc)" }, `GNU nano 7.2    ${ed.title}`), ta, msg, h("div", { class: "hstack", style: "display:flex;gap:8px" }, h("button", { type: "button", class: "save", onclick: save, disabled: ed.readOnly }, "Save"), h("button", { type: "button", class: "cancel", onclick: () => closeEditor() }, "Close")));
      editorBox.hidden = false; outEl.hidden = true; inRow.hidden = true; setTimeout(() => ta.focus(), 0);
    }
    function closeEditor(silent) { if (!editState) return; editState = null; editorBox.hidden = true; outEl.hidden = false; inRow.hidden = false; editorBox.replaceChildren(); if (!silent) { render(); input.focus(); } }

    // keyboard
    input.addEventListener("keydown", (e) => {
      const s = sess(); const st = T.tabs[T.cur];
      if (e.key === "Enter") { e.preventDefault(); run(input.value); return; }
      if (e.key === "Tab") { e.preventDefault(); if (s.masked()) return; const r = s.complete ? s.complete(input.value) : null; if (r) input.value = r; else flash(); return; }
      if (e.key === "?" && s.engine === "ios" && !s.masked()) { e.preventDefault(); const t = input.value; append(T.cur, [{ t: pr.textContent + t + "?", c: "" }]); const res = s.exec(t + "?"); append(T.cur, res.lines || []); input.value = res.keepInput != null ? res.keepInput : t; return; }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault(); if (s.masked()) return; const H = s.hist || []; if (!H.length) return;
        if (st.hi == null) { st.draft = input.value; st.hi = H.length; }
        st.hi = Math.max(0, Math.min(H.length, st.hi + (e.key === "ArrowUp" ? -1 : 1)));
        input.value = st.hi === H.length ? st.draft : H[st.hi]; setTimeout(() => input.setSelectionRange(input.value.length, input.value.length), 0); return;
      }
      if (e.ctrlKey && (e.key === "c" || e.key === "C")) { if (window.getSelection && String(window.getSelection()).length) return; e.preventDefault(); ctrlC(); return; }
      if (e.ctrlKey && (e.key === "z" || e.key === "Z") && s.engine === "ios") { e.preventDefault(); ctrlZ(); return; }
      if (e.ctrlKey && (e.key === "l" || e.key === "L")) { e.preventDefault(); st.buf = []; render(); return; }
      if (e.ctrlKey && (e.key === "a" || e.key === "A") && s.engine !== "win") { e.preventDefault(); input.setSelectionRange(0, 0); return; }
      if (e.ctrlKey && (e.key === "u" || e.key === "U")) { e.preventDefault(); input.value = ""; return; }
    });
    function ctrlC() { const s = sess(); append(T.cur, [{ t: pr.textContent + (s.masked() ? "" : input.value) + "^C", c: "" }]); if (s.pending) s.pending = null; input.value = ""; syncPrompt(); }
    function ctrlZ() { const s = sess(); if (s.engine !== "ios") return; if (s.mode === "user" || s.mode === "priv") { append(T.cur, [{ t: pr.textContent + input.value, c: "" }]); input.value = ""; return; } append(T.cur, [{ t: pr.textContent + input.value + "^Z", c: "" }]); input.value = ""; const res = s.exec("end"); append(T.cur, res.lines || []); syncPrompt(); }
    function flash() { inRow.animate ? inRow.animate([{ opacity: 1 }, { opacity: .45 }, { opacity: 1 }], { duration: 180 }) : null; }
    outEl.addEventListener("mouseup", () => { if (!String(window.getSelection ? window.getSelection() : "").length) input.focus({ preventScroll: true }); });
    input.addEventListener("focus", () => T.el.classList.add("focus")); input.addEventListener("blur", () => T.el.classList.remove("focus"));

    // touch keys
    const key = (label, fn, ios) => { const b = h("button", { type: "button", onclick: (e) => { e.preventDefault(); fn(); input.focus(); } }, label); if (ios) b.dataset.ios = "1"; keys.append(b); };
    key("Tab", () => { const r = sess().complete ? sess().complete(input.value) : null; if (r) input.value = r; else flash(); });
    key("?", () => { const s = sess(); if (s.engine !== "ios") { input.value += "?"; return; } const t = input.value; append(T.cur, [{ t: pr.textContent + t + "?", c: "" }]); const res = s.exec(t + "?"); append(T.cur, res.lines || []); input.value = res.keepInput != null ? res.keepInput : t; }, true);
    key("↑", () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" })));
    key("↓", () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })));
    key("Ctrl+C", ctrlC); key("Ctrl+Z", ctrlZ, true);
    key("|", () => { input.value += " | "; }); key("-", () => { input.value += "-"; }); key("/", () => { input.value += "/"; });

    T.select = select;
    T.run = (devName, line) => { if (devName && devName !== T.cur) select(devName); return run(line); };
    T.fill = (text) => { input.value = text; input.focus(); };
    T.focus = () => input.focus();
    T.session = (n) => { const st = T.tabs[n || T.cur]; return st && st.stack[st.stack.length - 1]; };
    T.rootSession = (n) => { const st = T.tabs[n || T.cur]; return st && st.stack[0]; };
    T.transcript = (n) => (T.tabs[n || T.cur] || { buf: [] }).buf.map((l) => l.t).join("\n");
    T.destroy = () => { T.destroyed = true; };
    T.say = (text, c) => append(T.cur, [{ t: text, c: c || "sys" }]);
    select(o.start && T.tabs[o.start] ? o.start : names[0]);
    return T;
  };
})();
