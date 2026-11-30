import { createPlot } from './particle-wave-plot.mjs';

const COLORS = { a: '#64efff', b: '#ffb17e', sum: '#ffffff' };
const NS = 'http://www.w3.org/2000/svg';
const SOUND = { amplitude: 0.40, wavelength: 6, speed: 2, domain: [-10, 10], thermalSpeed: [0.45, 1.35] };
const SOUND_K = 2 * Math.PI / SOUND.wavelength;
const COMPRESSION_COLOR = '#fff18a';
const soundPhase = (x, t) => SOUND_K * (x - SOUND.speed * t);
const soundDensity = phase => 1 + SOUND.amplitude * Math.cos(phase);
const wrapCoordinate = (value, lower, span) => lower + ((value - lower) % span + span) % span;
let nextGasPlaneId = 0;
const grid = (min, max, n = 360) => Array.from({ length: n + 1 }, (_, i) => min + (max - min) * i / n);
const trace = (xs, fn, color, extra = {}) => ({ points: xs.map(x => [x, fn(x)]), color, width: 2.8, ...extra });
const element = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};

function soundPosition(reference, time) {
  // Equal intervals of the reference coordinate contain equal mass.
  // Invert q = x + (A/k) sin(k(x − ct)), whose derivative is the plotted density ratio.
  let x = reference;
  for (let iteration = 0; iteration < 4; iteration++) {
    const phase = soundPhase(x, time);
    const error = x + (SOUND.amplitude / SOUND_K) * Math.sin(phase) - reference;
    x -= error / soundDensity(phase);
  }
  return x;
}

