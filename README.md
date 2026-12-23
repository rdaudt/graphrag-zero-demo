# Graph RAG live demo

A step-by-step demo of graph-guided retrieval with no LLM calls. It embeds 100 short records, links similar ones into a graph, groups them into communities, and answers a question by following edges from the best matches. A browser page shows each step and compares the result with plain semantic search.

**The sample data is synthetic.** The topics are modelled on what WorkSafeBC publishes about, but every employer, person, incident, record and number is invented. It is not WorkSafeBC data or guidance, and the question was tuned so that the graph finds evidence plain search misses.

## Setup

Windows PowerShell, with Python 3.12:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python graph_demo.py   # the first run downloads the embedding model
```

## Run

1. In its own terminal, start the viewer and leave it running: `.\.venv\Scripts\python viewer.py`
2. Open http://127.0.0.1:8765 in a browser, or in VS Code with **Browser: Open Integrated Browser**.
3. In a second terminal: `.\.venv\Scripts\python graph_demo.py --step`
4. Press Enter to advance. The graph appears first, then retrieval: seeds, neighbours, ranking, selection and the comparison.

Without `--step` the script runs straight through. On the page, **Pause motion** or the Space bar freezes the graph layout.

### Stepping in the VS Code debugger instead

1. Run **Python: Select Interpreter** and pick `.venv`.
2. Set a breakpoint on `viz("reset")` and press F5.
3. Step with F10. On the `retrieve_graph_zero(...)` call, press F11 to enter the function, then continue with F10.

## Web version (Vercel)

`graph_demo_interactive.py` runs the demo once and writes a static site to `public/`. Visitors see the graph and the question, then press Enter (or **Next step**) to move through the retrieval, E (or **Run to end**) to play all remaining steps at once, and R to restart. **About Graphrag Zero** explains the approach and links to Microsoft Research. **Grounding source** lists every record, sortable by column, and which ones were selected as grounding context; **Similarity matrix** shows the cosine similarity of every pair, with graph edges outlined. No Python runs on Vercel.

```powershell
.\.venv\Scripts\python graph_demo_interactive.py   # rebuild after changing chunks, script or viewer
.\.venv\Scripts\python -m http.server 8790 -d public   # preview at http://127.0.0.1:8790
```

Commit `public/`, then import the GitHub repository in Vercel. `vercel.json` already sets it up as a static site with no build step.

## What to look for

The question is how a worker at a sawmill lost two fingertips, and whether there was any earlier warning. Both searches return 7 chunks.

- Both find the incident (`INC-204`) and the investigation (`INV-204`).
- Only graph search finds the earlier warning (`MIN-019`) and the bypassed limit switch (`WO-881`), by following edges from the investigation.

## Files

| File | Contents |
|---|---|
| `chunks.py` | The 100 sample records |
| `graph_demo.py` | Graph construction and retrieval |
| `viz.py` | Sends each step to the viewer |
| `viewer.py`, `viewer.html` | Local web page that draws the steps |
