import { createPlot } from './particle-wave-plot.mjs';

const points = 601;
const coordinates = Array.from({ length: points }, (_, index) => index / (points - 1));
const step = 1 / (points - 1);

// The prepared state is the normalized n=2 energy eigenstate of a box 0 < x < L.
// x here means x/L, and L is set to one in the graphs.
function preparedWave(x) {
  return Math.sqrt(2) * Math.sin(2 * Math.PI * x);
}

function integrate(values) {
  return values.reduce((total, value, index) => total + value * (index === 0 || index === values.length - 1 ? 0.5 : 1), 0) * step;
}

function samplePreparedPosition(random = Math.random) {
  // Rejection sampling is exact for p(x) = 2 sin²(2πx) on [0,1].
  while (true) {
    const x = random();
    if (random() < Math.sin(2 * Math.PI * x) ** 2) return x;
  }
}

function normalizedMeasurementState(position, strength) {
  const values = coordinates.map(x => preparedWave(x) * Math.exp(-strength * (x - position) ** 2));
  const norm = Math.sqrt(integrate(values.map(value => value * value)));
  return values.map(value => value / norm);
}

const ticks = [0, 0.25, 0.5, 0.75, 1];
const commonAxis = { xDomain: [0, 1], xTicks: ticks, xLabel: 'Position x / L', height: 230 };

