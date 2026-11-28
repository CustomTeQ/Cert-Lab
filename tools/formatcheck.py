# Real-browser check of the question formats in practice and in the exam simulator: answering, checking, flagging,
# scoring, the score report review, the bank notes on the mode cards and the no-repeat rule for full-length runs.
# Usage: python3 tools/formatcheck.py [--phone] [--dark] [--shots DIR]
# Needs the site served at http://127.0.0.1:8765 (python3 -m http.server 8765 --directory <repo>) and Playwright.
import sys, os, json
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
phone = "--phone" in sys.argv
dark = "--dark" in sys.argv
shots = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else None
tag = ("phone" if phone else "desktop") + ("-dark" if dark else "")
fails, passes = [], []

def check(cond, msg):
    (passes if cond else fails).append(msg)

def shot(pg, name):
    if shots:
        os.makedirs(shots, exist_ok=True)
        pg.screenshot(path=os.path.join(shots, f"{name}-{tag}.png"), full_page=False)

PICK = """() => {
  const qs = CL.data.questions.filter(q => q.cert === 'ccna' && q.id.startsWith('cq-'));
  const one = (f) => qs.find(f).id;
  return [one(q => !q.type && !q.exhibit), one(q => q.type === 'multi'), one(q => q.type === 'match'), one(q => q.type === 'order'), one(q => !q.type && q.exhibit)];
}"""
CURRENT = """(ids) => { const el = document.querySelector('.q-card .q'); if (!el) return null;
  const q = ids.map(id => CL.data.questions.find(x => x.id === id)).find(x => CL.inline(x.q) === el.innerHTML); return q ? q.id : null; }"""

