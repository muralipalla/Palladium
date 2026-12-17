import { byId, write, draw, label, line, loadExamples, clearFigure } from "./diagram.js";
import { elements, shapeExamples, radians } from "./models.js";

function project(vector, turn, tilt) {
  const [x, y, z] = vector;
  const depth = -x * Math.sin(turn) + z * Math.cos(turn);
  return { x: x * Math.cos(turn) + z * Math.sin(turn), y: y * Math.cos(tilt) - depth * Math.sin(tilt),
    z: y * Math.sin(tilt) + depth * Math.cos(tilt) };
}

function atomPaint(defs, symbol) {
  const grad = draw(defs, "radialGradient", { id: "sphere-" + symbol, cx: "34%", cy: "27%", r: "77%" });
  for (const [offset, color] of [["0%", "#fff"], ["37%", elements[symbol].color], ["80%", elements[symbol].color], ["100%", "#29384c"]]) {
    draw(grad, "stop", { offset, "stop-color": color });
  }
}

function lonePairPaint(defs) {
  const film = draw(defs, "radialGradient", { id: "shape-cloud-film" });
  for (const [offset, color, alpha] of [
    [0, "#c89cff", .21], [.65, "#ab79ee", .16], [.88, "#c298fb", .33], [1, "#e0caff", .57]
  ]) draw(film, "stop", { offset, "stop-color": color, "stop-opacity": alpha });
  const sheen = draw(defs, "radialGradient", { id: "shape-cloud-sheen" });
  draw(sheen, "stop", { offset: 0, "stop-color": "#fff6ff", "stop-opacity": .86 });
  draw(sheen, "stop", { offset: 1, "stop-color": "#e9caff", "stop-opacity": 0 });
}

function lonePairGuides(svg, defs, atoms) {
  // Draw the fine guides over bond sticks while opaque atom surfaces occlude them.
  const mask = draw(defs, "mask", { id: "shape-cloud-guide-mask", maskUnits: "userSpaceOnUse",
    x: 0, y: 0, width: 520, height: 280 });
  draw(mask, "rect", { width: 520, height: 280, fill: "white" });
  for (const atom of atoms) draw(mask, "circle", { cx: atom.x, cy: atom.y, r: atom.r, fill: "black" });
  return draw(svg, "g", { mask: "url(#shape-cloud-guide-mask)" });
}

function ball(svg, x, y, r, sym) {
  draw(svg, "circle", { cx: x, cy: y, r, fill: "url(#sphere-" + sym + ")", stroke: elements[sym].color, "stroke-width": 1.4, "data-sphere": sym });
  label(svg, x, y, sym, { fill: "#09172b", stroke: elements[sym].color, "paint-order": "stroke", "stroke-width": 1.4, "font-size": r * .97, "font-weight": 760 });
}

function frameworkFor(key) {
  const example = shapeExamples[key];
  if (example.framework) return example.framework;
  const atoms = [{ symbol: example.center, position: [0,0,0], central: true }], bonds = [];
  example.sites.forEach((position, site) => {
    if (example.lone.includes(site)) return;
    const partner = atoms.push({ symbol: example.outer, position }) - 1;
    bonds.push([0, partner, key === "carbonDioxide" ? 2 : 1]);
  });
  const angles = ["water", "methane", "ammonia", "boron"].includes(key) ? [[1,0,2]] : [];
  return { atoms, bonds, angles };
}

function drawBond(svg, a, b, order) {
  const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
  const start = a.r, end = length - b.r;
  if (end <= start) return;
  const ux = dx / length, uy = dy / length;
  const opacity = 1 - .38 * Math.min(1, Math.max(0, -a.z - b.z));
  for (const gap of order === 2 ? [-4,4] : [0]) {
    line(svg, a.x + ux * start - uy * gap, a.y + uy * start + ux * gap,
      a.x + ux * end - uy * gap, a.y + uy * end + ux * gap,
      { stroke: "#d2e4f1", "stroke-opacity": opacity, "stroke-width": order === 2 ? 3.5 : 6, "data-bond-order": order });
  }
}

