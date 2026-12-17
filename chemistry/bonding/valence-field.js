import { vbBondedOffset, vbCHBondLength } from "./models.js";

// Smooth signed teaching functions in model units. Both the individual balloons
// and the bonding contours are level sets of these same functions. Each round
// Gaussian head has a narrow shoulder towards the atom and a node at u = 0.
export const vbIsoLevel = .32;
const balloonScale = .70;
function head(centre, radius, height, diffuse) {
  return { centre: centre * balloonScale, radius: radius * balloonScale, height, diffuse };
}
const pHead = head(1.16, .53, 1, .40);
const heads = {
  p: [pHead, pHead],
  hybrid: [head(.65, .43, 1, .18), head(.34, .235, .51, .18)]
};
const sWidth = .92 * balloonScale;
export const vbSRadius = sWidth * Math.sqrt(-Math.log(vbIsoLevel));

export function vbApproachPose(fraction) {
  return { close: Math.min(1, fraction / .76), combined: Math.min(1, Math.max(0, (fraction - .76) / .24)) };
}

export function vbAtomicField(kind, u, radialSquared) {
  if (kind === "s") return Math.exp(-(u * u + radialSquared) / (sWidth * sWidth));
  const { centre, radius, height, diffuse } = heads[kind][Number(u < 0)];
  const t = Math.abs(u) / centre, w2 = radius * radius;
  const distance = ((Math.abs(u) - centre) ** 2 + radialSquared) / w2;
  const head = (1 - diffuse) * Math.exp(-distance) + diffuse * Math.exp(-distance / 2.9);
  const shoulderDistance = (t - .43) / .51;
  const shoulder = .52 * Math.exp(-shoulderDistance * shoulderDistance - radialSquared / (.18 * w2));
  return Math.sign(u) * height * Math.tanh(t / .13) * (head + shoulder);
}

