import { draw, label, line } from "./diagram.js";
import { vbAxes, vbSiteOrbitals, vbHybridDirections, vbInitialYaw, vbInitialTilt, vbSeparatedOffset, vbBondedOffset,
  vbCHSeparatedLength, vbCHBondLength, vbBondComponents, vbAllComponents, vbBondYaw, vbBondTilt } from "./models.js";
import { vbLobeProfile, vbSRadius, vbBondSurfaces, vbApproachPose } from "./valence-field.js";

const phases = ["#77e7f0", "#ffc97a"];
const hColor = "#c4a6ff", sigmaColor = "#91f4a9";

// Project circular sections of the same rounded surface used by Three.js.
function outline(profile, depth, scale) {
  const along = Math.sqrt(Math.max(0, 1 - depth * depth));
  const rings = profile.points.map(([u, r]) => ({ x: u * along * scale, r: r * scale, half: r * scale * Math.abs(depth) }));
  const min = Math.min(...rings.map(p => p.x - p.half)), max = Math.max(...rings.map(p => p.x + p.half));
  const top = [], bottom = [];
  let ring = 0;
  for (let i = 0; i <= 64; i++) {
    const x = min + (max - min) * i / 64;
    while (ring + 1 < rings.length - 1 && rings[ring + 1].x < x) ring++;
    const a = rings[ring], b = rings[ring + 1];
    let y = 0;
    if (x >= a.x && x <= b.x && b.x > a.x) y = a.r + (b.r-a.r) * (x-a.x)/(b.x-a.x);
    for (const p of rings) {
      if (p.half && Math.abs(x - p.x) < p.half) {
        const ratio = (x - p.x) / p.half;
        y = Math.max(y, p.r * Math.sqrt(1 - ratio * ratio));
      }
    }
    top.push(x.toFixed(2) + " " + (-y).toFixed(2));
    bottom.push(x.toFixed(2) + " " + y.toFixed(2));
  }
  return "M " + top.concat(bottom.reverse()).join(" L ") + " Z";
}

// Each displayed phase is a single balloon. Sample its projected upper and
// lower rims from the mesh edges so the narrower region between peaks survives.
const silhouettes = new WeakMap();
function silhouette(surface, basis) {
  if (!silhouettes.has(surface)) silhouettes.set(surface, new Map());
  const cache = silhouettes.get(surface), key = basis.flat().join(",");
  if (cache.has(key)) return cache.get(key);
  const { positions, indices } = surface, points = [], centre = [0, 0, 0];
  let left = Infinity, right = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const point = centre.map((_, axis) => basis[0][axis] * positions[i] + basis[1][axis] * positions[i+1] + basis[2][axis] * positions[i+2]);
    points.push(point);
    left = Math.min(left, point[0]);
    right = Math.max(right, point[0]);
    point.forEach((v, axis) => { centre[axis] += v; });
  }
  const columns = 160, step = (right - left) / columns;
  const top = Array(columns + 1).fill(Infinity), bottom = Array(columns + 1).fill(-Infinity);
  function edge([ax,ay], [bx,by]) {
    if (bx <= ax) return; // Each edge is visited in both directions by adjoining triangles.
    const first = Math.max(0, Math.ceil((ax-left) / step));
    const last = Math.min(columns, Math.floor((bx-left) / step));
    for (let i = first; i <= last; i++) {
      const y = ay + (by-ay) * (left + i*step - ax) / (bx-ax);
      top[i] = Math.min(top[i], y);
      bottom[i] = Math.max(bottom[i], y);
    }
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = points[indices[i]], b = points[indices[i+1]], c = points[indices[i+2]];
    edge(a,b);
    edge(b,c);
    edge(c,a);
  }
  const rim = values => values.map((y,i) => Number.isFinite(y) ? (left + i*step).toFixed(4) + " " + y.toFixed(4) : "").filter(Boolean);
  const path = "M " + rim(top).concat(rim(bottom).reverse()).join(" L ") + " Z";
  const result = { path, centre: centre.map(v => v / points.length) };
  cache.set(key, result);
  return result;
}

