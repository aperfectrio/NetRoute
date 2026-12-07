"""Breadth-First Search: fewest hops. Link costs are ignored when choosing the route."""
import time
from data_structures.queue import Queue
from algorithms.common import check_inputs, reconstruct_path, build_result


def bfs(graph, source, destination):
    start_time = time.perf_counter()
    check_inputs(graph, source, destination)

    queue = Queue()
    queue.enqueue(source)
    parent = {source: None}   # also acts as the "discovered" set
    visited, steps = [], []

    while not queue.is_empty():
        node = queue.dequeue()
        visited.append(node)
        steps.append({"node": node, "action": "visit"})
        if node == destination:
            break
        for neighbor in sorted(graph[node]):       # sorted = predictable order
            if neighbor not in parent:             # never discover a node twice
                parent[neighbor] = node
                queue.enqueue(neighbor)
                steps.append({"node": neighbor, "action": "discover", "from": node})

    path = reconstruct_path(parent, source, destination) if destination in visited else []
    return build_result("BFS", graph, path, visited, steps, start_time)
