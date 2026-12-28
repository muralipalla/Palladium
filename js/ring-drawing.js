// Schematic projections. The first ringSize atoms trace the ring in locant order.
(() => {
  "use strict";

  const edge = 76;
  const radians = Math.PI / 180;
  const elementNames = { C: "carbon", H: "hydrogen", O: "oxygen", N: "nitrogen", Cl: "chlorine", Br: "bromine" };
  const bondNames = ["", "single", "double", "triple"];

  function node(tag, attributes) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    return el;
  }

  function geometry(q, review) {
    const n = q.ringSize;
    const atoms = q.atoms.map(atom => ({ ...atom, children: [] }));
    const bonds = [...q.bonds];
    // Account for the aldehyde H either with a bond or in the CH label.
    if (review !== "formulas") {
      for (const { a, b, order } of q.bonds) {
        if (order !== 2 || atoms[b].element !== "O" || atoms[a].h !== 1) continue;
        atoms[a].h = 0;
        bonds.push({ a, b: atoms.length, order: 1 });
        atoms.push({ element: "H", h: 0, children: [] });
      }
    }
    const branches = bonds.slice(n);
    for (const { a, b } of branches) atoms[a].children.push(b);

    // Vary the direction and starting corner. Place 1,3 branches on opposite
    // sides of the picture and keep the longer nitrile branch horizontal.
    const direction = Number(q.id) % 2 ? 1 : -1;
    const step = direction * 360 / n;
    const radius = edge / (2 * Math.sin(Math.PI / n));
    let start = Number(q.id) % 3 === 0 ? 180 : 0;
    if (n === 4 && !branches.length) start += 45;
    if (n === 5 && !branches.length) start = -90;
    if (n === 6 && branches[0]?.a === 2) start -= 2 * step;
    if (n === 6 && atoms[0].children.length && atoms[2].children.length &&
        !branches.some(bond => bond.order === 3)) start += direction * 30;

    function place(i, degrees, distance, origin) {
      const angle = degrees * radians;
      atoms[i].angle = degrees;
      atoms[i].x = origin.x + distance * Math.cos(angle);
      atoms[i].y = origin.y + distance * Math.sin(angle);
    }
    for (let i = 0; i < n; i++) place(i, start + i * step, radius, { x: 0, y: 0 });
    for (const { a, b, order } of branches) {
      const parent = atoms[a];
      let turn = 0;
      if (a < n) {
        // Angle two branches away from the ring so they do not read as crossed lines.
        if (parent.children.length === 2) turn = parent.children[0] === b ? -54 : 54;
      } else if (order !== 3) {
        // Leave C–C≡N linear. Use 120° around a carbonyl or in a side chain.
        turn = parent.children[0] === b ? -60 : 60;
      }
      place(b, parent.angle + turn, edge, parent);
    }
    return { atoms, bonds, radius, direction };
  }

  function describe(atoms, bonds, n, review, direction) {
    // Use letters in visual order so site identifiers do not give away locants.
    const sorted = atoms.map((_, i) => i).sort((i, j) => Math.round(atoms[i].y - atoms[j].y) || atoms[i].x - atoms[j].x);
    const site = i => String.fromCharCode(65 + sorted.indexOf(i));
    const labels = sorted.map(i => {
      const { element, h } = atoms[i];
      let label = "Site " + site(i) + " is " + elementNames[element];
      if (review === "names" && i < n) label += " at ring position " + (i + 1);
      if (h && (element !== "C" || review === "formulas")) label += " with " + h + (h === 1 ? " hydrogen" : " hydrogens");
      return label;
    });
    // Read clockwise from the top of the picture regardless of the answer.
    const top = sorted.find(i => i < n);
    const links = bonds.map(({ a, b, order }, i) => {
      if (i < n) {
        a = (top + i * direction + n) % n;
        b = (a + direction + n) % n;
        order = bonds[direction === 1 ? a : b].order;
      }
      return site(a) + " has a " + bondNames[order] + " bond to " + site(b);
    });
    return "Skeletal diagram. Letters identify atoms for tracing bonds. " + labels.join(". ") +
      ". Ring bonds. " + links.slice(0, n).join(". ") + "." +
      (links.length > n ? " Other bonds. " + links.slice(n).join(". ") + "." : "");
  }

  window.drawRingCompound = function (q, review = "") {
    const { atoms, bonds, radius, direction } = geometry(q, review);
    const labels = atoms.map(({ element, h, x }) => {
      if (element === "C" && review !== "formulas") return "";
      const hydrogen = ["", "H", "H₂", "H₃"][h];
      return x < -1 ? hydrogen + element : element + hydrogen;
    });
    const padding = i => [14, 23, 40, 51][labels[i].length];
    const left = Math.min(...atoms.map(({ x }, i) => x - padding(i)));
    const top = Math.min(...atoms.map(({ y }) => y)) - 28;
    const width = Math.max(...atoms.map(({ x }, i) => x + padding(i))) - left;
    const height = Math.max(...atoms.map(({ y }) => y)) + 28 - top;
    const svg = node("svg", {
      role: "img", viewBox: [left, top, width, height].join(" "),
      "aria-label": describe(atoms, bonds, q.ringSize, review, direction)
    });
    svg.style.maxWidth = Math.round(width * 1.3) + "px";
    if (review) svg.style.height = Math.round(Math.min(246, height * 1.15)) + "px";

    for (const { a, b, order } of bonds) {
      const from = atoms[a], to = atoms[b];
      const dx = (to.x - from.x) / edge, dy = (to.y - from.y) / edge;
      const inRing = b < q.ringSize;
      // Use one edge and one shorter inner stroke for each ring double bond.
      const offsets = order === 1 ? [0] : order === 3 ? [-8, 0, 8] : inRing ? [0, direction * 10] : [-5, 5];
      for (const d of offsets) {
        const inset = inRing && d ? 9 : 0;
        const start = labels[a] ? 14 : inset;
        const end = labels[b] ? 14 : inset;
        svg.append(node("line", {
          x1: from.x + dx * start - dy * d, y1: from.y + dy * start + dx * d,
          x2: to.x - dx * end - dy * d, y2: to.y - dy * end + dx * d
        }));
      }
    }

    function text(x, y, label, red, size) {
      const el = node("text", { x, y: y + size * 0.34, "text-anchor": "middle" });
      el.style.fontSize = size + "px";
      el.style.fill = red ? "#ff5959" : "#ffe047";
      el.textContent = label;
      svg.append(el);
    }
    atoms.forEach(({ element, h, x, y }, i) => {
      if (!review && element === "C") svg.append(node("circle", { cx: x, cy: y, r: 5.5 }));
      if (review === "names" && i < q.ringSize) {
        const scale = (radius - 31) / radius;
        text(x * scale, y * scale, String(i + 1), true, q.ringSize === 6 ? 24 : 22);
      }
      if (!labels[i]) return;
      // Keep the carbon or oxygen aligned with the bond and hydrogens outside.
      const offset = (x < -1 ? -1 : 1) * (h === 1 ? 8 : h ? 13 : 0);
      text(x + offset, y, labels[i], review === "formulas" && element !== "C", 24);
    });
    return svg;
  };
})();
