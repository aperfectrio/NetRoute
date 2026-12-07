const $ = (id) => document.getElementById(id);
const state = {
  result: null,
  explorer: null,
  packet: null,
  routeReady: false,
  requesting: false,
  requestId: 0,
  compareId: 0,
  dirty: false,
  selected: null,
};

const chosenAlgorithm = () => document.querySelector("input[name=algorithm]:checked").value;
const speedMs = () => SPEEDS[$("speedSelect").value];
const fmtTime = (ms) => `${Number(ms).toFixed(4)} ms`;
const currentGraph = () => NetworkView.getNetworkData();
const pcNodes = (nodes) => nodes.filter((node) => node.type === "pc");
const nodeLabel = (id) => currentGraph().nodes.find((node) => node.id === id)?.label || id;
const routeText = (path) => path.map(nodeLabel).join(" → ");

function log(text) {
  const item = document.createElement("li");
  item.textContent = text;
  $("log").prepend(item);
  while ($("log").children.length > 30) $("log").lastChild.remove();
}

function showError(message) {
  $("errorBox").textContent = message;
  $("errorBox").classList.toggle("hidden", !message);
}

function fillSelect(select, options, placeholder, selectedValue) {
  select.replaceChildren(new Option(placeholder, ""));
  options.forEach((option) => select.add(new Option(option.label, option.id)));
  if (options.some((option) => option.id === selectedValue)) select.value = selectedValue;
}

function refreshEditorControls(sourceValue, destinationValue, autoSelect = false) {
  const graph = currentGraph();
  const computers = pcNodes(graph.nodes);
  const source = sourceValue === undefined ? $("sourceSelect").value : sourceValue;
  const destination = destinationValue === undefined ? $("destinationSelect").value : destinationValue;
  fillSelect($("sourceSelect"), computers, "Choose source PC", source);
  fillSelect($("destinationSelect"), computers, "Choose destination PC", destination);
  if (autoSelect && !$("sourceSelect").value && computers.length) $("sourceSelect").value = computers[0].id;
  if (autoSelect && !$("destinationSelect").value && computers.length > 1) {
    $("destinationSelect").value = computers.find((node) => node.id !== $("sourceSelect").value).id;
  }
  if ($("sourceSelect").value === $("destinationSelect").value) {
    $("destinationSelect").value = computers.find((node) => node.id !== $("sourceSelect").value)?.id || "";
  }

  const allNodes = graph.nodes.map((node) => ({ id: node.id, label: `${node.label} (${node.type})` }));
  fillSelect($("connectionFrom"), allNodes, "Choose first node", $("connectionFrom").value);
  fillSelect($("connectionTo"), allNodes, "Choose second node", $("connectionTo").value);
  if (!$("connectionFrom").value && allNodes.length) $("connectionFrom").value = allNodes[0].id;
  if (!$("connectionTo").value && allNodes.length > 1) $("connectionTo").value = allNodes[1].id;

  $("nodeCount").textContent = graph.nodes.length;
  $("edgeCount").textContent = graph.edges.length;
  $("pcCount").textContent = computers.length;
  $("routerCount").textContent = graph.nodes.length - computers.length;
  $("sourceStat").textContent = computers.find((node) => node.id === $("sourceSelect").value)?.label || "Not selected";
  $("destinationStat").textContent = computers.find((node) => node.id === $("destinationSelect").value)?.label || "Not selected";
  $("endpointHint").textContent = computers.length < 2
    ? "Add at least two PCs to choose route endpoints."
    : !$("sourceSelect").value || !$("destinationSelect").value
      ? "Choose both a source and destination PC to run an algorithm."
      : "Endpoints ready. Choose BFS or Dijkstra and find a route.";
  $("sourceSelect").disabled = computers.length === 0;
  $("destinationSelect").disabled = computers.length < 2;
  $("findBtn").disabled = computers.length < 2 || state.requesting;
  $("compareBtn").disabled = computers.length < 2 || state.requesting;
  NetworkView.reset($("sourceSelect").value, $("destinationSelect").value);
}

function setPacketControls(enabled) {
  $("sendBtn").disabled = !enabled;
  $("pktPauseBtn").disabled = !enabled;
  $("pktResumeBtn").disabled = !enabled;
  $("nextHopBtn").disabled = !enabled;
  $("pktResetBtn").disabled = !enabled;
}

