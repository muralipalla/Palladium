// Coordinates are schematic. A tetrahedral assignment stores local parity
// relative to atom indices, never an R/S label or a screen direction.
const Molecule = (() => {
  "use strict";
  const length = 76;
  const valence = { C: 4, O: 2, N: 3, S: 2, F: 1, Cl: 1, Br: 1, I: 1 };
  const atomicNumber = { C: 6, O: 8, N: 7, S: 16, F: 9, Cl: 17, Br: 35, I: 53 };
  const groups = {
    OH: ["–OH", "Hydroxyl", "O"],
    NH2: ["–NH₂", "Amino", "N"],
    O: ["=O", "Carbonyl", "O"],
    CHO: ["–CHO", "Formyl", "C"],
    COOH: ["–COOH", "Carboxyl", "C"],
    CN: ["–C≡N", "Cyano", "C"],
    OMe: ["–OCH₃", "Methoxy", "O"],
    CONH2: ["–CONH₂", "Amide", "C"],
    SH: ["–SH", "Thiol", "S"],
    COOMe: ["–COOCH₃", "Ester", "C"]
  };
  for (const atom of ["F", "Cl", "Br", "I"]) groups[atom] = [atom, atom, atom];

  const empty = () => ({ atoms: [], bonds: [], active: -1 });
  const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const angle = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
  const step = (p, a, r = length) => ({ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) });
  const turn = Math.PI / 3;
  const sub = n => n > 1 ? String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "";

  function neighbours(m, i) {
    return m.bonds.filter(e => e.a === i || e.b === i).map(e => e.a === i ? e.b : e.a);
  }

  function hydrogens(m) {
    const h = m.atoms.map(atom => valence[atom.el]);
    for (const { a, b, order } of m.bonds) {
      h[a] -= order;
      h[b] -= order;
    }
    return h;
  }

  function formula(m) {
    const count = { H: hydrogens(m).reduce((sum, n) => sum + n, 0) };
    for (const { el } of m.atoms) count[el] = (count[el] || 0) + 1;
    const symbols = Object.keys(count).sort();
    const order = count.C ? ["C", "H", ...symbols.filter(s => s !== "C" && s !== "H")] : symbols;
    return order.filter(s => count[s]).map(s => s + sub(count[s])).join("");
  }

  function connected(m) {
    if (!m.atoms.length) return false;
    const seen = new Set([0]);
    for (const i of seen) for (const j of neighbours(m, i)) seen.add(j);
    return seen.size === m.atoms.length;
  }

  function toIR(m, alkenes = alkeneSites(m)) {
    const h = hydrogens(m);
    const ir = {
      nazuchem_ir: 1,
      atoms: m.atoms.map(({ el }, i) => ({ element: atomicNumber[el], hydrogens: h[i] })),
      bonds: m.bonds.map(({ a, b, order }) => ({ atoms: [a, b], order: ["", "single", "double", "triple"][order] }))
    };
    // The parser expands H at tetrahedral centres. Match its representation
    // so the round trip can compare all four neighbours, including H.
    m.atoms.forEach(({ parity }, center) => {
      if (!parity) return;
      const refs = neighbours(m, center).sort((a, b) => a - b);
      if (h[center] === 1) {
        ir.atoms[center].hydrogens = 0;
        const hydrogen = ir.atoms.push({ element: 1, hydrogens: 0 }) - 1;
        ir.bonds.push({ atoms: [center, hydrogen], order: "single" });
        refs.push(hydrogen);
      }
      (ir.stereo ||= []).push({ kind: "tetrahedral", center, neighbors: refs,
        winding: parity === 1 ? "clockwise" : "anticlockwise" });
    });
    // The naming engine needs the relationship between two named neighbours,
    // which need not be the two higher-priority groups.
    for (const { bond, refs, relation, ez } of alkenes) {
      if (ez) (ir.stereo ||= []).push({ kind: "double_bond", bond, refs, relation });
    }
    return ir;
  }

  function graphFor(m, wedges = new Map(), mapAtoms = false) {
    const graph = new OCL.Molecule(m.atoms.length, m.bonds.length);
    m.atoms.forEach(({ el, x, y }, i) => {
      const j = graph.addAtom(atomicNumber[el]);
      if (mapAtoms) graph.setAtomMapNo(j, i + 1);
      graph.setAtomX(j, x);
      graph.setAtomY(j, y);
    });
    m.bonds.forEach(({ a, b, order }, i) => {
      const wedge = wedges.get(i);
      if (!wedge) graph.setBondOrder(graph.addBond(a, b), order);
      else {
        const bond = graph.addBond(wedge.center, wedge.center === a ? b : a);
        graph.setBondType(bond, wedge.direction === "away" ? OCL.Molecule.cBondTypeDown : OCL.Molecule.cBondTypeUp);
      }
    });
    return graph;
  }

  function stereoSites(m) {
    if (typeof OCL === "undefined" || !connected(m) || m.atoms.length < 4) return [];
    const G = OCL.Molecule;
    const plain = graphFor(m);
    plain.ensureHelperArrays(G.cHelperCIP);
    const wedges = new Map();
    m.atoms.forEach(({ el }, center) => {
      if (el !== "C" || !plain.isAtomStereoCenter(center) || plain.isAtomParityPseudo(center)) return;
      const adjacent = m.bonds.flatMap(({ a, b, order }, i) =>
        order === 1 && (a === center || b === center) ? [i] : []);
      if (adjacent.length < 3) return;
      const preferred = plain.getAtomPreferredStereoBond(center);
      const bond = [preferred, ...adjacent].find(i => adjacent.includes(i) && !wedges.has(i));
      if (bond !== undefined) wedges.set(bond, { center, bond, direction: "toward" });
    });
    if (!wedges.size) return [];

    // A solid wedge may mean either R or S. Probe this particular projection
    // to find its local parity, then restore any assignments after a redraw.
    const probe = graphFor(m, wedges);
    probe.ensureHelperArrays(G.cHelperCIP);
    const sites = [];
    for (const site of wedges.values()) {
      const { center } = site;
      const toward = probe.getAtomParity(center);
      if (![G.cAtomParity1, G.cAtomParity2].includes(toward) || probe.isAtomParityPseudo(center)) continue;
      const parity = m.atoms[center].parity;
      site.toward = toward;
      site.direction = !parity ? "flat" : parity === toward ? "toward" : "away";
      sites.push(site);
    }
    const assigned = sites.filter(s => s.direction !== "flat");
    if (assigned.length) {
      const actual = graphFor(m, new Map(assigned.map(s => [s.bond, s])));
      actual.ensureHelperArrays(G.cHelperCIP);
      for (const site of assigned) {
        const i = site.center;
        if (actual.getAtomParity(i) !== m.atoms[i].parity || actual.isAtomParityPseudo(i)) continue;
        const cip = actual.getAtomCIPParity(i);
        if (cip === G.cAtomCIPParityRorM) site.rs = "R";
        if (cip === G.cAtomCIPParitySorP) site.rs = "S";
      }
    }
    return sites;
  }

  function setStereo(m, site, direction) {
    const next = structuredClone(m);
    const atom = next.atoms[site.center];
    if (direction === "flat") delete atom.parity;
    else atom.parity = direction === "toward" ? site.toward : 3 - site.toward;
    return validate(next, true);
  }

  function alkeneSites(m) {
    const isCC = ({ a, b, order }) => order === 2 && m.atoms[a].el === "C" && m.atoms[b].el === "C";
    if (typeof OCL === "undefined" || !m.bonds.some(isCC) || !connected(m)) return [];
    const G = OCL.Molecule;
    const assigned = m.atoms.some(a => a.parity) ? stereoSites(m).filter(s => s.rs) : [];
    const graph = graphFor(m, new Map(assigned.map(s => [s.bond, s])));
    graph.ensureHelperArrays(G.cHelperCIP);
    const sites = [];
    m.bonds.forEach((edge, bond) => {
      if (!isCC(edge) || graph.isAromaticBond(bond) || graph.isBondParityPseudo(bond)) return;
      const ring = graph.getBondRingSize(bond);
      if ((ring && ring < 8) || graph.getBondParity(bond) === G.cBondParityNone) return;
      const { a, b } = edge;
      const ends = [a, b].map(i => neighbours(m, i).filter(j => j !== a && j !== b));
      if (ends.some(list => !list.length || list.length > 2)) return;
      // Exclude cumulated double bonds. Their stereochemistry isn't local
      // to one C=C. OpenChemLib also rejects symmetry-equivalent ligands.
      if (m.bonds.some((e, i) => i !== bond && e.order !== 1 &&
          [e.a, e.b].some(j => j === a || j === b))) return;
      const axis = angle(m.atoms[a], m.atoms[b]);
      const sides = ends.map((list, i) => list.map(j => {
        const sine = Math.sin(angle(m.atoms[i ? b : a], m.atoms[j]) - axis);
        return Math.abs(sine) < .15 ? 0 : Math.sign(sine);
      }));
      // A nearly collinear bond, or two substituents on the same side
      // at one end, gives no reliable configuration in the original sketch.
      const clear = sides.every(s => !s.includes(0) && s[0] !== s[1]);
      const cip = graph.getBondCIPParity(bond);
      const geometry = !clear ? "" : cip === G.cBondCIPParityEorP ? "E" : cip === G.cBondCIPParityZorM ? "Z" : "";
      sites.push({
        bond, refs: ends.map(list => list[0]), ring, geometry, ez: edge.unspecified ? "" : geometry,
        relation: sides[0][0] === sides[1][0] ? "cis" : "trans"
      });
    });
    return sites;
  }

  function setAlkene(m, bond, choice) {
    const site = alkeneSites(m).find(s => s.bond === bond);
    if (!site || !["E", "Z", ""].includes(choice)) throw Error("Choose a stereogenic double bond.");
    const next = structuredClone(m);
    if (!choice) {
      next.bonds[bond].unspecified = true;
      return next;
    }
    delete next.bonds[bond].unspecified;
    if (site.geometry === choice) return next;
    // First regularise an ambiguous projection. Only an explicit selection
    // may resolve it. Recheck the final geometry instead of trusting a flag.
    if (!site.geometry) {
      const regular = tidy(next);
      const resolved = alkeneSites(regular).find(s => s.bond === bond);
      if (!resolved?.geometry) throw Error("Move the substituents clear of the double bond and try again.");
      return setAlkene(regular, bond, choice);
    }
    return tidy(next, bond);
  }

  // On an open chain choose a long carbon backbone before placing branches.
  // Two walks to the farthest end give a tree diameter. Break equivalent
  // choices by sketch position so reversing the click order has no effect.
  function zigzag(m, sites, invertBond) {
    if (m.bonds.length !== m.atoms.length - 1) return;
    const adjacent = m.atoms.map(() => []);
    m.bonds.forEach(({ a, b, order }, bond) => {
      adjacent[a].push({ to: b, order, bond });
      adjacent[b].push({ to: a, order, bond });
    });
    const leftFirst = (i, j) => m.atoms[i].x - m.atoms[j].x || m.atoms[i].y - m.atoms[j].y;
    function tree(i, prev, from = i) {
      // When two arms are equivalent, retain the one that already extends
      // the zigzag horizontally. Tidying a second time should not swap them.
      const span = child => Math.abs(m.atoms[child.end].x - m.atoms[from].x);
      const rank = (a, b) => b.score - a.score || b.order - a.order ||
        atomicNumber[m.atoms[b.to].el] - atomicNumber[m.atoms[a.to].el];
      const children = adjacent[i].filter(e => e.to !== prev)
        .map(e => ({ ...e, ...tree(e.to, i, from) }))
        .sort((a, b) => rank(a, b) || span(b) - span(a) || leftFirst(a.to, b.to));
      if (prev >= 0 && children.length === 3 && !rank(children[1], children[2])) {
        const alignment = e => Math.cos(angle(m.atoms[prev], m.atoms[i]) - angle(m.atoms[i], m.atoms[e.to]));
        if (alignment(children[1]) < alignment(children[2])) [children[1], children[2]] = [children[2], children[1]];
      }
      const weight = m.atoms[i].el === "C" ? m.atoms.length + 1 : 1;
      return { children, score: weight + (children[0]?.score || 0), end: children[0]?.end ?? i };
    }
    const first = m.atoms.reduce((best, _, i) => leftFirst(i, best) < 0 ? i : best, 0);
    const start = tree(first, -1).end;
    const root = tree(start, -1);
    const points = [];
    points[start] = { x: 0, y: 0 };
    const assigned = new Map(sites.filter(s => s.ez).map(s => [s.bond, s]));
    let bent = false, folded = false;
    function extend(i, prev, incoming, heading, lastTurn, main, mirror) {
      const { children, order, bond, to } = incoming;
      points[to] = step(points[i], heading);
      if (!children.length) return;
      const next = children[0];
      // A linear sp segment carries the last bend through to the next
      // corner. It never consumes an alternating turn.
      if (order === 3 || next.order === 3 || (order === 2 && next.order === 2)) {
        extend(to, i, next, heading, lastTurn, main, mirror);
        return;
      }
      if (main) bent = true;
      let bend = -lastTurn;
      const site = assigned.get(bond);
      if (site) {
        // Use the sides of the actual chain neighbours. A higher-priority
        // branch (e.g. chlorine) can reverse the E/Z letter for this path.
        const changedEnd = site.refs.includes(prev) !== site.refs.includes(next.to);
        const sameSide = (site.relation === "cis") !== changedEnd;
        if (sameSide !== (bond === invertBond)) {
          bend = lastTurn;
          if (main) folded = true;
        }
      }
      children.forEach((child, k) => {
        // The main path turns 60° (a 120° bond angle). Distribute side
        // branches over the remaining 240° sector.
        const delta = bend * (1 - 4 * k / children.length);
        const flip = k && mirror && child.order === 1 ? -1 : 1;
        extend(to, i, child, heading + delta, flip * Math.sign(delta) * turn, main && k === 0, mirror);
      });
    }
    // Try the other bend at flexible branches before handing crowded
    // structures or overlapping cis chains to the general layout engine.
    function fits(mirror) {
      extend(start, -1, root.children[0], -turn / 2, -turn, true, mirror);
      for (let i = 0; i < points.length; i++) for (let j = 0; j < i; j++) {
        if (distance(points[i], points[j]) < .8 * length) return false;
      }
      return true;
    }
    if (!fits(false) && !fits(true)) return;
    // Keep the two slopes at ±30° for ordinary chains. Centre a bent
    // backbone or a wholly linear molecule about a horizontal axis.
    const axis = bent && !folded ? 0 : Math.round(angle(points[start], points[root.end]) / (turn / 2));
    return { points, axis };
  }

  // Atom maps preserve indices through the general layout used for rings.
  function generalLayout(m, invertBond) {
    const graph = graphFor(m, new Map(), true);
    graph.ensureHelperArrays(OCL.Molecule.cHelperParities);
    if (invertBond >= 0) {
      const G = OCL.Molecule;
      const parity = graph.getBondParity(invertBond);
      graph.setBondParity(invertBond, parity === G.cBondParityEor1 ? G.cBondParityZor2 : G.cBondParityEor1, false);
      graph.setParitiesValid(0);
    }
    graph.inventCoordinates();
    const points = [];
    for (let j = 0; j < m.atoms.length; j++) {
      const i = graph.getAtomMapNo(j) - 1;
      const x = graph.getAtomX(j), y = graph.getAtomY(j);
      if (!m.atoms[i] || points[i] || graph.getAtomicNo(j) !== atomicNumber[m.atoms[i].el] ||
          !Number.isFinite(x) || !Number.isFinite(y)) throw Error("Invalid atom positions.");
      points[i] = { x, y };
    }
    return { points };
  }

  function tidy(m, invertBond = -1) {
    if (!m.bonds.length || !connected(m)) return m;
    const beforeEZ = alkeneSites(m);
    const { points, axis } = zigzag(m, beforeEZ, invertBond) || generalLayout(m, invertBond);
    const sizes = m.bonds.map(({ a, b }) => distance(points[a], points[b])).sort((a, b) => a - b);
    const scale = length / sizes[Math.floor(sizes.length / 2)];
    if (!Number.isFinite(scale)) throw Error("Invalid bond lengths.");
    // Keep the sketch's centre. Of the standard orientations (30° steps
    // and their reflections), pick the one that moves the atoms least.
    const centre = atoms => ({
      x: atoms.reduce((sum, p) => sum + p.x, 0) / atoms.length,
      y: atoms.reduce((sum, p) => sum + p.y, 0) / atoms.length
    });
    const before = centre(m.atoms), after = centre(points);
    const result = structuredClone(m);
    let best = Infinity;
    for (const sign of [1, -1]) {
      for (let k = 0; k < 12; k++) {
        if (axis !== undefined && (k + sign * axis) % 6 !== 0) continue;
        const cos = scale * Math.cos(k * turn / 2), sin = scale * Math.sin(k * turn / 2);
        const positions = points.map(p => {
          const x = p.x - after.x, y = sign * (p.y - after.y);
          return { x: before.x + x * cos - y * sin, y: before.y + x * sin + y * cos };
        });
        const cost = positions.reduce((sum, p, i) => sum + distance(p, m.atoms[i]) ** 2, 0);
        // A straight sketch can have equally close mirror images. Ignore
        // rounding differences caused by summing the atoms in reverse.
        if (best === Infinity || cost < best - 1e-10 * Math.max(1, best)) {
          best = cost;
          result.atoms.forEach((p, i) => Object.assign(p, positions[i]));
        }
      }
    }
    if (!Number.isFinite(best)) throw Error("Invalid sketch coordinates.");
    for (const site of beforeEZ) {
      if (!site.ez) result.bonds[site.bond].unspecified = true;
    }
    const afterEZ = alkeneSites(result);
    for (const { bond, ez } of beforeEZ) {
      const expected = bond === invertBond ? (ez === "E" ? "Z" : "E") : ez;
      if (afterEZ.find(s => s.bond === bond)?.ez !== expected) {
        throw Error("Cannot show that double-bond geometry safely. Try adjusting the sketch.");
      }
    }
    return validate(result, true);
  }

  function add(m, point, el = "C", from = -1, order = 1) {
    const i = m.atoms.push({ ...point, el }) - 1;
    if (from >= 0) {
      delete m.atoms[from].parity;
      m.bonds.push({ a: from, b: i, order });
    }
    return i;
  }

  function connect(m, a, b, order) {
    if (a === b) throw Error("Choose two different atoms.");
    const edge = m.bonds.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
    if (edge?.order === order) return;
    delete m.atoms[a].parity;
    delete m.atoms[b].parity;
    if (edge) {
      edge.order = order;
      delete edge.unspecified;
    }
    else m.bonds.push({ a, b, order });
  }

  function erase(m, atom, bond) {
    if (atom >= 0) {
      for (const j of neighbours(m, atom)) delete m.atoms[j].parity;
      m.atoms.splice(atom, 1);
      m.bonds = m.bonds.filter(e => e.a !== atom && e.b !== atom);
      for (const e of m.bonds) {
        if (e.a > atom) e.a--;
        if (e.b > atom) e.b--;
      }
      if (m.active === atom) m.active = m.atoms.length - 1;
      else if (m.active > atom) m.active--;
    } else if (bond >= 0) {
      const [{ a, b }] = m.bonds.splice(bond, 1);
      delete m.atoms[a].parity;
      delete m.atoms[b].parity;
    }
  }

  function validate(m, preserveStereo = false) {
    const over = hydrogens(m).findIndex(n => n < 0);
    if (over >= 0) {
      const { el } = m.atoms[over];
      throw Error(el + " has a valence of " + valence[el] + " here. Choose another atom or lower the bond order.");
    }
    for (let i = 0; i < m.atoms.length; i++) {
      for (let j = 0; j < i; j++) {
        if (distance(m.atoms[i], m.atoms[j]) < 36) throw Error("Those atoms are too close. Leave more space or move an atom.");
      }
      // A bond passing through an unrelated atom would show a false connection.
      for (const { a, b } of m.bonds) {
        if (i === a || i === b) continue;
        const p = m.atoms[i], u = m.atoms[a], v = m.atoms[b];
        const dx = v.x - u.x, dy = v.y - u.y;
        const t = ((p.x - u.x) * dx + (p.y - u.y) * dy) / (dx * dx + dy * dy);
        if (t > 0 && t < 1 && distance(p, { x: u.x + t * dx, y: u.y + t * dy }) < 14) {
          throw Error("That bond would pass through another atom. Try a different direction.");
        }
      }
    }
    if (m.atoms.some(a => a.parity)) {
      const sites = stereoSites(m);
      m.atoms.forEach((a, i) => {
        if (!a.parity || sites.some(s => s.center === i && s.rs)) return;
        if (preserveStereo) throw Error("Cannot show that configuration here. Try a different layout.");
        delete a.parity; // An edit may have made two substituents identical.
      });
    }
    return m;
  }

  // Prefer a continuation at 120°, a straight line at a triple bond, and
  // the largest open sector at a branch or ring junction.
  function directions(m, i) {
    const origin = m.atoms[i];
    const angles = neighbours(m, i).map(j => angle(origin, m.atoms[j])).sort((a,b) => a - b);
    if (!angles.length) return [-turn / 2];
    if (angles.length === 1) {
      const a = angles[0];
      const triple = m.bonds.some(e => e.order === 3 && (e.a === i || e.b === i));
      return triple ? [a + Math.PI] : [a + 2 * turn, a - 2 * turn, a + Math.PI];
    }
    return angles.map((a, k) => {
      const gap = (angles[k + 1] ?? angles[0] + 2 * Math.PI) - a;
      return { gap, mid: a + gap / 2 };
    }).sort((a,b) => b.gap - a.gap).map(sector => sector.mid);
  }

  function attach(m, anchor, direction, key, side) {
    const root = add(m, step(m.atoms[anchor], direction), groups[key][2], anchor, key === "O" ? 2 : 1);
    const branch = (i, offset, el, order) => add(m, step(m.atoms[i], direction + side * offset * turn), el, i, order);
    if (key === "CN") branch(root, 0, "N", 3);
    if (key === "OMe") branch(root, 1, "C", 1);
    if (["CHO", "COOH", "CONH2", "COOMe"].includes(key)) {
      branch(root, -1, "O", 2);
      if (key !== "CHO") {
        const end = branch(root, 1, key === "CONH2" ? "N" : "O", 1);
        if (key === "COOMe") branch(end, 0, "C", 1);
      }
    }
    m.active = anchor;
  }

  // A fused benzene may meet an existing benzene along either Kekulé edge.
  // If it is a single edge, flip the alternating ring so both junctions
  // keep a bond-order sum of four after the two new single bonds are added.
  function alignBenzene(m, edge) {
    if (edge.order !== 1) return;
    function find(i, path, seen) {
      if (path.length === 6) return i === edge.a ? path : null;
      if (seen.includes(i)) return null;
      for (const next of m.bonds) {
        if (next.order !== (path.length % 2 ? 2 : 1) || (next.a !== i && next.b !== i)) continue;
        const j = next.a === i ? next.b : next.a;
        if (m.atoms[j].el !== "C") continue;
        const cycle = find(j, [...path, next], [...seen, i]);
        if (cycle) return cycle;
      }
    }
    const ring = find(edge.b, [edge], [edge.a]);
    if (ring) for (const e of ring) e.order = 3 - e.order;
  }

  // With a shared edge, construct the other n−2 vertices on one side of it.
  // For benzene, match the alternating pattern to the shared bond order.
  function ring(m, key, center, direction, edge, side) {
    const benzene = key === "benzene";
    const n = benzene ? 6 : Number(key.slice(1));
    const rotation = side * 2 * Math.PI / n;
    let start, last, firstOrder = benzene ? 2 : 1, radius = length, a;
    if (edge) {
      start = edge.a;
      last = edge.b;
      radius = distance(m.atoms[start], m.atoms[last]);
      a = angle(m.atoms[start], m.atoms[last]);
      if (benzene) {
        if (edge.order === 3) throw Error("Benzene needs a single or double edge.");
        alignBenzene(m, edge);
        firstOrder = edge.order;
      }
    } else {
      const r = length / (2 * Math.sin(Math.PI / n));
      const firstPoint = step(center, direction, r);
      start = add(m, firstPoint, "C", m.active);
      const secondPoint = step(center, direction + rotation, r);
      last = add(m, secondPoint, "C", start, firstOrder);
      a = angle(firstPoint, secondPoint);
    }
    for (let i = 1; i < n; i++) {
      const order = benzene && (i % 2 ? firstOrder === 1 : firstOrder === 2) ? 2 : 1;
      if (i === n - 1) connect(m, last, start, order);
      else last = add(m, step(m.atoms[last], a + rotation * i, radius), "C", last, order);
    }
    m.active = last;
  }

  function isRing(key) { return key === "benzene" || /^r[3-6]$/.test(key); }

  function place(m, key, point, atom, bond) {
    const cyclic = isRing(key);
    const edge = cyclic && atom < 0 ? m.bonds[bond] : null;
    const fresh = !m.atoms.length;
    if (fresh && cyclic) {
      ring(m, key, point, 0, null, 1);
      return validate(m);
    }
    if (fresh) m.active = add(m, point);
    const anchor = atom >= 0 ? atom : m.active;
    if (edge ? [edge.a, edge.b].some(i => m.atoms[i].el !== "C") : m.atoms[anchor].el !== "C") {
      throw Error("Select a carbon or a carbon–carbon ring edge.");
    }
    const options = atom >= 0 || fresh || edge ? directions(m, anchor) : [angle(m.atoms[anchor], point)];
    let lastError;
    for (const dir of options) {
      for (const side of [1, -1]) {
        const trial = structuredClone(m);
        trial.active = anchor;
        if (cyclic) {
          const n = key === "benzene" ? 6 : +key.slice(1);
          const center = step(m.atoms[anchor], dir, length + length / (2 * Math.sin(Math.PI / n)));
          ring(trial, key, center, dir + Math.PI, edge && trial.bonds[bond], side);
        } else attach(trial, anchor, dir, key, side);
        try { return validate(trial); } catch (error) { lastError = error; }
      }
    }
    throw lastError;
  }

  function example(key) {
    let m = empty();
    const first = { x: 0, y: 0 };
    if (key === "aromatic" || key === "ketone") {
      m = place(m, key === "aromatic" ? "benzene" : "r6", first, -1, -1);
      return place(m, key === "aromatic" ? "COOH" : "O", null, 0, -1);
    }
    const start = add(m, first);
    const up = -turn / 2, down = turn / 2;
    if (key === "terminal") {
      // CH2=C(n-propyl)(n-butyl). Start numbering at CH2 and follow the butyl arm.
      for (let i = 0; i < 7; i++) add(m, step(m.atoms[i], i % 2 ? down : up), "C", i);
      add(m, step(m.atoms[4], Math.PI / 2), "C", 4, 2);
    } else if (["butene", "chlorobutene", "diene", "mixed"].includes(key)) {
      const orders = { butene: [1,2,1], chlorobutene: [1,2,1], diene: [1,2,1,2,1], mixed: [1,1,1,1,2,1] };
      orders[key].forEach((order, i) => add(m, step(m.atoms[i], i % 2 ? down : up), "C", i, order));
      const branch = (i, group) => attach(m, i, i % 2 ? -Math.PI / 2 : Math.PI / 2, group, 1);
      if (key === "chlorobutene") branch(1, "Cl");
      if (key === "mixed") {
        branch(1, "O");
        branch(3, "Cl");
        branch(5, "Cl");
      }
    } else if (key === "butanol") {
      const fork = add(m, step(first, up), "C", start);
      const end = add(m, step(m.atoms[fork], down), "C", fork);
      add(m, step(m.atoms[end], up), "C", end);
      attach(m, fork, -Math.PI / 2, "OH", 1);
    } else if (key === "ester") {
      // Extend the palette's methyl ester to CH3–C(=O)–O–CH2–CH3.
      attach(m, start, up, "COOMe", 1);
      const end = m.atoms.length - 1;
      add(m, step(m.atoms[end], down), "C", end);
    } else if (key === "alcohol" || key === "amine") {
      // The amine has a terminal double bond, CH2=C(CH3)–CH2–NH2.
      const fork = add(m, step(first, up), "C", start, key === "amine" ? 2 : 1);
      const end = add(m, step(m.atoms[fork], down), "C", fork);
      attach(m, end, up, key === "amine" ? "NH2" : "OH", 1);
      add(m, step(m.atoms[fork], -Math.PI / 2), "C", fork);
    } else if (key === "enyne") {
      let i = start;
      for (const [direction, order] of [[up, 2], [down, 1], [down, 3], [down, 1]]) {
        i = add(m, step(m.atoms[i], direction), "C", i, order);
      }
    } else throw Error("Unknown molecule example: " + key);
    m.active = start;
    return validate(m);
  }

  return { groups, length, empty, distance, angle, step, sub, neighbours, hydrogens, formula, connected,
    toIR, graphFor, stereoSites, setStereo, alkeneSites, setAlkene, tidy, add, connect, erase, validate, directions, isRing, place, example };
})();
