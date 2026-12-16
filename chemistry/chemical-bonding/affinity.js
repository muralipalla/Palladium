import { lightModelControl } from './light-model.js';
import { displayCycles, packetWave, wavelengthNm } from './ionization-beam.js';
import { kilojoulesPerMolePerEV } from './ionization-data.js';

const atoms = {
  Cl: {
    name: 'Chlorine', protons: 17, valence: 7, radius: 86, energy: 349,
    before: '[Ne] 3s² 3p⁵', after: '[Ne] 3s² 3p⁶',
    explanation: 'The incoming electron fills chlorine’s 3p subshell. Its larger 3p region gives the added electron more space than fluorine’s compact 2p region, so chlorine releases more energy.'
  },
  F: {
    name: 'Fluorine', protons: 9, valence: 7, radius: 65, energy: 328,
    before: '[He] 2s² 2p⁵', after: '[He] 2s² 2p⁶',
    explanation: 'The incoming electron fills fluorine’s 2p subshell. Electron–electron repulsion in the compact 2p region reduces the energy released relative to chlorine.'
  },
  O: {
    name: 'Oxygen', protons: 8, valence: 6, radius: 69, energy: 141,
    before: '[He] 2s² 2p⁴', after: '[He] 2s² 2p⁵',
    explanation: 'The incoming electron joins oxygen’s partially filled 2p subshell. O⁻ forms with seven valence electrons.'
  },
  Na: {
    name: 'Sodium', protons: 11, valence: 1, radius: 94, energy: 53,
    before: '[Ne] 3s¹', after: '[Ne] 3s²',
    explanation: 'The new electron pairs with sodium’s 3s electron. The shielded, relatively diffuse 3s region binds the added electron weakly.'
  },
  Ne: {
    name: 'Neon', protons: 10, valence: 8, radius: 62, energy: null,
    before: '[He] 2s² 2p⁶', after: 'No stable anion',
    explanation: 'Neon’s second shell is full. An added electron would have to enter a higher shell and does not form a stable gas-phase Ne⁻ ion.'
  }
};

const diagram = { width: 510, height: 245, x: 304, y: 123 };
const maxAffinity = 400;
const valenceSlots = [4, 2, 6, 3, 5, 1, 7, 0];
const approachDuration = 660;
const pulseDuration = 710;
const releaseLength = 192; // 4.5 µm on the same optical distance scale as the ionization beam
const releaseTravel = 206;

