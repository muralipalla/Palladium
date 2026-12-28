// With Playwright installed, pass the HTTP(S) URL of the Palladium homepage.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = process.argv[2] || "http://127.0.0.1:8000/";

async function check(browser, mode) {
  const touch = mode === "touch";
  const page = await browser.newPage({
    viewport: touch ? { width: 375, height: 812 } : { width: 1366, height: 820 },
    hasTouch: touch, isMobile: touch, reducedMotion: touch ? "reduce" : "no-preference",
    javaScriptEnabled: mode !== "no-js"
  });
  const requests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/solar-system-hero\.mjs|three[.@]|OrbitControls|solar-system\.svg/.test(request.url())) requests.push(request.url());
  });
  await page.route("https://www.googletagmanager.com/**", route => route.fulfill({ body: "" }));
  if (mode === "blocked") {
    await page.route("**/OrbitControls.js", route => route.abort());
  }
  if (mode === "missing-module") {
    await page.route("**/solar-system-hero.mjs*", route => route.abort());
  }
  if (mode === "no-webgl") {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        return name.includes("webgl") ? null : original.call(this, name, ...args);
      };
    });
  }

  const response = await page.goto(root);
  assert.doesNotMatch(await response.text(), /solarSystem(Error|Loading)|preparing the solar|solar system could not load/i);
  const poster = page.locator("[data-nosnippet] #solarSystemViewer img");
  const launch = page.locator("#solarLaunchButton");
  const canvas = page.locator("#solarSystemViewer canvas");
  async function checkPoster() {
    await poster.waitFor();
    assert.ok(await poster.evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
    assert.ok(await page.isHidden("#solarSystemActions"));
    assert.equal(await canvas.count(), 0);
  }
  if (mode === "no-js") {
    await checkPoster();
    assert.ok(requests.every(url => url.endsWith("solar-system.svg")));
    assert.ok(await launch.isHidden());
  } else {
    if (["blocked", "missing-module", "no-webgl"].includes(mode)) {
      await page.getByRole("button", { name: "Retry 3D" }).waitFor();
      await checkPoster();
    } else {
      await canvas.waitFor();
      assert.equal(await poster.count(), 0);
      assert.ok(!requests.some(url => url.endsWith("solar-system.svg")), "No fallback download on 3D startup");
      assert.ok(await launch.isHidden());
      assert.ok(await canvas.evaluate(el => el !== document.activeElement));
      assert.equal(await page.textContent("#solarMotionButton"), touch ? "Play" : "Pause");
      await page.click("#solarMotionButton");
      assert.equal(await page.textContent("#solarMotionButton"), touch ? "Pause" : "Play");
      if (touch) await canvas.tap();
      else await canvas.click();
      assert.equal(await page.innerText("#solarSystemLabel"), "Sun");
      await page.click("#solarResetButton");
      assert.ok(await page.isHidden("#solarSystemLabel"));
      await canvas.evaluate(el => el.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
      await launch.waitFor();
      await checkPoster();
      if (touch) await launch.tap();
      else await launch.press("Enter");
      await canvas.waitFor();
      assert.equal(await canvas.count(), 1);
      assert.equal(await poster.count(), 0);
      if (!touch) assert.ok(await canvas.evaluate(el => el === document.activeElement));
    }
    assert.ok(requests.some(url => url.includes("solar-system-hero.mjs")));
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  await page.close();
  console.log(mode, "passed");
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--enable-unsafe-swiftshader"] });
  try {
    for (const mode of ["desktop", "touch", "no-js", "missing-module", "blocked", "no-webgl"]) await check(browser, mode);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
