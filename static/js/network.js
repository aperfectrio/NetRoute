// network.js - draws the network with Cytoscape.js and changes node/edge colors.
const NetworkView = (() => {
  let cy = null;

  // Small SVG icons (computer and router) used as node pictures.
  const svg = (inner) => "data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#F8FAFC' " +
    "stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>" + inner + "</svg>");
  const PC_ICON = svg("<rect x='3' y='4' width='18' height='12' rx='2'/><path d='M8 20h8M12 16v4'/>");
  const ROUTER_ICON = svg("<rect x='3' y='13' width='18' height='7' rx='2'/><path d='M7 16.5h.01M11 16.5h.01M8 13V9M16 13V9M5.5 7.2a4 4 0 0 1 5 0M13.5 7.2a4 4 0 0 1 5 0'/>");

  const STYLE = [
    { selector: "node", style: { label: "data(label)", color: "#F8FAFC", "font-size": 13, "text-valign": "bottom",
        "text-margin-y": 8, width: 54, height: 54, shape: "round-rectangle", "background-color": "#1E293B",
        "border-width": 2, "border-color": "#475569", "background-image": "data(icon)",
        "background-width": "62%", "background-height": "62%", "transition-property": "background-color, border-color", "transition-duration": "0.25s" } },
    { selector: "edge", style: { width: 3, "line-color": "#475569", label: "data(cost)", color: "#F8FAFC", "font-size": 12,
        "text-background-color": "#0e1628", "text-background-opacity": 1, "text-background-padding": 3,
        "text-border-opacity": 1, "text-border-width": 1, "text-border-color": "#475569", "text-border-style": "solid" } },
    // Later rules win: visited < route < source/destination < current
    { selector: "node.visited", style: { "background-color": "#8B5CF6", "border-color": "#C4B5FD" } },
    { selector: "node.route", style: { "background-color": "#0E7490", "border-color": "#22D3EE", "border-width": 4 } },
    { selector: "node.source", style: { "background-color": "#0284C7", "border-color": "#38BDF8", "border-width": 4 } },
    { selector: "node.destination", style: { "background-color": "#15803D", "border-color": "#22C55E", "border-width": 4 } },
    { selector: "node.delivered", style: { "underlay-color": "#22C55E", "underlay-opacity": 0.45, "underlay-padding": 10 } },
    { selector: "node.current", style: { "background-color": "#F59E0B", "border-color": "#FDE68A", "border-width": 4 } },
    { selector: "edge.active", style: { "line-color": "#F59E0B", width: 5 } },
    { selector: "edge.route", style: { "line-color": "#22D3EE", width: 6 } },
    { selector: "node.packet", style: { width: 18, height: 18, shape: "ellipse", label: "", "background-image": "none",
        "background-color": "#FDE047", "border-width": 2, "border-color": "#fff", "underlay-color": "#FDE047",
        "underlay-opacity": 0.6, "underlay-padding": 9, "z-index": 999, events: "no" } },
  ];

  function init(container, network) {
    const nodes = network.nodes.map((n) => ({ data: { id: n.id, label: n.label, icon: n.type === "pc" ? PC_ICON : ROUTER_ICON },
      position: { x: n.x, y: n.y } }));
    const edges = network.edges.map((e) => ({ data: { id: e.source + "-" + e.target, source: e.source, target: e.target, cost: e.cost } }));
    cy = cytoscape({ container, elements: [...nodes, ...edges], style: STYLE, layout: { name: "preset", fit: true, padding: 40 },
      userZoomingEnabled: false, userPanningEnabled: false, boxSelectionEnabled: false });
    window.addEventListener("resize", () => { cy.resize(); cy.fit(undefined, 40); });
  }

  const edgeBetween = (a, b) => cy.edges().filter((e) => (e.source().id() === a && e.target().id() === b) ||
                                                        (e.source().id() === b && e.target().id() === a));

  // Clear every highlight, then mark the chosen endpoints.
  function reset(source, destination) {
    removePacket();
    cy.elements().removeClass("source destination current visited route active delivered");
    if (source) cy.getElementById(source).addClass("source");
    if (destination) cy.getElementById(destination).addClass("destination");
  }

  function setCurrent(id) {
    cy.nodes(".current").removeClass("current");
    if (id) cy.getElementById(id).addClass("current");
  }

  function visit(id) {                        // previous current node becomes "visited"
    cy.nodes(".current").removeClass("current").addClass("visited");
    cy.getElementById(id).addClass("current");
  }

  function flashEdge(a, b) {
    const edge = edgeBetween(a, b).addClass("active");
    setTimeout(() => edge.removeClass("active"), 450);
  }

  function showRoute(path) {
    cy.nodes(".current").removeClass("current").addClass("visited");
    path.forEach((id, i) => { cy.getElementById(id).addClass("route"); if (i > 0) edgeBetween(path[i - 1], id).addClass("route"); });
  }

  function placePacket(id) {
    removePacket();
    cy.add({ group: "nodes", data: { id: "packet" }, classes: "packet", position: { ...cy.getElementById(id).position() },
      grabbable: false, selectable: false });
  }

  function movePacket(from, to, ms, done) {     // glide the packet along one link
    if (cy.getElementById("packet").empty()) placePacket(from);
    cy.getElementById("packet").animate({ position: { ...cy.getElementById(to).position() } }, { duration: ms, easing: "ease-in-out", complete: done });
  }

  function removePacket() { if (cy) cy.getElementById("packet").remove(); }
  function markDelivered(id) { setCurrent(null); cy.getElementById(id).addClass("delivered"); }

  return { init, reset, setCurrent, visit, flashEdge, showRoute, placePacket, movePacket, removePacket, markDelivered };
})();
