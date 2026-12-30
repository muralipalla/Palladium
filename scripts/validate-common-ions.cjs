const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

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
for (const [, id, body] of html.matchAll(/<section\b(?=[^>]*class="[^"]*\bion-group\b)[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
  assert.ok(groups.delete(id), `Unexpected or duplicate group: ${id}`);
  const rows = [...body.matchAll(/<tr\b[^>]*>\s*(<th\b[^>]*scope="row"[\s\S]*?)<\/tr>/g)];
  assert.ok(rows.length, `Empty group: ${id}`);
  for (const [, row] of rows) {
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
    assert.ok(!ions.has(key), `Duplicate formula: ${key}`);
    const label = name.toLowerCase().replace(/\s+/g, "").replace("sulph", "sulf");
    assert.ok(!names.has(label), `Duplicate name: ${name}`);
    names.add(label);
    ions.set(key, label);
  }
}
assert.equal(groups.size, 0, `Missing groups: ${[...groups]}`);

for (const [key, name] of Object.entries({
  "NH₄+1": "ammonium", "H₃O+1": "hydronium", "Hg₂+2": "mercury(i)",
  "NO₃−1": "nitrate", "CO₃−2": "carbonate", "SO₄−2": "sulfate", "PO₄−3": "phosphate",
  "MnO₄−1": "permanganate", "Cr₂O₇−2": "dichromate", "O₂−2": "peroxide", "O₂−1": "superoxide",
  "Fe+2": "iron(ii)", "Fe+3": "iron(iii)", "Cl−1": "chloride", "O−2": "oxide", "N−3": "nitride"
})) {
  assert.ok(ions.get(key)?.startsWith(name), `Expected ${name} for ${key}, found ${ions.get(key)}`);
}
console.log(`Validated ${ions.size} ions in four groups and Chemistry Notes navigation.`);
