import unittest
from app import app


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
