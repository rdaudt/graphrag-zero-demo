# Ask Your Own Question Implementation Plan

> **Status: parked on 2026-12-23. Not being implemented.** No code was changed, and the Hugging Face endpoint and Vercel route were never tested.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Visitors to the web version can type a question and step through its retrieval.

**Architecture:** A `vercel.json` route forwards `POST /api/embed` to Hugging Face and adds the token. The page takes the
returned vector, dot-products it with stored chunk vectors, and adds the result as one more entry in `runs`, so the
existing step player, settings and guided run work on it.

**Tech Stack:** Plain JS (inlined by `graph_demo_interactive.py`), Python build, Node 24 (`node --test`), Vercel routes.

**Spec:** `docs/superpowers/specs/2026-12-23-own-question-design.md`

## Global Constraints

- No Vercel functions or middleware. No model download. Only the question is sent to Hugging Face.
- Model: `sentence-transformers/all-MiniLM-L6-v2` (384 numbers per vector).
- The token exists only as the Vercel env var `HF_TOKEN`; never in the repo, page or chat.
- `graph_demo.py`, `retrieve.js`, `questions.py`, `viewer.html` are not changed.
- Never edit `public/` by hand; rebuild with `.\.venv\Scripts\python graph_demo_interactive.py` and commit it.
- Work on branch `own-question`. Pushing it creates a preview deployment; merging to `main` is production.

## Before starting (user)

- [ ] Buy Hugging Face credits or PRO; create a fine-grained token with only "Make calls to Inference Providers".
- [ ] In Vercel: add `HF_TOKEN` for Preview and Production. Confirm pushes to a branch create preview deployments.

## Review Focus

1. Typing `e`, `r`, space or Enter in the box must type or submit, never drive the walkthrough (Task 3).
2. A slow reply arriving after the visitor changed question or started the guided run must not yank the page (Task 3).
3. No credits, rate limit, model waking up, or offline: a readable message, typed text kept, presets still work (Task 3).
4. Off-topic question: results are labelled as noise (Task 3).
5. Double submit sends one request (Task 3).

---

### Task 1: Export the chunk vectors and score in JS

**Files:** Create `score.js`, `test/score.test.js`. Modify `graph_demo_interactive.py`.

**Produces:**
- `public/vectors.json`: 100 arrays of 384 numbers from `demo["embeddings"]`, rounded to 5 decimals, in chunk order.
- `score(vector, vectors) -> number[]`: cosine similarity; normalizes `vector` itself, stored vectors are already unit
  length. Accepts `vector` nested as `[[...]]`. Throws if the length is not 384 or any value is not a finite number.
- `module.exports=score` guarded as in `retrieve.js`.

- [ ] Write failing tests in `test/score.test.js`, using `public/vectors.json` and `public/matrix.json`:
  - `score(vectors[0], vectors)` differs from `matrix[0]` by under 0.001 in every entry
  - the same vector times 5, and wrapped in an array, gives the same result
  - `assert.throws` for `[1,2]`, `{error:'x'}` and a 384-long array containing `null`
- [ ] Run `node --test`. Expected: FAIL (no `score.js`).
- [ ] Write `score.js`; export `vectors.json` in the build; add to the build an assert that, for each preset question,
  the rounded vectors reproduce the recorded scores within 0.001 (dot with `demo["embedder"].encode(..., normalize_embeddings=True)`).
- [ ] Rebuild, then `node --test`. Expected: PASS.
- [ ] Commit: `Web version: export chunk vectors and score them in JavaScript`

### Task 2: Forwarding route, and prove it works (gate)

**Files:** Modify `vercel.json`. Create `check_embed.mjs`.

**Consumes:** `score`, `public/vectors.json`, `public/events.json`.

- [ ] Add to `vercel.json`:

```json
"routes": [{
  "src": "/api/embed",
  "methods": ["POST"],
  "dest": "https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction",
  "transforms": [{ "type": "request.headers", "op": "set",
    "target": { "key": "authorization" }, "args": "Bearer $HF_TOKEN", "env": ["HF_TOKEN"] }]
}]
```

- [ ] Write `check_embed.mjs <base-url>`: for each run in `events.json`, POST `{"inputs": <question>}` to
  `<base-url>/api/embed`, score it, and print the largest difference from the recorded scores and whether `retrieve`
  (default settings) selects the same ids. Exit 1 on a non-200 reply (print status and body), a difference over 0.01,
  or a different selection.
