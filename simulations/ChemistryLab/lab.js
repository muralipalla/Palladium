(function () {
  "use strict";

  const chem = TitrationChem;
  const trial = TitrationTrial;
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const put = (id, value) => { $(id).textContent = value; };
  const tone = (id, text, type = "") => {
    if ($(id).textContent !== text) put(id, text);
    $(id).dataset.tone = type;
  };
  const volume = ml => ml.toFixed(2);
  const concentrations = Array.from({length: 25}, (_, i) => (60 + i * 5) / 1000);
  const randomM = except => {
    const choices = concentrations.filter(m => m !== except);
    return choices[Math.floor(Math.random() * choices.length)];
  };
  const apparatus = TitrationApparatus.create($("apparatus"));
  const plot = TitrationCurve.create($("chartBody"));
  const mobile = matchMedia("(max-width: 735px)");
  const wide = matchMedia("(min-width: 1121px)");
  const chartPanel = document.querySelector(".chart");
  const analysis = document.querySelector(".analysis");
  const station = document.querySelector(".station");
  const modeButtons = all("[data-mode]");
  const doseButtons = all("[data-add]");
  const flowButtons = all("[data-flow]");
  const inputs = { unknownSelect: "unknown", unknownM: "unknownM", stageSelect: "stage",
    titrantSelect: "titrant", molaritySelect: "titrantM", indicatorSelect: "indicator" };
  const titrants = ["naoh", "koh", "hcl", "hno3", "h2so4"];
  const formula = key => chem.reagents[key]?.formula || "—";
  const stageName = stage => stage === 1 ? "first" : "second";

  let mode = "guided";
  let config = { unknown: "hcl", titrant: "naoh", unknownM: randomM(), titrantM: .1,
    indicator: "bromothymolBlue", stage: 1, sampleMl: 25 };
  let active, rows, selection, info, calculation, grade;
  let flow = "closed", timer = null, pending = null, titrantCorrect = true, pinned = false;
  const isExam = () => mode === "exam";
  const exploring = () => mode === "explore";
  const coaching = () => mode === "guided" || (exploring() && $("guidance").checked);
  const valid = () => !!config.indicator && chem.compatible(config.unknown, config.titrant);
  const selected = () => selection.map(i => rows[i]);
  const summary = () => trial.pair(selected());

  function populate() {
    for (const r of Object.values(chem.reagents)) {
      $("unknownSelect").add(new Option(`${r.formula} · ${r.strength} ${r.type}`, r.id));
    }
    for (const m of concentrations) $("unknownM").add(new Option(m.toFixed(3) + " M", m));
    $("titrantSelect").add(new Option("Choose titrant", ""));
    for (const id of titrants) {
      const r = chem.reagents[id];
      $("titrantSelect").add(new Option(`${r.formula} · ${r.name}`, id));
    }
    $("indicatorSelect").add(new Option("Choose indicator", ""));
    for (const dye of Object.values(chem.indicators)) {
      $("indicatorSelect").add(new Option(dye.name, dye.id));
      const colours = dye.stops.map(([ph]) => chem.appearance(dye.id, ph).color);
      const labels = [...new Set(dye.stops.map(stop => stop[2]))].join(" → ");
      const entry = document.createElement("div");
      entry.innerHTML = `<b>${dye.name}</b><span>pH ${dye.low.toFixed(1)}–${dye.high.toFixed(1)}</span>
        <i style="background:linear-gradient(to right,${colours.join(",")})"></i><small>${labels}</small>`;
      $("ranges").append(entry);
    }
    $("setup").open = !mobile.matches;
  }

  function syncInputs() {
    for (const [id, key] of Object.entries(inputs)) {
      $(id).value = key === "titrantM" ? config[key].toFixed(3) : String(config[key]);
    }
  }

  function confirmChange(action, singleTrial = false) {
    stop();
    if (active.prepared === "empty" && (singleTrial || !rows.length)) return action();
    pending = action;
    put("resetTitle", singleTrial ? "Restart this trial?" : "Start a new experiment?");
    put("resetInfo", singleTrial
      ? "This replaces the flask and resets the burette. Saved readings stay in your notebook."
      : "Changing the experiment clears this flask, its notebook and any marks. Cancel to keep them.");
    $("resetDialog").returnValue = "";
    $("resetDialog").showModal();
  }

  $("resetDialog").addEventListener("close", () => {
    const action = pending;
    pending = null;
    if ($("resetDialog").returnValue === "reset") action?.();
  });

  function recommend(next) {
    next.titrant = isExam() ? "" : chem.reagents[next.unknown].type === "acid" ? "naoh" : "hcl";
    next.indicator = isExam() ? "" : chem.recommendedIndicator(next);
  }

  function resetExperiment(next, freshSelection = true) {
    if (pinned) placeCurve(false);
    config = next;
    if (freshSelection) titrantCorrect = true;
    if (config.titrant && !chem.compatible(config.unknown, config.titrant)) titrantCorrect = false;
    info = valid() ? chem.transition(config) : null;
    rows = [];
    selection = [];
    active = trial.fresh();
    clearCalculation();
    syncInputs();
    renderSetup();
    renderNotebook();
    renderBench();
  }

  function renderSetup() {
    modeButtons.forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    $("knownField").hidden = $("exploreOptions").hidden = !exploring();
    $("stageField").hidden = config.unknown !== "h3po4";
    $("rangesBtn").hidden = isExam() && !calculation;
    $("procedure").hidden = isExam() && !calculation;
    $("newUnknownBtn").querySelector("span").textContent = exploring() ? "Random concentration" : "New unknown";
    const sample = formula(config.unknown);
    const stage = config.unknown === "h3po4" ? ` · ${stageName(config.stage)} stage` : "";
    const dye = chem.indicators[config.indicator]?.name;
    const titrant = formula(config.titrant);
    put("mission", exploring()
      ? `Explore ${config.unknownM.toFixed(3)} M ${sample}${stage} with different titrants and indicators.`
      : `Find the concentration of a 25.00 mL ${sample} sample${stage}.`);
    put("setupBrief", `${sample} · ${config.titrant ? config.titrantM.toFixed(3) + " M " + titrant : "Choose titrant"} · ${dye || "Choose indicator"}`);
    if (!config.titrant) {
      tone("setupMessage", "Choose a standard titrant and an indicator for this sample.");
    } else if (!chem.compatible(config.unknown, config.titrant)) {
      const same = chem.reagents[config.titrant].type === chem.reagents[config.unknown].type;
      tone("setupMessage", same ? "These solutions do not neutralise each other. Choose the opposite type of reagent."
        : "Use a monoprotic standard acid for the ammonia experiment.", "warn");
    } else if (!dye) {
      tone("setupMessage", "Select an indicator before preparing the flask.");
    } else if (coaching()) {
      const note = info.suitable ? info.goal : info.reason;
      const fills = info.equivalenceMl > 50 ? " You will need to refill the burette." : "";
      tone("setupMessage", note + fills, info.suitable ? "" : "warn");
    } else {
      tone("setupMessage", isExam() && !calculation ? "Use the flask colour to judge the endpoint. The pH and graph are hidden during the exam."
        : `${sample} · 25.00 mL with ${config.titrantM.toFixed(3)} M ${titrant}.`);
    }
    if (!valid()) $("setup").open = true;
  }

  modeButtons.forEach(button => button.addEventListener("click", () => {
    if (button.dataset.mode === mode) return;
    confirmChange(() => {
      mode = button.dataset.mode;
      const next = { ...config, unknownM: exploring() ? .1 : randomM(config.unknownM) };
      recommend(next);
      $("digital").checked = !isExam();
      $("predict").checked = $("guidance").checked = $("meter").checked = true;
      $("setup").open = !mobile.matches || isExam() || exploring();
      resetExperiment(next);
    });
  }));
  for (const [id, key] of Object.entries(inputs)) {
    $(id).addEventListener("change", () => {
      const value = typeof config[key] === "number" ? Number($(id).value) : $(id).value;
      if (value === config[key]) return;
      syncInputs();
      confirmChange(() => {
        const next = { ...config, [key]: value };
        if (key === "unknown") {
          next.stage = 1;
          if (!exploring()) next.unknownM = randomM(config.unknownM);
          recommend(next);
        } else if (key === "stage") {
          next.indicator = isExam() ? "" : chem.recommendedIndicator(next);
        }
        resetExperiment(next, key === "unknown" || (!isExam() && key === "titrant"));
      });
    });
  }
  $("newUnknownBtn").addEventListener("click", () => confirmChange(() => {
    const next = { ...config, unknownM: randomM(config.unknownM) };
    if (isExam()) recommend(next);
    resetExperiment(next);
  }));
  for (const id of ["guidance", "meter", "predict", "digital"]) {
    $(id).addEventListener("change", () => {
      stop();
      renderSetup();
      if (id === "guidance") renderNotebook();
      renderBench();
    });
  }

  // A wide screen can keep the flask and graph side by side. Smaller screens
  // switch the instrument view, retaining the controls and colour readout.
  function placeCurve(on) {
    pinned = on;
    $("pinCurve").setAttribute("aria-pressed", on);
    put("pinCurve", on ? (wide.matches ? "Show setup" : "View flask") : (wide.matches ? "Pin curve" : "View curve"));
    $("setup").hidden = on && wide.matches;
    $("apparatus").hidden = on && !wide.matches;
    analysis.classList.toggle("single", on);
    if (!on) analysis.append(chartPanel);
    else if (wide.matches) station.before(chartPanel);
    else $("apparatus").after(chartPanel);
  }
  $("pinCurve").addEventListener("click", () => placeCurve(!pinned));
  wide.addEventListener("change", () => placeCurve(pinned));

  function directions(obs) {
    const t = active;
    const tell = (text, type) => tone("trialMessage", text, type);
    if (!info) return tell("Complete the experiment setup before transferring the sample.", "warn");
    if (t.saved) {
      if (grade) return tell("Practical complete. Review your score below or start a new experiment.", "good");
      if (calculation) return tell("Calculation submitted. Review the curve and complete the percentage error below.");
      if (coaching() && !obs.reached) {
        const why = !info.suitable ? "The indicator is unsuitable." : obs.status === "before"
          ? "The colour change was incomplete." : "You passed the target colour.";
        return tell(`Saved ${volume(rows.at(-1).titre)} mL. ${why} Try another portion.`, "warn");
      }
      return tell(rows.length === 1 ? "Rough reading saved. Repeat with two fresh portions of the same sample."
        : rows.length === 2 ? "First accurate trial saved. Repeat to check your result."
        : "Reading saved. Select two concordant trials in the notebook or repeat the measurement.", "good");
    }
    if (t.added >= 225) return tell("The 250 mL flask is full. Record your reading or restart this trial.", "warn");
    if (t.reading === 50 && !(coaching() && obs.reached)) return tell("The burette is empty. Record now or refill to continue with this flask.", "warn");
    if (!coaching()) {
      return tell(isExam() ? "Record the final reading when you judge the endpoint. Use the same sample for each trial."
        : "Observe the solution and record a reading of your choice.");
    }
    if (t.prepared === "empty") return tell("Pipette 25.00 mL of the sample into the clean conical flask.");
    if (t.prepared === "sample") return tell(`Add ${chem.indicators[config.indicator].name.toLowerCase()} to the flask. Observe the starting colour.`);
    if (!info.suitable) return tell(info.reason, "warn");
    if (obs.reached && t.step > .05) return tell("Target colour reached. Record the reading. For technique marks, finish with 0.05 mL or less.", "good");
    if (obs.reached) return tell(obs.skipped
      ? "This drop crossed the target colour. Record the reading." + (t.step > .01 ? " Try a finer step next time." : "")
      : "The target colour persists after mixing. Stop and record your reading.", "good");
    if (obs.status === "past") return tell("You passed the endpoint. Use this as a rough estimate or restart with a fresh portion.", "bad");
    if (info.endpointMl - t.added <= 1) return tell("Close the stopcock. Use 0.05 mL drops, then 0.01 mL for the final change.", "warn");
    if (info.endpointMl - t.added <= 5) return tell("Use smaller additions now. Watch the colour after each dose.");
    tell(rows.length ? `Rough titre ${volume(rows[0].titre)} mL. Slow down before the colour changes.`
      : "Start with larger additions. Switch to small drops as you approach the colour change.");
  }

  function renderBench() {
    const t = active, ready = t.prepared === "ready", digital = $("digital").checked;
    const canDose = ready && !t.saved && t.reading < 50 && t.added < 225;
    const obs = info && chem.observation(config, t.added, t.step, info);
    const colour = ready ? obs.color : "#ffffff";
    const label = ready ? obs.label : t.prepared === "empty" ? "Empty flask" : "Colourless sample";
    const reveal = !!calculation || (exploring() && $("predict").checked);
    const phVisible = (!isExam() || !!calculation) && (!exploring() || $("meter").checked);
    const number = ml => `${volume(ml)} <small>mL</small>`;
    put("trialName", !rows.length || (t.saved && rows.length === 1)
      ? "Rough trial" : `Trial ${rows.length - Number(t.saved)}`);
    $("startReading").innerHTML = number(t.initial);
    $("volumeReadout").innerHTML = digital || t.saved ? number(t.reading) : "—";
    $("totalReading").innerHTML = digital || t.saved ? number(t.added) : "—";
    put("phReadout", phVisible && t.prepared !== "empty" ? obs.ph.toFixed(2) : "—");
    put("colourReadout", label);
    $("swatch").style.background = t.prepared === "empty" ? "transparent" : colour;
    put("refillCount", t.refills ? `${t.refills} refill${t.refills > 1 ? "s" : ""}` : "");
    apparatus.update({ reading: t.reading, addedMl: t.added, sampleMl: config.sampleMl,
      color: colour, label, titrant: formula(config.titrant), unknown: formula(config.unknown),
      indicator: chem.indicators[config.indicator]?.name || "—", prepared: t.prepared, flow });
    $("pipetteBtn").disabled = !info || t.prepared !== "empty";
    $("indicatorBtn").disabled = t.prepared !== "sample";
    $("pipetteBtn").className = t.prepared !== "empty" ? "done" : "primary";
    $("indicatorBtn").className = ready ? "done" : t.prepared === "sample" ? "primary" : "";
    put("pipetteBtn", t.prepared === "empty" ? "Pipette 25 mL" : "✓ 25.00 mL");
    put("indicatorBtn", ready ? "✓ Indicator" : "Add indicator");
    put("flowState", flow === "closed" ? "Closed" : flow === "slow" ? "0.10 mL/s" : "2.00 mL/s");
    flowButtons.forEach(b => { b.disabled = !canDose; b.setAttribute("aria-pressed", flow === b.dataset.flow); });
    doseButtons.forEach(b => {
      b.disabled = !canDose || Number(b.dataset.add) > Math.min(50 - t.reading, 225 - t.added) + 1e-8;
      b.setAttribute("aria-label", "Add " + b.dataset.add + " mL");
    });
    $("stopFlow").disabled = flow === "closed";
    $("refillBtn").hidden = t.reading < 50 || t.saved;
    $("resetTrialBtn").disabled = t.saved || t.prepared === "empty";
    $("recordEndpointBtn").hidden = t.saved;
    $("recordEndpointBtn").disabled = !t.added;
    $("nextTrialBtn").hidden = !t.saved || !!calculation;
    $("jump").hidden = !t.saved;
    directions(obs);
    $("predictField").hidden = !exploring() || !phVisible || !info || !!calculation;
    const graphVisible = !!info && phVisible && (digital || t.saved || !!calculation) && (t.prepared !== "empty" || exploring());
    if (pinned && !graphVisible) placeCurve(false);
    $("pinCurve").hidden = !graphVisible;
    $("lockedChart").hidden = graphVisible;
    if (!graphVisible) put("lockedChart", isExam() && !calculation
      ? "The graph and pH readings will appear after you submit your concentration."
      : !info ? "Choose a titrant and an indicator to view the graph."
      : !phVisible ? "Turn on Show pH to view the graph."
      : t.prepared === "empty" ? "Transfer the sample to see the starting pH. As you add titrant, the graph will trace the change."
      : "Record your reading or turn on digital readings to view the graph.");
    plot.update({ config, ml: t.added, observed: t.saved ? t.added : null,
      reveal, showFuture: reveal, visible: graphVisible });
  }

  function stop(redraw = true) {
    if (flow === "closed") return;
    clearInterval(timer);
    flow = "closed";
    if (redraw) renderBench();
  }

  function add(ml) {
    const amount = trial.dispense(active, Math.min(ml, 225 - active.added));
    if (!amount) return stop();
    if (active.reading === 50 || active.added >= 225) stop(false);
    renderBench();
    apparatus.pour({ ml: amount,
      transientColor: chem.appearance(config.indicator, info.direction === "rising" ? 12 : 2).color,
      finalColor: chem.appearance(config.indicator, chem.pH(config, active.added)).color });
  }

  function openFlow(speed) {
    if (active.saved || active.prepared !== "ready" || active.reading >= 50 || active.added >= 225) return;
    if (flow === speed) return stop();
    stop(false);
    flow = speed;
    renderBench();
    timer = setInterval(() => add(speed === "fast" ? .2 : .05), speed === "fast" ? 100 : 500);
  }

  $("pipetteBtn").addEventListener("click", () => {
    if (!info || active.prepared !== "empty") return;
    if (mobile.matches) $("setup").open = false;
    active.prepared = "sample";
    renderBench();
  });
  $("indicatorBtn").addEventListener("click", () => {
    if (active.prepared !== "sample") return;
    active.prepared = "ready";
    renderBench();
  });
  doseButtons.forEach(b => b.addEventListener("click", () => { stop(false); add(Number(b.dataset.add)); }));
  flowButtons.forEach(b => b.addEventListener("click", () => openFlow(b.dataset.flow)));
  $("stopFlow").addEventListener("click", () => stop());
  $("apparatus").addEventListener("tapstopcock", () => flow === "closed" ? openFlow("slow") : stop());
  document.addEventListener("keydown", event => { if (event.key === "Escape") stop(); });
  window.addEventListener("blur", () => stop());
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  $("refillBtn").addEventListener("click", () => { if (trial.refill(active)) renderBench(); });

  function startTrial() {
    stop(false);
    // Fresh portions of the same unknown, with realistic nonzero starting levels.
    active = trial.fresh([0, .2, .35, .1][rows.length % 4]);
    renderBench();
    renderNotebook();
  }
  $("resetTrialBtn").addEventListener("click", () => confirmChange(startTrial, true));
  $("nextTrialBtn").addEventListener("click", () => {
    startTrial();
    $("pipetteBtn").focus({ preventScroll: true });
    if (mobile.matches) station.scrollIntoView({ block: "start" });
  });

  $("recordEndpointBtn").addEventListener("click", () => {
    stop();
    if (active.saved || !active.added) return;
    const t = active;
    put("recordTitle", rows.length ? `Record trial ${rows.length}` : "Record rough trial");
    put("recordInfo", `Initial reading ${volume(t.initial)} mL. ${t.refills ? t.refills + " complete refill(s). " : ""}Read the bottom of the meniscus to the nearest 0.01 mL.`);
    const manual = isExam() || !$("digital").checked;
    $("finalInput").value = manual ? "" : volume(t.reading);
    $("recordLens").hidden = !manual;
    if (manual) apparatus.readingLens($("recordLens"));
    put("recordWarning", "");
    $("recordDialog").showModal();
    $("finalInput").focus();
    $("finalInput").select();
  });
  $("cancelRecord").addEventListener("click", () => $("recordDialog").close());
  $("recordForm").addEventListener("submit", event => {
    event.preventDefault();
    const row = trial.record(active, config, $("finalInput").valueAsNumber, rows.length === 0);
    if (!row) {
      put("recordWarning", "Check the meniscus again. Enter a reading within 0.05 mL of the scale and a positive titre.");
      return;
    }
    rows.push(row);
    $("recordDialog").close();
    renderNotebook();
    renderBench();
    $("nextTrialBtn").focus({ preventScroll: true });
  });

  function clearCalculation() {
    calculation = grade = null;
    $("answerForm").reset();
    $("errorForm").reset();
    $("errorForm").hidden = $("results").hidden = $("answerMessage").hidden = true;
    $("hint").hidden = true;
    $("hintBtn").setAttribute("aria-expanded", "false");
    put("hintBtn", "Show working hint");
    for (const id of ["answerMessage", "errorMessage", "marks", "reward", "score", "hint"]) put(id, "");
  }

  function renderNotebook() {
    const pair = summary();
    const eligible = !!pair?.concordant && active.saved;
    const body = $("trials");
    put("notebookText", "Exclude the rough trial. Select two titres that agree within 0.10 mL.");
    body.replaceChildren();
    if (!rows.length) body.innerHTML = '<tr><td colspan="5">Your first reading will appear here.</td></tr>';
    rows.forEach((r, index) => {
      const tr = body.insertRow();
      const result = (coaching() || calculation) ? { reached: "At change", before: "Early", past: "Late", unsuitable: "Check dye" }[r.status] : "";
      tr.innerHTML = `<td>${r.rough ? "Rough" : "Trial " + index}${result ? "<small>" + result + "</small>" : ""}</td>
        <td>${volume(r.initial)}</td><td>${volume(r.final)}${r.refills ? "<small>+" + r.refills + " × 50</small>" : ""}</td>
        <td>${volume(r.titre)}</td><td></td>`;
      if (r.rough) {
        tr.lastChild.textContent = "—";
      } else {
        const use = document.createElement("input");
        use.type = "checkbox";
        use.checked = selection.includes(index);
        use.disabled = !!calculation || (!use.checked && selection.length >= 2);
        use.setAttribute("aria-label", "Use trial " + index);
        use.addEventListener("change", () => {
          if (calculation) return;
          selection = use.checked ? [...selection, index] : selection.filter(i => i !== index);
          clearCalculation();
          renderNotebook();
          body.querySelector(`[aria-label="Use trial ${index}"]`).focus({ preventScroll: true });
        });
        tr.lastChild.append(use);
      }
    });
    $("refillNote").hidden = !rows.some(r => r.refills);
    put("mean", pair?.concordant ? pair.mean.toFixed(3) + " mL" : "—");
    if (pair) {
      tone("concordance", pair.concordant
        ? `Concordant readings. Difference ${volume(pair.spread)} mL.${!active.saved ? " Record the current trial first." : ""}`
        : `Difference ${volume(pair.spread)} mL. Deselect one reading and repeat the trial or select a closer pair.`,
        pair.concordant ? "good" : "warn");
    } else {
      tone("concordance", rows.length < 3 ? "Record a rough trial and at least two accurate trials."
        : selection.length ? "Select one more trial." : "Tick two readings to calculate the mean.");
    }
    $("calculateLink").hidden = !eligible || !!calculation;
    $("hintBtn").hidden = !info || !coaching() || !!calculation;
    if ($("hintBtn").hidden) {
      $("hint").hidden = true;
      $("hintBtn").setAttribute("aria-expanded", "false");
      put("hintBtn", "Show working hint");
    }
    for (const id of ["factor", "answerInput", "checkAnswerBtn"]) $(id).disabled = !eligible || !!calculation;
    put("questionText", !eligible ? "Select a concordant pair in the notebook to unlock the calculation."
      : `Use ${pair.mean.toFixed(3)} mL of ${config.titrantM.toFixed(3)} M ${formula(config.titrant)} for 25.00 mL of ${formula(config.unknown)}. ${config.unknown === "h3po4" ? "Use the " + stageName(config.stage) + " neutralisation stage. " : ""}Give your answer to four decimal places.`);
    if (info && coaching()) {
      const nt = chem.reagents[config.titrant].n;
      const nu = chem.unknownFactor(config);
      $("hint").innerHTML = `<b>${chem.reaction(config)}</b><p>Sample moles / titrant moles = ${nt} / ${nu}. Multiply the titrant concentration by the mean titre and this ratio, then divide by the 25.00 mL sample volume. Both volumes use the same units.</p>`;
    }
  }
  $("hintBtn").addEventListener("click", () => {
    $("hint").hidden = !$("hint").hidden;
    $("hintBtn").setAttribute("aria-expanded", !$("hint").hidden);
    put("hintBtn", $("hint").hidden ? "Show working hint" : "Hide working hint");
  });

  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    if (calculation || !active.saved || !summary()?.concordant) return;
    calculation = trial.evaluate(config, selected(), Number($("factor").value), $("answerInput").valueAsNumber);
    if (!calculation) return;
    const { ratioOK, arithmeticOK, measured } = calculation;
    const nt = chem.reagents[config.titrant].n;
    const nu = chem.unknownFactor(config);
    const mean = summary().mean.toFixed(3);
    const msg = $("answerMessage");
    msg.hidden = false;
    msg.className = "notice";
    msg.dataset.tone = ratioOK && arithmeticOK ? "good" : "warn";
    msg.innerHTML = `<b>${ratioOK ? "Correct mole ratio." : "Check the mole ratio."} ${arithmeticOK
      ? "Your concentration agrees with your readings." : "Check your concentration calculation."}</b>
      <p>${chem.reaction(config)}. The mole ratio of sample to titrant is ${nt} ∶ ${nu}.</p>
      <p>From your mean, ${config.titrantM.toFixed(3)} × ${mean} × ${nt} / (25.00 × ${nu}) = <b>${measured.toFixed(4)} M</b>.</p>
      <p>Reference concentration <b>${config.unknownM.toFixed(4)} M</b>. Calculate the absolute percentage error using the four-decimal result above.${coaching() ? " Divide the absolute difference by the reference value and multiply by 100." : ""}</p>`;
    $("hint").hidden = true;
    $("errorForm").hidden = false;
    $("errorInput").disabled = $("checkErrorBtn").disabled = false;
    renderSetup();
    renderBench();
    renderNotebook();
    $("errorInput").focus();
  });

  $("errorForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!calculation || grade) return;
    const percent = $("errorInput").valueAsNumber;
    grade = trial.marks(config, selected(), calculation, percent, titrantCorrect);
    $("results").hidden = false;
    $("errorInput").disabled = $("checkErrorBtn").disabled = true;
    const correct = Math.abs(percent - calculation.error) <= .005000001;
    tone("errorMessage", `${correct ? "Correct." : "Check the denominator."} Absolute error as a percentage = |${calculation.measured.toFixed(4)} − ${config.unknownM.toFixed(4)}| / ${config.unknownM.toFixed(4)} × 100 = ${calculation.error.toFixed(2)}%.`, correct ? "good" : "warn");
    const items = [
      ["Reagent choice", grade.selection, (titrantCorrect ? "" : "An unsuitable titrant was selected during setup. ") + info.reason],
      ["Endpoint technique", grade.endpoints, grade.endpoints === 2 ? "Both endpoints were reached dropwise." : "Finish each trial at the first persistent change using 0.05 mL or less."],
      ["Repeatability", grade.repeatability, grade.repeatability === 2 ? "Both delivered and recorded volumes agree within 0.10 mL." : "Check the scale. Your delivered volumes differ by more than 0.10 mL."],
      ["Calculation", grade.calculation, "One mark each for the mole ratio and concentration from your readings."],
      ["Error and accuracy", grade.accuracy, "One mark for calculating the error and one for a result within 2% of the reference."]
    ];
    $("marks").innerHTML = items.map(([title, score, note]) =>
      `<div><b>${title}</b><strong data-tone="${score === 2 ? "good" : "warn"}">${score}/2</strong><span>${note}</span></div>`).join("");
    put("reward", grade.total === 10 ? "Titration Master" : "Practical complete");
    put("score", grade.total + " / 10");
    renderBench();
    $("results").scrollIntoView({ block: "nearest" });
  });

  for (const [id, body, title] of [
    ["guideBtn", "guideBody", "Lab guide"], ["rangesBtn", "rangeBody", "Indicator colours"],
    ["modelBtn", "modelBody", "Chemistry model"]
  ]) {
    $(id).addEventListener("click", () => {
      stop();
      put("helpTitle", title);
      for (const key of ["guideBody", "rangeBody", "modelBody"]) $(key).hidden = key !== body;
      $("helpDialog").showModal();
      $("helpDialog").scrollTop = 0;
    });
  }

  populate();
  placeCurve(false);
  resetExperiment(config);
})();
