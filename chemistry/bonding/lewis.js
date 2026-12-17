import { byId, write, draw, label, line, loadExamples, clearFigure } from "./diagram.js";
import { elements, lewisExamples, exceptionExamples, valenceTotal, electronsAt, lewisFaceDistance, lewisPairSpacing, facingSide } from "./models.js";

const normals = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };
const halfPair = 6.5;

function sidePoint(center, face, along = 0, distance = lewisFaceDistance) {
  const [dx, dy] = normals[face];
  return {
    x: center.x + dx * distance + Math.abs(dy) * along,
    y: center.y + dy * distance + Math.abs(dx) * along
  };
}

function dot(svg, position, color, from) {
  const node = draw(svg, "circle", { cx: position.x, cy: position.y, r: 4.5, fill: color, "data-electron": "" });
  if (from && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const [attr, axis] of [["cx", "x"], ["cy", "y"]]) {
      const motion = draw(node, "animate", { attributeName: attr, from: from[axis], to: position[axis], dur: ".46s", begin: "indefinite" });
      motion.beginElement();
    }
  }
}

function symbol(svg, site, index, selected) {
  const group = draw(svg, "g", selected === undefined ? {} : { "data-atom": index });
  if (index === selected) {
    draw(group, "circle", { cx: site.x, cy: site.y, r: 23, fill: "#173b4c" });
  }
  label(group, site.x, site.y, site.symbol, { fill: elements[site.symbol].color, "font-size": 38, "font-weight": 730 });
  if (selected !== undefined) draw(group, "circle", { cx: site.x, cy: site.y, r: 27, fill: "transparent" });
}

function placedAtoms(example, step) {
  const bonded = new Set(example.bonds.slice(0, step).flatMap(([a, b]) => [a, b]));
  return example.atoms.map((site, i) => bonded.has(i) ? site : {
    ...site, x: site.x + 32 * Math.sign(site.x - 260), y: site.y + 32 * Math.sign(site.y - 140)
  });
}

function lonePair(svg, site, face, color) {
  dot(svg, sidePoint(site, face, -halfPair), color);
  dot(svg, sidePoint(site, face, halfPair), color);
}

function drawStructure(svg, sites, example, step, options = {}) {
  const { selected, focus = false, lines = false, previousSites } = options;
  const groups = new Map();
  example.bonds.forEach(([a, b, faceA, faceB], index) => {
    if (index < step) {
      const key = a + "-" + b;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ a, b, faceA, faceB, index });
    } else {
      dot(svg, sidePoint(sites[a], faceA), elements[sites[a].symbol].color);
      dot(svg, sidePoint(sites[b], faceB), elements[sites[b].symbol].color);
    }
  });

  for (const pairs of groups.values()) {
    const { a, b } = pairs[0];
    const first = sites[a], second = sites[b];
    const dx = second.x - first.x, dy = second.y - first.y;
    const length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length;
    const face = facingSide(dx, dy);
    const midpoint = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
    const active = !focus || a === selected || b === selected;
    pairs.forEach((pair, i) => {
      const row = i - (pairs.length - 1) / 2;
      if (lines) {
        const shiftX = -uy * row * 9, shiftY = ux * row * 9;
        line(svg, first.x + ux * 23 + shiftX, first.y + uy * 23 + shiftY,
          second.x - ux * 23 + shiftX, second.y - uy * 23 + shiftY,
          { stroke: active ? "#a5edf1" : "#8598ad", "stroke-width": active ? 4 : 3, "data-bond-line": "" });
      } else {
        const column = row * lewisPairSpacing;
        const animate = previousSites && pair.index === step - 1;
        dot(svg, sidePoint(midpoint, face, -halfPair, column), elements[first.symbol].color, animate && sidePoint(previousSites[a], pair.faceA));
        dot(svg, sidePoint(midpoint, face, halfPair, column), elements[second.symbol].color, animate && sidePoint(previousSites[b], pair.faceB));
      }
    });
  }
  sites.forEach((site, index) => {
    const color = !focus || index === selected ? elements[site.symbol].color : "#94a5b7";
    for (const face of site.pairs) lonePair(svg, site, face, color);
    for (const face of site.singles) dot(svg, sidePoint(site, face), color);
    symbol(svg, site, index, selected);
  });
}

function drawSalt(svg, example, transferred, animate) {
  const [na, cl] = example.atoms;
  const gold = elements.Na.color, green = elements.Cl.color;
  for (const face of cl.pairs) lonePair(svg, cl, face, green);
  const acceptingFace = cl.singles[0];
  dot(svg, sidePoint(cl, acceptingFace, transferred ? halfPair : 0), green);
  const start = sidePoint(na, na.singles[0]);
  dot(svg, transferred ? sidePoint(cl, acceptingFace, -halfPair) : start, gold, transferred && animate && start);
  for (const [i, site] of example.atoms.entries()) {
    symbol(svg, site, i);
    if (transferred) {
      for (const side of [-1, 1]) {
        const x = site.x + side * 48;
        draw(svg, "path", { d: "M " + (x - side * 8) + " 91 H " + x + " V 189 H " + (x - side * 8),
          fill: "none", stroke: "#d6e7f5", "stroke-width": 3 });
      }
      label(svg, site.x + 62, 88, i === 0 ? "+" : "−", { "font-size": 26 });
    }
  }
}

