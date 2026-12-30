// Volumes are measured in mL. Round each instrument movement to its
// 0.01 mL resolution, but retain the unrounded mean for the calculation.
(function (chem) {
  "use strict";
  const round = ml => Math.round(ml * 100) / 100;
  const capacity = 50;
  const epsilon = 1e-9;

  function fresh(initial = 0) {
    return { initial, reading: initial, added: 0, refills: 0, step: 0, prepared: "empty", saved: false };
  }

  function dispense(t, requested) {
    if (t.prepared !== "ready" || t.saved || t.reading >= capacity || !(requested > 0)) return 0;
    const previous = t.reading;
    t.reading = round(Math.min(capacity, previous + requested));
    t.step = round(t.reading - previous);
    t.added = delivered(t, t.reading);
    return t.step;
  }

  function refill(t) {
    if (t.reading !== capacity || t.saved) return false;
    t.reading = 0;
    t.refills++;
    return true;
  }

  function delivered(t, reading) {
    return round(t.refills * capacity + reading - t.initial);
  }

  function record(t, config, reading, rough) {
    if (t.saved || t.prepared !== "ready" || !chem.compatible(config.unknown, config.titrant)
        || !t.added || !Number.isFinite(reading) || reading < 0 || reading > capacity
        || Math.abs(t.reading - reading) > .05 + epsilon || delivered(t, reading) <= 0) return null;
    const obs = chem.observation(config, t.added, t.step);
    t.saved = true;
    return { initial: t.initial, final: reading, refills: t.refills, rough,
      titre: delivered(t, reading), added: t.added, status: obs.status, label: obs.label,
      fine: t.step <= .05, reached: obs.reached };
  }

  function pair(rows) {
    if (rows.length !== 2 || rows[0] === rows[1] || rows.some(r => r.rough || !(r.titre > 0))) return null;
    const spread = round(Math.abs(rows[0].titre - rows[1].titre));
    return { spread, concordant: spread <= .1, mean: (rows[0].titre + rows[1].titre) / 2 };
  }

  function evaluate(config, rows, factor, answer) {
    const result = pair(rows);
    if (!result?.concordant || !Number.isFinite(answer) || answer <= 0) return null;
    const expected = chem.concentration(config, result.mean);
    if (expected === null) return null;
    const ratio = chem.reagents[config.titrant].n / chem.unknownFactor(config);
    // Grade the student's arithmetic using their recorded readings. For the
    // next question both learner and checker use the displayed 4 d.p. result.
    const measured = Number(expected.toFixed(4));
    return { expected, measured, ratio, ratioOK: ratio === factor,
      arithmeticOK: Math.abs(answer - expected) <= .00005 + epsilon,
      error: Math.abs(measured - config.unknownM) / config.unknownM * 100 };
  }

  function marks(config, rows, calc, percent, titrantCorrect) {
    const info = chem.transition(config);
    const selection = Number(titrantCorrect) + Number(info.suitable);
    const endpoints = rows.filter(r => r.reached && r.fine).length;
    const repeatability = Number(pair(rows).concordant) + Number(Math.abs(rows[0].added - rows[1].added) <= .1 + epsilon);
    const calculation = Number(calc.ratioOK) + Number(calc.arithmeticOK);
    const accuracy = Number(Math.abs(percent - calc.error) <= .005 + epsilon) + Number(calc.error <= 2 + epsilon);
    const total = selection + endpoints + repeatability + calculation + accuracy;
    return { selection, endpoints, repeatability, calculation, accuracy, total };
  }

  const api = { fresh, dispense, refill, delivered, record, pair, evaluate, marks };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.TitrationTrial = api;
})(typeof module !== "undefined" && module.exports ? require("./chemistry.js") : globalThis.TitrationChem);
