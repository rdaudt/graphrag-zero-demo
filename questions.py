"""Questions offered by the web version.

"notice" is shown when a walkthrough ends. It was written from the actual results, so the build
checks the chunk IDs behind it: graph_only must be returned by graph search alone, plain_only by
plain search alone. If a check fails, look at the results again and rewrite the text."""

QUESTIONS = [
    {"text": "How did the Alder Ridge worker lose fingertips in the chipper, and was there any earlier warning?",
     "notice": "Graph helps. Only graph search returns the earlier warning (MIN-019) and the jumper left on the limit switch (WO-881).",
     "graph_only": ["MIN-019", "WO-881"]},
    {"text": "What went wrong with the drywall removal at the school, and what should have been done first?",
     "notice": "Graph helps. Only graph search returns the rule to survey for asbestos before demolition (GUIDE-020). It also brings in unrelated site records.",
     "graph_only": ["GUIDE-020"]},
    {"text": "Is the CH-3 chipper safe to operate?",
     "notice": "Mixed. Graph search adds the jumper work order (WO-881) but drops the injury report (INC-204), which plain search returns.",
     "graph_only": ["WO-881"], "plain_only": ["INC-204"]},
    {"text": "How should a jammed machine be cleared safely?",
     "notice": "Graph adds little. Six of the seven chunks are the same, and the extra one is not about clearing jams safely.",
     "graph_only": ["INC-177"]},
    {"text": "What should be done to protect workers from silica dust?",
     "notice": "Graph adds nothing. Everything it returns is also in the plain search results.",
     "graph_only": []},
    {"text": "How are an employer's premiums calculated?",
     "notice": "Graph adds little. Both return the core premium rules. Graph search also picks up classification units (PRM-601) and a late-reporting penalty (PRM-608).",
     "graph_only": ["PRM-601", "PRM-608"]},
    {"text": "How should workers be protected from heat stress?",
     "notice": "Graph does worse. It misses the heat stroke incident (INC-355) that plain search finds, and follows links into claims and fall protection.",
     "plain_only": ["INC-355"]},
]
