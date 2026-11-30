import { createPlot } from './particle-wave-plot.mjs';

// u = y d/(λ₀ L), where y is position on the screen. The slit width is
// a = 0.2d. The displayed screen is finite and sampling is conditional on
// landing in -5 <= u <= 5.
const MIN = -5;
const MAX = 5;
const BINS = 40;
const SAMPLE_POINTS = 1001;
const coordinates = Array.from({ length: SAMPLE_POINTS }, (_, i) => MIN + (MAX - MIN) * i / (SAMPLE_POINTS - 1));
const sinc = x => Math.abs(x) < 1e-12 ? 1 : Math.sin(x) / x;
function intensity(u, ratio) {
  const phase = Math.PI * u / ratio;
  return sinc(0.2 * phase) ** 2 * Math.cos(phase) ** 2;
}
function normalization(ratio) {
  const spacing = (MAX - MIN) / (SAMPLE_POINTS - 1);
  return coordinates.reduce((sum, u, i) => sum + intensity(u, ratio) * (i === 0 || i === SAMPLE_POINTS - 1 ? 0.5 : 1), 0) * spacing;
}
function samplePosition(ratio) {
  // The product sinc² × cos² is always <= 1.
  while (true) {
    const u = MIN + (MAX - MIN) * Math.random();
    if (Math.random() < intensity(u, ratio)) return u;
  }
}

