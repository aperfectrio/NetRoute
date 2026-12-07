// main.js - connects the buttons to the network view, API and animations.
const $ = (id) => document.getElementById(id);
const state = { network: null, result: null, explorer: null, packet: null, routeReady: false };

const labelOf = (id) => state.network.nodes.find((n) => n.id === id).label;
const routeText = (path) => path.map(labelOf).join(" → ");
const chosenAlgorithm = () => document.querySelector("input[name=algorithm]:checked").value;
const speedMs = () => SPEEDS[$("speedSelect").value];
const fmtTime = (ms) => ms.toFixed(4) + " ms";

function log(text) {
  const item = document.createElement("li");
  item.textContent = text;
  $("log").prepend(item);
  while ($("log").children.length > 30) $("log").lastChild.remove();
}
function showError(message) { $("errorBox").textContent = message; $("errorBox").classList.toggle("hidden", !message); }

// ---------- Setup ----------
async function init() {
  try {
    state.network = await AlgorithmAPI.getNetwork();
    NetworkView.init($("cy"), state.network);
    state.network.nodes.filter((n) => n.type === "pc").forEach((n) => {
      $("sourceSelect").add(new Option(n.label, n.id));
      $("destinationSelect").add(new Option(n.label, n.id));
    });
    $("destinationSelect").value = "B";
    $("statusDot").className = "dot ok"; $("statusText").textContent = "Network Simulation Ready";
    bindControls(); resetAll();
  } catch (error) {
    $("statusDot").className = "dot bad"; $("statusText").textContent = "Cannot reach the Flask backend";
  }
}

function bindControls() {
  $("findBtn").onclick = findRoute;
  $("compareBtn").onclick = compareAlgorithms;
  $("startBtn").onclick = () => (state.explorer ? state.explorer.start() : findRoute());
  $("pauseBtn").onclick = () => state.explorer && state.explorer.pause();
  $("resumeBtn").onclick = () => state.explorer && state.explorer.resume();
  $("nextStepBtn").onclick = async () => { if (!state.explorer) await prepareExploration(); state.explorer && state.explorer.next(); };
  $("resetBtn").onclick = resetAll;
  $("sendBtn").onclick = () => startPacket(true);
  $("pktPauseBtn").onclick = () => state.packet && state.packet.pause();
  $("pktResumeBtn").onclick = () => state.packet && state.packet.resume();
  $("nextHopBtn").onclick = () => { if (!state.packet) startPacket(false); state.packet && state.packet.next(); };
  $("pktResetBtn").onclick = resetPacket;
  ["sourceSelect", "destinationSelect"].forEach((id) => ($(id).onchange = resetAll));
  document.querySelectorAll("input[name=algorithm]").forEach((r) => (r.onchange = resetAll));
}

function resetAll() {
  if (state.explorer) state.explorer.reset();
  if (state.packet) state.packet.reset();
  Object.assign(state, { result: null, explorer: null, packet: null, routeReady: false });
  NetworkView.reset($("sourceSelect").value, $("destinationSelect").value);
  $("routeResult").classList.add("hidden"); $("deliveryBox").classList.add("hidden"); $("sendBtn").disabled = true;
  $("hopCounter").textContent = "0 / 0"; $("packetLocation").textContent = "–";
  $("stepText").textContent = "Pick the endpoints and an algorithm, then click Find Route."; $("log").innerHTML = "";
  showError("");
}

// ---------- Algorithm exploration ----------
async function prepareExploration() {
  resetAll();
  try {
    state.result = await AlgorithmAPI.run(chosenAlgorithm(), $("sourceSelect").value, $("destinationSelect").value);
  } catch (error) { return showError(error.message); }
  const name = state.result.algorithm;
  state.explorer = new StepPlayer(state.result.steps,
    (step, i, done) => { applyStep(step); const text = describeStep(step, name, labelOf); $("stepText").textContent = text; log(text); done(); },
    finishExploration, () => speedMs() * 0.6);
}

