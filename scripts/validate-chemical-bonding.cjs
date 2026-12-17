const assert = require("node:assert/strict");

async function validate() {
  const { elements, lewisExamples, exceptionExamples, valenceTotal, electronsAt, shapeExamples, vbExamples,
    vbSiteOrbitals, vbBondedOffset, vbSeparatedOffset, vbCHBondLength, vbCHSeparatedLength,
    vbBondComponents, vbAllComponents, moExamples, fillLevels } =
    await import("../chemistry/bonding/models.js");
  const { vbLobeProfile, vbSRadius, vbIsoLevel, vbAtomicField, vbBondField, vbBondSurfaces, vbBondWeights, vbBondLevel } =
    await import("../chemistry/bonding/valence-field.js");

  const structures = {
    water: [8, 2], hydrogen: [2, 1], methane: [8, 4], carbonDioxide: [16, 4], nitrogen: [10, 3]
  };
  const faces = new Set(["top", "right", "bottom", "left"]);
  for (const [key, example] of Object.entries(lewisExamples)) {
    example.atoms.forEach((atom, index) => {
      const singleFaces = [...atom.singles];
      for (const [a, b, faceA, faceB] of example.bonds) {
        if (a === index) singleFaces.push(faceA);
        if (b === index) singleFaces.push(faceB);
      }
      const occupied = [...atom.pairs, ...singleFaces];
      const valence = elements[atom.symbol].valence;
      assert.ok(occupied.every(face => faces.has(face)), key + " dots use screen-aligned sides");
      assert.equal(new Set(occupied).size, occupied.length, key + " free-atom sites are distinct");
      assert.equal(occupied.length, Math.min(valence, 4), key + " puts one electron on each side before pairing");
      assert.equal(atom.pairs.length, Math.max(valence - 4, 0), key + " free-atom pairs");
    });
  }
  for (const [key, [electrons, pairs]] of Object.entries(structures)) {
    const example = lewisExamples[key];
    assert.equal(valenceTotal(example), electrons);
    assert.equal(example.bonds.length, pairs);
    for (let step = 0; step <= pairs; step++) {
      let local = 0;
      for (const [index, atom] of example.atoms.entries()) {
        const pending = example.bonds.slice(step).filter(([a,b]) => a === index || b === index).length;
        const dots = 2 * atom.pairs.length + atom.singles.length + pending;
        const formed = example.bonds.slice(0, step).filter(([a,b]) => a === index || b === index).length;
        assert.equal(dots + formed, elements[atom.symbol].valence, key + " electron origins at step " + step);
        if (step === pairs) assert.equal(dots + 2 * formed, atom.symbol === "H" ? 2 : 8);
        local += dots;
      }
      assert.equal(local + 2 * step, electrons);
    }
  }
  assert.equal(valenceTotal(lewisExamples.salt), 8);
  const exceptions = { boron: [24, 6, 8], nitricOxide: [11, 7, 8], sulfur: [48, 12, 8], methane: [8, 8, 2] };
  for (const [key, [total, first, other]] of Object.entries(exceptions)) {
    const example = exceptionExamples[key];
    assert.equal(valenceTotal(example), total);
    let loneElectrons = 0;
    example.atoms.forEach((atom, i) => {
      const occupied = [...atom.pairs, ...atom.singles];
      assert.ok(occupied.every(face => faces.has(face)), key + " exception dots use screen-aligned sides");
      assert.equal(new Set(occupied).size, occupied.length, key + " separates pairs and single electrons");
      const { shell, sharedPairs, nonbonding } = electronsAt(example, i);
      assert.equal(shell, i ? other : first);
      assert.equal(elements[atom.symbol].valence - sharedPairs - nonbonding, 0, key + " formal charge");
      loneElectrons += nonbonding;
    });
    assert.equal(loneElectrons + 2 * example.bonds.length, total);
  }

  const angles = {
    water: [2, 2, [104.5]], methane: [4, 0, [109.47]], ammonia: [3, 1, [107]], carbonDioxide: [2, 0, [180]],
    boron: [3, 0, [120]], phosphorus: [5, 0, [90, 120, 180]], sulfur: [6, 0, [90, 180]], xenon: [4, 2, [90, 180]]
  };
  for (const [key, [bonded, lone, expected]] of Object.entries(angles)) {
    const shape = shapeExamples[key];
    const partners = shape.sites.filter((_, i) => !shape.lone.includes(i));
    assert.equal(partners.length, bonded);
    assert.equal(shape.lone.length, lone);
    const actual = new Set();
    for (const vector of shape.sites) assert.ok(Math.abs(Math.hypot(...vector) - 1) < 1e-10);
    partners.forEach((a, i) => {
      for (const b of partners.slice(i + 1)) {
        const cos = a.reduce((sum, v, j) => sum + v * b[j], 0);
        actual.add(Number((Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI).toFixed(2)));
      }
    });
    assert.deepEqual([...actual].sort((a, b) => a - b), expected, key + " 3D angles");
  }
  const ethene = shapeExamples.ethene;
  const { atoms, bonds, angles: carbonAngles } = ethene.framework;
  assert.equal(ethene.lone.length, 0);
  assert.deepEqual(atoms.map(atom => atom.symbol).sort(), ["C","C","H","H","H","H"]);
  assert.ok(atoms.every(atom => Math.abs(atom.position[2]) < 1e-10), "all six ethene nuclei share one plane");
  assert.deepEqual(bonds.filter(b => b[2] === 2), [[0,1,2]]);
  assert.equal(bonds.filter(b => b[2] === 1).length, 4);
  for (const [i, atom] of atoms.entries()) {
    const incident = bonds.filter(([a,b]) => a === i || b === i);
    assert.equal(incident.reduce((total, b) => total + b[2], 0), atom.symbol === "C" ? 4 : 1);
    if (atom.symbol !== "C") continue;
    const partners = incident.map(([a,b]) => a === i ? b : a);
    assert.equal(new Set(partners).size, 3, "the double bond counts as one direction");
    const marked = carbonAngles.filter(([,centre]) => centre === i);
    assert.equal(marked.length, 3);
    assert.equal(new Set(marked.map(([a,,b]) => [a,b].sort().join(","))).size, 3);
    for (const [a,,b] of marked) {
      assert.ok(partners.includes(a) && partners.includes(b));
      const u = atoms[a].position.map((n,k) => n - atom.position[k]);
      const v = atoms[b].position.map((n,k) => n - atom.position[k]);
      const cosine = u.reduce((sum,n,k) => sum + n*v[k], 0) / (Math.hypot(...u) * Math.hypot(...v));
      assert.ok(Math.abs(cosine + .5) < 1e-10, "each ethene angle has cos(120°) = −1/2");
    }
  }
  for (const [i, key] of ["ethane", "ethene", "ethyne"].entries()) {
    const example = vbExamples[key];
    assert.equal(example.pi, i);
    assert.equal(example.sigma, ["sp³", "sp²", "sp"][i]);
    for (const side of [-1, 1]) {
      const orbitals = (stage, component = 0, focus = "all") => vbSiteOrbitals(example, stage, component, side, focus);
      const free = orbitals("unbonded"), mixed = orbitals("hybridized");
      assert.deepEqual(free.map(p => p.axis), ["x", "y", "z"]);
      assert.equal(mixed.length, 4);
      const hybrids = mixed.filter(o => o.kind === "hybrid"), untouched = mixed.filter(o => o.kind === "p");
      assert.equal(hybrids.length, 4 - i);
      assert.equal(untouched.length, i);
      const dot = (a, b) => a.direction.reduce((sum, x, j) => sum + x * b.direction[j], 0);
      for (const [j, p] of free.entries()) {
        assert.deepEqual(orbitals("unbonded", 0, p.axis), [p]);
        assert.equal(dot(p, p), 1);
        for (const other of free.slice(j + 1)) assert.equal(dot(p, other), 0);
      }
      for (const [j, h] of hybrids.entries()) {
        assert.ok(Math.abs(dot(h, h) - 1) < 1e-10);
        for (const other of hybrids.slice(j + 1)) assert.ok(Math.abs(dot(h, other) + 1 / (3 - i)) < 1e-10, key + " ideal hybrid angle");
        for (const p of untouched) assert.ok(Math.abs(dot(h, p)) < 1e-10);
      }
      assert.deepEqual(orbitals("bonded"), hybrids);
      assert.deepEqual(orbitals("bonded", vbAllComponents), [hybrids[0], ...untouched, ...hybrids.slice(1)]);
      assert.deepEqual(vbBondComponents(example, vbAllComponents), [0, 1, 2].slice(0, 1+i));
      assert.equal(2 * hybrids.slice(1).length, [6,4,2][i], "one outward hybrid for each hydrogen 1s");
      assert.deepEqual(hybrids[0].direction, [-side, 0, 0]);
      for (let component = 1; component <= i; component++) {
        assert.deepEqual(orbitals("bonded", component), [untouched[component - 1], ...hybrids.slice(1)]);
      }
    }
  }
  assert.deepEqual(vbLobeProfile("p", 0), vbLobeProfile("p", 1), "opposite p lobes have identical dimensions");
  assert.ok(vbSeparatedOffset > vbLobeProfile("p", 0).points.at(-1)[0] && vbSeparatedOffset > vbSRadius);
  const sWidth = vbSRadius / Math.sqrt(-Math.log(vbIsoLevel));
  const gaussianOverlap = Math.exp(-2 * (vbBondedOffset / sWidth) ** 2);
  assert.ok(Math.abs(vbBondWeights("s")[0] - 1 / Math.sqrt(2 * (1 + gaussianOverlap))) < 1e-6, "Gaussian normalization");
  for (const stage of ["unbonded", "bonded"]) assert.equal(vbSiteOrbitals(vbExamples.hydrogen, stage, 0, 1)[0].kind, "s");
  for (const kind of ["s", "hybrid", "p", "ch"]) {
    const pi = kind === "p", u = pi ? vbLobeProfile("p", 0).centre : vbBondedOffset;
    const both = vbBondField(kind, 0, pi ? u : 0, 0);
    if (kind !== "ch") {
      const one = vbAtomicField(kind, u, pi ? vbBondedOffset ** 2 : 0);
      assert.ok(Math.abs(both ** 2 - 4 * (vbBondWeights(kind)[0] * one) ** 2) < 1e-10, "in-phase addition at equal amplitudes");
    }
    assert.ok(both > vbBondLevel(kind), "the bonding surface bridges both centres");
    const surfaces = vbBondSurfaces(kind);
    assert.deepEqual(surfaces.map(s => s.sign), pi ? [1, -1] : [1], "phases present at the displayed isovalue");
    for (const surface of surfaces) {
      const p = surface.positions;
      assert.ok(surface.indices.length > 0 && surface.section.length > 0);
      for (let i = 0; i < p.length; i += 3) {
        assert.ok(Math.abs(vbBondField(kind, p[i], p[i+1], p[i+2]) - surface.sign * vbBondLevel(kind)) < .001,
          "each surface follows a level of the summed field");
        if (pi) assert.ok(surface.sign * p[i+1] > 0, "π surface stays on its side of the nodal plane");
      }
    }
    assert.equal(surfaces[0].section.length, 1, "one connected positive bonding region in the central section");
  }
  for (const x of [-1, 0, 1]) for (const z of [-.4, 0, .4]) assert.equal(vbBondField("p", x, 0, z), 0);
  assert.ok(vbCHBondLength < vbCHSeparatedLength);
  const h = vbCHBondLength / 2, [wC, wH] = vbBondWeights("ch");
  const a = wC * vbAtomicField("hybrid", h, 0), b = wH * vbAtomicField("s", -h, 0);
  assert.ok(a > 0 && b > 0 && Math.abs(vbBondField("ch", 0, 0, 0) ** 2 - (a*a + b*b + 2*a*b)) < 1e-12);
  assert.notEqual(vbBondField("ch", -h, 0, 0), vbBondField("ch", h, 0, 0), "distinct carbon and hydrogen orbitals");
  assert.equal(vbBondField("ch", .1, .2, 0), vbBondField("ch", .1, 0, .2), "C–H σ has axial symmetry");
  let carbonNorm = 0, hydrogenNorm = 0, bondNorm = 0;
  for (let i = -30; i < 30; i++) for (let j = 0; j < 22; j++) for (let k = 0; k < 22; k++) {
    const x = (i+.5) * .083, y = (j+.5) * .083, z = (k+.5) * .083, rr = y*y + z*z;
    carbonNorm += vbAtomicField("hybrid", x+h, rr) ** 2;
    hydrogenNorm += vbAtomicField("s", x-h, rr) ** 2;
    bondNorm += vbBondField("ch", x, y, z) ** 2;
  }
  assert.ok(Math.abs((wC*wC*carbonNorm)/(wH*wH*hydrogenNorm) - 1) < .015, "equal normalized C and H contributions");
  assert.ok(Math.abs(bondNorm / Math.sqrt(carbonNorm * hydrogenNorm) - 1) < .015, "normalized C–H field");

  const groundStates = {
    hydrogenIon: [1, .5, 1], hydrogen: [2, 1, 0], helium: [4, 0, 0], boron: [6, 1, 2],
    carbon: [8, 2, 0], nitrogen: [10, 3, 0], oxygen: [12, 2, 2], fluorine: [14, 1, 0]
  };
  for (const [key, [valence, order, unpaired]] of Object.entries(groundStates)) {
    const species = moExamples[key];
    assert.equal(species.valence, valence);
    for (let n = 0; n <= valence; n++) {
      const filled = fillLevels(species, n);
      assert.equal(filled.bonding + filled.antibonding, n);
      const slots = filled.levels.flatMap(level => level.occupancy);
      assert.equal(slots.reduce((sum, k) => sum + k, 0), n);
      assert.ok(slots.every(k => [0, 1, 2].includes(k)));
      assert.equal(slots.filter(k => k === 1).length, filled.unpaired);
      for (const level of filled.levels) {
        assert.ok(Math.max(...level.occupancy) - Math.min(...level.occupancy) <= 1, "Hund filling");
      }
    }
    const filled = fillLevels(species, valence);
    assert.equal(filled.order, order, key + " bond order");
    assert.equal(filled.unpaired, unpaired, key + " unpaired");
  }
  console.log("Chemical Bonding passed. Lewis counts, octet exceptions, hybrid directions, C–H and central σ/π contours, orthogonal π nodes, MO filling and spin counts match the reference cases.");
}

validate().catch(error => { console.error(error); process.exitCode = 1; });
