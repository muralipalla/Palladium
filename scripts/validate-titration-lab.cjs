// node scripts/validate-titration-lab.cjs [--browser]
// The optional UI checks use Playwright and Chrome or its bundled Chromium.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../simulations/ChemistryLab");
const trial = require(path.join(root, "trial.js"));
const chem = require(path.join(root, "chemistry.js"));
const html = fs.readFileSync(path.join(root, "chemlab.html"), "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(ids.length, new Set(ids).size);
for (const [, file] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
  if (!file.startsWith("https:")) assert.ok(fs.existsSync(path.resolve(root, file)), file);
}
const base = { unknown: "hcl", titrant: "naoh", sampleMl: 25, unknownM: .1, titrantM: .1,
  indicator: "bromothymolBlue", stage: 1 };
const blank = trial.fresh();
assert.equal(trial.dispense(blank, .1), 0);
blank.prepared = "ready";
assert.equal(trial.record(blank, base, 0, false), null);
assert.equal(trial.refill(blank), false);

function measure(config, ml, initial = 0, rough = false) {
  const t = trial.fresh(initial);
  t.prepared = "ready";
  for (let i = 0; i < Math.round(ml * 100); i++) {
    if (t.reading === 50) assert.ok(trial.refill(t));
    assert.equal(trial.dispense(t, .01), .01);
  }
  assert.equal(t.added, ml);
  assert.equal(trial.record(t, config, t.reading + .06, rough), null);
  const row = trial.record(t, config, t.reading, rough);
  assert.equal(row.titre, ml);
  assert.equal(trial.dispense(t, .01), 0);
  assert.equal(trial.record(t, config, t.reading, rough), null);
  return row;
}
const a = measure(base, 25, .2);
const b = measure(base, 25, .35);
const weak = { ...base, unknown: "acetic", indicator: "phenolphthalein" };
const lucky = trial.fresh();
lucky.prepared = "ready";
for (let i = 0; i < 5; i++) trial.dispense(lucky, 5);
const coarse = trial.record(lucky, weak, 25, false);
assert.ok(coarse.reached && !coarse.fine);
const rough = measure(base, 25.1, 0, true);
assert.equal(trial.pair([a, rough]), null);
assert.equal(trial.pair([b, b]), null);
assert.equal(trial.pair([a, measure(base, 25.1)]).concordant, true);
assert.equal(trial.pair([a, measure(base, 25.11)]).concordant, false);
const calc = trial.evaluate(base, [a,b], 1, .1);
assert.equal(trial.marks(base, [a,b], calc, 0, true).total, 10);
assert.equal(trial.marks(base, [a,b], calc, 0, false).total, 9);
const acid = { ...base, unknown: "h2so4", unknownM: .18, titrantM: .05 };
const long = measure(acid, 180, .35);
assert.equal(long.refills, 3);
assert.equal(long.final, 30.35);
assert.equal(chem.concentration(acid, long.titre), .18);
const short = { ...base, unknown: "naoh", unknownM: .07, titrant: "h2so4", titrantM: .5 };
for (const volume of [1.7, 1.75, 1.8]) {
  const rows = [measure(short, volume, .2), measure(short, volume, .35)];
  const result = trial.evaluate(short, rows, 2, volume / 25);
  assert.ok(result.arithmeticOK && result.ratioOK);
  const marks = trial.marks(short, rows, result, result.error, true);
  assert.equal(marks.calculation, 2);
  assert.equal(marks.total === 10, volume === 1.75);
}
console.log("Titration trials passed. Checked refills, recording, concordance and independent marks.");

async function testUI() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch(fs.existsSync(chromium.executablePath()) ? {} : { channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: {width: 1366, height: 830}, reducedMotion: "reduce" });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route(/^https?:/, r => r.abort());
    await page.addInitScript(() => { Math.random = () => .321; });
    const load = () => page.goto(pathToFileURL(path.join(root, "chemlab.html")).href);
    const click = selector => page.click(selector);
    const text = id => page.innerText("#" + id);
    const prep = async () => { await click("#pipetteBtn"); await click("#indicatorBtn"); };
    const dose = hundredths => page.evaluate(n => {
      for (const button of document.querySelectorAll("[data-add]")) {
        const step = Math.round(Number(button.dataset.add) * 100);
        while (n >= step && !button.disabled) { button.click(); n -= step; }
      }
      if (n) throw new Error("Failed to deliver " + n + " hundredths");
    }, hundredths);
    await load();
    assert.ok(await page.isDisabled("#recordEndpointBtn"));
    await page.selectOption("#titrantSelect", "hcl");
    assert.ok(await page.isDisabled("#pipetteBtn"));
    await page.selectOption("#titrantSelect", "naoh");
    await page.selectOption("#indicatorSelect", "phenolphthalein");
    await prep();
    await dose(2490);
    assert.equal(await text("phReadout"), "3.70");
    assert.equal(await text("colourReadout"), "Colourless");
    assert.notEqual(await page.getAttribute("#trialMessage", "data-tone"), "good");
    await click('[data-add="0.10"]');
    assert.equal(await text("phReadout"), "7.00");
    assert.notEqual(await page.getAttribute("#trialMessage", "data-tone"), "good");
    await click('[data-add="0.01"]');
    assert.equal(await page.getAttribute("#trialMessage", "data-tone"), "good");
    await click("#pinCurve");
    assert.ok(await page.isVisible(".workspace .tc-graph"));
    await click("#pinCurve");
    await page.selectOption("#molaritySelect", "0.200");
    await click('#resetDialog [value="cancel"]');
    assert.equal(await page.inputValue("#molaritySelect"), "0.100");
    assert.match(await text("totalReading"), /25.01/);
    await click("#resetTrialBtn"); await click("#confirmReset");
    await prep();
    await click(".ta-valve");
    await page.waitForFunction(() => document.querySelector("#totalReading").textContent.startsWith("0.05"));
    await page.keyboard.press("Escape");
    assert.equal(await text("flowState"), "Closed");
    await click('[data-flow="fast"]');
    await page.waitForFunction(() => parseFloat(document.querySelector("#totalReading").textContent) >= .25);
    await click("#stopFlow");
    await load();
    await click('[data-mode="explore"]');
    await page.selectOption("#unknownSelect", "acetic");
    assert.equal(await page.inputValue("#indicatorSelect"), "phenolphthalein");
    assert.match(await text("chartBody"), /Half-equivalence/);
    await page.selectOption("#unknownSelect", "ammonia");
    assert.equal(await page.inputValue("#indicatorSelect"), "methylRed");
    await page.selectOption("#unknownSelect", "h3po4");
    await page.selectOption("#stageSelect", "2");
    assert.match(await text("chartBody"), /3rd \(theoretical\)/);
    await click("#hintBtn"); await click("#guidance");
    assert.ok(await page.isHidden("#hint"));
    await click("#meter");
    assert.ok(await page.isHidden("#chartBody"));
    await click("#meter"); await click("#guidance");
    await page.selectOption("#unknownM", "0.18");
    await page.selectOption("#molaritySelect", "0.050");
    await prep();
    for (let i = 1; i <= 3; i++) {
      await dose(5000);
      assert.ok(await page.isDisabled('[data-add="0.01"]'));
      await click("#refillBtn");
      assert.equal(parseFloat(await text("totalReading")), i * 50);
    }
    await dose(3000);
    await click("#recordEndpointBtn"); await click("#recordForm .primary");
    assert.match(await text("trials"), /180.00/);

    await load();
    await click('[data-mode="exam"]');
    await page.selectOption("#titrantSelect", "naoh");
    await page.selectOption("#indicatorSelect", "bromothymolBlue");
    for (const initial of [0,20,35]) {
      if (initial) await click("#nextTrialBtn");
      await prep();
      await dose(2370);
      await click('[data-add="0.05"]');
      assert.equal(await text("phReadout"), "—");
      assert.ok(await page.isHidden("#chartBody"));
      assert.ok(await page.isHidden("#hintBtn"));
      await click("#recordEndpointBtn");
      assert.equal(await page.inputValue("#finalInput"), "");
      assert.ok(await page.isVisible("#recordLens svg"));
      await page.fill("#finalInput", "0");
      await click("#recordForm .primary");
      assert.ok(await text("recordWarning"));
      await page.fill("#finalInput", String((2375 + initial) / 100));
      await click("#recordForm .primary");
      assert.ok(await page.isHidden("#recordDialog"));
    }
    await click('[aria-label="Use trial 1"]');
    await click('[aria-label="Use trial 2"]');
    assert.equal(await text("mean"), "23.750 mL");
    await page.selectOption("#factor", "1"); await page.fill("#answerInput", "0.0950");
    await click("#checkAnswerBtn");
    assert.match(await text("answerMessage"), /agrees with your readings/);
    assert.ok(await page.isVisible("#chartBody"));
    assert.match(await text("chartBody"), /Observed endpoint/);
    await page.fill("#errorInput", "0"); await click("#checkErrorBtn");
    assert.equal(await text("score"), "10 / 10");
    assert.ok(await page.isDisabled('[aria-label="Use trial 1"]'));
    await click("#newUnknownBtn"); await click("#confirmReset");
    await page.waitForFunction(() => document.querySelector("#results").hidden);
    assert.ok(await page.isHidden("#chartBody"));
    assert.equal(await page.locator("#trials input").count(), 0);

    for (const width of [320, 360, 390, 430, 680, 768, 912, 1024, 1121, 1366]) {
      await page.setViewportSize({width, height: 810});
      await load(); await prep();
      await page.locator(".doses").scrollIntoViewIfNeeded();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      for (const selector of ["[data-add]", ".ta-lens", ".ta-valve"]) {
        const buttons = await page.locator(selector).all();
        for (const button of buttons) await button.click({trial: true});
      }
      await click('[data-add="0.05"]');
      await click("#pinCurve");
      assert.ok(await page.isVisible(".workspace .tc-graph"));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click("#pinCurve");
      assert.ok(await page.isVisible("#apparatus"));
    }
    assert.deepEqual(errors, []);
    console.log("Titration UI passed all three modes, a complete exam, refills and 10 display widths.");
  } finally { await browser.close(); }
}
if (process.argv.includes("--browser")) testUI().catch(error => { console.error(error); process.exitCode = 1; });
