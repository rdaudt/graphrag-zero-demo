# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A live, debugger-driven demo of Graph RAG with zero LLM calls: the presenter steps through `graph_demo.py` in VS Code and each step updates a picture in the browser. There are no tests, linter or build step.

## Commands (PowerShell)

The venv is `.venv` (Python 3.12).

```powershell
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python viewer.py       # own terminal, leave running: http://127.0.0.1:8765
.\.venv\Scripts\python graph_demo.py   # or F5 in VS Code ("Debug graph demo")
.\.venv\Scripts\python graph_demo.py --step   # pause at every viz() until Enter
```

The first run of `graph_demo.py` downloads `all-MiniLM-L6-v2`; run it once before presenting.

For the live demo: open the viewer in VS Code's Simple Browser (or a second screen), break on `viz("reset")` and step with F10. To skip ahead, break on the `context = retrieve_graph_zero(...)` line and use F11.

## Web version

`graph_demo_interactive.py` runs `graph_demo.py` with `viz` stubbed to record events, then writes `public/` (committed, served statically by Vercel; never edit it by hand). `public/index.html` is `viewer.html` with `retrieve.js` (port of `retrieve_graph_zero`, so visitors can change starting points, chunk budget and the community pass), `interactive.js` (step player) `tour.js` (guided run, which describes each event kind) and `theme.js` (decorative Christmas switch) in place of the polling. The web version's questions and their end-of-walkthrough notes are in `questions.py`; the build fails if a note no longer matches the results. Rebuild after changing `questions.py`, `chunks.py`, `graph_demo.py`, `viewer.html`, `retrieve.js`, `interactive.js`, `tour.js`, `theme.js`, `diagram.html`, `architecture.json`, `prod_design.json` or `architecture.py`. A change to the retrieval logic must be made in both `graph_demo.py` and `retrieve.js`; the build (which needs Node.js) fails if they disagree for any offered setting, except the community pass switched off, which exists only in the browser.

`architecture.json` is the content of the "POC Design" page (components, data flow and a traced question), drawn by the `diagram.html` template and written to `public/architecture.html`. It is hand-written: update the descriptions when behaviour changes. `architecture.py` adds parameter values and samples from the build's run, and fails the build if a `find` string the page points at is no longer in its file. `prod_design.json` is the content of the "Prod-grade design (potential)" page (a proposal, nothing in it is built), written to `public/prod-design.html`; its samples are invented.

## Architecture

Three processes/layers talk through a small event protocol:

- `chunks.py` holds 100 synthetic records (WorkSafeBC-style topics, all invented). The demo relies on the chain INC-204 / INV-204 (found by vector search) leading to MIN-019 and WO-881 (reached only through the graph); rewording those or their neighbours can break it, so rerun and check "Only graph search found" after editing.
- `graph_demo.py` is the algorithm: embed the chunks, link each to its top-k most similar neighbours, cluster with Louvain, then retrieve (vector seeds, 1-hop expansion, one pick per community, then fill by score). It reports each step with `viz(kind, **data)`.
- `viz.py` POSTs that event to `/event`. It blocks, so the picture is current once the debugger steps past the line, and it silently ignores connection errors, so the script runs without the viewer (and a broken viewer produces no error here).
- `viewer.py` keeps the current run's events in memory; a `reset` event clears them and starts a new run. It must run outside the debugger so it stays responsive while the script is paused.
- `viewer.html` polls `/events?run=&since=` and replays events through the `on` handler map.

Adding or changing an event means editing both the `viz(...)` call in `graph_demo.py` and the matching `on.<kind>` handler in `viewer.html`. Node ids are the chunk's index in `chunks`; the viewer labels a node with the text before the first `:`, and shows labels and table rows only for chunks that retrieval touches.

`viewer.html` is re-read on every request (refresh the browser to see edits); changes to `viewer.py` need a restart.

`graph_demo.py` is presented line by line, so keep it linear and readable, and keep `viz` calls next to the step they illustrate.
