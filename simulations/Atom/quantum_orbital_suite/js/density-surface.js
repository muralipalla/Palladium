import {clamp, inverseTable, radialR, realSphericalHarmonic} from './orbital-math.js';

// In a single radial lobe |R| increases to one peak and then decreases.
// Store each monotone branch from its low end toward that peak for fast inversion.
function radialBranch(start, peak, radial) {
  const samples = Float64Array.from({length:1025}, (_, i) =>
    Math.abs(radial(start + (peak - start) * i / 1024)));
  return amplitude => start + (peak - start) * inverseTable(samples, amplitude);
}

function radialLobes(profile) {
  const {n, l} = profile, radial = r => radialR(n, l, r);
  const far = profile.radiusAt(1 - 1e-12);
  const nodes = [0];
  let previous = radial(0), previousR = 0;
  for (let i = 1; i <= 2048 && nodes.length < n - l; i++) {
    const r = far * i / 2048, value = radial(r);
    if (value === 0) nodes.push(r);
    else if (previous * value < 0) {
      let lo = previousR, hi = r;
      for (let j = 0; j < 40; j++) {
        const mid = (lo + hi) / 2;
        if (previous * radial(mid) <= 0) hi = mid;
        else lo = mid;
      }
      nodes.push((lo + hi) / 2);
    }
    previousR = r;
    previous = value;
  }
  nodes.push(far);
  return nodes.slice(1).map((end, i) => {
    const start = nodes[i];
    let peak = 0;
    if (l > 0 || i > 0) {
      let lo = start, hi = end;
      for (let j = 0; j < 65; j++) {
        const delta = (hi - lo) / 3;
        if (Math.abs(radial(lo + delta)) < Math.abs(radial(hi - delta))) lo += delta;
        else hi -= delta;
      }
      peak = (lo + hi) / 2;
    }
    return {peak, signedPeak:radial(peak), inner:peak > start ? radialBranch(start, peak, radial) : null,
      outer:radialBranch(end, peak, radial)};
  });
}

function angularGrid(l, m, divisions) {
  const directions = [], faces = [], rings = [];
  const latitudes = 2 * Math.ceil(divisions / 4);
  for (let i = 0; i <= latitudes; i++) {
    const theta = Math.PI * i / latitudes, ring = [];
    for (let j = 0; j < divisions; j++) {
      if (j === 0 || (i > 0 && i < latitudes)) {
        const phi = 2 * Math.PI * j / divisions;
        directions.push({x:Math.sin(theta)*Math.cos(phi), y:Math.cos(theta), z:Math.sin(theta)*Math.sin(phi),
          harmonic:realSphericalHarmonic(l, m, theta, phi)});
      }
      ring.push(directions.length - 1);
    }
    rings.push(ring);
  }
  for (let i = 0; i < latitudes; i++) {
    for (let j = 0; j < divisions; j++) {
      const k = (j + 1) % divisions;
      const a = rings[i][j], b = rings[i + 1][j], c = rings[i + 1][k], d = rings[i][k];
      if (a !== d) faces.push(a, d, b);
      if (b !== c) faces.push(d, c, b);
    }
  }
  return {directions, faces};
}

export function makeOrbitalSurface(profile, divisions) {
  const {l, m, viewRadius, contourDensity} = profile;
  const amplitude = Math.sqrt(contourDensity);
  const {directions, faces} = angularGrid(l, m, divisions);
  const vertices = [], colors = [], indices = [];

  function addVertex(direction, radius, positive) {
    const distance = radius / viewRadius, index = vertices.length / 3;
    vertices.push(distance * direction.x, distance * direction.y, distance * direction.z);
    if (positive) colors.push(.008, .31, .96);
    else colors.push(1, .17, .008);
    return index;
  }

  for (const lobe of radialLobes(profile)) {
    const limit = amplitude / Math.abs(lobe.signedPeak);
    for (const sign of [-1, 1]) {
      const inside = directions.map(d => sign * d.harmonic > limit);
      if (!inside.includes(true)) continue;
      const positive = sign * lobe.signedPeak > 0;
      const pairs = [], seams = new Map();
      function pair(id) {
        if (!pairs[id]) {
          const d = directions[id], target = amplitude / Math.abs(d.harmonic);
          const outer = addVertex(d, lobe.outer(target), positive);
          pairs[id] = [outer, lobe.inner ? addVertex(d, lobe.inner(target), positive) : outer];
        }
        return pairs[id];
      }
      // Inner and outer sheets join at the radial peak where a direction just reaches the contour.
      function seam(a, b) {
        const key = Math.min(a,b) * directions.length + Math.max(a,b);
        if (seams.has(key)) return seams.get(key);
        const from = directions[a], to = directions[b];
        let lo = 0, hi = 1, direction;
        for (let i = 0; i < 16; i++) {
          const t = (lo + hi) / 2;
          const x = from.x + t*(to.x-from.x), y = from.y + t*(to.y-from.y), z = from.z + t*(to.z-from.z);
          const length = Math.hypot(x,y,z);
          direction = {x:x/length, y:y/length, z:z/length};
          const harmonic = realSphericalHarmonic(l, m, Math.acos(clamp(direction.y,-1,1)), Math.atan2(z,x));
          if ((sign * harmonic > limit) === inside[a]) lo = t;
          else hi = t;
        }
        const vertex = addVertex(direction, lobe.peak, positive), joined = [vertex, vertex];
        seams.set(key, joined);
        return joined;
      }
      function triangle(a,b,c) {
        indices.push(a[0], b[0], c[0]);
        if (lobe.inner) indices.push(c[1], b[1], a[1]);
      }
      for (let i = 0; i < faces.length; i += 3) {
        const a = faces[i], b = faces[i+1], c = faces[i+2];
        if (inside[a] && inside[b] && inside[c]) {
          triangle(pair(a),pair(b),pair(c));
        } else if (inside[a] || inside[b] || inside[c]) {
          const polygon = [];
          let previous = c;
          for (const id of [a,b,c]) {
            if (inside[id] !== inside[previous]) polygon.push(seam(previous,id));
            if (inside[id]) polygon.push(pair(id));
            previous = id;
          }
          triangle(polygon[0],polygon[1],polygon[2]);
          if (polygon.length === 4) triangle(polygon[0],polygon[2],polygon[3]);
        }
      }
    }
  }
  return {vertices:new Float32Array(vertices), colors:new Float32Array(colors), indices:new Uint32Array(indices)};
}
