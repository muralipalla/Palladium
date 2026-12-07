(() => {
  const { createOrbit, stateAtTime, sweptSector, orbitClock, fitPowerLaw } = keplerModel;
  const { drawOrbit, drawPeriod } = keplerPlot;

  const daysPerYear = 365.25;
  const screenMillisecondsPerYear = 12000;
  const byId = (id) => document.getElementById(id);
  const picker = document.querySelector('.law-picker');
  const panel = byId('law-panel');
  const canvas = byId('orbit-plot');
  const context = canvas.getContext('2d');
  const chartCanvas = byId('period-chart');
  const chartContext = chartCanvas.getContext('2d');
  const eccentricity = byId('eccentricity');
  const timeWindow = byId('time-window');
  const orbitTime = byId('orbit-time');
  const sectorStartA = byId('sector-a-start');
  const sectorStartB = byId('sector-b-start');
  const axisSize = byId('axis-size');
  const periodEccentricity = byId('period-eccentricity');
  const orbitRate = byId('orbit-rate');
  const prediction = byId('trial-prediction');
  const record = byId('record-trial');
  const run = byId('run-experiment');
  const plotAxes = byId('period-axes');
  const planetRange = byId('planet-range');
  const planetChoice = byId('planet-choice');
  const analysisData = byId('fit-data');
  const showFit = byId('show-fit');
  const downloadTrials = byId('download-trials');
  const play = byId('play-orbit');
  const readingLabels = [...byId('readings').querySelectorAll('dt')];
  const readingValues = [...byId('readings').querySelectorAll('dd')];

  // NASA/JPL: J2000 estimates for a (Earth–Moon barycenter for Earth), and sidereal periods.
  const planets = [
    { name: 'Mercury', a: 0.38709927, period: 0.2408467 },
    { name: 'Venus', a: 0.72333566, period: 0.61519726 },
    { name: 'Earth', a: 1.00000261, period: 1.0000174 },
    { name: 'Mars', a: 1.52371034, period: 1.8808476 },
    { name: 'Jupiter', a: 5.202887, period: 11.862615 },
    { name: 'Saturn', a: 9.53667594, period: 29.447498 },
    { name: 'Uranus', a: 19.18916464, period: 84.016846 },
    { name: 'Neptune', a: 30.06992276, period: 164.79132 },
  ];

  const laws = {
    shape: {
      title: 'Orbit geometry',
      type: 'Schematic · orbital plane',
      description: 'An orbital ellipse with the Sun and second focus on its long axis. Lines connect the moving planet to the foci. The line below the ellipse marks the semi-major axis, fixed at one astronomical unit.',
      readings: ['Distance to Sun', 'Distance to second focus', 'Sum of distances'],
    },
    area: {
      title: 'Equal-time sectors',
      type: 'Schematic · orbital plane',
      description: 'Two shaded sectors start at the points marked A and B. Their areas are equal because both sweeps last the same amount of time. Dots along the orbit mark successive positions one twelfth of a year apart.',
      readings: ['Sector A area', 'Sector B area', 'Planet speed'],
    },
    period: {
      title: 'Time an orbit',
      type: 'Simulation · orbit drawn to fit',
      description: 'The animated planet follows an ellipse about a fixed Sun. The start and finish marker is at perihelion. The displayed clock continues to count through successive laps.',
      readings: ['Elapsed days', 'Elapsed model months', 'Elapsed years'],
    },
  };

  let activeLaw = 'shape';
  let orbit = createOrbit(1, eccentricity.valueAsNumber);
  let phase = orbitTime.valueAsNumber / 1000;
  let sectors;
  let orbitSize;
  let chartSize;
  let animationFrame = null;
  let previousTime;
  let experimentOrbit = createOrbit(axisSize.valueAsNumber / 2, periodEccentricity.valueAsNumber);
  let elapsedYears = 0;
  let clock = orbitClock(experimentOrbit, elapsedYears);
  let recordedLap = 0;
  let nextTrial = 1;
  let fit = null;
  const trials = [];

  function setReadings(values) {
    values.forEach((value, index) => {
      if (readingValues[index].textContent !== value) readingValues[index].textContent = value;
    });
  }

  function render() {
    if (activeLaw === 'period') {
      setReadings([(elapsedYears * daysPerYear).toFixed(1), (elapsedYears * 12).toFixed(2), elapsedYears.toFixed(3)]);
      if (orbitSize) drawOrbit(context, ...orbitSize, experimentOrbit, stateAtTime(experimentOrbit, clock.phase), null, true);
      return;
    }

    const planet = stateAtTime(orbit, phase);
    const dayText = `${Math.round(phase * daysPerYear)} days`;
    orbitTime.value = Math.round(phase * 1000);
    if (orbitTime.getAttribute('aria-valuetext') !== dayText) {
      orbitTime.setAttribute('aria-valuetext', dayText);
      byId('time-value').textContent = dayText;
    }
    if (activeLaw === 'area') {
      setReadings([
        `${sectors.a.area.toFixed(3)} AU²`,
        `${sectors.b.area.toFixed(3)} AU²`,
        `${planet.speed.toFixed(2)} AU/yr`,
      ]);
    } else {
      const secondDistance = Math.hypot(planet.x + orbit.c, planet.y);
      setReadings([
        `${planet.distance.toFixed(3)} AU`,
        `${secondDistance.toFixed(3)} AU`,
        `${(planet.distance + secondDistance).toFixed(3)} AU`,
      ]);
    }
    if (orbitSize) drawOrbit(context, ...orbitSize, orbit, planet, activeLaw === 'area' ? sectors : null);
  }

  function updateOrbit() {
    orbit = createOrbit(1, eccentricity.valueAsNumber);
    byId('eccentricity-value').textContent = orbit.e.toFixed(2);

    const isCircle = orbit.e === 0;
    byId('orbit-time-label').textContent = isCircle ? 'Time since orbit start' : 'Time since perihelion';
    const observation = byId('observation');
    if (activeLaw === 'shape') {
      observation.textContent = isCircle
        ? 'Both foci and the center coincide. The planet stays 1 AU from the Sun.'
        : 'Move the planet and watch the two distances change while their sum stays at 2 AU.';
    } else if (activeLaw === 'area') {
      const startA = sectorStartA.valueAsNumber;
      const startB = sectorStartB.valueAsNumber;
      const duration = timeWindow.valueAsNumber;
      sectors = {
        a: sweptSector(orbit, startA / 100, duration / 100),
        b: sweptSector(orbit, startB / 100, duration / 100),
      };
      byId('sector-a-value').textContent = `${startA}%`;
      byId('sector-b-value').textContent = `${startB}%`;
      byId('window-value').textContent = `${duration}% of year`;
      sectorStartA.setAttribute('aria-valuetext', `${startA} percent of orbital time`);
      sectorStartB.setAttribute('aria-valuetext', `${startB} percent of orbital time`);
      timeWindow.setAttribute('aria-valuetext', `${duration} percent of a year`);

      const gap = Math.abs(startA - startB);
      if (gap === 0) {
        observation.textContent = 'Both sectors start at the same point and cover the same region.';
      } else if (Math.min(gap, 100 - gap) < duration) {
        observation.textContent = 'The shaded sectors overlap. Each still sweeps out the same area.';
      } else {
        observation.textContent = isCircle
          ? 'In a circle the planet’s speed is constant, and the two sectors have the same shape.'
          : 'Move either start and compare the readouts. Both sectors keep the same area.';
      }
    }
    render();
  }

  function drawAnalysis() {
    if (!chartSize || activeLaw !== 'period') return;
    const showPlanets = analysisData.value === 'planets';
    drawPeriod(chartContext, ...chartSize, {
      semiMajorAxis: showPlanets ? null : experimentOrbit.a,
      mode: plotAxes.value,
      inner: !showPlanets || planetRange.value === 'inner',
      planets: showPlanets ? planets : [],
      selectedPlanet: planetChoice.value,
      trials: showPlanets ? [] : trials,
      fit,
    });
  }

  function updateAnalysis() {
    const showPlanets = analysisData.value === 'planets';
    const selected = showPlanets ? planets.find(planet => planet.name === planetChoice.value) : null;
    const fitPoints = showPlanets ? planets : trials;
    fit = showFit.checked ? fitPowerLaw(fitPoints) : null;
    const visibleData = showPlanets
      ? (planetRange.value === 'inner' ? 'Four inner planets are shown.' : 'All eight planets are shown.')
      : 'The current model orbit is shown as a circle. Recorded trials are shown as squares.';
    const descriptions = {
      linear: 'Orbital period against semi-major axis.',
      log: 'Log base 10 of period in years against log base 10 of semi-major axis in AU.',
    };
    const fitDescription = plotAxes.value === 'log'
      ? ' The slope of the best-fit line gives the power-law exponent. The Kepler reference line is also shown.'
      : ' The best-fit curve and the Kepler reference curve are shown.';
    byId('period-chart-desc').textContent = `${descriptions[plotAxes.value]} ${visibleData}${fit ? fitDescription : ''}`;
    byId('period-data-caption').textContent = showPlanets ? 'NASA/JPL Solar System data' : 'Custom orbit data';
    byId('custom-model-key').hidden = showPlanets;
    byId('trial-series-key').hidden = showPlanets;
    byId('planet-series-key').hidden = !showPlanets;
    byId('planet-graph-controls').hidden = !showPlanets;
    byId('planet-data').hidden = activeLaw !== 'period' || !showPlanets;
    const selectedReading = byId('planet-reading');
    selectedReading.hidden = !selected;
    selectedReading.textContent = selected
      ? `${selected.name} · ${selected.a.toFixed(4)} AU · ${selected.period.toFixed(3)} yr`
      : '';
    byId('kepler-model-key').hidden = !fit;
    byId('fit-key').hidden = !fit;
    byId('fit-result').hidden = !showFit.checked;
    byId('fitted-equation').hidden = !fit;
    byId('fit-parameters').hidden = !fit;
    byId('fit-prediction').hidden = !fit || showPlanets;
    if (showFit.checked) {
      byId('fit-message').textContent = fit
        ? `Fit to ${fitPoints.length} ${showPlanets ? 'NASA/JPL planets' : 'recorded trials'}`
        : 'Record measurements at two or more distinct orbit sizes to fit a power law.';
    }
    if (fit) {
      byId('fit-exponent').textContent = byId('fit-equation-n').textContent = fit.exponent.toFixed(5);
      byId('fit-coefficient').textContent = byId('fit-equation-c').textContent = fit.coefficient.toFixed(5);
      byId('fit-intercept').textContent = (Math.abs(fit.intercept) < 0.000005 ? 0 : fit.intercept).toFixed(5);
      byId('fit-r-squared').textContent = fit.rSquared?.toFixed(9) ?? 'Undefined';
      const predicted = fit.coefficient * experimentOrbit.a ** fit.exponent;
      byId('fit-prediction').textContent = `Fit predicts ${predicted.toFixed(3)} yr at the current a = ${experimentOrbit.a.toFixed(1)} AU.`;
    }
    drawAnalysis();
  }

  function updateMeasurement() {
    record.disabled = clock.laps === recordedLap;
    const measured = clock.measured;
    const trialStatus = byId('trial-status');
    const status = measured === null ? 'Run a full orbit to measure its period.'
      : `Lap ${clock.laps} · ${measured.toFixed(3)} yr · ${(measured * 12).toFixed(2)} months · ${(measured * daysPerYear).toFixed(1)} days`;
    if (trialStatus.textContent !== status) trialStatus.textContent = status;
  }

  function resetExperiment() {
    experimentOrbit = createOrbit(axisSize.valueAsNumber / 2, periodEccentricity.valueAsNumber);
    elapsedYears = 0;
    clock = orbitClock(experimentOrbit, elapsedYears);
    recordedLap = 0;
    previousTime = undefined;
    byId('trial-feedback').textContent = '';
    const majorAxisText = `${axisSize.valueAsNumber.toFixed(1)} AU`;
    byId('axis-value').textContent = majorAxisText;
    axisSize.setAttribute('aria-valuetext', majorAxisText);
    byId('semi-axis-value').textContent = `Semi-major axis a = ${experimentOrbit.a.toFixed(1)} AU`;
    byId('period-eccentricity-value').textContent = experimentOrbit.e.toFixed(2);
    if (animationFrame === null) run.textContent = 'Run orbit';
    updateMeasurement();
    render();
    updateAnalysis();
  }

  function updateTrials() {
    const rows = byId('trial-rows');
    rows.replaceChildren();
    for (const trial of trials) {
      const row = rows.insertRow();
      const index = document.createElement('th');
      index.scope = 'row';
      index.textContent = trial.id;
      row.append(index);
      const guess = trial.prediction === null ? '—' : Number(trial.prediction.toPrecision(5));
      for (const value of [trial.a.toFixed(1), trial.e.toFixed(2), guess, trial.period.toFixed(3)]) {
        row.insertCell().textContent = value;
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.dataset.trial = trial.id;
      remove.setAttribute('aria-label', `Remove trial ${trial.id}`);
      row.insertCell().append(remove);
    }
    byId('trials-empty').hidden = trials.length > 0;
    byId('trial-table-wrap').hidden = trials.length === 0;
    downloadTrials.disabled = trials.length === 0;
    updateAnalysis();
  }

  function exportTrials() {
    if (trials.length === 0) return;
    const header = 'trial,major_axis_au,semi_major_axis_au,eccentricity,predicted_period_years,measured_period_years';
    const rows = trials.map(trial => [
      trial.id, (2 * trial.a).toFixed(1), trial.a.toFixed(1), trial.e.toFixed(2),
      trial.prediction ?? '', trial.period,
    ].join(','));
    const csv = [header, ...rows].join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kepler-orbital-trials.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function pause() {
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
    previousTime = undefined;
    play.textContent = 'Play orbit';
    run.textContent = elapsedYears > 0 ? 'Resume orbit' : 'Run orbit';
  }

  function animate(now) {
    if (previousTime !== undefined) {
      if (activeLaw === 'period') {
        elapsedYears += (now - previousTime) * Number(orbitRate.value) / 1000;
        clock = orbitClock(experimentOrbit, elapsedYears);
        updateMeasurement();
      } else {
        phase = (phase + (now - previousTime) / screenMillisecondsPerYear) % 1;
      }
      render();
    }
    previousTime = now;
    animationFrame = requestAnimationFrame(animate);
  }

  function selectLaw(law) {
    if (law !== activeLaw && (law === 'period' || activeLaw === 'period')) pause();
    activeLaw = law;
    const selectedTab = `tab-${law}`;
    for (const name of Object.keys(laws)) {
      const tab = byId(`tab-${name}`);
      const selected = name === law;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      byId(`copy-${name}`).hidden = !selected;
      byId(`legend-${name}`).hidden = !selected;
    }
    panel.setAttribute('aria-labelledby', selectedTab);
    byId('graph-title').textContent = laws[law].title;
    byId('graph-type').textContent = laws[law].type;
    byId('graph-description').textContent = laws[law].description;
    byId('sector-controls').hidden = law !== 'area';
    byId('orbit-controls').hidden = law === 'period';
    byId('period-controls').hidden = law !== 'period';
    byId('period-study').hidden = law !== 'period';
    if (law !== 'period') byId('planet-data').hidden = true;
    laws[law].readings.forEach((text, index) => { readingLabels[index].textContent = text; });
    if (law === 'period') {
      byId('observation').textContent = 'The clock keeps running after each lap.';
      updateAnalysis();
      render();
    } else {
      updateOrbit();
    }
  }

  function togglePlayback() {
    if (animationFrame !== null) {
      pause();
      return;
    }
    const button = activeLaw === 'period' ? run : play;
    button.textContent = 'Pause orbit';
    animationFrame = requestAnimationFrame(animate);
  }

  function observeCanvas(target, drawingContext, onResize) {
    new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      target.width = Math.round(width * ratio);
      target.height = Math.round(height * ratio);
      drawingContext.setTransform(target.width / width, 0, 0, target.height / height, 0, 0);
      onResize([width, height]);
    }).observe(target);
  }

  if (context && chartContext) {
    for (const planet of planets) {
      planetChoice.add(new Option(planet.name, planet.name));
      const row = byId('planet-data-rows').insertRow();
      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = planet.name;
      row.append(name);
      row.insertCell().textContent = planet.a.toFixed(4);
      row.insertCell().textContent = planet.period.toFixed(3);
    }
    const names = Object.keys(laws);
    names.forEach((name) => byId(`tab-${name}`).addEventListener('click', () => selectLaw(name)));
    picker.addEventListener('keydown', (event) => {
      const index = names.indexOf(activeLaw);
      const directions = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: names.length - 1 };
      if (!Object.hasOwn(directions, event.key)) return;
      const selected = names[(directions[event.key] + names.length) % names.length];
      event.preventDefault();
      selectLaw(selected);
      byId(`tab-${selected}`).focus();
    });

    eccentricity.addEventListener('input', updateOrbit);
    timeWindow.addEventListener('input', updateOrbit);
    sectorStartA.addEventListener('input', updateOrbit);
    sectorStartB.addEventListener('input', updateOrbit);
    orbitTime.addEventListener('input', () => {
      pause();
      phase = orbitTime.valueAsNumber / 1000;
      render();
    });
    axisSize.addEventListener('input', resetExperiment);
    periodEccentricity.addEventListener('input', resetExperiment);
    orbitRate.addEventListener('change', () => { previousTime = undefined; });
    run.addEventListener('click', togglePlayback);
    byId('reset-experiment').addEventListener('click', resetExperiment);
    record.addEventListener('click', () => {
      if (!prediction.reportValidity() || clock.laps === recordedLap) return;
      trials.push({
        id: nextTrial++, a: experimentOrbit.a, e: experimentOrbit.e,
        prediction: prediction.value === '' ? null : prediction.valueAsNumber,
        period: clock.measured,
      });
      recordedLap = clock.laps;
      updateMeasurement();
      updateTrials();
      byId('trial-feedback').textContent = `Trial ${nextTrial - 1} recorded.`;
    });
    byId('trial-rows').addEventListener('click', (event) => {
      const button = event.target.closest('[data-trial]');
      if (!button) return;
      const index = trials.findIndex(trial => trial.id === Number(button.dataset.trial));
      trials.splice(index, 1);
      updateTrials();
      const remaining = byId('trial-rows').querySelectorAll('button');
      (remaining[Math.min(index, remaining.length - 1)] ?? run).focus();
    });
    plotAxes.addEventListener('change', updateAnalysis);
    downloadTrials.addEventListener('click', exportTrials);
    analysisData.addEventListener('change', updateAnalysis);
    showFit.addEventListener('change', updateAnalysis);
    planetRange.addEventListener('change', () => {
      const selected = planets.find(planet => planet.name === planetChoice.value);
      if (planetRange.value === 'inner' && selected?.a > 4) planetChoice.value = '';
      updateAnalysis();
    });
    planetChoice.addEventListener('change', () => {
      const selected = planets.find(planet => planet.name === planetChoice.value);
      if (selected?.a > 4) planetRange.value = 'all';
      updateAnalysis();
    });
    play.addEventListener('click', togglePlayback);
    byId('restart-orbit').addEventListener('click', () => {
      phase = 0;
      previousTime = undefined;
      render();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

    selectLaw('shape');
    picker.hidden = false;
    panel.hidden = false;
    observeCanvas(canvas, context, (size) => {
      orbitSize = size;
      render();
      byId('graphics-unavailable').hidden = true;
    });
    observeCanvas(chartCanvas, chartContext, (size) => {
      chartSize = size;
      drawAnalysis();
    });
  }
})();
