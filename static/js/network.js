// Cytoscape view and editing operations for the user-owned graph.
const NetworkView = (() => {
  let cy = null;
  let onSelectionChange = () => {};
  let onNodeMove = () => {};
  let nextEdgeId = 1;

  const svg = (inner) => "data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#F8FAFC' " +
    "stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>" + inner + "</svg>");
  const PC_ICON = svg("<rect x='3' y='4' width='18' height='12' rx='2'/><path d='M8 20h8M12 16v4'/>");
  const ROUTER_ICON = svg("<rect x='3' y='13' width='18' height='7' rx='2'/><path d='M7 16.5h.01M11 16.5h.01M8 13V9M16 13V9M5.5 7.2a4 4 0 0 1 5 0M13.5 7.2a4 4 0 0 1 5 0'/>");

  const STYLE = [
    { selector: "node", style: {
      label: "data(label)", color: "#F8FAFC", "font-size": 13, "font-weight": 600,
      "text-valign": "bottom", "text-margin-y": 8, width: 60, height: 60,
      "border-width": 2, "border-color": "#52627D", "background-image": "data(icon)",
      "background-width": "60%", "background-height": "60%", "background-fit": "contain",
      "transition-property": "background-color, border-color", "transition-duration": "0.2s",
      "overlay-opacity": 0
    } },
    { selector: "node.pc", style: { shape: "round-rectangle", "background-color": "#173451", "background-image": PC_ICON } },
    { selector: "node.router", style: { shape: "diamond", "background-color": "#30264D", "background-image": ROUTER_ICON } },
    { selector: "node:selected", style: { "border-color": "#F8FAFC", "border-width": 4, "overlay-color": "#38BDF8", "overlay-opacity": 0.18 } },
    { selector: "edge", style: {
      width: 3, "line-color": "#52627D", "curve-style": "bezier", "target-arrow-shape": "none",
      label: "data(weight)", color: "#F8FAFC", "font-size": 12, "font-weight": 700,
      "text-background-color": "#0B1120", "text-background-opacity": 1,
      "text-background-padding": 4, "text-border-width": 1, "text-border-color": "#334155",
      "text-border-opacity": 1, "text-border-style": "solid"
    } },
    { selector: "edge:selected", style: { "line-color": "#38BDF8", width: 5 } },
    { selector: "node.visited", style: { "background-color": "#5B3DA5", "border-color": "#C4B5FD" } },
    { selector: "node.route", style: { "background-color": "#07566B", "border-color": "#22D3EE", "border-width": 4 } },
    { selector: "edge.route", style: { "line-color": "#22D3EE", width: 6 } },
    { selector: "node.source", style: { "background-color": "#075985", "border-color": "#38BDF8", "border-width": 4 } },
    { selector: "node.destination", style: { "background-color": "#166534", "border-color": "#22C55E", "border-width": 4 } },
    { selector: "node.current", style: { "background-color": "#A16207", "border-color": "#FDE68A", "border-width": 5 } },
    { selector: "edge.active", style: { "line-color": "#F59E0B", width: 5 } },
    { selector: "node.delivered", style: { "underlay-color": "#22C55E", "underlay-opacity": 0.5, "underlay-padding": 10 } },
    { selector: "node.packet", style: {
      width: 18, height: 18, shape: "ellipse", label: "", "background-image": "none",
      "background-color": "#FDE047", "border-width": 2, "border-color": "#FFFFFF",
      "underlay-color": "#FDE047", "underlay-opacity": 0.65, "underlay-padding": 8,
      "z-index": 999, events: "no"
    } }
  ];

  function nodeElement(node) {
    const position = Number.isFinite(node.x) && Number.isFinite(node.y)
      ? { x: node.x, y: node.y } : nextNodePosition();
    return {
      group: "nodes",
      data: { id: node.id, label: node.label || node.id, type: node.type, icon: node.type === "pc" ? PC_ICON : ROUTER_ICON },
      position,
      classes: node.type
    };
  }

  function edgeElement(edge) {
    const weight = edge.weight !== undefined ? edge.weight : edge.cost;
    return {
      group: "edges",
      data: { id: `edge-${nextEdgeId++}`, source: edge.source, target: edge.target, weight }
    };
  }

  function elementsFor(network) {
    nextEdgeId = 1;
    const nodes = (network.nodes || []).map(nodeElement);
    const edges = (network.edges || []).map(edgeElement);
    return [...nodes, ...edges];
  }

  function init(container, network, selectionCallback, nodeMoveCallback) {
    onSelectionChange = selectionCallback || (() => {});
    onNodeMove = nodeMoveCallback || (() => {});
    cy = cytoscape({
      container,
      elements: elementsFor(network),
      style: STYLE,
      layout: { name: "preset", fit: true, padding: 48 },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
      selectionType: "single"
    });
    cy.on("select", "node, edge", (event) => {
      cy.elements(":selected").not(event.target).unselect();
      emitSelection();
    });
    cy.on("unselect", "node, edge", emitSelection);
    cy.on("dragfree", "node", onNodeMove);
    window.addEventListener("resize", () => { cy.resize(); cy.fit(undefined, 48); });
  }

  function emitSelection() {
    if (!cy) return;
    const selected = cy.elements(":selected").first();
    if (selected.empty()) {
      onSelectionChange(null);
      return;
    }
    onSelectionChange(selected.isNode()
      ? { kind: "node", id: selected.id(), label: selected.data("label"), type: selected.data("type") }
      : { kind: "edge", id: selected.id(), source: selected.source().id(), target: selected.target().id(), weight: selected.data("weight") });
  }

  function replace(network) {
    cy.elements().remove();
    cy.add(elementsFor(network));
    cy.layout({ name: "preset", fit: true, padding: 48 }).run();
    reset(network.source, network.destination);
  }

  function nextNodePosition() {
    const extent = cy.extent();
    const index = cy.nodes().length;
    const angle = index * 2.4;
    const radius = 70 + Math.sqrt(index + 1) * 32;
    return {
      x: (extent.x1 + extent.x2) / 2 + Math.cos(angle) * radius,
      y: (extent.y1 + extent.y2) / 2 + Math.sin(angle) * radius
    };
  }

  function addNode(id, type, label) {
    const element = cy.add(nodeElement({ id, type, label, ...nextNodePosition() }));
    cy.elements(":selected").unselect();
    element.select();
  }

  function updateNodeLabel(id, label) {
    cy.getElementById(id).data("label", label);
  }

  function addEdge(source, target, weight) {
    const element = cy.add(edgeElement({ source, target, weight }));
    cy.elements(":selected").unselect();
    element.select();
  }

  function hasEdge(source, target) {
    return cy.edges().some((edge) =>
      (edge.source().id() === source && edge.target().id() === target) ||
      (edge.source().id() === target && edge.target().id() === source));
  }

  function updateSelectedEdgeWeight(weight) {
    const selected = cy.edges(":selected").first();
    if (selected.empty()) return false;
    selected.data("weight", weight);
    return true;
  }

  function removeSelected() {
    const selected = cy.elements(":selected").first();
    if (selected.empty()) return null;
    const removed = selected.isNode()
      ? { kind: "node", id: selected.id() }
      : { kind: "edge", id: selected.id() };
    selected.remove();
    emitSelection();
    return removed;
  }

  function getNetworkData() {
    return {
      nodes: cy.nodes().filter((node) => !node.hasClass("packet")).map((node) => ({
        id: node.id(),
        label: node.data("label"),
        type: node.data("type"),
        x: node.position("x"),
        y: node.position("y")
      })),
      edges: cy.edges().map((edge) => ({
        source: edge.source().id(),
        target: edge.target().id(),
        weight: edge.data("weight")
      }))
    };
  }

  function reset(source, destination) {
    removePacket();
    cy.elements().removeClass("source destination current visited route active delivered");
    if (source && cy.getElementById(source).nonempty()) cy.getElementById(source).addClass("source");
    if (destination && cy.getElementById(destination).nonempty()) cy.getElementById(destination).addClass("destination");
  }

  function visit(id) {
    cy.nodes(".current").removeClass("current").addClass("visited");
    cy.getElementById(id).addClass("current");
  }

  function edgeBetween(a, b) {
    return cy.edges().filter((edge) =>
      (edge.source().id() === a && edge.target().id() === b) ||
      (edge.source().id() === b && edge.target().id() === a));
  }

  function flashEdge(a, b) {
    if (!a || !b) return;
    const edge = edgeBetween(a, b).addClass("active");
    setTimeout(() => edge.removeClass("active"), 450);
  }

  function applyStep(step) {
    if (step.action === "visit") visit(step.node);
    else flashEdge(step.from, step.node);
  }

  function showRoute(path) {
    cy.nodes(".current").removeClass("current").addClass("visited");
    path.forEach((id, index) => {
      cy.getElementById(id).addClass("route");
      if (index > 0) edgeBetween(path[index - 1], id).addClass("route");
    });
  }

  function placePacket(id) {
    removePacket();
    cy.add({
      group: "nodes",
      data: { id: "packet" },
      classes: "packet",
      position: { ...cy.getElementById(id).position() },
      grabbable: false,
      selectable: false
    });
  }

  function movePacket(from, to, milliseconds, done) {
    const packet = cy.getElementById("packet");
    if (packet.empty()) placePacket(from);
    cy.getElementById("packet").animate(
      { position: { ...cy.getElementById(to).position() } },
      { duration: milliseconds, easing: "ease-in-out", complete: done }
    );
  }

  function removePacket() {
    if (cy) cy.getElementById("packet").remove();
  }

  function markDelivered(id) {
    cy.nodes(".current").removeClass("current");
    cy.getElementById(id).addClass("delivered");
  }

  return {
    init,
    replace,
    addNode,
    updateNodeLabel,
    addEdge,
    hasEdge,
    updateSelectedEdgeWeight,
    removeSelected,
    getNetworkData,
    reset,
    applyStep,
    flashEdge,
    showRoute,
    placePacket,
    movePacket,
    removePacket,
    markDelivered
  };
})();
