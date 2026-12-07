"""The predefined network. An undirected weighted graph stored as an adjacency list."""

# node -> {neighbor: link cost}. Every link is listed in both directions.
NETWORK = {
    "A":  {"R1": 4, "R2": 1},
    "R1": {"A": 4, "R4": 5, "R6": 2},
    "R2": {"A": 1, "R3": 2},
    "R3": {"R2": 2, "R4": 3, "R5": 2},
    "R4": {"R1": 5, "R3": 3, "B": 6},
    "R5": {"R3": 2, "B": 3, "R6": 7},
    "R6": {"R1": 2, "R5": 7},
    "B":  {"R4": 6, "R5": 3},
}

# Display information for the frontend (label, type, drawing position).
NODE_INFO = {
    "A":  {"label": "PC A", "type": "pc",     "x": 60,  "y": 250},
    "R1": {"label": "R1",   "type": "router", "x": 230, "y": 90},
    "R2": {"label": "R2",   "type": "router", "x": 230, "y": 400},
    "R3": {"label": "R3",   "type": "router", "x": 420, "y": 400},
    "R4": {"label": "R4",   "type": "router", "x": 500, "y": 200},
    "R5": {"label": "R5",   "type": "router", "x": 620, "y": 400},
    "R6": {"label": "R6",   "type": "router", "x": 420, "y": 40},
    "B":  {"label": "PC B", "type": "pc",     "x": 780, "y": 250},
}


def validate_graph(graph):
    """Raise ValueError if the graph has bad costs or one-way links."""
    for node, neighbors in graph.items():
        for neighbor, cost in neighbors.items():
            if neighbor not in graph:
                raise ValueError(f"Link {node}-{neighbor} points to an unknown node")
            if not isinstance(cost, (int, float)) or isinstance(cost, bool):
                raise ValueError(f"Link {node}-{neighbor} has a non-numeric cost")
            if cost < 0:
                raise ValueError(f"Link {node}-{neighbor} has a negative cost")
            if graph[neighbor].get(node) != cost:
                raise ValueError(f"Link {node}-{neighbor} is not symmetric")


def get_graph():
    validate_graph(NETWORK)
    return NETWORK


def get_network_json():
    """Shape of GET /api/network: nodes, edges (each link once) and the adjacency list."""
    graph = get_graph()
    nodes = [{"id": n, **NODE_INFO[n]} for n in graph]
    edges = [
        {"source": a, "target": b, "cost": cost}
        for a in graph for b, cost in graph[a].items() if a < b
    ]
    return {"nodes": nodes, "edges": edges, "adjacency": graph}
