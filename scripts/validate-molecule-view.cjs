// Pass the website root to test Three.js over HTTP. Without a URL, exercise
// the direct file fallback used by downloaded copies of the builder.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require("playwright");
const root = process.argv[2] || pathToFileURL(path.resolve(__dirname, "..") + path.sep).href;

async function test(browser, touch) {
  const viewport = touch ? { width: 375, height: 812 } : { width: 1366, height: 860 };
  const p = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  const loaded = [];
  p.on("request", request => loaded.push(request.url()));
  await p.addInitScript(() => localStorage.setItem("palladium.analytics.exclude", "1"));
  await p.goto(new URL("chemistry/modules.html", root).href);
  const press = selector => touch ? p.tap(selector) : p.click(selector);
  await press('a[href="molecule-builder/index.html"]');
  await p.waitForSelector(".workbench:not([inert])");
  assert.ok(await p.isDisabled("#show-3d"));
  assert.ok(await p.isDisabled("#model-export"));
  assert.ok(await p.isChecked("#model-caption"));
  assert.ok(!loaded.some(url => /openchemlib-core|three\.module/.test(url)));
  const expand = async () => {
    await press("#fullscreen");
    await p.waitForSelector(".workbench.expanded");
    await p.waitForFunction(() => Math.abs(document.querySelector(".workbench").clientWidth - innerWidth) < 2);
    assert.equal(await p.getAttribute("#fullscreen", "aria-label"), "Exit full screen");
  };
  const contract = async () => {
    await press("#fullscreen");
    await p.waitForSelector(".workbench:not(.expanded)");
  };
  await expand();
  assert.ok(await p.isVisible("#canvas"));
  await contract();
  await p.selectOption("#try-ez", "mixed");
  await press("#reveal");
  await p.waitForSelector("#answer:visible");
  await press("#highlight-label");
  const sketch = await p.locator("#drawing").innerHTML();
  const ready = async () => {
    await p.waitForFunction(() => document.querySelector("#elements span") ||
      !document.querySelector("#model-status").textContent.includes("Building"));
    assert.equal(await p.textContent("#model-status"), "");
    assert.ok(await p.isEnabled("#spin"));
    assert.ok(await p.isEnabled("#model-export"));
  };
  // Capture the on-screen locants at click time, even during automatic spin.
  // Compare their relative positions with the numbers painted into the PNG.
  await p.evaluate(() => {
    document.querySelector("#model-export").addEventListener("click", () => {
      window.positions = Array.from(document.querySelectorAll("#model-labels span"),
        el => [el.textContent, parseFloat(el.style.left), parseFloat(el.style.top)]);
      window.ink = [];
    }, true);
    const paint = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
      if (this.canvas.width === 1920) window.ink.push([text, x, y, this.canvas.height]);
      return paint.call(this, text, x, y, ...rest);
    };
  });
  const mixed = ["(4S,5E)-4,6-dichlorohept-5-en-2-one", "C₇H₁₀Cl₂O"];
  const exportModel = async (caption = mixed) => {
    const [download] = await Promise.all([p.waitForEvent("download"), press("#model-export")]);
    const data = fs.readFileSync(await download.path());
    assert.match(download.suggestedFilename(), /^molecule-3D-.*\.png$/);
    assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(data.readUInt32BE(16), 1920);
    const height = data.readUInt32BE(20);
    const [screen, ink] = await p.evaluate(() => [window.positions, window.ink]);
    const labels = ink.splice(0, screen.length);
    assert.deepEqual(ink.map(line => line[0]), caption);
    if (labels.length) {
      const frameHeight = labels[0][3];
      if (caption.length) assert.ok(frameHeight < ink[0][2] && ink[0][2] < ink[1][2] && ink[1][2] < height);
      else assert.equal(frameHeight, height);
      const relative = marks => {
        const sorted = marks.sort(([a], [b]) => a.localeCompare(b));
        const [, x0, y0] = sorted[0];
        const span = Math.max(...sorted.map(([, x, y]) => Math.hypot(x-x0, y-y0)));
        return sorted.map(([n, x, y]) => [n, (x-x0)/span, (y-y0)/span]);
      };
      const expected = relative(screen);
      relative(labels).forEach(([n, x, y], i) => {
        const [number, u, v] = expected[i];
        assert.equal(n, number);
        assert.ok(Math.hypot(x-u, y-v) < .001, "PNG orientation must match the clicked view");
      });
    }
    return data;
  };
  await press("#show-3d");
  await ready();
  const mode = await p.getAttribute("#model-canvas", "data-renderer");
  assert.equal(mode, root.startsWith("file:") ? "canvas" : "three");
  assert.ok(await p.isHidden("#canvas"));
  assert.equal(await p.textContent("#name"), "(4S,5E)-4,6-dichlorohept-5-en-2-one");
  assert.equal(await p.locator("#model-labels span").count(), 7);
  assert.deepEqual((await p.locator("#elements span").allTextContents()).sort(), ["C","Cl","H","O"]);
  const view = p.locator("#model-canvas");
  const shot = () => view.screenshot();
  const initial = await shot();
  const modelPNG = await exportModel();
  assert.ok(initial.equals(await shot()), "export preserves the view");
  await press("#hydrogens");
  assert.ok(!initial.equals(await shot()));
  assert.ok(!modelPNG.equals(await exportModel()), "PNG follows Show H");
  assert.ok(!(await p.locator("#elements span").allTextContents()).includes("H"));
  await press("#hydrogens");
  await press("#numbers");
  assert.equal(await p.locator("#model-labels span").count(), 0);
  await press("#numbers");
  const before = await shot();
  const box = await view.boundingBox();
  const x = box.x + box.width/2, y = box.y + box.height/2;
  if (touch) {
    const cdp = await p.context().newCDPSession(p);
    const send = (type, offsets) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: offsets.map((dx,id) => ({ id, x: x+dx, y }))
    });
    await send("touchStart", [0]);
    await send("touchMove", [64]);
    await send("touchEnd", []);
    const rotated = await shot();
    assert.ok(!before.equals(rotated), "touch rotation");
    await send("touchStart", [-30,30]);
    await send("touchMove", [-55,55]);
    await send("touchEnd", []);
    assert.ok(!rotated.equals(await shot()), "pinch zoom");
  } else {
    await p.mouse.move(x,y);
    await p.mouse.down();
    await p.mouse.move(x+90,y-60,{ steps: 4 });
    await p.mouse.up();
    const rotated = await shot();
    assert.ok(!before.equals(rotated), "mouse rotation");
    await p.mouse.wheel(0,-100);
    assert.ok(!rotated.equals(await shot()), "wheel zoom");
  }
  assert.ok(!modelPNG.equals(await exportModel()), "PNG follows camera changes");
  await press("#model-reset");
  assert.ok(before.equals(await shot()), "reset camera");
  await press("#spin");
  await p.waitForTimeout(350);
  await exportModel();
  assert.equal(await p.getAttribute("#spin", "aria-pressed"), "true");
  await press("#spin");
  assert.ok(!before.equals(await shot()), "automatic rotation");
  await expand();
  assert.ok(await p.isVisible("#model-canvas"));
  await press("#model-caption");
  await exportModel([]);
  await press("#model-caption");
  await press("#show-2d");
  assert.ok(await p.isVisible(".workbench.expanded #canvas"));
  await contract();
  assert.equal(await p.locator("#drawing").innerHTML(), sketch);
  await press('[data-geometry="Z"]');
  await p.waitForSelector("#answer:visible");
  await press("#show-3d");
  await ready();
  assert.equal(await p.textContent("#name"), "(4S,5Z)-4,6-dichlorohept-5-en-2-one");
  await exportModel(["(4S,5Z)-4,6-dichlorohept-5-en-2-one", "C₇H₁₀Cl₂O"]);
  await press("#try-rs");
  await ready();
  assert.equal(await p.locator("#model-labels span").count(), 0);
  await exportModel(["(2R)-butan-2-ol", "C₄H₁₀O"]);
  assert.ok(await p.isHidden("#answer"), "export must not reveal a hidden answer");
  await press("#show-2d");
  await press('[data-depth="flat"]');
  await press("#show-3d");
  await ready();
  assert.match(await p.textContent("#model-note"), /unspecified/);
  await press("#reveal");
  await p.waitForSelector("#answer:visible");
  assert.equal(await p.textContent("#name"), "butan-2-ol");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.keyboard.press("Escape");
  await p.waitForSelector("#canvas:visible");
  assert.deepEqual(errors, []);
  console.log((touch ? "Touch" : "Desktop") + " passed " + mode + " rendering, 3D PNG angles and captions, fullscreen, rotate, zoom, reset, spin, hydrogen and parent controls, stereo and sketch recovery.");
  await p.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--enable-unsafe-swiftshader"] });
  try {
    await test(browser, false);
    await test(browser, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