export function initAffinity(root) {
  root.innerHTML = `
    <div class="bond-controls ea-controls">
      <label class="bond-control">
        Atom
        <select data-ea-atom>
          ${Object.entries(atoms).map(([symbol, atom]) => `<option value="${symbol}">${atom.name} (${symbol})</option>`).join('')}
        </select>
      </label>
      ${lightModelControl('ea-light-model')}
      <label class="bond-control" data-ea-shape-label>
        Packet shape
        <select data-ea-shape aria-describedby="ea-model-note">
          <option value="gaussian" selected>Gaussian</option>
          <option value="sinusoidal">Sinusoidal</option>
        </select>
      </label>
      <button class="bond-button bond-button-primary" type="button" data-ea-send>Send electron</button>
      <button class="bond-button" type="button" data-ea-reset>Reset</button>
    </div>
    <div class="ea-layout">
      <div>
        <figure class="bond-stage ea-figure">
          <canvas class="bond-diagram ea-canvas" width="510" height="245" aria-hidden="true"></canvas>
          <figcaption id="ea-model-note"><span class="ea-kernel-description" data-ea-kernel></span> The gold ring marks the attachment site for atoms that bind the electron. For a slow electron, the released binding energy sets the photon wavelength (λ = hc/E). Both wave packet shapes have the same width. Atom size, electron positions and timing are schematic.</figcaption>
        </figure>
        <p class="bond-status ea-status" role="status" data-ea-status></p>
      </div>
      <div class="bond-readout ea-readout">
        <p class="ea-reaction" data-ea-reaction></p>
        <dl class="bond-metrics ea-metrics">
          <div class="bond-metric"><dt>Neutral configuration</dt><dd data-ea-before></dd></div>
          <div class="bond-metric"><dt>After attachment attempt</dt><dd data-ea-after></dd></div>
          <div class="bond-metric"><dt>Affinity (energy released)</dt><dd data-ea-gain></dd></div>
          <div class="bond-metric"><dt>System energy change, ΔE</dt><dd data-ea-change></dd></div>
          <div class="bond-metric"><dt>Emitted photon energy</dt><dd data-ea-photon-energy></dd></div>
          <div class="bond-metric"><dt>Central wavelength</dt><dd data-ea-wavelength></dd></div>
        </dl>
        <p class="bond-note ea-explanation" data-ea-explanation></p>
      </div>
    </div>
    <div class="ea-comparison">
      <h3>Energy released on attachment</h3>
      <ul class="ea-bars" aria-label="Electron affinity comparison in kilojoules per mole">
        ${Object.entries(atoms).map(([symbol, atom]) => `
          <li class="ea-bar" data-ea-bar="${symbol}">
            <span>${symbol}</span>
            <span class="ea-track" aria-hidden="true"><span style="--ea-fill: ${(atom.energy ?? 0) / maxAffinity * 100}%"></span></span>
            <span>${atom.energy === null ? 'No stable anion' : `${atom.energy} kJ/mol`}</span>
          </li>
        `).join('')}
      </ul>
      <p class="bond-note">Here, electron affinity is positive when energy is released. Electron-gain enthalpy takes the sign of the process, so it is negative for exothermic attachment.</p>
      <p class="bond-note ea-sources"><a href="https://chem.libretexts.org/Ancillary_Materials/Reference/Reference_Tables/Atomic_and_Molecular_Properties/A7%3A_Electron_Affinities">Electron affinity data</a> · <a href="https://openstax.org/books/chemistry-2e/pages/6-5-periodic-variations-in-element-properties">Periodic trends and exceptions</a> · <a href="https://www.osti.gov/servlets/purl/624014#page=4">Radiative attachment and photon energy</a></p>
    </div>
  `;

  const atomSelect = root.querySelector('[data-ea-atom]');
  const shapeSelect = root.querySelector('[data-ea-shape]');
  const shapeLabel = root.querySelector('[data-ea-shape-label]');
  const sendButton = root.querySelector('[data-ea-send]');
  const resetButton = root.querySelector('[data-ea-reset]');
  const status = root.querySelector('[data-ea-status]');
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const readouts = Object.fromEntries(['reaction', 'before', 'after', 'gain', 'change', 'photon-energy', 'wavelength', 'explanation'].map(name => [name, root.querySelector(`[data-ea-${name}]`)]));
  let frame = 0;
  let elapsed = 0;
  let phase = 'ready';
  let lightModel = 'wave';

  function paint() {
    if (context) drawStage(context, atomSelect.value, phase, elapsed, lightModel, shapeSelect.value);
  }

  function reset() {
    window.cancelAnimationFrame(frame);
    phase = 'ready';
    elapsed = 0;
    const symbol = atomSelect.value;
    const atom = atoms[symbol];
    const binds = atom.energy !== null;
    root.dataset.eaState = phase;
    sendButton.textContent = 'Send electron';
    sendButton.setAttribute('aria-disabled', 'false');
    status.textContent = `${atom.name} starts with ${atom.valence} ${atom.valence === 1 ? 'valence electron' : 'valence electrons'}.`;
    readouts.reaction.textContent = binds ? `${symbol}(g) + e⁻ → ${symbol}⁻(g) + hν` : `${symbol}(g) + e⁻ → no stable anion`;
    readouts.before.textContent = atom.before;
    readouts.after.textContent = atom.after;
    readouts.gain.textContent = binds ? `${atom.energy} kJ/mol` : 'No bound product';
    readouts.change.textContent = binds ? `−${atom.energy} kJ/mol` : 'No bound product';
    readouts['photon-energy'].textContent = binds ? `${(atom.energy / kilojoulesPerMolePerEV).toFixed(2)} eV` : 'No photon';
    readouts.wavelength.textContent = binds ? `${Math.round(wavelengthNm(atom.energy * 10)).toLocaleString('en')} nm` : '—';
    shapeSelect.disabled = !binds;
    const coreCount = atom.protons - atom.valence;
    const coreShells = coreCount === 2 ? '2 in the first shell' : '2 in the first shell and 8 in the second';
    root.querySelector('[data-ea-kernel]').textContent = `${atom.name}’s kernel consists of the nucleus (${atom.protons} protons) and the ${coreCount} core electrons marked on the violet cloud (${coreShells}). Its net charge is +${atom.valence}e.`;
    readouts.explanation.textContent = atom.explanation;
    for (const bar of root.querySelectorAll('[data-ea-bar]')) {
      bar.classList.toggle('is-selected', bar.dataset.eaBar === symbol);
    }
    paint();
  }

  function sendElectron() {
    if (phase === 'running') return;
    const atom = atoms[atomSelect.value];
    const binds = atom.energy !== null;
    phase = 'running';
    elapsed = 0;
    root.dataset.eaState = phase;
    sendButton.setAttribute('aria-disabled', 'true');
    status.textContent = `An electron approaches ${atom.name.toLowerCase()}.`;

    const finish = () => {
      phase = binds ? 'bound' : 'unbound';
      root.dataset.eaState = phase;
      sendButton.textContent = 'Replay';
      sendButton.setAttribute('aria-disabled', 'false');
      status.textContent = binds
        ? `The electron stays bound. ${atom.energy} kJ/mol is released as ${atomSelect.value}⁻(g) forms.`
        : 'The electron leaves. No stable Ne⁻ forms, so there is no attachment pulse.';
      paint();
    };

    if (reducedMotion.matches) {
      finish();
      return;
    }

    const start = window.performance.now();
    const advance = now => {
      const wasApproaching = elapsed < approachDuration;
      elapsed = now - start;
      if (elapsed >= approachDuration + pulseDuration) {
        finish();
        return;
      }
      if (wasApproaching && elapsed >= approachDuration) {
        status.textContent = binds
          ? `The electron binds to ${atom.name.toLowerCase()}. One photon leaves the attachment site.`
          : 'The electron moves away from neon.';
      }
      paint();
      frame = window.requestAnimationFrame(advance);
    };
    paint();
    frame = window.requestAnimationFrame(advance);
  }

  function resizeCanvas() {
    const width = canvas.getBoundingClientRect().width;
    if (width === 0 || !context) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const scale = width * ratio / diagram.width;
    const pixelWidth = Math.round(diagram.width * scale);
    const pixelHeight = Math.round(diagram.height * scale);
    if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    context.setTransform(canvas.width / diagram.width, 0, 0, canvas.height / diagram.height, 0, 0);
    paint();
  }

  atomSelect.addEventListener('change', reset);
  shapeSelect.addEventListener('change', paint);
  for (const input of root.querySelectorAll('[name="ea-light-model"]')) {
    input.addEventListener('change', () => {
      lightModel = input.value;
      shapeLabel.hidden = lightModel === 'photon';
      paint();
    });
  }
  resetButton.addEventListener('click', reset);
  sendButton.addEventListener('click', sendElectron);
  reset();
  resizeCanvas();
  const resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(canvas);
}