function placeLonePair(direction, atoms, markers, previous, rotationStep) {
  const central = atoms[0], lateral = Math.hypot(direction.x, direction.y);
  const near = direction.z >= 0;
  // Orthographic silhouette of a 29 × 18 × 18 spheroid. It becomes circular end-on.
  const minor = 18, major = Math.hypot(29 * lateral, minor * direction.z);
  let bearing = lateral > .06 ? Math.atan2(-direction.y, direction.x) : near ? -Math.PI/4 : 3*Math.PI/4;
  const minReach = central.r + major + 13;
  let reach = Math.max(minReach, 77 * lateral);
  if (previous && lateral < .55) {
    // Keep an annotation on its side of an obstruction during small drags.
    // Move around the atom when passing end-on instead of jumping through it.
    const px = previous.x - central.x, py = previous.y - central.y;
    const lastAngle = Math.atan2(py, px), delta = bearing - lastAngle;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const limit = .05 + 2.5 * rotationStep + Math.PI * Math.max(0, (lateral - .20) / .35);
    bearing = lastAngle + Math.max(-limit, Math.min(limit, turn));
    const lastReach = Math.hypot(px, py), travel = 3 + 100 * rotationStep;
    reach = Math.max(minReach, lastReach + Math.max(-travel, Math.min(travel, reach - lastReach)));
  }
  const anchorX = central.x + reach * Math.cos(bearing), anchorY = central.y + reach * Math.sin(bearing);
  const obstacles = atoms.slice(1).concat(markers);

  // Keep each schematic cloud and a visible length of its guide clear when
  // several domains project onto the same atom or bond.
  function clear(px, py) {
    const dx = px - central.x, dy = py - central.y, length = Math.hypot(dx, dy);
    if (length < minReach - .01 || length + major > 136) return false;
    const ux = dx / length, uy = dy / length;
    return obstacles.every(other => {
      if (other.minor) {
        if (Math.hypot(px - other.x, py - other.y) < major + other.r + 2) return false;
      } else if (Math.hypot(Math.max(0, Math.abs(px - other.x) - 7), py - other.y) < other.r + 7) return false;
      const ox = other.x - central.x, oy = other.y - central.y;
      const along = ox * ux + oy * uy;
      // A foreground atom may hide the root. Keep the tip of the guide visible.
      const tip = length - major;
      const closest = Math.max(tip - 5, Math.min(tip, along));
      return Math.hypot(ox - closest * ux, oy - closest * uy) >= other.r + 2;
    });
  }
  let x = anchorX, y = anchorY;
  if (!clear(x,y)) {
    let best = Infinity;
    for (let distance = 4; distance <= 144 && distance <= best; distance += 4) {
      for (let step = 0; step < 16; step++) {
        const theta = bearing + step * Math.PI / 8;
        const px = anchorX + distance * Math.cos(theta), py = anchorY + distance * Math.sin(theta);
        if (!clear(px,py)) continue;
        const score = distance + (previous ? .38 * Math.hypot(px - previous.x, py - previous.y) : 0);
        if (score < best) { x = px; y = py; best = score; }
      }
    }
  }
  return { x, y, r: major, minor, near };
}

function drawLonePair(svg, leaders, central, cloud) {
  const { x, y, r: major, minor, near } = cloud;
  const dx = x - central.x, dy = y - central.y, length = Math.hypot(dx, dy);
  const ux = dx / length, uy = dy / length, angle = Math.atan2(dy, dx);
  line(leaders, central.x + ux * central.r, central.y + uy * central.r,
    x - ux * major * .74, y - uy * major * .74,
    { stroke: near ? "#d8afff" : "#bf99ef", "stroke-width": 1.9, "stroke-dasharray": near ? "none" : "4 3", "data-lone-guide": "" });
  const g = draw(svg, "g", { "data-lone-pair": near ? "near" : "far" });
  const shell = draw(g, "g", { transform: "translate(" + x + " " + y + ") rotate(" + angle * 180 / Math.PI + ")",
    opacity: near ? 1 : .76 });
  draw(shell, "ellipse", { cx: 0, cy: 0, rx: major, ry: minor, fill: "url(#shape-cloud-film)",
    stroke: "#dcc0ff", "stroke-width": 1.4, "data-lone-cloud": "" });
  // Light stays at the upper left as the balloon turns. The dots face the viewer.
  const light = -2.25 - angle, hx = .66 * major * Math.cos(light), hy = .66 * minor * Math.sin(light);
  draw(shell, "ellipse", { cx: hx, cy: hy, rx: 8, ry: 3.4, fill: "url(#shape-cloud-sheen)",
    transform: "rotate(" + (-35 - angle * 180 / Math.PI) + " " + hx + " " + hy + ")" });
  for (const offset of [-7,7]) draw(g, "circle", { cx: x + offset, cy: y, r: 4.8,
    fill: near ? "#e7c7ff" : "#170e25", stroke: near ? "#956cb5" : "#dcafff", "stroke-width": 2 });
}

