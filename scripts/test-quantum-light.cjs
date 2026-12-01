// Scientific and interaction regression checks for the standalone lesson.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'simulations/Quantum/quantum_of_light.html'), 'utf8');
const inline = html.split('<script>')[1].split('</script>')[0];
const extras = fs.readFileSync(path.join(root, 'simulations/Quantum/quantum_of_light_extras.js'), 'utf8');
const latticeScript = fs.readFileSync(path.join(root, 'simulations/Quantum/quantum_of_light_lattice.js'), 'utf8');
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]));
for (const match of extras.matchAll(/\$\('([^']+)'\)/g)) assert.ok(htmlIds.has(match[1]), `Missing element: ${match[1]}`);
for (const match of latticeScript.matchAll(/getElementById\('([^']+)'\)/g)) assert.ok(htmlIds.has(match[1]), `Missing lattice element: ${match[1]}`);
for (const id of ['temperatureClassical', 'temperatureQuantum', 'temperatureAverage', 'temperatureSpectrum']) assert.ok(htmlIds.has(id + 'Value'));

class Element {
  constructor(id = '') {
    this.id = id;
    this.value = '';
    this.attrs = {};
    this.style = {};
    this.dataset = {};
    this.listeners = {};
    this.children = [];
    this.textContent = '';
    this.hidden = false;
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren() { this.children = []; }
  addEventListener(name, listener) { (this.listeners[name] ??= []).push(listener); }
  dispatchEvent(event) { (this.listeners[event.type] ?? []).forEach(listener => listener(event)); }
  fire(type) { this.dispatchEvent({ type, target: this }); }
}

const elements = {};
const element = id => elements[id] ??= new Element(id);
const defaults = { temperature: '5000', countBand: '2', densityBand: '2', oneDModeLimit: '12', oneDBin: '1', quantumLambda: '500', quantumLambdaAverage: '500', cutoffSlider: '500' };
Object.entries(defaults).forEach(([id, value]) => { element(id).value = value; });
const choices = (field, values) => values.map(value => { const e = new Element(); e.dataset[field] = value; return e; });
const selectors = {
  '.axis-mode': choices('mode', ['wavelength', 'frequency']),
  '.spectrum-scale': choices('scale', ['peak', 'compare']),
  '.standing-choice': choices('standingMode', ['all', '1', '2', '3', '4', '5'])
};
const document = {
  getElementById: element,
  querySelectorAll: selector => selectors[selector] || [],
  createElementNS: () => new Element()
};
let randomIndex = 0;
const math = Object.create(Math);
math.random = () => 1 - Math.exp(-(randomIndex++ % 2 ? 1.5 : .5));
class Event { constructor(type) { this.type = type; } }
const context = vm.createContext({ document, window: { matchMedia: () => ({ matches: true }) }, requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, Event, Math: math, Number, String, Object, Array });
vm.runInContext(inline, context, { filename: 'inline lesson script' });
vm.runInContext(extras, context, { filename: 'quantum_of_light_extras.js' });

const h = 6.62607015e-34, c = 2.99792458e8, k = 1.380649e-23;
const close = (actual, expected, tolerance = 1e-8) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);
const labels = id => element(id).children.filter(child => child.attrs.class === 'mode-count').map(child => child.textContent);
const bars = id => element(id).children.filter(child => child.attrs.class === 'probability-bar');
const pathPoints = id => [...element(id).attrs.d.matchAll(/[ML] (-?[0-9.]+) (-?[0-9.]+)/g)].map(match => [+match[1], +match[2]]);
const currentProbabilities = () => bars('probabilityBars').map(bar => Number(bar.attrs.height) / 220);

// At 500 nm and 5000 K: hν/kT ≈ 5.755; the probability of any
// excitation is exp(-hν/kT), and the normalized mean is x/(exp(x)-1).
const x = h * c / (500e-9 * k * 5000);
close(x, 5.7551075100, 1e-9);
close(currentProbabilities().reduce((a, b) => a + b, 0), 1, 1e-12);
close(1 - currentProbabilities()[0], Math.exp(-x), 1e-12);
assert.match(element('probabilitySummary').textContent, /0\.32%/);
assert.match(element('probabilitySummary').textContent, /0\.018 kBT/);

// The finite perfect-conductor count is independently enumerated as
// 2×7965 fully positive triples plus 633 permitted single-zero triples.
assert.match(element('latticeTotal').textContent, /16,563 exact modes/);
assert.match(element('latticeTotal').textContent, /2 × 7,965 interior triples \+ 633 boundary triples/);
assert.deepEqual(labels('oneDHistogramBars'), ['6', '4', '4', '3', '3', '2']);
assert.deepEqual(labels('modeCountBars'), ['39,000', '25,000', '17,000', '12,000', '8,300', '6,100']);

// Changing either interval control synchronizes the normalized and absolute
// examples, the histogram labels, and the exact lattice count.
for (let band = 0; band < 6; band++) {
  element('countBand').value = String(band);
  element('countBand').fire('change');
  assert.equal(element('densityBand').value, String(band));
  assert.match(element('densityReading').textContent, new RegExp(labels('modeCountBars')[band] + ' modes'));
  assert.ok(element('latticeTotal').textContent.includes('exact modes'));
}
element('densityBand').value = '2';
element('densityBand').fire('change');
assert.equal(element('countBand').value, '2');
const lattice = context.window.quantumLightModeData.lattice[2];
assert.equal(lattice.slices.length, 51);
assert.equal(lattice.slices.flat().reduce((sum, point) => sum + point.polarizations, 0), 16563);
assert.ok(lattice.slices[0].every(point => point.polarizations === 1));
assert.deepEqual(context.window.quantumLightModeData.lattice.map(band => 2 * band.bulk + band.boundary), [38862, 25009, 16563, 11534, 8314, 6119]);
element('densityReveal').fire('click');
assert.equal(element('densityClassical').style.display, '');
assert.equal(element('densityClassicalLegend').hidden, false);

// Both independent classical samples use an exponential energy distribution;
// deterministic draws here give energies 0.5 kT and 1.5 kT respectively.
element('sampleHundred').fire('click');
assert.match(element('classicalSampleSummary').textContent, /100 samples per mode/);
assert.match(element('classicalSampleSummary').textContent, /mean 0\.50 kBT/);
assert.match(element('classicalSampleSummary').textContent, /mean 1\.50 kBT/);

// Compare mode and wavelength controls, probability normalization, finite
// curves, and shared temperature behavior across the full control range.
for (const T of [1800, 5000, 9000]) {
  element('temperatureQuantum').value = String(T);
  element('temperatureQuantum').fire('input');
  assert.equal(element('temperature').value, String(T));
  assert.equal(element('temperatureSpectrum').value, String(T));
  assert.match(element('classicalSampleSummary').textContent, /No samples yet/);
  for (const nm of [200, 500, 1000, 2600, 5000, 10000]) {
    element('quantumLambdaAverage').value = String(nm);
    element('quantumLambdaAverage').fire('change');
    assert.equal(element('quantumLambda').value, String(nm));
    const probabilities = currentProbabilities();
    close(probabilities.reduce((a, b) => a + b, 0), 1, 1e-12);
    const argument = h * c / (nm * 1e-9 * k * T);
    const q = Math.exp(-argument);
    probabilities.slice(0, 6).forEach((probability, j) => close(probability, (1 - q) * q ** j, 1e-12));
    close(probabilities[6], q ** 6, 1e-12);
    close(Number(element('meanEnergyMarker').attrs.cy), 280 - 225 * argument / Math.expm1(argument), 1e-9);
    assert.match(element('quantumReadout').textContent, new RegExp(`λ = ${nm} nm`));
    for (const id of ['meanEnergyCurve', 'rebuiltQuantum', 'rebuiltClassical', 'cutoffQuantumCurve', 'cutoffClassicalCurve']) {
      assert.doesNotMatch(element(id).attrs.d, /NaN|Infinity/);
    }
  }
  // The reconstructed curve is independently checked against Planck's law.
  const wavelengths = Array.from({ length: 241 }, (_, i) => (200 + 10 * i) * 1e-9);
  const radiances = wavelengths.map(lambda => 2 * h * c ** 2 / (lambda ** 5 * Math.expm1(h * c / (lambda * k * T))));
  const maxRadiance = Math.max(...radiances);
  const points = pathPoints('rebuiltQuantum');
  for (const i of [0, 30, 100, 240]) close(points[i][1], 270 - 200 * radiances[i] / maxRadiance, .006);
}

// Check one quantum cutoff integral against a separate high-resolution
// Simpson integration, and compare the classical analytic expression.
element('temperature').value = '5000';
element('temperature').fire('input');
element('cutoffSlider').value = '500';
element('cutoffSlider').fire('input');
const cutoffX = h * c / (500e-9 * k * 5000);
const integrate = (end, n) => {
  const f = value => value === 0 ? 0 : value ** 3 / Math.expm1(value);
  const step = end / n;
  let sum = f(end);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(i * step);
  return sum * step / 3 / (Math.PI ** 4 / 15);
};
const quantumFraction = integrate(cutoffX, 20000);
const classicalRatio = 5 * cutoffX ** 3 / Math.PI ** 4;
const yFor = value => 300 - 40 * (Math.log10(value) + 2);
close(Number(element('cutoffQuantumMarker').attrs.cy), yFor(quantumFraction), 1e-4);
close(Number(element('cutoffClassicalMarker').attrs.cy), yFor(classicalRatio), 1e-9);
assert.ok(quantumFraction > 0 && quantumFraction < 1);
for (const T of [1800, 5000, 9000]) {
  element('temperature').value = String(T);
  element('temperature').fire('input');
  for (const nm of [200, 500, 1000]) {
    element('cutoffSlider').value = String(nm);
    element('cutoffSlider').fire('input');
    const parameter = h * c / (nm * 1e-9 * k * T);
    const expectedQuantum = Math.min(1, integrate(parameter, 20000));
    const expectedClassical = 5 * parameter ** 3 / Math.PI ** 4;
    close(Number(element('cutoffQuantumMarker').attrs.cy), yFor(expectedQuantum), .001);
    close(Number(element('cutoffClassicalMarker').attrs.cy), yFor(expectedClassical), 1e-9);
    assert.ok(expectedQuantum > 0 && expectedQuantum <= 1);
  }
}

// The two spectrum scaling modes and curve visibility controls remain usable.
element('temperature').value = '5000';
element('temperature').fire('input');
selectors['.spectrum-scale'][1].fire('click');
assert.equal(element('referenceLegend').hidden, false);
assert.equal(element('referenceCurve').attrs.d, element('experimentalCurve').attrs.d);
element('showClassicalCurve').fire('click');
assert.equal(element('rebuiltClassical').style.display, 'none');
element('showClassicalCurve').fire('click');
assert.equal(element('rebuiltClassical').style.display, '');
assert.equal(pathPoints('rebuiltQuantum').length, 241);

console.log('Quantum of Light: scientific and interaction checks passed.');
