const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/hydrocarbon-bank.js"), "utf8"), { window });
const questions = JSON.parse(JSON.stringify(window.Hydrocarbons));

// Independent target list in permanent ID order. Both quizzes share these structures.
const targets = [
  "propane", "butane", "2-methylpropane", "pentane", "2-methylbutane", "3-methylpentane",
  "2,2-dimethylpropane", "2,3-dimethylbutane", "3-ethyl-2-methylhexane", "2,2,4-trimethylpentane",
  "propene", "but-1-ene", "pent-1-ene", "pent-2-ene", "2-methylbut-1-ene", "3-methylbut-1-ene",
  "hex-2-ene", "2,3-dimethylbut-2-ene", "4,4-dimethylpent-2-ene", "3-ethyl-2-methylpent-1-ene",
  "propyne", "but-1-yne", "pent-1-yne", "but-2-yne", "pent-2-yne", "hex-3-yne",
  "3-methylbut-1-yne", "4-methylpent-2-yne", "3,3-dimethylpent-1-yne", "4-ethyl-4-methylhex-2-yne"
];

function addCarbon(graph, parent, order = 1) {
  const atom = graph.length;
  graph.push(new Map());
  if (parent !== undefined) {
    graph[atom].set(parent, order);
    graph[parent].set(atom, order);
  }
  return atom;
}

// Canonical bond-labelled tree, independent of numbering, branch order and direction.
function signature(graph) {
  function visit(i, from) {
    const children = [];
    for (const [j, order] of graph[i]) {
      if (j !== from) children.push(order + visit(j, i));
    }
    return "(" + children.sort().join("") + ")";
  }
  return graph.map((_, i) => visit(i)).sort()[0];
}

function parseFormula(formula) {
  const text = formula.replace(/^HC≡/, "CH≡").replaceAll("(CH₃)₂", "(CH₃)(CH₃)");
  const tokens = text.match(/CH[₂₃]?|C|[()=≡]/gu);
  assert.equal(tokens.join(""), text, formula);
  const graph = [], stack = [], hydrogens = [];
  let current, order = 1;
  for (const token of tokens) {
    if (token === "(") stack.push(current);
    else if (token === ")") current = stack.pop();
    else if (token === "=" || token === "≡") order = token === "=" ? 2 : 3;
    else {
      current = addCarbon(graph, current, order);
      hydrogens.push(["C", "CH", "CH₂", "CH₃"].indexOf(token));
      order = 1;
    }
  }
  assert.equal(stack.length, 0, formula);
  for (const [i, neighbours] of graph.entries()) {
    const valence = [...neighbours.values()].reduce((sum, n) => sum + n, hydrogens[i]);
    assert.equal(valence, 4, formula + " at carbon " + (i + 1));
  }
  return { graph, hydrogens };
}

// Enumerate every leaf-to-leaf path in both directions, independent of the
// declared backbone. For these open chains there is at most one multiple bond.
// See https://iupac.qmul.ac.uk/BlueBook/P4.html (P-44 and P-45.2).
function checkParent(graph, length, name) {
  function branchSize(atom, from) {
    let size = 1;
    for (const next of graph[atom].keys()) if (next !== from) size += branchSize(next, atom);
    return size;
  }

  function priority(chain) {
    const locant = chain.findIndex((atom, i) => i > 0 && graph[atom].get(chain[i - 1]) > 1);
    const arms = [];
    chain.forEach((atom, i) => {
      for (const next of graph[atom].keys()) {
        if (!chain.includes(next)) arms.push({ position: i + 1, size: branchSize(next, atom) });
      }
    });
    // Lower values win. A missing multiple bond ranks after every possible
    // locant. For tied branch positions compare ethyl before methyl.
    return [-chain.length, locant < 0 ? graph.length : locant, -arms.length,
      ...arms.map(a => a.position), ...arms.sort((a, b) => b.size - a.size).map(a => a.position)];
  }

  // The drawing stores the numbered parent before its branches.
  const declared = priority(Array.from({ length }, (_, i) => i));
  function visit(chain) {
    const end = chain.at(-1);
    if (chain.length > 1 && graph[end].size === 1) {
      const rank = priority(chain);
      const first = rank.findIndex((value, i) => value !== declared[i]);
      assert.ok(first === -1 || declared[first] < rank[first], name + " parent chain or numbering");
      return;
    }
    for (const next of graph[end].keys()) if (!chain.includes(next)) visit([...chain, next]);
  }
  graph.forEach((edges, atom) => { if (edges.size === 1) visit([atom]); });
}