def answer(pg, qid, right=True):
    q = pg.evaluate("(id) => CL.data.questions.find(x => x.id === id)", qid)
    t = q.get("type", "single")
    if t == "single":
        idx = q["a"] if right else (q["a"] + 1) % len(q["c"])
        pg.locator(".q-card .choice").nth(idx).click()
    elif t == "multi":
        picks = q["a"] if right else [q["a"][0], next(i for i in range(len(q["c"])) if i not in q["a"])]
        for i in picks:
            pg.locator(".q-card .choice").nth(i).click(); pg.wait_for_timeout(30)
    elif t == "match":
        for i in range(len(q["pairs"])):
            val = str(i) if right else str((i + 1) % len(q["pairs"]))
            pg.locator(".q-card .match-row select").nth(i).select_option(val); pg.wait_for_timeout(30)
    elif t == "order":
        items = q["items"]
        for _ in range(40):
            shown = pg.evaluate("() => [...document.querySelectorAll('.q-card .order-row .txt')].map(e => e.textContent)")
            pos = [items.index(s) for s in shown]
            if pos == sorted(pos):
                break
            k = next(k for k in range(1, len(pos)) if pos[k] < pos[k - 1])
            pg.locator(".q-card .order-row").nth(k).locator("button").first.click(); pg.wait_for_timeout(30)
        keep = pg.locator(".q-card button", has_text="Keep this order")
        if keep.count(): keep.first.click(); pg.wait_for_timeout(30)
    return t

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 390, "height": 844} if phone else {"width": 1280, "height": 900}, color_scheme="dark" if dark else "light", has_touch=phone, is_mobile=phone)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("console", lambda m: errs.append(m.type + " " + m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.wait_for_timeout(500)
    pg.evaluate("() => { localStorage.clear(); }"); pg.reload(); pg.wait_for_timeout(500)
    ids = pg.evaluate(PICK)

    # practice: every format answered correctly through the interface
    pg.evaluate("(ids) => CL.startPractice({ qids: ids, n: ids.length, label: 'Format check' })", ids); pg.wait_for_timeout(300)
    for k in range(len(ids)):
        qid = pg.evaluate(CURRENT, ids)
        check(qid is not None, f"practice {k + 1}: question on screen is one of the picked questions")
        if qid is None: break
        t = answer(pg, qid, True)
        if t == "match" and shots: shot(pg, "practice-match")
        if t != "single":
            pg.locator(".q-card button", has_text="Check answer").click(); pg.wait_for_timeout(80)
        verdict = pg.evaluate("() => (document.querySelector('.q-card .explain strong') || {}).textContent || ''")
        check(verdict.startswith("Correct"), f"practice {t}: correct answer scores as correct (got '{verdict.strip()}')")
        if t == "order" and shots: shot(pg, "practice-order-revealed")
        pg.locator("#view button.primary", has_text="Next question").or_(pg.locator("#view button.primary", has_text="See results")).first.click(); pg.wait_for_timeout(150)
    summary = pg.evaluate("() => (document.querySelector('#view .view-head p') || {}).textContent || ''")
    check("5 of 5 correct" in summary, f"practice results show 5 of 5 correct (got '{summary}')")

    # exam simulator: answer three right, one wrong, leave one blank, flag one, submit, read the report
    run = {"cert": "ccna", "part": None, "mode": "quick", "ids": ids, "picks": {}, "flags": {}, "checked": {}, "i": 0, "start": 0, "secs": 900, "full": False}
    pg.evaluate("(run) => { run.start = Date.now(); CL.ls.set('cl.examRun', run); location.hash = '#exam-run'; }", run); pg.wait_for_timeout(400)
    plan = {0: True, 1: False, 2: True, 3: None, 4: True}
    for i in range(len(ids)):
        pg.locator(".palette button").nth(i).click(); pg.wait_for_timeout(80)
        if i == 4 and shots: shot(pg, "exam-exhibit")
        if plan[i] is not None: answer(pg, ids[i], plan[i])
        if i == 3: pg.locator("#view button", has_text="Flag for review").click(); pg.wait_for_timeout(60)
    pal = pg.evaluate("() => [...document.querySelectorAll('.palette button')].map(b => b.className)")
    check(sum("answered" in c for c in pal) == 4, f"palette shows 4 answered (got {pal})")
    check(sum("flagged" in c for c in pal) == 1, "palette shows 1 flagged question")
    check(not any("right" in c or "wrong" in c for c in pal), "timed mode hides right and wrong until submit")
    pg.locator(".exam-bar button", has_text="Submit").click(); pg.wait_for_timeout(200)
    body = pg.evaluate("() => (document.querySelector('.modal-scrim') || {}).textContent || ''")
    check("1 unanswered" in body and "1 flagged" in body, f"submit dialog counts unanswered and flagged (got '{body[:120]}')")
    pg.locator(".modal-scrim button", has_text="Submit").click(); pg.wait_for_timeout(400)
    ring = pg.evaluate("() => (document.querySelector('.big-ring-label') || {}).textContent || ''")
    check("3 of 5" in ring, f"score report shows 3 of 5 (got '{ring}')")
    verdicts = pg.evaluate("() => [...document.querySelectorAll('.q-card .explain strong')].map(e => e.textContent.trim())")
    check(verdicts.count("Correct.") == 3 and verdicts.count("Not quite.") == 1 and verdicts.count("Not answered.") == 1, f"review marks 3 correct, 1 wrong, 1 unanswered (got {verdicts})")
    if shots: shot(pg, "exam-results")
    rec = pg.evaluate("() => CL.state.exams[CL.state.exams.length - 1]")
    check(rec and rec["correct"] == 3 and rec["n"] == 5 and sum(d["n"] for d in rec["domains"].values()) == 5, "result saved with a domain breakdown")

    # study mode: a multiple-response question shows its answer only after Check answer
    run2 = dict(run); run2["mode"] = "study"; run2["secs"] = 0; run2["ids"] = [ids[1]]
    pg.evaluate("(run) => { run.start = Date.now(); CL.ls.set('cl.examRun', run); location.hash = '#exam-run'; }", run2); pg.wait_for_timeout(300)
    answer(pg, ids[1], True)
    check(pg.locator(".q-card .explain").count() == 0, "study mode waits for Check answer on multiple response")
    pg.locator(".q-card button", has_text="Check answer").click(); pg.wait_for_timeout(80)
    check((pg.evaluate("() => (document.querySelector('.q-card .explain strong') || {}).textContent || ''")).startswith("Correct"), "study mode reveals the right result after Check answer")
    pg.evaluate("() => { CL.ls.del('cl.examRun'); location.hash = '#exam'; }"); pg.wait_for_timeout(300)

    # never silently replace a simulation in progress: Resume, Restart or Discard (bug 2 of the Nov 27 review)
    pg.evaluate("() => { CL.ls.del('cl.examRun'); location.hash = '#exam'; }"); pg.wait_for_timeout(300)
    pg.evaluate("() => { const s = document.querySelector('#view select'); s.value = 'ccna'; s.dispatchEvent(new Event('change')); }"); pg.wait_for_timeout(200)
    pg.locator(".mode-card", has_text="Quick simulation").click(); pg.wait_for_timeout(400)
    first = pg.evaluate("CL.ls.get('cl.examRun', {}).ids")
    pg.evaluate("location.hash = '#exam'"); pg.wait_for_timeout(300)
    pg.locator(".mode-card", has_text="Half length").click(); pg.wait_for_timeout(300)
    dlg = pg.evaluate("() => (document.querySelector('.modal-scrim') || {}).textContent || ''")
    check("Resume" in dlg and "Restart" in dlg and "Discard" in dlg, f"starting a second run asks Resume, Restart or Discard (got '{dlg[:90]}')")
    check(pg.evaluate("CL.ls.get('cl.examRun', {}).ids") == first, "the unfinished run is untouched while the question is open")
    pg.locator(".modal-scrim button", has_text="Resume").click(); pg.wait_for_timeout(300)
    check(pg.evaluate("location.hash") == "#exam-run" and pg.evaluate("CL.ls.get('cl.examRun', {}).ids") == first, "Resume returns to the same run")
    pg.evaluate("location.hash = '#exam'"); pg.wait_for_timeout(300)
    pg.locator(".mode-card", has_text="Half length").click(); pg.wait_for_timeout(300)
    pg.locator(".modal-scrim button", has_text="Restart").click(); pg.wait_for_timeout(400)
    run2 = pg.evaluate("CL.ls.get('cl.examRun', {})")
    check(run2.get("mode") == "half" and run2.get("ids") != first, "Restart replaces it with the run you picked")
    pg.evaluate("location.hash = '#exam'"); pg.wait_for_timeout(300)
    pg.locator(".mode-card", has_text="Quick simulation").click(); pg.wait_for_timeout(300)
    pg.locator(".modal-scrim button", has_text="Discard").click(); pg.wait_for_timeout(300)
    check(pg.evaluate("CL.ls.get('cl.examRun', null)") is None and pg.evaluate("location.hash") == "#exam", "Discard deletes the unfinished run and stays on the simulator page")
    notes = pg.evaluate("() => [...document.querySelectorAll('.mode-card')].map(c => c.textContent)")
    check(any("Bank: 318" in n for n in notes), "the full-length card always states the bank size")

    # mode cards: bank size in plain words, and the A+ exam picker
    pg.evaluate("() => { const s = document.querySelector('#view select'); s.value = 'secplus'; s.dispatchEvent(new Event('change')); }"); pg.wait_for_timeout(200)
    notes = pg.evaluate("() => [...document.querySelectorAll('.mode-card .bank-note')].map(e => e.textContent)")
    check(any("fewer than the 90" in n for n in notes) or any("Bank:" in n for n in notes), f"Security+ full card states the bank size (got {notes})")
    opts = pg.evaluate("() => [...document.querySelectorAll('#view select option')].map(o => o.textContent)")
    check(any("A+ Core 2" in o for o in opts), f"A+ Core 2 is its own track in the simulator list (got {[o for o in opts if 'A+' in o]})")
    pg.evaluate("() => { const s = document.querySelector('#view select'); s.value = 'ccna'; s.dispatchEvent(new Event('change')); }"); pg.wait_for_timeout(200)
    if shots: shot(pg, "exam-setup-ccna")

    # no repeats across consecutive full-length runs while the bank lasts
    res = pg.evaluate("""() => { CL.state.examCycle = {}; const runs = []; for (let r = 0; r < 4; r++) runs.push(CL.drawExamRun('ccna', null, 'full', 100).map(q => q.id));
      const ov = (a, b) => a.filter(x => b.includes(x)).length; return { n: runs.map(r => r.length), o12: ov(runs[0], runs[1]), o23: ov(runs[1], runs[2]), o34: ov(runs[2], runs[3]), pool: CL.simPool('ccna').length }; }""")
    check(res["n"] == [100, 100, 100, 100] and res["o12"] == 0 and res["o23"] == 0 and res["o34"] == 0, f"four CCNA full runs with no repeats of the previous run ({res})")
    pg.evaluate("() => { CL.state.examCycle = {}; CL.save(); }")
    check(not errs, f"no page errors ({errs[:3]})")
    b.close()

for m in passes: print("ok   " + m)
for m in fails: print("FAIL " + m)
print(f"formatcheck {tag}: {len(passes)} passed, {len(fails)} failed")
sys.exit(1 if fails else 0)
