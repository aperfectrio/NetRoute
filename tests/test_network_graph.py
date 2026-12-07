import unittest

from network.network_graph import build_graph, validate_graph


NODES = [
    {"id": "PC_A", "type": "pc", "label": "PC A"},
    {"id": "R1", "type": "router", "label": "Router 1"},
    {"id": "PC_B", "type": "pc", "label": "PC B"},
    {"id": "PC_C", "type": "pc", "label": "Isolated PC"},
]


class TestBuildGraph(unittest.TestCase):
    def test_builds_undirected_adjacency_and_keeps_isolated_nodes(self):
        graph = build_graph(NODES, [
            {"source": "PC_A", "target": "R1", "weight": 0},
            {"source": "R1", "target": "PC_B", "weight": 2.5},
        ])
        self.assertEqual(graph["PC_A"], {"R1": 0})
        self.assertEqual(graph["R1"], {"PC_A": 0, "PC_B": 2.5})
        self.assertEqual(graph["PC_B"], {"R1": 2.5})
        self.assertEqual(graph["PC_C"], {})
        validate_graph(graph)

    def test_accepts_an_empty_graph_for_a_blank_canvas(self):
        self.assertEqual(build_graph([], []), {})

    def test_rejects_malformed_nodes(self):
        for nodes in (
            "not a list",
            [{"id": "PC_A", "type": "pc"}, {"id": "PC_A", "type": "router"}],
            [{"id": "", "type": "pc"}],
            [{"id": "PC_A", "type": []}],
            [{"id": "PC_A", "type": "switch"}],
            [{"id": "PC_A", "type": "pc", "label": ""}],
        ):
            with self.subTest(nodes=nodes), self.assertRaises(ValueError):
                build_graph(nodes, [])

    def test_rejects_invalid_edges(self):
        invalid_edges = (
            [{"source": "PC_A", "target": "PC_A", "weight": 1}],
            [{"source": "PC_A", "target": "missing", "weight": 1}],
            [{"source": "PC_A", "target": "R1", "weight": -1}],
            [{"source": "PC_A", "target": "R1", "weight": True}],
            [{"source": "PC_A", "target": "R1", "weight": "2"}],
            [{"source": "PC_A", "target": "R1", "weight": float("nan")}],
            [{"source": "PC_A", "target": "R1", "weight": float("inf")}],
            [{"source": "PC_A", "target": "R1", "weight": 10 ** 400}],
            [
                {"source": "PC_A", "target": "R1", "weight": 1},
                {"source": "R1", "target": "PC_A", "weight": 2},
            ],
        )
        for edges in invalid_edges:
            with self.subTest(edges=edges), self.assertRaises(ValueError):
                build_graph(NODES, edges)

    def test_rejects_non_list_edges(self):
        with self.assertRaises(ValueError):
            build_graph(NODES, {})

    def test_validate_graph_rejects_non_symmetric_and_non_finite_weights(self):
        with self.assertRaises(ValueError):
            validate_graph({"A": {"B": 1}, "B": {}})
        with self.assertRaises(ValueError):
            validate_graph({"A": {"B": float("nan")}, "B": {"A": float("nan")}})


if __name__ == "__main__":
    unittest.main()