- [ ] Commit, push, then run it against the preview URL. Expected: 7 lines, difference under 0.01, same selection.
  A protected preview needs a bypass secret or temporarily disabled protection: ask the user.
- [ ] **If it fails, stop and report.** Likely causes: POST not forwarded, `$HF_TOKEN` not substituted (401), or this
  model not serving feature-extraction on `hf-inference` (its listing shows sentence-similarity). Do not switch
  provider or model without the user.

### Task 3: The question box

**Files:** Create `own.js`, `test/own.test.js`. Modify `graph_demo_interactive.py` (inline order:
`retrieve.js, score.js, interactive.js, own.js, tour.js, theme.js`).

**Consumes:** `score`; globals `runs`, `walkthrough`, `choose`, `settings`, `DEFAULTS`, `nodes`, `label`, `touring`.

**Produces:**
- `ownNote(selected, plain, best, name) -> string`, pure, exported for Node. `name(id)` gives the chunk label.
  All browser code in `own.js` sits inside `if(typeof document!=='undefined')`.
- UI: a form under the picker: `<input id="own" maxlength="200" placeholder="Or ask your own question">`, button **Ask**,
  and a status line reading "Your question is sent to Hugging Face to be embedded."

Behavior:
- Submit trims; empty does nothing. While waiting: button disabled, status "Asking...", further submits ignored.
- `POST /api/embed` with JSON `{"inputs": text}`, 20 s timeout. `vectors.json` is fetched on the first submit.
- Success: the run `{notice, steps:[{kind:'query',text},{kind:'scores',values}]}` goes in the single custom slot
  (index 7, replaced each time), its picker option reads `Yours: <text>`, it is selected and loaded with `choose()`.
  `notice` comes from the default-settings selection.
- If the picker changed or the guided run started while waiting: add the option, do not select it, status
  "Your question is ready in the list."
- Failure: keep the text; status for 429 "Too many questions just now. Try again in a minute.", for 503
  "The embedding model is starting. Try again in a few seconds.", otherwise
  "Could not embed the question. The listed questions still work."
- `keydown` and `keyup` on the input call `stopPropagation()`, so the page's shortcuts never see them.

- [ ] Write failing tests in `test/own.test.js` (`name = i => 'C' + i`):

```js
assert.equal(ownNote([1,2],[1,3],.6,name), 'Your question. Only graph search returns C2. Only plain search returns C3.');
assert.equal(ownNote([1,2],[2,1],.6,name), 'Your question. Graph search and plain search return the same chunks.');
assert.match(ownNote([1],[1],.2,name), /^No chunk is close to this question \(best score 0\.20\), so treat the results as noise\./);
```

  The noise sentence is prefixed to the normal note when `best < 0.25`; a side with nothing extra is omitted.
- [ ] Run `node --test`. Expected: FAIL.
- [ ] Write `own.js`, rebuild, `node --test`. Expected: PASS.
- [ ] Commit, push, and check on the preview in Chrome: each Review Focus line (force failures by overriding
  `window.fetch`, slow replies by delaying it); Next step, Run to end, Restart, settings, guided run and Grounding
  source on a custom question; presets unchanged; narrow window; Christmas theme. No console errors.

### Task 4: Text, docs and release

**Files:** Modify `interactive.js` (About dialog), `README.md`, `CLAUDE.md`.

- [ ] Replace "You can choose from <b>a fixed, hard-coded list of questions</b>; you cannot type your own." with
  "You can pick a listed question or <b>type your own</b>."
- [ ] Replace "The question scores were computed ahead of time; retrieval runs in your browser." with
  "Scores for the listed questions were computed ahead of time. A question you type is sent to Hugging Face, which
  returns its embedding; scoring and retrieval run in your browser." Also change "The list includes all of these, with
  a note at the end" to "The listed questions include all of these, with a note at the end".
- [ ] README and CLAUDE.md: the route, `HF_TOKEN`, `score.js`, `own.js`, `vectors.json`, `node --test`,
  `check_embed.mjs`, and that `http.server` preview cannot serve `/api/embed`. CLAUDE.md's "no tests" line changes too.
- [ ] Rebuild, `node --test`, commit, push, rerun `check_embed.mjs` on the preview.
- [ ] User adds the Vercel WAF rule: path equals `/api/embed`, 10 requests per 10 minutes per IP, action 429.
  Verify on production after merge that the 11th request gets 429; if not, the rule needs the destination path.
- [ ] Open a pull request; merge only when the user says so.
