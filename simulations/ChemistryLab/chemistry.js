// Ideal aqueous solutions at 25 °C. Volumes are additive, the indicator is
// present in trace amounts and all concentrations are in mol/L.
(function () {
  "use strict";

  const reagents = {
    hcl:     { name: "Hydrochloric acid", formula: "HCl", type: "acid", strength: "strong", n: 1 },
    hno3:    { name: "Nitric acid", formula: "HNO₃", type: "acid", strength: "strong", n: 1 },
    naoh:    { name: "Sodium hydroxide", formula: "NaOH", type: "base", strength: "strong", n: 1 },
    koh:     { name: "Potassium hydroxide", formula: "KOH", type: "base", strength: "strong", n: 1 },
    acetic:  { name: "Acetic acid", formula: "CH₃COOH", type: "acid", strength: "weak", n: 1 },
    ammonia: { name: "Ammonia", formula: "NH₃", type: "base", strength: "weak", n: 1 },
    h3po4:   { name: "Phosphoric acid", formula: "H₃PO₄", type: "acid", strength: "polyprotic", n: 3 },
    h2so4:   { name: "Sulfuric acid", formula: "H₂SO₄", type: "acid", strength: "polyprotic", n: 2 }
  };

  // Approximate visual intervals. Each stop gives pH, a shade on a white
  // tile, and its text equivalent. The colours are illustrative.
  const indicators = {
    bromothymolBlue: {
      name: "Bromothymol blue", target: 7,
      stops: [[6, 0xffd42d, "Yellow"], [6.5, 0x9dcb35, "Yellow-green"], [7, 0x2eb06e, "Green"],
        [7.4, 0x1896aa, "Blue-green"], [7.6, 0x2765ce, "Blue"]]
    },
    phenolphthalein: {
      name: "Phenolphthalein", target: 8.4,
      stops: [[8.2, 0xffffff, "Colourless"], [8.4, 0xffdaeb, "Faint pink"],
        [9.2, 0xff95cd, "Pale pink"], [10, 0xec2586, "Pink"]]
    },
    methylOrange: {
      name: "Methyl orange", target: 3.7,
      stops: [[3.1, 0xe3372c, "Red"], [3.7, 0xf78219, "Orange"], [4.4, 0xffdc27, "Yellow"]]
    },
    methylRed: {
      name: "Methyl red", target: 5.3,
      stops: [[4.4, 0xe32e44, "Red"], [5.3, 0xf77c27, "Orange"], [6.2, 0xffdc27, "Yellow"]]
    },
    bromocresolGreen: {
      name: "Bromocresol green", target: 4.7,
      stops: [[3.8, 0xffdb24, "Yellow"], [4.7, 0x39b674, "Green"], [5.4, 0x2472d3, "Blue"]]
    },
    litmus: {
      name: "Litmus", exploratory: true,
      stops: [[4.5, 0xe13449, "Red"], [6.5, 0x9a5ab5, "Purple"], [8.3, 0x395ec9, "Blue"]]
    },
    universal: {
      name: "Universal indicator", exploratory: true,
      stops: [[0, 0xc91935, "Red"], [2, 0xec3927, "Red"], [4, 0xf9811f, "Orange"],
        [5.5, 0xf8d926, "Yellow"], [6, 0xb7d53b, "Yellow-green"], [7, 0x46b857, "Green"],
        [8, 0x159da5, "Blue-green"], [9, 0x2f75d6, "Blue"], [11, 0x5445c4, "Indigo"],
        [14, 0x8e319e, "Violet"]]
    }
  };
  for (const [id, reagent] of Object.entries(reagents)) reagent.id = id;
  for (const [id, indicator] of Object.entries(indicators)) {
    indicator.id = id;
    indicator.low = indicator.stops[0][0];
    indicator.high = indicator.stops[indicator.stops.length - 1][0];
  }

  function compatible(unknown, titrant) {
    if (reagents[unknown]?.type === "acid") return titrant === "naoh" || titrant === "koh";
    if (reagents[unknown]?.type === "base") {
      return titrant === "hcl" || titrant === "hno3" || (titrant === "h2so4" && unknown !== "ammonia");
    }
    return false;
  }

  function unknownFactor(config) {
    return config.unknown === "h3po4" ? (config.stage ?? 1) : reagents[config.unknown].n;
  }

  function equivalences(config) {
    const { unknown, titrant, sampleMl, unknownM, titrantM } = config;
    if (!compatible(unknown, titrant)) return [];
    const unit = sampleMl * unknownM / (titrantM * reagents[titrant].n);
    // Sulfuric acid gives one resolved break at full neutralisation.
    // The third phosphate volume is useful for analysis only.
    return unknown === "h3po4" ? [unit, 2 * unit, 3 * unit] : [unit * reagents[unknown].n];
  }

  function concentration(config, ml) {
    if (!compatible(config.unknown, config.titrant)) return null;
    return config.titrantM * reagents[config.titrant].n * ml / (config.sampleMl * unknownFactor(config));
  }

  // Keep reactants in sample, titrant order to match the notebook's ratio.
  function reaction(config) {
    const { unknown, titrant } = config;
    if (!compatible(unknown, titrant)) return "";
    const sampleIsAcid = reagents[unknown].type === "acid";
    const acid = sampleIsAcid ? unknown : titrant;
    const base = sampleIsAcid ? titrant : unknown;
    const ion = { naoh: "Na", koh: "K", ammonia: "NH₄" }[base];
    const count = acid === "h3po4" ? unknownFactor(config) : reagents[acid].n;
    const coefficient = count === 2 ? "2" : "";
    const salt = { hcl: ion + "Cl", hno3: ion + "NO₃", acetic: "CH₃COO" + ion,
      h2so4: ion + "₂SO₄", h3po4: ion + (count === 2 ? "₂HPO₄" : "H₂PO₄") }[acid];
    const reactants = [reagents[acid].formula, coefficient + reagents[base].formula];
    if (!sampleIsAcid) reactants.reverse();
    return reactants.join(" + ") + " → " + salt + (base === "ammonia" ? "" : " + " + coefficient + "H₂O");
  }

  // Ionisation constants at 25 °C, OpenStax Chemistry 2e, appendices H and I.
  const kw = 1e-14;
  const kaAcetic = 1.8e-5;
  const kaAmmonium = kw / 1.8e-5;
  const kaBisulfate = 1.2e-2;
  const ka1 = 7.5e-3, ka2 = 6.2e-8, ka3 = 4.2e-13;

  // Mean non-water charge per formula unit, including spectator ions.
  // h is [H₃O⁺]. H₂SO₄ loses the first proton completely. For H₃PO₄,
  // the four terms of the denominator are proportional to the amounts
  // of H₃PO₄, H₂PO₄⁻, HPO₄²⁻ and PO₄³⁻ at this h.
  function charge(id, h) {
    switch (id) {
      case "hcl": case "hno3": return -1;
      case "naoh": case "koh": return 1;
      case "acetic": return -kaAcetic / (h + kaAcetic);
      case "ammonia": return h / (h + kaAmmonium);
      case "h2so4": return -1 - kaBisulfate / (h + kaBisulfate);
      case "h3po4": {
        const mono = ka1 * h * h, di = ka1 * ka2 * h, tri = ka1 * ka2 * ka3;
        return -(mono + 2 * di + 3 * tri) / (h * h * h + mono + di + tri);
      }
      default: throw new RangeError("Unknown reagent " + id);
    }
  }

  function pH(config, ml) {
    const { unknown, titrant, sampleMl, unknownM, titrantM } = config;
    const sample = sampleMl * unknownM;
    const added = ml * titrantM;
    const totalMl = sampleMl + ml;
    if (!(sampleMl > 0 && ml >= 0 && sample >= 0 && added >= 0 && Number.isFinite(sample + added + totalMl))) {
      throw new RangeError("Use non-negative concentrations and volumes with a positive sample volume.");
    }

    // Net charge in millimoles decreases monotonically as pH rises. Include
    // water at every step so the calculation remains continuous at neutrality.
    let low = -2, high = 16;
    for (let i = 0; i < 50; i++) {
      const mid = (low + high) / 2;
      const h = 10 ** -mid;
      const net = sample * charge(unknown, h) + added * charge(titrant, h) + totalMl * (h - kw / h);
      if (net > 0) low = mid;
      else high = mid;
    }
    return (low + high) / 2;
  }

  // At fixed pH the same charge balance is linear in the delivered volume.
  function volumeAtPH(config, targetPH) {
    const { unknown, titrant, sampleMl, unknownM, titrantM } = config;
    const h = 10 ** -targetPH;
    const water = h - kw / h;
    const ml = -sampleMl * (unknownM * charge(unknown, h) + water) / (titrantM * charge(titrant, h) + water);
    return Number.isFinite(ml) && ml > 0 ? ml : null;
  }

  function appearance(indicatorId, ph) {
    const { stops } = indicators[indicatorId];
    let i = 1;
    while (i < stops.length - 1 && ph > stops[i][0]) i++;
    const a = stops[i - 1], b = stops[i];
    const t = Math.max(0, Math.min(1, (ph - a[0]) / (b[0] - a[0])));
    const channels = [16, 8, 0].map(shift => {
      const from = (a[1] >> shift) & 255, to = (b[1] >> shift) & 255;
      return Math.round(from + (to - from) * t).toString(16).padStart(2, "0");
    });
    return { label: t < 0.5 ? a[2] : b[2], color: "#" + channels.join("") };
  }

  function recommendedIndicator(config) {
    if (config.unknown === "acetic") return "phenolphthalein";
    if (config.unknown === "ammonia") return "methylRed";
    if (config.unknown === "h3po4") return config.stage === 2 ? "phenolphthalein" : "bromocresolGreen";
    return "bromothymolBlue";
  }

  function transition(config) {
    const { unknown, indicator, stage = 1 } = config;
    const dye = indicators[indicator];
    const direction = reagents[unknown].type === "acid" ? "rising" : "falling";
    const equivalenceMl = equivalences(config)[stage - 1] ?? null;
    const equivalencePH = equivalenceMl === null ? null : pH(config, equivalenceMl);
    let targetPH = dye.target ?? null;
    if (indicator === "phenolphthalein") {
      if (direction === "falling") targetPH = dye.low;
      // In the second phosphate step the first faint tint is considerably
      // early. Use a definite pale pink in the steep part of the curve.
      if (unknown === "h3po4" && stage === 2) targetPH = 9.2;
    }
    const endpointMl = targetPH === null || !equivalenceMl ? null : volumeAtPH(config, targetPH);
    const relativeError = endpointMl === null ? null : (endpointMl - equivalenceMl) / equivalenceMl;
    const recommended = indicators[recommendedIndicator(config)].name;
    let suitable = false, reason;
    if (!compatible(unknown, config.titrant)) {
      reason = "Choose a compatible standard titrant for this sample.";
    } else if (!equivalenceMl || stage > 2) {
      reason = "Choose a resolved equivalence point. The third phosphate step has no sharp visual endpoint.";
    } else if (dye.exploratory) {
      reason = dye.name + " shows broad pH changes. Use " + recommended + " for a precise endpoint.";
    } else if (endpointMl === null) {
      reason = "This mixture cannot reach the target colour. Try " + recommended + ".";
    } else if ((unknown === "acetic" || unknown === "ammonia") && indicator === "bromothymolBlue") {
      reason = "The colour starts changing in the buffer region. Try " + recommended + ".";
    } else if (Math.abs(relativeError) > 0.02) {
      reason = "This colour change comes too " + (relativeError < 0 ? "early" : "late") + ". Try " + recommended + ".";
    } else {
      suitable = true;
      reason = "The colour change lies near the selected equivalence point.";
    }
    let goal = "Observe the colour as the pH changes.";
    if (targetPH !== null) {
      const shade = appearance(indicator, targetPH).label.toLowerCase();
      goal = shade === "colourless" ? "Stop when the last trace of pink disappears after mixing."
        : "Stop when the solution stays " + shade + " after mixing.";
    }
    return { equivalenceMl, equivalencePH, endpointMl, targetPH, direction, suitable, reason, goal, relativeError };
  }

  function observation(config, ml, stepMl = 0.05, info = transition(config)) {
    const ph = pH(config, ml);
    const { label, color } = appearance(config.indicator, ph);
    const { endpointMl, suitable, direction } = info;
    // A sharp jump may cross the whole indicator band in a single drop.
    // A gradual transition can instead show the target shade for several
    // drops. Accept that shade inside the band within 1% of equivalence.
    const epsilon = 1e-9;
    const delta = ml - endpointMl;
    const fine = stepMl > 0 && stepMl <= 0.05 + epsilon;
    const crossed = suitable && delta >= -epsilon && (delta <= epsilon || (fine && delta < stepMl - epsilon));
    const dye = indicators[config.indicator];
    const target = suitable && appearance(config.indicator, info.targetPH).label;
    // E.g. NaOH + H₂SO₄ can turn blue-green at a volume less than
    // 0.0001 mL short of green. The burette cannot resolve this difference.
    const startShade = direction === "rising" ? dye.stops[0][2] : dye.stops.at(-1)[2];
    const resolved = Math.abs(delta) <= .005 + epsilon && label !== startShade;
    // A coarse addition may land on the right colour by chance. Record
    // the observation accurately and let the technique mark reflect dosing.
    const matched = (label === target || resolved) && ph >= dye.low && ph <= dye.high
      && Math.abs(ml / info.equivalenceMl - 1) <= 0.01 + epsilon;
    const reached = suitable && ml > 0 && (crossed || matched);
    const status = !suitable ? "unsuitable" : reached ? "reached" : delta < 0 ? "before" : "past";
    const skipped = reached && crossed && label !== target;
    return { status, reached, crossed, skipped, ph, label, color };
  }

  const api = { reagents, indicators, compatible, unknownFactor, concentration, reaction, equivalences, pH,
    appearance, recommendedIndicator, transition, observation };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.TitrationChem = api;
})();
