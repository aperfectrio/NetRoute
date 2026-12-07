# NetRoute

NetRoute is an interactive network-routing visualizer. It models a small network as an undirected, weighted graph, runs Breadth-First Search (BFS) or Dijkstra's algorithm in Python, and animates the search and a simulated data packet in the browser. It is a visualization only; it does not send real network packets.

## Features

- View the predefined network of PCs and routers as an interactive graph.
- Find a route by fewest hops with BFS or by lowest total link cost with Dijkstra.
- Step through algorithm exploration, or start, pause, resume, and reset playback.
- Animate a packet along the selected route with controls for playback, next hop, reset, and speed.
- Compare BFS and Dijkstra results for the same endpoints.
- Use the Flask JSON API directly.

The graph is drawn with Cytoscape.js loaded from cdnjs, so the browser needs internet access to display it.

## Requirements

- Python 3.9 or newer
- Node.js, only if you want to run the JavaScript animation tests
- Internet access in the browser for the Cytoscape.js CDN script

## Setup

Clone the repository and enter its folder:

```shell
git clone https://github.com/aperfectrio/netroute.git
cd netroute
```

Create and activate a virtual environment, then install the Python dependency:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

On Windows Command Prompt, activate with:

```bat
.venv\Scripts\activate.bat
```

On macOS or Linux, use:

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

Open <http://127.0.0.1:5000> in your browser. Stop the local server with Ctrl+C in the terminal.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/network` | Get graph nodes, edges, and adjacency data |
| `POST` | `/api/bfs` | Find a fewest-hop route |
| `POST` | `/api/dijkstra` | Find a minimum-cost route |
| `POST` | `/api/compare` | Return both algorithm results and a comparison |

The POST endpoints expect JSON containing `source` and `destination`, for example:

```json
{
  "source": "A",
  "destination": "B"
}
```

Algorithm results include the selected path, hop count, total link cost, visited nodes, exploration steps, and execution time. Invalid requests return a JSON error.

## Algorithms

- **BFS** uses the project's queue implementation and finds a route with the fewest edges; it ignores link costs. Its time complexity is `O(V + E)`.
- **Dijkstra** uses the priority queue backed by the min-heap implementation and finds a route with the lowest total cost. Link costs must be non-negative. Its time complexity is `O((V + E) log V)`.

For the default route from A to B, BFS returns `A → R1 → R4 → B` (3 hops, cost 15), while Dijkstra returns `A → R2 → R3 → R5 → B` (4 hops, cost 8). They optimize different objectives.

## Tests

Run the Python unit tests:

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
├── algorithms/       # BFS, Dijkstra, and shared algorithm helpers
├── data_structures/  # Queue, min-heap, and priority queue
├── network/          # Predefined graph and graph validation
├── static/
│   ├── css/          # Dashboard styling
│   └── js/           # Graph view, API client, and animations
├── templates/        # Flask-rendered HTML page
├── tests/            # Python and JavaScript tests
├── app.py            # Flask application and JSON API
├── requirements.txt
└── README.md
```