async function findRoute() { await prepareExploration(); if (state.explorer) state.explorer.start(); }

function finishExploration() {
  NetworkView.showRoute(state.result.path);
  state.routeReady = true; $("sendBtn").disabled = false;
  $("stepText").textContent = "Route found! Click “Send Data Packet” to watch it travel.";
  const r = state.result;
  $("routeResult").innerHTML = `<b>${r.algorithm} result</b><br>Route: ${routeText(r.path)}<br>Hops: ${r.hops} · Total link cost: ${r.total_cost}<br>` +
    `Visited nodes: ${r.visited.length} · Time: ${fmtTime(r.execution_time)}`;
  $("routeResult").classList.remove("hidden");
}

// ---------- Packet transmission ----------
function startPacket(autoPlay) {
  if (!state.routeReady) return;
  resetPacket();
  const path = state.result.path, hops = buildHops(path), costs = state.network.adjacency;
  $("hopCounter").textContent = `0 / ${hops.length}`; $("packetLocation").textContent = labelOf(path[0]);
  NetworkView.placePacket(path[0]);
  state.packet = new StepPlayer(hops, (hop, i, done) => {
    if (i > 0) log(`${labelOf(hop.from)} forwarded the packet to ${labelOf(hop.to)} (link cost ${costs[hop.from][hop.to]})`);
    else log(`${labelOf(hop.from)} sent the packet to ${labelOf(hop.to)}`);
    NetworkView.movePacket(hop.from, hop.to, speedMs(), () => {
      NetworkView.setCurrent(hop.to);
      $("hopCounter").textContent = `${i + 1} / ${hops.length}`; $("packetLocation").textContent = labelOf(hop.to);
      $("stepText").textContent = `${labelOf(hop.to)} received the packet`; log(`${labelOf(hop.to)} received the packet`);
      setTimeout(done, speedMs() * 0.3);        // short pause so the router highlight is visible
    });
  }, deliverPacket, () => 100);
  if (hops.length === 0) { deliverPacket(); return; }   // source = destination
  if (autoPlay) state.packet.resume();
}

function deliverPacket() {
  const r = state.result;
  NetworkView.markDelivered(r.path[r.path.length - 1]);
  $("stepText").textContent = "Packet Delivered Successfully";
  $("deliveryBox").innerHTML = `<b class="ok">✔ Packet Delivered Successfully</b><br>Total hops: ${r.hops}<br>Route: ${routeText(r.path)}<br>Total link cost: ${r.total_cost}`;
  $("deliveryBox").classList.remove("hidden"); log("Packet delivered to " + labelOf(r.path[r.path.length - 1]));
}

function resetPacket() {
  if (state.packet) state.packet.reset();
  state.packet = null;
  if (state.routeReady) NetworkView.reset($("sourceSelect").value, $("destinationSelect").value), NetworkView.showRoute(state.result.path);
  $("deliveryBox").classList.add("hidden"); $("hopCounter").textContent = "0 / 0"; $("packetLocation").textContent = "–";
}

// ---------- Comparison ----------
async function compareAlgorithms() {
  showError("");
  try {
    const data = await AlgorithmAPI.compare($("sourceSelect").value, $("destinationSelect").value);
    const rows = [["Selected route", (r) => routeText(r.path)], ["Number of hops", (r) => r.hops], ["Total link cost", (r) => r.total_cost],
                  ["Visited nodes", (r) => r.visited.length], ["Execution time", (r) => fmtTime(r.execution_time)]];
    $("compareTable").innerHTML = "<tr><th>Metric</th><th>BFS</th><th>Dijkstra</th></tr>" +
      rows.map(([name, get]) => `<tr><td>${name}</td><td>${get(data.bfs)}</td><td>${get(data.dijkstra)}</td></tr>`).join("");
    $("conclusion").textContent = data.conclusion;
    $("comparison").classList.remove("hidden"); $("comparison").scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) { showError(error.message); }
}

document.addEventListener("DOMContentLoaded", init);
