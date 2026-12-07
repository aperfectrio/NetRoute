import unittest
from app import app


def custom_network(source="PC_A", destination="PC_B"):
    return {
        "nodes": [
            {"id": "PC_A", "type": "pc", "label": "PC A"},
            {"id": "R1", "type": "router", "label": "Router 1"},
            {"id": "PC_B", "type": "pc", "label": "PC B"},
            {"id": "PC_C", "type": "pc", "label": "Isolated PC"},
        ],
        "edges": [
            {"source": "PC_A", "target": "PC_B", "weight": 10},
            {"source": "PC_A", "target": "R1", "weight": 1},
            {"source": "R1", "target": "PC_B", "weight": 1},
        ],
        "source": source,
        "destination": destination,
    }


class TestAPI(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def post(self, url, source="A", destination="B"):
        return self.client.post(url, json={"source": source, "destination": destination})

    def test_network(self):
        data = self.client.get("/api/network").get_json()
        self.assertEqual(len(data["nodes"]), 8)
        self.assertEqual(len(data["edges"]), 10)

    def test_bfs_and_dijkstra(self):
        self.assertEqual(self.post("/api/bfs").get_json()["hops"], 3)
        self.assertEqual(self.post("/api/dijkstra").get_json()["total_cost"], 8)

    def test_compare_uses_real_results(self):
        data = self.post("/api/compare").get_json()
        self.assertIn("fewer hops", data["conclusion"])
        self.assertIn("lower total link cost", data["conclusion"])

    def test_reverse_direction(self):
        self.assertEqual(self.post("/api/dijkstra", "B", "A").get_json()["path"][0], "B")

    def test_errors(self):
        self.assertEqual(self.post("/api/bfs", "Z", "B").status_code, 400)
        self.assertEqual(self.post("/api/dijkstra", "A", "Z").status_code, 400)
        bad = self.client.post("/api/compare", data="nope", content_type="text/plain")
        self.assertEqual(bad.status_code, 400)

    def test_custom_graph_is_passed_to_both_algorithms(self):
        data = custom_network()
        bfs_result = self.client.post("/api/bfs", json=data).get_json()
        dijkstra_result = self.client.post("/api/dijkstra", json=data).get_json()
        self.assertEqual(bfs_result["path"], ["PC_A", "PC_B"])
        self.assertEqual((bfs_result["hops"], bfs_result["total_cost"]), (1, 10))
        self.assertEqual(dijkstra_result["path"], ["PC_A", "R1", "PC_B"])
        self.assertEqual((dijkstra_result["hops"], dijkstra_result["total_cost"]), (2, 2))
        self.assertEqual(dijkstra_result["statistics"], {
            "vertices": 4, "edges": 3, "computers": 3, "routers": 1
        })

    def test_compare_uses_the_submitted_graph(self):
        response = self.client.post("/api/compare", json=custom_network())
        data = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data["bfs"]["path"], ["PC_A", "PC_B"])
        self.assertEqual(data["dijkstra"]["path"], ["PC_A", "R1", "PC_B"])
        self.assertEqual(data["statistics"]["vertices"], 4)

    def test_custom_graph_validation(self):
        invalid_requests = [
            {**custom_network(), "source": None},
            {**custom_network(), "destination": None},
            custom_network("PC_A", "PC_A"),
            custom_network("R1", "PC_B"),
            {**custom_network(), "nodes": [{"id": "PC_A", "type": "pc"}]},
            {
                **custom_network(),
                "edges": [{"source": "PC_A", "target": "R1", "weight": -1}],
            },
            {
                **custom_network(),
                "edges": [
                    {"source": "PC_A", "target": "R1", "weight": 1},
                    {"source": "R1", "target": "PC_A", "weight": 2},
                ],
            },
        ]
        for data in invalid_requests:
            with self.subTest(data=data):
                self.assertEqual(self.client.post("/api/bfs", json=data).status_code, 400)

    def test_custom_disconnected_graph_returns_clear_not_found_error(self):
        data = custom_network()
        data["edges"] = []
        response = self.client.post("/api/dijkstra", json=data)
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.get_json()["error"], "No path exists between the selected computers.")

    def test_custom_zero_weight_edges_are_supported(self):
        data = custom_network()
        data["edges"] = [
            {"source": "PC_A", "target": "R1", "weight": 0},
            {"source": "R1", "target": "PC_B", "weight": 0},
        ]
        result = self.client.post("/api/dijkstra", json=data).get_json()
        self.assertEqual(result["path"], ["PC_A", "R1", "PC_B"])
        self.assertEqual(result["total_cost"], 0)

    def test_custom_request_requires_nodes_and_edges_together(self):
        response = self.client.post("/api/bfs", json={
            "nodes": custom_network()["nodes"], "source": "PC_A", "destination": "PC_B"
        })
        self.assertEqual(response.status_code, 400)
