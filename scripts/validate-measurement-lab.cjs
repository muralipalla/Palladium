const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { expectPhysicsModule } = require("./physics-module-navigation.cjs");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const route = "simulations/Mechanics/measurement_lab.html";
const html = read(route);
const highlight = html.match(/<input\b[^>]*\bid="highlight"[^>]*>/)?.[0];
assert.ok(highlight && !/\bchecked\b/.test(highlight), "Vernier coincidence must start hidden");
assert.match(html, /Find coincidence/);
expectPhysicsModule(assert.ok, "mechanics", "Mechanics/measurement_lab.html");
assert.ok(read("physics/skills-data.js").includes(route));
assert.ok(read("sitemap.xml").includes(`${route}</loc>`));
const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
assert.equal(ids.length, new Set(ids).size, "IDs must be unique");
for (const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
  if (!match[1].startsWith("https:")) {
    assert.ok(fs.existsSync(path.resolve(root, path.dirname(route), match[1])), `Missing ${match[1]}`);
  }
}

const files = ["measurement_graphics.js", "measurement_lab.js"];
const code = files.map(file => read("simulations/Mechanics/js/" + file)).join("\n");
const { readInstrument, MeasurementGraphics } = vm.runInNewContext(`${code}\n({readInstrument, MeasurementGraphics})`);
const configs = [
  ...[10, 20, 50].map(divisions => ({ tool: "vernier", pitch: 1000, divisions })),
  ...[500, 1000].flatMap(pitch => [50, 100].map(divisions => ({ tool: "screw", pitch, divisions })))
];

let checked = 0;
for (const config of configs) {
  const { tool, pitch, divisions } = config;
  const step = pitch / divisions;
  const maximum = tool === "vernier" ? 50000 : 25000;
  const reading = (width, offset = 0) => readInstrument({ ...config, width, offset });
  assert.equal(reading(-step).gap, 0);
  assert.equal(reading(maximum + step).gap, maximum);
  assert.equal(reading(1.6 * step).gap, 2 * step);
  for (let width = 0; width <= maximum; width += step) {
    for (let offset = -5; offset <= 5; offset++) {
      const r = reading(width, offset);
      assert.equal(r.gap, width);
      assert.equal(r.error, offset * step);
      assert.equal(r.observed, width + r.error);
      assert.equal(r.base + r.index * r.step - r.error, width);
      assert.ok(Number.isInteger(r.index) && r.index >= 0 && r.index < divisions);
      assert.equal(r.base, Math.floor(r.observed / pitch) * pitch);
      if (tool === "vernier") {
        // The matching Vernier mark must land on a whole millimetre.
        assert.equal(r.observed + r.index * (1000 - step), r.base + r.index * 1000);
      }
      checked++;
    }
  }

  const panel = { clientWidth: 960 };
  for (const width of [0, step, pitch - step, pitch, maximum]) {
    for (const offset of [-5, 0, 5]) {
      for (const clientWidth of [280, 850, 5240]) {
        const scale = { clientWidth, clientHeight: 142, setAttribute() {} };
        const r = reading(width, offset);
        if (r.vernier) {
          MeasurementGraphics.draw(panel, scale, r, true, false, true);
          assert.doesNotMatch(panel.innerHTML + scale.innerHTML, /#bc2d0b|#ffd69c/, "Unexpected coincidence mark");
        }
        MeasurementGraphics.draw(panel, scale, r, true, true, true);
        if (r.vernier) {
          assert.match(panel.innerHTML, /#bc2d0b/);
          assert.match(scale.innerHTML, /#bc2d0b/);
        }
        assert.doesNotMatch(panel.innerHTML + scale.innerHTML, /NaN|undefined|Infinity|(?:width|height)="-/);
        assert.match(scale.innerHTML, new RegExp(`>${r.index}</text>`));
        assert.match(scale.innerHTML, new RegExp(`>${r.base / 1000}</text>`));
      }
    }
  }
}

console.log(`Measurement lab passed ${checked} readings across ${configs.length} scale settings.`);
