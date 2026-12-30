const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const file = require.resolve("../simulations/ChemistryLab/chemistry.js");
const chem = require(file);

const standard = {
  unknown: "hcl", titrant: "naoh", sampleMl: 25, unknownM: 0.1, titrantM: 0.1,
  indicator: "bromothymolBlue", stage: 1
};
function close(actual, expected, tolerance = 1e-8) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    "Expected " + expected + " ± " + tolerance + ", got " + actual);
}

// The lab also runs directly as a local HTML file, without a module loader.
const browser = {};
vm.runInNewContext(fs.readFileSync(file, "utf8"), browser);
close(browser.TitrationChem.pH(standard, 25), 7);
assert.deepEqual(Object.keys(chem.reagents).sort(),
  ["acetic", "ammonia", "h2so4", "h3po4", "hcl", "hno3", "koh", "naoh"]);

const reverse = { ...standard, unknown: "naoh", titrant: "hcl" };
const acetic = { ...standard, unknown: "acetic", indicator: "phenolphthalein" };
const ammonia = { ...reverse, unknown: "ammonia", indicator: "methylRed" };
const phosphate = { ...standard, unknown: "h3po4", indicator: "bromocresolGreen" };
const sulfate = { ...reverse, titrant: "h2so4" };
assert.equal(chem.reaction(standard), "HCl + NaOH → NaCl + H₂O");
assert.equal(chem.reaction(sulfate), "2NaOH + H₂SO₄ → Na₂SO₄ + 2H₂O");
assert.equal(chem.reaction(ammonia), "NH₃ + HCl → NH₄Cl");
assert.equal(chem.reaction(acetic), "CH₃COOH + NaOH → CH₃COONa + H₂O");
assert.equal(chem.reaction(phosphate), "H₃PO₄ + NaOH → NaH₂PO₄ + H₂O");
assert.equal(chem.reaction({ ...phosphate, stage: 2, titrant: "koh" }), "H₃PO₄ + 2KOH → K₂HPO₄ + 2H₂O");

// Independent checkpoints, including the strong/weak examples in
// OpenStax Chemistry 2e §14.7 and complementary acid/base pairs.
close(chem.pH(standard, 0), 1);
close(chem.pH(standard, 24.9), 3.69810, 0.00001);
close(chem.pH(standard, 25), 7);
close(chem.pH(standard, 25.1), 10.30016, 0.00001);
close(chem.pH({ ...standard, unknownM: 1e-8 }, 0), 6.978294, 0.000001);
close(chem.pH({ ...standard, unknownM: 0 }, 0), 7);
assert.ok(chem.pH(standard, 24.9999) < 6.7);
assert.ok(chem.pH(standard, 25.0001) > 7.3);
close(chem.pH(acetic, 0), 2.875, 0.001);
close(chem.pH(acetic, 12.5), -Math.log10(1.8e-5), 0.001);
close(chem.pH(acetic, 25), 8.72, 0.005);
close(chem.pH(ammonia, 25), 5.28, 0.005);
for (const ml of [0, 0.01, 8, 12.5, 24.99, 25, 25.01, 36, 65]) {
  close(chem.pH(standard, ml) + chem.pH(reverse, ml), 14);
  close(chem.pH(acetic, ml) + chem.pH(ammonia, ml), 14);
}
assert.deepEqual(chem.equivalences(phosphate), [25, 50, 75]);
close(chem.pH(phosphate, 25), 4.697, 0.001);
close(chem.pH(phosphate, 37.5), -Math.log10(6.2e-8), 0.001);
close(chem.pH(phosphate, 50), 9.675, 0.001);
close(chem.pH(phosphate, 75), 12.183, 0.001);
assert.equal(chem.observation(phosphate, 25, .01).status, "reached");
assert.equal(chem.observation(phosphate, 25.5, .01).status, "past");
const second = { ...phosphate, indicator: "phenolphthalein", stage: 2 };
assert.equal(chem.observation(second, 49.85, .01).status, "reached");
assert.equal(chem.observation(second, 49.25, .01).status, "before");
assert.equal(chem.transition({ ...phosphate, stage: 3 }).suitable, false);
assert.deepEqual(chem.equivalences(sulfate), [12.5]);
close(chem.pH(sulfate, 12.5), 7.289, 0.001);
// For pure 0.1 M H₂SO₄ the extra x M H⁺ obeys (0.1+x)x/(0.1-x) = Ka₂.
const h = 10 ** -chem.pH({ ...standard, unknown: "h2so4" }, 0);
close(h * (h - 0.1) / (0.2 - h), 0.012);

