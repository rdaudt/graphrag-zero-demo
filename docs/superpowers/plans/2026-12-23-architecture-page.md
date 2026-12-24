# Architecture Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An interactive page, opened from the web app, showing the components of graph creation and retrieval and what flows between them.

**Architecture:** `architecture.html` holds the hand-written content as a JSON block plus the code that draws it. A new `architecture.py` validates that block against the repository and injects samples from the build's real run, and `graph_demo_interactive.py` writes the result to `public/architecture.html`.

**Tech Stack:** Python 3.12 (standard library only for the new module), plain HTML/CSS/SVG/JavaScript, no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-23-architecture-page-design.md`

## Global Constraints

- No libraries, no external requests: the page works opened straight from disk.
- Never edit `public/` by hand; rebuild with `.\.venv\Scripts\python graph_demo_interactive.py` and commit the output.
- No change to `graph_demo.py`, `retrieve.js`, `chunks.py`, `questions.py`, `viewer.html` or the walkthrough.
- Show only what exists today (no typed-question feature).
- Parameter values, samples and counts come from the build, never typed into `architecture.html`.
- Work on branch `architecture-page`, not `main`. Prefix shell commands with `rtk`.
- The repo has no test suite and this plan adds none: checks are throwaway scripts in the session scratchpad plus the build's own assertions.

## Review Focus

- A phone-width window (375px): lanes stack, the panel is readable, no sideways page scroll.
- Samples containing `<`, quotes or `</script>`: shown as text, never run or breaking the page.
- Keyboard only: every component and arrow reachable with Tab, opened with Enter, panel closed with Esc.
- A symbol renamed or file removed: the build fails naming the component and the missing string.
- Christmas theme on, narrow window: the title bar buttons wrap without overlapping.

---

### Task 1: Content block, validation and build output

**Files:**
- Create: `architecture.py`, `architecture.html`
- Modify: `graph_demo_interactive.py` (after `public/index.html` is written)

**Interfaces:**
- Produces: `architecture.build_page(root: Path, demo: dict, runs: list) -> str` (the finished page).
- `architecture.html` contains `<script type="application/json" id="spec">` (hand-written) and `<script type="application/json" id="data">null</script>` (replaced by the build).
- `spec` = `{"views": [{id, label, lanes: [{id, label}]}], "nodes": [...], "edges": [...], "trace": [...]}`
  - node: `{id, view, lane, label, does, inputs: [str], outputs: [str], refs: [{file, find}], params: [str]}`
  - edge: `{id, view, from, to, label, passes, shape, sample}` (`sample` is a key of `data.samples`)
  - trace step: `{target, text, sample}` (`target` is a node or edge id in view `web`)
- `data` = `{"params": {...}, "samples": {...}, "refs": {"<file>|<find>": line}}`
  - `params` keys: `model`, `top_k`, `threshold`, `louvain_seed`, `seed_k`, `max_chunks`. Text in `spec` refers to them as `{top_k}` and so on.
  - `top_k`, `threshold` come from `demo`; `seed_k`, `max_chunks` from `demo["retrieve_graph_zero"].__defaults__`; `model`, `louvain_seed` by regex on `graph_demo.py` (fail if no match).

**Components** (`id`, lane, ref `file` → `find`):

| View / lane | id | refs |
|---|---|---|
| web / build | `chunks` | `chunks.py` → `chunks = [` |
| web / build | `embed` | `graph_demo.py` → `embeddings = embedder.encode(` |
| web / build | `similarity` | `graph_demo.py` → `sim_matrix = cosine_similarity(` |
| web / build | `topk` | `graph_demo.py` → `top_k = ` |
| web / build | `louvain` | `graph_demo.py` → `louvain_communities(` |
| web / build | `questions` | `questions.py` → `QUESTIONS = [` |
| web / build | `scoring` (scores and retrieval per question) | `graph_demo.py` → `def retrieve_graph_zero(` |
| web / build | `build` | `graph_demo_interactive.py` → `for question in QUESTIONS:` |
| web / build | `events_json`, `matrix_json`, `index_html` | `graph_demo_interactive.py` → `OUT / "events.json"`, `OUT / "matrix.json"`, `OUT / "index.html"` |
| web / browser | `controls` | `interactive.js` → `const settings=` |
| web / browser | `retrieve_js` | `retrieve.js` → `function retrieve(` |
| web / browser | `player` | `interactive.js` → `function play(`; `tour.js` → `function startTour(` |
| web / browser | `graphview` | `viewer.html` → `const on={` |
| web / browser | `matrixview` | `interactive.js` → `fetch('matrix.json')` |
| local / script | `local_script` | `graph_demo.py` → `viz("reset")` |
| local / script | `viz` | `viz.py` → `def viz(` |
| local / server | `viewer_py` | `viewer.py` → `def do_POST(` |
| local / browser | `viewer_html` | `viewer.html` → `/events?run=` |

**Arrows** (`from>to` is the id; sample key):

- `chunks>embed` `chunk` · `embed>similarity` `embedding` (384 numbers, first 6 shown) · `similarity>topk` `similarity` (INC-204 to INV-204) · `topk>louvain` `edge` · `louvain>build` `community`
- `questions>scoring` `question` · `louvain>scoring` `community` · `scoring>build` `ranked` · `similarity>build` `matrix_row`
- `build>events_json` `events_shape` · `build>matrix_json` `matrix_row` · `build>index_html` `page_sources`
- `events_json>retrieve_js` `scores` · `controls>retrieve_js` `options` · `retrieve_js>player` `neighbor` · `player>graphview` `select` · `matrix_json>matrixview` `matrix_row` · `index_html>controls` `page_sources`
- `local_script>viz` `neighbor` · `viz>viewer_py` `post_body` · `viewer_py>viewer_html` `poll_response`

Samples are taken from `demo` and `runs[0]["steps"]`, each a short JSON-serialisable value.

The descriptions must state these, beyond what the ids imply: the build runs ahead of time, not on Vercel; the build also checks `retrieve.js` against the script using Node; `index.html` is `viewer.html` with `retrieve.js`, `interactive.js`, `tour.js`, `theme.js` in place of polling; `viz` ignores connection errors; `viewer.py` keeps events in memory and `reset` clears them.

- [ ] **Step 1:** Create branch: `rtk git checkout -b architecture-page`.
- [ ] **Step 2:** Write a scratchpad check `check_arch.py` that runs the build and asserts:

```python
assert [n["id"] for n in spec["nodes"]]  # the 20 ids in the table, each exactly once
assert all(e["from"] in ids and e["to"] in ids for e in spec["edges"])
assert all(e["sample"] in data["samples"] for e in spec["edges"])
assert data["params"] == {"model": "all-MiniLM-L6-v2", "top_k": 2, "threshold": 0.25,
                          "louvain_seed": 42, "seed_k": 2, "max_chunks": 7}
```

Run it: expected to fail (no `public/architecture.html`).

- [ ] **Step 3:** Write `architecture.html` (spec block complete, `trace` empty, body lists node labels for now) and `architecture.py`. Validation raises with the node id and the missing string; also reject unknown lane, edge end, sample key, trace target and `{param}`. Escape `</` as `<\/` in the injected JSON.
- [ ] **Step 4:** Call `build_page` from `graph_demo_interactive.py` and write `OUT / "architecture.html"`. Update its docstring.
- [ ] **Step 5:** Run the build and `check_arch.py`: both pass. Then temporarily change one `find` in `architecture.html` to a string that does not exist: the build fails naming that node. Revert and rebuild.
- [ ] **Step 6:** Commit `architecture.py architecture.html graph_demo_interactive.py public/`.

### Task 2: Diagram and detail panel

**Files:**
- Modify: `architecture.html`

**Interfaces:**
- Consumes: `spec`, `data` from Task 1.
- Produces: `showView(viewId)`, `openDetail(id)` (node or edge id), and elements carrying `data-id` for Task 3.

- [ ] **Step 1:** Draw each view's lanes as stacked columns of focusable buttons, with arrows as an SVG overlay computed from button positions and redrawn on resize. Each arrow also has a focusable label so it can be clicked and tabbed to. Below 700px, lanes stack vertically.
- [ ] **Step 2:** `openDetail` fills a side panel (bottom sheet when narrow). Node: does, inputs, outputs, params with values, one link per ref to `https://github.com/rdaudt/graphrag-zero-demo/blob/main/<file>#L<line>`. Edge: passes, shape, sample as formatted JSON via `textContent`. Esc closes and returns focus.
- [ ] **Step 3:** Add the "Web version" (default) and "Local presenter mode" switch and a "Back to the demo" link to `./`. Use the app's colours and font from `viewer.html`.
- [ ] **Step 4:** Rebuild, open `public/architecture.html` in the browser. Click every component and arrow in both views; no console errors; repeat keyboard-only and at 375px width.
- [ ] **Step 5:** Commit `architecture.html public/`.

### Task 3: Trace a question

**Files:**
- Modify: `architecture.html`

**Interfaces:**
- Consumes: `spec.trace`, `openDetail(id)`, `data-id`.

- [ ] **Step 1:** Fill `trace` with the path of the first question, in this order: `questions`, `questions>scoring`, `scoring`, `scoring>build`, `build>events_json`, `events_json>retrieve_js`, `controls>retrieve_js`, `retrieve_js`, `retrieve_js>player`, `player>graphview`, `graphview`.
- [ ] **Step 2:** Add "Trace a question", Back and Next and an "n of 11" counter. Each step highlights its target, scrolls it into view and shows the step text and sample in the panel. Back is disabled at step 1; Next becomes "Finish" at the end; Esc ends the trace; switching view ends it.
- [ ] **Step 3:** Rebuild and step through forwards and backwards at desktop and 375px widths.
- [ ] **Step 4:** Commit `architecture.html public/`.

### Task 4: Button in the app and docs

**Files:**
- Modify: `interactive.js` (title bar, around lines 13-14 and 35; click handler near line 96), `CLAUDE.md`, `README.md` ("Web version" section)

**Interfaces:**
- Consumes: `public/architecture.html`.

- [ ] **Step 1:** Add `<button id="showarch">How it works</button>` before "About Graphrag Zero", calling `window.open('architecture.html','_blank','noopener')`. Fix the title bar's auto margins so the order is title, Christmas switch, How it works, About, grouped right (`theme.js` sets `#showabout{margin-left:0}` and inserts the switch before `#showabout`; adjust there if the switch lands between the two buttons).
- [ ] **Step 2:** Rebuild, serve with `rtk proxy .\.venv\Scripts\python -m http.server 8777 -d public`, click the button: the page opens in a new tab. Check with Christmas off and on, wide and 375px. Stop the server.
- [ ] **Step 3:** `CLAUDE.md`: describe `architecture.html`/`architecture.py` under "Web version" and add both to the rebuild list, noting the build fails if a `find` string disappears. `README.md`: one line about the page.
- [ ] **Step 4:** Run the build once more, confirm `rtk git status` shows only intended files (leave `.serena/` out), commit.
