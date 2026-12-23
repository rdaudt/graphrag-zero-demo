"""Builds the static web version of the demo in public/: python graph_demo_interactive.py

It runs graph_demo.py, records every viz() step instead of sending it to the local viewer, answers each
question in questions.py the same way, and writes
  public/events.json  the pre-computed steps: the graph once, then one walkthrough per question
  public/matrix.json  cosine similarity of every pair of chunks, for the matrix viewer
  public/mission.png  a copy of "Workplace safety and rehabilitation.png", the Alt+W background
  public/index.html   viewer.html, with interactive.js, tour.js and theme.js replacing the polling of viewer.py
Commit public/ and Vercel serves it as-is. Rerun after changing the chunks, the script or the viewer."""
import json
import runpy
import shutil
import sys
from pathlib import Path
from types import SimpleNamespace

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

page = (ROOT / "viewer.html").read_text(encoding="utf-8")
assert page.count("tick();poll();") == 1, "viewer.html changed: update this build script"
script = "\n".join((ROOT / name).read_text(encoding="utf-8") for name in ("interactive.js", "tour.js", "theme.js"))
page = page.replace("tick();poll();", "tick();\n" + script)

OUT.mkdir(exist_ok=True)
(OUT / "index.html").write_text(page, encoding="utf-8")
(OUT / "events.json").write_text(json.dumps({"setup": setup, "runs": runs}), encoding="utf-8")
matrix = [[round(float(v), 3) for v in row] for row in demo["sim_matrix"]]
shutil.copyfile(ROOT / "Workplace safety and rehabilitation.png", OUT / "mission.png")
(OUT / "matrix.json").write_text(json.dumps(matrix), encoding="utf-8")
print(f"\nWrote {OUT} ({len(runs)} questions)")