export function mountDoubleSlit(container) {
  container.innerHTML = `
    <div class="slit-demo">
      <figure class="slit-setup">
        <svg viewBox="0 0 650 200" role="img" aria-label="Schematic of an electron source, two slits and a detection screen. Two possible paths lead to the same screen position.">
          <rect x="0" y="0" width="650" height="200" fill="#0a1422"/>
          <circle cx="65" cy="93" r="8" fill="#70e9f1"/>
          <path d="M 80 93 L 280 67 L 575 93 M 80 93 L 280 119 L 575 93" stroke="#7ce8f3" stroke-width="2" stroke-dasharray="6 6" fill="none"/>
          <path d="M 280 20 V 58 M 280 76 V 110 M 280 128 V 166" stroke="#c8d8ed" stroke-width="9" stroke-linecap="round"/>
          <line x1="575" y1="20" x2="575" y2="166" stroke="#ffb789" stroke-width="5"/>
          <circle cx="575" cy="93" r="5" fill="#fff"/>
          <text x="65" y="190" fill="#e3f0ff" text-anchor="middle" font-size="15">Electron source</text>
          <text x="280" y="190" fill="#e3f0ff" text-anchor="middle" font-size="15">Two slits</text>
          <text x="575" y="190" fill="#e3f0ff" text-anchor="middle" font-size="15">Screen</text>
        </svg>
        <figcaption>Two possible paths contribute to each screen position. The drawing is schematic.</figcaption>
      </figure>
      <label class="slit-slider">Wavelength λ / λ₀ <output aria-hidden="true">1.00</output>
        <input class="slit-wavelength" type="range" min="0.7" max="1.5" step="0.05" value="1" aria-label="Electron wavelength relative to reference">
      </label>
      <div class="slit-controls">
        <button type="button" class="slit-one">Send one electron</button>
        <button type="button" class="slit-hundred">Add 100</button>
        <button type="button" class="slit-thousand">Add 1,000</button>
        <button type="button" class="slit-reset">Reset</button>
        <span class="slit-count" role="status" aria-live="polite">0 detections</span>
      </div>
      <figure class="slit-figure">
        <figcaption>Detected positions on the screen</figcaption>
        <canvas class="slit-screen" role="img" aria-label="No detected positions yet"></canvas>
        <div class="slit-axis" aria-hidden="true"><span>−5</span><span>Screen position u</span><span>5</span></div>
        <figcaption>Each dot is one simulated detection on the same position axis; nearby dots can overlap.</figcaption>
      </figure>
      <figure class="slit-figure">
        <svg class="slit-density"></svg>
        <figcaption><span class="slit-key"></span>Detection density &nbsp; <span class="slit-key theory"></span>Predicted probability density</figcaption>
      </figure>
      <p class="slit-note">Each electron is prepared identically. The paths remain coherent; no which-path information is available. Changing wavelength clears the previous detections.</p>
      <details class="slit-detail"><summary>What is the model?</summary>
        <p>For two identical rectangular slits, coherent amplitudes add. In the far-field, small-angle approximation, the ideal intensity is proportional to sinc²[0.2πu/(λ/λ₀)] cos²[πu/(λ/λ₀)], where sinc(z) = sin(z)/z, slit width a = 0.2d, and u = yd/(λ₀L). The curve and samples are normalized over the displayed screen interval. Every dot is an independent simulated detection, not experimental data.</p>
      </details>
    </div>`;

  const screen = container.querySelector('.slit-screen');
  const context = screen.getContext('2d');
  const axis = container.querySelector('.slit-axis');
  const slider = container.querySelector('.slit-wavelength');
  const sliderOutput = container.querySelector('.slit-slider output');
  const countLabel = container.querySelector('.slit-count');
  const density = createPlot(container.querySelector('.slit-density'), {
    xDomain: [MIN, MAX], xTicks: [-5, -2.5, 0, 2.5, 5], xLabel: 'Screen position u',
    yDomain: [0, 0.7], yTicks: [0, 0.35, 0.7], yLabel: 'Probability density',
    height: 235, title: 'Double-slit detection density',
    description: 'Histogram of simulated electron positions and the predicted double-slit probability density, normalized over the displayed screen.',
  });
  let ratio = 1;
  let norm = normalization(ratio);
  let hits = [];
  const counts = Array(BINS).fill(0);

  function drawScreen() {
    const width = screen.clientWidth || 600;
    const height = 60;
    const pixelRatio = window.devicePixelRatio || 1;
    const left = width < 480 ? 47 : 54;
    const right = width - 21;
    screen.width = Math.round(width * pixelRatio);
    screen.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.fillStyle = '#050a12';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = '#7c91a8';
    context.beginPath();
    context.moveTo(left, height / 2);
    context.lineTo(right, height / 2);
    context.stroke();
    context.fillStyle = '#ffd29e';
    for (const u of hits) {
      context.beginPath();
      context.arc(left + (u - MIN) / (MAX - MIN) * (right - left), height / 2, 2.5, 0, 2 * Math.PI);
      context.fill();
    }
    axis.style.paddingLeft = `${left}px`;
    axis.style.paddingRight = '21px';
  }

  function render() {
    countLabel.textContent = `${hits.length.toLocaleString()} ${hits.length === 1 ? 'detection' : 'detections'}`;
    screen.setAttribute('aria-label', hits.length
      ? `${hits.length} simulated electron detections along the screen position axis. Counts in 40 equal bins: ${counts.join(', ')}.`
      : 'No detected positions yet');
    drawScreen();
    const binWidth = (MAX - MIN) / BINS;
    const empirical = counts.map(count => hits.length ? count / (hits.length * binWidth) : 0);
    const theory = coordinates.map(u => [u, intensity(u, ratio) / norm]);
    const yMax = Math.ceil(Math.max(0.4, ...empirical, ...theory.map(point => point[1])) * 1.15 * 10) / 10;
    density.configure({ yDomain: [0, yMax], yTicks: [0, yMax / 2, yMax] });
    density.update({ traces: [
      { points: empirical.flatMap((height, i) => [[MIN + i * binWidth, height], [MIN + (i + 1) * binWidth, height]]), color: '#ffad78', width: 2.3, fill: true, fillOpacity: 0.2 },
      { points: theory, color: '#55eeff', dash: '6 5', width: 2 },
    ] });
  }
  function add(count) {
    for (let i = 0; i < count; i++) {
      const u = samplePosition(ratio);
      hits.push(u);
      counts[Math.min(BINS - 1, Math.floor((u - MIN) / (MAX - MIN) * BINS))]++;
    }
    render();
  }
  function reset() { hits = []; counts.fill(0); render(); }
  container.querySelector('.slit-one').addEventListener('click', () => add(1));
  container.querySelector('.slit-hundred').addEventListener('click', () => add(100));
  container.querySelector('.slit-thousand').addEventListener('click', () => add(1000));
  container.querySelector('.slit-reset').addEventListener('click', reset);
  slider.addEventListener('input', () => {
    ratio = Number(slider.value);
    sliderOutput.value = ratio.toFixed(2);
    norm = normalization(ratio);
    reset();
  });
  if (typeof ResizeObserver === 'function') new ResizeObserver(drawScreen).observe(screen);
  render();
}