function clearResultPanels() {
  $("routeResult").classList.add("hidden");
  $("comparison").classList.add("hidden");
  $("deliveryBox").classList.add("hidden");
  $("routePath").textContent = "";
  $("resultHops").textContent = "—";
  $("resultCost").textContent = "—";
  $("resultVisited").textContent = "—";
  $("resultTime").textContent = "—";
  $("explorationProgress").style.width = "0%";
  $("visitedCount").textContent = "0 visited";
  $("stepText").textContent = "Choose endpoints and an algorithm, then find a route.";
  $("packetLocation").textContent = "—";
  $("hopCounter").textContent = "0 / 0";
  $("packetProgress").style.width = "0%";
  $("deliveryStatus").textContent = "Not started";
  $("log").replaceChildren();
  setPacketControls(false);
  showError("");
}

function resetAll() {
  state.requestId += 1;
  state.compareId += 1;
  state.requesting = false;
  if (state.explorer) state.explorer.reset();
  if (state.packet) state.packet.reset();
  Object.assign(state, { result: null, explorer: null, packet: null, routeReady: false });
  clearResultPanels();
  NetworkView.reset($("sourceSelect").value, $("destinationSelect").value);
  $("findBtn").disabled = pcNodes(currentGraph().nodes).length < 2;
  $("compareBtn").disabled = pcNodes(currentGraph().nodes).length < 2;
}

function graphChanged(source, destination) {
  state.dirty = true;
  resetAll();
  refreshEditorControls(source, destination);
}

function selectedEndpoints() {
  const graph = currentGraph();
  const computers = pcNodes(graph.nodes);
  const source = $("sourceSelect").value;
  const destination = $("destinationSelect").value;
  if (computers.length < 2) throw new Error("Add at least two computers before finding a route.");
  if (!source || !destination) throw new Error("Choose both a source and a destination computer.");
  if (source === destination) throw new Error("Source and destination computers must be different.");
  return { graph, source, destination };
}

function handleSelection(selection) {
  state.selected = selection;
  const isNode = selection && selection.kind === "node";
  const isEdge = selection && selection.kind === "edge";
  $("selectionText").textContent = isNode
    ? `Selected ${selection.type}: ${selection.label}`
    : isEdge
      ? `Selected connection: ${nodeLabel(selection.source)} ↔ ${nodeLabel(selection.target)}`
      : "Select a node or connection to edit it.";
  $("nodeLabelInput").value = isNode ? selection.label : "";
  $("renameNodeBtn").disabled = !isNode;
  $("deleteSelectionBtn").disabled = !selection;
  $("updateEdgeBtn").disabled = !isEdge;
  if (isEdge) {
    $("connectionFrom").value = selection.source;
    $("connectionTo").value = selection.target;
    $("edgeWeight").value = selection.weight;
  }
}

function alphaLabel(index) {
  let label = "";
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) {
    label = String.fromCharCode(65 + ((value - 1) % 26)) + label;
  }
  return label;
}

function nextId(prefix, nodes) {
  let index = 1;
  while (nodes.some((node) => node.id === `${prefix}-${index}`)) index += 1;
  return `${prefix}-${index}`;
}

function nextNodeLabel(type, nodes) {
  let index = 0;
  let label = "";
  do {
    label = type === "pc" ? `PC ${alphaLabel(index++)}` : `R${++index}`;
  } while (nodes.some((node) => node.label === label));
  return label;
}

function addNode(type) {
  const graph = currentGraph();
  const source = $("sourceSelect").value;
  let destination = $("destinationSelect").value;
  const id = nextId(type, graph.nodes);
  const label = nextNodeLabel(type, graph.nodes);
  NetworkView.addNode(id, type, label);
  const nextSource = source || (type === "pc" ? id : "");
  if (!destination && type === "pc" && nextSource !== id) destination = id;
  graphChanged(nextSource, destination);
  log(`${label} added to the network.`);
}

function readWeight() {
  const raw = $("edgeWeight").value.trim();
  const weight = Number(raw);
  if (!raw || !Number.isFinite(weight) || weight < 0) {
    throw new Error("Enter a valid non-negative connection weight.");
  }
  return weight;
}