export function mountQuantum(container) {
  container.innerHTML = `
    <div class="quantum-demo">
      <div class="quantum-controls">
        <button type="button" class="quantum-find">Find electron position</button>
        <button type="button" class="quantum-hundred">Add 100 results</button>
        <button type="button" class="quantum-thousand">Add 1,000 results</button>
        <button type="button" class="quantum-reset">Reset</button>
        <span class="quantum-result" role="status" aria-live="polite">Prepared state</span>
      </div>
      <div class="quantum-figures">
        <figure class="quantum-figure">
          <svg class="quantum-wave"></svg>
          <figcaption><span class="quantum-key cyan"></span>Real part of ψ at a fixed phase</figcaption>
        </figure>
        <figure class="quantum-figure">
          <svg class="quantum-probability"></svg>
          <figcaption><span class="quantum-key coral"></span>Position probability density |ψ|²</figcaption>
        </figure>
        <figure class="quantum-figure quantum-detections">
          <figcaption>Measured positions · <span class="quantum-count">0 results</span></figcaption>
          <canvas class="quantum-dots" role="img" aria-label="Measured positions on the x/L axis. No measurements yet."></canvas>
          <div class="quantum-bin-axis" aria-hidden="true"><span>0</span><span>Position x / L</span><span>1</span></div>
          <p class="quantum-screen-note">Each dot marks one independently measured position on the same axis. Nearby results can overlap. The plot below shows their density.</p>
        </figure>
        <figure class="quantum-figure">
          <svg class="quantum-density"></svg>
          <figcaption><span class="quantum-key coral"></span>Measured density · <span class="quantum-key theory"></span>Prepared |ψ|²</figcaption>
        </figure>
      </div>
      <p class="quantum-note">Each result comes from a fresh preparation of the same standing-wave state. A single measurement illustrates localization; batch buttons accumulate independent results.</p>
      <details class="quantum-detail">
        <summary>What is the model?</summary>
        <p>In a one-dimensional infinite well, the prepared wave is ψ(x) = √(2/L) sin(2πx/L) for 0 &lt; x &lt; L. Each outcome is sampled from its ideal position density |ψ|². For the illustration, the prepared wave is multiplied by a Gaussian window centered on that outcome and renormalized. The final window's width parameter is 0.035L. The resulting state's actual spread depends on the prepared wave and the boundaries.</p>
        <p>The narrowing illustrates a measurement update with an ideal sampled position and a finite-width window. It is a chosen display model for localization. A position eigenstate is a delta distribution, and the normalized probability area shown here remains one. <a href="https://ocw.mit.edu/courses/8-321-quantum-theory-i-fall-2017/2ecc07c095d8ae56600f7145c6fb4a6a_MIT8_321F17_lec5.pdf">MIT lecture on finite-resolution position measurement</a></p>
      </details>
    </div>`;

  const wave = createPlot(container.querySelector('.quantum-wave'), {
    ...commonAxis, title: 'Electron wavefunction', yLabel: 'Real part of ψ × √L',
    yDomain: [-1.6, 1.6], yTicks: [-1, 0, 1],
    description: 'The real part of the wavefunction, either the prepared standing wave or the localized state after a measurement.',
  });
  const probability = createPlot(container.querySelector('.quantum-probability'), {
    ...commonAxis, title: 'Position probability density', yLabel: 'Probability density × L',
    yDomain: [0, 2.2], yTicks: [0, 1, 2],
    description: 'The probability density is the squared magnitude of the wavefunction. The total area equals one.',
  });
  const density = createPlot(container.querySelector('.quantum-density'), {
    ...commonAxis, title: 'Density of detected positions', yLabel: 'Probability density × L',
    yDomain: [0, 2.4], yTicks: [0, 1.2, 2.4],
    description: 'A histogram of detected positions normalized to unit area. The dashed curve shows the probability density of the prepared state.',
  });
  const status = container.querySelector('.quantum-result');
  const find = container.querySelector('.quantum-find');
  const hundred = container.querySelector('.quantum-hundred');
  const thousand = container.querySelector('.quantum-thousand');
  const reset = container.querySelector('.quantum-reset');
  const screen = container.querySelector('.quantum-dots');
  const screenContext = screen.getContext('2d');
  const screenAxis = container.querySelector('.quantum-bin-axis');
  const countText = container.querySelector('.quantum-count');
  const binCounts = Array(20).fill(0);
  const detections = [];
  let frameId = 0;
  let frameVersion = 0;
  let lastWaveRange = 0;
  let lastProbabilityRange = 0;
  let measurements = 0;

  function drawScreen() {
    const width = screen.clientWidth || 600;
    const height = 60;
    const pixelRatio = window.devicePixelRatio || 1;
    const left = width < 480 ? 47 : 54;
    const right = width - 21;
    const centerY = height / 2;
    screen.width = Math.round(width * pixelRatio);
    screen.height = Math.round(height * pixelRatio);
    screenContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    screenContext.fillStyle = '#050a12';
    screenContext.fillRect(0, 0, width, height);
    screenContext.strokeStyle = '#7c91a8';
    screenContext.lineWidth = 1;
    screenContext.beginPath();
    screenContext.moveTo(left, centerY);
    screenContext.lineTo(right, centerY);
    screenContext.stroke();
    screenContext.fillStyle = '#ffd29e';
    for (const position of detections) {
      screenContext.beginPath();
      screenContext.arc(left + position * (right - left), centerY, 2.5, 0, 2 * Math.PI);
      screenContext.fill();
    }
    screenAxis.style.paddingLeft = `${left}px`;
    screenAxis.style.paddingRight = '21px';
  }

  function drawDetections() {
    countText.textContent = `${measurements.toLocaleString()} ${measurements === 1 ? 'result' : 'results'}`;
    screen.setAttribute('aria-label', measurements
      ? `Measured positions on the x/L axis, with ${measurements} independent results. Nearby dots may overlap. Counts across 20 equal position bins: ${binCounts.join(', ')}.`
      : 'Measured positions on the x/L axis. No measurements yet.');
    drawScreen();
    const empirical = binCounts.map(count => measurements ? count * binCounts.length / measurements : 0);
    const maxDensity = Math.max(2, ...empirical);
    const yMax = Math.ceil(maxDensity * 1.2 * 10) / 10;
    density.configure({ yDomain: [0, yMax], yTicks: [0, yMax / 2, yMax] });
    const histogram = empirical.flatMap((height, index) => [
      [index / binCounts.length, height], [(index + 1) / binCounts.length, height],
    ]);
    density.update({ traces: [
      { points: histogram, color: '#ffad78', width: 2.5, fill: true, fillOpacity: 0.23 },
      { points: coordinates.map(x => [x, preparedWave(x) ** 2]), color: '#55eeff', dash: '6 5', width: 2 },
    ] });
  }

  function addDetection(position) {
    detections.push(position);
    measurements++;
    binCounts[Math.min(binCounts.length - 1, Math.floor(position * binCounts.length))]++;
  }

  function draw(values, position) {
    const densities = values.map(value => value * value);
    const maxWave = Math.max(...values.map(value => Math.abs(value)), 0.01);
    const maxDensity = Math.max(...densities, 0.01);
    const waveRange = Math.ceil(maxWave * 1.15 * 10) / 10;
    const densityRange = Math.ceil(maxDensity * 1.15 * 10) / 10;
    if (waveRange !== lastWaveRange) {
      wave.configure({ yDomain: [-waveRange, waveRange], yTicks: [-waveRange, 0, waveRange] });
      lastWaveRange = waveRange;
    }
    if (densityRange !== lastProbabilityRange) {
      probability.configure({ yDomain: [0, densityRange], yTicks: [0, densityRange / 2, densityRange] });
      lastProbabilityRange = densityRange;
    }
    const guides = position === null ? [] : [{ x: position, color: '#f1f5ff', dash: '5 5' }];
    wave.update({
      guides,
      traces: [{ points: coordinates.map((x, index) => [x, values[index]]), color: '#55eeff', width: 3 }],
    });
    probability.update({
      guides,
      traces: [{ points: coordinates.map((x, index) => [x, densities[index]]), color: '#ffad78', width: 3, fill: true, fillOpacity: 0.25 }],
    });
  }

  function showPrepared() {
    frameVersion++;
    cancelAnimationFrame(frameId);
    draw(coordinates.map(preparedWave), null);
    status.textContent = 'Prepared state';
  }

  find.addEventListener('click', () => {
    const position = samplePreparedPosition();
    const version = ++frameVersion;
    cancelAnimationFrame(frameId);
    addDetection(position);
    drawDetections();
    status.textContent = `Trial ${measurements}: position x/L = ${position.toFixed(3)}`;
    let start;
    function animate(time) {
      if (version !== frameVersion) return;
      if (start === undefined) start = time;
      const progress = Math.min((time - start) / 900, 1);
      // exp[-(x-x₀)²/(4σ²)] gives a Gaussian probability width σ.
      const strength = progress * progress / (4 * 0.035 ** 2);
      draw(normalizedMeasurementState(position, strength), position);
      if (progress < 1) frameId = requestAnimationFrame(animate);
    }
    frameId = requestAnimationFrame(animate);
  });
  function addBatch(count) {
    showPrepared();
    for (let i = 0; i < count; i++) addDetection(samplePreparedPosition());
    drawDetections();
    status.textContent = `Added ${count.toLocaleString()} independent results`;
  }
  hundred.addEventListener('click', () => addBatch(100));
  thousand.addEventListener('click', () => addBatch(1000));
  reset.addEventListener('click', () => {
    measurements = 0;
    binCounts.fill(0);
    detections.length = 0;
    drawDetections();
    showPrepared();
  });
  if (typeof ResizeObserver === 'function') new ResizeObserver(drawScreen).observe(screen);
  drawDetections();
  showPrepared();
}
