import { elements, kilojoulesPerMolePerEV } from './ionization-data.js';
import { beamField as fieldSize, createIonizationBeam, displayCycles, nmPerDiagramUnit,
  packetEnvelope, packetLength, packetWave, wavelengthNm } from './ionization-beam.js';
import { lightModelControl } from './light-model.js';

const referenceEnergy = Math.round(0.66 * kilojoulesPerMolePerEV * 10);
const symbols = Object.keys(elements);
const chartMaximum = Math.max(...Object.values(elements).flatMap(({ energy }) => energy.slice(0, 3)));
const stageNames = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth',
  'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth'];
const scaleInterval = 5000;
const roundUpScale = (value) => Math.ceil(value / scaleInterval) * scaleInterval;
const number = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatEnergy = (value) => number.format(value / 10);
const electronVolts = (value) => (value / (10 * kilojoulesPerMolePerEV)).toFixed(3);
const unit = 'kJ/mol';
const wavelengthFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const scaleFormat = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });

function formatDistance(nm) {
  return nm >= 1000 ? `${scaleFormat.format(nm / 1000)} µm` : `${scaleFormat.format(nm)} nm`;
}

function packetPreview(energy, shape) {
  const cycles = displayCycles(energy, packetLength);
  const wavelength = wavelengthNm(energy);
  const baseSpan = 10000; // nm across the preview at 1×
  const maxCyclesInView = 28;
  const zoomSteps = Math.max(0, Math.ceil(Math.log(baseSpan / (wavelength * maxCyclesInView)) / Math.log(4)));
  const zoom = 4 ** zoomSteps;
  const span = baseSpan / zoom;
  const packetSpan = packetLength * nmPerDiagramUnit;
  const plotWidth = 400;
  const samples = Math.max(128, Math.ceil(24 * span / wavelength));
  const points = [];
  const upper = [];
  const lower = [];
  for (let i = 0; i <= samples; i++) {
    const position = i / samples;
    const fraction = 0.5 + (position - 0.5) * span / packetSpan;
    const value = fraction < 0 || fraction > 1 ? 0 : packetWave(fraction, cycles, shape);
    const x = (position * plotWidth).toFixed(2);
    points.push(`${i === 0 ? 'M' : 'L'}${x} ${(22 - 19 * value).toFixed(2)}`);
    if (zoom === 1 && fraction >= 0 && fraction <= 1) {
      const amplitude = 19 * packetEnvelope(fraction, shape);
      upper.push(`${x},${(22 - amplitude).toFixed(2)}`);
      lower.push(`${x},${(22 + amplitude).toFixed(2)}`);
    }
  }
  const envelope = upper.length
    ? `<polygon points="${upper.concat(lower.reverse()).join(' ')}" fill="currentColor" opacity="0.13"/>`
    : '';
  let ruler = '';
  if (wavelength <= span) {
    const markLength = plotWidth * wavelength / span;
    const left = (plotWidth - markLength) / 2;
    ruler = `<path class="ie-wavelength-ruler" d="M${left} 44v8m0 -4h${markLength}m0 -4v8"
      fill="none" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  }
  return {
    graphic: `<svg viewBox="0 0 ${plotWidth} 54" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      ${envelope}<path d="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${ruler}</svg>`,
    scale: zoom === 1 ? `${formatDistance(span)} across` : `${formatDistance(span)} across · ${scaleFormat.format(zoom)}× zoom at center`,
    magnified: zoom > 1,
    wavelength: ruler
      ? `λ = ${scaleFormat.format(wavelength)} nm`
      : `λ = ${formatDistance(wavelength)} · longer than this window`,
  };
}
const center = { x: 195, y: 127 };
const superscriptDigits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const charge = Array.from({ length: 19 }, (_, i) => {
  if (i === 0) return '';
  if (i === 1) return '⁺';
  return Array.from(String(i), (digit) => superscriptDigits[Number(digit)]).join('') + '⁺';
});

function position({ x, y }) {
  return `--ie-x:${100 * x / fieldSize.x}%;--ie-y:${100 * y / fieldSize.y}%`;
}

