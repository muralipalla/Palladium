import { createPlot } from './particle-wave-plot.mjs';

// The state ψ(x) ∝ exp[−x²/(4σx²)] exp(ik₀x) is a minimum-uncertainty
// Gaussian. Dimensionless units use ħ = 1 and particle mass m = 1.
const samples = (min, max, n = 480) => Array.from({ length: n + 1 }, (_, i) => min + (max - min) * i / n);
const positionGrid = samples(-10, 10);
const momentumGrid = samples(-6, 8);
const gaussian = (x, mean, sigma) => Math.exp(-0.5 * ((x - mean) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));

export function mountUncertainty(container) {
  if (!container) return;
  container.innerHTML = `
    <div class="uncertainty-demo">
      <div class="uncertainty-controls">
        <label class="uncertainty-control"><span>Position spread Δx</span><output class="uncertainty-x-output">1.00</output><input class="uncertainty-x" type="range" min="0.45" max="2" step="0.05" value="1" aria-label="Position spread"></label>
        <label class="uncertainty-control"><span>Mean wave number k₀</span><output class="uncertainty-k-output">2.00</output><input class="uncertainty-k" type="range" min="1" max="4" step="0.1" value="2" aria-label="Mean wave number"></label>
      </div>
      <div class="uncertainty-readout" aria-live="polite"></div>
      <div class="uncertainty-plots">
        <figure><svg class="uncertainty-wave"></svg><figcaption>Real part of the wavefunction at one instant</figcaption></figure>
        <figure><svg class="uncertainty-position"></svg><figcaption>Position probability density |ψ(x)|²</figcaption></figure>
        <figure><svg class="uncertainty-momentum"></svg><figcaption>Momentum probability density |φ(p)|²</figcaption></figure>
      </div>
      <p class="uncertainty-note">Narrower position distribution → broader momentum distribution. The shaded regions mark one standard deviation on either side of each mean.</p>
      <p class="uncertainty-note">Here ħ = m = 1. The carrier wavelength λ₀ = 2π/k₀ corresponds to mean momentum p₀ = ħk₀ = h/λ₀; for a nonrelativistic free particle, mean velocity v₀ = p₀/m.</p>
      <details class="uncertainty-detail"><summary>Why does localization change momentum spread?</summary><p>A localized wave packet is a superposition of wave numbers. A narrower Gaussian packet requires a broader wave-number distribution. Momentum p = ħk therefore has a broader probability distribution. The spread refers to the standard deviations of position and momentum outcomes in repeated preparations of the same state.</p><p>For every quantum state with finite standard deviations, Δx Δp ≥ ħ/2. This particular unchirped Gaussian reaches the lower bound: Δp = ħ/(2Δx). Equality is special to minimum-uncertainty states; a general state can have a larger product. A mean wavelength alone does not determine either spread.</p></details>
    </div>`;
  const wave = createPlot(container.querySelector('.uncertainty-wave'), {
    title: 'A Gaussian wave packet', description: 'Real part of a Gaussian electron wave packet at a fixed time. The oscillation wavelength changes with mean wave number, while its envelope depends on the position spread.',
    xDomain: [-10, 10], xTicks: [-10, -5, 0, 5, 10], xLabel: 'Position x', yDomain: [-1.05, 1.05], yTicks: [-1, 0, 1], yLabel: 'Real part of ψ', height: 230,
  });
  const pos = createPlot(container.querySelector('.uncertainty-position'), {
    title: 'Position probability density', description: 'The Gaussian position density has standard deviation delta x. The shaded region covers one standard deviation either side of the mean.',
    xDomain: [-10, 10], xTicks: [-10, -5, 0, 5, 10], xLabel: 'Position x', yDomain: [0, 1], yTicks: [0, 0.5, 1], yLabel: 'Probability density', height: 230,
  });
  const mom = createPlot(container.querySelector('.uncertainty-momentum'), {
    title: 'Momentum probability density', description: 'The Gaussian momentum density is centered on the mean momentum and has standard deviation delta p. The shaded region covers one standard deviation on either side.',
    xDomain: [-6, 8], xTicks: [-6, -3, 0, 3, 6], xLabel: 'Momentum p', yDomain: [0, 1.8], yTicks: [0, 0.9, 1.8], yLabel: 'Probability density', height: 230,
  });
  const dxInput = container.querySelector('.uncertainty-x');
  const kInput = container.querySelector('.uncertainty-k');
  function draw() {
    const dx = Number(dxInput.value);
    const k = Number(kInput.value);
    const dp = 1 / (2 * dx);
    const lambda = 2 * Math.PI / k;
    const factor = (2 * Math.PI * dx * dx) ** -0.25;
    container.querySelector('.uncertainty-x-output').value = dx.toFixed(2);
    container.querySelector('.uncertainty-k-output').value = k.toFixed(2);
    container.querySelector('.uncertainty-readout').textContent = `Δx = ${dx.toFixed(2)} · Δp = ${dp.toFixed(2)} · Δx Δp = 0.50 = ħ/2     |     λ₀ = ${lambda.toFixed(2)} · p₀ = ${k.toFixed(2)} · v₀ = ${k.toFixed(2)}`;
    wave.update({ traces: [{ points: positionGrid.map(x => [x, factor * Math.exp(-x * x / (4 * dx * dx)) * Math.cos(k * x)]), color: '#6ce4f5', width: 2.5 }] });
    pos.update({ bands: [{ from: -dx, to: dx, color: '#6ce4f5', opacity: 0.12 }], guides: [{x: 0, dash: '5 5'}], traces: [{ points: positionGrid.map(x => [x, gaussian(x, 0, dx)]), color: '#6ce4f5', width: 2.7, fill: true, fillOpacity: 0.14 }] });
    mom.update({ bands: [{ from: k - dp, to: k + dp, color: '#ffac83', opacity: 0.12 }], guides: [{x: k, dash: '5 5'}], traces: [{ points: momentumGrid.map(p => [p, gaussian(p, k, dp)]), color: '#ffac83', width: 2.7, fill: true, fillOpacity: 0.14 }] });
  }
  dxInput.addEventListener('input', draw);
  kInput.addEventListener('input', draw);
  draw();
}
