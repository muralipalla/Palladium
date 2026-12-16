// The light has a fixed horizontal distance scale. Atom sizes and transit times are schematic.
export const beamField = { x: 560, y: 253 };
const { x: width, y: height } = beamField;
const sourceX = width + 12;
const travelSpeed = 0.23; // diagram units per millisecond, independent of photon energy
export const packetLength = 384;
export const nmPerDiagramUnit = 9000 / packetLength;
const packetDuration = packetLength / travelSpeed;
const minimumGap = 500; // quiet time between packets, in schematic milliseconds
const maximumGap = 1100;
const tau = 2 * Math.PI;

export function wavelengthNm(energy) {
  // N_A h c = 119626.565638697 kJ nm/mol. The controls store tenths of kJ/mol.
  return energy > 0 ? 1196265.65638697 / energy : Infinity;
}

export function displayCycles(energy, length) {
  return length * nmPerDiagramUnit / wavelengthNm(energy);
}

export function packetEnvelope(fraction, shape) {
  if (fraction <= 0 || fraction >= 1) return 0;
  if (shape === 'sinusoidal') return Math.sin(Math.PI * fraction) ** 2;
  // Both field amplitudes fall to half their peak at fractions 1/4 and 3/4.
  const gaussian = Math.exp(-16 * Math.LN2 * (fraction - 0.5) ** 2);
  // Fade only the far tails. Smoothstep has zero slope at both ends of the join.
  const edge = Math.min(fraction, 1 - fraction);
  if (edge >= 1 / 16) return gaussian;
  const t = 16 * edge;
  return gaussian * t * t * (3 - 2 * t);
}

export function packetWave(fraction, cycles, shape) {
  return packetEnvelope(fraction, shape) * Math.cos(tau * cycles * (fraction - 0.5));
}

function nextGap(previous) {
  if (previous === undefined) return minimumGap + Math.random() * (maximumGap - minimumGap);
  // Sample the remaining range after excluding gaps too similar to the last one.
  const skipFrom = Math.max(minimumGap, previous - 180);
  const skipTo = Math.min(maximumGap, previous + 180);
  const available = maximumGap - minimumGap - (skipTo - skipFrom);
  const gap = minimumGap + Math.random() * available;
  return gap < skipFrom ? gap : gap + (skipTo - skipFrom);
}

function makePacket(source, start, gap, previous) {
  return {
    start, gap, end: start + packetDuration + gap,
    shape: source.shape, cycles: displayCycles(source.energy, packetLength),
    fromY: previous?.aim.y ?? source.aim.y,
    aim: source.aim, energy: source.energy, target: source.target,
    arrival: start + packetDuration / 2 + (sourceX - source.aim.x) / travelSpeed,
    arrived: false, absorbed: false,
  };
}

function beamHeight(packet, fraction) {
  // On retargeting, reach the new electron by the centre of the pulse.
  const progress = Math.min(1, 2 * fraction);
  const blend = progress * progress * (3 - 2 * progress);
  return packet.fromY + (packet.aim.y - packet.fromY) * blend;
}

function transmission(packet, x) {
  return packet.absorbed ? Math.max(0, Math.min(1, (x - packet.aim.x + 9) / 9)) : 1;
}

