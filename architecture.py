"""Builds the design pages from the diagram.html template, for graph_demo_interactive.py.

The POC page's content is architecture.json. The build fails if it names code that no longer exists, and adds
parameter values and samples from the build's run."""
import json
import re
from pathlib import Path

EMPTY = '<script type="application/json" id="{}">null</script>'


def build_page(root: Path, demo: dict, setup: list, runs: list) -> str:
    spec = _load(root, "architecture.json")
    refs = _refs(root, spec)  # first, so that a renamed symbol is reported by component rather than as a crash below
    data = {"params": _params(root, demo), "samples": _samples(root, demo, setup, runs[0]["steps"]), "refs": refs}
    return render(root, spec, data, "architecture.json")


def build_prod_page(root: Path) -> str:
    """The proposal page: nothing in it comes from the code, so its samples are written by hand in its content."""
    spec = _load(root, "prod_design.json")
    return render(root, spec, {"params": {}, "samples": spec.pop("samples"), "refs": {}}, "prod_design.json")


def render(root: Path, spec: dict, data: dict, source: str) -> str:
    """The template with the content and the build's data filled in."""
    _validate(spec, data, source)
    page = (root / "diagram.html").read_text(encoding="utf-8")
    for block, value in (("spec", spec), ("data", data)):
        empty = EMPTY.format(block)
        assert page.count(empty) == 1, f"diagram.html: the empty {block} block is missing"
        text = json.dumps(value).replace("</", "<\\/")  # a sample must not be able to close the script element
        page = page.replace(empty, empty.replace("null", text))
    return page


def _load(root, name):
    return json.loads((root / name).read_text(encoding="utf-8"))


def _params(root, demo):
    source = (root / "graph_demo.py").read_text(encoding="utf-8")
    seed_k, max_chunks = demo["retrieve_graph_zero"].__defaults__
    return {"model": re.search(r'SentenceTransformer\("([^"]+)"\)', source)[1],
            "top_k": demo["top_k"], "threshold": demo["threshold"],
            "louvain_seed": int(re.search(r"louvain_communities\(.*seed=(\d+)", source)[1]),
            "seed_k": seed_k, "max_chunks": max_chunks,
            "chunk_count": len(demo["chunks"]), "dim": len(demo["embeddings"][0])}


def _refs(root, spec):
    """The line each referenced piece of code is on, keyed "file|find"."""
    lines = {}
    for node in spec["nodes"]:
        for ref in node.get("refs", ()):
            path = root / ref["file"]
            source = path.read_text(encoding="utf-8") if path.is_file() else ""
            at = source.find(ref["find"])
            assert at >= 0, f"architecture.json, {node['id']}: {ref['find']!r} is not in {ref['file']}"
            lines[f"{ref['file']}|{ref['find']}"] = source.count("\n", 0, at) + 1
    return lines


def _samples(root, demo, setup, steps):
    build = (root / "graph_demo_interactive.py").read_text(encoding="utf-8")
    scripts = re.findall(r'"([\w.]+)"', re.search(r"for name in \(([^)]*)\)", build)[1])
    sent = [event["kind"] for event in setup + steps]  # in the order the local viewer receives them
    chunks, graph = demo["chunks"], demo["G"]
    labels = [chunk.split(":")[0] for chunk in chunks]
    a, b = labels.index("INC-204"), labels.index("INV-204")
    first = {}
    for step in steps:
        first.setdefault(step["kind"], step)
    scores = first["scores"]["values"]
    best = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:3]
    near = max(graph.neighbors(a), key=lambda i: graph[a][i]["weight"])
    community = next(c for c in demo["communities"] if a in c)
    row = {labels[i]: round(float(v), 3) for i, v in enumerate(demo["sim_matrix"][a][:6])}
    return {
        "chunk": chunks[a],
        "embedding": {"chunk": labels[a], "length": len(demo["embeddings"][a]),
                      "first 6 numbers": [round(float(v), 4) for v in demo["embeddings"][a][:6]]},
        "similarity": {"pair": [labels[a], labels[b]], "cosine": round(float(demo["sim_matrix"][a][b]), 3)},
        "edge": [a, near, round(graph[a][near]["weight"], 3)],
        "community": sorted(labels[i] for i in community),
        "question": first["query"]["text"],
        "scores": {labels[i]: round(scores[i], 3) for i in best},
        "options": {"seedK": demo["retrieve_graph_zero"].__defaults__[0],
                    "maxChunks": demo["retrieve_graph_zero"].__defaults__[1], "perCommunity": True},
        "neighbor": first["neighbor"],
        "ranked": first["ranked"]["items"][:4],
        "select": first["select"],
        "matrix_row": {"row": labels[a], "first 6 columns": row},
        "selected": [labels[i] for i in steps[-1]["selected"]],
        "events_shape": {"setup": [event["kind"] for event in setup],
                         "runs": [{"notice": "...", "steps": list(first)}]},
        "page_sources": ["viewer.html", *scripts],
        "post_body": json.dumps(first["neighbor"]),
        "poll_response": {"run": 1, "events": [first["seed"]], "next": sent.index("seed") + 1},
    }


def _validate(spec, data, source):
    lanes = {view["id"]: {lane["id"] for lane in view["lanes"]} for view in spec["views"]}
    nodes = {node["id"]: node for node in spec["nodes"]}
    assert len(nodes) == len(spec["nodes"]), f"{source}: two components share an id"
    for node in nodes.values():
        assert node["lane"] in lanes.get(node["view"], ()), f"{source}, {node['id']}: unknown view or lane"
        unknown = set(node.get("params", ())) - set(data["params"])
        assert not unknown, f"{source}, {node['id']}: unknown parameters {unknown}"
    for edge in spec["edges"]:
        assert edge["id"] == f"{edge['from']}>{edge['to']}", f"{source}: bad arrow id {edge['id']}"
        ends = [nodes.get(edge["from"]), nodes.get(edge["to"])]
        assert all(n and n["view"] == edge["view"] for n in ends), f"{source}: {edge['id']} has a bad end"
        assert edge["sample"] in data["samples"], f"{source}, {edge['id']}: unknown sample {edge['sample']}"
    traced = {item["id"] for item in spec["nodes"] + spec["edges"] if item["view"] == spec["traceView"]}
    for step in spec["trace"]:
        assert step["target"] in traced, f"{source}: trace target {step['target']} is not in the traced view"
        assert step["sample"] in data["samples"], f"{source}: unknown trace sample {step['sample']}"
    used = set(re.findall(r"\{(\w+)\}", json.dumps([spec["nodes"], spec["edges"], spec["trace"]])))
    assert used <= set(data["params"]), f"{source}: unknown placeholders {used - set(data['params'])}"
