// algorithm.js - talks to the Flask API and plays the exploration steps.

const AlgorithmAPI = {
  async request(url, body) {
    const response = await fetch(url, body
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  },
  getNetwork() { return this.request("/api/network"); },
  run(algorithm, graph, source, destination) {
    return this.request("/api/" + algorithm, { ...graph, source, destination });
  },
  compare(graph, source, destination) {
    return this.request("/api/compare", { ...graph, source, destination });
  },
};

// Human-readable sentence for one algorithm event (same event format for BFS and Dijkstra).
function describeStep(step, algorithmName, labelOf) {
  const node = labelOf(step.node);
  if (step.action === "visit") {
    return algorithmName === "BFS" ? `Visit ${node} (taken from the front of the queue)`
                                   : `Visit ${node} (lowest known cost so far: ${step.distance})`;
  }
  if (step.action === "discover") return `${node} discovered from ${labelOf(step.from)} and added to the queue`;
  return `${node}: cost updated to ${step.distance} via ${labelOf(step.from)}`;   // Dijkstra "update"
}

// Show one event on the graph.
function applyStep(step) {
  if (step.action === "visit") NetworkView.visit(step.node);
  else NetworkView.flashEdge(step.from, step.node);
}

if (typeof module !== "undefined") module.exports = { describeStep };
