import unittest
from algorithms.dijkstra import dijkstra
from network.network_graph import NETWORK

GRAPH = {"A": {"B": 1, "C": 9}, "B": {"A": 1, "D": 1}, "C": {"A": 9, "D": 9},
         "D": {"B": 1, "C": 9}, "X": {}}


class TestDijkstra(unittest.TestCase):
    def test_minimum_cost_route(self):
        result = dijkstra(NETWORK, "A", "B")
        self.assertEqual(result["path"], ["A", "R2", "R3", "R5", "B"])
        self.assertEqual(result["total_cost"], 8)

    def test_cheaper_route_with_more_hops(self):
        result = dijkstra(NETWORK, "A", "B")
        self.assertEqual(result["hops"], 4)   # BFS needs only 3 hops but costs 15

    def test_simple_graph_cost(self):
        result = dijkstra(GRAPH, "A", "D")
        self.assertEqual((result["path"], result["total_cost"]), (["A", "B", "D"], 2))

    def test_source_equals_destination(self):
        result = dijkstra(GRAPH, "A", "A")
        self.assertEqual((result["path"], result["total_cost"]), (["A"], 0))

    def test_unreachable(self):
        self.assertFalse(dijkstra(GRAPH, "A", "X")["found"])

    def test_negative_weights_rejected(self):
        bad = {"A": {"B": -1}, "B": {"A": -1}}
        with self.assertRaises(ValueError):
            dijkstra(bad, "A", "B")

    def test_invalid_nodes(self):
        with self.assertRaises(ValueError):
            dijkstra(GRAPH, "A", "Z")
