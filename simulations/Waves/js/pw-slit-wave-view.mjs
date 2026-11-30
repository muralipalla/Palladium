import {
  SLIT_MIN, SLIT_MAX, singleSlitIntensity, doubleSlitIntensity,
} from './pw-slit-model.mjs';

const WIDTH = 480;
const HEIGHT = 240;
const SOURCE = 0.10;
const SOURCE_Y = 0.50;
const MASK = 0.32;
const SCREEN = 0.88;
const SCREEN_TOP = 0.11;
const SCREEN_BOTTOM = 0.89;
const UPPER = 0.44;
const LOWER = 0.56;
const HALF_GAP = 9 / HEIGHT;
const TRANSVERSE_SCALE = 1.7;
const SPEED = 0.27;
const EXIT_COLS = 180;
const INCIDENT_COLS = Math.round(EXIT_COLS * (MASK - SOURCE) / (SCREEN - MASK));
const FIELD_COLS = INCIDENT_COLS + EXIT_COLS;
const FIELD_ROWS = 150;
const radialDistance = (x, y, originX, originY) => Math.hypot(x - originX, TRANSVERSE_SCALE * (y - originY));
// The centered source is equally far from both slit centers.
const SOURCE_TO_SLIT = radialDistance(MASK, UPPER, SOURCE, SOURCE_Y);
const heightCoordinate = y => SLIT_MAX - (SLIT_MAX - SLIT_MIN) * (y - SCREEN_TOP) / (SCREEN_BOTTOM - SCREEN_TOP);
const wavelengthRef = (radialDistance(SCREEN, SCREEN_TOP, MASK, LOWER)
  - radialDistance(SCREEN, SCREEN_TOP, MASK, UPPER)) / SLIT_MAX;
const background = [9, 19, 31];
const crest = [105, 239, 255];
const trough = [254, 153, 121];

function line(context, startX, startY, endX, endY) {
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();
}

