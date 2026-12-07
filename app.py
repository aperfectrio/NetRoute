"""Flask app: serves the page and the JSON API that runs the Python algorithms."""
from flask import Flask, jsonify, render_template, request
from algorithms.bfs import bfs
from algorithms.dijkstra import dijkstra
from network.network_graph import get_graph, get_network_json

app = Flask(__name__)


def read_endpoints():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValueError("Request body must be JSON with 'source' and 'destination'")
    return data.get("source"), data.get("destination")


def error(message, status):
    return jsonify({"error": message}), status


def unreachable_message(result):
    return f"No route exists between the selected nodes ({result['algorithm']})."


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
        source, destination = read_endpoints()
        result = algorithm(get_graph(), source, destination)
    except ValueError as problem:
        return error(str(problem), 400)
    if not result["found"]:
        return error(unreachable_message(result), 404)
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
        source, destination = read_endpoints()
        graph = get_graph()
        bfs_result = bfs(graph, source, destination)
        dijkstra_result = dijkstra(graph, source, destination)
    except ValueError as problem:
        return error(str(problem), 400)
    if not bfs_result["found"]:
        return error(unreachable_message(bfs_result), 404)
    return jsonify({"bfs": bfs_result, "dijkstra": dijkstra_result,
                    "conclusion": make_conclusion(bfs_result, dijkstra_result)})


if __name__ == "__main__":
    app.run(debug=True)