function addConnection() {
  const source = $("connectionFrom").value;
  const target = $("connectionTo").value;
  if (!source || !target) throw new Error("Choose both nodes for the connection.");
  if (source === target) throw new Error("A node cannot connect to itself.");
  if (NetworkView.hasEdge(source, target)) throw new Error("Those nodes are already connected.");
  const weight = readWeight();
  NetworkView.addEdge(source, target, weight);
  graphChanged($("sourceSelect").value, $("destinationSelect").value);
  log(`${nodeLabel(source)} connected to ${nodeLabel(target)} with weight ${weight}.`);
}

function updateSelectedWeight() {
  if (!state.selected || state.selected.kind !== "edge") return;
  const weight = readWeight();
  if (!NetworkView.updateSelectedEdgeWeight(weight)) throw new Error("Select a connection before updating its weight.");
  graphChanged($("sourceSelect").value, $("destinationSelect").value);
  log(`Connection weight updated to ${weight}.`);
}

function renameSelectedNode() {
  if (!state.selected || state.selected.kind !== "node") return;
  const label = $("nodeLabelInput").value.trim();
  if (!label) throw new Error("Enter a name for the selected node.");
  NetworkView.updateNodeLabel(state.selected.id, label);
  graphChanged($("sourceSelect").value, $("destinationSelect").value);
  NetworkView.updateNodeLabel(state.selected.id, label);
  handleSelection({ ...state.selected, label });
}

function deleteSelected() {
  if (!state.selected) return;
  const source = $("sourceSelect").value;
  const destination = $("destinationSelect").value;
  const removed = NetworkView.removeSelected();
  if (!removed) return;
  graphChanged(removed.kind === "node" && source === removed.id ? "" : source,
    removed.kind === "node" && destination === removed.id ? "" : destination);
  log(`${removed.kind === "node" ? "Node" : "Connection"} deleted.`);
}

function clearNetwork() {
  if (!window.confirm("Clear all nodes and connections from this network?")) return;
  NetworkView.replace({ nodes: [], edges: [] });
  graphChanged("", "");
  log("Network cleared. Add computers and routers to build a new topology.");
}

async function loadExample() {
  if (state.dirty && !window.confirm("Replace your current network with the example network?")) return;
  try {
    const example = await AlgorithmAPI.getNetwork();
    NetworkView.replace(example);
    state.dirty = false;
    const computers = pcNodes(example.nodes);
    resetAll();
    refreshEditorControls(computers[0]?.id || "", computers[1]?.id || "", true);
    log("Example network loaded. You can edit it like any other network.");
  } catch (error) {
    showError(error.message);
  }
}

function updateEndpointSelection(changed) {
  if ($("sourceSelect").value && $("sourceSelect").value === $("destinationSelect").value) {
    const other = pcNodes(currentGraph().nodes).find((node) => node.id !== $("sourceSelect").value);
    if (changed === "source") $("destinationSelect").value = other ? other.id : "";
    else $("sourceSelect").value = other ? other.id : "";
  }
  resetAll();
  refreshEditorControls($("sourceSelect").value, $("destinationSelect").value);
}

function validateAndReset() {
  try {
    selectedEndpoints();
    resetAll();
  } catch (error) {
    showError(error.message);
  }
}

async function prepareExploration() {
  let selection;
  try {
    selection = selectedEndpoints();
  } catch (error) {
    showError(error.message);
    return;
  }
  resetAll();
  const requestId = ++state.requestId;
  state.requesting = true;
  $("findBtn").disabled = true;
  $("compareBtn").disabled = true;
  const algorithmName = chosenAlgorithm() === "bfs" ? "BFS" : "Dijkstra";
  $("stepText").textContent = `Running ${algorithmName} on the current network…`;
  try {
    const result = await AlgorithmAPI.run(chosenAlgorithm(), selection.graph, selection.source, selection.destination);
    if (requestId !== state.requestId) return;
    state.requesting = false;
    state.result = result;
    state.explorer = new StepPlayer(result.steps,
      (step, index, done) => {
        NetworkView.applyStep(step);
        const visited = result.steps.slice(0, index + 1).filter((item) => item.action === "visit").length;
        $("visitedCount").textContent = `${visited} visited`;
        $("explorationProgress").style.width = `${((index + 1) / result.steps.length) * 100}%`;
        const description = describeStep(step, algorithmName, nodeLabel);
        $("stepText").textContent = description;
        log(description);
        done();
      },
      finishExploration,
      () => speedMs() * 0.6
    );
    $("findBtn").disabled = false;
    $("compareBtn").disabled = false;
    state.explorer.start();
  } catch (error) {
    if (requestId !== state.requestId) return;
    state.requesting = false;
    $("findBtn").disabled = false;
    $("compareBtn").disabled = false;
    showError(error.message);
    $("stepText").textContent = "Route search could not be completed.";
  }
}

