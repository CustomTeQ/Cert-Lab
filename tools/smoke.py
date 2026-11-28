# Headless browser smoke test for CustomTeQ Cert Lab. Usage: python3 smoke.py [routes|lesson|lab LABID cmds.json|all] [--phone] [--dark]
import sys, json, time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
args = sys.argv[1:]
mode = args[0] if args else "routes"
phone = "--phone" in args
dark = "--dark" in args

def launch(p):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 390, "height": 844} if phone else {"width": 1280, "height": 900}, color_scheme="dark" if dark else "light", has_touch=phone, is_mobile=phone)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("console", lambda m: errs.append(m.type.upper() + " " + m.text) if m.type in ("error", "warning") else None)
    return b, pg, errs

# Template artifacts: a value such as null or undefined that leaked into the page as text (bug 1 of the Nov 27 review).
ARTIFACTS = """() => {
  const out = []; const skip = (el) => el.closest('pre, code, kbd, samp, textarea, script, style, .term-out, .term');
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const t = n.nodeValue; if (!t || !t.trim()) continue; const el = n.parentElement; if (!el || skip(el) || el.closest('[hidden]')) continue;
    const tt = t.trim(); const where = el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '');
    if (/^(null|undefined|NaN|true|false|\\[object Object\\])$/.test(tt)) { out.push(where + ' shows "' + tt + '"'); continue; }
    if (/\\bundefined\\b|\\[object Object\\]|\\bNaN\\b/.test(t)) { out.push(where + ': ' + tt.slice(0, 90)); continue; }
    if (/(^|[^A-Za-z$.])null([^A-Za-z0-9]|$)/.test(t) && !/false and null/.test(t)) out.push(where + ': ' + tt.slice(0, 90));
  }
  for (const el of document.querySelectorAll('[aria-label], [title], [alt], [placeholder]')) for (const a of ['aria-label', 'title', 'alt', 'placeholder']) {
    const v = el.getAttribute(a); if (v && /\\bundefined\\b|\\bnull\\b|\\bNaN\\b|\\[object Object\\]/.test(v)) out.push(a + '="' + v.slice(0, 70) + '"');
  }
  if (/\\bundefined\\b|\\bnull\\b/.test(document.title)) out.push('title: ' + document.title);
  return out;
}"""
FAILS = []

def routes(pg, errs, rts):
    pg.goto(BASE); pg.wait_for_timeout(500)
    for r in rts:
        n0 = len(errs)
        pg.evaluate(f"location.hash = '#{r}'"); pg.wait_for_timeout(180)
        h1 = pg.evaluate("(document.querySelector('#view h1') || {}).textContent || ''")
        bad = pg.evaluate("document.querySelector('#view pre.code') && /Error|TypeError/.test(document.querySelector('#view').textContent.slice(0,400))")
        art = pg.evaluate(ARTIFACTS)
        problem = ('ERR ' + ' / '.join(errs[n0:])[:300]) if len(errs) > n0 or bad else ('TEMPLATE ' + ' | '.join(art)[:300]) if art else ''
        if problem: FAILS.append(f"{r}: {problem}")
        print(f"{r:32} | {h1[:60]:60} | {problem or 'ok'}")

# Friendly names must land on the right section (bug 4 of the Nov 27 review).
ALIAS_CHECKS = [("flashcards", "review"), ("calendar", "december"), ("simulator", "exam"), ("exam-simulator", "exam"), ("dashboard", "home"),
                ("Labs", "labs"), ("quiz", "practice"), ("badges", "progress"), ("career", "roadmap"), ("objectives", "coverage"),
                ("study-planner", "planner"), ("console", "sandbox"), ("restore", "backup"), ("learning-paths", "paths"), ("netplus", "path-netplus"), ("ccna", "path-ccna")]

def aliases(pg):
    pg.goto(BASE); pg.wait_for_timeout(400)
    for typed, want in ALIAS_CHECKS:
        pg.evaluate(f"location.hash = '#{typed}'"); pg.wait_for_timeout(160)
        got = pg.evaluate("location.hash.slice(1)"); h1 = pg.evaluate("(document.querySelector('#view h1') || {}).textContent || ''")
        ok = got == want
        if not ok: FAILS.append(f"alias #{typed}: landed on #{got}, expected #{want}")
        print(f"alias #{typed:18} -> #{got:20} | {h1[:40]:40} | {'ok' if ok else 'WRONG'}")

def term_run(pg, scope, dev, cmds):
    if dev:
        chip = pg.locator(f"{scope} .term-chip", has_text=dev).first
        if chip.count(): chip.click()
    inp = pg.locator(f"{scope} .term-in input").first
    for c in cmds:
        inp.fill(c); inp.press("Enter"); pg.wait_for_timeout(25)

def out_text(pg, scope):
    return pg.evaluate(f"[...document.querySelectorAll('{scope} .term-out div')].map(d => d.textContent).join('\\n')")

with sync_playwright() as p:
    b, pg, errs = launch(p)
    if mode == "routes":
        rts = sys.argv[2].split(",") if len(sys.argv) > 2 and not sys.argv[2].startswith("--") else None
        if not rts:
            pg.goto(BASE); pg.wait_for_timeout(400)
            base = ["home", "paths", "labs", "guides", "review", "review-ccna", "exam", "practice", "sprint", "progress", "roadmap", "planner", "december", "december-0", "backup", "sandbox", "cert-secplus", "cert-encor", "certificate-ccna"]
            for pid in pg.evaluate("CL.data.paths.map(p => p.id)"):
                base += [f"path-{pid}", f"path-{pid}-labs", f"path-{pid}-cards", f"path-{pid}-exam"]
            base += ["path-az802-atlas", "tool-servermanager", "tour-aduc", "tour-dns", "coverage"]
            base += ["coverage-" + x for x in pg.evaluate("Object.keys(CL.data.blueprints || {})")]
            base += ["cert-" + x for x in pg.evaluate("CL.data.catalog.map(c => c.id)")]
            base += ["lesson-" + x for x in pg.evaluate("Object.keys(CL.index().lessons)")]
            base += ["lab-" + x for x in pg.evaluate("CL.data.labs.map(l => l.id)")]
            rts = base
        routes(pg, errs, rts)
        if len(sys.argv) <= 2 or sys.argv[2].startswith("--"): aliases(pg)
    elif mode == "lab":
        lab_id = sys.argv[2]; plan = json.load(open(sys.argv[3]))
        pg.goto(BASE + "#lab-" + lab_id); pg.wait_for_timeout(500)
        for step in plan:
            term_run(pg, ".lab-main", step.get("dev"), step["cmds"])
            pg.wait_for_timeout(200)
        done = pg.evaluate("document.querySelectorAll('.task.done').length"); total = pg.evaluate("document.querySelectorAll('.task').length")
        print(f"LAB {lab_id}: {done}/{total} tasks done; complete panel: {pg.evaluate('!!document.querySelector(\".lab-complete\")')}")
        if done < total:
            print(out_text(pg, ".lab-main")[-3000:])
    elif mode == "shot":
        route = sys.argv[2]; outp = sys.argv[3]
        pg.goto(BASE + "#" + route); pg.wait_for_timeout(700)
        pg.screenshot(path=outp, full_page="--full" in args)
        print("saved", outp)
    for e in errs[:40]: print("  ", e[:400])
    b.close()
if mode == "routes":
    print(f"routes: {len(FAILS)} problem(s)")
    for f in FAILS[:40]: print("FAIL", f)
    sys.exit(1 if FAILS else 0)
