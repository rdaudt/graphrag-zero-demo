# Graph RAG live demo

A step-by-step demo of graph-guided retrieval with no LLM calls. It embeds 100 short records, links similar ones into a graph, groups them into communities, and retrieves context for a question by following edges from the best matches. A browser page shows each step and compares the result with plain semantic search. It only retrieves: no answer is generated.

It is an independent, simplified illustration of the idea behind Microsoft's [GraphRAG Zero](https://www.microsoft.com/en-us/research/story/the-evolution-of-graphrag-advancing-systems-and-evaluation-together/). It uses no proprietary Microsoft code and is not affiliated with or endorsed by Microsoft.

**The sample data is synthetic.** The topics are modelled on what WorkSafeBC publishes about, but every employer, person, incident, record and number is invented. It is not WorkSafeBC data or guidance. Some records were written so that the graph helps with the first question.

## Setup

Windows PowerShell, with Python 3.12:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python graph_demo.py   # the first run downloads the embedding model
```

## Run locally

The local viewer walks through the first question, the one in `graph_demo.py`.

1. In its own terminal, start the viewer and leave it running: `.\.venv\Scripts\python viewer.py`
2. Open http://127.0.0.1:8765 in a browser, or in VS Code with **Browser: Open Integrated Browser**.
3. In a second terminal: `.\.venv\Scripts\python graph_demo.py --step`
4. Press Enter to advance. The graph appears first, then retrieval: seeds, neighbours, ranking, selection and the comparison.

Without `--step` the script runs straight through. On the page, **Pause motion** or the Space bar freezes the graph layout. Drag a node to move it; it stays put until you double-click it.

In the web version, Alt+W shows or hides a faded picture behind the graph, in the default theme only.

### Stepping in the VS Code debugger instead

1. Run **Python: Select Interpreter** and pick `.venv`.
2. Set a breakpoint on `viz("reset")` and press F5.
3. Step with F10. On the `retrieve_graph_zero(...)` call, press F11 to enter the function, then continue with F10.

## Web version (Vercel)

**POC Design** in the app opens an interactive diagram of the components and the data passing between them.
**Prod-grade design (potential)** opens a proposal for a production system in the same style. Nothing in it is built.

`graph_demo_interactive.py` runs the demo once and writes a static site to `public/`. Visitors see the graph and pick a question. **Guided run** walks them through it, highlighting each thing on screen and explaining it. Or they can press Enter (or **Next step**) to move through the retrieval, E (or **Run to end**) to play all remaining steps at once, and R to restart. **About Graphrag Zero** explains the approach and links to Microsoft Research. **Grounding source** lists every record, sortable by column, and which ones were selected as grounding context; **Similarity matrix** shows the cosine similarity of every pair, with graph edges outlined. Visitors can also change the number of starting points, the chunk budget, and whether the best of each community is taken first; retrieval then reruns in the browser (`retrieve.js`). Building needs Node.js. No Python runs on Vercel.

```powershell
.\.venv\Scripts\python graph_demo_interactive.py   # rebuild after changing chunks, questions, script or viewer
.\.venv\Scripts\python -m http.server 8790 -d public   # preview at http://127.0.0.1:8790
```

Commit `public/`, then import the GitHub repository in Vercel. `vercel.json` already sets it up as a static site with no build step.

## What to look for

Plain search returns the 7 chunks most similar to the question. Graph search starts from the 2 best matches, follows their edges one step, and returns up to 7. The graph does not always help, and the web version's questions (in `questions.py`) show the range:

| Question about | Graph search compared with plain search |
|---|---|
| Alder Ridge fingertips | Helps: finds the earlier warning (`MIN-019`) and the jumper on the limit switch (`WO-881`) |
| Drywall removal at a school | Helps: finds the asbestos survey rule (`GUIDE-020`), with some noise |
| Whether the CH-3 chipper is safe | Mixed: adds the jumper but drops the injury report |
| Clearing a jammed machine | Adds little |
| Silica dust | Adds nothing |
| Employer premiums | Adds little |
| Heat stress | Does worse: misses the heat stroke incident |

## Files

| File | Contents |
|---|---|
| `chunks.py` | The 100 sample records |
| `questions.py` | The web version's questions and their notes |
| `graph_demo.py` | Graph construction and retrieval |
| `viz.py` | Sends each step to the viewer |
| `viewer.py`, `viewer.html` | Local web page that draws the steps |
| `graph_demo_interactive.py`, `interactive.js`, `tour.js` (guided run), `theme.js` (optional Christmas theme) | Build the static web version |
| `public/`, `vercel.json` | The built site and its Vercel settings |