function unitFrom(origin, point) {
  const v = point.map((n,i) => n - origin[i]), length = Math.hypot(...v);
  return v.map(n => n / length);
}

function angleArc(svg, centre, a, b, turn, tilt, radius, labelAngle, centreIndex) {
  const angle = Math.acos(Math.max(-1, Math.min(1, a.reduce((sum, c, i) => sum + c * b[i], 0))));
  const points = [];
  for (let i = 0; i <= 20; i++) {
    const t = labelAngle ? .07 + .86 * i / 20 : i / 20;
    const vector = a.map((c, j) => (Math.sin((1 - t) * angle) * c + Math.sin(t * angle) * b[j]) / Math.sin(angle));
    const p = project(vector, turn, tilt);
    points.push((centre.x + p.x * radius) + "," + (centre.y - p.y * radius));
  }
  const degrees = Math.round(angle * 180 / Math.PI * 10) / 10;
  draw(svg, "polyline", { points: points.join(" "), fill: "none", stroke: "#ffd483", "stroke-width": 2,
    "stroke-dasharray": labelAngle ? "none" : "4 4", "data-angle-centre": centreIndex, "data-degrees": degrees });
  const middle = project(unitFrom([0,0,0], a.map((v,i) => v + b[i])), turn, tilt);
  return { x: centre.x + middle.x * (radius + 22), y: centre.y - middle.y * (radius + 22), degrees };
}

