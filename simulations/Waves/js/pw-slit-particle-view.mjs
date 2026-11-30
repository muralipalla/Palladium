import { SLIT_MIN, SLIT_MAX, createSlitDistribution } from './pw-slit-model.mjs';

const WIDTH = 480;
const HEIGHT = 240;
const SOURCE = { x: 0.10 * WIDTH, y: 0.50 * HEIGHT };
const BARRIER_X = 0.32 * WIDTH;
const SCREEN_X = 0.65 * WIDTH;
const SCREEN_TOP = 0.11 * HEIGHT;
const SCREEN_BOTTOM = 0.89 * HEIGHT;
const DENSITY_LEFT = SCREEN_X + 18;
const DENSITY_RIGHT = WIDTH - 14;
const SLITS = [0.44 * HEIGHT, 0.56 * HEIGHT];
const GAP = 9;
const INCOMING_COLOR = '#d8e9f5';
const TOP_COLOR = '#ffdc8f';
const BOTTOM_COLOR = '#ffabca';
const REFLECTED_COLOR = '#70deff';
const PARTICLE_SPEED = 245;
const LAUNCH_INTERVAL = 1 / 28;
const REFLECTED_DISTANCE = 0.55 * PARTICLE_SPEED;
const HIT_BINS = 120;
const DENSITY_BINS = 20;
const MIN_DENSITY_HITS = 12;
const DENSITY_BIN_WIDTH = (SLIT_MAX - SLIT_MIN) / DENSITY_BINS;

function createFlight(angle, oneSlit, samplePosition) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const straight = { dx, dy, distance: 0, incoming: Infinity, kind: 'free' };
  if (dx <= 0) return straight;

  const incoming = (BARRIER_X - SOURCE.x) / dx;
  const maskY = SOURCE.y + incoming * dy;
  if (maskY < SCREEN_TOP || maskY > SCREEN_BOTTOM) return straight;

  const slit = SLITS.findIndex((center, index) =>
    (!oneSlit || index === 0) && Math.abs(maskY - center) < GAP);
  if (slit === -1) {
    return { ...straight, incoming, maskY, kind: 'reflected', color: REFLECTED_COLOR };
  }

  // Hold the single-slit spread fixed for the independent-particle comparison.
  const position = (samplePosition() - SLIT_MIN) / (SLIT_MAX - SLIT_MIN);
  const hitY = SCREEN_BOTTOM - position * (SCREEN_BOTTOM - SCREEN_TOP);
  const outgoing = Math.hypot(SCREEN_X - BARRIER_X, hitY - maskY);
  return {
    ...straight, incoming, maskY, kind: 'transmitted', hitY, outgoing,
    color: slit === 0 ? TOP_COLOR : BOTTOM_COLOR,
  };
}

function positionAtDistance(flight, distance) {
  if (distance <= flight.incoming) {
    return {
      x: SOURCE.x + distance * flight.dx,
      y: SOURCE.y + distance * flight.dy,
    };
  }
  const remaining = distance - flight.incoming;
  if (flight.kind === 'reflected') {
    return { x: BARRIER_X - remaining * flight.dx, y: flight.maskY + remaining * flight.dy };
  }
  const fraction = remaining / flight.outgoing;
  return {
    x: BARRIER_X + fraction * (SCREEN_X - BARRIER_X),
    y: flight.maskY + fraction * (flight.hitY - flight.maskY),
  };
}

