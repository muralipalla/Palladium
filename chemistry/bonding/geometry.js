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

function ball(svg, x, y, r, sym) {
  draw(svg, "circle", { cx: x, cy: y, r, fill: "url(#sphere-" + sym + ")", stroke: elements[sym].color, "stroke-width": 1.4, "data-sphere": sym });
  label(svg, x, y, sym, { fill: "#09172b", stroke: elements[sym].color, "paint-order": "stroke", "stroke-width": 1.4, "font-size": r * .97, "font-weight": 760 });
}

function lonePair(svg, vector) {
  const length = Math.hypot(vector.x, vector.y) * 91;
  const angle = Math.atan2(-vector.y, vector.x) * 180 / Math.PI;
  const width = 17 + (1 - Math.hypot(vector.x, vector.y)) * 7;
  const g = draw(svg, "g", { transform: "translate(260 140) rotate(" + angle + ")", "data-lone-pair": "" });
  const tip = Math.max(27, length);
  draw(g, "path", { d: "M 8 0 Q " + tip * .72 + " " + (-2 * width) + " " + tip + " " + (-width * .58)
      + " Q " + (tip + 13) + " 0 " + tip + " " + width * .58 + " Q " + tip * .72 + " " + 2 * width + " 8 0 Z",
    fill: "#75529c", "fill-opacity": .7, stroke: "#dfbaff", "stroke-width": 2 });
  for (const y of [-5.5, 5.5]) draw(g, "circle", { cx: tip * .78, cy: y, r: 3.8, fill: "#fff1ff" });
}

function angleArc(svg, a, b, turn, tilt) {
  const angle = Math.acos(Math.max(-1, Math.min(1, a.reduce((sum, c, i) => sum + c * b[i], 0))));
  const points = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, vector = a.map((c, j) => (Math.sin((1 - t) * angle) * c + Math.sin(t * angle) * b[j]) / Math.sin(angle));
    const p = project(vector, turn, tilt);
    points.push((260 + p.x * 48) + "," + (140 - p.y * 48));
  }
  draw(svg, "polyline", { points: points.join(" "), fill: "none", stroke: "#ffd483", "stroke-width": 2, "stroke-dasharray": "4 4" });
}

export function initGeometry() {
  const select = byId("shape-example"), pairs = byId("shape-pairs"), svg = byId("shape-figure");
  const turnInput = byId("shape-turn"), tiltInput = byId("shape-tilt");
  loadExamples(select, shapeExamples);

  function renderView() {
    const example = shapeExamples[select.value], turn = radians(turnInput.valueAsNumber), tilt = radians(tiltInput.valueAsNumber);
    clearFigure(svg, example.formula + ", " + example.shape + ". " + (pairs.checked ? "Showing " + example.lone.length + " central lone pairs." : "Lone pairs hidden."));
    const defs = draw(svg, "defs", {});
    atomPaint(defs, example.center);
    atomPaint(defs, example.outer);
    if (["water", "methane", "ammonia", "boron"].includes(select.value)) angleArc(svg, example.sites[0], example.sites[1], turn, tilt);
    const objects = [{ depth: 0, paint: () => ball(svg, 260, 140, 25, example.center) }];
    example.sites.forEach((site, index) => {
      const p = project(site, turn, tilt);
      if (example.lone.includes(index)) {
        if (pairs.checked) objects.push({ depth: p.z * .7, paint: () => lonePair(svg, p) });
        return;
      }
      const x = 260 + p.x * 114, y = 140 - p.y * 114;
      const depthScale = (p.z + 1) / 2, length = Math.hypot(x - 260, y - 140);
      const radius = 16 + 4 * depthScale;
      objects.push({ depth: p.z * .5, paint: () => {
        if (length < 3) return;
        const dx = (x - 260) / length, dy = (y - 140) / length;
        const start = Math.min(22, length), end = Math.max(start, length - radius * .8);
        const offsets = select.value === "carbonDioxide" ? [-4, 4] : [0];
        for (const offset of offsets) {
          const x1 = 260 + dx * start - dy * offset, y1 = 140 + dy * start + dx * offset;
          const x2 = 260 + dx * end - dy * offset, y2 = 140 + dy * end + dx * offset;
          line(svg, x1, y1, x2, y2, { stroke: p.z < 0 ? "#7b91a8" : "#d2e4f1", "stroke-width": offsets.length > 1 ? 3 : 6 });
        }
      } });
      objects.push({ depth: p.z, paint: () => ball(svg, x, y, radius, example.outer) });
    });
    objects.sort((a, b) => a.depth - b.depth).forEach(object => object.paint());
    write("shape-turn-value", turnInput.value + "°");
    write("shape-tilt-value", tiltInput.value + "°");
  }

  function changeShape() {
    const example = shapeExamples[select.value], lone = example.lone.length, partners = example.sites.length - lone;
    pairs.disabled = lone === 0;
    write("shape-formula", example.formula);
    write("shape-notation", example.notation);
    write("shape-domains", example.geometry);
    write("shape-name", example.shape);
    let caption = "Drag to rotate or use Turn and Tilt.";
    if (lone) caption += " Violet lobes with two dots show central lone pairs.";
    if (["water", "methane", "ammonia", "boron"].includes(select.value)) caption += " The dotted gold arc marks a bond angle.";
    write("shape-caption", caption);
    write("shape-note", partners + " bonded neighbours and " + lone + " central lone " + (lone === 1 ? "pair" : "pairs") + ". " + example.angle + ".");
    renderView();
  }
  function resetView() {
    turnInput.value = turnInput.defaultValue;
    tiltInput.value = tiltInput.defaultValue;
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
}