function makeLab(root, id, config) {
  const holder = root.querySelector('#' + id);
  if (!holder) return null;
  const frame = element('div', 'pw-lab');
  const chart = document.createElementNS(NS, 'svg');
  chart.classList.add('pw-chart');
  frame.append(chart);
  const plot = createPlot(chart, {
    xDomain: config.x, yDomain: config.y, xTicks: config.xticks,
    yTicks: config.yticks, xLabel: config.xLabel || 'Position x',
    yLabel: config.yLabel, title: config.title, description: config.description,
  });
  const note = element('p', 'pw-note', config.note);
  frame.append(note);
  const controls = element('div', 'pw-controls');
  const play = element('button', 'pw-play', 'Play');
  const reset = element('button', '', 'Reset');
  play.type = reset.type = 'button';
  controls.append(play, reset);
  let clock;
  let clockHand;
  let clockTime;
  if (config.continuous) {
    clock = element('div', 'pw-clock');
    const face = document.createElementNS(NS, 'svg');
    face.classList.add('pw-clock-face');
    face.setAttribute('viewBox', '0 0 100 100');
    face.setAttribute('role', 'img');
    face.setAttribute('aria-label', 'Analog model clock. One revolution represents 10 model time units.');
    const rim = document.createElementNS(NS, 'circle');
    rim.setAttribute('cx', '50');
    rim.setAttribute('cy', '50');
    rim.setAttribute('r', '46');
    rim.setAttribute('class', 'pw-clock-rim');
    face.append(rim);
    for (let i = 0; i < 5; i++) {
      const angle = 2 * Math.PI * i / 5;
      const digit = document.createElementNS(NS, 'text');
      digit.setAttribute('x', 50 + 32 * Math.sin(angle));
      digit.setAttribute('y', 50 - 32 * Math.cos(angle));
      digit.setAttribute('class', 'pw-clock-digit');
      digit.textContent = String(2 * i);
      face.append(digit);
    }
    clockHand = document.createElementNS(NS, 'line');
    clockHand.setAttribute('x1', '50');
    clockHand.setAttribute('y1', '50');
    clockHand.setAttribute('class', 'pw-clock-hand');
    face.append(clockHand);
    const center = document.createElementNS(NS, 'circle');
    center.setAttribute('cx', '50');
    center.setAttribute('cy', '50');
    center.setAttribute('r', '3');
    center.setAttribute('class', 'pw-clock-center');
    face.append(center);
    const label = element('div', 'pw-clock-label');
    clockTime = element('span', 'pw-clock-time', 'Elapsed model time: 0.00');
    const units = element('span', 'pw-clock-units', '10 model time units per revolution');
    label.append(clockTime, units);
    clock.append(face, label);
    controls.append(clock);
  }
  let timeSlider;
  let timeOutput;
  if (!config.continuous) {
    const timeLabel = element('label', 'pw-control');
    const text = element('span', '', 'Time');
    timeOutput = element('output', '', '0.00');
    timeSlider = element('input');
    timeSlider.type = 'range';
    timeSlider.min = 0;
    timeSlider.max = config.duration;
    timeSlider.step = 0.01;
    timeSlider.value = 0;
    timeSlider.setAttribute('aria-label', 'Time — ' + config.title);
    timeOutput.setAttribute('aria-hidden', 'true');
    timeLabel.append(text, timeOutput, timeSlider);
    controls.append(timeLabel);
  }
  frame.append(controls);
  holder.replaceChildren(frame);
  let t = 0;
  let request = 0;
  let last;
  const values = {};
  function pause() {
    cancelAnimationFrame(request);
    request = 0;
    last = undefined;
    play.textContent = 'Play';
  }
  function draw() {
    if (timeSlider) {
      timeSlider.value = t;
      timeOutput.value = t.toFixed(2);
    }
    if (clock) {
      const angle = 2 * Math.PI * (t % 10) / 10;
      clockHand.setAttribute('x2', 50 + 24 * Math.sin(angle));
      clockHand.setAttribute('y2', 50 - 24 * Math.cos(angle));
      clockTime.textContent = 'Elapsed model time: ' + t.toFixed(2);
    }
    config.draw({ t, values, plot });
  }
  function step(now) {
    if (last !== undefined) {
      const elapsed = Math.min((now - last) / 1000, 0.06);
      t = config.continuous ? t + elapsed : Math.min(config.duration, t + elapsed);
    }
    last = now;
    if (!config.continuous && t >= config.duration) pause();
    else request = requestAnimationFrame(step);
    draw();
  }
  play.addEventListener('click', () => {
    if (request) return pause();
    if (!config.continuous && t >= config.duration) t = 0;
    play.textContent = 'Pause';
    request = requestAnimationFrame(step);
  });
  reset.addEventListener('click', () => {
    pause();
    t = 0;
    draw();
  });
  if (timeSlider) {
    timeSlider.addEventListener('input', () => {
      pause();
      t = Number(timeSlider.value);
      draw();
    });
  }
  function slider({ key, label, min, max, step, initial, suffix = '', changed }) {
    const wrapper = element('label', 'pw-control');
    const caption = element('span', '', label);
    const output = element('output', '', initial + suffix);
    const input = element('input');
    Object.assign(input, { type: 'range', min, max, step, value: initial });
    input.setAttribute('aria-label', label + ' — ' + config.title);
    output.setAttribute('aria-hidden', 'true');
    values[key] = initial;
    wrapper.append(caption, output, input);
    input.addEventListener('input', () => {
      values[key] = Number(input.value);
      output.value = input.value + suffix;
      if (changed) { pause(); t = 0; }
      draw();
    });
    controls.append(wrapper);
  }
  if (config.setup) config.setup({ frame, controls, slider, values });
  draw();
  document.addEventListener('visibilitychange', () => { if (document.hidden && !config.continuous) pause(); });
  return { draw };
}

