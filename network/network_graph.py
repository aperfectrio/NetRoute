"""The predefined network. An undirected weighted graph stored as an adjacency list."""
from math import isfinite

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


def is_finite_number(value):
    try:
        return isfinite(value)
    except OverflowError:
        return False


def validate_graph(graph):
    """Raise ValueError if the graph has invalid costs, links, or structure."""
    if not isinstance(graph, dict):
        raise ValueError("Graph must be an adjacency dictionary")
    for node, neighbors in graph.items():
        if not isinstance(neighbors, dict):
            raise ValueError(f"Neighbors for {node} must be a dictionary")
        for neighbor, cost in neighbors.items():
            if neighbor not in graph:
                raise ValueError(f"Link {node}-{neighbor} points to an unknown node")
            if not isinstance(cost, (int, float)) or isinstance(cost, bool):
                raise ValueError(f"Link {node}-{neighbor} has a non-numeric cost")
            if not is_finite_number(cost):
                raise ValueError(f"Link {node}-{neighbor} has a non-finite cost")
            if cost < 0:
                raise ValueError(f"Link {node}-{neighbor} has a negative cost")
            if node == neighbor:
                raise ValueError(f"Link {node}-{neighbor} cannot connect a node to itself")
            if graph[neighbor].get(node) != cost:
                raise ValueError(f"Link {node}-{neighbor} is not symmetric")


def build_graph(nodes, edges):
    """Build an undirected adjacency list from the graph-builder API payload."""
    if not isinstance(nodes, list):
        raise ValueError("'nodes' must be a list")
    if not isinstance(edges, list):
        raise ValueError("'edges' must be a list")

    graph = {}
    for node in nodes:
        if not isinstance(node, dict):
            raise ValueError("Each node must be an object")
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id.strip():
            raise ValueError("Each node must have a non-empty string id")
        if node_id in graph:
            raise ValueError(f"Duplicate node id: {node_id}")
        node_type = node.get("type")
        if not isinstance(node_type, str) or node_type not in {"pc", "router"}:
            raise ValueError(f"Node {node_id} must have type 'pc' or 'router'")
        label = node.get("label", node_id)
        if not isinstance(label, str) or not label.strip():
            raise ValueError(f"Node {node_id} must have a non-empty label")
        graph[node_id] = {}

    seen_edges = set()
    for edge in edges:
        if not isinstance(edge, dict):
            raise ValueError("Each edge must be an object")
        source = edge.get("source")
        target = edge.get("target")
        if not isinstance(source, str) or source not in graph:
            raise ValueError(f"Edge references an unknown source node: {source!r}")
        if not isinstance(target, str) or target not in graph:
            raise ValueError(f"Edge references an unknown target node: {target!r}")
        if source == target:
            raise ValueError("An edge cannot connect a node to itself")

        pair = frozenset((source, target))
        if pair in seen_edges:
            raise ValueError(f"Duplicate edge: {source}-{target}")
        seen_edges.add(pair)

        weight = edge.get("weight", edge.get("cost"))
        if not isinstance(weight, (int, float)) or isinstance(weight, bool):
            raise ValueError(f"Edge {source}-{target} must have a numeric weight")
        if not is_finite_number(weight):
            raise ValueError(f"Edge {source}-{target} must have a finite weight")
        if weight < 0:
            raise ValueError(f"Edge {source}-{target} cannot have a negative weight")

        graph[source][target] = weight
        graph[target][source] = weight

    validate_graph(graph)
    return graph


def get_graph():
    validate_graph(NETWORK)
    return NETWORK


def get_network_json():
    """Shape of GET /api/network: nodes, edges (each link once) and the adjacency list."""
    graph = get_graph()
    nodes = [{"id": n, **NODE_INFO[n]} for n in graph]
    edges = [
        {"source": a, "target": b, "cost": cost, "weight": cost}
        for a in graph for b, cost in graph[a].items() if a < b
    ]
    return {"nodes": nodes, "edges": edges, "adjacency": graph}