function finishExploration() {
  const result = state.result;
  if (!result) return;
  NetworkView.showRoute(result.path);
  state.routeReady = true;
  $("resultAlgorithm").textContent = `${result.algorithm} result`;
  $("resultStatus").textContent = "ROUTE FOUND";
  $("routePath").textContent = routeText(result.path);
  $("resultHops").textContent = result.hops;
  $("resultCost").textContent = result.total_cost;
  $("resultVisited").textContent = result.visited.length;
  $("resultTime").textContent = fmtTime(result.execution_time);
  $("routeResult").classList.remove("hidden");
  $("stepText").textContent = "Exploration complete. Start a simulated packet transmission along this route.";
  setPacketControls(true);
}

function findRoute() {
  prepareExploration();
}

function restartExploration() {
  if (!state.explorer) {
    prepareExploration();
    return;
  }
  if (state.packet) state.packet.reset();
  state.packet = null;
  state.routeReady = false;
  setPacketControls(false);
  $("deliveryBox").classList.add("hidden");
  $("packetLocation").textContent = "—";
  $("hopCounter").textContent = "0 / 0";
  $("packetProgress").style.width = "0%";
  $("deliveryStatus").textContent = "Not started";
  NetworkView.reset($("sourceSelect").value, $("destinationSelect").value);
  state.explorer.start();
}

function startPacket(autoPlay) {
  if (!state.routeReady || !state.result) return;
  resetPacket();
  const path = state.result.path;
  const hops = buildHops(path);
  const graph = currentGraph();
  const weights = new Map(graph.edges.map((edge) => [`${edge.source}\u0000${edge.target}`, edge.weight]));
  const reverseWeights = new Map(graph.edges.map((edge) => [`${edge.target}\u0000${edge.source}`, edge.weight]));
  $("hopCounter").textContent = `0 / ${hops.length}`;
  $("packetLocation").textContent = nodeLabel(path[0]);
  $("deliveryStatus").textContent = "In transit";
  NetworkView.placePacket(path[0]);
  state.packet = new StepPlayer(hops, (hop, index, done) => {
    const weight = weights.get(`${hop.from}\u0000${hop.to}`) ?? reverseWeights.get(`${hop.from}\u0000${hop.to}`);
    log(index === 0
      ? `${nodeLabel(hop.from)} sent the packet to ${nodeLabel(hop.to)} (link weight ${weight}).`
      : `${nodeLabel(hop.from)} forwarded the packet to ${nodeLabel(hop.to)} (link weight ${weight}).`);
    NetworkView.movePacket(hop.from, hop.to, speedMs(), () => {
      NetworkView.flashEdge(hop.from, hop.to);
      $("hopCounter").textContent = `${index + 1} / ${hops.length}`;
      $("packetLocation").textContent = nodeLabel(hop.to);
      $("packetProgress").style.width = `${((index + 1) / hops.length) * 100}%`;
      setTimeout(done, speedMs() * 0.2);
    });
  }, deliverPacket, () => 100);
  if (autoPlay) state.packet.resume();
}

function deliverPacket() {
  if (!state.result) return;
  const destination = state.result.path[state.result.path.length - 1];
  NetworkView.markDelivered(destination);
  $("packetLocation").textContent = nodeLabel(destination);
  $("deliveryStatus").textContent = "Delivered";
  $("deliveryBox").textContent = `Packet delivered to ${nodeLabel(destination)} after ${state.result.hops} hop(s).`;
  $("deliveryBox").classList.remove("hidden");
  log(`Simulated packet delivered to ${nodeLabel(destination)}.`);
}

function resetPacket() {
  if (state.packet) state.packet.reset();
  state.packet = null;
  if (state.routeReady && state.result) {
    NetworkView.reset($("sourceSelect").value, $("destinationSelect").value);
    NetworkView.showRoute(state.result.path);
  }
  $("deliveryBox").classList.add("hidden");
  $("hopCounter").textContent = `0 / ${state.result ? state.result.hops : 0}`;
  $("packetLocation").textContent = "—";
  $("packetProgress").style.width = "0%";
  $("deliveryStatus").textContent = "Not started";
}