function gasPlane(frame) {
  const [xMin, xMax] = SOUND.domain;
  const markerRow = 24;
  const gasHeight = 150;
  const height = markerRow + gasHeight;
  const gasHeightUnits = 10;
  // Pad the thermal trajectories so wrapped molecules reenter outside the visible slice.
  const thermalXMin = xMin - 2;
  const thermalXSpan = xMax - xMin + 4;
  const thermalYMin = -0.5;
  const thermalYSpan = gasHeightUnits + 1;
  const wrap = element('div', 'pw-medium');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Air molecules move randomly in two dimensions. One molecule is marked in magenta. Material planes show the bulk gas motion, and gold markers track compression peaks traveling right.');
  const clipId = `pw-gas-clip-${++nextGasPlaneId}`;
  const definitions = document.createElementNS(NS, 'defs');
  const clip = document.createElementNS(NS, 'clipPath');
  clip.setAttribute('id', clipId);
  const clipArea = document.createElementNS(NS, 'rect');
  clip.append(clipArea);
  const particleClip = document.createElementNS(NS, 'clipPath');
  particleClip.setAttribute('id', `${clipId}-particles`);
  const particleClipArea = document.createElementNS(NS, 'rect');
  particleClipArea.setAttribute('y', markerRow);
  particleClipArea.setAttribute('height', gasHeight);
  particleClip.append(particleClipArea);
  definitions.append(clip, particleClip);
  const planeGroup = document.createElementNS(NS, 'g');
  planeGroup.setAttribute('clip-path', `url(#${clipId})`);
  const particleGroup = document.createElementNS(NS, 'g');
  particleGroup.setAttribute('clip-path', `url(#${clipId}-particles)`);
  const compressionGroup = document.createElementNS(NS, 'g');
  compressionGroup.setAttribute('clip-path', `url(#${clipId})`);
  const compressionMarkers = document.createElementNS(NS, 'path');
  compressionMarkers.setAttribute('fill', COMPRESSION_COLOR);
  compressionGroup.append(compressionMarkers);
  svg.append(definitions, planeGroup, particleGroup, compressionGroup);

  // Material planes have equally spaced reference positions and follow the bulk displacement.
  const planes = [];
  for (let i = 0; i <= 50; i++) {
    const reference = xMin + i * (xMax - xMin) / 50;
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('y1', markerRow);
    line.setAttribute('y2', height);
    line.setAttribute('stroke', '#ffbd81');
    line.setAttribute('stroke-opacity', '0.65');
    line.setAttribute('stroke-width', '1.1');
    planeGroup.append(line);
    planes.push({ line, reference });
  }

  const randomSeed = 2026;
  let randomState = randomSeed;
  function random() {
    randomState = (1664525 * randomState + 1013904223) >>> 0;
    return randomState / 4294967296;
  }
  const dots = [];
  for (let i = 0; i < 880; i++) {
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('r', '2.1');
    circle.setAttribute('fill', '#70efff');
    particleGroup.append(circle);
    dots.push({ circle });
  }
  // This seeded molecule starts near the center of the visible slice.
  const trackedMolecule = dots[1].circle;
  trackedMolecule.setAttribute('r', '4.5');
  trackedMolecule.setAttribute('fill', '#ff82e3');
  trackedMolecule.setAttribute('stroke', '#fff2ff');
  trackedMolecule.setAttribute('stroke-width', '1.2');
  particleGroup.append(trackedMolecule);

  function chooseFlight(dot) {
    const angle = 2 * Math.PI * random();
    const [minSpeed, maxSpeed] = SOUND.thermalSpeed;
    const speed = minSpeed + (maxSpeed - minSpeed) * random();
    dot.vx = speed * Math.cos(angle);
    dot.vy = speed * Math.sin(angle);
    dot.flight = 0.35 + 1.6 * random();
  }
  function seedMolecules() {
    randomState = randomSeed;
    for (const dot of dots) {
      dot.q = thermalXMin + thermalXSpan * random();
      dot.y = thermalYMin + thermalYSpan * random();
      chooseFlight(dot);
    }
  }
  function advanceMolecules(elapsed) {
    for (const dot of dots) {
      let remaining = elapsed;
      // Random straight flights approximate thermal motion between collisions.
      while (remaining > 0) {
        const step = Math.min(remaining, dot.flight);
        dot.q += dot.vx * step;
        dot.y += dot.vy * step;
        remaining -= step;
        dot.flight -= step;
        if (dot.flight <= 0) chooseFlight(dot);
      }
      dot.q = wrapCoordinate(dot.q, thermalXMin, thermalXSpan);
      dot.y = wrapCoordinate(dot.y, thermalYMin, thermalYSpan);
    }
  }
  seedMolecules();
  wrap.append(svg);
  const planeToggle = element('label', 'pw-plane-toggle');
  const planeCheckbox = element('input');
  planeCheckbox.type = 'checkbox';
  planeCheckbox.checked = true;
  planeToggle.append(planeCheckbox, document.createTextNode('Show material planes'));
  planeCheckbox.addEventListener('change', () => {
    planeGroup.setAttribute('display', planeCheckbox.checked ? 'inline' : 'none');
  });
  wrap.append(planeToggle);
  const label = element('p', 'pw-note', 'Follow the magenta molecule as it moves through the gas. Vertical planes show bulk motion. Gold markers track compression peaks.');
  wrap.append(label);
  frame.insertBefore(wrap, frame.querySelector('.pw-note'));
  let width = svg.clientWidth || 720;
  let time = 0;
  let crests = [];
  function render() {
    const left = width < 480 ? 47 : 54;
    const plotWidth = width - 21 - left;
    const scale = plotWidth / (xMax - xMin);
    const project = x => left + (x - xMin) * scale;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    clipArea.setAttribute('x', left);
    clipArea.setAttribute('y', 0);
    clipArea.setAttribute('width', plotWidth);
    clipArea.setAttribute('height', height);
    particleClipArea.setAttribute('x', left);
    particleClipArea.setAttribute('width', plotWidth);
    compressionMarkers.setAttribute('d', crests.map(crest =>
      `M ${project(crest).toFixed(2)} 21 l -5 -8 h 10 Z`).join(' '));
    for (const plane of planes) {
      const x = project(soundPosition(plane.reference, time));
      plane.line.setAttribute('x1', x);
      plane.line.setAttribute('x2', x);
    }
    for (const dot of dots) {
      // Apply the same compression map after thermal motion to preserve the density pattern.
      dot.circle.setAttribute('cx', project(soundPosition(dot.q, time)));
      dot.circle.setAttribute('cy', markerRow + gasHeight * dot.y / gasHeightUnits);
    }
  }
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(([entry]) => {
      const measured = Math.round(entry.contentRect.width);
      if (measured > 0 && measured !== width) {
        width = measured;
        render();
      }
    }).observe(svg);
  }
  return (t, positions) => {
    if (t < time) seedMolecules();
    else if (t > time) advanceMolecules(t - time);
    time = t;
    crests = positions;
    render();
  };
}

