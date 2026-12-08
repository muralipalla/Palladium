(() => {
  const { step, radiansPerDegree, makeModel, startRun, advance } = pendulumModel;
  const { drawSwing, drawTrace } = pendulumPlot;
  const get = (id) => document.getElementById(id);
  const swingCanvas = get('swing');
  const traceCanvas = get('trace');
  const swingContext = swingCanvas.getContext('2d');
  const traceContext = traceCanvas.getContext('2d');
  if (!swingContext || !traceContext) return;

  const length = get('string-length');
  const radius = get('bob-radius');
  const mass = get('bob-mass');
  const amplitude = get('amplitude');
  const gravity = get('gravity');
  const preset = get('gravity-preset');
  const airResistance = get('air-resistance');
  const overlay = get('linear-overlay');
  const playback = get('rate');
  const release = get('run');
  const record = get('record');
  const download = get('download');
  const table = get('trial-rows');
  const feedback = get('measurement-feedback');
  const recordFeedback = get('record-feedback');
  const elapsed = get('elapsed');
  const measured = get('measured');
  const ideal = get('ideal');
  const cycles = get('cycles');
  const angle = get('angle-readout');

  let model;
  let run;
  let history;
  let span;
  let sampleAt;
  let frame = null;
  let previousFrame;
  let remainder = 0;
  let recordedCycle = 0;
  let swingSize;
  let traceSize;
  let trialNumber = 1;
  const trials = [];

  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function render() {
    setText(elapsed, `${run.time.toFixed(2)} s`);
    setText(angle, `${(run.angle / radiansPerDegree).toFixed(1)}°`);
    if (swingSize) drawSwing(swingContext, ...swingSize, model, run, overlay.checked);
    if (traceSize) drawTrace(traceContext, ...traceSize, model, run, history, span, overlay.checked);
  }

  function showMeasurement() {
    cycles.textContent = run.cycles;
    measured.textContent = run.period === null ? '—' : `${run.period.toFixed(4)} s`;
    record.disabled = run.cycles === recordedCycle;
    if (run.period === null) {
      feedback.textContent = 'Return to the starting side to complete the first swing.';
      return;
    }
    const difference = 100 * (run.period / model.smallAnglePeriod - 1);
    const signed = `${difference >= 0 ? '+' : '−'}${Math.abs(difference).toFixed(2)}`;
    feedback.textContent = `Swing ${run.cycles} measured. Period difference from the small-angle formula: ${signed}%.`;
  }

  function pause() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousFrame = undefined;
    release.textContent = run?.time > 0 ? 'Resume swing' : 'Release pendulum';
  }

  function resetRun() {
    pause();
    model = makeModel({
      stringLength: length.valueAsNumber,
      radius: radius.valueAsNumber / 100,
      mass: mass.valueAsNumber,
      releaseAngle: amplitude.valueAsNumber,
      gravity: gravity.valueAsNumber,
      airResistance: airResistance.valueAsNumber,
    });
    run = startRun(model);
    release.textContent = 'Release pendulum';
    history = [{ time: 0, angle: run.angle }];
    sampleAt = 1 / 40;
    span = Math.max(4, Math.ceil(model.smallAnglePeriod * 1.5) * 2);
    remainder = 0;
    recordedCycle = 0;

    const dragLevel = model.airResistance.toFixed(1);
    const values = [
      [length, 'length-value', `${model.stringLength.toFixed(2)} m`, `${model.stringLength.toFixed(2)} meters`],
      [radius, 'radius-value', `${radius.valueAsNumber.toFixed(1)} cm`, `${radius.valueAsNumber.toFixed(1)} centimeters`],
      [mass, 'mass-value', `${model.mass.toFixed(2)} kg`, `${model.mass.toFixed(2)} kilograms`],
      [amplitude, 'amplitude-value', `${model.releaseAngle}°`, `${model.releaseAngle} degrees`],
      [gravity, 'gravity-value', `${model.gravity.toFixed(2)} m/s²`, `${model.gravity.toFixed(2)} meters per second squared`],
      [airResistance, 'air-resistance-value', `${dragLevel}×`, model.airResistance === 0 ? 'Vacuum' : `${dragLevel} times Earth-air drag`],
    ];
    for (const [input, id, visibleValue, spokenValue] of values) {
      get(id).textContent = visibleValue;
      input.setAttribute('aria-valuetext', spokenValue);
    }
    get('effective-length').textContent = `Pivot to sphere center: ${model.length.toFixed(3)} m`;
    get('weight-value').textContent = `Weight at selected gravity: ${model.weight.toFixed(3)} N`;
    ideal.textContent = `${model.smallAnglePeriod.toFixed(4)} s`;
    recordFeedback.textContent = '';
    showMeasurement();
    render();
  }

  function animate(now) {
    if (previousFrame !== undefined) {
      remainder += Math.min((now - previousFrame) / 1000, 0.25) * Number(playback.value);
      const before = run.cycles;
      while (remainder >= step) {
        advance(model, run);
        if (run.time >= sampleAt) {
          history.push({ time: run.time, angle: run.angle });
          sampleAt += 1 / 40;
        }
        remainder -= step;
      }
      while (history.length > 2 && history[1].time < run.time - span) history.shift();
      if (run.cycles !== before) showMeasurement();
      render();
    }
    previousFrame = now;
    frame = requestAnimationFrame(animate);
  }

  function showTrials() {
    table.replaceChildren();
    for (const trial of trials) {
      const row = table.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = trial.id;
      row.append(heading);
      const conditions = trial.model;
      for (const value of [trial.period.toFixed(4), conditions.smallAnglePeriod.toFixed(4), conditions.stringLength.toFixed(2),
        (conditions.radius * 100).toFixed(1), conditions.mass.toFixed(2), conditions.weight.toFixed(3), conditions.releaseAngle,
        conditions.gravity.toFixed(2), `${conditions.airResistance.toFixed(1)}×`, trial.cycle]) {
        row.insertCell().textContent = value;
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.trial = trial.id;
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove trial ${trial.id}`);
      row.insertCell().append(remove);
    }
    get('trial-table').hidden = trials.length === 0;
    get('trial-empty').hidden = trials.length > 0;
    download.disabled = trials.length === 0;
  }

  function exportTrials() {
    if (!trials.length) return;
    const header = 'trial,cycle,string_length_m,sphere_radius_m,pivot_to_center_m,mass_kg,weight_N,release_angle_deg,gravity_m_s2,air_resistance,measured_period_s,small_angle_period_s,air_resistance_multiplier';
    const rows = trials.map(({ id, cycle, model, period }) => [id, cycle, model.stringLength.toFixed(2), model.radius.toFixed(3),
      model.length.toFixed(3), model.mass.toFixed(2), model.weight.toFixed(4), model.releaseAngle, model.gravity.toFixed(2),
      model.airResistance > 0 ? 'on' : 'off', period.toFixed(7), model.smallAnglePeriod.toFixed(7), model.airResistance.toFixed(1)].join(','));
    const blob = new Blob([[header, ...rows].join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pendulum-trials.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resizeCanvas(canvas, context, updateSize) {
    new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      updateSize([width, height]);
      render();
    }).observe(canvas);
  }

  for (const control of [length, radius, mass, amplitude, airResistance]) control.addEventListener('input', resetRun);
  gravity.addEventListener('input', () => {
    const match = [...preset.options].find(option => Number(option.value) === gravity.valueAsNumber);
    preset.value = match?.value ?? 'custom';
    resetRun();
  });
  preset.addEventListener('change', () => {
    if (preset.value === 'custom') return;
    gravity.value = preset.value;
    resetRun();
  });
  overlay.addEventListener('change', () => {
    get('linear-key').hidden = !overlay.checked;
    render();
  });
  playback.addEventListener('change', () => { previousFrame = undefined; });
  release.addEventListener('click', () => {
    if (frame !== null) {
      pause();
      return;
    }
    release.textContent = 'Pause swing';
    frame = requestAnimationFrame(animate);
  });
  get('reset').addEventListener('click', resetRun);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  record.addEventListener('click', () => {
    if (run.cycles === recordedCycle) return;
    const id = trialNumber++;
    trials.push({ id, model, cycle: run.cycles, period: run.period });
    recordedCycle = run.cycles;
    record.disabled = true;
    showTrials();
    recordFeedback.textContent = `Trial ${id} recorded.`;
  });
  table.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-trial]');
    if (!button) return;
    const index = trials.findIndex(trial => trial.id === Number(button.dataset.trial));
    trials.splice(index, 1);
    showTrials();
    const remaining = table.querySelectorAll('button');
    (remaining[Math.min(index, remaining.length - 1)] ?? release).focus();
  });
  download.addEventListener('click', exportTrials);

  resetRun();
  get('experiment').hidden = false;
  get('unavailable').hidden = true;
  resizeCanvas(swingCanvas, swingContext, size => { swingSize = size; });
  resizeCanvas(traceCanvas, traceContext, size => { traceSize = size; });
})();