function describeShells(element, removed) {
  const remaining = element.protons - removed;
  if (remaining === 0) return { n: 0, radius: 0, core: 0, points: [] };
  const n = Number(element.orbital[removed][0]);
  const slots = element.shells[n - 1];
  const radius = [0, 39, 66, 95][n];
  const core = element.shells.slice(0, n - 1).reduce((sum, count) => sum + count, 0);
  const outerCount = remaining - core;
  const points = Array.from({ length: outerCount }, (_, i) => {
    const angle = -Math.PI / 7 + 2 * Math.PI * (slots - outerCount + i) / slots;
    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
  });
  return { n, radius, core, points };
}

function electronSpeedKmPerSecond(excessEnergy) {
  // Each stored energy unit is 0.1 kJ/mol, or 100 J/mol.
  const joulesPerElectron = excessEnergy * 100 / 6.02214076e23;
  return Math.sqrt(2 * joulesPerElectron / 9.1093837139e-31) / 1000;
}

function animateEjection(target, excessEnergy) {
  const x = parseFloat(target.style.getPropertyValue('--ie-x')) * fieldSize.x / 100;
  const y = parseFloat(target.style.getPropertyValue('--ie-y')) * fieldSize.y / 100;
  const angle = Math.atan2(y - center.y, x - center.x);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  // Follow the outward ray just beyond the diagram boundary.
  const horizontalDistance = dx >= 0 ? fieldSize.x + 12 - x : x + 12;
  const verticalDistance = dy >= 0 ? fieldSize.y + 12 - y : y + 12;
  const travel = Math.min(horizontalDistance / Math.abs(dx), verticalDistance / Math.abs(dy));
  // Schematic field units per second: finite transit near the ion at threshold;
  // add a contribution proportional to the physical speed far from the ion.
  const drawingSpeed = 125 + 0.12 * electronSpeedKmPerSecond(excessEnergy);
  target.style.setProperty('--ie-exit-x', `${100 * (x + dx * travel) / fieldSize.x}%`);
  target.style.setProperty('--ie-exit-y', `${100 * (y + dy * travel) / fieldSize.y}%`);
  target.style.setProperty('--ie-departure-duration', `${1000 * travel / drawingSpeed}ms`);
  target.classList.add('ie-departure');
  return Promise.allSettled(target.getAnimations().map((animation) => animation.finished));
}

function atomMarkup(shell, protons, target) {
  const centerPosition = position(center);
  return `
    ${shell.core > 0 ? `<span class="ie-core-cloud" style="${centerPosition};--ie-diameter:${100 * (shell.n === 3 ? 116 : 73) / fieldSize.x}%"></span>` : ''}
    ${shell.n > 0 ? `<span class="ie-orbit" style="${centerPosition};--ie-diameter:${200 * shell.radius / fieldSize.x}%"></span>` : ''}
    <span class="ie-nucleus" style="${centerPosition}">+${protons}</span>
    ${shell.points.map((point, i) => `<span class="ie-electron${target && i === 0 ? ' ie-target' : ''}" style="${position(point)}"></span>`).join('')}`;
}

function compareRows() {
  return symbols.map((symbol) => {
    const values = elements[symbol].energy.slice(0, 3).map((value) => `
      <td><span class="ie-compare-value">${formatEnergy(value)}</span>
      <span class="ie-compare-track" aria-hidden="true"><span style="--ie-ratio:${100 * value / chartMaximum}%"></span></span></td>`);
    return `<tr data-ie-row="${symbol}"><th scope="row">${symbol}</th>${values.join('')}</tr>`;
  }).join('');
}

