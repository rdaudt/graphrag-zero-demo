# Prod-Grade Design Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A second diagram page, "Prod-grade design (potential)", sharing one template with "POC Design".

**Architecture:** `diagram.html` holds the drawing, panel and trace code with two empty JSON blocks. `architecture.json` (POC) and `prod_design.json` (prod) hold the content. `architecture.py` validates each and fills the template; the build writes two pages.

**Tech Stack:** Python 3.12 standard library, plain HTML/CSS/SVG/JavaScript. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-24-prod-design-page-design.md`

## Global Constraints

- No libraries, no external requests; each page works opened from disk.
- Never edit `public/` by hand; rebuild with `.\.venv\Scripts\python graph_demo_interactive.py` and commit the output.
- No change to `graph_demo.py`, `retrieve.js`, `chunks.py`, `questions.py`, `viewer.html`.
- POC page: same address (`public/architecture.html`), same look and behaviour.
- Prod page: generic roles only; product names appear only under "Example products". Says it is a proposal; samples are headed "Illustrative sample".
- Exact titles: page and button "Prod-grade design (potential)".
- Branch `prod-design-page`. Prefix shell commands with `rtk`. No test suite: checks are throwaway scripts in the session scratchpad.

## Review Focus

- Arrows that run upwards (store to service): drawn box edge to box edge, not through a component.
- Any arrow or label crossing or covering a component or another label, at 800px and 1100px.
- 375px: lanes stack, chips list every arrow (dashed ones too), no sideways scroll.
- Title bar with three buttons plus the Christmas switch, narrow window: wraps without overlap.
- Keyboard: the new button opens with Enter or Space without advancing the walkthrough.

---

### Task 1: One template, POC content in its own file

**Files:**
- Create: `diagram.html`, `architecture.json`
- Delete: `architecture.html`
- Modify: `architecture.py`, `CLAUDE.md`

**Interfaces:**
- `diagram.html`: the current page with `<script type="application/json" id="spec">null</script>` and the same for `data`.
- `architecture.json`: the current spec plus top-level `"title": "POC Design"`, `"hint": <current hint text>`, `"traceView": "web"`, `"sampleHeading": "Real sample"`.
- `architecture.render(root: Path, spec: dict, data: dict) -> str`: validates, fills both blocks, escapes `</` in both.
- `architecture.build_page(root, demo, setup, runs) -> str`: unchanged signature.
- The template sets `document.title`, `h1` and `#hint` from the spec, and uses `traceView` instead of the literal `'web'` (JavaScript and `_validate`).

- [ ] **Step 1:** Commit the already-made renames (`CLAUDE.md`, `README.md`, `architecture.html`, `interactive.js`, `public/`). Save the built `public/architecture.html` to the scratchpad as `before.html`.
- [ ] **Step 2:** Write `check_split.py` in the scratchpad: the `data` block of the new build equals `before.html`'s; the `spec` block equals `before.html`'s plus exactly the four new keys; `architecture.html` does not exist at the repo root. Run it. Expected: FAIL.
- [ ] **Step 3:** Split the file and adapt `architecture.py`; error messages name `architecture.json`. Update the two `CLAUDE.md` sentences naming the source files and rebuild list (`diagram.html`, `architecture.json`, `prod_design.json`, `architecture.py`).
- [ ] **Step 4:** Rebuild; run `check_split.py`. Expected: build prints "7 questions, 294 settings match retrieve.js", check passes. In the old `check_arch.py`, point the rename test at the new files; it prints its four OK lines.
- [ ] **Step 5:** Commit "Split the diagram template from the POC content".

### Task 2: Prod content and page

**Files:**
- Create: `prod_design.json`, `public/prod-design.html` (built)
- Modify: `diagram.html`, `architecture.py`, `graph_demo_interactive.py` (write the page; docstring lists it and `architecture.html`)

**Interfaces:**
- `architecture.build_prod_page(root: Path) -> str`: `data = {"params": {}, "samples": spec.pop("samples"), "refs": {}}`, then `render`. Errors name the file that is wrong.
- Node fields `refs` and `params` become optional; new optional node fields `examples: [str]`, `poc: str`, `concern: str`; new optional `dashed: true` on nodes and edges.
- Panel order for a component: description, Inputs, Outputs, then only those present: Parameters, Code, Example products, In the POC, Main design concern.
- Drawing: an arrow whose target is above its source runs from the source's top to the target's bottom; a negative `bend` loops out to the right.

Content: title as above; hint "A proposal, not something built. Sizes assume about a million chunks from documents that change daily."; `traceView` `query`; `sampleHeading` "Illustrative sample". Views: `query` "Answering a question" (first), `ingest` "Keeping the index current".

