import unittest
from algorithms.bfs import bfs
from network.network_graph import NETWORK

# Fewest hops is A-C-D (2 hops) even though A-B-D is cheaper.
GRAPH = {"A": {"B": 1, "C": 9}, "B": {"A": 1, "D": 1, "E": 1},
         "C": {"A": 9, "D": 9}, "D": {"B": 1, "C": 9}, "E": {"B": 1}, "X": {}}


class TestBFS(unittest.TestCase):
    def test_finds_route(self):
        self.assertEqual(bfs(NETWORK, "A", "B")["path"][0], "A")
        self.assertEqual(bfs(NETWORK, "A", "B")["path"][-1], "B")

    def test_minimum_hops_ignores_cost(self):
        result = bfs(NETWORK, "A", "B")
        self.assertEqual(result["path"], ["A", "R1", "R4", "B"])
        self.assertEqual((result["hops"], result["total_cost"]), (3, 15))

    def test_source_equals_destination(self):
        result = bfs(GRAPH, "A", "A")
        self.assertEqual((result["path"], result["hops"], result["total_cost"]), (["A"], 0, 0))

    def test_unreachable(self):
        result = bfs(GRAPH, "A", "X")
        self.assertFalse(result["found"])
        self.assertEqual(result["path"], [])

    def test_no_repeated_visits(self):
        visited = bfs(NETWORK, "A", "B")["visited"]
        self.assertEqual(len(visited), len(set(visited)))

    def test_invalid_nodes(self):
        with self.assertRaises(ValueError):
            bfs(GRAPH, "Z", "A")
        with self.assertRaises(ValueError):
            bfs(GRAPH, "A", "Z")
