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
  const exportPNG = async () => {
    const [download] = await Promise.all([page.waitForEvent("download"), press("#export")]);
    assert.match(download.suggestedFilename(), /\.png$/);
    const data = fs.readFileSync(await download.path());
    assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const longest = Math.max(data.readUInt32BE(16), data.readUInt32BE(20));
    assert.ok(longest >= 1500 && longest <= 3200);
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
  await press("#plus");
  await press("#plus");
  assert.ok(numbered.equals(await exportPNG()), "zoom must not change the PNG");
  await press("#numbers");
  const labelled = await exportPNG();
  assert.ok(!numbered.equals(labelled), "the numbering switch should affect the PNG");
  await press(".bar label");
  assert.ok(!labelled.equals(await exportPNG()), "the label switch should affect the PNG");
  assert.equal(await page.textContent("#name"), "2-methylprop-2-en-1-amine");
  assert.equal(await mode(), "finished");
  assert.deepEqual(errors, []);
  console.log((touch ? "Touch" : "Desktop") + " passed layout, restore, resume, branch, history, clear, names and PNG downloads.");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await check(browser, false);
    await check(browser, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
