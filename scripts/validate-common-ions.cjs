const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const notes = "chemistry/notes.html";
const article = "chemistry/notes/common-ions.html";
const html = read(article);
const sitemap = read("sitemap.xml");

assert.match(read("index.html"), /<a\b(?=[^>]*data-collection="notes")[^>]*href="chemistry\/notes\.html"/);
assert.match(read("js/concept-catalog.js"), /["']notes["']/);
for (const tab of ["modules", "concepts", "quizzes"]) {
  assert.ok(read(`chemistry/${tab}.html`).includes('href="notes.html"'), tab);
}
assert.ok(read(notes).includes('href="notes/common-ions.html"'));
assert.ok(read(notes).includes('href="notes/common-ions.html?tier=core"'));
assert.ok(read(notes).includes('href="notes/common-ions.html?tier=core#anion-charges"'));
assert.ok(html.includes('href="../notes.html"'));
for (const route of [notes, article]) {
  assert.ok(sitemap.includes(`/${route}</loc>`), route);
  for (const [, link] of read(route).matchAll(/(?:href|src)="([^"?#]+)(?:[?#][^"]*)?"/g)) {
    if (!link.includes(":")) assert.ok(fs.existsSync(path.resolve(root, path.dirname(route), link)), link);
  }
}

const groups = new Set(["polyatomic-cations", "polyatomic-anions", "monatomic-cations", "monatomic-anions"]);
const names = new Set();
const ions = new Map();
const core = new Set();
const coreAtoms = [];
for (const [, id, body] of html.matchAll(/<section\b(?=[^>]*class="[^"]*\bion-group\b)[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
  assert.ok(groups.delete(id), `Unexpected or duplicate group: ${id}`);
  const rows = [...body.matchAll(/<tr\b([^>]*)>\s*(<th\b[^>]*scope="row"[\s\S]*?)<\/tr>/g)];
  assert.ok(rows.length, `Empty group: ${id}`);
  for (const [, attributes, row] of rows) {
    const cells = [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(m => m[1].trim());
    const [name, formula, charge] = cells;
    assert.ok(name && formula && charge, row);
    const match = formula.match(/^([^<>\d\s]+)<sup>([2-9]?)([+−])<\/sup>$/);
    assert.ok(match, `Invalid formula for ${name}: ${formula}`);
    const [, base, magnitude, sign] = match;
    assert.equal(charge, sign + (magnitude || "1"), name);
    assert.equal(sign, id.endsWith("-cations") ? "+" : "−", name);
    const monatomic = /^[A-Z][a-z]?$/.test(base);
    assert.equal(monatomic, id.startsWith("monatomic-"), `${base} in ${id}`);
    const roman = name.match(/\(([IV]+)\)/);
    if (monatomic && roman) {
      const numeral = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
      assert.equal(roman[1], numeral[Number(magnitude || 1)], name);
    }
    const key = base + charge; // Keep oxide, peroxide and superoxide distinct.
    if (/\bdata-core\b/.test(attributes)) {
      core.add(key);
      if (monatomic) coreAtoms.push(base);
    }
    assert.ok(!ions.has(key), `Duplicate formula: ${key}`);
    const label = name.toLowerCase().replace(/\s+/g, "").replace("sulph", "sulf");
    assert.ok(!names.has(label), `Duplicate name: ${name}`);
    names.add(label);
    ions.set(key, label);
  }
}
assert.equal(groups.size, 0, `Missing groups: ${[...groups]}`);
assert.equal(ions.size, 143, "Total ions in the reference");
assert.deepEqual(core, new Set([
  "Li+1", "Na+1", "K+1", "Mg+2", "Ca+2", "Ba+2", "Al+3", "Ag+1", "Zn+2",
  "Cu+1", "Cu+2", "Fe+2", "Fe+3", "Cr+3", "Mn+2", "Sn+2", "Sn+4", "Pb+2",
  "H−1", "F−1", "Cl−1", "Br−1", "I−1", "O−2", "S−2", "N−3", "P−3",
  "NH₄+1", "H₃O+1", "OH−1", "NO₃−1", "NO₂−1", "CO₃−2", "HCO₃−1", "SO₄−2", "SO₃−2",
  "HSO₄−1", "PO₄−3", "CN−1", "SCN−1", "ClO−1", "ClO₃−1", "ClO₄−1", "CrO₄−2",
  "Cr₂O₇−2", "MnO₄−1", "CH₃COO−1", "C₂O₄−2"
]), "Must-Know Tier membership");
for (const [tier, size] of Object.entries({ core: core.size, other: ions.size - core.size, all: ions.size })) {
  assert.match(html, new RegExp(`data-tier="${tier}">[^<]+<small>${size}</small>`));
}

assert.match(html, /\bid="anion-charges"/);
assert.match(html, /<script\b[^>]*\bsrc="anion-charges\.js(?:\?[^"]*)?"/);
const data = read("chemistry/notes/anion-charges.js").match(/const families\s*=\s*(\[[\s\S]*?\]);/);
assert.ok(data, "Compound tables are missing");
const families = JSON.parse(data[1]);
assert.deepEqual(families.map(([id, , columns]) => [id, columns.map(column => column[0])]), [
  ["starting-compounds", ["H₂|SO₄", "H₃|PO₄", "H₂|CO₃", "H|NO₃", "H₂|C₂O₄", "H|Cl"]],
  ["polyatomic-compounds", ["Na|ClO", "K|MnO₄", "K₂|CrO₄", "K|CN", "CH₃COO|Na"]],
  ["monatomic-compounds", ["Na|H", "Na|OH", "Na₂|O", "Na₂|S", "Li₃|N", "Na₃|P"]]
], "Compound table headers and ion boundaries");
const hydrogenHalides = families[0][2].find(([source]) => source === "H|Cl");
assert.deepEqual(hydrogenHalides.slice(2), ["H|F", "H|Br", "H|I"], "Hydrogen halides under HCl");
const [chlorine, manganese, chromium] = families[1][2];
assert.deepEqual(chlorine.slice(2), ["Na|ClO₂", "Na|ClO₃", "Na|ClO₄"], "Chlorine oxyanions");
assert.deepEqual(manganese.slice(2), ["K₂|MnO₄", "K₃|MnO₄"], "Manganese oxyanions");
assert.deepEqual(chromium.slice(2), ["K₂|Cr₂O₇", "Na|CrO₂", "K₃|[Cr(O₂)₄]"], "Chromium oxyanions");
const missingAnions = new Set([...core].filter(key => key.includes("−")));
for (const [id, , columns] of families) {
  assert.ok(html.includes(`id="${id}"`), `Missing table container: ${id}`);
  for (const [source, , ...variations] of columns) {
    for (const formula of [source, ...variations]) {
      // These neutral formulas pair one anion with one or more +1 ions.
      const parts = formula.split("|");
      assert.equal(parts.length, 2, formula);
      if (parts[1] === "Na") parts.reverse();
      const [positive, anion] = parts;
      if (["F", "Cl", "Br", "I"].includes(anion)) {
        assert.equal(positive, "H", `Unexpected metal halide: ${formula}`);
      }
      const match = positive.match(/^(H|Li|Na|K)([₂₃]?)$/);
      assert.ok(match && ions.has(match[1] + "+1"), `Unknown positive part: ${formula}`);
      const key = anion + "−" + (match[2].normalize("NFKC") || "1");
      assert.ok(ions.has(key), `No balancing anion ${key} for ${formula}`);
      missingAnions.delete(key);
    }
  }
}
assert.equal(missingAnions.size, 0, `No compound for: ${[...missingAnions]}`);

assert.match(html, /<script\b[^>]*\bsrc="\.\.\/periodic-energy\/energy-data\.js(?:\?[^"]*)?"/);
assert.match(html, /\bid="periodic-table"/);
const browser = {};
vm.runInNewContext(read("chemistry/periodic-energy/energy-data.js"), { window: browser });
const positions = { // [period, group]
  H: [1, 1],
  Li: [2, 1], N: [2, 15], O: [2, 16], F: [2, 17],
  Na: [3, 1], Mg: [3, 2], Al: [3, 13], P: [3, 15], S: [3, 16], Cl: [3, 17],
  K: [4, 1], Ca: [4, 2], Cr: [4, 6], Mn: [4, 7], Fe: [4, 8], Cu: [4, 11], Zn: [4, 12], Br: [4, 17],
  Ag: [5, 11], Sn: [5, 14], I: [5, 17],
  Ba: [6, 2], Pb: [6, 14]
};
assert.equal(coreAtoms.length, 27, "Core monatomic ions");
assert.equal(new Set(coreAtoms).size, 24, "Distinct core elements");
assert.deepEqual(new Set(coreAtoms), new Set(Object.keys(positions)), "Core element symbols");
for (const [symbol, expected] of Object.entries(positions)) {
  const element = browser.PeriodicEnergyData.elements.find(e => e.symbol === symbol);
  assert.ok(element, `Missing element: ${symbol}`);
  assert.deepEqual([element.period, element.group], expected, `Periodic table position of ${symbol}`);
}

for (const [key, name] of Object.entries({
  "NH₄+1": "ammonium", "H₃O+1": "hydronium", "Hg₂+2": "mercury(i)",
  "NO₃−1": "nitrate", "CO₃−2": "carbonate", "SO₄−2": "sulfate", "PO₄−3": "phosphate",
  "ClO−1": "hypochlorite", "ClO₂−1": "chlorite", "ClO₃−1": "chlorate", "ClO₄−1": "perchlorate",
  "MnO₄−1": "permanganate", "MnO₄−2": "manganate", "MnO₄−3": "hypomanganate",
  "CrO₄−2": "chromate", "Cr₂O₇−2": "dichromate", "CrO₂−1": "chromite", "[Cr(O₂)₄]−3": "perchromate",
  "O₂−2": "peroxide", "O₂−1": "superoxide",
  "Fe+2": "iron(ii)", "Fe+3": "iron(iii)", "Cl−1": "chloride", "O−2": "oxide", "N−3": "nitride"
})) {
  assert.ok(ions.get(key)?.startsWith(name), `Expected ${name} for ${key}, found ${ions.get(key)}`);
}
console.log(`Validated ${core.size} must-know and ${ions.size - core.size} other ions, compound tables and Chemistry Notes navigation.`);