export function mountSlitWaveView(container) {
  if (!container) return () => {};

  container.innerHTML = `
    <div class="slit-motion-labels" aria-hidden="true"><span>Source</span><span>Slits</span><span>Screen</span></div>
    <canvas class="slit-motion-canvas slit-wave-canvas" width="${WIDTH}" height="${HEIGHT}" role="img"
      aria-label="Coherent wave model. Wavefronts travel from the source to the mask, then spread from the open slits. Cyan and coral show positive and negative wave amplitude. Gold bands show average intensity at the detector.">
    </canvas>
    <div class="slit-motion-controls">
      <button type="button" class="slit-motion-play">Play waves</button>
      <button type="button" class="slit-motion-reset">Reset waves</button>
    </div>
    <p class="slit-motion-note">Watch the source wave reach the slits, then spread beyond them. Cyan and coral show opposite signs of the amplitude. Gold shows average intensity at the detector. Wavefront spacing is schematic.</p>`;

  const canvas = container.querySelector('.slit-wave-canvas');
  const context = canvas.getContext('2d');
  const play = container.querySelector('.slit-motion-play');
  const reset = container.querySelector('.slit-motion-reset');
  const field = document.createElement('canvas');
  field.width = FIELD_COLS;
  field.height = FIELD_ROWS;
  const fieldContext = field.getContext('2d');
  if (!context || !fieldContext) {
    play.disabled = reset.disabled = true;
    return () => {};
  }
  const image = fieldContext.createImageData(FIELD_COLS, FIELD_ROWS);
  const pixelCount = FIELD_COLS * FIELD_ROWS;
  const arrivalUpper = new Float32Array(pixelCount);
  const arrivalLower = new Float32Array(pixelCount);
  const upperCos = new Float32Array(pixelCount);
  const upperSin = new Float32Array(pixelCount);
  const lowerCos = new Float32Array(pixelCount);
  const lowerSin = new Float32Array(pixelCount);
  const detectorStart = Math.round(SCREEN_TOP * HEIGHT);
  const detectorEnd = Math.round(SCREEN_BOTTOM * HEIGHT);
  let detectorBands = [];
  let ratio = 1;
  let oneSlit = false;
  let waveNumber;
  let time = 0;
  let request = null;
  let last = null;

  function prepareField() {
    waveNumber = 2 * Math.PI / (wavelengthRef * ratio);
    for (let row = 0; row < FIELD_ROWS; row++) {
      const y = (row + 0.5) / FIELD_ROWS;
      const u = heightCoordinate(y);
      const slitEnvelope = Math.sqrt(singleSlitIntensity(u, ratio));
      for (let col = 0; col < FIELD_COLS; col++) {
        const index = row * FIELD_COLS + col;
        if (col < INCIDENT_COLS) {
          const x = SOURCE + (MASK - SOURCE) * (col + 0.5) / INCIDENT_COLS;
          const distance = radialDistance(x, y, SOURCE, SOURCE_Y);
          const phase = waveNumber * distance;
          // A forward-pointing source illuminates both symmetric slits equally.
          const amplitude = ((x - SOURCE) / distance) ** 2;
          arrivalUpper[index] = distance;
          upperCos[index] = amplitude * Math.cos(phase);
          upperSin[index] = amplitude * Math.sin(phase);
          continue;
        }
        const fraction = (col - INCIDENT_COLS + 0.5) / EXIT_COLS;
        const x = MASK + (SCREEN - MASK) * fraction;
        const rUpper = radialDistance(x, y, MASK, UPPER);
        const rLower = radialDistance(x, y, MASK, LOWER);
        // Draw spreading radial fronts near each aperture. Blend their relative
        // phase into the far-field phase at the same screen coordinate u.
        const blend = fraction ** 5;
        const phaseAdjustment = blend * (wavelengthRef * u - (rLower - rUpper)) / 2;
        const phaseUpper = waveNumber * (rUpper - phaseAdjustment);
        const phaseLower = waveNumber * (rLower + phaseAdjustment);
        const amplitude = (1 + blend * (slitEnvelope - 1)) / 2;
        arrivalUpper[index] = rUpper;
        arrivalLower[index] = rLower;
        upperCos[index] = amplitude * Math.cos(phaseUpper);
        upperSin[index] = amplitude * Math.sin(phaseUpper);
        lowerCos[index] = amplitude * Math.cos(phaseLower);
        lowerSin[index] = amplitude * Math.sin(phaseLower);
      }
    }
    detectorBands = Array.from({ length: detectorEnd - detectorStart }, (_, index) => {
      const y = (detectorStart + index + 0.5) / HEIGHT;
      const u = heightCoordinate(y);
      return {
        upperArrival: radialDistance(SCREEN, y, MASK, UPPER),
        lowerArrival: radialDistance(SCREEN, y, MASK, LOWER),
        single: singleSlitIntensity(u, ratio),
        coherent: doubleSlitIntensity(u, ratio),
      };
    });
  }

  function paint() {
    const sourceRadius = SPEED * time;
    const slitRadius = sourceRadius - SOURCE_TO_SLIT;
    const sourceCosine = Math.cos(waveNumber * sourceRadius);
    const sourceSine = Math.sin(waveNumber * sourceRadius);
    const slitCosine = Math.cos(waveNumber * slitRadius);
    const slitSine = Math.sin(waveNumber * slitRadius);
    for (let i = 0; i < pixelCount; i++) {
      const incident = i % FIELD_COLS < INCIDENT_COLS;
      const radius = incident ? sourceRadius : slitRadius;
      const cosine = incident ? sourceCosine : slitCosine;
      const sine = incident ? sourceSine : slitSine;
      let sum = radius >= arrivalUpper[i] ? upperCos[i] * cosine + upperSin[i] * sine : 0;
      if (!incident && !oneSlit && radius >= arrivalLower[i]) sum += lowerCos[i] * cosine + lowerSin[i] * sine;
      const accent = sum >= 0 ? crest : trough;
      const saturation = 0.92 * Math.abs(sum);
      const offset = i * 4;
      image.data[offset] = background[0] + (accent[0] - background[0]) * saturation;
      image.data[offset + 1] = background[1] + (accent[1] - background[1]) * saturation;
      image.data[offset + 2] = background[2] + (accent[2] - background[2]) * saturation;
      image.data[offset + 3] = 255;
    }
    fieldContext.putImageData(image, 0, 0);
    context.fillStyle = '#09131f';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(field, 0, 0, INCIDENT_COLS, FIELD_ROWS,
      SOURCE * WIDTH, 0, (MASK - SOURCE) * WIDTH, HEIGHT);
    context.drawImage(field, INCIDENT_COLS, 0, EXIT_COLS, FIELD_ROWS,
      MASK * WIDTH, 0, (SCREEN - MASK) * WIDTH, HEIGHT);

    context.fillStyle = '#8ff0e6';
    context.beginPath();
    context.arc(SOURCE * WIDTH, SOURCE_Y * HEIGHT, 5, 0, 2 * Math.PI);
    context.fill();

    context.strokeStyle = '#90bcce';
    context.lineWidth = 5;
    const slitX = MASK * WIDTH;
    line(context, slitX, detectorStart, slitX, (UPPER - HALF_GAP) * HEIGHT);
    line(context, slitX, (UPPER + HALF_GAP) * HEIGHT, slitX, oneSlit ? detectorEnd : (LOWER - HALF_GAP) * HEIGHT);
    if (!oneSlit) line(context, slitX, (LOWER + HALF_GAP) * HEIGHT, slitX, detectorEnd);

    const screenX = SCREEN * WIDTH;
    const screenWidth = 20;
    context.fillStyle = '#04080e';
    context.fillRect(screenX - screenWidth / 2, detectorStart, screenWidth, detectorEnd - detectorStart);
    for (let i = 0; i < detectorBands.length; i++) {
      const band = detectorBands[i];
      const readyUpper = slitRadius >= band.upperArrival;
      const readyLower = !oneSlit && slitRadius >= band.lowerArrival;
      if (!readyUpper && !readyLower) continue;
      const intensity = readyUpper && readyLower ? band.coherent : band.single / 4;
      context.fillStyle = `rgba(255, 220, 141, ${Math.sqrt(intensity)})`;
      context.fillRect(screenX - screenWidth / 2 + 1, detectorStart + i, screenWidth - 2, 1);
    }
    context.strokeStyle = '#71879e';
    context.lineWidth = 1.25;
    context.strokeRect(screenX - screenWidth / 2, detectorStart, screenWidth, detectorEnd - detectorStart);
  }

  function pause() {
    if (request !== null) cancelAnimationFrame(request);
    request = last = null;
    play.textContent = 'Play waves';
  }

  function step(now) {
    if (last !== null) time += Math.min((now - last) / 1000, 0.06);
    last = now;
    paint();
    request = requestAnimationFrame(step);
  }

  play.addEventListener('click', () => {
    if (request !== null) return pause();
    play.textContent = 'Pause waves';
    request = requestAnimationFrame(step);
  });
  reset.addEventListener('click', () => { pause(); time = 0; paint(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  prepareField();
  paint();

  return conditions => {
    if (ratio === conditions.ratio && oneSlit === conditions.oneSlit) return;
    ({ ratio, oneSlit } = conditions);
    pause();
    time = 0;
    prepareField();
    paint();
  };
}