function slotPosition(radius, index) {
  const angle = Math.PI + index * Math.PI / 4;
  return { x: diagram.x + radius * Math.cos(angle), y: diagram.y + radius * Math.sin(angle) };
}

function circle(context, x, y, radius, fill, stroke, width = 1) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.stroke();
  }
}

function drawKernel(context, atom) {
  const { x, y } = diagram;
  const coreCount = atom.protons - atom.valence;
  const coreShells = coreCount === 2 ? [2] : [2, coreCount - 2];
  const cloudRadius = atom.radius * 0.72;
  const cloud = context.createRadialGradient(x, y, 0, x, y, cloudRadius);
  cloud.addColorStop(0, '#91bcff');
  cloud.addColorStop(0.42, '#5769c6');
  cloud.addColorStop(0.72, '#514489');
  cloud.addColorStop(1, '#39326c00');
  circle(context, x, y, cloudRadius, cloud);

  // The signed markers count electrons in the cloud. Their positions are schematic.
  coreShells.forEach((count, shell) => {
    const distance = shell === 0 ? 25 : 0.74 * cloudRadius;
    for (let i = 0; i < count; i++) {
      const slot = 8 * i / count + 0.5 * shell;
      const point = slotPosition(distance, slot);
      circle(context, point.x, point.y, 6.5, '#eadfff', '#31214a', 1.6);
      context.fillStyle = '#332048';
      context.fillRect(point.x - 3.2, point.y - 0.9, 6.4, 1.8);
    }
  });

  const nucleus = context.createRadialGradient(x - 5, y - 6, 1, x, y, 15.5);
  nucleus.addColorStop(0, '#fff6c7');
  nucleus.addColorStop(0.65, '#ffc36a');
  nucleus.addColorStop(1, '#e48548');
  circle(context, x, y, 15.5, nucleus, '#fff3be', 1.6);
  context.fillStyle = '#291607';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '700 15px system-ui, sans-serif';
  context.fillText(`+${atom.protons}`, x, y);

  // Point between valence sites so the label never covers a bound electron.
  context.beginPath();
  context.moveTo(x + cloudRadius * 0.84, y - cloudRadius * 0.35);
  context.lineTo(403, 81);
  context.lineTo(415, 81);
  context.strokeStyle = '#c2aff0';
  context.lineWidth = 1.3;
  context.stroke();
  context.textAlign = 'left';
  context.fillStyle = '#e7dfff';
  context.font = '700 17px system-ui, sans-serif';
  context.fillText('Kernel', 421, 81);
  context.font = '600 15px system-ui, sans-serif';
  context.fillText(`+${atom.protons - coreCount}e net`, 421, 101);
}