function appendComparisonRows(bfsResult, dijkstraResult) {
  const rows = [
    ["Selected route", (result) => routeText(result.path)],
    ["Hop count", (result) => result.hops],
    ["Total link cost", (result) => result.total_cost],
    ["Visited nodes", (result) => result.visited.length],
    ["Execution time", (result) => fmtTime(result.execution_time)]
  ];
  const body = $("compareTable").querySelector("tbody");
  const elements = rows.map(([name, value]) => {
    const row = document.createElement("tr");
    [name, value(bfsResult), value(dijkstraResult)].forEach((text) => {
      const cell = document.createElement("td");
      cell.textContent = text;
      row.append(cell);
    });
    return row;
  });
  body.replaceChildren(...elements);
}

async function compareAlgorithms() {
  let selection;
  try {
    selection = selectedEndpoints();
  } catch (error) {
    showError(error.message);
    return;
  }
  showError("");
  const compareId = ++state.compareId;
  $("compareBtn").disabled = true;
  try {
    const data = await AlgorithmAPI.compare(selection.graph, selection.source, selection.destination);
    if (compareId !== state.compareId) return;
    appendComparisonRows(data.bfs, data.dijkstra);
    $("conclusion").textContent = data.conclusion;
    $("comparison").classList.remove("hidden");
    $("comparison").scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    if (compareId !== state.compareId) return;
    showError(error.message);
  } finally {
    if (compareId === state.compareId) $("compareBtn").disabled = pcNodes(currentGraph().nodes).length < 2;
  }
}

function bindControls() {
  $("addPcBtn").onclick = () => addNode("pc");
  $("addRouterBtn").onclick = () => addNode("router");
  $("connectBtn").onclick = () => {
    try { addConnection(); } catch (error) { showError(error.message); }
  };
  $("updateEdgeBtn").onclick = () => {
    try { updateSelectedWeight(); } catch (error) { showError(error.message); }
  };
  $("renameNodeBtn").onclick = () => {
    try { renameSelectedNode(); } catch (error) { showError(error.message); }
  };
  $("deleteSelectionBtn").onclick = deleteSelected;
  $("clearNetworkBtn").onclick = clearNetwork;
  $("loadExampleBtn").onclick = loadExample;
  $("findBtn").onclick = findRoute;
  $("compareBtn").onclick = compareAlgorithms;
  $("startBtn").onclick = restartExploration;
  $("pauseBtn").onclick = () => state.explorer && state.explorer.pause();
  $("resumeBtn").onclick = () => state.explorer && state.explorer.resume();
  $("nextStepBtn").onclick = async () => {
    if (!state.explorer) await prepareExploration();
    if (state.explorer) state.explorer.next();
  };
  $("resetBtn").onclick = resetAll;
  $("sendBtn").onclick = () => startPacket(true);
  $("pktPauseBtn").onclick = () => state.packet && state.packet.pause();
  $("pktResumeBtn").onclick = () => state.packet && state.packet.resume();
  $("nextHopBtn").onclick = () => {
    if (!state.packet) startPacket(false);
    if (state.packet) state.packet.next();
  };
  $("pktResetBtn").onclick = resetPacket;
  $("sourceSelect").onchange = () => updateEndpointSelection("source");
  $("destinationSelect").onchange = () => updateEndpointSelection("destination");
  document.querySelectorAll("input[name=algorithm]").forEach((radio) => {
    radio.onchange = validateAndReset;
  });
}

async function init() {
  try {
    const network = await AlgorithmAPI.getNetwork();
    NetworkView.init($("cy"), network, handleSelection, () => { state.dirty = true; });
    bindControls();
    const computers = pcNodes(network.nodes);
    refreshEditorControls(computers[0]?.id || "", computers[1]?.id || "", true);
    $("statusDot").className = "dot ok";
    $("statusText").textContent = "Editor ready";
    clearResultPanels();
  } catch (error) {
    $("statusDot").className = "dot bad";
    $("statusText").textContent = "Cannot reach the Flask backend";
    showError(error.message);
  }
}

document.addEventListener("DOMContentLoaded", init);
