const PLANCK_EV_THZ = 0.004135667696;
const LIGHT_NM_THZ = 299792.458;
const WORK_FUNCTION = 2.30;
const EMISSION_PROBABILITY = .55;
const VOLTAGE_LIMIT = 2.5;
const CURRENT_LIMIT = 16;
const SPEED_SCALE = 1.55;
const PHOTON_TRAVEL_TIME = .64;
const FREQUENCY_THRESHOLD = WORK_FUNCTION / PLANCK_EV_THZ;

export function getPhotoelectricState(frequency, intensity, voltage) {
  const photonEnergy = PLANCK_EV_THZ * frequency;
  const kineticMaximum = frequency > FREQUENCY_THRESHOLD ? photonEnergy - WORK_FUNCTION : 0;
  const photonRate = 18 * intensity / 100 * 800 / frequency;
  const emittedRate = kineticMaximum > 0 ? EMISSION_PROBABILITY * photonRate : 0;
  const currentAt = retardingVoltage => kineticMaximum > 0
    ? emittedRate * Math.max(0, 1 - retardingVoltage / kineticMaximum)
    : 0;
  return {
    photonEnergy, kineticMaximum, photonRate, emittedRate, currentAt, voltage,
    wavelength: LIGHT_NM_THZ / frequency,
  };
}

const PRESETS = {
  red: { frequency: 460, intensity: 100 },
  dim: { frequency: 745, intensity: 30 },
  bright: { frequency: 745, intensity: 100 },
};

const GRAPH = { left: 48, right: 289, top: 23, bottom: 191 };
const graphX = voltage => GRAPH.left + (GRAPH.right - GRAPH.left) * voltage / VOLTAGE_LIMIT;
const graphY = rate => GRAPH.bottom - (GRAPH.bottom - GRAPH.top) * rate / CURRENT_LIMIT;
const format = (value, digits = 2) => value.toFixed(digits);

function drawTicks() {
  const rows = [0, 4, 8, 12, 16].map(rate => `
    <path class="photoelectric-gridline" d="M${GRAPH.left} ${graphY(rate)}H${GRAPH.right}"/>
    <text x="39" y="${graphY(rate)}" text-anchor="end" dominant-baseline="central">${rate}</text>`);
  const columns = [0, .5, 1, 1.5, 2, 2.5].map(voltage => `
    <path class="photoelectric-gridline" d="M${graphX(voltage)} ${GRAPH.top}V${GRAPH.bottom}"/>
    <text x="${graphX(voltage)}" y="209" text-anchor="middle">${voltage}</text>`);
  return [...rows, ...columns].join('');
}