export function mountSlitParticleView(container) {
  if (!container) return () => {};
  container.innerHTML = `
    <div class="slit-motion-labels" aria-hidden="true"><span>Source</span><span>Slits</span><span>Screen</span><span>Density →</span></div>
    <canvas class="slit-motion-canvas slit-particle-canvas" width="${WIDTH}" height="${HEIGHT}" role="img"
      aria-label="Particles bounce and fade at the solid mask. Particles passing through the open slits reach the detector. The histogram to the right shows the density of detector hits by screen height after ${MIN_DENSITY_HITS} hits.">
      The independent-particle prediction adds the probabilities from the open slits.
    </canvas>
    <div class="slit-motion-controls">
      <button type="button" class="slit-particle-play">Play particles</button>
      <button type="button" class="slit-particle-reset">Reset particles</button>
      <span class="slit-particle-count">0 particle hits</span>
    </div>
    <p class="slit-particle-density-note">The density plot appears after ${MIN_DENSITY_HITS} hits.</p>`;

  const canvas = container.querySelector('canvas');
  const context = canvas.getContext('2d');
  const play = container.querySelector('.slit-particle-play');
  const reset = container.querySelector('.slit-particle-reset');
  const count = container.querySelector('.slit-particle-count');
  const densityNote = container.querySelector('.slit-particle-density-note');

  if (!context) {
    play.disabled = reset.disabled = true;
    count.textContent = 'Particle animation unavailable';
    return () => {};
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(WIDTH * pixelRatio);
  canvas.height = Math.round(HEIGHT * pixelRatio);
  context.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);

  let ratio = 1;
  let oneSlit = false;
  let distribution = createSlitDistribution(ratio, 'independent');
  let flights = [];
  let latest = null;
  let total = 0;
  let peakBin = 0;
  let frame = null;
  let previousTime = null;
  let launchIn = 0;
  const bins = new Uint32Array(HIT_BINS);

  function dot(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  }

  function strokeSegment(x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function drawHitDensity() {
    const height = SCREEN_BOTTOM - SCREEN_TOP;
    const width = DENSITY_RIGHT - DENSITY_LEFT;
    context.strokeStyle = '#42556a';
    context.lineWidth = 1;
    strokeSegment(DENSITY_LEFT, SCREEN_TOP, DENSITY_LEFT, SCREEN_BOTTOM);
    for (const y of [SCREEN_TOP, SCREEN_TOP + height / 2, SCREEN_BOTTOM]) {
      strokeSegment(SCREEN_X + 10, y, DENSITY_RIGHT, y);
    }
    if (total < MIN_DENSITY_HITS) return;

    const fineBinsPerGroup = HIT_BINS / DENSITY_BINS;
    const densities = Array.from({ length: DENSITY_BINS }, (_, group) => {
      let hits = 0;
      const first = group * fineBinsPerGroup;
      for (let i = first; i < first + fineBinsPerGroup; i++) hits += bins[i];
      return hits / (total * DENSITY_BIN_WIDTH);
    });
    const limit = Math.max(0.3, Math.ceil(10 * Math.max(...densities)) / 10);
    const groupHeight = height / DENSITY_BINS;
    context.fillStyle = '#bd8e5d';
    context.strokeStyle = TOP_COLOR;
    densities.forEach((density, group) => {
      if (density === 0) return;
      const y = SCREEN_TOP + group * groupHeight;
      const barWidth = width * density / limit;
      context.fillRect(DENSITY_LEFT, y + 1, barWidth, groupHeight - 2);
      strokeSegment(DENSITY_LEFT + barWidth, y + 1, DENSITY_LEFT + barWidth, y + groupHeight - 1);
    });
    context.fillStyle = '#d8e9f5';
    context.font = '16px system-ui, sans-serif';
    context.textAlign = 'left';
    context.fillText('0', DENSITY_LEFT, SCREEN_BOTTOM + 19);
    context.textAlign = 'right';
    context.fillText(limit.toFixed(1), DENSITY_RIGHT, SCREEN_BOTTOM + 19);
  }

  function drawFlight(flight) {
    const head = positionAtDistance(flight, flight.distance);
    const tailDistance = Math.max(0, flight.distance - 16);
    const tail = positionAtDistance(flight, tailDistance);
    const turned = flight.distance >= flight.incoming;
    const color = turned ? flight.color : INCOMING_COLOR;
    const opacity = turned && flight.kind === 'reflected'
      ? Math.max(0, 1 - (flight.distance - flight.incoming) / REFLECTED_DISTANCE)
      : 1;
    context.strokeStyle = color;
    context.lineWidth = 1.3;
    context.globalAlpha = 0.50 * opacity;
    context.beginPath();
    context.moveTo(tail.x, tail.y);
    if (tailDistance < flight.incoming && flight.distance > flight.incoming) {
      context.lineTo(BARRIER_X, flight.maskY);
    }
    context.lineTo(head.x, head.y);
    context.stroke();
    context.globalAlpha = opacity;
    dot(head.x, head.y, 3.3, color);
    context.globalAlpha = 1;
  }

  function draw() {
    context.fillStyle = '#0a1421';
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.strokeStyle = '#8ca8ba';
    context.lineWidth = 5;
    strokeSegment(BARRIER_X, SCREEN_TOP, BARRIER_X, SLITS[0] - GAP);
    if (oneSlit) {
      strokeSegment(BARRIER_X, SLITS[0] + GAP, BARRIER_X, SCREEN_BOTTOM);
    } else {
      strokeSegment(BARRIER_X, SLITS[0] + GAP, BARRIER_X, SLITS[1] - GAP);
      strokeSegment(BARRIER_X, SLITS[1] + GAP, BARRIER_X, SCREEN_BOTTOM);
    }
    dot(SOURCE.x, SOURCE.y, 4.4, '#c9dce7');

    const screenHeight = SCREEN_BOTTOM - SCREEN_TOP;
    context.fillStyle = '#050910';
    context.strokeStyle = '#7892a5';
    context.lineWidth = 1.5;
    context.fillRect(SCREEN_X - 10, SCREEN_TOP - 4, 20, screenHeight + 8);
    context.strokeRect(SCREEN_X - 10, SCREEN_TOP - 4, 20, screenHeight + 8);

    if (peakBin) {
      for (let i = 0; i < bins.length; i++) {
        if (!bins[i]) continue;
        context.globalAlpha = 0.20 + 0.62 * bins[i] / peakBin;
        const center = SCREEN_TOP + (i + 0.5) * screenHeight / bins.length;
        dot(SCREEN_X, center, 2.3, TOP_COLOR);
      }
      context.globalAlpha = 1;
    }
    if (latest) dot(SCREEN_X, latest.hitY, 4.1, '#fff4d6');
    drawHitDensity();
    flights.forEach(drawFlight);
  }

  function launch() {
    flights.push(createFlight(2 * Math.PI * Math.random(), oneSlit, distribution.sample));
  }

  function advance(time) {
    const elapsed = previousTime === null ? 0 : Math.min(0.05, (time - previousTime) / 1000);
    previousTime = time;
    const remaining = [];
    const lastTotal = total;
    for (const flight of flights) {
      flight.distance += PARTICLE_SPEED * elapsed;
      if (flight.kind === 'transmitted' && flight.distance >= flight.incoming + flight.outgoing) {
        const proportion = (flight.hitY - SCREEN_TOP) / (SCREEN_BOTTOM - SCREEN_TOP);
        const bin = Math.min(HIT_BINS - 1, Math.floor(proportion * HIT_BINS));
        bins[bin] += 1;
        peakBin = Math.max(peakBin, bins[bin]);
        total += 1;
        latest = flight;
        continue;
      }
      if (flight.kind === 'reflected' && flight.distance >= flight.incoming + REFLECTED_DISTANCE) continue;
      const { x, y } = positionAtDistance(flight, flight.distance);
      if (x >= -4 && x <= WIDTH + 4 && y >= -4 && y <= HEIGHT + 4) remaining.push(flight);
    }
    flights = remaining;
    if (total !== lastTotal) {
      count.textContent = `${total.toLocaleString()} particle ${total === 1 ? 'hit' : 'hits'}`;
      densityNote.hidden = total >= MIN_DENSITY_HITS;
    }

    launchIn -= elapsed;
    while (launchIn <= 0) {
      launch();
      launchIn += LAUNCH_INTERVAL;
    }
    draw();
    frame = requestAnimationFrame(advance);
  }

  function pause() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    play.textContent = 'Play particles';
  }

  function clear() {
    pause();
    flights = [];
    bins.fill(0);
    latest = null;
    total = peakBin = 0;
    launchIn = 0;
    count.textContent = '0 particle hits';
    densityNote.hidden = false;
    draw();
  }

  play.addEventListener('click', () => {
    if (frame !== null) {
      pause();
      return;
    }
    play.textContent = 'Pause particles';
    frame = requestAnimationFrame(advance);
  });
  reset.addEventListener('click', clear);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  draw();

  return ({ ratio: nextRatio, oneSlit: nextOneSlit }) => {
    if (ratio === nextRatio && oneSlit === nextOneSlit) return;
    ratio = nextRatio;
    oneSlit = nextOneSlit;
    distribution = createSlitDistribution(ratio, 'independent');
    canvas.setAttribute('aria-label', oneSlit
      ? `Particles passing through the open upper slit reach the detector. The histogram to the right shows hit density by screen height after ${MIN_DENSITY_HITS} hits.`
      : `Particles passing through either slit reach the detector. The histogram to the right shows hit density by screen height after ${MIN_DENSITY_HITS} hits.`);
    clear();
  };
}