export function initGeometry() {
  const select = byId("shape-example"), pairs = byId("shape-pairs"), svg = byId("shape-figure");
  const turnInput = byId("shape-turn"), tiltInput = byId("shape-tilt");
  loadExamples(select, shapeExamples);
  let framework, previousView;

  function renderView() {
    const example = shapeExamples[select.value], turn = radians(turnInput.valueAsNumber), tilt = radians(tiltInput.valueAsNumber);
    const ethene = select.value === "ethene";
    const loneCount = example.lone.length;
    const description = ethene ? "Two carbons joined by a double bond, each bonded to two hydrogens. " + example.angle + "."
      : loneCount + " central lone " + (loneCount === 1 ? "pair." : "pairs.") + (loneCount && pairs.checked
        ? " Each translucent cloud encloses two dots and is linked to the central atom." : loneCount ? " Cloud display is off." : "");
    clearFigure(svg, example.formula + ", " + example.shape + ". " + description);
    const defs = draw(svg, "defs", {});
    for (const symbol of new Set(framework.atoms.map(atom => atom.symbol))) atomPaint(defs, symbol);
    if (pairs.checked && example.lone.length) lonePairPaint(defs);
    const projected = framework.atoms.map(atom => project(atom.position, turn, tilt));
    const scale = ethene ? Math.min(120, 117 / Math.max(...projected.map(p => Math.abs(p.y)))) : 114;
    const atoms = framework.atoms.map((atom,i) => {
      const p = projected[i], r = atom.central ? ethene ? 21 : 25 : 18 + 2 * Math.max(-1, Math.min(1,p.z));
      return { ...atom, x: 260 + p.x * scale, y: 140 - p.y * scale, z: p.z, r };
    });
    const angles = framework.angles.map(([a,centre,b]) => {
      const c = atoms[centre];
      return angleArc(svg, c, unitFrom(c.position, atoms[a].position), unitFrom(c.position, atoms[b].position),
        turn, tilt, ethene ? .29 * scale : 48, ethene, centre);
    });
    const objects = atoms.map(atom => ({ depth: atom.z, paint: () => ball(svg, atom.x, atom.y, atom.r, atom.symbol) }));
    for (const [from,to,order] of framework.bonds) {
      const a = atoms[from], b = atoms[to];
      objects.push({ depth: (a.z + b.z)/2 - .001, paint: () => drawBond(svg, a, b, order) });
    }
    objects.sort((a, b) => a.depth - b.depth).forEach(object => object.paint());
    if (ethene && Math.abs(Math.cos(turn) * Math.cos(tilt)) > .30) {
      const placed = [];
      for (const spot of angles) {
        // Repeat the true 3D angle wherever its label clears atoms and other labels.
        if (atoms.some(a => Math.hypot(Math.max(0, Math.abs(spot.x-a.x)-19), Math.max(0, Math.abs(spot.y-a.y)-9)) < a.r + 2)
          || placed.some(p => Math.abs(p.x-spot.x) < 44 && Math.abs(p.y-spot.y) < 19)) continue;
        label(svg, spot.x, spot.y, spot.degrees + "°", { fill: "#ffda91", "font-size": 16, stroke: "#080b10", "stroke-width": 3.5, "paint-order": "stroke" });
        placed.push(spot);
      }
    }
    const markers = [];
    const pan = previousView ? turn - previousView.turn : 0;
    const rotationStep = previousView ? Math.abs(Math.atan2(Math.sin(pan), Math.cos(pan))) + Math.abs(tilt - previousView.tilt) : 0;
    if (pairs.checked && loneCount) {
      const leaders = lonePairGuides(svg, defs, atoms);
      example.lone.forEach((site, i) => {
        const previous = previousView && rotationStep < radians(15) ? previousView.markers[i] : null;
        const cloud = placeLonePair(project(example.sites[site], turn, tilt), atoms, markers, previous, rotationStep);
        markers.push(cloud);
        drawLonePair(svg, leaders, atoms[0], cloud);
      });
    }
    previousView = markers.length ? { turn, tilt, markers } : null;
    write("shape-turn-value", turnInput.value + "°");
    write("shape-tilt-value", tiltInput.value + "°");
  }

  function changeShape() {
    const example = shapeExamples[select.value], lone = example.lone.length, ethene = select.value === "ethene";
    framework = frameworkFor(select.value);
    previousView = null;
    if (ethene) turnInput.value = tiltInput.value = 0;
    pairs.disabled = lone === 0;
    pairs.closest("label").hidden = lone === 0;
    write("shape-formula", example.formula);
    write("shape-notation", example.notation + (ethene ? " · ideal 120°" : ""));
    write("shape-domains", example.geometry);
    write("shape-name", example.shape);
    let caption = "Drag to rotate or use Turn and Tilt.";
    if (lone) caption += " A violet guide links each translucent cloud to " + example.center + ". Crowded projections are spread apart. The two dots are filled on the near side and hollow on the far side.";
    if (ethene) caption += " The gold arcs lie in the molecular plane. Choose Face-on view to see all six ideal angles.";
    else if (framework.angles.length) caption += " The dotted gold arc marks a bond angle.";
    write("shape-caption", caption);
    write("shape-note", ethene ? "At each carbon, two C–H bonds and the C=C double bond give three bonding regions and no lone pairs. All six atoms lie in one plane."
      : framework.bonds.length + " bonded neighbours and " + lone + " central lone " + (lone === 1 ? "pair" : "pairs") + ". " + example.angle + ".");
    byId("shape-vb-link").hidden = !ethene;
    write("shape-reset", ethene ? "Face-on view" : "Reset view");
    renderView();
  }
  function resetView() {
    previousView = null;
    turnInput.value = select.value === "ethene" ? 0 : turnInput.defaultValue;
    tiltInput.value = select.value === "ethene" ? 0 : tiltInput.defaultValue;
    renderView();
  }
  let drag;
  svg.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, turn: turnInput.valueAsNumber, tilt: tiltInput.valueAsNumber };
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const degreesPerPixel = 260 / svg.getBoundingClientRect().width;
    const spin = drag.turn + (event.clientX - drag.x) * degreesPerPixel;
    turnInput.value = Math.round(((spin + 180) % 360 + 360) % 360 - 180);
    tiltInput.value = Math.round(Math.max(-85, Math.min(85, drag.tilt + (event.clientY - drag.y) * degreesPerPixel)));
    renderView();
  });
  svg.addEventListener("lostpointercapture", () => { drag = null; });
  select.addEventListener("change", changeShape);
  pairs.addEventListener("change", renderView);
  turnInput.addEventListener("input", renderView);
  tiltInput.addEventListener("input", renderView);
  byId("shape-reset").addEventListener("click", resetView);
  changeShape();
  return function showEthene() {
    if (select.value === "ethene") return;
    select.value = "ethene";
    changeShape();
  };
}