const profiles = new Map();
export function vbLobeProfile(kind, polarity) {
  const key = kind + polarity;
  if (profiles.has(key)) return profiles.get(key);
  const { centre, radius } = heads[kind][polarity];
  const sign = polarity ? -1 : 1;
  const amplitude = (u, r) => sign * vbAtomicField(kind, sign * u, r * r);
  function crossing(lo, hi, inside) {
    for (let i = 0; i < 27; i++) {
      const mid = (lo + hi) / 2;
      if (inside(mid)) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  const start = crossing(0, centre, u => amplitude(u, 0) < vbIsoLevel);
  const end = crossing(centre, centre + 3 * radius, u => amplitude(u, 0) > vbIsoLevel);
  const points = [];
  for (let i = 0; i <= 56; i++) {
    const u = start + (end - start) * (1 - Math.cos(Math.PI * i / 56)) / 2;
    const r = i === 0 || i === 56 ? 0 : crossing(0, 3 * radius, v => amplitude(u, v) > vbIsoLevel);
    points.push([u, r]);
  }
  const profile = { points, centre };
  profiles.set(key, profile);
  return profile;
}

// The partners face inward in σ and have parallel positive axes in π. A π field
// is tabulated along y; a rigid rotation about x gives the perpendicular π₂.
function partner(kind, side, x, y, z) {
  const dx = x - side * (kind === "ch" ? vbCHBondLength / 2 : vbBondedOffset);
  if (kind === "ch") return vbAtomicField(side < 0 ? "hybrid" : "s", dx, y*y + z*z);
  return kind === "p" ? vbAtomicField(kind, y, dx * dx + z * z)
    : vbAtomicField(kind, -side * dx, y * y + z * z);
}

const weights = new Map();
export function vbBondWeights(kind) {
  if (weights.has(kind)) return weights.get(kind);
  // y and z reflection leave A², B² and AB unchanged. Include both ends
  // of the x axis since the hybrid and 1s functions in C–H differ.
  let aa = 0, bb = 0, ab = 0;
  const step = .09;
  for (let i = -35; i < 35; i++) for (let j = 0; j < 35; j++) for (let k = 0; k < 35; k++) {
    const x = (i + .5)*step, y = (j + .5)*step, z = (k + .5)*step;
    const a = partner(kind, -1, x, y, z), b = partner(kind, 1, x, y, z);
    aa += a*a;
    bb += b*b;
    ab += a*b;
  }
  const norm = Math.sqrt(aa * bb), overlap = ab / norm;
  // Equal amounts of individually normalized orbitals. Express the result
  // in the geometric-mean amplitude units of the two teaching functions.
  const common = Math.sqrt(norm / (2 * (1 + overlap)));
  const pair = [common / Math.sqrt(aa), common / Math.sqrt(bb)];
  weights.set(kind, pair);
  return pair;
}

export function vbBondField(kind, x, y, z) {
  const [a, b] = vbBondWeights(kind);
  return a * partner(kind, -1, x, y, z) + b * partner(kind, 1, x, y, z);
}

// A lower contour reveals the bridge between the two side-on p orbitals.
export const vbBondLevel = kind => kind === "p" ? .20 : vbIsoLevel;

const surfaces = new Map();
export function vbBondSurfaces(kind) {
  if (surfaces.has(kind)) return surfaces.get(kind);
  const n = 53, half = (n - 1) / 2, step = .085, layer = n * n;
  const grid = new Float32Array(n ** 3);
  const coord = i => (i - half) * step;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    grid[x + n * y + layer * z] = vbBondField(kind, coord(x), coord(y), coord(z));
  }

  // A consistent tetrahedral subdivision shares every interpolated edge.
  // The centre-plane edges also supply the exact same mesh section in 2D.
  const tetrahedra = [[0,1,2,6], [0,2,3,6], [0,3,7,6], [0,7,4,6], [0,4,5,6], [0,5,1,6]];
  const corners = [0, 1, 1+n, n, layer, layer+1, layer+1+n, layer+n];
  function extract(sign) {
    const positions = [], normals = [], indices = [], edgeIndex = new Map(), cut = new Map();
    const threshold = vbBondLevel(kind), level = sign * threshold, h = .002;
    function vertex(a, b) {
      const key = Math.min(a, b) * grid.length + Math.max(a, b);
      if (edgeIndex.has(key)) return edgeIndex.get(key);
      const ax = coord(a % n), ay = coord(Math.floor(a / n) % n), az = coord(Math.floor(a / layer));
      const dx = coord(b % n) - ax, dy = coord(Math.floor(b / n) % n) - ay, dz = coord(Math.floor(b / layer)) - az;
      const aInside = sign * grid[a] > threshold;
      let lo = 0, hi = 1, t = (level - grid[a]) / (grid[b] - grid[a]);
      for (let j = 0; j < 12; j++) {
        const sample = vbBondField(kind, ax + t*dx, ay + t*dy, az + t*dz);
        if (Math.abs(sample - level) < .00001) break;
        if ((sign * sample > threshold) === aInside) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      const x = ax + t*dx, y = ay + t*dy, z = az + t*dz;
      const i = positions.length / 3;
      positions.push(x, y, z);
      const nx = sign * (vbBondField(kind, x-h, y, z) - vbBondField(kind, x+h, y, z));
      const ny = sign * (vbBondField(kind, x, y-h, z) - vbBondField(kind, x, y+h, z));
      const nz = sign * (vbBondField(kind, x, y, z-h) - vbBondField(kind, x, y, z+h));
      const length = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / length, ny / length, nz / length);
      edgeIndex.set(key, i);
      return i;
    }
    function triangle(a, b, c) {
      const i = 3*a, j = 3*b, k = 3*c;
      const bx = positions[j]-positions[i], by = positions[j+1]-positions[i+1], bz = positions[j+2]-positions[i+2];
      const cx = positions[k]-positions[i], cy = positions[k+1]-positions[i+1], cz = positions[k+2]-positions[i+2];
      const facing = (by*cz-bz*cy)*normals[i] + (bz*cx-bx*cz)*normals[i+1] + (bx*cy-by*cx)*normals[i+2];
      if (facing >= 0) indices.push(a, b, c);
      else indices.push(a, c, b);
      for (const [u, v] of [[a,b], [b,c], [c,a]]) {
        if (Math.abs(positions[3*u+2]) > 1e-8 || Math.abs(positions[3*v+2]) > 1e-8) continue;
        if (!cut.has(u)) cut.set(u, new Set());
        if (!cut.has(v)) cut.set(v, new Set());
        cut.get(u).add(v);
        cut.get(v).add(u);
      }
    }
    for (let z = 0; z < n-1; z++) for (let y = 0; y < n-1; y++) for (let x = 0; x < n-1; x++) {
      const base = x + n*y + layer*z;
      const inside = sign * grid[base] > threshold;
      if (corners.every(d => (sign * grid[base+d] > threshold) === inside)) continue;
      for (const tet of tetrahedra) {
        const yes = [], no = [];
        for (const corner of tet) {
          const id = base + corners[corner];
          (sign * grid[id] > threshold ? yes : no).push(id);
        }
        if (!yes.length || !no.length) continue;
        if (yes.length === 2) {
          const a = vertex(yes[0], no[0]), b = vertex(yes[0], no[1]);
          const c = vertex(yes[1], no[0]), d = vertex(yes[1], no[1]);
          triangle(a, b, c);
          triangle(b, d, c);
        } else {
          const [one, three] = yes.length === 1 ? [yes, no] : [no, yes];
          triangle(...three.map(id => vertex(one[0], id)));
        }
      }
    }
    const section = [], visited = new Set();
    for (const first of cut.keys()) {
      if (visited.has(first)) continue;
      const loop = [];
      let i = first;
      while (i !== undefined && !visited.has(i)) {
        visited.add(i);
        loop.push([positions[3*i], positions[3*i+1]]);
        i = [...cut.get(i)].find(j => !visited.has(j));
      }
      if (loop.length > 2) section.push(loop);
    }
    return { sign, positions: new Float32Array(positions), normals: new Float32Array(normals), indices, section };
  }
  // Show the continuous internuclear σ region and both phases of each π bond.
  const result = (kind === "p" ? [1, -1] : [1]).map(extract).filter(s => s.indices.length);
  surfaces.set(kind, result);
  return result;
}
