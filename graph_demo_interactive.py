"""Builds the static web version of the demo in public/: python graph_demo_interactive.py

It runs graph_demo.py, records every viz() step instead of sending it to the local viewer, and writes
  public/events.json  the pre-computed steps
  public/matrix.json  cosine similarity of every pair of chunks, for the matrix viewer
  public/index.html   viewer.html, with interactive.js replacing the polling of viewer.py
Commit public/ and Vercel serves it as-is. Rerun after changing the chunks, the script or the viewer."""
import json
import runpy
import sys
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).parent
OUT = ROOT / "public"

events = []
sys.modules["viz"] = SimpleNamespace(viz=lambda kind, **data: events.append({"kind": kind, **data}))
demo = runpy.run_path(str(ROOT / "graph_demo.py"), run_name="__main__")

page = (ROOT / "viewer.html").read_text(encoding="utf-8")
assert page.count("tick();poll();") == 1, "viewer.html changed: update this build script"
script = (ROOT / "interactive.js").read_text(encoding="utf-8")
page = page.replace("tick();poll();", "tick();\n" + script)

OUT.mkdir(exist_ok=True)
(OUT / "index.html").write_text(page, encoding="utf-8")
(OUT / "events.json").write_text(json.dumps(events), encoding="utf-8")
matrix = [[round(float(v), 3) for v in row] for row in demo["sim_matrix"]]
(OUT / "matrix.json").write_text(json.dumps(matrix), encoding="utf-8")
print(f"\nWrote {OUT} ({len(events)} steps)")
