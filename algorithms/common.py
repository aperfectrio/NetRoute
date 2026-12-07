"""Helpers shared by BFS and Dijkstra, so the logic is not duplicated."""
import time


def check_inputs(graph, source, destination):
    if source not in graph:
        raise ValueError(f"Invalid source node: {source!r}")
    if destination not in graph:
        raise ValueError(f"Invalid destination node: {destination!r}")


def reconstruct_path(parent, source, destination):
    """Walk backwards from destination to source using the parent map."""
    path = []
    node = destination
    while node is not None:
        path.append(node)
        node = parent.get(node)
    path.reverse()
    return path if path[0] == source else []


def path_cost(graph, path):
    """Sum of link costs along a path (BFS ignores costs, but we still report them)."""
    return sum(graph[path[i]][path[i + 1]] for i in range(len(path) - 1))


def build_result(name, graph, path, visited, steps, start_time):
    """Both algorithms return exactly this format. execution_time is in milliseconds."""
    found = len(path) > 0
    return {
        "algorithm": name,
        "found": found,
        "path": path,
        "hops": len(path) - 1 if found else None,
        "total_cost": path_cost(graph, path) if found else None,
        "visited": visited,
        "steps": steps,
        "execution_time": (time.perf_counter() - start_time) * 1000,
    }
