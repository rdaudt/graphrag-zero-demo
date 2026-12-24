# Prod-grade design page: design

## Intent
Help people picture what a production system could look like. The POC cannot scale: it compares every pair of
chunks, keeps everything in files and only answers precomputed questions.

## Goals
- A second diagram page, "Prod-grade design (potential)", in the same style as "POC Design": components, arrows
  with samples, detail panel, traced question.
- Users type any question. Nothing is precomputed per question.
- Opened by a button beside "POC Design" in the app.

## Non-goals and anti-goals
- Not building the production system.
- No named cloud or stack. Components have generic roles; products appear only as examples in the detail panel.
- It must not read as something that exists: the page says it is a proposal, and samples are marked illustrative.

## Assumptions
- About a million chunks, from documents that change daily.
- The service returns ranked evidence with sources. An LLM-written answer is a dashed, optional component.
- No LLM calls while indexing.

## Approaches
1. **One shared template, two content files (chosen):** identical look, fixes made once; needs a reorganisation.
2. Copy the page: quickest, but every fix is made twice.
3. A tab on the POC page: least code, but mixes what exists with what is hypothetical.

## Content
Two views. "Answering a question" opens first; the trace runs through it.

**Answering a question**

| Lane | Components |
|---|---|
| Browser | Question box; Results with sources |
| Query service | API gateway (sign-in, rate limit); Embed question; Vector search (seeds); Graph expansion; Rank and select (community coverage, then score); Answer writer (optional, dashed); Query cache; Logs and quality monitoring |
| Stores | Vector index; Graph store; Chunk and document store |

**Keeping the index current**

| Lane | Components |
|---|---|
| Sources | Document repositories; Change feed |
| Ingestion pipeline | Work queue; Parse and chunk; Embed chunks; Link neighbours (nearest-neighbour lookup in the index, instead of all pairs); Community job (periodic, over the whole graph) |
| Stores | The same three stores |

Each component says what it does, its inputs and outputs, example products, what the POC does instead, and the
main design concern. Two concerns must appear: access rights filter the neighbours reached through the graph as
well as the search hits; and updated or deleted documents must remove their chunks, vectors and links.

The trace follows one invented typed question from the question box to the results.

## How it is built
- The drawing, panel and trace code moves into one template; `POC Design` and the new page each have a content file.
- The template takes from the content: title, views, lanes, which view is traced, the sample heading, and which
  panel sections exist (code links and parameters for the POC; example products and "In the POC" for this page).
- A new optional "dashed" style marks optional components and arrows.
- The build writes `public/architecture.html` (same address as now) and `public/prod-design.html`, and validates
  both content files. Prod samples are hand-written in its content file.
- Narrow screens behave as they do on the POC page.

## Also in this change (already made, uncommitted)
App title gains "(POC)"; the button and page heading read "POC Design".

## Done when
The build passes; the POC page looks and behaves as before; on the new page every component and arrow opens, the
trace runs end to end, and it works at 375px; the button opens it, with the keyboard too.
