const Drawing = (() => {
  "use strict";
  const M = Molecule;
  const ink = "#e3efff", mint = "#66efce", bg = "#08182c";
  const dot = (p, r, fill, extra = "") =>
    '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + fill + '" ' + extra + '/>';

  function bounds(m) {
    const x = m.atoms.map(a => a.x), y = m.atoms.map(a => a.y);
    const left = Math.min(...x), right = Math.max(...x), top = Math.min(...y), bottom = Math.max(...y);
    return { x: (left + right) / 2, y: (top + bottom) / 2, width: right - left, height: bottom - top };
  }

  function hit(m, p, scale) {
    let atom = -1, bond = -1, nearest = Math.min(22, 18 / scale);
    m.atoms.forEach((a, i) => {
      const d = M.distance(a, p);
      if (d < nearest) { atom = i; nearest = d; }
    });
    if (atom >= 0) return { atom, bond };
    nearest = Math.min(17, Math.max(10, 12 / scale));
    m.bonds.forEach(({ a, b }, i) => {
      const u = m.atoms[a], v = m.atoms[b];
      const t = ((p.x - u.x) * (v.x - u.x) + (p.y - u.y) * (v.y - u.y)) / M.distance(u, v) ** 2;
      if (t <= 0 || t >= 1) return;
      const d = M.distance(p, { x: u.x + (v.x - u.x) * t, y: u.y + (v.y - u.y) * t });
      if (d < nearest) { bond = i; nearest = d; }
    });
    return { atom, bond };
  }

  // Find the inner side of a ring by following the shortest alternate path.
  function ringSide(m, a, b) {
    const parent = new Map([[a, -1]]);
    for (const [i] of parent) {
      for (const next of M.neighbours(m, i)) {
        if (parent.has(next) || (i === a && next === b)) continue;
        parent.set(next, i);
        if (next !== b) continue;
        const p = m.atoms[a], q = m.atoms[b];
        let cross = 0;
        for (let j = i; j !== a; j = parent.get(j)) {
          const r = m.atoms[j];
          cross += (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
        }
        return Math.sign(cross);
      }
    }
    return 0;
  }

  function bondLines(m, edge, color = ink, weight = 3.4) {
    const { a, b, order } = edge;
    const p = m.atoms[a], q = m.atoms[b];
    const side = order === 2 ? ringSide(m, a, b) : 0;
    const offsets = order === 1 ? [0] : order === 3 ? [-8, 0, 8] : side ? [0, 9 * side] : [-4, 4];
    const size = M.distance(p, q);
    return '<g transform="translate(' + p.x + ' ' + p.y + ') rotate(' + M.angle(p, q) * 180 / Math.PI +
      ')" stroke="' + color + '" stroke-linecap="round" stroke-width="' + weight + '">' +
      offsets.map(y => {
        const inset = side && y ? Math.min(10, size / 4) : 0;
        return '<path d="M' + inset + ' ' + y + 'H' + (size - inset) + '"/>';
      }).join("") + '</g>';
  }

  // Put locants in open space, away from bond directions and the H subscript.
  function numberPosition(m, i, adjacent, visible, hydrogenSide) {
    const directions = adjacent.map(j => M.angle(m.atoms[i], m.atoms[j]));
    const preferred = M.directions(m, i)[0];
    let best, highest = -Infinity;
    for (let k = 0; k < 24; k++) {
      const theta = preferred + k * Math.PI / 12;
      const separation = Math.min(...directions.map(a => 1 - Math.cos(a - theta)));
      const nearH = hydrogenSide * Math.cos(theta) > .5 && Math.abs(Math.sin(theta)) < .76;
      const score = Math.min(separation, 1.1) + .03 * Math.cos(theta - preferred) - (nearH ? 2 : 0);
      if (score > highest) {
        highest = score;
        best = M.step({ x: 0, y: 0 }, theta, visible ? 30 : 23);
      }
    }
    return best;
  }

  function molecule(m, { labels = false, locants = [], mini = false, selected = -1 } = {}) {
    const h = M.hydrogens(m);
    const weight = mini ? 6 : 3.4;
    const parts = m.bonds.map((edge, i) =>
      '<g data-bond="' + i + '">' + bondLines(m, edge, ink, weight) + '</g>');
    const font = mini ? 35 : 21;
    m.atoms.forEach((p, i) => {
      const adjacent = M.neighbours(m, i);
      const carbon = p.el === "C";
      // An unlabelled collinear two-bond junction would disappear into a long line.
      const straight = adjacent.length === 2 && Math.cos(M.angle(p, m.atoms[adjacent[0]]) -
        M.angle(p, m.atoms[adjacent[1]])) < -.985;
      const visible = !carbon || labels || !adjacent.length || (straight &&
        !m.bonds.some(e => (e.a === i || e.b === i) && e.order === 3));
      const flip = adjacent.length === 1 ? m.atoms[adjacent[0]].x - p.x > 1 :
        Math.cos(M.directions(m, i)[0]) < -.4;
      parts.push('<g data-atom="' + i + '" data-el="' + p.el + '" transform="translate(' + p.x + ' ' + p.y + ')">');
      if (i === selected && !mini) {
        parts.push('<circle r="' + (visible ? 17 : 10) + '" fill="#174444" stroke="' + mint + '" stroke-width="1.7"/>');
      }
      if (visible) {
        const hydrogen = h[i] ? "H" + M.sub(h[i]) : "";
        const text = flip ? hydrogen + p.el : p.el + hydrogen;
        const shift = (flip ? -1 : 1) * font * (h[i] === 0 ? 0 : h[i] === 1 ? .36 : .57);
        parts.push('<text y="' + font * .34 + '" x="' + shift + '" font-family="Arial,sans-serif" font-size="' + font +
          '" font-weight="bold" text-anchor="middle" fill="currentColor" paint-order="stroke" stroke="' +
          (mini ? "#132f4f" : bg) + '" stroke-linejoin="round" stroke-width="8">' + text + '</text>');
      } else if (i === selected || straight) {
        parts.push('<circle r="' + (i === selected ? 4 : 3.1) + '" fill="' + (i === selected ? mint : ink) + '"/>');
      }
      if (locants[i]) {
        const pos = numberPosition(m, i, adjacent, visible, visible && h[i] ? (flip ? -1 : 1) : 0);
        parts.push('<text x="' + pos.x + '" y="' + (pos.y + 5) +
          '" text-anchor="middle" fill="#ffda84" font-size="16" font-weight="700" paint-order="stroke" stroke="' +
          bg + '" stroke-width="5">' + locants[i] + '</text>');
      }
      parts.push('</g>');
    });
    return parts.join("");
  }

  function thumbnail(m) {
    const box = bounds(m);
    const w = box.width + 100, h = box.height + 70;
    return '<svg aria-hidden="true" viewBox="' + [box.x - w/2, box.y - h/2, w, h].join(" ") + '">' +
      molecule(m, { mini: true }) + '</svg>';
  }

  function polygon(key) {
    const n = key === "benzene" ? 6 : +key.slice(1);
    const points = Array.from({ length: n }, (_, i) => {
      const p = M.step({ x: 15, y: 15 }, (i * 2 / n - .5 + (n === 4 ? .25 : 0)) * Math.PI, 13);
      return p.x + "," + p.y;
    });
    return '<svg aria-hidden="true" viewBox="0 0 30 30"><polygon points="' + points.join(" ") + '"/>' +
      (key === "benzene" ? '<circle cx="15" cy="15" r="6.7"/>' : "") + '</svg>';
  }
  return { dot, bounds, hit, bondLines, molecule, thumbnail, polygon };
})();