// The bank uses open chains with at most one multiple bond and only methyl/ethyl arms.
function checkMolecule({ name, bonds, branches, condensed, counts, carbons, hydrogens }) {
  const drawing = [new Map()];
  for (const order of bonds) {
    assert.ok([1, 2, 3].includes(order), name);
    addCarbon(drawing, drawing.length - 1, order);
  }
  const locants = { ethyl: [], methyl: [] };
  for (const [position, arms] of Object.entries(branches)) {
    assert.ok(+position > 1 && +position <= bonds.length, name);
    for (const length of arms) {
      assert.ok(length === 1 || length === 2, name);
      locants[length === 1 ? "methyl" : "ethyl"].push(position);
      let parent = +position - 1;
      for (let i = 0; i < length; i++) parent = addCarbon(drawing, parent);
    }
  }
  const prefixes = Object.entries(locants).filter(([, list]) => list.length)
    .map(([group, list]) => list.join(",") + "-" + ["", "", "di", "tri"][list.length] + group);
  const stem = { 3: "prop", 4: "but", 5: "pent", 6: "hex", 7: "hept" }[bonds.length + 1];
  const multiple = bonds.filter(order => order > 1);
  assert.ok(multiple.length <= 1, name);
  checkParent(drawing, bonds.length + 1, name);
  const type = multiple[0] || 1;
  const position = multiple.length && stem !== "prop" ? "-" + (bonds.indexOf(type) + 1) + "-" : "";
  assert.equal(name, prefixes.join("-") + stem + position + ["", "ane", "ene", "yne"][type]);

  const parsed = parseFormula(condensed);
  const key = signature(drawing);
  assert.equal(signature(parsed.graph), key, name + " connectivity");
  assert.deepEqual(counts, [0, 1, 2, 3].map(h => parsed.hydrogens.filter(n => n === h).length), name);
  assert.equal(carbons, drawing.length, name);
  assert.equal(hydrogens, parsed.hydrogens.reduce((sum, n) => sum + n, 0), name);
  assert.equal(hydrogens, 2 * carbons + 2 - 2 * (type - 1), name);
  return { key, type };
}

assert.equal(questions.length, 30);
const structures = new Set(), families = [0, 0, 0];
const nameLevels = [0, 0, 0], formulaLevels = [0, 0, 0];
for (const [i, q] of questions.entries()) {
  assert.equal(q.id, String(i + 1).padStart(2, "0"));
  assert.equal(q.name, targets[i]);
  assert.ok([1, 2, 3].includes(q.level) && q.hint?.trim() && q.explanation?.trim(), q.id + " naming");
  assert.ok([1, 2, 3].includes(q.formulaLevel) && q.formulaHint?.trim() && q.formulaExplanation?.trim(),
    q.id + " formulas");
  assert.notEqual(q.hint.trim(), q.formulaHint.trim(), q.id + " shared hint");
  assert.notEqual(q.explanation.trim(), q.formulaExplanation.trim(), q.id + " shared explanation");
  nameLevels[q.level - 1]++;
  formulaLevels[q.formulaLevel - 1]++;
  const { key, type } = checkMolecule(q);
  families[type - 1]++;
  structures.add(key);
  const options = q.choices.map(choice => checkMolecule(choice).key);
  assert.equal(q.choices.length, 4, q.name);
  assert.equal(new Set(options).size, 4, q.name + " duplicate structures");
  assert.equal(new Set(q.choices.map(choice => choice.name)).size, 4, q.name + " duplicate names");
  assert.equal(new Set(q.choices.map(choice => choice.condensed)).size, 4, q.name + " duplicate formulas");
  assert.equal(q.choices[options.indexOf(key)]?.name, q.name, q.id);
  assert.equal(q.choices[options.indexOf(key)]?.condensed, q.condensed, q.id);
}
assert.equal(structures.size, 30);
assert.deepEqual(families, [10, 10, 10]);
assert.deepEqual(nameLevels, [12, 12, 6]);
assert.deepEqual(formulaLevels, [11, 14, 5]);
console.log("Hydrocarbons passed: 30 unique targets, 10 per family, 120 choices, parent chains, numbering, names, valences, formulas and both sets of levels and hints.");
