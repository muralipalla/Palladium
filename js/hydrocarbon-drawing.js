// Schematic line-angle drawings. Build the backbone first so that, in the
// review, carbon i in the backbone always has locant i + 1.
(() => {
  "use strict";

  // In these drawings a horizontal path can run through a substituent.
  // Trace the actual parent through the junction. Angles in degrees follow
  // the parent bonds first, then each branch outwards in locant order.
  const challengeAngles = {
    "09": [-30, -90, -30, 30, -30, 30, -150, 150], // The upper six-carbon path leaves only one substituent.
    "10": [-90, 0, -60, 0, 180, -90, -120],
    "19": [-30, 30, -30, -120, -30, 60],
    "20": [30, 90, 30, -30, -30, 150, -150], // A competing five-carbon path omits C=C.
    "29": [0, 0, -90, -30, 0, 90],
    "30": [0, 0, 0, 90, 30, -90, -30, 0]
  };

  function geometry(molecule) {
    const nodes = [{ x: 0, y: 0, h: 4 }];
    const edges = [];
    const { bonds, branches } = molecule;
    const angles = challengeAngles[molecule.id];
    function extend(from, defaultAngle, order) {
      const angle = angles?.[edges.length] ?? defaultAngle;
      const radians = angle * Math.PI / 180;
      const a = nodes[from];
      const b = {
        x: a.x + 72 * Math.cos(radians),
        y: a.y + 72 * Math.sin(radians),
        h: 4 - order
      };
      a.h -= order;
      edges.push({ a, b, order });
      return nodes.push(b) - 1;
    }

    // An sp carbon and its neighbours must lie on one straight line.
    const triple = bonds.indexOf(3);
    let angle = triple < 0 ? -30 : triple < 2 ? 0 : -60;
    const directions = [];
    bonds.forEach((order, i) => {
      if (i && order !== 3 && bonds[i - 1] !== 3) angle += angle < 0 ? 60 : -60;
      directions.push(angle);
      extend(i, angle, order);
    });

    for (const [locant, arms] of Object.entries(branches)) {
      const junction = Number(locant) - 1;
      const outgoing = directions[junction];
      const incoming = directions[junction - 1];
      const outside = (incoming + outgoing) / 2 + (outgoing > incoming ? -90 : 90);
      arms.forEach((length, i) => {
        const direction = outside + (arms.length === 1 ? 0 : i === 0 ? -38 : 38);
        let last = extend(junction, direction, 1);
        for (let j = 1; j < length; j++) {
          last = extend(last, direction + (j % 2 ? -60 * Math.sign(direction) : 0), 1);
        }
      });
    }
    // Vary the reading direction. The left end need not be carbon 1.
    if (Number(molecule.id) % 2 === 0) nodes.forEach(p => { p.x = -p.x; });
    return { nodes, edges };
  }

  function svgElement(tag, attributes) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  window.drawHydrocarbon = function (molecule, review = "") {
    const { nodes, edges } = geometry(molecule);
    const xs = nodes.map(p => p.x);
    const ys = nodes.map(p => p.y);
    const margin = review === "formulas" ? 36 : 26;
    const x = Math.min(...xs) - margin;
    const y = Math.min(...ys) - 27;
    const w = Math.max(...xs) - x + margin;
    const h = Math.max(...ys) - y + 27;
    const svg = svgElement("svg", { viewBox: [x, y, w, h].join(" "), role: "img" });
    svg.style.maxWidth = Math.round(w * 1.3) + "px";

    if (review) svg.style.height = Math.max(132, Math.min(220, h * 0.92)) + "px";

    // Provide a nonvisual description of connectivity without using the name
    // or the molecular formula. Letters here identify individual carbon atoms.
    const letters = [...nodes].sort((a, b) => a.x - b.x || a.y - b.y);
    const letter = p => String.fromCharCode(65 + letters.indexOf(p));
    const description = edges.map(({ a, b, order }) =>
      letter(a) + " " + ["", "single", "double", "triple"][order] + " bond to " + letter(b));
    svg.setAttribute("aria-label", "Skeletal diagram. Each letter represents a carbon atom. " + description.join(". ") + ".");

    for (const { a, b, order } of edges) {
      const dx = (b.x - a.x) / 72;
      const dy = (b.y - a.y) / 72;
      const offsets = order === 3 ? [0, 7, -7] : order === 2 ? [0, 8] : [0];
      for (const d of offsets) {
        const inset = order === 2 && d ? 6 : 0;
        svg.append(svgElement("line", {
          x1: a.x - dy * d + dx * inset, y1: a.y + dx * d + dy * inset,
          x2: b.x - dy * d - dx * inset, y2: b.y + dx * d - dy * inset
        }));
      }
    }
    nodes.forEach((p, i) => {
      if (!review) {
        svg.append(svgElement("circle", { cx: p.x, cy: p.y, r: 5.2 }));
        return;
      }
      let label = i <= molecule.bonds.length ? String(i + 1) : "";
      let labelX = p.x;
      if (review === "formulas") {
        // Keep the C next to its bond at both ends, e.g. HC≡C and C≡CH.
        const neighbours = edges.filter(edge => edge.a === p || edge.b === p);
        const { a, b } = neighbours[0];
        const dx = neighbours.length === 1 ? (p === a ? b.x : a.x) - p.x : 0;
        label = (dx > 1 ? ["C", "HC", "H₂C", "H₃C"] : ["C", "CH", "CH₂", "CH₃"])[p.h];
        if (Math.abs(dx) > 1) labelX -= Math.sign(dx) * (p.h === 1 ? 6 : 9);
      }
      if (label) {
        const text = svgElement("text", { x: labelX, y: p.y + 6, "text-anchor": "middle" });
        text.textContent = label;
        svg.append(text);
      }
    });
    return svg;
  };
})();
