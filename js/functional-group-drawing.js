// Schematic bond-line drawings for the open chains in the functional group bank.
(() => {
  "use strict";

  function svgElement(tag, attributes) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function geometry(q, review) {
    const atoms = q.atoms.map(atom => ({ ...atom, neighbours: [] }));
    const bonds = [...q.bonds];
    // Show the aldehyde H explicitly except when CH already accounts for it.
    if (review !== "formulas") {
      for (const { a, b, order } of q.bonds) {
        if (order !== 2 || atoms[b].element !== "O" || atoms[a].h !== 1) continue;
        atoms[a].h = 0;
        bonds.push({ a, b: atoms.length, order: 1 });
        atoms.push({ element: "H", h: 0, neighbours: [] });
      }
    }
    for (const { a, b } of bonds) {
      atoms[a].neighbours.push(b);
      atoms[b].neighbours.push(a);
    }

    // In the bank, a side arm precedes the continuation of the chain.
    // Keep the three directions at each fork 120° apart in this projection.
    const angles = [];
    let rotation = 0;
    for (const { a, b, order } of bonds) {
      const turn = angles[a] < 0 ? 60 : -60;
      const carbonyl = order === 2 && atoms[b].element === "O";
      const fork = carbonyl || (atoms[a].neighbours.length === 3 && atoms[a].neighbours[1] === b);
      angles[b] = a === 0 ? -30 : angles[a] + (fork ? -turn : turn);
      if (order === 3) {
        angles[b] = angles[a]; // Keep the C–C≡N unit straight.
        rotation = -angles[b];
      }
    }
    atoms[0].x = atoms[0].y = 0;
    const direction = Number(q.id) % 2 === 0 ? -1 : 1;
    for (const { a, b } of bonds) {
      const angle = (angles[b] + rotation) * Math.PI / 180;
      atoms[b].x = atoms[a].x + direction * 72 * Math.cos(angle);
      atoms[b].y = atoms[a].y + 72 * Math.sin(angle);
    }
    return { atoms, bonds };
  }

  function describe(atoms, bonds, parent, review) {
    const names = { C: "carbon", O: "oxygen", N: "nitrogen", H: "hydrogen", Cl: "chlorine", Br: "bromine" };
    const sorted = [...atoms].sort((a, b) => a.x - b.x || a.y - b.y);
    const site = i => "Site " + (sorted.indexOf(atoms[i]) + 1);
    const labels = atoms.map(({ element, h }, i) => {
      let label = site(i) + " is " + names[element];
      if (review === "names" && parent.includes(i)) label += " at position " + (parent.indexOf(i) + 1);
      if (h && (element !== "C" || review === "formulas")) label += " with " + h + (h === 1 ? " hydrogen" : " hydrogens");
      return label;
    });
    const links = bonds.map(({ a, b, order }) =>
      site(a) + " has a " + ["", "single", "double", "triple"][order] + " bond to " + site(b));
    return "Skeletal diagram. Site numbers identify atoms for tracing bonds only. " + labels.concat(links).join(". ") + ".";
  }

  window.drawFunctionalGroup = function (q, review = "") {
    const { atoms, bonds } = geometry(q, review);
    const labels = atoms.map(({ element, h, x, neighbours }, i) => {
      if (element === "C" && review !== "formulas") {
        return review === "names" && q.parent.includes(i) ? String(q.parent.indexOf(i) + 1) : "";
      }
      const hydrogen = ["", "H", "H₂", "H₃"][h];
      const dx = neighbours.length === 1 ? atoms[neighbours[0]].x - x : 0;
      return dx > 1 ? hydrogen + element : element + hydrogen;
    });
    const padding = i => labels[i].length > 2 ? 44 : labels[i].length === 2 ? 35 : 22;
    const x = Math.min(...atoms.map((p, i) => p.x - padding(i)));
    const y = Math.min(...atoms.map(p => p.y)) - 26;
    const width = Math.max(...atoms.map((p, i) => p.x + padding(i))) - x;
    const height = Math.max(...atoms.map(p => p.y)) + 26 - y;
    const svg = svgElement("svg", {
      role: "img", viewBox: [x, y, width, height].join(" "),
      "aria-label": describe(atoms, bonds, q.parent, review)
    });
    svg.style.maxWidth = Math.round(width * 1.35) + "px";
    if (review) svg.style.height = Math.max(140, Math.min(224, height)) + "px";

    for (const { a, b, order } of bonds) {
      const from = atoms[a], to = atoms[b];
      const dx = (to.x - from.x) / 72, dy = (to.y - from.y) / 72;
      const carbonyl = order === 2 && to.element === "O";
      const offsets = order === 3 ? [-7, 0, 7] : carbonyl ? [-4, 4] : order === 2 ? [0, 8] : [0];
      for (const d of offsets) {
        const inset = order === 2 && !carbonyl && d ? 6 : 0;
        const start = labels[a] ? 11 : inset;
        const end = labels[b] ? 11 : inset;
        svg.append(svgElement("line", {
          x1: from.x + dx * start - dy * d, y1: from.y + dy * start + dx * d,
          x2: to.x - dx * end - dy * d, y2: to.y - dy * end + dx * d
        }));
      }
    }

    atoms.forEach(({ element, h, x, y, neighbours }, i) => {
      if (!review && element === "C") {
        svg.append(svgElement("circle", { cx: x, cy: y, r: 5.2 }));
      }
      if (!labels[i]) return;
      // Align terminal and vertical bonds with the heavy atom, e.g. H₂N– and –NH₂.
      if (h && labels[i].length > 1 && (neighbours.length === 1 || neighbours.some(j => Math.abs(atoms[j].x - x) < 1))) {
        x += (labels[i].startsWith("H") ? -1 : 1) * (h === 1 ? 7 : 12);
      }
      const text = svgElement("text", { x, y: y + 7, "text-anchor": "middle" });
      text.style.fontSize = "22px";
      const accent = review === "names" ? element === "C" : review === "formulas" && element !== "C";
      text.style.fill = accent ? "#ff5959" : "#ffe047";
      text.textContent = labels[i];
      svg.append(text);
    });
    return svg;
  };
})();