export function mountPhotoelectric(root) {
  if (!root) return;

  root.classList.add('photoelectric-lab');
  root.innerHTML = `
    <div class="photoelectric-controls">
      <div class="photoelectric-control"><label for="photoelectric-frequency">Light frequency</label><output for="photoelectric-frequency"></output>
        <input id="photoelectric-frequency" type="range" min="400" max="1100" step="1" value="745"></div>
      <div class="photoelectric-control"><label for="photoelectric-intensity">Relative light intensity</label><output for="photoelectric-intensity"></output>
        <input id="photoelectric-intensity" type="range" min="0" max="100" step="1" value="30"></div>
      <div class="photoelectric-control"><label for="photoelectric-voltage">Retarding voltage</label><output for="photoelectric-voltage"></output>
        <input id="photoelectric-voltage" type="range" min="0" max="2.5" step=".01" value="0"></div>
    </div>
    <div class="photoelectric-presets" aria-label="Compare light settings" role="group">
      <button type="button" data-light="red">Bright red</button>
      <button type="button" data-light="dim">Dim violet</button>
      <button type="button" data-light="bright">Bright violet</button>
    </div>
    <div class="photoelectric-actions">
      <button type="button" class="photoelectric-play">Play photons</button>
      <button type="button" class="photoelectric-reset">Reset run</button>
      <span class="photoelectric-count">0 emitted · 0 collected</span>
    </div>
    <div class="photoelectric-stage">
      <figure class="photoelectric-visual">
        <figcaption>Photoelectric tube</figcaption>
        <svg class="photoelectric-svg" viewBox="65 0 495 255" role="img" aria-label="Photons travel from the lamp to a metal plate. Ejected electrons travel toward a collector or turn back under a retarding voltage.">
          <rect x="142" y="45" width="373" height="162" rx="24" fill="#0b1420" stroke="#456274" stroke-width="2"/>
          <text x="360" y="23" text-anchor="middle" font-size="20">Light source</text>
          <path class="photoelectric-light-beam" d="M342 47L374 68L211 183V106Z" opacity=".18"/>
          <path d="M336 43L360 34L383 62L371 79Z" fill="#30495d" stroke="#9bb8c8" stroke-width="2"/>
          <path class="photoelectric-light-window" d="M339 47L370 77" fill="none" stroke-width="5" stroke-linecap="round"/>
          <rect x="195" y="93" width="16" height="93" rx="3" fill="#658da1" stroke="#bdd1db" stroke-width="2"/>
          <rect x="454" y="93" width="16" height="93" rx="3" fill="#628b90" stroke="#ccf5ef" stroke-width="2"/>
          <path d="M203 186V232H261M397 232H462V186" fill="none" stroke="#69869c" stroke-width="2"/>
          <rect x="261" y="218" width="136" height="28" rx="7" fill="#111f30" stroke="#69869c"/>
          <text class="photoelectric-tube-voltage" x="329" y="232" text-anchor="middle" dominant-baseline="central" fill="#f4ddab" font-size="16"></text>
          <text x="188" y="224" text-anchor="end" font-size="19">Metal plate</text>
          <text x="476" y="224" font-size="19">Collector</text>
          <text x="221" y="67" font-size="15" fill="#90adc0">Vacuum</text>
          <g class="photoelectric-impacts" aria-hidden="true"></g>
          <g class="photoelectric-photons" aria-hidden="true"></g>
          <g class="photoelectric-electrons" aria-hidden="true"></g>
        </svg>
        <div class="photoelectric-key"><span><i class="photoelectric-key-photon"></i> Photon</span><span><i class="photoelectric-key-electron"></i> Electron</span></div>
      </figure>
      <figure class="photoelectric-graph">
        <figcaption>Photocurrent at the collector</figcaption>
        <svg class="photoelectric-svg" viewBox="0 0 310 245" role="img" aria-label="Modeled photocurrent as a function of the retarding voltage. The dot marks the selected voltage.">
          <g class="photoelectric-ticks">${drawTicks()}</g>
          <path class="photoelectric-axis" d="M${GRAPH.left} ${GRAPH.top}V${GRAPH.bottom}H${GRAPH.right}"/>
          <text class="photoelectric-axis-label" x="167" y="233" text-anchor="middle" font-size="13">Retarding voltage (V)</text>
          <text class="photoelectric-axis-label" transform="translate(14 109) rotate(-90)" text-anchor="middle" font-size="13">Electrons / model s</text>
          <path class="photoelectric-stop-line"/>
          <path class="photoelectric-current-line"/>
          <circle class="photoelectric-current-point" r="5"/>
        </svg>
      </figure>
    </div>
    <dl class="photoelectric-stats">
      <div><dt>Photon energy</dt><dd class="photoelectric-energy"></dd></div>
      <div><dt>Work function</dt><dd>${format(WORK_FUNCTION)} eV</dd></div>
      <div><dt>Maximum electron kinetic energy</dt><dd class="photoelectric-kinetic"></dd></div>
      <div><dt>Stopping voltage</dt><dd class="photoelectric-stop"></dd></div>
    </dl>
    <p class="photoelectric-status" aria-live="polite"></p>`;

  const get = selector => root.querySelector(selector);
  const frequency = get('#photoelectric-frequency');
  const intensity = get('#photoelectric-intensity');
  const voltage = get('#photoelectric-voltage');
  const presets = root.querySelectorAll('[data-light]');
  const currentLine = get('.photoelectric-current-line');
  const stopLine = get('.photoelectric-stop-line');
  const currentPoint = get('.photoelectric-current-point');
  const photonLayer = get('.photoelectric-photons');
  const electronLayer = get('.photoelectric-electrons');
  const impactLayer = get('.photoelectric-impacts');
  const play = get('.photoelectric-play');
  const count = get('.photoelectric-count');
  const status = get('.photoelectric-status');
  let model;
  let emitted = 0;
  let collected = 0;
  let availablePhotons = 0;
  let frame = 0;
  let previousTime;
  let particles = [];

  function showCount() {
    count.textContent = `${emitted} emitted · ${collected} collected`;
  }

  function clearRun() {
    photonLayer.replaceChildren();
    electronLayer.replaceChildren();
    impactLayer.replaceChildren();
    particles = [];
    availablePhotons = 0;
    emitted = 0;
    collected = 0;
    showCount();
  }

  function syncControls() {
    model = getPhotoelectricState(+frequency.value, +intensity.value, +voltage.value);
    const { photonEnergy, kineticMaximum, emittedRate, currentAt, wavelength } = model;
    const lightColor = wavelength > 620 ? '#ff9473'
      : wavelength > 570 ? '#ffd080'
      : wavelength > 500 ? '#bde980'
      : wavelength > 450 ? '#84c8ff' : '#ceafff';
    root.style.setProperty('--photoelectric-light', lightColor);
    for (const [input, value] of [
      [frequency, `${frequency.value} THz · ${Math.round(wavelength)} nm`],
      [intensity, `${intensity.value}%`],
      [voltage, `${format(model.voltage)} V`],
    ]) {
      get(`output[for="${input.id}"]`).textContent = value;
      input.setAttribute('aria-valuetext', value);
    }
    get('.photoelectric-tube-voltage').textContent = `${model.voltage > 0 ? '−' : ''}${format(model.voltage)} V`;
    get('.photoelectric-energy').textContent = `${format(photonEnergy)} eV`;
    get('.photoelectric-kinetic').textContent = kineticMaximum > 0 ? `${format(kineticMaximum, 3)} eV` : '—';
    get('.photoelectric-stop').textContent = kineticMaximum > 0 ? `${format(kineticMaximum, 3)} V` : '—';
    const stopX = graphX(kineticMaximum);
    const stopMarker = emittedRate > 0 ? `M${stopX} ${GRAPH.top}V${GRAPH.bottom}` : '';
    stopLine.setAttribute('d', stopMarker);
    currentLine.setAttribute('d', `M${GRAPH.left} ${graphY(emittedRate)}L${stopX} ${GRAPH.bottom}H${GRAPH.right}`);
    currentPoint.setAttribute('cx', graphX(model.voltage));
    currentPoint.setAttribute('cy', graphY(currentAt(model.voltage)));
    let message = `The collector receives about ${format(currentAt(model.voltage), 1)} electrons per model second.`;
    if (model.voltage >= kineticMaximum) message = 'Electrons leave the metal, but the voltage stops them from reaching the collector.';
    if (kineticMaximum === 0) message = `The light is below the ${format(FREQUENCY_THRESHOLD, 1)} THz threshold. Increasing intensity still gives no emission.`;
    if (model.photonRate === 0) message = 'The light is off. The metal emits no photoelectrons.';
    status.textContent = message;
    presets.forEach(button => {
      const setting = PRESETS[button.dataset.light];
      button.setAttribute('aria-pressed', String(+frequency.value === setting.frequency && +intensity.value === setting.intensity));
    });
    clearRun();
  }

  function makeMark(layer, tag, attributes) {
    const mark = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) mark.setAttribute(name, value);
    layer.append(mark);
    return mark;
  }

  function putMark(mark, x, y) {
    mark.setAttribute('transform', `translate(${x} ${y})`);
  }

  function launchPhoton() {
    const y = 107 + Math.random() * 70;
    const mark = makeMark(photonLayer, 'path', { d: 'M0 -6L6 0L0 6L-6 0Z', class: 'photoelectric-photon' });
    putMark(mark, 354, 60);
    particles.push({ kind: 'photon', mark, y, age: 0 });
  }

  function strikeMetal(y) {
    const mark = makeMark(impactLayer, 'circle', { cx: 213, cy: y, r: 5, class: 'photoelectric-impact' });
    particles.push({ kind: 'impact', mark, age: 0 });
    if (model.kineticMaximum === 0 || Math.random() >= EMISSION_PROBABILITY) return;
    const kinetic = model.kineticMaximum * (1 - Math.random());
    const electron = makeMark(electronLayer, 'circle', { r: 5, class: 'photoelectric-electron' });
    putMark(electron, 214, y);
    const speed = SPEED_SCALE * Math.sqrt(kinetic);
    // First crossing of the collector under constant acceleration. Solve it
    // analytically so a frame cannot skip a crossing near the turning point.
    const arrival = kinetic > model.voltage ? 2 / (speed + SPEED_SCALE * Math.sqrt(kinetic - model.voltage)) : Infinity;
    particles.push({ kind: 'electron', mark: electron, y, age: 0, speed, arrival });
    emitted++;
    showCount();
  }

  function advance(time) {
    const elapsed = previousTime === undefined ? 0 : Math.min(.05, (time - previousTime) / 1000);
    previousTime = time;
    availablePhotons += elapsed * model.photonRate;
    while (availablePhotons >= 1) {
      launchPhoton();
      availablePhotons--;
    }
    const active = particles;
    particles = [];
    for (const particle of active) {
      particle.age += elapsed;
      const { age, kind, mark, y } = particle;
      if (kind === 'photon') {
        const fraction = age / PHOTON_TRAVEL_TIME;
        if (fraction >= 1) {
          mark.remove();
          strikeMetal(y);
          continue;
        }
        putMark(mark, 354 + (213 - 354) * fraction, 60 + (y - 60) * fraction);
      } else if (kind === 'impact') {
        if (age >= .24) {
          mark.remove();
          continue;
        }
        mark.setAttribute('r', 5 + age * 55);
        mark.setAttribute('opacity', 1 - age / .24);
      } else {
        const position = particle.speed * age - .25 * SPEED_SCALE ** 2 * model.voltage * age ** 2;
        if (age >= particle.arrival) {
          collected++;
          showCount();
          mark.remove();
          continue;
        }
        if (position < 0) {
          mark.remove();
          continue;
        }
        putMark(mark, 214 + 240 * position, y);
      }
      particles.push(particle);
    }
    frame = requestAnimationFrame(advance);
  }

  for (const input of [frequency, intensity, voltage]) input.addEventListener('input', syncControls);
  presets.forEach(button => button.addEventListener('click', () => {
    const setting = PRESETS[button.dataset.light];
    frequency.value = setting.frequency;
    intensity.value = setting.intensity;
    voltage.value = 0;
    syncControls();
  }));
  play.addEventListener('click', () => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
      play.textContent = 'Play photons';
    } else {
      frame = requestAnimationFrame(advance);
      play.textContent = 'Pause photons';
    }
  });
  get('.photoelectric-reset').addEventListener('click', clearRun);
  syncControls();
}
