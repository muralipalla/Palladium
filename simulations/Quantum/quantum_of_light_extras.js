/* Interactive teaching models for the Quantum of Light lesson. */
(() => {
  'use strict';

  const H = 6.62607015e-34;
  const C = 2.99792458e8;
  const KB = 1.380649e-23;
  const ELECTRON_VOLT = 1.602176634e-19;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const temperature = $('temperature');
  const countBand = $('countBand');
  const densityBand = $('densityBand');
  const wavelength = $('quantumLambda');
  const wavelengthAverage = $('quantumLambdaAverage');
  const cutoffSlider = $('cutoffSlider');
  const mirroredTemperatures = ['temperatureClassical', 'temperatureQuantum', 'temperatureAverage', 'temperatureSpectrum'].map($);

  function svg(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function linePath(points) {
    return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  }

  function readable(value) {
    if (value >= 1000) return Math.round(value).toLocaleString('en-US');
    if (value >= 10) return value.toFixed(1);
    if (value >= 0.01) return value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
    return value.toExponential(2);
  }

  function percent(value) {
    const p = value * 100;
    if (p >= 10) return `${p.toFixed(1)}%`;
    if (p >= 0.01) return `${p.toFixed(2)}%`;
    return `${p.toExponential(2)}%`;
  }

  function meanRatio(x) {
    return Math.abs(x) < 1e-8 ? 1 : x / Math.expm1(x);
  }

  function planckRadiance(lambda, T) {
    return 2 * H * C ** 2 / (lambda ** 5 * Math.expm1(H * C / (lambda * KB * T)));
  }

  function classicalRadiance(lambda, T) {
    return 2 * C * KB * T / lambda ** 4;
  }

  // Count the finite ideal conducting cube. Positive triples have two
  // transverse polarizations; a permitted single-zero triple has one.
  const normalizedBands = Array.from({ length: 6 }, (_, i) => [(40 + 5 * i) / 1000, (45 + 5 * i) / 1000]);
  const lattice = Array.from({ length: 6 }, () => ({ slices: Array.from({ length: 51 }, () => []), bulk: 0, boundary: 0 }));
  for (let nx = 0; nx <= 50; nx++) {
    for (let ny = 0; ny <= 50; ny++) {
      for (let nz = 0; nz <= 50; nz++) {
        const nonzero = Number(nx > 0) + Number(ny > 0) + Number(nz > 0);
        if (nonzero < 2) continue;
        const ratio = 2 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        for (let band = 0; band < normalizedBands.length; band++) {
          const [low, high] = normalizedBands[band];
          const tolerance = 1e-12;
          if (ratio >= low - tolerance && (ratio < high - tolerance || (band === normalizedBands.length - 1 && ratio <= high + tolerance))) {
            const record = { nx, ny, polarizations: nonzero === 3 ? 2 : 1 };
            lattice[band].slices[nz].push(record);
            if (nonzero === 3) lattice[band].bulk++;
            else lattice[band].boundary++;
            break;
          }
        }
      }
    }
  }

  function renderLattice() {
    const band = Number(countBand.value);
    const data = lattice[band];
    const total = 2 * data.bulk + data.boundary;
    const [low, high] = normalizedBands[band];
    const approximate = 8 * Math.PI / 3 * (low ** -3 - high ** -3);
    $('latticeSummary').textContent = `λ / L = ${low.toFixed(3)}–${high.toFixed(3)}: ${(data.bulk + data.boundary).toLocaleString('en-US')} distinct triples.`;
    $('latticeTotal').textContent = `${total.toLocaleString('en-US')} exact modes (2 × ${data.bulk.toLocaleString('en-US')} interior triples + ${data.boundary.toLocaleString('en-US')} boundary triples); smooth estimate ≈ ${Math.round(approximate).toLocaleString('en-US')}.`;
  }

  // The 3D renderer uses the same exact counts as the explanatory readout.
  window.quantumLightModeData = { bands: normalizedBands, lattice };
  countBand.addEventListener('change', renderLattice);
  densityBand.addEventListener('change', renderLattice);
  let densityComparisonVisible = false;
  $('densityReveal').addEventListener('click', () => {
    densityComparisonVisible = !densityComparisonVisible;
    $('densityClassical').style.display = densityComparisonVisible ? '' : 'none';
    $('densityClassicalLegend').hidden = !densityComparisonVisible;
    $('densityComparison').hidden = !densityComparisonVisible;
    $('densityReveal').setAttribute('aria-pressed', String(densityComparisonVisible));
    $('densityReveal').textContent = densityComparisonVisible ? 'Hide classical comparison' : 'Reveal classical comparison';
  });

  // Canonical classical oscillator energy, E/(kT), is exponentially
  // distributed with unit mean, independently of oscillator frequency.
  let samples = { count: 0, sums: [0, 0], last: [0, 0] };
  function renderSamples() {
    const group = $('classicalSampleBars');
    group.replaceChildren();
    if (!samples.count) {
      $('classicalSampleSummary').textContent = 'No samples yet. The classical expected mean is 1 kBT for each mode.';
      return;
    }
    [260, 590].forEach((centre, i) => {
      const y = 270 - 44 * Math.min(5, samples.last[i]);
      group.appendChild(svg('rect', { x: centre - 54, y, width: 108, height: 270 - y, class: 'sample-bars' }));
      const meanY = 270 - 44 * Math.min(5, samples.sums[i] / samples.count);
      group.appendChild(svg('path', { d: `M ${centre - 70} ${meanY} H ${centre + 70}`, class: 'classical' }));
    });
    const avg = samples.sums.map(sum => (sum / samples.count).toFixed(2));
    $('classicalSampleSummary').textContent = `${samples.count.toLocaleString('en-US')} samples per mode. Long mode: latest ${samples.last[0].toFixed(2)} kBT, mean ${avg[0]} kBT. Short mode: latest ${samples.last[1].toFixed(2)} kBT, mean ${avg[1]} kBT.`;
  }

  function drawSamples(count) {
    for (let i = 0; i < count; i++) {
      for (let mode = 0; mode < 2; mode++) {
        const energy = -Math.log1p(-Math.random());
        samples.last[mode] = energy;
        samples.sums[mode] += energy;
      }
      samples.count++;
    }
    renderSamples();
  }

  function resetSamples() {
    samples = { count: 0, sums: [0, 0], last: [0, 0] };
    renderSamples();
  }

  $('sampleOne').addEventListener('click', () => drawSamples(1));
  $('sampleHundred').addEventListener('click', () => drawSamples(100));
  $('sampleReset').addEventListener('click', resetSamples);

  function renderQuantum() {
    const T = Number(temperature.value);
    const lambdaNm = Number(wavelength.value);
    const frequency = C / (lambdaNm * 1e-9);
    const quantum = H * frequency;
    const energyEV = quantum / ELECTRON_VOLT;
    const kTEV = KB * T / ELECTRON_VOLT;
    const x = quantum / (KB * T);
    const q = Math.exp(-x);
    const group = $('quantumLevels');
    group.replaceChildren();
    const maxLevel = Math.min(19, Math.floor(7 / energyEV));
    for (let j = 0; j <= maxLevel; j++) {
      const y = 305 - 35 * j * energyEV;
      group.appendChild(svg('line', { x1: 420, x2: 650, y1: y, y2: y, class: 'level-line' }));
      if (j === 0 || (j === 1 && 35 * energyEV >= 18)) {
        group.appendChild(svg('text', { x: 660, y: y + 4 }, `j = ${j}`));
      }
    }
    const thermalY = 305 - 35 * kTEV;
    $('thermalEnergyLine').setAttribute('d', `M 90 ${thermalY} H 750`);
    $('thermalEnergyLabel').setAttribute('y', thermalY - 6);
    $('thermalEnergyLabel').textContent = `kBT = ${kTEV.toFixed(3)} eV`;
    const gap = $('quantumGap');
    gap.setAttribute('d', `M 700 305 V ${305 - 35 * energyEV}`);
    gap.style.display = 35 * energyEV >= 12 ? '' : 'none';
    $('quantumReadout').textContent = `λ = ${lambdaNm} nm; ν = ${(frequency / 1e12).toFixed(1)} THz; hν = ${energyEV.toFixed(3)} eV; kBT = ${kTEV.toFixed(3)} eV.`;

    const probabilities = Array.from({ length: 6 }, (_, j) => (1 - q) * q ** j);
    probabilities.push(q ** 6);
    const bars = $('probabilityBars');
    bars.replaceChildren();
    const width = 675 / probabilities.length;
    probabilities.forEach((probability, i) => {
      const left = 95 + i * width + 13;
      const top = 270 - 220 * probability;
      bars.appendChild(svg('rect', { x: left, y: top, width: width - 26, height: 270 - top, class: 'probability-bar' }));
      if (probability >= .005) bars.appendChild(svg('text', { x: left + (width - 26) / 2, y: Math.max(40, top - 7), 'text-anchor': 'middle' }, percent(probability)));
      bars.appendChild(svg('text', { x: left + (width - 26) / 2, y: 293, 'text-anchor': 'middle' }, i === 6 ? '≥6' : String(i)));
    });
    const averageRatio = meanRatio(x);
    $('probabilitySummary').textContent = `At ${T} K and ${lambdaNm} nm: probability of one or more quanta = ${percent(q)}; quantum mean = ${readable(averageRatio)} kBT.`;

    const points = Array.from({ length: 151 }, (_, i) => {
      const nuTHz = i * 10;
      const param = H * nuTHz * 1e12 / (KB * T);
      return [95 + 675 * nuTHz / 1500, 280 - 225 * meanRatio(param)];
    });
    $('meanEnergyCurve').setAttribute('d', linePath(points));
    $('meanEnergyMarker').setAttribute('cx', 95 + 675 * (frequency / 1e12) / 1500);
    $('meanEnergyMarker').setAttribute('cy', 280 - 225 * averageRatio);
    $('meanEnergySummary').textContent = `Selected mode: ${readable(averageRatio)} kBT on average, compared with the classical value of 1 kBT. The quantum average approaches the classical one as hν / kBT → 0.`;
  }

  function synchronizeWavelength(source, target) {
    target.value = source.value;
    renderQuantum();
  }
  wavelength.addEventListener('change', () => synchronizeWavelength(wavelength, wavelengthAverage));
  wavelengthAverage.addEventListener('change', () => synchronizeWavelength(wavelengthAverage, wavelength));

  function renderConvergence() {
    const T = Number(temperature.value);
    const points = Array.from({ length: 161 }, (_, i) => {
      const fraction = i / 160;
      const lambdaNm = 2000 * 25 ** fraction;
      const x = H * C / (lambdaNm * 1e-9 * KB * T);
      const ratio = Math.expm1(x) / x;
      return [90 + 680 * fraction, 245 - 100 * (ratio - 1)];
    });
    $('convergenceCurve').setAttribute('d', linePath(points));
  }

  let showQuantum = true;
  let showClassical = true;
  function renderRebuiltSpectrum() {
    const T = Number(temperature.value);
    const lambdas = Array.from({ length: 241 }, (_, i) => (200 + 10 * i) * 1e-9);
    // Reconstruct radiance from the 3D mode density and the mean excitation.
    const quantum = lambdas.map(lambda => {
      const nu = C / lambda;
      const average = H * nu / Math.expm1(H * nu / (KB * T));
      const energyPerVolumePerWavelength = 8 * Math.PI / lambda ** 4 * average;
      return C / (4 * Math.PI) * energyPerVolumePerWavelength;
    });
    const scale = Math.max(...quantum);
    $('rebuiltQuantum').setAttribute('d', linePath(quantum.map((value, i) => [90 + 680 * i / 240, 270 - 200 * value / scale])));
    $('rebuiltClassical').setAttribute('d', linePath(lambdas.map((lambda, i) => [90 + 680 * i / 240, 270 - 200 * classicalRadiance(lambda, T) / scale])));
    $('rebuiltQuantum').style.display = showQuantum ? '' : 'none';
    $('rebuiltClassical').style.display = showClassical ? '' : 'none';
    $('showQuantumCurve').setAttribute('aria-pressed', String(showQuantum));
    $('showClassicalCurve').setAttribute('aria-pressed', String(showClassical));
  }

  $('showQuantumCurve').addEventListener('click', () => { showQuantum = !showQuantum; renderRebuiltSpectrum(); });
  $('showClassicalCurve').addEventListener('click', () => { showClassical = !showClassical; renderRebuiltSpectrum(); });

  // Fraction of the full Planck energy with wavelengths >= lambda_min.
  // Simpson integration of x^3/(e^x-1), x = hc/(lambda kT).
  function planckFraction(xmax) {
    const steps = 240;
    const step = xmax / steps;
    const integrand = x => x === 0 ? 0 : x ** 3 / Math.expm1(x);
    let sum = integrand(xmax);
    for (let i = 1; i < steps; i++) sum += (i % 2 ? 4 : 2) * integrand(i * step);
    return Math.min(1, Math.max(0, sum * step / 3 / (Math.PI ** 4 / 15)));
  }

  function cutoffRatios(lambdaNm, T) {
    const x = H * C / (lambdaNm * 1e-9 * KB * T);
    return { quantum: planckFraction(x), classical: 5 * x ** 3 / Math.PI ** 4 };
  }

  function renderCutoff() {
    const T = Number(temperature.value);
    const selected = Number(cutoffSlider.value);
    const xAt = nm => 105 + (nm - 200) / 800 * 665;
    const yAt = ratio => 300 - 40 * (Math.log10(ratio) + 2);
    const classical = [];
    const quantum = [];
    for (let i = 0; i <= 80; i++) {
      const nm = 200 + 10 * i;
      const values = cutoffRatios(nm, T);
      classical.push([xAt(nm), yAt(values.classical)]);
      quantum.push([xAt(nm), yAt(values.quantum)]);
    }
    $('cutoffClassicalCurve').setAttribute('d', linePath(classical));
    $('cutoffQuantumCurve').setAttribute('d', linePath(quantum));
    const current = cutoffRatios(selected, T);
    $('cutoffClassicalMarker').setAttribute('cx', xAt(selected));
    $('cutoffClassicalMarker').setAttribute('cy', yAt(current.classical));
    $('cutoffQuantumMarker').setAttribute('cx', xAt(selected));
    $('cutoffQuantumMarker').setAttribute('cy', yAt(current.quantum));
    $('cutoffValue').textContent = `${selected} nm`;
    $('cutoffSummary').textContent = `At ${T} K and λmin = ${selected} nm: classical total ≈ ${readable(current.classical)} × the full Planck total; quantum total ≈ ${percent(current.quantum)} of it.`;
  }
  cutoffSlider.addEventListener('input', renderCutoff);

  let lastTemperature = Number(temperature.value);
  function updateTemperature() {
    const T = Number(temperature.value);
    mirroredTemperatures.forEach(control => {
      control.value = String(T);
      $(`${control.id}Value`).textContent = `${T} K`;
    });
    if (T !== lastTemperature) resetSamples();
    lastTemperature = T;
    renderQuantum();
    renderConvergence();
    renderRebuiltSpectrum();
    renderCutoff();
  }
  mirroredTemperatures.forEach(control => control.addEventListener('input', () => {
    temperature.value = control.value;
    temperature.dispatchEvent(new Event('input', { bubbles: true }));
  }));
  temperature.addEventListener('input', updateTemperature);

  renderLattice();
  renderSamples();
  updateTemperature();
})();
