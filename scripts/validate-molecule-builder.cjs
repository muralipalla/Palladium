// Run with Node 22+. Exercise the same offline engine that ships with the editor.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const context = vm.createContext({
  OCL: require("../vendor/openchemlib/openchemlib-minimal.js"),
  self: { location: { href: "file:///" } }, window: {}, TextDecoder, TextEncoder, atob,
  Blob, Response, Request, URL, WebAssembly, DecompressionStream, structuredClone, console
});
for (const file of ["vendor/nazuchem/browser.js", "chemistry/molecule-builder/molecule.js", "chemistry/molecule-builder/naming.js"]) {
  vm.runInContext(read(file), context, { filename: file });
}
const M = vm.runInContext("Molecule", context);
const origin = { x: 0, y: 0 };
const start = key => M.place(M.empty(), key, origin, -1, -1);
const attach = (m, group, i) => M.place(m, group, null, i, -1);
const fuse = (m, key, edge) => M.place(m, key, null, -1, edge);

function checkLayout(m, label) {
  const before = JSON.stringify(m);
  const tidy = M.tidy(m);
  assert.equal(JSON.stringify(m), before, label + " must preserve the sketch");
  assert.equal(JSON.stringify(M.toIR(tidy)), JSON.stringify(M.toIR(m)), label + " atom order, hydrogens and connectivity");
  assert.equal(tidy.active, m.active);
  for (const { a, b } of tidy.bonds) {
    const size = M.distance(tidy.atoms[a], tidy.atoms[b]);
    assert.ok(Math.abs(size - M.length) < .1, label + " bond length " + size);
  }
  return tidy;
}

function checkAngle(m, a, i, b, expected) {
  const [u, p, v] = [a, i, b].map(j => m.atoms[j]);
  const dot = (u.x - p.x) * (v.x - p.x) + (u.y - p.y) * (v.y - p.y);
  const cosine = dot / (M.distance(u, p) * M.distance(v, p));
  assert.ok(Math.abs(cosine - Math.cos(expected * Math.PI / 180)) < 1e-5, "expected angle " + expected);
}

