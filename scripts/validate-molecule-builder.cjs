// Run with Node 22+. Exercise the same offline engine that ships with the editor.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const context = vm.createContext({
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

async function run() {
  const engine = await context.loadNazuchem();
  const name = m => context.checkedName(engine, M.toIR(m));
  const expect = (m, target, formula) => {
    assert.ok(M.connected(m), target);
    assert.ok(M.hydrogens(m).every(n => n >= 0), target);
    assert.equal(M.formula(m), formula, target);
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
  assert.equal(name(M.example("ester")).other, "ethyl acetate");
  // Carbonyl carbon is C1 in the ester. In the amine number from the NH2 end.
  assert.deepEqual([...name(M.example("ester")).locants], ["2", "1", "", "", "", ""]);
  assert.deepEqual([...name(M.example("amine")).locants], ["3", "2", "1", "", ""]);
  const rings = {
    r3: ["cyclopropane", "C₃H₆"], r4: ["cyclobutane", "C₄H₈"], r5: ["cyclopentane", "C₅H₁₀"],
    r6: ["cyclohexane", "C₆H₁₂"], benzene: ["benzene", "C₆H₆"]
  };
  for (const [key, expected] of Object.entries(rings)) expect(start(key), ...expected);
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
  M.erase(pair, 0, -1);
  expect(pair, "methane", "CH₄");

  // Same formula and atom count, different connectivity. A false name
  // proposed for dimethyl ether must not pass as ethanol.
  const wrong = { ...engine, moleculeToName: () => engine.smilesToName("CCO") };
  assert.throws(() => context.checkedName(wrong, M.toIR(start("OMe"))), /match/);

  // Cross-check any installed practice banks, including answer choices.
  const seen = new Set();
  for (const file of ["js/hydrocarbon-bank.js", "js/functional-group-bank.js"]) {
    if (fs.existsSync(path.join(root, file))) vm.runInContext(read(file), context);
  }
  const { Hydrocarbons = [], FunctionalGroups = [] } = context.window;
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
    assert.equal(name(m).name, q.name);
  }
  console.log("Passed groups, examples, rings, valence, graph identity and " + seen.size + " practice structures.");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
