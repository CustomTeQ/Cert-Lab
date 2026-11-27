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

def routes(pg, errs, rts):
    pg.goto(BASE); pg.wait_for_timeout(500)
    for r in rts:
        n0 = len(errs)
        pg.evaluate(f"location.hash = '#{r}'"); pg.wait_for_timeout(180)
        h1 = pg.evaluate("(document.querySelector('#view h1') || {}).textContent || ''")
        bad = pg.evaluate("document.querySelector('#view pre.code') && /Error|TypeError/.test(document.querySelector('#view').textContent.slice(0,400))")
        print(f"{r:32} | {h1[:60]:60} | {'ERR ' + ' / '.join(errs[n0:])[:300] if len(errs) > n0 or bad else 'ok'}")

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