export function createIonizationBeam(atom, readSource, absorb) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ie-beam-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  atom.append(canvas);
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const packets = [];
  let running = false;
  let frameId;
  let timerId;
  let clock = 0;
  let previousFrame = 0;
  let reduced = reducedMotion.matches;
  let lastStaticState;
  let lastStaticGap;
  let sampleCount = width;
  // A period must also span at least two frames at the schematic propagation speed.
  const twoFramesOfTravel = 2 * travelSpeed * 1000 / 60;
  let minimumCrestSpacing = twoFramesOfTravel;

  function carrierIsResolved(packet) {
    return packet.cycles * minimumCrestSpacing <= packetLength;
  }

  function drawEnvelope(time, packet) {
    const front = sourceX - (time - packet.start) * travelSpeed;
    if (front > width || front + packetLength < 0) return;
    ctx.beginPath();
    // Walk both edges of the envelope; tracing the fast carrier here would alias.
    const steps = 96;
    for (let i = 0; i <= 2 * steps; i++) {
      const fraction = 1 - Math.abs(1 - i / steps);
      const x = front + fraction * packetLength;
      const amplitude = 24 * transmission(packet, x) * packetEnvelope(fraction, packet.shape);
      const y = beamHeight(packet, fraction) + (i <= steps ? amplitude : -amplitude);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(237, 153, 252, 0.45)';
    ctx.fill();
  }

  function drawPhotons(time, train) {
    ctx.save();
    ctx.shadowColor = '#ef78ff';
    ctx.shadowBlur = 9;
    for (const packet of train) {
      if (!packet.energy || packet.absorbed) continue;
      // Each marker follows the centre of the very same packet used for absorption.
      const x = sourceX - (time - packet.start - packetDuration / 2) * travelSpeed;
      if (x < -6 || x > width + 6) continue;
      ctx.beginPath();
      ctx.arc(x, packet.aim.y, 4.6, 0, tau);
      ctx.fillStyle = '#f5a5ff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, packet.aim.y, 2, 0, tau);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(time, train, model) {
    ctx.clearRect(0, 0, width, height);
    if (model === 'photon') {
      drawPhotons(time, train);
      return;
    }
    ctx.save();
    ctx.shadowBlur = 0;
    for (const packet of train) {
      if (!carrierIsResolved(packet)) drawEnvelope(time, packet);
    }
    ctx.restore();
    ctx.beginPath();
    let index = 0;
    let drawing = false;
    for (let i = 0; i <= sampleCount; i++) {
      const x = width * i / sampleCount;
      const emittedAt = time - (sourceX - x) / travelSpeed;
      while (index < train.length && train[index].end <= emittedAt) index++;
      const packet = train[index];
      if (!packet || packet.energy === 0 || emittedAt < packet.start) {
        drawing = false;
        continue;
      }
      const age = emittedAt - packet.start;
      let y = packet.aim.y;
      if (age < packetDuration) {
        const fraction = age / packetDuration;
        y = beamHeight(packet, fraction);
        if (carrierIsResolved(packet)) {
          y += 24 * transmission(packet, x) * packetWave(fraction, packet.cycles, packet.shape);
        }
      }
      if (drawing) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
      drawing = true;
    }
    ctx.strokeStyle = '#f6bfff';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#d66bef';
    ctx.shadowBlur = 2;
    ctx.stroke();
  }

  function drawStill(source) {
    const state = [source.model, source.shape, source.energy, source.aim.y, canvas.width, canvas.height].join('/');
    if (state === lastStaticState) return;
    lastStaticState = state;
    const train = [];
    // Reproducible examples keep the reduced-motion view stationary.
    for (const gap of [500, 710, 980]) {
      const previous = train.at(-1);
      train.push(makePacket(source, previous?.end ?? 0, gap, previous));
    }
    const last = train.at(-1);
    // Show one whole packet, including both tapered ends, in the stationary view.
    draw(last.start + packetDuration + (sourceX - width + 16) / travelSpeed, train, source.model);
  }

  function tick(now) {
    if (!running) return;
    if (reduced !== reducedMotion.matches) {
      reduced = reducedMotion.matches;
      packets.length = 0;
      lastStaticState = undefined;
    }
    if (reduced) {
      const source = readSource();
      if (!document.hidden) {
        drawStill(source);
        if (source.energy > 0) absorb(source.target, source.energy);
      }
      lastStaticGap = nextGap(lastStaticGap);
      timerId = window.setTimeout(() => tick(performance.now()), packetDuration + lastStaticGap);
      return;
    }

    // A suspended tab resumes where its diagram was, without a burst of missed emissions.
    if (!document.hidden) {
      clock += Math.min(80, Math.max(0, now - previousFrame));
      const source = readSource();
      const previous = packets.at(-1);
      if (!previous || clock >= previous.end) {
        packets.push(makePacket(source, previous?.end ?? clock, nextGap(previous?.gap), previous));
      }
      for (const packet of packets) {
        if (!packet.arrived && clock >= packet.arrival) {
          packet.arrived = true;
          packet.absorbed = packet.energy > 0 && absorb(packet.target, packet.energy);
        }
      }
      while (packets.length && clock - packets[0].end > sourceX / travelSpeed) packets.shift();
      draw(clock, packets, source.model);
    }
    previousFrame = now;
    frameId = requestAnimationFrame(tick);
  }

  new ResizeObserver(([entry]) => {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const pixelWidth = Math.max(1, Math.round(entry.contentRect.width * ratio));
    const pixelHeight = Math.max(1, Math.round(entry.contentRect.height * ratio));
    if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    sampleCount = Math.max(width * 2, pixelWidth);
    minimumCrestSpacing = Math.max(twoFramesOfTravel, 4 * width / entry.contentRect.width);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    if (running && reduced) drawStill(readSource());
  }).observe(canvas);

  return {
    get running() { return running; },
    refresh() {
      if (!running) return;
      const source = readSource();
      if (reduced) drawStill(source);
      else draw(clock, packets, source.model);
    },
    start() {
      if (running) return;
      running = true;
      clock = 0;
      previousFrame = performance.now();
      tick(previousFrame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      packets.length = 0;
      lastStaticState = undefined;
      lastStaticGap = undefined;
      ctx.clearRect(0, 0, width, height);
    },
  };
}