function endView(svg, components) {
  const x = 464, y = 243;
  label(svg, x, y - 29, "End view", { "font-size": 15 });
  line(svg, x - 22, y, x + 22, y, { "stroke-width": 1 });
  line(svg, x, y - 22, x, y + 22, { "stroke-width": 1 });
  for (const component of components.filter(i => i > 0)) {
    const second = component === 2;
    phases.forEach((color, i) => {
      const d = i ? 13 : -13;
      draw(svg, "ellipse", { cx: x + (second ? d : 0), cy: y + (second ? 0 : d),
        rx: second ? 10 : 5, ry: second ? 5 : 10, fill: color });
    });
  }
  draw(svg, "circle", { cx: x, cy: y, r: components.includes(0) ? 4.5 : 2.5, fill: components.includes(0) ? sigmaColor : "#fff" });
}

export function drawVBSchematic(svg, example, stage, component, focus, fraction) {
  svg.replaceChildren();
  const bonded = stage === "bonded", carbon = example.atom === "C", together = component === vbAllComponents;
  const { close, combined } = vbApproachPose(fraction);
  const scale = 54 + (example.pi ? 30 : 46) * close;
  const offset = vbSeparatedOffset + (vbBondedOffset - vbSeparatedOffset) * close;
  const yaw = carbon ? vbInitialYaw + (vbBondYaw - vbInitialYaw) * close : 0;
  const tilt = carbon ? vbInitialTilt + (vbBondTilt - vbInitialTilt) * close : 0;
  function project([x,y,z]) {
    const depth = x * Math.sin(yaw) + z * Math.cos(yaw);
    return [x * Math.cos(yaw) - z * Math.sin(yaw), depth * Math.sin(tilt) - y * Math.cos(tilt),
      depth * Math.cos(tilt) + y * Math.sin(tilt)];
  }
  const defs = draw(svg, "defs", {});
  function paint(color) {
    const id = "vb-gloss-" + color.slice(1);
    if (!defs.querySelector("#" + id)) {
      const grad = draw(defs, "radialGradient", { id, cx: "32%", cy: "27%", r: "77%" });
      for (const [offset, tone, alpha] of [[0, "#f5ffff", .95], [.12, color, .77], [.48, color, .44], [.83, color, .26], [1, color, .76]]) {
        draw(grad, "stop", { offset, "stop-color": tone, "stop-opacity": alpha });
      }
    }
    return { fill: "url(#" + id + ")", stroke: color, "stroke-width": 1.3 };
  }
  const shapes = [];
  function atom(symbol, centre, radius) {
    const [cx,cy,depth] = centre, x = 260 + scale*cx, y = 135 + scale*cy;
    const h = symbol === "H", r = radius * scale;
    shapes.push({ depth, paint() {
      draw(svg, "circle", { cx: x, cy: y, r, fill: h ? "#e4e7ec" : "#24364e", "data-atom": symbol });
      draw(svg, "circle", { cx: x, cy: y, r, ...paint(h ? "#f3f1e8" : "#9aafc9") });
      label(svg, x, y, symbol, { "font-size": 1.1 * r, fill: h ? "#1c293d" : "#fff" });
    } });
  }
  function bond(kind, id, origin, axes, colors) {
    const basis = axes.map(project);
    for (const surface of vbBondSurfaces(kind)) {
      const contour = silhouette(surface, basis), centre = contour.centre.map((v, i) => v + origin[i]);
      const color = colors[Number(surface.sign < 0)];
      shapes.push({ depth: centre[2], paint() {
        const pi = id.startsWith("π");
        draw(svg, "path", { d: contour.path, ...paint(color), "vector-effect": "non-scaling-stroke", opacity: together && pi ? .66 * combined : combined,
          transform: "translate(" + (260 + scale * origin[0]) + " " + (135 + scale * origin[1]) + ") scale(" + scale + ")",
          "data-bond": id, "data-bond-phase": surface.sign });
        if (id !== "C–H" && combined > .75) {
          const phase = surface.sign > 0 ? "+" : "−";
          const symbol = together ? pi ? (example.pi === 1 ? "π" : id) + (surface.sign > 0 ? "⁺" : "⁻") : "σ" : phase;
          label(svg, 260 + scale*centre[0], 135 + scale*centre[1], symbol, { "font-size": 13, stroke: "#213445", "stroke-width": 2, "paint-order": "stroke" });
        }
      } });
    }
  }
  if (bonded && component > 0) {
    const [ax,ay] = project([offset + .72, 0, 0]);
    line(svg, 260-scale*ax, 135-scale*ay, 260+scale*ax, 135+scale*ay, { stroke: "#a8b8c9", "stroke-width": 1.2, "stroke-dasharray": "5 5" });
  }
  for (const side of [-1, 1]) {
    const [cx, cy, cz] = project([side * offset, 0, 0]);
    const x = 260 + scale * cx, y = 135 + scale * cy;
    atom(example.atom, [cx,cy,cz], carbon ? .235 : .255);
    if (carbon && stage !== "unbonded") {
      const distance = vbCHSeparatedLength + (vbCHBondLength - vbCHSeparatedLength) * close;
      for (const dir of vbHybridDirections(example, side).slice(1)) {
        const projected = project(dir), site = [cx,cy,cz];
        const h = site.map((v,i) => v + projected[i]*distance);
        atom("H", h, .19);
        if (combined < 1) shapes.push({ depth: h[2] + .01, paint() {
          draw(svg, "circle", { cx: 260 + scale*h[0], cy: 135 + scale*h[1], r: vbSRadius * scale,
            ...paint(hColor), opacity: 1 - combined, "data-source": "H 1s" });
        } });
        if (combined > 0) {
          const [dx,dy,dz] = dir, length = Math.hypot(dx,dy);
          const normal = [-dy/length, dx/length, 0], binormal = [-dz*normal[1], dz*normal[0], length];
          bond("ch", "C–H", site.map((v,i) => v + projected[i]*vbCHBondLength/2), [dir, normal, binormal], [hColor]);
        }
      }
    }
    if (combined >= 1) continue;
    for (const orbital of vbSiteOrbitals(example, stage, component, side, focus)) {
      const spherical = orbital.kind === "s", dir = orbital.direction;
      for (const polarity of spherical ? [0] : [0, 1]) {
        const [dx, dy, dz] = project(dir.map(v => polarity ? -v : v));
        const profile = spherical ? null : vbLobeProfile(orbital.kind, polarity);
        const attrs = spherical ? { cx: x, cy: y, r: vbSRadius * scale } : {
          d: outline(profile, dz, scale),
          transform: "translate(" + x + " " + y + ") rotate(" + Math.atan2(dy, dx) * 180 / Math.PI + ")"
        };
        const axial = bonded && together && orbital.kind === "hybrid" && dir[0] === -side && !polarity;
        const color = carbon && stage === "unbonded" ? vbAxes[orbital.axis].color : axial ? sigmaColor : phases[polarity];
        const markAt = spherical ? .66 * vbSRadius : profile.centre;
        shapes.push({ depth: cz + dz * markAt, paint() {
          draw(svg, spherical ? "circle" : "path", { ...attrs, ...paint(color), opacity: 1 - combined, "data-source": orbital.kind });
          if (combined < .5 && !(orbital.kind === "hybrid" && polarity)) {
            label(svg, x + dx * markAt * scale, y + dy * markAt * scale, polarity ? "−" : "+", { "font-size": 12 });
          }
        } });
      }
    }
  }
  if (combined > 0) {
    for (const i of vbBondComponents(example, component)) {
      const basis = i === 2 ? [[1,0,0],[0,0,1],[0,-1,0]] : [[1,0,0],[0,1,0],[0,0,1]];
      bond(carbon ? i ? "p" : "hybrid" : "s", ["σ","π₁","π₂"][i], [0,0,0], basis,
        together && !i ? [sigmaColor] : phases);
    }
  }
  shapes.sort((a, b) => a.depth - b.depth).forEach(s => s.paint());
  if (bonded && component !== 0 && example.pi === 2) endView(svg, vbBondComponents(example, component));
}
