import { SLIT_MIN, SLIT_MAX, createSlitDistribution } from './pw-slit-model.mjs';
import { mountSlitWaveView } from './pw-slit-wave-view.mjs';
import { mountSlitParticleView } from './pw-slit-particle-view.mjs';

const HEIGHT = 356;
const TOP = 16;
const BOTTOM = 336;
const DETECTOR_WIDTH = 24;
const DETECTOR_END_PADDING = 6;
const BINS = 40;
const RANGE = SLIT_MAX - SLIT_MIN;
const BIN_WIDTH = RANGE / BINS;
const HISTOGRAM_MINIMUM = 25;
const SAMPLES = Array.from({ length: 401 }, (_, i) => SLIT_MIN + i * RANGE / 400);
const detectorY = u => TOP + (SLIT_MAX - u) / RANGE * (BOTTOM - TOP);
const pixel = value => value.toFixed(2);

export function mountDoubleSlit(container) {
  if (!container) return;
  container.innerHTML = `
    <div class="slit-demo">
      <div class="slit-settings">
        <label class="slit-configuration">Open slits
          <select class="slit-apertures">
            <option value="both">Both slits</option>
            <option value="one">Upper slit only</option>
          </select>
        </label>
        <label class="slit-slider">Electron wavelength λ / λ₀ <output aria-hidden="true">1.00</output>
          <input class="slit-wavelength" type="range" min="0.7" max="1.5" step="0.05" value="1" aria-label="Electron wavelength relative to reference">
        </label>
      </div>
      <div class="slit-motion-pair" role="group" aria-label="Two predictions for the slit experiment">
        <div class="slit-motion-panel slit-motion-wave">
          <h3>Wave prediction with slit detectors off</h3>
          <div class="slit-wave-view"></div>
        </div>
        <div class="slit-motion-panel slit-motion-particle">
          <h3>Independent particle prediction</h3>
          <div class="slit-particle-view"></div>
          <p>The source fires in all directions. Particles that hit the solid mask bounce back and fade. Gold marks the upper slit path, pink marks the lower one, and cyan marks a bounce.</p>
        </div>
      </div>
      <h3 class="slit-experiment-heading">Compare with simulated electron detections</h3>
      <label class="slit-path-toggle"><input class="slit-path-input" type="checkbox"> Place slit detectors</label>
      <p class="slit-note slit-mode-note" role="status"></p>
      <div class="slit-controls">
        <button type="button" class="slit-one">Send one electron</button>
        <button type="button" class="slit-hundred">Add 100</button>
        <button type="button" class="slit-thousand">Add 1,000</button>
        <button type="button" class="slit-reset">Reset</button>
        <span class="slit-count" role="status">0 detections</span>
      </div>
      <p class="slit-note slit-path-status" role="status" hidden></p>
      <figure class="slit-setup">
        <div class="slit-stage-headings" aria-hidden="true">
          <span class="slit-source-label">Source</span>
          <span class="slit-aperture-label">Slits</span>
          <span class="slit-screen-label">Screen <i>u</i></span>
          <span class="slit-density-label">Density →</span>
        </div>
        <svg class="slit-stage" role="img">
          <path class="slit-guides"></path>
          <path class="slit-ray"></path>
          <path class="slit-barrier"></path>
          <g class="slit-path-marker" data-slit="1" data-active="false" visibility="hidden" aria-hidden="true">
            <circle r="8"></circle><text text-anchor="middle" dominant-baseline="central">1</text>
          </g>
          <g class="slit-path-marker" data-slit="2" data-active="false" visibility="hidden" aria-hidden="true">
            <circle r="8"></circle><text text-anchor="middle" dominant-baseline="central">2</text>
          </g>
          <circle class="slit-source" r="5"></circle>
          <rect class="slit-detector" rx="3"></rect>
          <g class="slit-hits">
            <path class="slit-detections"></path>
            <circle class="slit-latest" cx="0" r="5.5" visibility="hidden"></circle>
          </g>
          <path class="slit-histogram"></path>
          <path class="slit-prediction-independent"></path>
          <path class="slit-prediction-wave"></path>
          <g class="slit-axis-numbers" aria-hidden="true">
            <text class="slit-axis-top">+5</text>
            <text class="slit-axis-center">0</text>
            <text class="slit-axis-bottom">−5</text>
            <text class="slit-axis-zero">0</text>
            <text class="slit-axis-limit"></text>
          </g>
        </svg>
        <figcaption>Each dot lands on the vertical screen. Dashed guides show the possible routes to the latest hit. With slit detectors in place, the guide shows the recorded route. Read across from a screen height to compare the densities.</figcaption>
      </figure>
      <ul class="slit-legend">
        <li class="slit-wave-legend"><span class="slit-key wave" aria-hidden="true"></span>Wave prediction</li>
        <li><span class="slit-key independent" aria-hidden="true"></span><span class="slit-independent-legend">Independent particle prediction</span></li>
        <li><span class="slit-key measured" aria-hidden="true"></span>Simulated detection density</li>
      </ul>
      <p class="slit-note slit-sample-note">Dots appear immediately. The detection density appears after 25 detections.</p>
      <details class="slit-detail"><summary>What are the two predictions?</summary>
        <p>The wave prediction adds the amplitudes from both slits before squaring their magnitude. The independent-particle prediction adds the arrival probabilities from each slit. Its animation treats the solid mask as an ideal reflecting wall and uses the same broad one-slit spread for particles that make it through a slit.</p>
        <p>Ideal slit detectors register which slit an electron passed through and let it continue to the screen. With both slits open, recording the path makes the two routes distinguishable, so their probabilities add without interference. The path counts describe detections on the visible screen.</p>
        <p>The vertical coordinate <i>u</i> is the screen height measured in units of the reference fringe spacing. The horizontal scale is probability density per unit <i>u</i>. Each curve is normalized over the displayed portion of the screen.</p>
        <p>The model uses a far-field approximation, and the apparatus drawing is schematic. Changing wavelength, open slits, or slit detection starts a fresh run.</p>
      </details>
    </div>`;

  const layout = container.querySelector('.slit-setup');
  const stage = container.querySelector('.slit-stage');
  const slider = container.querySelector('.slit-wavelength');
  const apertures = container.querySelector('.slit-apertures');
  const updateWaveView = mountSlitWaveView(container.querySelector('.slit-wave-view'));
  const updateParticleView = mountSlitParticleView(container.querySelector('.slit-particle-view'));
  const sliderOutput = container.querySelector('.slit-slider output');
  const pathInput = container.querySelector('.slit-path-input');
  const pathStatus = container.querySelector('.slit-path-status');
  const waveLegend = container.querySelector('.slit-wave-legend');
  const independentLegend = container.querySelector('.slit-independent-legend');
  const countLabel = container.querySelector('.slit-count');
  const modeNote = container.querySelector('.slit-mode-note');
  const sampleNote = container.querySelector('.slit-sample-note');
  const guides = stage.querySelector('.slit-guides');
  const ray = stage.querySelector('.slit-ray');
  const barrier = stage.querySelector('.slit-barrier');
  const pathMarkers = [stage.querySelector('.slit-path-marker[data-slit="1"]'),
    stage.querySelector('.slit-path-marker[data-slit="2"]')];
  const source = stage.querySelector('.slit-source');
  const detector = stage.querySelector('.slit-detector');
  const hitGroup = stage.querySelector('.slit-hits');
  const detectionDots = stage.querySelector('.slit-detections');
  const latest = stage.querySelector('.slit-latest');
  const histogram = stage.querySelector('.slit-histogram');
  const independentTrace = stage.querySelector('.slit-prediction-independent');
  const waveTrace = stage.querySelector('.slit-prediction-wave');
  const axisTop = stage.querySelector('.slit-axis-top');
  const axisCenter = stage.querySelector('.slit-axis-center');
  const axisBottom = stage.querySelector('.slit-axis-bottom');
  const axisZero = stage.querySelector('.slit-axis-zero');
  const axisLimit = stage.querySelector('.slit-axis-limit');

  let width = stage.clientWidth || 650;
  let wave;
  let independent;
  let waveProbability;
  let independentProbability;
  let total = 0;
  let hitPath = '';
  let latestSlit = null;
  const pathCounts = [0, 0];
  const counts = Array(BINS).fill(0);

  function render() {
    const sourceX = width * 0.08;
    const barrierX = width * 0.30;
    const screenX = width * (width < 480 ? 0.54 : 0.62);
    const detectorRight = screenX + DETECTOR_WIDTH / 2;
    const plotStart = detectorRight + 13;
    const plotEnd = width - 12;
    const middle = detectorY(0);
    const targetY = total ? Number(latest.getAttribute('cy')) : middle;
    const upper = middle - 18;
    const lower = middle + 18;
    const oneSlit = apertures.value === 'one';
    const tracking = pathInput.checked;
    const showWavePrediction = !tracking && !oneSlit;
    const showHistogram = total >= HISTOGRAM_MINIMUM;
    const empirical = showHistogram ? counts.map(count => count / (total * BIN_WIDTH)) : [];
    const wavePeak = showWavePrediction ? Math.max(...waveProbability) : 0;
    const maxDensity = Math.ceil(Math.max(0.2, wavePeak, ...independentProbability, ...empirical) * 10) / 10;
    const densityX = value => plotStart + value / maxDensity * (plotEnd - plotStart);
    const numberAt = (element, x, y) => {
      element.setAttribute('x', x);
      element.setAttribute('y', y);
    };

    stage.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`);
    const plotDescription = showWavePrediction
      ? 'The density plot compares the wave and independent particle predictions.'
      : `The density plot shows ${oneSlit ? 'the single-slit diffraction prediction' : 'the prediction with slit detectors'}.`;
    stage.setAttribute('aria-label', `Electron source, ${oneSlit ? 'one open slit' : 'two open slits'} and a vertical screen. ${total.toLocaleString()} simulated detections on the screen. ${tracking ? 'Slit detectors are in place. ' : ''}${latestSlit === null ? '' : `The latest hit passed through slit ${latestSlit + 1}. `}${plotDescription}${showHistogram ? ' The histogram shows the density of simulated hits.' : ''}`);
    layout.style.setProperty('--slit-source-position', `${100 * sourceX / width}%`);
    layout.style.setProperty('--slit-aperture-position', `${100 * barrierX / width}%`);
    layout.style.setProperty('--slit-screen-position', `${100 * screenX / width}%`);
    layout.style.setProperty('--slit-density-position', `${50 * (plotStart + plotEnd) / width}%`);
    source.setAttribute('cx', sourceX);
    source.setAttribute('cy', middle);
    barrier.setAttribute('d', `M ${barrierX} ${TOP} V ${upper - 6} M ${barrierX} ${upper + 6} V ${oneSlit ? BOTTOM : lower - 6}${oneSlit ? '' : ` M ${barrierX} ${lower + 6} V ${BOTTOM}`}`);
    const slitPositions = [upper, lower];
    const openPositions = oneSlit ? [upper] : slitPositions;
    const guidePositions = tracking
      ? (latestSlit === null ? [] : [slitPositions[latestSlit]])
      : openPositions;
    ray.setAttribute('d', guidePositions.map(y =>
      `M ${sourceX} ${middle} L ${barrierX} ${y} L ${screenX} ${targetY}`).join(' '));
    ray.setAttribute('data-path-recorded', String(latestSlit !== null));
    pathMarkers.forEach((marker, index) => {
      marker.setAttribute('transform', `translate(${barrierX + 13} ${slitPositions[index]})`);
      marker.setAttribute('visibility', tracking && (!oneSlit || index === 0) ? 'visible' : 'hidden');
      marker.setAttribute('data-active', String(index === latestSlit));
    });
    detector.setAttribute('x', screenX - DETECTOR_WIDTH / 2);
    detector.setAttribute('y', TOP - DETECTOR_END_PADDING);
    detector.setAttribute('width', DETECTOR_WIDTH);
    detector.setAttribute('height', BOTTOM - TOP + 2 * DETECTOR_END_PADDING);
    hitGroup.setAttribute('transform', `translate(${screenX} 0)`);
    guides.setAttribute('d', [TOP, middle, BOTTOM].map(y => `M ${detectorRight} ${y} H ${plotEnd}`).join(' ')
      + [plotStart, (plotStart + plotEnd) / 2, plotEnd].map(x => ` M ${x} ${TOP} V ${BOTTOM}`).join(''));
    const screenScaleX = screenX - DETECTOR_WIDTH / 2 - 6;
    numberAt(axisTop, screenScaleX, TOP + 4);
    numberAt(axisCenter, screenScaleX, middle + 4);
    numberAt(axisBottom, screenScaleX, BOTTOM);
    numberAt(axisZero, plotStart, HEIGHT - 4);
    numberAt(axisLimit, plotEnd, HEIGHT - 4);
    axisLimit.textContent = maxDensity.toFixed(1);

    const pathFor = values => values.map((value, index) =>
      `${index ? 'L' : 'M'}${pixel(densityX(value))},${pixel(detectorY(SAMPLES[index]))}`).join('');
    independentTrace.setAttribute('d', pathFor(independentProbability));
    waveLegend.hidden = !showWavePrediction;
    if (showWavePrediction) waveTrace.setAttribute('d', pathFor(waveProbability));
    else waveTrace.removeAttribute('d');
    if (showHistogram) {
      const steps = empirical.map((value, i) => {
        const y0 = pixel(detectorY(SLIT_MIN + i * BIN_WIDTH));
        const y1 = pixel(detectorY(SLIT_MIN + (i + 1) * BIN_WIDTH));
        return `L${pixel(densityX(value))},${y0} V${y1}`;
      });
      histogram.setAttribute('d', `M${plotStart},${BOTTOM} ${steps.join(' ')} L${plotStart},${TOP} Z`);
    } else histogram.removeAttribute('d');
  }

  function add(count) {
    let u;
    const tracking = pathInput.checked;
    const oneSlit = apertures.value === 'one';
    const distribution = tracking ? independent : wave;
    const newHits = [];
    for (let i = 0; i < count; i++) {
      if (tracking) {
        // Equal illumination and identical slit profiles give equally likely records.
        latestSlit = oneSlit || Math.random() < 0.5 ? 0 : 1;
        pathCounts[latestSlit]++;
      }
      u = distribution.sample();
      const bin = Math.max(0, Math.min(BINS - 1, Math.floor((u - SLIT_MIN) / BIN_WIDTH)));
      counts[bin]++;
      // Place each mark at x = 0 inside the group translated to the detector.
      newHits.push(`M0,${pixel(detectorY(u))} h0.01`);
    }
    total += count;
    hitPath += newHits.join(' ');
    detectionDots.setAttribute('d', hitPath);
    latest.setAttribute('cy', detectorY(u));
    latest.setAttribute('visibility', 'visible');
    countLabel.textContent = `${total.toLocaleString()} ${total === 1 ? 'detection' : 'detections'}`;
    if (tracking) updatePathStatus();
    sampleNote.hidden = total >= HISTOGRAM_MINIMUM;
    render();
  }

  function reset() {
    total = 0;
    hitPath = '';
    latestSlit = null;
    pathCounts.fill(0);
    counts.fill(0);
    detectionDots.removeAttribute('d');
    latest.setAttribute('visibility', 'hidden');
    countLabel.textContent = '0 detections';
    sampleNote.hidden = false;
    const oneSlit = apertures.value === 'one';
    const tracking = pathInput.checked;
    independentLegend.textContent = oneSlit ? 'Single-slit diffraction' : tracking ? 'Prediction with slit detectors' : 'Independent particle prediction';
    modeNote.textContent = oneSlit
      ? 'With one slit open, the screen shows a single-slit diffraction pattern.'
      : tracking
        ? 'Slit detectors record which path each electron takes. The two single-slit probabilities add, leaving a broad spread without double-slit fringes.'
        : 'With the slit detectors off, the screen hits follow the wave prediction and form interference fringes.';
    updatePathStatus();
    render();
  }

  function updatePathStatus() {
    const tracking = pathInput.checked;
    pathStatus.hidden = !tracking;
    pathStatus.textContent = tracking
      ? `Paths for screen hits. Slit 1 (upper) recorded ${pathCounts[0].toLocaleString()}. Slit 2 (lower) recorded ${pathCounts[1].toLocaleString()}.${latestSlit === null ? '' : ` The latest hit passed through slit ${latestSlit + 1}.`}`
      : '';
  }

  function setConditions() {
    const ratio = Number(slider.value);
    const oneSlit = apertures.value === 'one';
    updateWaveView({ ratio, oneSlit });
    updateParticleView({ ratio, oneSlit });
    sliderOutput.value = ratio.toFixed(2);
    independent = createSlitDistribution(ratio, 'independent');
    wave = oneSlit ? independent : createSlitDistribution(ratio);
    independentProbability = SAMPLES.map(independent.density);
    waveProbability = SAMPLES.map(wave.density);
    reset();
  }

  container.querySelector('.slit-one').addEventListener('click', () => add(1));
  container.querySelector('.slit-hundred').addEventListener('click', () => add(100));
  container.querySelector('.slit-thousand').addEventListener('click', () => add(1000));
  container.querySelector('.slit-reset').addEventListener('click', reset);
  slider.addEventListener('input', setConditions);
  apertures.addEventListener('change', setConditions);
  pathInput.addEventListener('change', reset);
  if (typeof ResizeObserver === 'function') new ResizeObserver(([entry]) => {
    const nextWidth = entry.contentRect.width;
    if (nextWidth > 0 && nextWidth !== width) {
      width = nextWidth;
      render();
    }
  }).observe(stage);
  setConditions();
}