export function mountClassical(root = document) {
  const x = grid(-10, 10);
  const particleDomain = [-10, 10];
  makeLab(root, 'particle-lab', {
    x: particleDomain, y: [0, 4.4], xticks: [-10, -5, 0, 5, 10], yticks: [0, 1, 2, 3, 4],
    yLabel: 'Mass per unit length', title: 'Top-hat particle density',
    description: 'A rectangular density profile moves at constant velocity. Its width and height vary inversely to keep its mass fixed. The dashed line marks its mean position.',
    note: 'Height × width = 1 unit of mass. The dashed line marks the mean position ⟨x⟩.',
    duration: 7,
    setup({ slider }) {
      slider({ key: 'velocity', label: 'Velocity', min: -1, max: 1, step: 0.1, initial: 0.6, changed: true });
      slider({ key: 'width', label: 'Particle width', min: 0.25, max: 1.5, step: 0.05, initial: 1 });
    },
    draw({ t, values, plot }) {
      const center = values.velocity * t;
      const width = values.width;
      const left = center - width / 2;
      const right = center + width / 2;
      const height = 1 / width;
      plot.update({
        traces: [{
          points: [[particleDomain[0], 0], [left, 0], [left, height], [right, height], [right, 0], [particleDomain[1], 0]],
          color: COLORS.a, width: 2.8, fill: true, fillOpacity: 0.3,
        }],
        guides: [{ x: center, color: '#fff', dash: '5 4' }],
      });
    },
  });

  let updateGas = () => {};
  makeLab(root, 'sound-lab', {
    x: SOUND.domain, y: [0.5, 1.5], xticks: [-10, -5, 0, 5, 10], yticks: [0.6, 0.8, 1, 1.2, 1.4],
    yLabel: 'Density / background density', title: 'Density wave in a gas',
    description: 'A sinusoidal density wave travels to the right through randomly moving gas molecules.',
    note: `ρ/ρ₀ = 1 + ${SOUND.amplitude.toFixed(2)} cos[k(x − ct)]. Wave speed c = ${SOUND.speed} in scaled units.`,
    continuous: true,
    setup({ frame }) { updateGas = gasPlane(frame); },
    draw({ t, plot }) {
      const [xMin, xMax] = SOUND.domain;
      const offset = (SOUND.speed * t) % SOUND.wavelength;
      const firstCrest = offset + SOUND.wavelength * Math.ceil((xMin - 1 - offset) / SOUND.wavelength);
      const crests = [];
      // Include nearby crests so markers enter and leave smoothly at the clip edges.
      for (let crest = firstCrest; crest <= xMax + 1; crest += SOUND.wavelength) crests.push(crest);
      plot.update({
        traces: [trace(x, q => soundDensity(soundPhase(q, t)), COLORS.a)],
        markers: crests.map(x => ({
          x, y: 1 + SOUND.amplitude, radius: 4.5, color: COMPRESSION_COLOR, stroke: '#02080e',
        })),
      });
      updateGas(t, crests);
    },
  });

  makeLab(root, 'interference-lab', {
    x: [0, 20], y: [-2.1, 2.1], xticks: [0, 5, 10, 15, 20], yticks: [-2, -1, 0, 1, 2],
    yLabel: 'Signed wave amplitude', title: 'Two sinusoidal waves interfere',
    description: 'Sources at x equals zero and x equals twenty switch on at time zero. Their sinusoidal wavefronts travel inward and the waves add where they overlap.',
    note: 'Cyan starts at x = 0 and orange starts at x = 20. Each front travels at speed 2, with wavelength 6. Cyan + orange = white. The phase control compares different switch-on conditions for the orange source. A nonzero starting displacement creates a jump at its front.',
    duration: 10,
    continuous: true,
    setup({ slider }) { slider({ key: 'phase', label: 'Phase offset', min: 0, max: 360, step: 5, initial: 0, suffix: '°' }); },
    draw({ t, values, plot }) {
      const k = 2 * Math.PI / 6;
      const phase = values.phase * Math.PI / 180;
      const leftFront = 2 * t;
      const rightFront = 20 - 2 * t;
      const first = q => q <= leftFront ? Math.sin(k * (leftFront - q)) : 0;
      const second = q => q >= rightFront ? Math.sin(k * (q - rightFront) + phase) : 0;
      const epsilon = 1e-7;
      const positions = [...grid(0, 20), leftFront, rightFront,
        leftFront - epsilon, leftFront + epsilon,
        rightFront - epsilon, rightFront + epsilon]
        .filter(position => position >= 0 && position <= 20)
        .sort((a, b) => a - b);
      plot.update({ traces: [trace(positions, q => first(q) + second(q), COLORS.sum, { width: 3.5 }),
        trace(positions, first, COLORS.a, { dash: '5 6', width: 2 }),
        trace(positions, second, COLORS.b, { dash: '9 5', width: 2 })] });
    },
  });

  makeLab(root, 'packet-lab', {
    x: [-10, 10], y: [-1.12, 1.12], xticks: [-10, -5, 0, 5, 10], yticks: [-1, -0.5, 0, 0.5, 1],
    yLabel: 'Mean wave amplitude', title: 'A packet made from many waves',
    description: 'A localized wave packet is built by adding traveling waves with a range of wave numbers.',
    note: 'Cyan shows the mean of all unit-amplitude waves; faint lines show a few components. Greater wave-number spread narrows the central packet. Zero spread gives a sinusoid. A finite set repeats in space.',
    duration: 6,
    setup({ slider }) {
      slider({ key: 'count', label: 'Number of waves', min: 3, max: 41, step: 2, initial: 21 });
      slider({ key: 'bandwidth', label: 'Wave-number spread', min: 0, max: 2, step: 0.1, initial: 1.2 });
    },
    draw({ t, values, plot }) {
      const packet = q => {
        let result = 0;
        for (let i = 0; i < values.count; i++) {
          const k = 3 + values.bandwidth * (2 * i / (values.count - 1) - 1);
          result += Math.cos(k * (q - t));
        }
        return result / values.count;
      };
      const indices = [...new Set(Array.from({ length: Math.min(5, values.count) }, (_, i) =>
        Math.round(i * (values.count - 1) / (Math.min(5, values.count) - 1))))];
      const components = indices.map(i => {
        const k = 3 + values.bandwidth * (2 * i / (values.count - 1) - 1);
        return trace(x, q => Math.cos(k * (q - t)), '#c0cbda', { width: 1, opacity: 0.35 });
      });
      plot.update({ traces: [...components, trace(x, packet, COLORS.a, { width: 3.2 })] });
    },
  });

}
