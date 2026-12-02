const side = 144; // grid intervals along one wall
const left = 12;
const top = 12;
const right = left + side;
const bottom = top + side;
const apertureMiddle = top + side / 2;
const apertureTop = apertureMiddle - 3;
const apertureBottom = apertureMiddle + 3;
const width = 244;
const height = 169;

export const cavityGrid = Object.freeze({ width, height, left, right, top, bottom, apertureTop, apertureBottom });

const courant = 0.62; // c Δt / Δx, below the 2D stability limit of 1/√2
const courantSquared = courant ** 2;
const stepsPerSecond = 100;
const stepsPerReplay = 1240;
const packets = [
  // Aim points in reflected copies of the square give paths that approach the opening after a bounce.
  { step: 0, start: [0.36, 0.69], aim: [-1, -0.5], wavelengthsPerSide: 8, amplitude: 1 },
  { step: 110, start: [0.75, 0.20], aim: [3, 1.5], wavelengthsPerSide: 10, amplitude: 0.9 },
  { step: 275, start: [0.28, 0.63], aim: [1, -0.5], wavelengthsPerSide: 12, amplitude: 0.85 },
];

export function createCavitySimulation(apertureOpen = true) {
  const cells = width * height;
  let current = new Float32Array(cells);
  let previous = new Float32Array(cells);
  let next = new Float32Array(cells);
  const centerWeight = new Float32Array(cells);
  const previousWeight = new Float32Array(cells);
  const neighborWeight = new Float32Array(cells);
  let stepCount = 0;
  let packetIndex = 0;

  function setWeights(index, damping) {
    centerWeight[index] = (2 - 4 * courantSquared) / (1 + damping);
    previousWeight[index] = (damping - 1) / (1 + damping);
    neighborWeight[index] = courantSquared / (1 + damping);
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const inside = x >= left && x <= right && y >= top && y <= bottom;
      const wall = inside && (x === left || x === right || y === top || y === bottom);
      if (wall) continue;
      // Increase damping gradually near the outer edges, outside the cavity only.
      const distanceToEdge = Math.min(x, width - 1 - x, y, height - 1 - y);
      const edgeFraction = inside ? 0 : Math.max(0, 1 - distanceToEdge / 20);
      setWeights(y * width + x, 0.25 * edgeFraction ** 2);
    }
  }

  function setAperture(open) {
    for (let y = apertureTop + 1; y < apertureBottom; y++) {
      const index = y * width + right;
      if (open) {
        setWeights(index, 0);
      } else {
        centerWeight[index] = previousWeight[index] = neighborWeight[index] = 0;
        current[index] = previous[index] = next[index] = 0;
      }
    }
  }

  function launchPacket({ start, aim, wavelengthsPerSide, amplitude }) {
    const [startX, startY] = start;
    const dx = aim[0] - startX;
    const dy = aim[1] - startY;
    const length = Math.hypot(dx, dy);
    const dirX = dx / length;
    const dirY = dy / length;
    const waveNumber = 2 * Math.PI * wavelengthsPerSide / side;

    function packetField(along, across) {
      const envelope = Math.exp(-0.5 * ((along / (0.115 * side)) ** 2 + (across / (0.10 * side)) ** 2));
      return envelope * Math.cos(waveNumber * along);
    }

    for (let y = top + 1; y < bottom; y++) {
      const offsetY = y - (top + startY * side);
      for (let x = left + 1; x < right; x++) {
        const offsetX = x - (left + startX * side);
        const along = offsetX * dirX + offsetY * dirY;
        const across = offsetY * dirX - offsetX * dirY;
        const wallDistance = Math.min(x - left, right - x, y - top, bottom - y);
        const taper = Math.sin(Math.PI / 2 * Math.min(1, wallDistance / 12)) ** 2;
        const index = y * width + x;
        current[index] += amplitude * taper * packetField(along, across);
        // One time step earlier the same packet was c Δt farther back.
        previous[index] += amplitude * taper * packetField(along + courant, across);
      }
    }
  }

  function launchScheduledPacket() {
    const packet = packets[packetIndex];
    if (packet?.step === stepCount) {
      launchPacket(packet);
      packetIndex++;
    }
  }

  function reset() {
    current.fill(0);
    previous.fill(0);
    next.fill(0);
    stepCount = 0;
    packetIndex = 0;
    launchScheduledPacket();
  }

  function step() {
    // Centered differences in space and time for E_tt + damping E_t = c² ∇²E.
    // Every solid-wall weight is zero, enforcing E = 0 at that grid point.
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let index = row + 1; index < row + width - 1; index++) {
        next[index] = centerWeight[index] * current[index] + previousWeight[index] * previous[index]
          + neighborWeight[index] * (current[index - 1] + current[index + 1] + current[index - width] + current[index + width]);
      }
    }
    const reuse = previous;
    previous = current;
    current = next;
    next = reuse;
    stepCount++;
    launchScheduledPacket();
  }

  setAperture(apertureOpen);
  reset();
  return { step, reset, setAperture, get stepCount() { return stepCount; }, get field() { return current; } };
}