async function run() {
  const engine = await context.loadNazuchem();
  const name = m => context.checkedName(engine, M.toIR(m), { sites: M.stereoSites(m), alkenes: M.alkeneSites(m) });
  const expect = (m, target, formula) => {
    assert.ok(M.connected(m), target);
    assert.ok(M.hydrogens(m).every(n => n >= 0), target);
    assert.equal(M.formula(m), formula, target);
    checkLayout(m, target);
    assert.equal(name(m).name, target);
  };
  // Attach each group to a single carbon. Its implicit H count falls by
  // one for a single link and two for the carbonyl oxygen.
  const substitutions = {
    OH: ["methanol", "CH₄O"], NH2: ["methanamine", "CH₅N"], O: ["methanal", "CH₂O"],
    CHO: ["ethanal", "C₂H₄O"], COOH: ["ethanoic acid", "C₂H₄O₂"], CN: ["ethanenitrile", "C₂H₃N"],
    OMe: ["methoxymethane", "C₂H₆O"], CONH2: ["ethanamide", "C₂H₅NO"], SH: ["methanethiol", "CH₄S"],
    COOMe: ["methyl ethanoate", "C₃H₆O₂"], F: ["fluoromethane", "CH₃F"], Cl: ["chloromethane", "CH₃Cl"],
    Br: ["bromomethane", "CH₃Br"], I: ["iodomethane", "CH₃I"]
  };
  for (const key of Object.keys(M.groups)) expect(start(key), ...substitutions[key]);
  const examples = {
    alcohol: ["2-methylpropan-1-ol", "C₄H₁₀O"], ketone: ["cyclohexanone", "C₆H₁₀O"],
    enyne: ["pent-1-en-3-yne", "C₅H₆"], aromatic: ["benzoic acid", "C₇H₆O₂"],
    ester: ["ethyl ethanoate", "C₄H₈O₂"], amine: ["2-methylprop-2-en-1-amine", "C₄H₉N"]
  };
  for (const [key, expected] of Object.entries(examples)) expect(M.example(key), ...expected);
  // In this projection OH is above C2, ethyl below right and methyl below
  // left. With the implicit H behind, OH > ethyl > methyl runs clockwise.
  const flat = M.example("butanol");
  const [site] = M.stereoSites(flat);
  assert.equal(site.center, 1);
  assert.equal(site.direction, "flat");
  assert.equal(M.toIR(flat).stereo, undefined);
  expect(flat, "butan-2-ol", "C₄H₁₀O");
  const r = M.setStereo(flat, site, "toward"), s = M.setStereo(flat, site, "away");
  for (const [m, rs] of [[r, "R"], [s, "S"]]) {
    expect(m, "(2" + rs + ")-butan-2-ol", "C₄H₁₀O");
    assert.equal(M.stereoSites(m)[0].rs, rs);
    const flipped = structuredClone(m);
    flipped.atoms.forEach(p => { p.x *= -1; });
    assert.notEqual(M.stereoSites(flipped)[0].direction, M.stereoSites(m)[0].direction);
    assert.equal(M.stereoSites(flipped)[0].rs, rs);
    assert.equal(name(flipped).name, name(m).name);
  }
  const wrongStereo = { ...engine, moleculeToName: () => engine.moleculeToName(M.toIR(s)) };
  assert.throws(() => context.checkedName(wrongStereo, M.toIR(r)), /match/);
  const erased = structuredClone(r);
  M.erase(erased, 3, -1);
  assert.equal(M.stereoSites(M.validate(erased)).length, 0, "two equivalent methyl groups");
  assert.equal(M.toIR(erased).stereo, undefined);
  assert.equal(M.stereoSites(M.example("alcohol")).length, 0);
  assert.equal(M.stereoSites(M.example("amine")).length, 0);

  // Four explicit ligands with priorities I > Br > Cl > F, no implicit H.
  const four = M.empty();
  M.add(four, origin);
  ["I", "Br", "Cl", "F"].forEach((el, i) => M.add(four, M.step(origin, (i - 1) * Math.PI / 2), el, 0));
  const [halogen] = M.stereoSites(four);
  assert.equal(four.bonds[halogen.bond].b, 1);
  for (const [direction, rs] of [["toward", "R"], ["away", "S"]]) {
    const chosen = M.setStereo(four, halogen, direction);
    assert.equal(M.toIR(chosen).atoms.length, 5);
    assert.equal(M.stereoSites(chosen)[0].rs, rs);
    assert.ok(name(chosen).name.startsWith("(" + rs + ")-"));
  }

  const dichloro = structuredClone(flat);
  dichloro.atoms[4].el = "Cl";
  M.add(dichloro, M.step(dichloro.atoms[2], Math.PI / 2), "Cl", 2);
  assert.equal(M.stereoSites(dichloro).length, 2);
  const partial = M.setStereo(dichloro, M.stereoSites(dichloro)[0], "toward");
  expect(partial, "(2R)-2,3-dichlorobutane", "C₄H₈Cl₂");
  const rr = M.setStereo(partial, M.stereoSites(partial)[1], "toward");
  expect(rr, "(2R,3R)-2,3-dichlorobutane", "C₄H₈Cl₂");
  assert.equal(name(M.tidy(rr)).name, name(rr).name);
  expect(M.setStereo(rr, M.stereoSites(rr)[1], "away"), "(2R,3S)-2,3-dichlorobutane", "C₄H₈Cl₂");

  // The two methyl groups are opposite. Replacing H at C2 with Cl changes
  // the higher priority group there, reversing E/Z on the same skeleton.
  const butene = M.example("butene");
  const z = M.setAlkene(butene, 1, "Z");
  expect(butene, "(2E)-but-2-ene", "C₄H₈");
  expect(z, "(2Z)-but-2-ene", "C₄H₈");
  const wrongAlkene = { ...engine, moleculeToName: () => engine.moleculeToName(M.toIR(z)) };
  assert.throws(() => context.checkedName(wrongAlkene, M.toIR(butene)), /match/);
  const chloro = M.example("chlorobutene");
  expect(chloro, "(2Z)-2-chlorobut-2-ene", "C₄H₇Cl");
  expect(M.setAlkene(chloro, 1, "E"), "(2E)-2-chlorobut-2-ene", "C₄H₇Cl");
  const reversed = structuredClone(chloro);
  reversed.atoms.forEach(p => { p.x *= -1; });
  const edge = reversed.bonds[1];
  [edge.a, edge.b] = [edge.b, edge.a];
  assert.equal(name(reversed).name, name(chloro).name);
  const diene = M.setAlkene(M.example("diene"), 1, "Z");
  expect(diene, "(2Z,4E)-hexa-2,4-diene", "C₆H₁₀");
  expect(M.setAlkene(diene, 3, "Z"), "(2Z,4Z)-hexa-2,4-diene", "C₆H₁₀");
  const mixed = M.example("mixed");
  const se = M.setAlkene(M.setStereo(mixed, M.stereoSites(mixed)[0], "away"), 4, "E");
  expect(se, "(4S,5E)-4,6-dichlorohept-5-en-2-one", "C₇H₁₀Cl₂O");
  expect(M.setAlkene(se, 4, "Z"), "(4S,5Z)-4,6-dichlorohept-5-en-2-one", "C₇H₁₀Cl₂O");
  expect(M.setAlkene(se, 4, ""), "(4S)-4,6-dichlorohept-5-en-2-one", "C₇H₁₀Cl₂O");

  const line = structuredClone(butene);
  line.atoms.forEach((p, i) => { p.x = i * 76; p.y = 0; });
  const unspecified = checkLayout(line, "collinear C=C");
  assert.equal(M.alkeneSites(unspecified)[0].ez, "");
  expect(unspecified, "but-2-ene", "C₄H₈");
  expect(M.setAlkene(unspecified, 1, "Z"), "(2Z)-but-2-ene", "C₄H₈");
  const equal = structuredClone(butene);
  M.add(equal, M.step(equal.atoms[1], -Math.PI / 2), "C", 1);
  const cycle = start("r6");
  cycle.bonds[0].order = 2;
  const allene = structuredClone(butene);
  allene.bonds[2].order = 2;
  for (const m of [equal, cycle, allene, ...["amine", "enyne", "aromatic", "ketone", "terminal"].map(M.example)]) {
    assert.equal(M.alkeneSites(m).length, 0, "no E/Z for " + M.formula(m));
  }
  // NCERT Class XI. The path from the terminal =CH2 through the four-carbon
  // arm has six carbons. The other arm is a propyl group, attached at C2.
  const terminal = M.example("terminal");
  expect(terminal, "2-propylhex-1-ene", "C₉H₁₈");
  assert.equal(name(terminal).other, "2-propyl-1-hexene");
  assert.deepEqual([...name(terminal).locants], ["6", "5", "4", "3", "2", "", "", "", "1"]);
  expect(attach(terminal, "OH", 0), "5-propylhex-5-en-1-ol", "C₉H₁₈O");
  expect(attach(terminal, "Cl", 6), "2-(2-chloropropyl)hex-1-ene", "C₉H₁₇Cl");
  expect(attach(terminal, "COOMe", 0), "methyl 6-propylhept-6-enoate", "C₁₁H₂₀O₂");
  expect(attach(attach(terminal, "OH", 0), "CHO", 0), "2-hydroxy-6-propylhept-6-enal", "C₁₀H₁₈O₂");
  const branched = structuredClone(terminal);
  M.erase(branched, 7, -1);
  M.add(branched, M.step(branched.atoms[5], -Math.PI / 2), "C", 5);
  expect(branched, "2-(1-methylethyl)hex-1-ene", "C₉H₁₈");
  // A methyl on the terminal carbon makes E/Z possible. Butyl outranks
  // propyl on the other end and lies opposite the added methyl here.
  const extended = structuredClone(terminal);
  M.add(extended, M.step(extended.atoms[8], Math.PI / 6), "C", 8);
  expect(extended, "(2E)-3-propylhept-2-ene", "C₁₀H₂₀");
  expect(M.setAlkene(extended, 7, "Z"), "(2Z)-3-propylhept-2-ene", "C₁₀H₂₀");
  const shorter = structuredClone(terminal);
  M.erase(shorter, 0, -1);
  expect(shorter, "2-propylpent-1-ene", "C₈H₁₆");
  M.erase(shorter, 0, -1);
  expect(shorter, "2-ethylpent-1-ene", "C₇H₁₄");
  // Construct the same sketch from either end. Compare the signed turns
  // in chemical order, independently of the editor's atom indices.
  function checkZigzag(orders, turns, label, flat = false) {
    let baseline;
    for (const reverse of [true, false]) {
      const m = M.empty();
      const indices = Array.from({ length: orders.length + 1 }, (_, i) => reverse ? orders.length - i : i);
      for (const [j, i] of indices.entries()) {
        M.add(m, { x: 65 * i, y: !flat && i % 2 ? -38 : 0 }, "C", j - 1, orders[reverse ? i : i - 1]);
      }
      const clean = checkLayout(m, label);
      const points = indices.map(i => clean.atoms[i]);
      let sign;
      for (const [j, expected] of turns.entries()) {
        const [a, b, c] = points.slice(j, j + 3);
        const bend = M.angle(b, c) - M.angle(a, b);
        const degrees = Math.round(Math.atan2(Math.sin(bend), Math.cos(bend)) * 180 / Math.PI);
        if (degrees && !sign) sign = Math.sign(degrees);
        assert.equal(degrees || 0, expected ? expected * sign * 60 : 0, label + " at C" + (j + 2) + " reverse=" + reverse);
      }
      if (baseline) points.forEach((p, i) => assert.ok(M.distance(p, baseline[i]) < .001, label + " changed with drawing order"));
      baseline = points;
    }
  }
  checkZigzag([3,1,1,1,2,1], [0,1,-1,1,-1], "hept-5-en-1-yne");
  checkZigzag([1,1,1,1,1,1,1], [1,-1,1,-1,1,-1], "octane");
  checkZigzag([1,1,1,1], [1,-1,1], "pentane from a straight sketch", true);
  checkZigzag([1,2,1,2,1], [1,-1,1,-1], "hexa-2,4-diene");
  checkZigzag([1,1,3,1,1,1], [1,0,0,-1,1], "hept-3-yne");
  checkZigzag([1,2,2,1,1], [1,0,-1,1], "hexa-2,3-diene");
  // Equivalent methyl groups must not exchange positions on successive
  // finishes. Include a Z configuration and a halogen that reverses priority.
  const fork = M.empty();
  M.add(fork, origin);
  for (let i = 1; i <= 6; i++) M.add(fork, { x: 64 * i, y: i % 2 ? -37 : 0 }, "C", i - 1, i === 1 ? 3 : 1);
  M.add(fork, M.step(fork.atoms[5], -Math.PI / 2), "C", 5);
  for (const original of [fork, terminal, chloro, z, diene]) {
    const back = structuredClone(original), last = back.atoms.length - 1;
    back.atoms.reverse();
    back.bonds.reverse();
    for (const b of back.bonds) [b.a, b.b] = [last - b.b, last - b.a];
    const clean = M.tidy(original), again = M.tidy(clean), other = M.tidy(back);
    clean.atoms.forEach((p, i) => {
      assert.ok(M.distance(p, again.atoms[i]) < .001, "second finish moved a branch");
      assert.ok(M.distance(p, other.atoms[last - i]) < .001, "opposite end changed the layout");
    });
  }
  // Start with deliberately uneven lengths and nonstandard bends.
  for (const [orders, angles] of [
    [[1, 1, 1], [120, 120]], [[1, 2, 1], [120, 120]], [[1, 3, 1], [180, 180]],
    [[1, 2, 2, 1], [120, 180, 120]]
  ]) {
    const rough = M.empty();
    M.add(rough, origin);
    orders.forEach((order, i) => M.add(rough, { x: 45 * (i + 1) ** 1.5, y: i % 2 ? 14 : 60 }, "C", i, order));
    const tidy = checkLayout(rough, orders.join("-"));
    angles.forEach((degrees, i) => checkAngle(tidy, i, i + 1, i + 2, degrees));
  }
  const alkene = M.tidy(M.example("amine"));
  for (const [a, b] of [[0, 2], [2, 4], [4, 0]]) checkAngle(alkene, a, 1, b, 120);
  for (const sign of [1, -1]) {
    const rough = M.empty();
    M.add(rough, { x: -52, y: 46 });
    M.add(rough, origin, "C", 0);
    M.add(rough, { x: 120, y: 0 }, "C", 1, 2);
    M.add(rough, { x: 185, y: 90 * sign }, "C", 2);
    const [a, b, c, d] = checkLayout(rough, "but-2-ene").atoms;
    const side = p => Math.sign((c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x));
    assert.equal(side(a) * side(d), sign, "preserve the relative sides of a drawn double bond");
  }
  checkAngle(M.tidy(start("CN")), 0, 1, 2, 180);
  assert.equal(name(M.example("ester")).other, "ethyl acetate");
  // Carbonyl carbon is C1 in the ester. In the amine number from the NH2 end.
  assert.deepEqual([...name(M.example("ester")).locants], ["2", "1", "", "", "", ""]);
  assert.deepEqual([...name(M.example("amine")).locants], ["3", "2", "1", "", ""]);
  const rings = {
    r3: ["cyclopropane", "C₃H₆"], r4: ["cyclobutane", "C₄H₈"], r5: ["cyclopentane", "C₅H₁₀"],
    r6: ["cyclohexane", "C₆H₁₂"], benzene: ["benzene", "C₆H₆"]
  };
  for (const [key, expected] of Object.entries(rings)) {
    const ring = start(key);
    ring.atoms[0].x += 55;
    const clean = checkLayout(ring, key);
    const n = clean.atoms.length;
    for (let i = 0; i < n; i++) checkAngle(clean, (i + n - 1) % n, i, (i + 1) % n, (n - 2) * 180 / n);
    expect(clean, ...expected);
  }
  const benzene = start("benzene");
  for (let i = 0; i < 6; i++) expect(fuse(benzene, "benzene", i), "naphthalene", "C₁₀H₈");
  expect(attach(benzene, "OH", 3), "phenol", "C₆H₆O");
  expect(attach(attach(benzene, "Cl", 4), "OH", 3), "2-chlorophenol", "C₆H₅ClO");
  expect(attach(start("r6"), "r5", 0), "cyclopentylcyclohexane", "C₁₁H₂₀");
  assert.throws(() => attach(benzene, "O", 2), /valence/);
  assert.equal(M.formula(benzene), "C₆H₆", "failed edits must not alter the molecule");
  const pair = M.empty();
  M.add(pair, origin);
  expect(pair, "methane", "CH₄");
  M.add(pair, { x: 100, y: 0 }, "C", 0);
  expect(pair, "ethane", "C₂H₆");
  M.connect(pair, 1, 0, 2);
  expect(pair, "ethene", "C₂H₄");
  M.connect(pair, 0, 1, 3);
  expect(pair, "ethyne", "C₂H₂");
  assert.equal(pair.bonds.length, 1);
  assert.throws(() => attach(pair, "O", 0), /valence/);
  M.erase(pair, -1, 0);
  assert.ok(!M.connected(pair));
  assert.equal(M.tidy(pair), pair, "do not join separate fragments");
  M.erase(pair, 0, -1);
  expect(pair, "methane", "CH₄");

  // Same formula and atom count, different connectivity. A false name
  // proposed for dimethyl ether must not pass as ethanol.
  const wrong = { ...engine, moleculeToName: () => engine.smilesToName("CCO") };
  assert.throws(() => context.checkedName(wrong, M.toIR(start("OMe"))), /match/);

  // Cross-check any installed practice banks, including answer choices.
  const seen = new Set();
  for (const file of ["js/hydrocarbon-bank.js", "js/molecular-formula.js", "js/functional-group-bank.js"]) {
    if (fs.existsSync(path.join(root, file))) vm.runInContext(read(file), context);
  }
  const { Hydrocarbons = [], FunctionalGroups = [] } = context.window;
  let stereoChecks = 0, alkeneChecks = 0;
  for (const q of [...Hydrocarbons, ...FunctionalGroups].flatMap(b => b.choices)) {
    if (seen.has(q.name)) continue;
    seen.add(q.name);
    const m = M.empty();
    if (q.atoms) {
      m.atoms = q.atoms.map(a => ({ el: a.element }));
      m.bonds = q.bonds;
      assert.equal(M.formula(m), q.molecular);
    } else {
      M.add(m, {});
      q.bonds.forEach((order, i) => M.add(m, {}, "C", i, order));
      for (const [pos, arms] of Object.entries(q.branches)) {
        for (const length of arms) {
          let p = pos - 1;
          for (let j = 0; j < length; j++) p = M.add(m, {}, "C", p);
        }
      }
      assert.equal(m.atoms.length, q.carbons);
      assert.equal(M.hydrogens(m).reduce((sum, n) => sum + n, 0), q.hydrogens);
    }
    // The practice banks give connectivity only. Arbitrary test coordinates
    // must not introduce an E/Z assignment into the bank's expected name.
    m.bonds = m.bonds.map(b => b.order === 2 ? { ...b, unspecified: true } : b);
    m.atoms.forEach((p, i) => Object.assign(p, { x: 71 * i, y: 37 * (i % 3) }));
    const layout = checkLayout(m, q.name);
    assert.equal(name(layout).name, q.name);
    for (const { bond } of M.alkeneSites(layout)) {
      for (const choice of ["E", "Z"]) {
        const assigned = M.setAlkene(layout, bond, choice);
        const result = name(assigned);
        assert.ok(result.name.includes(choice + ")"), q.name + " vs " + result.name);
        assert.equal(M.alkeneSites(assigned).find(s => s.bond === bond).ez, choice);
        alkeneChecks++;
      }
    }
    // Compare the independent CIP and naming engines one centre at a time.
    for (const site of M.stereoSites(layout)) {
      const pair = new Set();
      for (const direction of ["toward", "away"]) {
        const assigned = M.setStereo(layout, site, direction);
        const { rs } = M.stereoSites(assigned).find(s => s.center === site.center);
        const result = name(assigned);
        const label = result.locants[site.center] || "";
        assert.ok(result.name.includes("(" + label + rs + ")"), result.name + " vs " + label + rs);
        pair.add(rs);
        stereoChecks++;
      }
      assert.equal(pair.size, 2, q.name);
    }
  }
  console.log("Passed layout, angles, groups, rings, valence, graph identity, " + seen.size +
    " practice structures, " + stereoChecks + " R/S and " + alkeneChecks + " E/Z assignments from the banks.");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
