"""Flask app: serves the page and the JSON API that runs the Python algorithms."""
from flask import Flask, jsonify, render_template, request
from algorithms.bfs import bfs
from algorithms.dijkstra import dijkstra
from network.network_graph import NODE_INFO, build_graph, get_graph, get_network_json

app = Flask(__name__)


def read_payload():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValueError("Request body must be a JSON object")
    return data


def error(message, status):
    return jsonify({"error": message}), status


def request_graph(data):
    has_nodes = "nodes" in data
    has_edges = "edges" in data
    if not has_nodes and not has_edges:
        graph = get_graph()
        node_types = {node: info["type"] for node, info in NODE_INFO.items()}
        return graph, node_types
    if has_nodes != has_edges:
        raise ValueError("Both 'nodes' and 'edges' must be provided")

    graph = build_graph(data["nodes"], data["edges"])
    node_types = {node["id"]: node["type"] for node in data["nodes"]}
    return graph, node_types


def validate_endpoints(graph, node_types, data):
    source = data.get("source")
    destination = data.get("destination")
    pc_count = sum(node_type == "pc" for node_type in node_types.values())
    if pc_count < 2:
        raise ValueError("Add at least two computers before finding a route")
    if not isinstance(source, str) or source not in graph:
        raise ValueError("Select a valid source computer")
    if not isinstance(destination, str) or destination not in graph:
        raise ValueError("Select a valid destination computer")
    if source == destination:
        raise ValueError("Source and destination computers must be different")
    if node_types[source] != "pc":
        raise ValueError("The source must be a computer")
    if node_types[destination] != "pc":
        raise ValueError("The destination must be a computer")
    return source, destination


def graph_statistics(graph, node_types):
    return {
        "vertices": len(graph),
        "edges": sum(len(neighbors) for neighbors in graph.values()) // 2,
        "computers": sum(node_type == "pc" for node_type in node_types.values()),
        "routers": sum(node_type == "router" for node_type in node_types.values()),
    }


def unreachable_message(_result):
    return "No path exists between the selected computers."


def make_conclusion(bfs_result, dijkstra_result):
    """Build the sentence from the REAL results (nothing is hardcoded)."""
    if bfs_result["path"] == dijkstra_result["path"]:
        return "Both algorithms chose the same route on this network."
    parts = []
    if bfs_result["hops"] < dijkstra_result["hops"]:
        parts.append("BFS found a route with fewer hops")
    if dijkstra_result["total_cost"] < bfs_result["total_cost"]:
        parts.append("Dijkstra found a route with lower total link cost")
    if not parts:
        return "The routes differ, but they have the same hops and the same total cost."
    return ", while ".join(parts) + "."


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/network")
def api_network():
    return jsonify(get_network_json())


def run_one(algorithm):
    try:
        data = read_payload()
        graph, node_types = request_graph(data)
        source, destination = validate_endpoints(graph, node_types, data)
        result = algorithm(graph, source, destination)
    except ValueError as problem:
        return error(str(problem), 400)
    if not result["found"]:
        return error(unreachable_message(result), 404)
    result["statistics"] = graph_statistics(graph, node_types)
    return jsonify(result)


@app.route("/api/bfs", methods=["POST"])
def api_bfs():
    return run_one(bfs)


@app.route("/api/dijkstra", methods=["POST"])
def api_dijkstra():
    return run_one(dijkstra)


@app.route("/api/compare", methods=["POST"])
def api_compare():
    try:
        data = read_payload()
        graph, node_types = request_graph(data)
        source, destination = validate_endpoints(graph, node_types, data)
        bfs_result = bfs(graph, source, destination)
        dijkstra_result = dijkstra(graph, source, destination)
    except ValueError as problem:
        return error(str(problem), 400)
    if not bfs_result["found"]:
        return error(unreachable_message(bfs_result), 404)
    statistics = graph_statistics(graph, node_types)
    return jsonify({"bfs": bfs_result, "dijkstra": dijkstra_result,
                    "conclusion": make_conclusion(bfs_result, dijkstra_result),
                    "statistics": statistics})


if __name__ == "__main__":
    app.run(debug=True)