| View / lane | id: label | Example products | Main design concern |
|---|---|---|---|
| query / Browser | `question_box`: Question box; `results`: Results with sources | any web framework | show where each piece of evidence came from |
| query / Query service | `gateway`: API gateway | managed API gateway | sign-in and rate limits |
| | `cache`: Query cache | Redis | a cached answer must not cross users with different rights |
| | `embed_q`: Embed question | hosted or self-run embedding model | same model and version as ingestion |
| | `vector_search`: Vector search | the index's own query API | filter by access rights; speed against recall |
| | `expand`: Graph expansion | application code | filter neighbours by access rights too; cap fan-out from hubs |
| | `rank`: Rank and select | application code, optional reranker | community coverage, then score |
| | `answer` (dashed): Answer writer | any LLM | cost, latency, cite only supplied evidence |
| | `monitoring`: Logs and quality monitoring | tracing and metrics service | a test set of questions to catch quality drop |
| query and ingest / Stores | `q_vectors`/`i_vectors`: Vector index | pgvector, Qdrant, OpenSearch | approximate search replaces all-pairs |
| | `q_graph`/`i_graph`: Graph store | a graph database, or edge tables in SQL | edges and community numbers kept in step |
| | `q_chunks`/`i_chunks`: Chunk and document store | object storage, SQL | access rights stored with each chunk |
| ingest / Sources | `repos`: Document repositories; `changes`: Change feed | SharePoint, Git, ticket systems; webhooks | deletions must be reported |
| ingest / Ingestion pipeline | `queue`: Work queue | managed queue, Kafka | retries; same event twice is harmless |
| | `parse`: Parse and chunk | document parsers | updated or deleted documents remove their old chunks, vectors and links |
| | `embed_c`: Embed chunks | as `embed_q` | changing model means re-embedding everything |
| | `link`: Link neighbours | application code | nearest-neighbour lookup; older chunks' links go stale |
| | `community`: Community job | Leiden or Louvain over the whole graph | runs periodically; community numbers change between runs |

Every component has `does`, `inputs`, `outputs` and `poc` (what the POC does instead, or that it has no equivalent).

Arrows, in data-flow direction, each with `label`, `passes`, `shape`, `sample`:
- query: `question_box>gateway`, `gateway>cache`, `gateway>embed_q`, `embed_q>vector_search`, `q_vectors>vector_search`, `vector_search>expand`, `q_graph>expand`, `expand>rank`, `q_chunks>rank`, `rank>results`, `rank>answer` (dashed), `answer>results` (dashed), `gateway>monitoring`.
- ingest: `repos>changes`, `changes>queue`, `queue>parse`, `parse>embed_c`, `parse>i_chunks`, `embed_c>i_vectors`, `embed_c>link`, `i_vectors>link`, `link>i_graph`, `i_graph>community`, `community>i_graph`.

Layout: choose `at`, `bend`, `side` and `t` so the Review Focus items hold.

Trace (11 steps), one invented question, "Was there an earlier warning before the conveyor guard injury at the north depot?": `question_box`, `question_box>gateway`, `gateway>cache` (a miss), `embed_q`, `embed_q>vector_search`, `vector_search>expand`, `q_graph>expand`, `expand>rank`, `rank`, `rank>results`, `results`. Invented IDs stay consistent from step to step.

- [ ] **Step 1:** Write `check_prod.py`: `public/prod-design.html` exists; node ids and arrow ids are exactly those above; only `answer`, `rank>answer`, `answer>results` are dashed; every node has non-empty `does`, `inputs`, `outputs`, `poc`, `examples`, `concern` and no `refs`; `expand`'s concern mentions access rights and `parse`'s mentions deleted; the trace targets are the list above. Run it. Expected: FAIL (no file).
- [ ] **Step 2:** Write `prod_design.json`, `build_prod_page`, the build line and the template additions.
- [ ] **Step 3:** Rebuild; run `check_prod.py`, `check_split.py` (compare only `data` and `spec`, so still passes), `check_arch.py`. Expected: all OK.
- [ ] **Step 4:** In the browser (local `http.server` on `public/`): on the prod page, open every component and arrow (no "undefined", no console errors), run the trace both ways, check 375, 800 and 1100px for the Review Focus items. Repeat the open-everything pass on the POC page.
- [ ] **Step 5:** Commit "Add the prod-grade design page".

### Task 3: The button

**Files:**
- Modify: `interactive.js`, `theme.js`, `README.md`, `public/index.html` (built)

**Interfaces:**
- `<button id="showprod">Prod-grade design (potential)</button>` between `#showarch` and `#showabout`; click runs `window.open('prod-design.html','_blank','noopener')`; `#title #showprod{margin-left:0}`.

- [ ] **Step 1:** Write `check_button.py`: the built `index.html` contains that button and that `window.open` call. Run it. Expected: FAIL.
- [ ] **Step 2:** Add the button, its style, and one README line beside the "POC Design" one.
- [ ] **Step 3:** Rebuild; run `check_button.py`. Expected: PASS. In the browser: click and press Enter on the button (new tab, walkthrough does not advance); title bar at 375px with Christmas off and on.
- [ ] **Step 4:** Commit "Open the prod-grade design from the app".
