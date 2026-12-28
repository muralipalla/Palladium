const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const window = {};
for (const src of ["molecular-formula.js", "functional-group-bank.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js", src), "utf8"), { window });
}
const questions = JSON.parse(JSON.stringify(window.FunctionalGroups));

// Independently numbered structures in permanent ID order. Only the unbracketed
// carbons are numbered, starting at C1. For esters the alkoxy group is a branch.
const targets = [
  ["ethanol", "C2H6O", "C(O)C"],
  ["propan-2-ol", "C3H8O", "CC(O)C"],
  ["propanal", "C3H6O", "C(=O)CC"],
  ["butan-2-one", "C4H8O", "CC(=O)CC"],
  ["propanoic acid", "C3H6O2", "C(=O)(O)CC"],
  ["propan-1-amine", "C3H9N", "C(N)CC"],
  ["propanenitrile", "C3H5N", "C(#N)CC"],
  ["propanamide", "C3H7NO", "C(=O)(N)CC"],
  ["methoxyethane", "C3H8O", "C(OC)C"],
  ["1-chloropropane", "C3H7Cl", "C(Cl)CC"],
  ["methyl propanoate", "C4H8O2", "C(=O)(OC)CC"],
  ["ethyl ethanoate", "C4H8O2", "C(=O)(OCC)C"],
  ["2-methylpropan-1-ol", "C4H10O", "C(O)C(C)C"],
  ["butan-2-amine", "C4H11N", "CC(N)CC"],
  ["2-methylpropanal", "C4H8O", "C(=O)C(C)C"],
  ["2-methylpropanenitrile", "C4H7N", "C(#N)C(C)C"],
  ["3-methylbutanoic acid", "C5H10O2", "C(=O)(O)CC(C)C"],
  ["2-methoxypropane", "C4H10O", "CC(OC)C"],
  ["propane-1,2-diol", "C3H8O2", "C(O)C(O)C"],
  ["2-bromobutan-1-ol", "C4H9BrO", "C(O)C(Br)CC"],
  ["but-3-en-2-ol", "C4H8O", "CC(O)C=C"],
  ["2-methylpropanamide", "C4H9NO", "C(=O)(N)C(C)C"],
  ["3-hydroxybutanal", "C4H8O2", "C(=O)CC(O)C"],
  ["3-oxobutanoic acid", "C4H6O3", "C(=O)(O)CC(=O)C"],
  ["2-aminopropanoic acid", "C3H7NO2", "C(=O)(O)C(N)C"],
  ["4-hydroxy-3-methylpentan-2-one", "C6H12O2", "CC(=O)C(C)C(O)C"],
  ["ethyl 2-methylpropanoate", "C6H12O2", "C(=O)(OCC)C(C)C"],
  ["2-chloro-3-methylbutanoic acid", "C5H9ClO2", "C(=O)(O)C(Cl)C(C)C"],
  ["3-hydroxybutanenitrile", "C4H7NO", "C(#N)CC(O)C"],
  ["4-amino-2-hydroxybutanoic acid", "C4H9NO3", "C(=O)(O)C(O)CC(N)"]
];

// Decode the printed formulas independently of the bank's SMILES reader.
// Expand the abbreviations used here before assigning explicit hydrogen counts.
function readCondensed(formula) {
  const text = formula.replace(/^OHC/, "O=CH").replace(/^H₂N/, "NH₂").replace(/^HO/, "OH")
    .replace(/^HC/, "CH").replace(/CHO$/, "CH=O").replace(/CO(OH|NH₂)$/, "C(=O)$1")
    .replaceAll("(CH₃)₂", "(CH₃)(CH₃)");
  const tokens = text.match(/Br|Cl|[CNO](?:H[₂₃]?)?|[()=≡]/gu);
  assert.equal(tokens.join(""), text, formula);
  const atoms = [], bonds = [], stack = [];
  let current, order = 1;
  for (const t of tokens) {
    if (t === "(") stack.push(current);
    else if (t === ")") current = stack.pop();
    else if (t === "=" || t === "≡") order = t === "=" ? 2 : 3;
    else {
      const element = t.split("H")[0];
      if (current !== undefined) bonds.push({ a: current, b: atoms.length, order });
      current = atoms.length;
      atoms.push({ element, h: ["", "H", "H₂", "H₃"].indexOf(t.slice(element.length)) });
      order = 1;
    }
  }
  assert.equal(stack.length, 0, formula);
  return { atoms, bonds };
}

const valence = { C: 4, O: 2, N: 3, Br: 1, Cl: 1 };
const symbol = ["", "", "=", "#"];
const subscript = text => text.replace(/\d/g, n => "₀₁₂₃₄₅₆₇₈₉"[n]);