export function initIonization(root) {
  root.classList.add('ie-lab');
  root.style.setProperty('--ie-field-aspect', `${fieldSize.x} / ${fieldSize.y}`);
  root.innerHTML = `
    <div class="bond-controls ie-elements" role="group" aria-label="Element to ionize">
      ${symbols.map((symbol) => `<button type="button" class="bond-button" data-ie-element="${symbol}" aria-pressed="false" aria-label="${elements[symbol].name}">${symbol} <span>${elements[symbol].name}</span></button>`).join('')}
    </div>
    <div class="ie-workspace">
      <figure class="bond-stage ie-figure">
        <div class="ie-species"><strong data-ie-species></strong><span data-ie-configuration></span></div>
        <div class="ie-light-tools">
          ${lightModelControl('ie-light-model')}
          <label class="bond-control" data-ie-shape-label>Packet shape
            <select data-ie-shape aria-describedby="ie-light-description">
              <option value="gaussian" selected>Gaussian</option>
              <option value="sinusoidal">Sinusoidal</option>
            </select>
          </label>
        </div>
        <div class="bond-diagram ie-atom-field" role="img" data-ie-atom><div class="ie-shells" data-ie-shells></div></div>
        <figcaption class="ie-legend">
          <span><i class="ie-swatch ie-swatch-nucleus" aria-hidden="true"></i>Nucleus <span data-ie-protons></span></span>
          <span data-ie-core-legend><i class="ie-swatch ie-swatch-cloud" aria-hidden="true"></i>Inner electron cloud <span data-ie-core></span></span>
          <span><i class="ie-swatch ie-swatch-electron" aria-hidden="true"></i><span data-ie-outer></span></span>
          <span data-ie-target-legend><i class="ie-swatch ie-swatch-target" aria-hidden="true"></i><span data-ie-target-label></span></span>
          <span class="ie-light-sample" data-ie-light-sample>
            <span class="ie-sample-heading"><span data-ie-sample-label>Incoming packet</span><span data-ie-preview-scale></span></span>
            <i class="ie-photon-key" data-ie-photon-preview aria-hidden="true"></i>
            <span class="ie-wavelength-label" data-ie-preview-wavelength></span>
          </span>
          <span class="ie-light-description" id="ie-light-description" data-ie-light-description></span>
        </figcaption>
      </figure>
      <div class="bond-stage ie-bank">
        <div class="ie-bank-heading">
          <h3 data-ie-step></h3>
          <span class="ie-reaction" data-ie-equation></span>
        </div>
        <dl class="bond-metrics ie-metrics">
          <div class="bond-metric"><dt>Mean photon energy</dt><dd data-ie-energy></dd><dd class="ie-ev" data-ie-ev></dd><dd class="ie-ev">Central wavelength <span data-ie-wavelength></span></dd></div>
          <div class="bond-metric"><dt>Ionization threshold</dt><dd data-ie-threshold></dd><dd class="ie-ev" data-ie-threshold-detail></dd></div>
        </dl>
        <div class="ie-energy-control" data-ie-scale>
          <label for="ie-energy-slider">Set the mean photon energy (kJ/mol of photons)</label>
          <div class="ie-slider-rail">
            <input id="ie-energy-slider" type="range" min="0" step="0.1" value="0" data-ie-slider>
            <span class="ie-threshold-rail" aria-hidden="true"></span>
          </div>
          <div class="ie-slider-markings" aria-hidden="true">
            <span>0</span>
            <span class="ie-threshold-key">Ionization threshold</span>
            <span data-ie-scale-end></span>
          </div>
        </div>
        <div class="bond-controls ie-packets" role="group" aria-label="Photon energy presets">
          <button type="button" class="bond-button" data-ie-reference>Set to 0.66 eV</button>
          <button type="button" class="bond-button" data-ie-exact>Set to threshold</button>
        </div>
        <p class="bond-readout ie-balance" data-ie-balance></p>
        <div class="bond-controls">
          <button type="button" class="bond-button bond-button-primary" data-ie-fire>Start beam</button>
          <button type="button" class="bond-button" data-ie-reset>Reset</button>
        </div>
        <p class="bond-status" role="status" data-ie-status></p>
        <ul class="ie-events" data-ie-events aria-label="Ejected electron energies and speeds far from the ion" hidden></ul>
      </div>
    </div>
    <p class="bond-note ie-model-note">The beam uses a fixed scale for light. Double the mean energy and the central wavelength halves (λ = hc/E). Straight lines mark the gaps between packets. When the crests are too close to resolve, shading shows the packet envelope. The preview magnifies its center when needed and labels the distance across the window. The gold bracket spans one central wavelength. <a href="https://physics.nist.gov/Pubs/AtSpec/node01.html">Photon energy and wavelength</a></p>
    <p class="bond-note ie-model-note">The envelope traces the amplitude of the oscillations. For both shapes, the distance between the two points at half the peak amplitude is 4.5 µm. Each envelope keeps its width as the mean energy changes, so its energy spread stays fixed. An ideal Gaussian with evenly spaced crests reaches the minimum uncertainty product along the beam (Δx Δp = ℏ/2). The drawing fades its outer tails into the baseline. <a href="https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Introduction_to_Nanoelectronics_(Baldo)/01:_The_Quantum_Particle/1.10:_Wave_packets_and_uncertainty">Wave packets and uncertainty</a></p>
    <p class="bond-note ie-model-note">Both views use the selected central photon energy for the ionization threshold and the electron’s kinetic energy. Excess energy sets the speed far from the ion (K = ½mₑv²). At threshold that speed is zero, although the drawing shows the electron leaving the ion. Atom size, electron paths and animation timing are schematic. <a href="https://pure.mpg.de/rest/items/item_1867837/component/file_1867836/content#page=14">Single-photon ionization</a> · <a href="https://www.nist.gov/pml/atomic-spectroscopy-compendium-basic-ideas-notation-data-and-formulas/atomic-spectroscopy-0">Photon wavelength</a></p>
    <div class="ie-comparison">
      <div class="ie-explanation">
        <h3>Compare electron configurations</h3>
        <p data-ie-insight></p>
        <p class="bond-readout" data-ie-total></p>
      </div>
      <table class="ie-table">
        <caption>First three gas-phase ionization energies (${unit})</caption>
        <thead><tr><th scope="col">Element</th><th scope="col">First IE</th><th scope="col">Second IE</th><th scope="col">Third IE</th></tr></thead>
        <tbody>${compareRows()}</tbody>
      </table>
    </div>
    <p class="bond-note ie-model-note">Thresholds use NIST’s tabulated values, including estimates for some highly charged ions, converted using 1 eV per particle ≈ 96.4853 ${unit}. <a data-ie-source>NIST thresholds and ground states</a></p>`;

  const find = (key) => root.querySelector(`[data-ie-${key}]`);
  const elementControls = root.querySelectorAll('[data-ie-element]');
  const rows = root.querySelectorAll('[data-ie-row]');
  const atom = find('atom');
  const shells = find('shells');
  const fire = find('fire');
  const slider = find('slider');
  const status = find('status');
  const events = find('events');
  const shapeSelect = find('shape');
  const preview = find('photon-preview');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let symbol = 'Mg';
  let removed = 0;
  let photonEnergy = 0;
  let sliderLimit;
  let boundTarget = null;
  let aim = center;
  let ejecting = false;
  let lightModel = 'wave';
  const beam = createIonizationBeam(atom, () => ({
    energy: photonEnergy, target: boundTarget, aim, model: lightModel, shape: shapeSelect.value,
  }), absorbIfEligible);

  function renderLightKey() {
    const photonView = lightModel === 'photon';
    find('light-sample').classList.toggle('is-wave', !photonView);
    find('light-sample').hidden = !photonView && !photonEnergy;
    find('sample-label').textContent = photonView ? 'Incoming photon' : 'Incoming packet';
    preview.classList.toggle('is-photon', photonView);
    const sample = !photonView && photonEnergy > 0 ? packetPreview(photonEnergy, shapeSelect.value) : null;
    preview.innerHTML = sample?.graphic ?? '';
    find('preview-scale').textContent = sample?.scale ?? '';
    find('preview-wavelength').textContent = sample?.wavelength ?? '';
    find('shape-label').hidden = photonView;
    const description = find('light-description');
    if (photonView) {
      description.textContent = 'Each bright dot represents one photon. It disappears when an electron absorbs it.';
    } else if (shapeSelect.value === 'gaussian') {
      description.textContent = 'The Gaussian envelope forms a bell. Raise the energy with the slider to bring the crests closer together inside the same bell.';
    } else {
      description.textContent = 'The sinusoidal packet has a sine-squared envelope that reaches zero at each end. The slider changes the crest spacing inside it.';
    }
    if (sample?.magnified) description.textContent += ' Shading in the beam marks crests too close to resolve.';
    beam.refresh();
  }

  function updateStatus() {
    const element = elements[symbol];
    let message;
    if (ejecting) {
      message = `One photon was absorbed. A ${element.orbital[removed]} electron is leaving.`;
    } else if (!beam.running) {
      message = removed === element.protons ? 'Beam off. Reset to start with a neutral atom.' : 'Beam off. Start the beam to illuminate the atom or ion.';
    } else if (photonEnergy === 0) {
      message = 'Beam on. Raise the photon energy to emit light.';
    } else if (removed === element.protons) {
      message = `The beam continues across the bare ${symbol}${charge[removed]} nucleus. All ${element.protons} electrons have been removed.`;
    } else if (photonEnergy < element.energy[removed]) {
      message = `Beam on. Newly emitted photons are below the ${stageNames[removed].toLowerCase()} threshold.`;
    } else {
      message = `Beam on. Newly emitted photons can remove the highlighted ${element.orbital[removed]} electron.`;
    }
    if (status.textContent !== message) status.textContent = message;
  }

  function renderEnergy() {
    const threshold = elements[symbol].energy[removed];
    slider.max = sliderLimit / 10;
    slider.value = photonEnergy / 10;
    slider.setAttribute('aria-valuetext', `${formatEnergy(photonEnergy)} ${unit} of photons`);
    find('scale-end').textContent = formatEnergy(sliderLimit);
    find('energy').textContent = `${formatEnergy(photonEnergy)} ${unit}`;
    find('ev').textContent = `${electronVolts(photonEnergy)} eV per photon`;
    const wavelength = wavelengthNm(photonEnergy);
    const wavelengthNumber = wavelength < 1 ? scaleFormat : wavelengthFormat;
    find('wavelength').textContent = photonEnergy > 0 ? `${wavelengthNumber.format(wavelength)} nm` : '—';
    renderLightKey();
    find('scale').classList.toggle('ie-complete', threshold === undefined);
    find('reference').disabled = photonEnergy === referenceEnergy;
    find('exact').disabled = threshold === undefined || photonEnergy === threshold;
    if (threshold === undefined) {
      find('threshold').textContent = 'All reached';
      find('balance').textContent = 'You can still change the wavelength of the incident light.';
    } else {
      find('scale').style.setProperty('--ie-threshold-position', `${100 * threshold / sliderLimit}%`);
      find('threshold').textContent = `${formatEnergy(threshold)} ${unit}`;
      const balance = photonEnergy - threshold;
      find('balance').textContent = balance < 0
        ? `${formatEnergy(-balance)} ${unit} below the threshold.`
        : `${formatEnergy(balance)} ${unit} above the threshold.`;
      if (balance === 0) find('balance').textContent = 'Each photon matches the ionization threshold.';
    }
    updateStatus();
  }

  function renderAtom() {
    const element = elements[symbol];
    const shell = describeShells(element, removed);
    const species = symbol + charge[removed];
    const canEject = removed < element.protons;
    const innerShell = canEject && shell.n < element.shells.length;
    const outerDescription = canEject
      ? `Outermost occupied shell (${shell.points.length} e⁻, n = ${shell.n})`
      : 'No bound electrons';
    for (const button of elementControls) button.setAttribute('aria-pressed', String(button.dataset.ieElement === symbol));
    for (const row of rows) row.classList.toggle('ie-selected', row.dataset.ieRow === symbol);
    shells.innerHTML = atomMarkup(shell, element.protons, canEject);
    boundTarget = shells.querySelector('.ie-target');
    aim = shell.points[0] ?? center;
    atom.setAttribute('aria-label', `${species} schematic. Nucleus with ${element.protons} protons. Inner cloud of ${shell.core} electrons. ${outerDescription}.`);
    find('species').textContent = `${species}(g)`;
    find('configuration').textContent = element.configuration[removed];
    find('protons').textContent = `(${element.protons} p⁺)`;
    find('core').textContent = `(${shell.core} e⁻)`;
    find('core-legend').hidden = shell.core === 0;
    find('outer').textContent = outerDescription;
    find('target-legend').hidden = !canEject;
    find('target-label').textContent = canEject ? `${element.orbital[removed]} electron to remove` : '';
    find('step').textContent = canEject ? `${stageNames[removed]} ionization` : 'Fully ionized';
    find('equation').textContent = canEject ? `${species}(g) → ${symbol}${charge[removed + 1]}(g) + e⁻` : `${species}(g)`;
    find('insight').textContent = element.comparison;
    find('source').href = `https://physics.nist.gov/cgi-bin/ASD/ie.pl?spectra=${symbol}&units=1&format=0&e_out=0&sp_name_out=on&shells_out=on&unc_out=on&biblio=on`;
    find('source').textContent = `NIST thresholds and ground states for ${element.name.toLowerCase()}`;
    const [first, second, third] = element.energy;
    find('total').textContent = `The first three removals together require at least ${formatEnergy(first + second + third)} ${unit}. To remove the third electron, a single photon must supply at least ${formatEnergy(third)} ${unit} on the molar scale.`;
    const detail = find('threshold-detail');
    if (canEject) {
      const threshold = element.energy[removed];
      const ratio = removed ? ` · ${(threshold / element.energy[removed - 1]).toFixed(2)}× the previous threshold` : '';
      detail.textContent = `${element.orbital[removed]} ${innerShell ? 'inner-shell' : 'valence'} electron${ratio}`;
      sliderLimit = Math.max(sliderLimit, roundUpScale(1.1 * threshold));
    } else {
      detail.textContent = 'Bare nucleus';
    }
    renderEnergy();
  }

  async function ejectElectron(target, excess) {
    boundTarget = null;
    ejecting = true;
    updateStatus();
    if (!reducedMotion.matches) {
      const impact = document.createElement('span');
      impact.className = 'ie-absorption';
      impact.style.cssText = target.style.cssText;
      shells.append(impact);
    }
    await animateEjection(target, excess);
    if (!shells.contains(target)) return; // A reset or element change superseded this absorption.
    const record = document.createElement('li');
    const speed = Math.round(electronSpeedKmPerSecond(excess)).toLocaleString('en');
    record.textContent = `${stageNames[removed]} electron (${elements[symbol].orbital[removed]}) · ${electronVolts(excess)} eV · ${speed} km/s`;
    events.append(record);
    events.hidden = false;
    events.scrollTop = events.scrollHeight;
    ++removed;
    ejecting = false;
    renderAtom();
  }

  function absorbIfEligible(target, energy) {
    if (!target || target !== boundTarget) return false;
    const excess = energy - elements[symbol].energy[removed];
    if (excess < 0) return false;
    void ejectElectron(target, excess);
    return true;
  }

  function stopBeam() {
    beam.stop();
    fire.textContent = 'Start beam';
    updateStatus();
  }

  function reset() {
    stopBeam();
    removed = 0;
    photonEnergy = 0;
    // Leave the first three thresholds on one scale so a shell change is directly visible.
    sliderLimit = roundUpScale(1.1 * elements[symbol].energy[2]);
    ejecting = false;
    events.replaceChildren();
    events.hidden = true;
    renderAtom();
  }

  function setEnergy(value) {
    photonEnergy = value;
    sliderLimit = Math.max(sliderLimit, roundUpScale(value));
    renderEnergy();
  }

  for (const button of elementControls) {
    button.addEventListener('click', () => {
      if (button.dataset.ieElement === symbol) return;
      symbol = button.dataset.ieElement;
      reset();
    });
  }
  slider.addEventListener('input', () => setEnergy(Math.round(slider.valueAsNumber * 10)));
  find('reference').addEventListener('click', () => setEnergy(referenceEnergy));
  shapeSelect.addEventListener('change', renderLightKey);
  for (const choice of root.querySelectorAll('[name="ie-light-model"]')) {
    choice.addEventListener('change', () => {
      lightModel = choice.value;
      renderLightKey();
    });
  }
  find('exact').addEventListener('click', () => setEnergy(elements[symbol].energy[removed]));
  fire.addEventListener('click', () => {
    if (beam.running) {
      stopBeam();
    } else {
      beam.start();
      fire.textContent = 'Stop beam';
      updateStatus();
    }
  });
  window.addEventListener('pagehide', stopBeam);
  find('reset').addEventListener('click', reset);
  reset();
}
