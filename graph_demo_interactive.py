"""Builds the static web version of the demo in public/: python graph_demo_interactive.py

It runs graph_demo.py, records every viz() step instead of sending it to the local viewer, answers each
question in questions.py the same way, and writes
  public/events.json  the pre-computed steps: the graph once, then one walkthrough per question
  public/matrix.json  cosine similarity of every pair of chunks, for the matrix viewer
  public/mission.png  a copy of "Workplace safety and rehabilitation.png", the Alt+W background
  public/index.html   viewer.html, with retrieve.js, interactive.js, tour.js and theme.js replacing the polling
                      of viewer.py
  public/architecture.html  how it all fits together: architecture.json with samples from this run (architecture.py)
  public/prod-design.html  a proposed production design, from prod_design.json
The page reruns retrieval in the browser (retrieve.js), so the build needs Node.js to check that it matches the
script. Commit public/ and Vercel serves it as-is. Rerun after changing the chunks, the script or the viewer."""
import contextlib
import io
import json
import runpy
import shutil
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

from architecture import build_page, build_prod_page
from questions import QUESTIONS

ROOT = Path(__file__).parent
OUT = ROOT / "public"

events = []
sys.modules["viz"] = SimpleNamespace(viz=lambda kind, **data: events.append({"kind": kind, **data}))
demo = runpy.run_path(str(ROOT / "graph_demo.py"), run_name="__main__")

setup = events[:next(i for i, e in enumerate(events) if e["kind"] == "query")]
labels = [chunk.split(":")[0] for chunk in demo["chunks"]]
runs = []
for question in QUESTIONS:
    events.clear()
    demo["retrieve_graph_zero"](question["text"])
    done = events[-1]
    graph_only = {labels[i] for i in done["selected"] if i not in done["plain"]}
    plain_only = {labels[i] for i in done["plain"] if i not in done["selected"]}
    # an empty graph_only list means "graph search found nothing extra"
    expected = question.get("graph_only")
    assert expected is None or (set(expected) <= graph_only if expected else not graph_only), \
        f"Outdated notice for {question['text']!r}: graph-only is now {graph_only}"
    assert set(question.get("plain_only", [])) <= plain_only, \
        f"Outdated notice for {question['text']!r}: plain-only is now {plain_only}"
    runs.append({"notice": question["notice"], "steps": list(events)})

# retrieve.js needs each node's neighbours in the script's order
graph = next(e for e in setup if e["kind"] == "graph")
graph["neighbors"] = [list(demo["G"].neighbors(i)) for i in range(len(demo["chunks"]))]

# check the JavaScript port against the script for every setting the page offers
cases, wanted = [], []
for question in QUESTIONS:
    for seed_k in range(1, 7):
        for max_chunks in range(4, 11):
            events.clear()
            with contextlib.redirect_stdout(io.StringIO()):
                demo["retrieve_graph_zero"](question["text"], seed_k, max_chunks)
            wanted.append(list(events))
            cases.append({"text": question["text"], "scores": events[1]["values"],
                          "options": {"seedK": seed_k, "maxChunks": max_chunks, "perCommunity": True}})
check = """const retrieve=require('./retrieve.js'),{graph,cases}=JSON.parse(require('fs').readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(cases.map(c=>retrieve(graph,c.text,c.scores,c.options))))"""
ported = json.loads(subprocess.run(["node", "-e", check], cwd=ROOT, input=json.dumps({"graph": graph, "cases": cases}),
                                   capture_output=True, text=True, encoding="utf-8", check=True).stdout)
assert ported == json.loads(json.dumps(wanted)), "retrieve.js no longer matches graph_demo.py"

page = (ROOT / "viewer.html").read_text(encoding="utf-8")
assert page.count("tick();poll();") == 1, "viewer.html changed: update this build script"
script = "\n".join((ROOT / name).read_text(encoding="utf-8") for name in ("retrieve.js", "interactive.js", "tour.js", "theme.js"))
page = page.replace("tick();poll();", "tick();\n" + script)

OUT.mkdir(exist_ok=True)
(OUT / "index.html").write_text(page, encoding="utf-8")
(OUT / "events.json").write_text(json.dumps({"setup": setup, "runs": runs}), encoding="utf-8")
matrix = [[round(float(v), 3) for v in row] for row in demo["sim_matrix"]]
shutil.copyfile(ROOT / "Workplace safety and rehabilitation.png", OUT / "mission.png")
(OUT / "matrix.json").write_text(json.dumps(matrix), encoding="utf-8")
(OUT / "architecture.html").write_text(build_page(ROOT, demo, setup, runs), encoding="utf-8")
(OUT / "prod-design.html").write_text(build_prod_page(ROOT), encoding="utf-8")
print(f"\nWrote {OUT} ({len(runs)} questions, {len(cases)} settings match retrieve.js)")