function checkGraph({ atoms, bonds }, expected) {
  const graph = atoms.map(() => new Map());
  assert.equal(bonds.length, atoms.length - 1, expected.name);
  for (const { a, b, order } of bonds) {
    assert.ok(a !== b && !graph[a].has(b) && [1, 2, 3].includes(order), expected.name);
    graph[a].set(b, order);
    graph[b].set(a, order);
  }
  const visited = new Set([0]);
  for (const i of visited) for (const j of graph[i].keys()) visited.add(j);
  assert.equal(visited.size, atoms.length, expected.name + " connectivity");
  const counts = { H: 0 };
  atoms.forEach(({ element, h }, i) => {
    const used = [...graph[i].values()].reduce((a, b) => a + b, 0);
    assert.ok(Number.isInteger(h) && h >= 0 && used + h === valence[element], expected.name + " valence at " + i);
    counts[element] = (counts[element] || 0) + 1;
    counts.H += h;
  });
  assert.deepEqual(counts, expected.counts, expected.name);
  const formula = Object.keys(counts).sort((a, b) => {
    const rank = s => s === "C" ? 0 : s === "H" ? 1 : 2;
    return rank(a) - rank(b) || a.localeCompare(b);
  }).map(s => s + (counts[s] === 1 ? "" : counts[s])).join("");
  assert.equal(expected.molecular, subscript(formula), expected.name);

  // All compounds are trees. Sorting the child subtrees at every possible
  // root makes the key independent of branch order and reading direction.
  function rooted(i, previous) {
    const arms = [...graph[i]].filter(([j]) => j !== previous)
      .map(([j, order]) => order + rooted(j, i)).sort();
    return atoms[i].element + "(" + arms.join("") + ")";
  }
  return { graph, key: atoms.map((_, i) => rooted(i)).sort()[0] };
}

function numberedChain({ atoms, parent, name }, graph) {
  assert.equal(new Set(parent).size, parent.length, name);
  function arm(i, previous) {
    const next = [...graph[i]].filter(([j]) => j !== previous);
    assert.ok(next.length <= 1, name + " unexpectedly branched side group");
    return atoms[i].element + next.map(([j, order]) => symbol[order] + arm(j, i)).join("");
  }
  return parent.map((i, k) => {
    assert.equal(atoms[i].element, "C", name);
    const bond = k ? symbol[graph[i].get(parent[k - 1])] : "";
    const branches = [...graph[i]].filter(([j]) => !parent.includes(j))
      .map(([j, order]) => "(" + symbol[order] + arm(j, i) + ")").sort();
    return bond + "C" + branches.join("");
  }).join("");
}

function checkCompound(molecule) {
  const drawing = checkGraph(molecule, molecule);
  const printed = checkGraph(readCondensed(molecule.condensed), molecule);
  assert.equal(printed.key, drawing.key, molecule.name + " condensed structure");
  return drawing;
}

assert.equal(questions.length, targets.length);
const structures = new Set();
for (const [i, q] of questions.entries()) {
  const [name, formula, chain] = targets[i];
  assert.equal(q.id, String(i + 1).padStart(2, "0"));
  assert.equal(q.name, name);
  assert.equal(q.molecular, subscript(formula), name);
  const { graph, key } = checkCompound(q);
  assert.equal(numberedChain(q, graph), chain, name + " parent numbering");
  structures.add(key);
  for (const level of [q.level, q.formulaLevel]) assert.ok([1, 2, 3].includes(level), name);
  for (const field of ["hint", "explanation"]) {
    const other = q[field === "hint" ? "formulaHint" : "formulaExplanation"];
    assert.ok(q[field].trim() && other.trim() && q[field].trim() !== other.trim(), name + " " + field);
  }
  assert.equal(q.choices.length, 4, name);
  const keys = q.choices.map(c => checkCompound(c).key);
  assert.equal(new Set(keys).size, 4, name + " duplicate structure");
  assert.ok(q.choices.some((c, j) => keys[j] !== key && c.molecular === q.molecular),
    name + " needs an isomer so atom totals alone cannot select the structure");
  for (const field of ["name", "condensed"]) {
    assert.equal(new Set(q.choices.map(c => c[field])).size, 4, name + " duplicate " + field);
    assert.equal(q.choices[keys.indexOf(key)]?.[field], q[field], name);
  }
  const reverse = formula.match(/[A-Z][a-z]?\d*/g).reverse().join(" ");
  for (const text of [formula, reverse, subscript(formula), subscript(reverse)]) {
    assert.equal(window.readMolecularFormula(text), q.molecular, text);
  }
}
assert.equal(structures.size, 30);
for (const [skill, totals] of [["level", [10, 13, 7]], ["formulaLevel", [10, 12, 8]]]) {
  assert.deepEqual([1, 2, 3].map(n => questions.filter(q => q[skill] === n).length), totals, skill);
}
for (const invalid of ["", "H2O", "CO2", "C0H6O", "C₂H₀O", "C02H6O", "2CH3", "C2H6O+", "c2h6o",
  "C2H6X", "C2H5BR", "C2H5CL", "C2H6O.O", "C2H6OO", "CH3CH2OH", "C₂H₅OH", "C3H7ClCl", "C3H7BrBr"]) {
  let feedback;
  assert.equal(window.readMolecularFormula(invalid, message => { feedback = message; }), "", invalid);
  assert.ok(feedback?.length, invalid + " missing feedback");
}
console.log("Passed 30 functional-group structures and 120 choices, numbering, valences, formulas, hints and molecular input.");
