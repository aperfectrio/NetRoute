"""Dijkstra's algorithm: lowest total link cost (non-negative costs only)."""
import time
from data_structures.priority_queue import PriorityQueue
from algorithms.common import check_inputs, reconstruct_path, build_result


def check_no_negative_costs(graph):
    for node, neighbors in graph.items():
        for neighbor, cost in neighbors.items():
            if cost < 0:
                raise ValueError(f"Dijkstra needs non-negative costs: {node}-{neighbor} = {cost}")


def dijkstra(graph, source, destination):
    start_time = time.perf_counter()
    check_inputs(graph, source, destination)
    check_no_negative_costs(graph)

    distance = {node: float("inf") for node in graph}   # best known cost so far
    distance[source] = 0
    parent = {source: None}
    queue = PriorityQueue()
    queue.push(source, 0)
    visited, steps = [], []

    while not queue.is_empty():
        node, node_distance = queue.pop()
        if node in visited:            # outdated queue entry, skip it
            continue
        visited.append(node)
        steps.append({"node": node, "action": "visit", "distance": node_distance})
        if node == destination:
            break
        for neighbor in sorted(graph[node]):
            new_distance = node_distance + graph[node][neighbor]
            if neighbor not in visited and new_distance < distance[neighbor]:
                distance[neighbor] = new_distance      # found a cheaper way
                parent[neighbor] = node
                queue.push(neighbor, new_distance)
                steps.append({"node": neighbor, "action": "update", "from": node,
                              "distance": new_distance})

    path = reconstruct_path(parent, source, destination) if destination in visited else []
    return build_result("Dijkstra", graph, path, visited, steps, start_time)
