# NetRoute

NetRoute is an interactive network builder and routing simulator. Create computers and routers, connect them with weighted undirected links, and run the existing BFS or Dijkstra implementation on the graph currently shown on the canvas. Exploration and packet transmission are visual simulations; no real network packets are sent.

## Features

- Add, rename, drag, and delete computer and router nodes.
- Create, edit, and delete weighted connections. Zero-cost links are supported; negative, duplicate, and self-connections are rejected.
- Choose any two computers as the source and destination.
- Watch actual BFS or Dijkstra exploration steps and highlight the calculated route.
- Compare both algorithms on the same graph with their measured results.
- Simulate a packet hop by hop with pause, resume, next-hop, reset, and speed controls.
- Track the live number of nodes, connections, computers, and routers.
- Start with the editable example network or clear it and build a new network.

The browser graph uses Cytoscape.js from cdnjs, so an internet connection is required to load the visualization library.

## Requirements

- Python 3.9 or newer
- Node.js, only for the JavaScript animation tests
- Internet access in the browser for Cytoscape.js

## Setup

Clone the repository and enter the project folder:

```shell
git clone https://github.com/aperfectrio/NetRoute.git
cd NetRoute
```

Create and activate a virtual environment, then install the Flask dependency:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

On Windows Command Prompt, activate the environment with:

```bat
.venv\Scripts\activate.bat
```

On macOS or Linux:

```shell
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

## Run

From the project directory, with the virtual environment active:

```shell
python app.py
```

Open <http://127.0.0.1:5000> in your browser. Stop the Flask server with Ctrl+C in the terminal.

## Use the network builder

1. The editable example network loads when the app opens. Choose **Clear network** to start with a blank canvas; confirm the prompt.
2. Use **Add PC** and **Add router** to create nodes. Click a node to select and rename or delete it. Drag nodes to rearrange the canvas.
3. Choose two different nodes, enter a non-negative weight, and select **Add connection**. Select a connection on the canvas to edit its weight or delete it.
4. Choose two different PCs as the source and destination, then select BFS or Dijkstra and choose **Find route**.
5. Use the exploration controls to replay, pause, resume, step through, or reset the algorithm animation. Once exploration finishes, start a simulated packet transmission along that route.
6. Choose **Compare both** to see BFS and Dijkstra results for the same graph and endpoints.
7. Use **Load example** to restore the sample topology. If the current graph has been edited, the app asks before replacing it.

Graphs are held in the current browser session and are not saved to a database. Reloading the page starts again with the example network.

## API

`GET /api/network` returns the editable example network. The algorithm endpoints accept the current graph and endpoints as JSON:

```json
{
  "nodes": [
    {"id": "pc-1", "label": "PC A", "type": "pc"},
    {"id": "router-1", "label": "R1", "type": "router"},
    {"id": "pc-2", "label": "PC B", "type": "pc"}
  ],
  "edges": [
    {"source": "pc-1", "target": "router-1", "weight": 4},
    {"source": "router-1", "target": "pc-2", "weight": 2}
  ],
  "source": "pc-1",
  "destination": "pc-2"
}
```

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/network` | Get the example network |
| `POST` | `/api/bfs` | Run BFS on the submitted graph |
| `POST` | `/api/dijkstra` | Run Dijkstra on the submitted graph |
| `POST` | `/api/compare` | Run both algorithms on the submitted graph |

The graph is validated and converted into an undirected adjacency list for the existing algorithm functions. Successful results include the path, hop count, total link cost, visited nodes, real exploration steps, execution time, and graph statistics. Invalid graphs return a JSON error; a disconnected destination returns HTTP 404 with `No path exists between the selected computers.` The original endpoint-only API requests remain supported against the example graph.

## Algorithms and data structures

- **BFS** uses the custom `Queue` and finds a route with the fewest edges; link weights do not affect route selection. Time complexity: `O(V + E)`.
- **Dijkstra** uses the custom `PriorityQueue`, backed by the project's `MinHeap`, and finds a route with the lowest total cost. Edge weights must be non-negative. Time complexity: `O((V + E) log V)`.

The example's A-to-B routes illustrate the different objectives: BFS chooses `A → R1 → R4 → B` (3 hops, cost 15), while Dijkstra chooses `A → R2 → R3 → R5 → B` (4 hops, cost 8). Neither algorithm is universally better. Timings on small graphs are informational measurements, not general performance claims.

## Tests

Run the Python tests:

```shell
python -m unittest discover -s tests -v
```

Run the JavaScript animation tests (requires Node.js):

```shell
node tests/test_animation.js
```

## Project structure

```text
netroute/
├── algorithms/       # Existing BFS, Dijkstra, and shared helpers
├── data_structures/  # Existing Queue, MinHeap, and PriorityQueue
├── network/          # Example topology, validation, and graph builder
├── static/
│   ├── css/          # Responsive dashboard styling
│   └── js/           # Cytoscape graph editor, API client, and animations
├── templates/        # Flask-rendered application page
├── tests/            # Python backend and JavaScript animation tests
├── app.py            # Flask application and JSON API
├── requirements.txt
└── README.md
```

## Team

Team member names and responsibilities will be added later.
