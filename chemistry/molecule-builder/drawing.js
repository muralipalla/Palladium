const Drawing = (() => {
  "use strict";
  const M = Molecule;
  const ink = "#e3efff", mint = "#66efce", bg = "#08182c";
  const paperColors = {
    C: "#142438", O: "#bf2636", N: "#1556b3", S: "#926200",
    F: "#117340", Cl: "#117340", Br: "#a14113", I: "#6f36a3"
  };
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

  function bondLines(m, edge, color = ink, weight = 3.4, labels = false, crossed = false) {
    const { a, b, order } = edge;
    const p = m.atoms[a], q = m.atoms[b];
    let side = order === 2 ? ringSide(m, a, b) : 0;
    let insetA = true, insetB = true;
    // At a skeletal alkene bend, run one stroke right through the corner
    // and shorten its parallel partner. Leave a terminal end flush.
    if (order === 2 && !side && !labels && p.el === "C" && q.el === "C") {
      const left = M.neighbours(m, a).filter(i => i !== b);
      const right = M.neighbours(m, b).filter(i => i !== a);
      insetA = !!left.length;
      insetB = !!right.length;
      for (const i of [...left, ...right]) {
        const r = m.atoms[i];
        const cross = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
        if (Math.abs(cross) > .01) { side = Math.sign(cross); break; }
      }
    }
    const offsets = crossed ? [-6, 6] : order === 1 ? [0] : order === 3 ? [-8, 0, 8] : side ? [0, 9 * side] : [-4, 4];
    const size = M.distance(p, q);
    return '<g transform="translate(' + p.x + ' ' + p.y + ') rotate(' + M.angle(p, q) * 180 / Math.PI +
      ')" stroke="' + color + '" stroke-linecap="round" stroke-width="' + weight + '">' +
      offsets.map(y => {
        if (crossed) return '<path d="M0 ' + y + 'L' + size + ' ' + -y + '"/>';
        const inset = side && y ? Math.min(10, size / 4) : 0;
        return '<path d="M' + (insetA ? inset : 0) + ' ' + y + 'H' + (insetB ? size - inset : size) + '"/>';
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

  function stereoBond(m, edge, site, color, labels) {
    const a = site.center, b = edge.a === a ? edge.b : edge.a;
    const p = m.atoms[a], q = m.atoms[b];
    const length = M.distance(p, q);
    const start = labels ? Math.min(13, length / 4) : 0;
    const end = length - (labels || q.el !== "C" ? Math.min(14, length / 4) : 0);
    const transform = "translate(" + p.x + " " + p.y + ") rotate(" + M.angle(p, q) * 180 / Math.PI + ")";
    let paths = "";
    if (site.direction === "toward") {
      paths = '<path fill="' + color + '" d="M' + start + ' -1L' + end + ' -8v16L' + start + ' 1Z"/>';
    } else {
      const n = Math.max(4, Math.round((end - start) / 7));
      for (let i = 0; i <= n; i++) {
        const x = start + (end - start) * i / n, r = 1 + 7 * i / n;
        paths += '<path stroke="' + color + '" stroke-width="2.6" d="M' + x + ' ' + -r + 'V' + r + '"/>';
      }
    }
    return '<g data-wedge="' + site.direction + '" transform="' + transform + '">' + paths + '</g>';
  }

  function molecule(m, { labels = false, locants = [], highlight = [], mini = false, selected = -1, paper = false,
      sites = [], focus = -1, alkenes = [], focusBond = -1 } = {}) {
    const h = M.hydrogens(m);
    const line = paper ? paperColors.C : ink;
    const background = paper ? "#fff" : mini ? "#132f4f" : bg;
    const weight = mini ? 6 : 3.4;
    const violet = paper ? "#63309a" : "#d2b9ff";
    const gold = paper ? "#a45100" : "#ffc458";
    const trace = [];
    const occupied = [...m.atoms];
    const parts = m.bonds.map((edge, i) => {
      const site = sites.find(s => s.bond === i);
      const alkene = alkenes.find(s => s.bond === i);
      const parent = highlight[edge.a] && highlight[edge.b];
      if (parent) {
        const p = m.atoms[edge.a], q = m.atoms[edge.b];
        // A continuous band keeps the path visible through a selected
        // stereo bond, without obscuring individual strokes or wedges.
        const width = edge.order > 1 || site?.rs ? 27 : 16;
        trace.push('<path d="M' + p.x + ' ' + p.y + 'L' + q.x + ' ' + q.y + '" stroke-width="' + width + '"/>');
      }
      const color = site && site.center === focus ? mint : i === focusBond ? violet : parent ? gold : line;
      const paths = site?.rs ? stereoBond(m, edge, site, color, labels) :
        bondLines(m, edge, color, color === mint ? 5 : parent ? 4.2 : weight, labels, alkene && !alkene.ez);
      return '<g data-bond="' + i + '"' + (parent ? ' data-parent=""' : '') + '>' + paths + '</g>';
    });
    if (trace.length) parts.unshift('<g data-parent-trace="" fill="none" stroke="' + (paper ? "#ffb52e" : gold) +
      '" stroke-linecap="round" opacity="' + (paper ? .26 : .18) + '">' + trace.join("") + '</g>');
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
      const parent = highlight[i];
      parts.push('<g data-atom="' + i + '" data-el="' + p.el + '"' + (parent ? ' data-parent=""' : '') +
        ' transform="translate(' + p.x + ' ' + p.y + ')">');
      if (i === selected && !mini) {
        parts.push('<circle r="' + (visible ? 17 : 10) + '" fill="#174444" stroke="' + mint + '" stroke-width="1.7"/>');
      }
      if (visible) {
        const hydrogen = h[i] ? "H" + M.sub(h[i]) : "";
        const text = flip ? hydrogen + p.el : p.el + hydrogen;
        const shift = (flip ? -1 : 1) * font * (h[i] === 0 ? 0 : h[i] === 1 ? .36 : .57);
        parts.push('<text y="' + font * .34 + '" x="' + shift + '" font-family="Arial,sans-serif" font-size="' + font +
          '" font-weight="bold" text-anchor="middle" fill="' + (parent && carbon ? gold : paper ? paperColors[p.el] : "currentColor") +
          '" paint-order="stroke" stroke="' + background + '" stroke-linejoin="round" stroke-width="8">' + text + '</text>');
      } else if (i === selected || straight) {
        parts.push('<circle r="' + (i === selected ? 4 : 3.1) + '" fill="' + (i === selected ? mint : parent ? gold : line) + '"/>');
      }
      const site = sites.find(s => s.center === i);
      const descriptor = site?.rs || (site && focus >= 0 ? "?" : "");
      if (locants[i] || descriptor) {
        const pos = numberPosition(m, i, adjacent, visible, visible && h[i] ? (flip ? -1 : 1) : 0);
        occupied.push({ x: p.x + pos.x, y: p.y + pos.y });
        const mark = descriptor ? '<tspan data-rs="' + descriptor + '" font-style="italic" fill="' +
          (paper ? "#14685f" : mint) + '">' + descriptor + '</tspan>' : "";
        parts.push('<text x="' + pos.x + '" y="' + (pos.y + 5) +
          '" text-anchor="middle" fill="' + (paper ? "#955400" : "#ffda84") +
          '" font-size="16" font-weight="700" paint-order="stroke" stroke="' +
          background + '" stroke-width="5">' + (locants[i] || "") + mark + '</text>');
      }
      parts.push('</g>');
    });
    // Put the descriptor on the clearer side of the double bond, avoiding
    // existing atom numbers, R/S marks and the other E/Z labels.
    for (const { bond, ez } of alkenes) {
      if (!ez && focusBond < 0) continue;
      const { a, b } = m.bonds[bond], p = m.atoms[a], q = m.atoms[b];
      const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      const normal = M.angle(p, q) - Math.PI / 2;
      const options = [M.step(mid, normal, 23), M.step(mid, normal + Math.PI, 23)];
      const clearance = point => Math.min(...occupied.map(other => M.distance(point, other)));
      const pos = clearance(options[1]) > clearance(options[0]) + 1 ? options[1] : options[0];
      occupied.push(pos);
      parts.push('<text data-ez="' + (ez || "?") + '" x="' + pos.x + '" y="' + (pos.y + 6) +
        '" text-anchor="middle" font-size="18" font-weight="700" font-style="italic" fill="' + violet +
        '" paint-order="stroke" stroke="' + background + '" stroke-width="5">' + (ez || "?") + '</text>');
    }
    return parts.join("");
  }

  // Break long names at spaces or after a hyphen when possible. Measure the
  // actual font so digits, punctuation and wide letters all fit the page.
  function nameLines(ctx, name, width) {
    const lines = [];
    let line = "";
    for (const char of name) {
      if (ctx.measureText(line + char).width > width) {
        if (char === " ") { lines.push(line); line = ""; continue; }
        // Keep locants such as "2,4-" with the group they describe.
        const boundary = line.match(/^.*(?: |[a-z)]-)/i);
        const split = boundary?.[0].length || line.lastIndexOf("-") + 1 || line.length;
        lines.push(line.slice(0, split).trimEnd());
        line = line.slice(split);
      }
      line += char;
    }
    lines.push(line.trim());
    return lines;
  }

  // Use the same wrapping, type and formula subscripts for both exports.
  function captionBlock(ctx, name, formula, w, size, margin) {
    const font = "bold " + size + "px Arial,sans-serif";
    const lineHeight = size * 1.3, textWidth = w - 2 * margin;
    ctx.font = font;
    const lines = name ? nameLines(ctx, name, textWidth) : [];
    return {
      height: name ? (lines.length + 2) * lineHeight : 0,
      draw(top) {
        if (!name) return;
        ctx.textAlign = "center";
        ctx.font = font;
        ctx.fillStyle = paperColors.C;
        const first = top + size * .75;
        lines.forEach((line, i) => ctx.fillText(line, w / 2, first + i * lineHeight, textWidth));
        ctx.fillStyle = "#14685f";
        ctx.font = "bold " + size * .95 + 'px "Segoe UI","DejaVu Sans",sans-serif';
        ctx.fillText(formula, w / 2, first + lines.length * lineHeight + size * .15, textWidth);
      }
    };
  }

  function encodePNG(canvas) {
    return new Promise((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(Error("PNG encoding failed.")), "image/png"));
  }

  function modelPNG(frame, name, formula) {
    if (!name) return encodePNG(frame);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const block = captionBlock(ctx, name, formula, frame.width, 68, 88);
    canvas.width = frame.width;
    canvas.height = frame.height + Math.ceil(block.height);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(frame, 0, 0);
    block.draw(frame.height);
    return encodePNG(canvas);
  }

  // Render the molecule itself, independent of the canvas zoom, pan and
  // selection. Leave room around the outer atoms for hydrogens and locants.
  async function png(m, { labels, locants, highlight, name, sites, alkenes }) {
    const box = bounds(m);
    const w = Math.max(box.width + 132, name ? 250 : 0), h = box.height + 120;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const size = Math.min(26, Math.max(16, w / 21));
    const block = captionBlock(ctx, name, M.formula(m), w, size, 24);
    const total = h + block.height;
    const extent = Math.max(w, total);
    const scale = Math.min(3200 / extent, Math.max(5, 1500 / extent));
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(total * scale);
    const viewBox = [box.x - w / 2, box.y - h / 2, w, h].join(" ");
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif" width="' + canvas.width +
      '" height="' + Math.ceil(h * scale) + '" viewBox="' + viewBox + '">' +
      molecule(m, { labels, locants, highlight, sites, alkenes, paper: true }) + '</svg>';
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0);
      ctx.scale(scale, scale);
      block.draw(h);
      return await encodePNG(canvas);
    } finally {
      URL.revokeObjectURL(url);
    }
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
  return { dot, bounds, hit, bondLines, molecule, png, modelPNG, thumbnail, polygon };
})();
