// Run with Playwright installed. Pass the site root URL to test a deployment.
// Without a URL this exercises the local files through the Chemistry collection.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const root = process.argv[2] || pathToFileURL(path.resolve(__dirname, "..") + path.sep).href;

async function check(browser, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 375, height: 812 } : { width: 1366, height: 768 },
    hasTouch: touch, isMobile: touch
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("palladium.analytics.exclude", "1"));
  await page.goto(new URL("chemistry/modules.html", root).href);
  const press = (selector, position) => touch ? page.tap(selector, { position }) : page.click(selector, { position });
  await press('a[href="molecule-builder/index.html"]');
  await page.waitForSelector('.workbench:not([inert]) #canvas[data-mode="1"]');
  const canvas = page.locator("#canvas");
  const formula = () => page.textContent("#formula");
  const mode = () => canvas.getAttribute("data-mode");
  const positions = () => page.locator("#drawing [data-atom]").evaluateAll(nodes => nodes.map(node => {
    const { e, f } = node.transform.baseVal.getItem(0).matrix;
    return { x: e, y: f };
  }));
  // Record the exact text painted into the real downloads, including subscripts.
  await page.evaluate(() => {
    const paint = CanvasRenderingContext2D.prototype.fillText;
    window.pngText = [];
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.pngText.push(text);
      return paint.call(this, text, ...args);
    };
  });
  const exportPNG = async (expectedText = []) => {
    const [download] = await Promise.all([page.waitForEvent("download"), press("#export")]);
    assert.match(download.suggestedFilename(), /\.png$/);
    const data = fs.readFileSync(await download.path());
    assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const longest = Math.max(data.readUInt32BE(16), data.readUInt32BE(20));
    assert.ok(longest >= 1500 && longest <= 3200);
    assert.deepEqual(await page.evaluate(() => window.pngText.splice(0)), expectedText);
    return data;
  };
  const atom = async i => {
    const { x, y } = await page.evaluate(i => {
      const node = document.querySelector('#drawing [data-atom="' + i + '"]');
      const { x, y } = new DOMPoint().matrixTransform(node.getScreenCTM());
      return { x, y };
    }, i);
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const { width, height } = await canvas.boundingBox();
  const point = (dx, dy) => ({ x: width / 2 + dx, y: height / 2 + dy });
  const draw = (dx, dy) => press("#canvas", point(dx, dy));
  const active = page.locator("#drawing [data-atom] circle[stroke]");
  const checkFinished = async expected => {
    assert.equal(await mode(), "finished");
    assert.equal(await active.count(), 0);
    assert.equal(await page.locator("#preview > *").count(), 0);
    await draw(-width / 2 + 22, -height / 2 + 20);
    assert.equal(await formula(), expected, "empty space must not change a finished structure");
    assert.equal(await mode(), "finished");
    assert.equal(await page.locator("#preview > *").count(), 0);
  };

  assert.ok(await page.isDisabled("#finish"));
  assert.ok(await page.isDisabled("#export"));
  assert.ok(await page.isDisabled("#caption"));
  assert.ok(!await page.isChecked("#caption"));
  assert.ok(await page.isHidden("#highlight-parent"));
  await draw(-80, 20);
  await draw(-23, -37);
  await draw(80, 20);
  assert.equal(await active.count(), 1);
  assert.equal(await formula(), "C₃H₈");
  const finish = await page.locator("#finish").boundingBox();
  assert.ok(finish.x >= 0 && finish.x + finish.width <= page.viewportSize().width);
  if (touch) assert.ok(finish.height >= 44);
  const sketch = await positions();
  await press("#finish");
  await checkFinished("C₃H₈");
  const tidy = await positions();
  assert.notDeepEqual(tidy, sketch);
  for (const i of [0, 2]) {
    assert.ok(Math.abs(Math.hypot(tidy[i].x - tidy[1].x, tidy[i].y - tidy[1].y) - 76) < .01);
  }
  await press("#layout");
  assert.deepEqual(await positions(), sketch);
  await press("#layout");
  assert.deepEqual(await positions(), tidy);
  await atom(1);
  assert.equal(await active.count(), 1);
  assert.equal(await mode(), "1");
  await draw(0, -110);
  assert.equal(await formula(), "C₄H₁₀");
  if (!touch) {
    await canvas.hover({ position: point(110, -85) });
    assert.ok(await page.locator("#preview path").count());
    await canvas.click({ button: "right", position: point(110, -85) });
    await checkFinished("C₄H₁₀");
    await atom(2);
    await page.click("#guide");
    await page.keyboard.press("Escape");
    assert.equal(await mode(), "1", "Esc should dismiss the guide first");
    await page.keyboard.press("Escape");
    await checkFinished("C₄H₁₀");
    await atom(2);
    const box = await canvas.boundingBox();
    await page.mouse.down();
    await page.mouse.move(box.x + 70, box.y + 80, { steps: 4 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await checkFinished("C₄H₁₀");
  } else await press("#finish");

  await press("#back");
  assert.equal(await formula(), "C₃H₈", "finishing is not an undo step");
  await press("#forward");
  await checkFinished("C₄H₁₀");
  await atom(0);
  await press("#reveal");
  assert.equal(await mode(), "finished");
  await page.waitForSelector("#answer:visible");
  await checkFinished("C₄H₁₀");
  assert.equal(await page.textContent("#name"), "2-methylpropane");
  await press("#reveal");
  await checkFinished("C₄H₁₀");
  await atom(0);
  await draw(-80, 110);
  assert.equal(await formula(), "C₅H₁₂");
  await press("#clear");
  assert.equal(await mode(), "1");
  assert.ok(await page.isDisabled("#finish"));
  assert.ok(await page.isDisabled("#export"));

  const examples = page.locator("#examples");
  assert.equal(await examples.getByRole("button").count(), 6);
  for (const [label, expected, name] of [
    ["Ester", "C₄H₈O₂", "ethyl ethanoate"],
    ["Branched amine", "C₄H₉N", "2-methylprop-2-en-1-amine"]
  ]) {
    const button = examples.getByRole("button", { name: label, exact: true });
    if (touch) await button.tap();
    else await button.click();
    assert.ok(await page.isHidden("#answer"));
    assert.equal(await formula(), expected);
    const original = await positions();
    await press(".png-tools label");
    await exportPNG([name, expected]);
    assert.ok(await page.isHidden("#answer"), "saving a caption should keep the answer hidden");
    assert.equal(await mode(), "1");
    assert.deepEqual(await positions(), original);
    await press(".png-tools label");
    await press("#reveal");
    await page.waitForSelector("#answer:visible");
    assert.equal(await page.textContent("#name"), name);
    assert.equal(await mode(), "finished");
  }
  await press("#back");
  assert.equal(await formula(), "C₄H₈O₂", "undo should restore the ester");
  await press("#forward");
  assert.equal(await formula(), "C₄H₉N", "redo should restore the amine");
  await press("#reveal");
  await page.waitForSelector("#answer:visible");
  await press(".bar label");
  const numbered = await exportPNG();
  await press("#caption");
  const captioned = await exportPNG(["2-methylprop-2-en-1-amine", "C₄H₉N"]);
  assert.ok(captioned.readUInt32BE(20) > numbered.readUInt32BE(20), "allow space below the drawing for the caption");
  await press("#plus");
  await press("#plus");
  assert.ok(captioned.equals(await exportPNG(["2-methylprop-2-en-1-amine", "C₄H₉N"])));
  await press("#caption");
  assert.ok(numbered.equals(await exportPNG()), "zoom must not change the PNG");
  await press("#numbers");
  const labelled = await exportPNG();
  assert.ok(!numbered.equals(labelled), "the numbering switch should affect the PNG");
  await press(".bar label");
  assert.ok(!labelled.equals(await exportPNG()), "the label switch should affect the PNG");
  assert.equal(await page.textContent("#name"), "2-methylprop-2-en-1-amine");
  assert.equal(await mode(), "finished");
  assert.ok(await page.isHidden("#stereo"), "the branched amine has no tetrahedral stereocentre");
  await press("#clear");
  await draw(-60, 0);
  await draw(60, 0);
  await press('[data-tool="erase"]');
  await draw(0, 0);
  await press("#caption");
  await press("#export");
  assert.match(await page.textContent("#hint"), /Join the fragments/);
  await press("#caption");
  await exportPNG();
  await press("#clear");
  for (const [x, y] of [[-115, 10], [-40, -35], [35, 10], [110, -35]]) await draw(x, y);
  if (touch) await press('[data-panel="groups"]');
  await press('[data-tool="OH"]');
  await atom(1);
  await press("#finish");
  assert.equal(await formula(), "C₄H₁₀O");
  assert.ok(await page.isVisible("#stereo"));
  assert.equal(await page.textContent("#drawing [data-rs]"), "?");
  await press('[data-depth="toward"]');
  assert.equal(await page.textContent("#drawing [data-rs]"), "R");
  await press("#layout");
  assert.equal(await page.textContent("#drawing [data-rs]"), "R", "the original view preserves R/S");
  await press("#layout");
  if (touch) await press('[data-panel="halogens"]');
  await press('[data-tool="Cl"]');
  await atom(2);
  await press("#finish");
  assert.equal(await page.locator("#drawing [data-rs]").count(), 2);
  await press("#next-center");
  await press('[data-depth="away"]');
  assert.equal(await page.locator("#drawing [data-wedge]").count(), 2);
  await press("#reveal");
  await page.waitForSelector("#answer:visible");
  assert.match(await page.textContent("#name"), /^\(2[RS],3[RS]\)-3-chlorobutan-2-ol$/);

  await press("#try-rs");
  await press("#caption");
  assert.ok(await page.isHidden("#answer"));
  const right = await exportPNG(["(2R)-butan-2-ol", "C₄H₁₀O"]);
  assert.equal(await page.locator('#drawing [data-wedge="toward"]').count(), 1);
  await press("#reveal");
  await page.waitForSelector("#answer:visible");
  assert.equal(await page.textContent("#name"), "(2R)-butan-2-ol");
  await press('[data-depth="away"]');
  await page.waitForSelector("#answer:visible");
  assert.equal(await page.textContent("#name"), "(2S)-butan-2-ol");
  assert.equal(await page.locator('#drawing [data-wedge="away"]').count(), 1);
  assert.ok(!right.equals(await exportPNG(["(2S)-butan-2-ol", "C₄H₁₀O"])));
  await press('[data-depth="flat"]');
  await page.waitForSelector("#answer:visible");
  assert.equal(await page.textContent("#name"), "butan-2-ol");
  assert.equal(await page.locator("#drawing [data-wedge]").count(), 0);
  await press("#back");
  assert.equal(await page.textContent("#drawing [data-rs]"), "S");
  await press("#forward");
  assert.equal(await page.textContent("#drawing [data-rs]"), "?");
  const ez = () => page.locator("#drawing [data-ez]").allTextContents();
  const checkName = async expected => {
    await page.waitForSelector("#answer:visible, #hint.warning");
    assert.ok(await page.isVisible("#answer"), await page.textContent("#hint"));
    assert.equal(await page.textContent("#name"), expected);
  };
  const review = async (key, expected) => {
    await page.selectOption("#try-ez", key);
    assert.ok(await page.isHidden("#answer"));
    await press("#reveal");
    await checkName(expected);
  };
  // Draw the trans alkene manually, then switch the actual geometry.
  await press("#clear");
  if (touch) await press('[data-panel="bonds"]');
  await draw(-115, 10);
  await draw(-40, -35);
  await press('[data-tool="2"]');
  await draw(35, 10);
  await press('[data-tool="1"]');
  await draw(110, -35);
  await press("#finish");
  assert.deepEqual(await ez(), ["E"]);
  await press("#reveal");
  await checkName("(2E)-but-2-ene");
  const trans = await positions();
  await press('[data-geometry="Z"]');
  await checkName("(2Z)-but-2-ene");
  assert.deepEqual(await ez(), ["Z"]);
  assert.notDeepEqual(await positions(), trans);
  await exportPNG(["(2Z)-but-2-ene", "C₄H₈"]);
  await press("#back");
  assert.deepEqual(await ez(), ["E"]);
  await press("#forward");
  assert.deepEqual(await ez(), ["Z"]);
  await review("butene", "(2E)-but-2-ene");
  await press('[data-geometry=""]');
  await checkName("but-2-ene");
  assert.deepEqual(await ez(), ["?"]);
  await review("chlorobutene", "(2Z)-2-chlorobut-2-ene");
  await press('[data-geometry="E"]');
  await checkName("(2E)-2-chlorobut-2-ene");
  await review("diene", "(2Z,4E)-hexa-2,4-diene");
  assert.deepEqual(await ez(), ["Z", "E"]);
  await press("#next-alkene");
  await press('[data-geometry="Z"]');
  await checkName("(2Z,4Z)-hexa-2,4-diene");
  assert.deepEqual(await ez(), ["Z", "Z"]);
  await review("mixed", "(4S,5E)-4,6-dichlorohept-5-en-2-one");
  await press('[data-geometry="Z"]');
  await checkName("(4S,5Z)-4,6-dichlorohept-5-en-2-one");
  assert.equal(await page.textContent("#drawing [data-rs]"), "S");
  await exportPNG(["(4S,5Z)-4,6-dichlorohept-5-en-2-one", "C₇H₁₀Cl₂O"]);
  await review("terminal", "2-propylhex-1-ene");
  assert.equal(await formula(), "C₉H₁₈");
  assert.match(await page.textContent("#other"), /2-propyl-1-hexene/);
  assert.ok(await page.isHidden("#ez"));
  assert.deepEqual(await ez(), []);
  if (!await page.isChecked("#numbers")) await press("#numbers");
  const parentIds = kind => page.locator("#drawing [data-" + kind + "][data-parent]")
    .evaluateAll((nodes, key) => nodes.map(n => Number(n.dataset[key])), kind);
  const checkParent = async (atoms, bonds) => {
    assert.deepEqual(await parentIds("atom"), atoms);
    assert.deepEqual(await parentIds("bond"), bonds);
    assert.equal(await page.locator("#drawing [data-parent-trace] path").count(), bonds.length);
  };
  const numbers = () => page.locator("#drawing [data-atom]").allTextContents();
  const sixCarbons = ["6", "5", "4", "3", "2", "", "", "", "1"];
  assert.deepEqual(await numbers(), sixCarbons);
  assert.equal(await page.textContent("#highlight-label"), "Highlight parent chain");
  assert.ok(!await page.isChecked("#highlight-parent"));
  await checkParent([], []);
  const terminalPNG = () => exportPNG(["2-propylhex-1-ene", "C₉H₁₈"]);
  const numbersOnly = await terminalPNG();
  await press("#highlight-label");
  assert.deepEqual(await numbers(), sixCarbons);
  // C1 is the last atom drawn. The propyl arm at indices 5–7 is outside the parent.
  await checkParent([0,1,2,3,4,8], [0,1,2,3,7]);
  const both = await terminalPNG();
  assert.ok(!numbersOnly.equals(both), "highlight reaches the downloaded PNG");
  await press("#numbers");
  assert.ok((await numbers()).every(x => !x));
  await checkParent([0,1,2,3,4,8], [0,1,2,3,7]);
  assert.ok(!both.equals(await terminalPNG()), "hide numbers without removing the highlight");
  await press("#highlight-parent");
  const plain = await terminalPNG();
  await checkParent([], []);
  await press("#numbers");
  await press("#highlight-parent");
  await press("#reveal");
  assert.ok(await page.isHidden("#numbering"));
  await checkParent([], []);
  assert.ok(plain.equals(await terminalPNG()), "a hidden answer must not expose the parent");
  await press("#reveal");
  await checkName("2-propylhex-1-ene");
  assert.ok(both.equals(await terminalPNG()), "revealing again restores both options");
  const aromatic = examples.getByRole("button", { name: "Aromatic acid", exact: true });
  if (touch) await aromatic.tap();
  else await aromatic.click();
  await checkParent([], []);
  await press("#reveal");
  await checkName("benzoic acid");
  assert.equal(await page.textContent("#highlight-label"), "Highlight parent ring");
  await checkParent([0,1,2,3,4,5], [0,1,2,3,4,5]);
  // Draw CH3–CH=CH–CH2–CH2–C≡CH in both directions. The uneven sketch
  // must give the same alternating bends and the same straight end.
  let reference;
  for (const reverse of [false, true]) {
    await press("#clear");
    if (touch) await press('[data-panel="bonds"]');
    const sketch = [[-108,-37], [-75,-10], [-43,-41], [-5,-15], [33,-39], [66,-12], [102,15]];
    const bonds = [1,2,1,1,1,3];
    if (reverse) { sketch.reverse(); bonds.reverse(); }
    for (const [i, [x, y]] of sketch.entries()) {
      if (i && (i === 1 || bonds[i-1] !== bonds[i-2])) await press('[data-tool="' + bonds[i-1] + '"]');
      await draw(x, y);
    }
    const original = await positions();
    await press("#finish");
    const clean = await positions();
    const chain = reverse ? clean.slice().reverse() : clean;
    const slopes = chain.slice(1).map((p, i) => Math.round(
      Math.atan2(p.y - chain[i].y, p.x - chain[i].x) * 180 / Math.PI));
    assert.deepEqual(slopes, [30, -30, 30, -30, 30, 30]);
    const rounded = chain.map(p => [Math.round(p.x), Math.round(p.y)]);
    if (reference) assert.deepEqual(rounded, reference);
    reference = rounded;
    await press("#layout");
    assert.deepEqual(await positions(), original);
    await press("#layout");
    assert.deepEqual(await positions(), clean);
    await press("#reveal");
    await checkName("(5E)-hept-5-en-1-yne");
    assert.deepEqual(await ez(), ["E"]);
    await checkParent([0,1,2,3,4,5,6], [0,1,2,3,4,5]);
    assert.equal(await page.textContent("#highlight-label"), "Highlight parent chain");
    await exportPNG(["(5E)-hept-5-en-1-yne", "C₇H₁₀"]);
  }
  assert.deepEqual(errors, []);
  console.log((touch ? "Touch" : "Desktop") + " passed parent chain and ring highlighting, numbering, zigzags from either end, E/Z, R/S, restore, resume, branch, history, names and PNGs.");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await check(browser, false);
    await check(browser, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