// First crossing, both directions. One more drop must count as overshooting,
// even when green was too short-lived to see at this resolution.
for (const config of [standard, reverse]) {
  const rising = config === standard;
  const offGrid = { ...config, unknownM: 0.125, titrantM: 0.2 }; // 15.625 mL
  const before = chem.observation(offGrid, 15.60, 0.05);
  const after = chem.observation(offGrid, 15.65, 0.05);
  assert.equal(before.status, "before");
  assert.equal(before.label, rising ? "Yellow" : "Blue");
  assert.equal(after.label, rising ? "Blue" : "Yellow");
  assert.ok(after.reached && after.skipped);
  assert.equal(chem.observation(offGrid, 15.70, 0.05).status, "past");
  assert.equal(chem.observation(offGrid, 15.65, 0.50).status, "past");
  assert.equal(chem.observation(config, 25, 0.05).label, "Green");
  assert.equal(chem.observation(config, 25.05, 0.05).status, "past");
}
const pink = { ...standard, indicator: "phenolphthalein" };
assert.equal(chem.observation(pink, 25).status, "before");
assert.equal(chem.observation(pink, 25).label, "Colourless");
assert.equal(chem.observation(pink, 25.01, 0.01).status, "reached");
assert.equal(chem.observation({ ...reverse, indicator: "phenolphthalein" }, 25, 0.01).label, "Colourless");
const invalid = { ...standard, titrant: "hno3" };
assert.deepEqual(chem.equivalences(invalid), []);
assert.equal(chem.concentration(invalid, 10), null);
assert.equal(chem.observation(invalid, 10).status, "unsuitable");
assert.equal(chem.compatible("ammonia", "h2so4"), false);
assert.throws(() => chem.pH(standard, -1), RangeError);

const all = ["phenolphthalein", "methylOrange", "methylRed", "bromocresolGreen", "bromothymolBlue"];
const cases = [
  [["hcl", "hno3", "h2so4"], ["naoh", "koh"], 1, "bromothymolBlue", all],
  [["naoh", "koh"], ["hcl", "hno3", "h2so4"], 1, "bromothymolBlue", all],
  [["acetic"], ["naoh", "koh"], 1, "phenolphthalein", ["phenolphthalein"]],
  [["ammonia"], ["hcl", "hno3"], 1, "methylRed", ["methylRed", "methylOrange", "bromocresolGreen"]],
  [["h3po4"], ["naoh", "koh"], 1, "bromocresolGreen", ["bromocresolGreen", "methylRed"]],
  [["h3po4"], ["naoh", "koh"], 2, "phenolphthalein", ["phenolphthalein"]]
];
assert.deepEqual(Object.keys(chem.indicators).sort(), [...all, "litmus", "universal"].sort());
for (const [id, dye] of Object.entries(chem.indicators)) {
  const swatches = new Set();
  for (let step = 0; step <= 20; step++) {
    const { label, color } = chem.appearance(id, dye.low + (dye.high - dye.low) * step / 20);
    assert.ok(label.length > 0);
    assert.match(color, /^#[\da-f]{6}$/i);
    swatches.add(color);
  }
  assert.ok(swatches.size >= 16, id + " should show a gradual change");
}

let tested = 0, measurable = 0;
for (const [samples, standards, stage, recommended, suitable] of cases) {
  for (const unknown of samples) for (const titrant of standards) {
    assert.ok(chem.compatible(unknown, titrant));
    for (let milliM = 60; milliM <= 180; milliM += 5) for (const titrantM of [0.05, 0.1, 0.2, 0.5]) {
      const config = { ...standard, unknown, titrant, stage, unknownM: milliM / 1000, titrantM };
      assert.equal(chem.recommendedIndicator(config), recommended);
      const factor = unknown === "h2so4" ? 2 : stage;
      assert.equal(chem.unknownFactor(config), factor);
      const volume = config.unknownM * 25 * factor / (titrantM * (titrant === "h2so4" ? 2 : 1));
      close(chem.equivalences(config)[stage - 1], volume);
      close(chem.concentration(config, volume), config.unknownM);
      for (const indicator of Object.keys(chem.indicators)) {
        config.indicator = indicator;
        const info = chem.transition(config);
        tested++;
        assert.equal(info.suitable, suitable.includes(indicator), JSON.stringify(config));
        assert.ok(info.reason && info.goal);
        close(info.equivalenceMl, volume);
        if (info.targetPH !== null) close(chem.pH(config, info.endpointMl), info.targetPH);
        assert.ok(!chem.observation(config, 0, 0.01, info).reached);
        if (!info.suitable) continue;
        measurable++;
        const ml = Math.ceil(info.endpointMl * 100 - 1e-7) / 100;
        assert.ok(chem.observation(config, ml, 0.01, info).crossed);
        assert.equal(chem.observation(config, ml, 0.01, info).status, "reached");
        for (const direction of [-1, 1]) {
          const neighbour = ml + direction * .01;
          const obs = chem.observation(config, neighbour, .01, info);
          assert.ok(!obs.crossed);
          if (obs.reached) {
            assert.ok(obs.label === chem.appearance(indicator, info.targetPH).label
              || Math.abs(neighbour - info.endpointMl) <= .00500001);
            assert.ok(Math.abs(neighbour / volume - 1) <= .01000001);
          } else assert.equal(obs.status, direction < 0 ? "before" : "past");
        }
        assert.ok(Math.abs(chem.concentration(config, ml) / config.unknownM - 1) <= 0.02);
      }
    }
  }
}
console.log("Titration chemistry passed " + tested + " setups including " + measurable + " measurable endpoints.");