export function initLewis() {
  const select = byId("lewis-example"), svg = byId("lewis-figure"), showLines = byId("lewis-lines");
  const add = byId("lewis-add"), undo = byId("lewis-undo");
  loadExamples(select, lewisExamples);
  let step = 0;
  function render(animate = false) {
    const example = lewisExamples[select.value], total = valenceTotal(example);
    const end = example.ionic ? 1 : example.bonds.length;
    const stage = step === 0 ? "Separate atoms" : step === end ? (example.ionic ? "Ionic symbols" : "Completed structure") : "Building the structure";
    clearFigure(svg, example.name + ". " + stage + ". " + (example.ionic ? step + " electron transferred." : step + " shared pairs."));
    write("lewis-formula", example.formula);
    write("lewis-stage", stage);
    write("lewis-total", total);
    write("lewis-count-label", example.ionic ? "Electrons transferred" : "Shared pairs");
    write("lewis-count", step + " / " + end);
    add.textContent = example.ionic ? "Transfer an electron" : "Share a pair";
    add.disabled = step === end;
    undo.disabled = step === 0;
    showLines.disabled = Boolean(example.ionic);
    if (example.ionic) {
      drawSalt(svg, example, step === 1, animate);
      write("lewis-caption", "Chlorine starts with a single dot on its left. Sodium’s gold electron completes that pair.");
    } else {
      drawStructure(svg, placedAtoms(example, step), example, step, {
        lines: showLines.checked, previousSites: animate ? placedAtoms(example, step - 1) : null
      });
      let caption = "For the free atoms shown here, use all four sides before placing a second dot on any side.";
      if (step > 0) caption = showLines.checked ? "Each bond line represents a shared pair of electrons."
        : "Each pair of dots between two symbols is shared. Dot colors match the elements that supplied the electrons.";
      write("lewis-caption", caption);
    }
    let note = example.complete;
    if (step === 0) {
      note = example.ionic ? "Neutral sodium has one outer electron and chlorine has seven. Transfer sodium’s electron to see the ion symbols."
        : example.atoms.map(site => elements[site.symbol].valence).join(" + ") + " = " + total + " valence electrons. Each new pair uses one electron from each bonding partner.";
    } else if (step < end) {
      note = 2 * step + " of the " + total + " valence electrons are now shared. The other " + (total - 2 * step) + " are still drawn on individual atoms.";
    }
    write("lewis-note", note);
  }
  select.addEventListener("change", () => { step = 0; showLines.checked = false; render(); });
  add.addEventListener("click", () => { step++; render(true); });
  undo.addEventListener("click", () => { step--; render(); });
  showLines.addEventListener("change", () => render());
  render();
}

export function initExceptions() {
  const select = byId("exception-example"), inspect = byId("exception-atom"), focus = byId("exception-focus"), svg = byId("exception-figure");
  loadExamples(select, exceptionExamples);
  function render() {
    const example = exceptionExamples[select.value], index = Number(inspect.value), atom = example.atoms[index];
    const { sharedPairs, nonbonding, shell } = electronsAt(example, index);
    const description = atom.symbol + " counts " + (2 * sharedPairs) + " shared + " + nonbonding + " nonbonding = " + shell + " electrons.";
    clearFigure(svg, example.formula + ". " + description);
    drawStructure(svg, example.atoms, example, example.bonds.length, { selected: index, focus: focus.checked, lines: true });
    write("exception-formula", example.formula);
    write("exception-class", example.kind);
    write("exception-count", shell);
    write("exception-total", valenceTotal(example));
    write("exception-note", description + " " + example.note);
  }
  function changeMolecule() {
    const counts = new Map();
    const { atoms } = exceptionExamples[select.value];
    inspect.replaceChildren(...atoms.map((site, index) => {
      const copies = atoms.filter(s => s.symbol === site.symbol).length;
      const n = (counts.get(site.symbol) || 0) + 1;
      counts.set(site.symbol, n);
      return new Option(site.symbol + " · " + elements[site.symbol].name + (copies > 1 ? " " + n : ""), index);
    }));
    render();
  }
  svg.addEventListener("click", event => {
    const site = event.target.closest("[data-atom]");
    if (site) { inspect.value = site.dataset.atom; render(); }
  });
  select.addEventListener("change", changeMolecule);
  inspect.addEventListener("change", render);
  focus.addEventListener("change", render);
  changeMolecule();
}