function drawStage(context, symbol, phase, elapsed, lightModel, shape) {
  const atom = atoms[symbol];
  const { x, y, width, height } = diagram;
  const radius = atom.radius;
  const binds = atom.energy !== null;
  const captured = phase === 'bound' || (phase === 'running' && binds && elapsed >= approachDuration);
  const target = slotPosition(radius, 0);
  const entryX = 43;
  const nearX = binds ? target.x : target.x - 24;
  context.clearRect(0, 0, width, height);

  context.setLineDash([3, 4]);
  circle(context, x, y, radius, null, '#9bbccd', 1.25);
  context.setLineDash([]);
  drawKernel(context, atom);
  context.fillStyle = '#fff';
  context.font = '700 19px system-ui, sans-serif';
  context.fillText(captured ? `${symbol}⁻(g)` : `${symbol}(g)`, 15, 21);

  for (const slot of valenceSlots.slice(0, atom.valence)) {
    const electron = slotPosition(radius, slot);
    circle(context, electron.x, electron.y, 7.5, '#8af2ff', '#e8ffff', 1.4);
    context.fillStyle = '#123447';
    context.fillRect(electron.x - 3.3, electron.y - 0.85, 6.6, 1.7);
  }

  if (binds) circle(context, target.x, target.y, 16, null, '#ffcc75', 2);
  if (captured) {
    const progress = phase === 'bound' ? 1 : (elapsed - approachDuration) / pulseDuration;
    drawRelease(context, target, atom.energy, progress, lightModel, shape);
    drawElectron(context, target.x, target.y);
    return;
  }

  if (phase === 'unbound') {
    drawElectron(context, 26, 62);
    return;
  }

  context.beginPath();
  context.setLineDash([5, 6]);
  context.moveTo(entryX + 19, y);
  context.lineTo(nearX - 18, y);
  context.strokeStyle = '#a9c2d4';
  context.lineWidth = 1.4;
  context.stroke();
  context.setLineDash([]);

  if (elapsed < approachDuration) {
    const progress = elapsed / approachDuration;
    drawElectron(context, entryX + (nearX - entryX) * progress, y);
    return;
  }

  const progress = (elapsed - approachDuration) / pulseDuration;
  drawElectron(context, nearX + (26 - nearX) * progress, y - (y - 62) * progress);
}

function drawElectron(context, x, y) {
  circle(context, x, y, 12, '#8af2ff', '#e5ffff', 1.6);
  context.fillStyle = '#133039';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '700 13px system-ui, sans-serif';
  context.fillText('e⁻', x, y);
}

function drawRelease(context, origin, energy, progress, lightModel, shape) {
  // Launch the front at contact. Progressively reveal the field at the source;
  // every crest travels with the front, with a wavelength fixed by the affinity.
  const front = releaseTravel * progress;
  const tail = Math.max(0, front - releaseLength);
  const lightColor = '#99ffce';
  context.save();
  context.translate(origin.x, origin.y);
  context.rotate(Math.PI + 0.28);
  context.shadowColor = '#47f3a9';
  context.shadowBlur = 4;
  if (lightModel === 'photon') {
    // In the particle view the photon leaves at capture and travels at constant speed.
    circle(context, front, 0, 6.5, lightColor, '#ecfff6', 1.3);
  } else if (front > 0) {
    const cycles = displayCycles(energy * 10, releaseLength);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(tail, 0);
    for (let s = tail; s < front; s += 0.75) {
      const fraction = (front - s) / releaseLength;
      context.lineTo(s, 17 * packetWave(fraction, cycles, shape));
    }
    context.lineTo(front, 0);
    context.strokeStyle = lightColor;
    context.lineWidth = 2.4;
    context.lineJoin = 'round';
    context.stroke();
  }
  context.restore();
  if (progress > 0.72) {
    context.fillStyle = lightColor;
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.font = '700 15px system-ui, sans-serif';
    context.fillText('Emitted light', origin.x - 140, origin.y - 72);
  }
}
