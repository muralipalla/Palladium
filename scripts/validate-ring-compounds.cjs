const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const window = {};
for (const file of ["molecular-formula.js", "ring-bank.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js", file), "utf8"), { window });
}
const bank = JSON.parse(JSON.stringify(window.RingCompounds));

// Independent expected answers in ID order. Each SMILES starts at numbered
// ring carbon 1 and follows increasing locants, including the closing bond.
const targets = [
  ["cyclobutane", "C4H8", "C1CCC1"],
  ["cyclopentane", "C5H10", "C1CCCC1"],
  ["cyclohexane", "C6H12", "C1CCCCC1"],
  ["cyclohexene", "C6H10", "C1=CCCCC1"],
  ["methylcyclopentane", "C6H12", "C1(C)CCCC1"],
  ["benzene", "C6H6", "C1=CC=CC=C1"],
  ["methylbenzene", "C7H8", "C1(C)=CC=CC=C1"],
  ["chlorobenzene", "C6H5Cl", "C1(Cl)=CC=CC=C1"],
  ["phenol", "C6H6O", "C1(O)=CC=CC=C1"],
  ["ethylbenzene", "C8H10", "C1(CC)=CC=CC=C1"],
  ["cyclopentanol", "C5H10O", "C1(O)CCCC1"],
  ["cyclohexanone", "C6H10O", "C1(=O)CCCCC1"],
  ["1,1-dimethylcyclobutane", "C6H12", "C1(C)(C)CCC1"],
  ["1,3-dimethylcyclohexane", "C8H16", "C1(C)CC(C)CCC1"],
  ["3-methylcyclohex-1-ene", "C7H12", "C1=CC(C)CCC1"],
  ["1,2-dibromocyclopentane", "C5H8Br2", "C1(Br)C(Br)CCC1"],
  ["1,2-dimethylbenzene", "C8H10", "C1(C)=C(C)C=CC=C1"],
  ["1,3-dichlorobenzene", "C6H4Cl2", "C1(Cl)=CC(Cl)=CC=C1"],
  ["1-bromo-4-chlorobenzene", "C6H4BrCl", "C1(Br)=CC=C(Cl)C=C1"],
  ["methoxybenzene", "C7H8O", "C1(OC)=CC=CC=C1"],
  ["benzoic acid", "C7H6O2", "C1(C(=O)O)=CC=CC=C1"],
  ["benzaldehyde", "C7H6O", "C1(C=O)=CC=CC=C1"],
  ["3-methylcyclohexan-1-ol", "C7H14O", "C1(O)CC(C)CCC1"],
  ["3-methylcyclopentan-1-one", "C6H10O", "C1(=O)CC(C)CC1"],
  ["cyclohex-2-en-1-one", "C6H8O", "C1(=O)C=CCCC1"],
  ["1-ethyl-3-methylcyclohexane", "C9H18", "C1(CC)CC(C)CCC1"],
  ["2-chlorophenol", "C6H5ClO", "C1(O)=C(Cl)C=CC=C1"],
  ["3-methylbenzonitrile", "C8H7N", "C1(C#N)=CC(C)=CC=C1"],
  ["4-hydroxybenzoic acid", "C7H6O3", "C1(C(=O)O)=CC=C(O)C=C1"],
  ["2-bromo-4-methylphenol", "C7H7BrO", "C1(O)=C(Br)C=C(C)C=C1"]
];

const sub = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const valence = { C: 4, H: 1, Br: 1, Cl: 1, N: 3, O: 2 };
const groupLabels = {
  Me: "CH₃", Et: "CH₂CH₃", Cl: "Cl", Br: "Br", OH: "OH", oxo: "=O", OMe: "OCH₃",
  COOH: "COOH", CHO: "CHO", CN: "C≡N", CH2OH: "CH₂OH", OEt: "OCH₂CH₃", CH2CN: "CH₂C≡N"
};

