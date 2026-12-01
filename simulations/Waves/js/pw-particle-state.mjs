const MASS = 1;
const SPRING_CONSTANT = 1;
const AMPLITUDE = 1;
const ANGULAR_FREQUENCY = Math.sqrt(SPRING_CONSTANT / MASS);
const FULL_CYCLE = 2 * Math.PI;
const TOTAL_ENERGY = SPRING_CONSTANT * AMPLITUDE ** 2 / 2;
const SNAPSHOTS = [
  { time: '0', label: 'Release' },
  { time: 'T/4', label: 'Quarter cycle' },
  { time: 'T/2', label: 'Half cycle' },
  { time: '3T/4', label: 'Three quarters' },
];

function springPath(end) {
  const start = 41;
  const straightEnd = end - 8;
  const pitch = (straightEnd - start) / 17;
  const turns = Array.from({ length: 16 }, (_, i) =>
    `L ${start + (i + 1) * pitch} ${i % 2 === 0 ? 46 : 62}`);
  return `M 33 54 H ${start} ${turns.join(' ')} L ${straightEnd} 54 H ${end}`;
}

function springState(phase) {
  const removeRoundoff = value => Math.abs(value) < 1e-12 ? 0 : value;
  const position = removeRoundoff(AMPLITUDE * Math.cos(phase));
  const velocity = removeRoundoff(-AMPLITUDE * ANGULAR_FREQUENCY * Math.sin(phase));
  return {
    position,
    velocity,
    force: -SPRING_CONSTANT * position,
    kinetic: MASS * velocity ** 2 / 2,
    potential: SPRING_CONSTANT * position ** 2 / 2,
  };
}

function potentialPath() {
  const left = 135;
  const width = 222;
  const baseline = 104;
  const height = 72;
  const points = Array.from({ length: 33 }, (_, i) => {
    const x = -1 + 2 * i / 32;
    const px = left + width * (x + 1) / 2;
    const py = baseline - height * x ** 2;
    return `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`;
  });
  return points.join(' ');
}

function kineticPath() {
  const left = 135;
  const width = 222;
  const baseline = 104;
  const height = 72;
  const points = Array.from({ length: 33 }, (_, i) => {
    const x = -1 + 2 * i / 32;
    const px = left + width * (x + 1) / 2;
    const py = baseline - height * (1 - x ** 2);
    return `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`;
  });
  return points.join(' ');
}

function signed(value) {
  const rounded = Number(value.toFixed(2));
  return rounded > 0 ? `+${rounded}` : String(rounded).replace('-', '−');
}
const energies = [
  ['kinetic', 'K.E. = ½mv²'],
  ['potential', 'Potential energy U'],
  ['total', 'Total energy E'],
];

