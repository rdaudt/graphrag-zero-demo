import networkx as nx
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

from chunks import chunks
from viz import viz

# 1. Sample corpus: 100 synthetic workplace-safety records (see chunks.py)

# 2. Embed chunks (Zero LLM calls at index time)
embedder = SentenceTransformer("all-MiniLM-L6-v2")
embeddings = embedder.encode(chunks, normalize_embeddings=True)

# 3. Construct the embedding-derived similarity graph
sim_matrix = cosine_similarity(embeddings)
G = nx.Graph()
viz("reset")

for idx, text in enumerate(chunks):
    G.add_node(idx, text=text)

# Connect each node to its top-k most similar neighbors above a threshold
top_k = 2
threshold = 0.25
for i in range(len(chunks)):
    neighbors = np.argsort(sim_matrix[i])[::-1]
    added = 0
    for j in neighbors:
        if i != j and sim_matrix[i][j] >= threshold:
            G.add_edge(i, int(j), weight=float(sim_matrix[i][j]))
            added += 1
            if added >= top_k:
                break

# Detect topical communities without an LLM (Louvain clustering)
communities = nx.community.louvain_communities(G, weight="weight", seed=42)
node_to_comm = {node: cid for cid, comm in enumerate(communities) for node in comm}
viz("graph", nodes=chunks, edges=list(G.edges(data="weight")),
    communities=[sorted(comm) for comm in communities])


# 4. Graph-guided retrieval (Vector entry points + 1-hop expansion + cluster diversity)
def retrieve_graph_zero(query: str, seed_k: int = 2, max_chunks: int = 7) -> list[str]:
    viz("query", text=query)
    q_vec = embedder.encode([query], normalize_embeddings=True)
    scores = cosine_similarity(q_vec, embeddings)[0]
    viz("scores", values=[float(x) for x in scores])

    # For comparison: what plain semantic search returns with the same chunk budget
    plain = [int(i) for i in np.argsort(scores)[::-1][:max_chunks]]

    # Step A: Vector entry points
    seeds = np.argsort(scores)[::-1][:seed_k]
    candidates = {}

    for s in seeds:
        candidates[int(s)] = float(scores[s])
        viz("seed", id=int(s))
        # Step B: Traverse 1-hop graph neighbors to pull connected evidence
        for nbr in G.neighbors(int(s)):
            edge_w = G[int(s)][nbr]["weight"]
            # Score neighbor by combining query relevance and graph connection strength
            hop_score = 0.5 * float(scores[nbr]) + 0.5 * edge_w
            candidates[nbr] = max(candidates.get(nbr, 0.0), hop_score)
            viz("neighbor", id=nbr, **{"from": int(s)}, score=hop_score)

    # Step C: Rank candidates while prioritizing representative coverage across communities
    ranked = sorted(candidates.items(), key=lambda x: x[1], reverse=True)
    viz("ranked", items=ranked)
    selected, seen_comms = [], set()

    # First pass: pick top node from each represented community
    for node_id, _ in ranked:
        comm = node_to_comm[node_id]
        if comm not in seen_comms and len(selected) < max_chunks:
            selected.append(node_id)
            seen_comms.add(comm)
            viz("select", id=node_id, why=f"best in community {comm}")

    # Second pass: fill remaining budget with highest-scoring remaining nodes
    for node_id, _ in ranked:
        if node_id not in selected and len(selected) < max_chunks:
            selected.append(node_id)
            viz("select", id=node_id, why="fills remaining budget")

    viz("done", selected=selected, candidates=list(candidates), plain=plain)
    print("Only graph search found:")
    for i in selected:
        if i not in plain:
            print("  +", chunks[i])
    return [chunks[i] for i in selected]


# Example multi-hop query
context = retrieve_graph_zero(
    "How did the Alder Ridge worker lose fingertips in the chipper, and was there any earlier warning?"
)
print("Graph search context:")
for c in context:
    print("-", c)