// Decode the displayed notation into a fully expanded path around the ring.
// The last carbon always connects to the first by a single bond.
function expand(text) {
  const explicit = /^cyclo-\[(.+)\]$/.exec(text);
  if (explicit) return explicit[1]
    .replace(/\(CH₂\)([₂-₉])/gu, (_, n) => Array("₀₁₂₃₄₅₆₇₈₉".indexOf(n)).fill("CH₂").join("–"))
    .replace(/(\(CH₃\)|\(Br\))₂/gu, "$1$1");
  const [, locants, h, rest] = /^(?:([1-6](?:,[1-6])+)-)?C₆H([₃-₅])(.+)$/.exec(text) || [];
  assert.ok(rest, text);
  const sites = (locants || "1").split(",").map(Number);
  assert.equal(new Set(sites).size, sites.length, text);
  assert.equal(h, sub(6 - sites.length), text);
  if (!locants) assert.ok(rest.startsWith("–"), text + " must show attachment to the ring");
  const full = locants ? rest.replace(/(\([^)]+\))₂$/u, "$1$1") : "(" + rest.slice(1) + ")";
  const groups = full.match(/\([^)]+\)/g);
  assert.equal(groups?.length, sites.length, text);
  assert.equal(groups.join(""), full, text);
  const units = Array(6).fill("CH");
  sites.forEach((site, i) => { units[site - 1] = "C" + groups[i]; });
  return units.map((unit, i) => unit + (i === 5 ? "" : i % 2 ? "–" : "=")).join("");
}

function verify(molecule) {
  const { atoms, bonds, ringSize: n, aromatic, name } = molecule;
  assert.ok(Number.isInteger(n) && n >= 3 && n <= atoms.length, name);
  const adj = atoms.map(() => new Map());
  assert.equal(atoms.length, bonds.length, name + " must have one cycle");
  for (const [i, { a, b, order }] of bonds.entries()) {
    assert.ok(adj[a] && adj[b] && a !== b && !adj[a].has(b) && [1, 2, 3].includes(order), name);
    adj[a].set(b, order);
    adj[b].set(a, order);
    if (i < n) {
      assert.equal(atoms[i].element, "C", name);
      assert.ok(order === 1 || order === 2, name + " ring bond order");
      assert.deepEqual([a, b], [i, (i + 1) % n], name + " ring closure or order");
    }
  }
  const seen = new Set([0]);
  for (const i of seen) for (const j of adj[i].keys()) seen.add(j);
  assert.equal(seen.size, atoms.length, name + " connectivity");
  const orders = bonds.slice(0, n).map(b => b.order);
  assert.equal(orders[n - 1], 1, name + " closing bond");
  assert.equal(aromatic, orders.join("") === "212121", name + " aromatic ring");

  const counts = { H: 0 };
  atoms.forEach(({ element, h }, i) => {
    const used = [...adj[i].values()].reduce((sum, order) => sum + order, 0);
    assert.ok(Number.isInteger(h) && h >= 0 && h + used === valence[element], name + " valence at " + i);
    counts[element] = (counts[element] || 0) + 1;
    counts.H += h;
  });
  assert.deepEqual(molecule.counts, counts, name);
  const molecular = Object.keys(valence).filter(e => counts[e])
    .map(e => e + (counts[e] === 1 ? "" : sub(counts[e]))).join("");
  assert.equal(molecule.molecular, molecular, name);

  // Walk the actual drawing graph independently of the stored group names.
  const label = i => atoms[i].element + ["", "H", "H₂", "H₃"][atoms[i].h];
  function branches(i, parent) {
    return [...adj[i]].filter(([j]) => j >= n && j !== parent).map(([j, order]) => {
      const children = branches(j, i).sort();
      const last = children.pop() || "";
      return ["", "", "=", "≡"][order] + label(j) + children.map(t => "(" + t + ")").join("") + last;
    });
  }
  const groups = orders.map((_, i) => branches(i).map(g => g === "C(=O)OH" ? "COOH" : g === "CH=O" ? "CHO" : g));
  assert.deepEqual(molecule.groups.map(([site, code]) => [site, groupLabels[code]]),
    groups.flatMap((row, i) => row.map(g => [i + 1, g])), name + " side groups");
  const unit = (row, i) => label(i) + row.map(g => "(" + g + ")").join("");
  const units = groups.map(unit);
  const expanded = units.map((unit, i) => unit + (i === n - 1 ? "" : orders[i] === 2 ? "=" : "–")).join("");
  assert.equal(expand(molecule.condensed), expanded, name + " condensed structure");

  const numbered = expanded.replaceAll("COOH", "C(=O)O").replaceAll("CHO", "C=O")
    .replace(/H[₂₃]?|–/gu, "").replaceAll("≡", "#").replace(/^C/, "C1") + "1";
  assert.equal(molecule.smiles, numbered, name + " SMILES");

  // Consider all starting sites and both directions. The two alternating
  // drawings of the same benzene ring represent one structure.
  const sortedUnits = groups.map((row, i) => unit(row.sort(), i));
  const keys = [];
  for (const start of orders.keys()) for (const step of [1, -1]) {
    keys.push(sortedUnits.map((_, k) => {
      const i = (start + k * step + n) % n;
      return sortedUnits[i] + (aromatic ? ":" : orders[step === 1 ? i : (i + n - 1) % n]);
    }).join(""));
  }
  return keys.sort()[0];
}

