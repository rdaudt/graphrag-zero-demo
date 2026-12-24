# Architecture page: design

## Intent
An interactive page that explains how the solution works, backend and frontend: the core components for graph
creation and retrieval, what each does, its inputs and outputs, and how data and files move between them.
Visitors open it from the web app.

Audience (assumed): the author and technical visitors to the web app.

## Goals
- One diagram covering build time and browser, and a second view for local presenter mode.
- Click a component or an arrow to read about it, with real samples.
- Trace one question through the diagram.

## Non-goals
- The parked typed-question feature: the page shows only what exists.
- Changes to retrieval, graph construction or the walkthrough.
- Live highlighting while the walkthrough runs.

Failure: the page says something the code no longer does.

## Approaches
- **A. Separate page (chosen):** room for the diagram, app barely changes; does not follow the walkthrough.
- B. Overlay in the app: can follow the steps; cramped and tied to the player code.
- C. Claude design canvas: quick to mock up; needs a shared external link and drifts from the code.

## Design

### Files
- `architecture.html` (repo root): the source. Plain HTML, CSS, SVG and JavaScript, no libraries.
- `graph_demo_interactive.py` writes `public/architecture.html`, filling in samples and parameter values.
- `interactive.js`: a "How it works" button beside "About Graphrag Zero", opening the page in a new tab. It must
  sit correctly with the Christmas switch in the title bar.
- `CLAUDE.md`: describe the page and add it to the rebuild list.

The page links back to the app. It has no local-viewer entry point.

### Views
**Web version** (default), two lanes:
- Build time: `chunks.py` → embed → similarity → top-k graph → Louvain; `questions.py` → scores and retrieval;
  build script → `events.json`, `matrix.json`, `index.html`, with the Node check of `retrieve.js`.
- Browser: question and settings → `retrieve.js` → step player and tour → graph, tables, matrix viewer.

**Local presenter mode:** `graph_demo.py` → `viz.py` → POST `/event` → `viewer.py` (in memory) → GET `/events`
polling → `viewer.html`.

### Interaction
- **Component:** side panel with what it does, inputs, outputs, source file and function (link to GitHub) and
  parameters (embedding model, `top_k`, `threshold`, Louvain `seed`, `seed_k`, `max_chunks`).
- **Arrow:** what passes along it (file or in-memory object), its shape and a real sample.
- **Trace a question:** Next and Back over the first question in `questions.py`, highlighting one component or
  arrow per step with the value at that point. Web view only.
- Components and arrows are keyboard reachable. Readable on a phone (diagram stacks vertically).

### Accuracy
- Samples, counts and parameter values come from the build's real run, not typed by hand.
- Descriptions are hand-written.
- The build fails if a source file or function named on the page no longer exists.

### Verification
Run the build, open the page in a browser, click every component and arrow, step through the trace, and check the
button from the app with the Christmas theme both off and on.

## Left to the builder
Visual layout, colours (in keeping with the app) and wording.