export function mountParticleState(container) {
  if (!container) return;

  container.innerHTML = `
    <div class="pw-lab pw-state-lab">
      <p class="pw-note">The particle starts at rest on the right.</p>
      <div class="pw-controls pw-state-controls">
        <button type="button" class="pw-play">Play</button>
        <div class="pw-state-snapshots" role="group" aria-label="Time snapshots">
          ${SNAPSHOTS.map(({ time, label }) => `
            <button type="button" aria-pressed="false">
              <strong>${time}</strong><span>${label}</span>
            </button>`).join('')}
        </div>
      </div>
      <div class="pw-state-instruments">
        <div class="pw-state-motion">
          <svg class="pw-state-diagram" viewBox="0 0 440 115" role="img">
            <path class="pw-state-wall" d="M 33 29 V 78 M 22 37 L 33 29 M 22 49 L 33 41 M 22 61 L 33 53 M 22 73 L 33 65"/>
            <path class="pw-state-axis" d="M 112 83 H 396 M 135 79 V 87 M 246 79 V 87 M 357 79 V 87"/>
            <path class="pw-state-axis-guide" d="M 246 45 V 79"/>
            <text x="135" y="105">−1</text><text x="246" y="105">0</text><text x="357" y="105">+1</text>
            <text x="399" y="88">x</text>
            <path class="pw-state-spring"/>
            <circle class="pw-state-particle" cy="54" r="12"/>
            <path class="pw-state-force"/>
          </svg>
          <dl class="pw-state-values" aria-live="polite" aria-atomic="true">
            <div><dt>Position x</dt><dd class="pw-state-x"></dd></div>
            <div><dt>Velocity v</dt><dd class="pw-state-v"></dd></div>
            <div><dt>Force F</dt><dd class="pw-state-force-value"></dd></div>
          </dl>
          <svg class="pw-state-potential" viewBox="0 0 440 132" role="img" aria-label="Spring potential and kinetic energy curves plotted against particle position, with markers at the current position.">
            <path class="pw-state-potential-axis" d="M 112 104 H 396 M 246 22 V 111"/>
            <path class="pw-state-potential-guide" d="M 135 104 V 110 M 246 104 V 110 M 357 104 V 110"/>
            <path class="pw-state-potential-curve" d="${potentialPath()}"/>
            <path class="pw-state-kinetic-curve" d="${kineticPath()}"/>
            <path class="pw-state-potential-total" d="M 112 32 H 396"/>
            <circle class="pw-state-potential-marker" cy="104" r="5"/>
            <circle class="pw-state-kinetic-marker" cy="104" r="5"/>
            <text x="399" y="108">x</text><text x="255" y="20">U</text>
            <text x="135" y="126">−1</text><text x="246" y="126">0</text><text x="357" y="126">+1</text>
            <text class="pw-state-potential-caption" x="112" y="14">U = ½kx²</text>
            <text class="pw-state-kinetic-caption" x="275" y="14">K.E. = ½mv²</text>
          </svg>
        </div>
        <dl class="pw-state-energies">
          ${energies.map(([key, label]) => `
            <div class="pw-state-energy pw-state-energy-${key}">
              <dt>${label}</dt>
              <dd>
                <span class="pw-state-energy-track" aria-hidden="true"><span></span></span>
                <span class="pw-state-energy-number"></span>
              </dd>
            </div>`).join('')}
        </dl>
      </div>
      <p class="pw-note">Ideal horizontal spring in model units, with m = k = A = 1. The graph shows spring potential U and kinetic energy K.E.; their sum stays constant. The pink arrow shows the spring force on the particle, always pointing toward equilibrium.</p>
    </div>`;

  const playButton = container.querySelector('.pw-state-controls .pw-play');
  const buttons = [...container.querySelectorAll('.pw-state-snapshots button')];
  const diagram = container.querySelector('.pw-state-diagram');
  const spring = diagram.querySelector('.pw-state-spring');
  const particle = diagram.querySelector('.pw-state-particle');
  const forceArrow = diagram.querySelector('.pw-state-force');
  const motionValues = container.querySelector('.pw-state-values');
  const positionValue = container.querySelector('.pw-state-x');
  const velocityValue = container.querySelector('.pw-state-v');
  const forceValue = container.querySelector('.pw-state-force-value');
  const potentialMarker = container.querySelector('.pw-state-potential-marker');
  const kineticMarker = container.querySelector('.pw-state-kinetic-marker');
  const energyRows = energies.map(([key]) => {
    const row = container.querySelector(`.pw-state-energy-${key}`);
    return { key, value: row.querySelector('.pw-state-energy-number'), bar: row.querySelector('.pw-state-energy-track span') };
  });

  let phase = 0;
  let animation = null;
  let lastTime = null;

  function render() {
    const state = springState(phase);
    const center = 246 + 111 * state.position / AMPLITUDE;
    spring.setAttribute('d', springPath(center - 12));
    particle.setAttribute('cx', center);
    const arrowLength = 55 * state.force / (SPRING_CONSTANT * AMPLITUDE);
    if (Math.abs(arrowLength) < 0.75) {
      forceArrow.removeAttribute('d');
    } else {
      const end = center + arrowLength;
      const head = end - Math.sign(arrowLength) * Math.min(9, Math.abs(arrowLength) * 0.4);
      const headHeight = Math.min(6, Math.abs(arrowLength) * 0.25);
      forceArrow.setAttribute('d', `M ${center} 23 H ${end} M ${head} ${23 - headHeight} L ${end} 23 L ${head} ${23 + headHeight}`);
    }
    if (animation === null) {
      const motion = state.velocity === 0 ? 'at rest' : state.velocity < 0 ? 'moving left' : 'moving right';
      diagram.setAttribute('aria-label', `Schematic of a spring and particle at x = ${signed(state.position)}, ${motion}.`);
    }
    positionValue.textContent = signed(state.position);
    velocityValue.textContent = signed(state.velocity);
    forceValue.textContent = signed(state.force);
    const potentialY = 104 - 72 * state.potential / TOTAL_ENERGY;
    potentialMarker.setAttribute('cx', center);
    potentialMarker.setAttribute('cy', potentialY);
    const kineticY = 104 - 72 * state.kinetic / TOTAL_ENERGY;
    kineticMarker.setAttribute('cx', center);
    kineticMarker.setAttribute('cy', kineticY);
    const amounts = { kinetic: state.kinetic, potential: state.potential, total: state.kinetic + state.potential };
    for (const { key, value, bar } of energyRows) {
      value.textContent = amounts[key].toFixed(2);
      bar.style.width = `${100 * amounts[key] / TOTAL_ENERGY}%`;
    }
  }

  function pause() {
    if (animation === null) return;
    cancelAnimationFrame(animation);
    animation = null;
    lastTime = null;
    playButton.textContent = 'Play';
    motionValues.setAttribute('aria-live', 'polite');
  }

  function advance(now) {
    if (lastTime !== null) {
      phase = (phase + ANGULAR_FREQUENCY * (now - lastTime) / 1000) % FULL_CYCLE;
    }
    lastTime = now;
    render();
    animation = requestAnimationFrame(advance);
  }

  function selectSnapshot(index) {
    pause();
    phase = index * Math.PI / 2;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    render();
  }

  playButton.addEventListener('click', () => {
    if (animation !== null) {
      pause();
      render();
      return;
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    playButton.textContent = 'Pause';
    motionValues.setAttribute('aria-live', 'off');
    diagram.setAttribute('aria-label', 'Animation of a particle oscillating on a horizontal spring.');
    animation = requestAnimationFrame(advance);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animation !== null) {
      pause();
      render();
    }
  });
  buttons.forEach((button, i) => button.addEventListener('click', () => selectSnapshot(i)));
  selectSnapshot(0);
}