assert.equal(bank.length, targets.length);
const structures = new Set();
for (const [i, q] of bank.entries()) {
  const [name, formula, numbered] = targets[i];
  assert.equal(q.id, String(i + 1).padStart(2, "0"));
  assert.deepEqual([q.name, q.molecular, q.smiles], [name, sub(formula), numbered], name);
  assert.equal(window.readMolecularFormula(formula), q.molecular, name);
  assert.equal(window.readMolecularFormula(q.molecular), q.molecular, name);
  const additions = q.countExplanation.match(/Total H = ([0-9+ ]+) = (\d+)\./);
  if (q.groups.length) {
    assert.ok(additions, name + " H tally");
    assert.equal(additions[1].split(" + ").reduce((sum, n) => sum + Number(n), 0), q.counts.H, name);
    assert.equal(Number(additions[2]), q.counts.H, name);
  }
  const key = verify(q);
  structures.add(key);
  const challenge = ["15", "23", "24", "25", "26", "28", "29", "30"].includes(q.id);
  for (const level of [q.level, q.formulaLevel]) assert.equal(level, i < 10 ? 1 : challenge ? 3 : 2, name);
  for (const field of ["hint", "explanation", "formulaHint", "structureHint", "formulaExplanation", "countExplanation"]) {
    assert.ok(q[field]?.trim(), name + " " + field);
  }
  assert.equal(new Set([q.hint, q.formulaHint, q.structureHint]).size, 3, name + " step-specific hints");
  assert.notEqual(q.explanation, q.formulaExplanation, name);
  assert.equal(q.choices.length, 4, name);
  const keys = q.choices.map(verify);
  assert.equal(new Set(keys).size, 4, name + " duplicate structure");
  if (q.level === 3) {
    assert.ok(q.choices.some((c, j) => keys[j] !== key && c.molecular === q.molecular), name + " challenge isomer");
  }
  for (const field of ["name", "condensed"]) {
    assert.equal(new Set(q.choices.map(c => c[field])).size, 4, name + " duplicate " + field);
    assert.equal(q.choices[keys.indexOf(key)]?.[field], q[field], name + " missing correct answer");
  }
}
assert.equal(structures.size, 30);
assert.equal(bank.filter(q => q.aromatic).length, 15);
assert.equal(bank.filter(q => q.choices.some(c => c.name !== q.name && c.molecular === q.molecular)).length, 24);
console.log("Passed 30 cyclic and aromatic targets and 120 choices, numbering, valences, structures, formulas and teaching text.");