function createPalette(color) {
  const base = [5, 13, 24];
  const palette = new Uint8ClampedArray(256 * 3);
  for (let level = 0; level < 256; level++) {
    const brightness = -Math.expm1(-3.6 * level / 128);
    for (let channel = 0; channel < 3; channel++) {
      palette[3 * level + channel] = base[channel] + brightness * (color[channel] - base[channel]);
    }
  }
  return palette;
}

function drawWalls(ctx, open) {
  ctx.save();
  ctx.translate(0.5, 0.5); // place the outlines at the centers of the wall grid cells
  ctx.strokeStyle = '#b3c8de';
  ctx.lineWidth = 1.15;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(right, open ? apertureTop : bottom);
  ctx.lineTo(right, top);
  ctx.lineTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  if (open) ctx.lineTo(right, apertureBottom);
  ctx.stroke();

  if (open) {
    ctx.strokeStyle = '#ffd275';
    ctx.beginPath();
    ctx.moveTo(right - 2, apertureTop);
    ctx.lineTo(right + 3, apertureTop);
    ctx.moveTo(right - 2, apertureBottom);
    ctx.lineTo(right + 3, apertureBottom);
    ctx.stroke();
  }

  const wallNodes = [[left + side / 2, top], [left, apertureMiddle], [left + side / 2, bottom], [right, top + side / 4]];
  ctx.fillStyle = '#050d18';
  ctx.strokeStyle = '#a5f6d7';
  for (const [x, y] of wallNodes) {
    ctx.beginPath();
    ctx.arc(x, y, 2.45, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function mountCavity(section) {
  const canvas = section.querySelector('#cavityGraphic');
  const motion = section.querySelector('#cavityMotion');
  const replay = section.querySelector('#cavityReplay');
  const aperture = section.querySelector('#cavityAperture');
  canvas.width = width * 3;
  canvas.height = height * 3;
  const ctx = canvas.getContext('2d');
  const buffer = canvas.ownerDocument.createElement('canvas');
  buffer.width = width;
  buffer.height = height;
  const bufferCtx = buffer.getContext('2d');
  if (!ctx || !bufferCtx) return;

  const pixels = bufferCtx.createImageData(width, height);
  const positive = createPalette([255, 210, 117]);
  const negative = createPalette([86, 201, 246]);
  // Fade in a fixed display gain beyond the right wall so faint transmitted waves remain visible.
  const exteriorDisplayGain = 5;
  const paletteScale = Float32Array.from({ length: width }, (_, x) => {
    const transition = Math.min(1, Math.max(0, (x - right) / 8));
    return 128 * (1 + (exteriorDisplayGain - 1) * transition);
  });
  const simulation = createCavitySimulation(aperture.checked);
  const visibilityObserver = 'IntersectionObserver' in window;
  let visible = !visibilityObserver;
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animation = null;
  let previousTime = null;
  let stepCredit = 0;

  function draw() {
    const field = simulation.field;
    for (let i = 0; i < field.length; i++) {
      const value = field[i];
      const palette = value < 0 ? negative : positive;
      const level = Math.round(Math.abs(value) * paletteScale[i % width]);
      const color = 3 * Math.min(255, level);
      const pixel = 4 * i;
      pixels.data[pixel] = palette[color];
      pixels.data[pixel + 1] = palette[color + 1];
      pixels.data[pixel + 2] = palette[color + 2];
      pixels.data[pixel + 3] = 255;
    }
    bufferCtx.putImageData(pixels, 0, 0);
    ctx.setTransform(3, 0, 0, 3, 0, 0);
    ctx.drawImage(buffer, 0, 0);
    drawWalls(ctx, aperture.checked);
  }

  function drawFrame(timestamp) {
    animation = null;
    if (previousTime !== null) stepCredit += Math.min((timestamp - previousTime) / 1000, 0.06) * stepsPerSecond;
    previousTime = timestamp;
    if (stepCredit >= 1) {
      while (stepCredit >= 1) {
        simulation.step();
        if (simulation.stepCount === stepsPerReplay) simulation.reset();
        stepCredit--;
      }
      draw();
    }
    updateAnimation();
  }

  function updateAnimation() {
    if (playing && visible) {
      if (animation === null) animation = requestAnimationFrame(drawFrame);
    } else {
      if (animation !== null) cancelAnimationFrame(animation);
      animation = previousTime = null;
    }
  }

  function setPlaying(value) {
    playing = value;
    motion.textContent = playing ? 'Pause animation' : 'Play animation';
    updateAnimation();
  }

  motion.addEventListener('click', () => setPlaying(!playing));
  replay.addEventListener('click', () => {
    simulation.reset();
    stepCredit = 0;
    previousTime = null;
    draw();
    setPlaying(true);
  });
  aperture.addEventListener('change', () => {
    simulation.setAperture(aperture.checked);
    draw();
  });

  draw();
  setPlaying(playing);
  if (visibilityObserver) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateAnimation();
    }).observe(canvas);
  }
}
