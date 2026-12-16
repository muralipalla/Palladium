(() => {
  "use strict";

  // Six-coordinate Shannon radii (pm) and CRC Table 1 electronic polarizability volumes (Å³).
  const cations = {
    Li: { name: "Lithium", label: "Li⁺", charge: 1, radius: 76, alphaVolume: 0.029 },
    Na: { name: "Sodium", label: "Na⁺", charge: 1, radius: 102, alphaVolume: 0.179 },
    K: { name: "Potassium", label: "K⁺", charge: 1, radius: 138, alphaVolume: 0.83 },
    Cs: { name: "Caesium", label: "Cs⁺", charge: 1, radius: 167, alphaVolume: 2.42 },
    Mg: { name: "Magnesium", label: "Mg²⁺", charge: 2, radius: 72, alphaVolume: 0.094 },
    Ca: { name: "Calcium", label: "Ca²⁺", charge: 2, radius: 100, alphaVolume: 0.47 },
    Al: { name: "Aluminium", label: "Al³⁺", charge: 3, radius: 53.5, alphaVolume: 0.052 }
  };
  const anions = {
    F: { name: "Fluoride", label: "F⁻", charge: -1, electrons: 10, radius: 133, alphaVolume: 1.04 },
    Cl: { name: "Chloride", label: "Cl⁻", charge: -1, electrons: 18, radius: 181, alphaVolume: 3.66 },
    Br: { name: "Bromide", label: "Br⁻", charge: -1, electrons: 36, radius: 196, alphaVolume: 4.77 },
    I: { name: "Iodide", label: "I⁻", charge: -1, electrons: 54, radius: 220, alphaVolume: 7.1 }
  };
  const comparisons = {
    "cation-size": {
      title: "Li⁺ distorts Cl⁻ more than K⁺ does",
      text: "Both cations carry charge +1. At the same edge gap, the smaller Li⁺ puts its charge closer to the center of the chloride ion.",
      pairs: [["K", "Cl"], ["Li", "Cl"]]
    },
    "cation-charge": {
      title: "Ca²⁺ distorts Cl⁻ more than Na⁺ does",
      text: "The cations have nearly the same radius (100 and 102 pm). The higher charge of Ca²⁺ produces a stronger field at the chloride ion.",
      pairs: [["Na", "Cl"], ["Ca", "Cl"]]
    },
    "anion-size": {
      title: "I⁻ distorts more than F⁻ beside the same Al³⁺",
      text: "Both anions carry charge −1. Iodide’s larger, more diffuse cloud is easier to deform. Switch between the pairs at the same gap and watch the cyan cloud.",
      pairs: [["Al", "F"], ["Al", "I"]]
    }
  };
  const warm = {
    nucleus: "#fff5d6", outline: "#ffd18b", core: "#fff2bc",
    middle: "rgba(255,150,56,.95)", edge: "rgba(237,73,64,.55)"
  };
  const cool = {
    nucleus: "#e7ffff", outline: "#a7f8ff", core: "#c5fff6",
    middle: "rgba(34,196,252,.95)", edge: "rgba(92,111,250,.63)"
  };
  const maxCloudExtension = 1.05;
  const debyePerElectronAngstrom = 4.8032047;

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  function fillSelect(select, ions) {
    select.replaceChildren(...Object.entries(ions).map(([id, ion]) => new Option(`${ion.label} · ${ion.name}`, id)));
  }

  function modelPolarizability(ion) {
    return (ion.radius / 100) ** 3;
  }

  function response(ion, neighbor, centerDistance) {
    const polarizability = ion.alphaVolume ?? modelPolarizability(ion);
    const distanceAngstrom = centerDistance / 100;
    return polarizability * Math.abs(neighbor.charge) / distanceAngstrom ** 2;
  }

  function chargeText(ion) {
    if (ion.charge === 0) return "0";
    return `${ion.charge > 0 ? "+" : "−"}${Math.abs(ion.charge)}`;
  }

  function visualShift(amount) {
    // Emphasize changes near the K⁺/Li⁺ comparison on the drawing only.
    return amount ** 2 / (0.43 ** 2 + amount ** 2);
  }

  function mountWorkbench({ get, readIons, updateControls, maxCationRadius, maxAnionRadius, maxLeftExtension = 0, showDebye = false }) {
    const gapInput = get("gap");
    const canvas = get("canvas");
    const ctx = canvas.getContext("2d");
    const largestRadius = Math.max(maxCationRadius, maxAnionRadius);
    const maxSpan = 2 * (maxCationRadius + maxAnionRadius) + Number(gapInput.max) + maxLeftExtension;
    const maxMoment = Number(get("anion-meter").max);
    const momentUnit = showDebye ? debyePerElectronAngstrom : 1;
    let anchor;
    let drag;
    let geometry;

    function text(message, x, y, color, size, weight = 600) {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(message, x, y);
    }

    function line(x1, y1, x2, y2) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    function ellipse(x, y, rx, ry) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    }

    function drawCloud(x, y, radius, amount, palette, availableExtension = Infinity) {
      // Both electron shifts point left in this orientation. The anion's
      // electrons are attracted by the cation; the cation's are repelled by the anion.
      const shift = visualShift(amount);
      const leftExtent = radius + Math.min(maxCloudExtension * radius * shift, availableExtension);
      const rightExtent = radius * (1 - 0.68 * shift);
      const cloudX = x + (rightExtent - leftExtent) / 2;
      const rx = (leftExtent + rightExtent) / 2;
      const ry = radius * (1 - 0.26 * shift);

      ctx.save();
      ctx.translate(cloudX, y);
      ctx.scale(rx, ry);
      // A symmetric density profile puts the negative-charge centroid at cloudX.
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      glow.addColorStop(0, palette.core);
      glow.addColorStop(0.40, palette.middle);
      glow.addColorStop(0.78, palette.edge);
      glow.addColorStop(1, "transparent");
      ellipse(0, 0, 1, 1);
      ctx.fillStyle = glow;
      ctx.fill();
      ctx.restore();
      return { x: cloudX, rx, ry };
    }

    function drawCloudContour(cloud, y, palette) {
      ellipse(cloud.x, y, cloud.rx, cloud.ry);
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    function drawChargeCenters(nucleusX, electronX, y, radius, palette) {
      const kernelRadius = clamp(radius * 0.16, 5.8, 8);
      const offsetMinus = Math.abs(nucleusX - electronX) < kernelRadius + 8.5;
      const minusY = offsetMinus ? y + 20 : y;

      if (offsetMinus) {
        // The leader keeps the exact electron-center x visible when the signs overlap.
        ctx.strokeStyle = "#291334";
        ctx.lineWidth = 3;
        line(electronX, y, electronX, minusY - 5);
        ctx.strokeStyle = "#f2c8ff";
        ctx.lineWidth = 1.25;
        line(electronX, y, electronX, minusY - 5);
        ellipse(electronX, y, 2.4, 2.4);
        ctx.fillStyle = "#291334";
        ctx.fill();
      }

      ellipse(nucleusX, y, kernelRadius, kernelRadius);
      ctx.fillStyle = palette.nucleus;
      ctx.fill();
      ctx.strokeStyle = "#101625";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      const arm = kernelRadius * 0.57;
      line(nucleusX - arm, y, nucleusX + arm, y);
      line(nucleusX, y - arm, nucleusX, y + arm);

      ctx.beginPath();
      ctx.roundRect(electronX - 7, minusY - 5.5, 14, 11, 3.5);
      ctx.fillStyle = "#30173f";
      ctx.fill();
      ctx.strokeStyle = "#efc7ff";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.lineWidth = 2;
      line(electronX - 3.6, minusY, electronX + 3.6, minusY);
    }

    function formatMoment(moment) {
      const precision = showDebye && moment >= 0.1 ? 2 : 3;
      return `${moment.toFixed(precision)} ${showDebye ? "D" : "model units"}`;
    }

    function drawDipoleVector(x, y, length, ink) {
      if (length === 0) return;
      const origin = x - length / 2;
      const tip = origin + length;
      const headLength = Math.min(9, length * 0.45);
      const headHeight = headLength * 0.62;
      const shaftHeight = Math.min(1.6, headHeight / 2);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(origin, y - shaftHeight);
      ctx.lineTo(tip - headLength, y - shaftHeight);
      ctx.lineTo(tip - headLength, y - headHeight);
      ctx.lineTo(tip, y);
      ctx.lineTo(tip - headLength, y + headHeight);
      ctx.lineTo(tip - headLength, y + shaftHeight);
      ctx.lineTo(origin, y + shaftHeight);
      ctx.closePath();
      ctx.fill();
    }

    function labelDipole(label, x, y, width, ink) {
      const fontSize = width < 450 ? 13 : 16;
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      const margin = ctx.measureText(label).width / 2 + 6;
      text(label, clamp(x, margin, width - margin), y, ink, fontSize, 700);
    }

    function draw(cation, anion, gap, cationResponse, anionResponse) {
      if (!ctx) return;
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padding = 20;
      const scale = Math.min((width - 2 * padding) / maxSpan, (height - 140) / (2 * largestRadius));
      const rCation = cation.radius * scale;
      const rAnion = anion.radius * scale;
      const distance = rCation + rAnion + gap * scale;
      const extension = Math.min(maxLeftExtension * scale, maxCloudExtension * rCation * visualShift(cationResponse));
      const vectorPadding = 16;
      const pixelsPerUnit = 0.8 * (width - 2 * vectorPadding) / maxMoment;
      const cationMoment = cationResponse * momentUnit;
      const anionMoment = anionResponse * momentUnit;
      const cationLength = cationMoment * pixelsPerUnit;
      const anionLength = anionMoment * pixelsPerUnit;
      const middleLeft = (width - distance + rCation + extension - rAnion) / 2;
      let left = middleLeft;
      if (anchor) left = width * anchor.fraction - (anchor.ion === "anion" ? distance : 0);
      // Keep both clouds and their centered arrows in view when dragging near an edge.
      const leftReach = Math.max(padding + rCation + extension,
        vectorPadding + cationLength / 2, vectorPadding + anionLength / 2 - distance);
      const rightReach = Math.max(padding + rAnion + distance,
        vectorPadding + cationLength / 2, vectorPadding + anionLength / 2 + distance);
      const cationX = clamp(left, leftReach, width - rightReach);
      const anionX = cationX + distance;
      const y = height / 2 - 2;
      geometry = { cationX, anionX, y, scale, rCation, rAnion, width };

      const leftCloud = drawCloud(cationX, y, rCation, cationResponse, warm);
      // At strong polarization, keep the near edge short of the positive center.
      const rightCloud = drawCloud(anionX, y, rAnion, anionResponse, cool, gap * scale + 0.8 * rCation);
      if (get("contour").checked) {
        drawCloudContour(leftCloud, y, warm);
        drawCloudContour(rightCloud, y, cool);
      }
      drawChargeCenters(cationX, leftCloud.x, y, rCation, warm);
      drawChargeCenters(anionX, rightCloud.x, y, rAnion, cool);

      // Reserve a fixed row beyond each particle's largest allowed cloud and charge markers.
      const leftArrowY = y - Math.max(maxCationRadius * scale, 8) - 13;
      const rightArrowY = y + Math.max(maxAnionRadius * scale, 26) + 13;
      drawDipoleVector(cationX, leftArrowY, cationLength, warm.outline);
      drawDipoleVector(anionX, rightArrowY, anionLength, cool.outline);
      labelDipole(`${cation.label}  ·  p = ${formatMoment(cationMoment)}`, cationX, leftArrowY - 16, width, warm.outline);
      labelDipole(`${anion.label}  ·  p = ${formatMoment(anionMoment)}`, anionX, rightArrowY + 16, width, cool.outline);

      const keyX = 16;
      const keyY = height - 13;
      ctx.strokeStyle = "#aebad1";
      ctx.lineWidth = 2;
      line(keyX, keyY, keyX + pixelsPerUnit, keyY);
      ctx.fillStyle = "#d4deed";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(showDebye ? "1 D" : "1 model unit", keyX + pixelsPerUnit + 6, keyY);
    }

    function render(announce = false) {
      const { cation, anion } = readIons();
      const gap = Number(gapInput.value);
      const distance = cation.radius + anion.radius + gap;
      const cationResponse = response(cation, anion, distance);
      const anionResponse = response(anion, cation, distance);
      const cationMoment = cationResponse * momentUnit;
      const anionMoment = anionResponse * momentUnit;
      get("gap-value").value = `${gap} pm`;
      gapInput.setAttribute("aria-valuetext", `${gap} picometers between undistorted edges`);
      for (const [role, moment] of [["cation", cationMoment], ["anion", anionMoment]]) {
        get(`${role}-response`).value = formatMoment(moment);
        get(`${role}-meter`).value = moment;
      }
      if (showDebye) {
        // The response is in eÅ. Dividing by the cloud charge magnitude in e gives Å.
        const offsetPm = 100 * anionResponse / anion.electrons;
        get("separation").textContent = `The modeled ${anion.label} electron center lies ${offsetPm.toFixed(2)} pm left of its nucleus.`;
      }
      const leftDipole = cationMoment ? `${formatMoment(cationMoment)} pointing right` : "zero";
      const rightDipole = anionMoment ? `${formatMoment(anionMoment)} pointing right` : "zero";
      canvas.setAttribute("aria-label", `Left particle ${cation.label}, induced dipole ${leftDipole}. Right particle ${anion.label}, induced dipole ${rightDipole}. Both vectors use the same linear scale.`);
      updateControls(cation, anion);
      if (announce) {
        get("announcement").textContent = `${cation.name} (${cation.label}) and ${anion.name} (${anion.label}), with a ${gap} picometer edge gap. The induced dipole response is ${get("cation-response").value} on the left and ${get("anion-response").value} on the right.`;
      }
      draw(cation, anion, gap, cationResponse, anionResponse);
    }

    function hitIon(event) {
      if (!geometry) return undefined;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const { cationX, anionX, y: centerY, rCation, rAnion } = geometry;
      const cationDistance = Math.hypot(x - cationX, y - centerY);
      const anionDistance = Math.hypot(x - anionX, y - centerY);
      const hitCation = cationDistance <= Math.max(22, rCation * 1.2);
      const hitAnion = anionDistance <= Math.max(22, rAnion * 1.35);
      if (hitCation && (!hitAnion || cationDistance <= anionDistance)) return "cation";
      if (hitAnion) return "anion";
      return undefined;
    }

    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      const ion = hitIon(event);
      if (!ion) return;
      const stationary = ion === "cation" ? "anion" : "cation";
      const fixedX = stationary === "anion" ? geometry.anionX : geometry.cationX;
      anchor = { ion: stationary, fraction: fixedX / geometry.width };
      drag = { ion, id: event.pointerId, x: event.clientX, gap: Number(gapInput.value) };
      canvas.setPointerCapture(event.pointerId);
      canvas.dataset.dragging = "true";
    });

    canvas.addEventListener("pointermove", event => {
      if (!drag) {
        canvas.style.cursor = hitIon(event) ? "grab" : "default";
        return;
      }
      if (event.pointerId !== drag.id) return;
      const direction = drag.ion === "cation" ? -1 : 1;
      const next = Math.round(drag.gap + direction * (event.clientX - drag.x) / geometry.scale);
      gapInput.value = clamp(next, Number(gapInput.min), Number(gapInput.max));
      render();
    });

    function endDrag(event) {
      if (drag?.id !== event.pointerId) return;
      drag = undefined;
      delete canvas.dataset.dragging;
      render(true);
    }

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("lostpointercapture", endDrag);
    gapInput.addEventListener("input", () => {
      anchor = undefined;
      render();
    });
    gapInput.addEventListener("change", () => render(true));
    get("contour").addEventListener("change", () => render());
    render();
    new ResizeObserver(() => render()).observe(canvas);
    return function refresh(announce = true, fixedIon) {
      anchor = fixedIon && geometry
        ? { ion: fixedIon, fraction: geometry[`${fixedIon}X`] / geometry.width }
        : undefined;
      render(announce);
    };
  }

  function initNamedIons() {
    const section = document.getElementById("fajans-rules");
    const get = id => document.getElementById(`pe-fajans-${id}`);
    const cationSelect = get("cation");
    const anionSelect = get("anion");
    const exampleButtons = [...section.querySelectorAll("[data-fajans-example]")];
    const pairButtons = [...section.querySelectorAll("[data-fajans-pair]")];
    let comparison = "cation-size";
    fillSelect(cationSelect, cations);
    fillSelect(anionSelect, anions);
    [cationSelect.value, anionSelect.value] = comparisons[comparison].pairs[0];

    function updateControls(cation, anion) {
      for (const [role, ion] of [["cation", cation], ["anion", anion]]) {
        get(`${role}-detail`).textContent = `Radius ${ion.radius} pm · Charge ${chargeText(ion)}`;
        get(`${role}-symbol`).textContent = ion.label;
        get(`${role}-alpha`).textContent = ion.alphaVolume;
        const radiusAngstrom = ion.radius / 100;
        get(`${role}-power`).textContent = (Math.abs(ion.charge) / radiusAngstrom ** 2).toPrecision(3);
      }
      for (const button of exampleButtons) button.setAttribute("aria-pressed", button.dataset.fajansExample === comparison);
      const example = comparisons[comparison];
      get("comparison-title").textContent = example.title;
      get("comparison-text").textContent = example.text;
      for (const [index, button] of pairButtons.entries()) {
        const [left, right] = example.pairs[index];
        button.textContent = `${cations[left].label} and ${anions[right].label}`;
        button.setAttribute("aria-pressed", left === cationSelect.value && right === anionSelect.value);
      }
    }

    const maxCation = cations.Cs;
    const minAnion = anions.F;
    const closestDistance = maxCation.radius + minAnion.radius + Number(get("gap").min);
    const maxCationShift = visualShift(response(maxCation, minAnion, closestDistance));
    const refresh = mountWorkbench({
      get,
      readIons: () => ({ cation: cations[cationSelect.value], anion: anions[anionSelect.value] }),
      updateControls,
      maxCationRadius: maxCation.radius,
      maxAnionRadius: anions.I.radius,
      showDebye: true,
      maxLeftExtension: maxCloudExtension * maxCation.radius * maxCationShift
    });

    function selectPair(index) {
      const [cation, anion] = comparisons[comparison].pairs[index];
      const fixedIon = anion === anionSelect.value ? "anion" : cation === cationSelect.value ? "cation" : undefined;
      cationSelect.value = cation;
      anionSelect.value = anion;
      refresh(true, fixedIon);
    }

    cationSelect.addEventListener("change", () => refresh(true, "anion"));
    anionSelect.addEventListener("change", () => refresh(true, "cation"));
    for (const button of exampleButtons) {
      button.addEventListener("click", () => {
        comparison = button.dataset.fajansExample;
        selectPair(0);
      });
    }
    for (const button of pairButtons) button.addEventListener("click", () => selectPair(Number(button.dataset.fajansPair)));
  }

  function initHypotheticalIons() {
    const get = id => document.getElementById(`pe-hypothetical-${id}`);
    const sliders = {
      cationRadius: get("cation-radius"),
      cationCharge: get("cation-charge"),
      anionRadius: get("anion-radius"),
      anionCharge: get("anion-charge")
    };

    function readIons() {
      const cation = {
        name: Number(sliders.cationCharge.value) ? "Left cation" : "Left neutral atom",
        radius: Number(sliders.cationRadius.value),
        charge: Number(sliders.cationCharge.value)
      };
      const anion = {
        name: Number(sliders.anionCharge.value) ? "Right anion" : "Right neutral atom",
        radius: Number(sliders.anionRadius.value),
        charge: -Number(sliders.anionCharge.value)
      };
      cation.label = chargeText(cation);
      anion.label = chargeText(anion);
      return { cation, anion };
    }

    function updateControls(cation, anion) {
      for (const [role, ion] of [["cation", cation], ["anion", anion]]) {
        const radius = get(`${role}-radius`);
        const charge = get(`${role}-charge`);
        get(`${role}-name`).textContent = ion.name;
        get(`${role}-radius-value`).value = `${ion.radius} pm`;
        get(`${role}-charge-value`).value = ion.label;
        get(`${role}-polarizability`).value = modelPolarizability(ion).toFixed(3);
        radius.setAttribute("aria-valuetext", `${ion.radius} picometers`);
        charge.setAttribute("aria-valuetext", ion.charge === 0 ? "0, neutral" : ion.label);
      }
      const observation = get("observation");
      if (cation.charge === 0 && anion.charge === 0) {
        observation.textContent = "Both atoms have polarizability. With no applied field in this model, both electron clouds remain centered on their nuclei.";
      } else if (cation.charge === 0) {
        observation.textContent = "The right anion repels electrons in the neutral atom on the left. The atom gains an induced dipole while its net charge stays zero.";
      } else if (anion.charge === 0) {
        observation.textContent = "The left cation attracts electrons in the neutral atom on the right. The atom gains an induced dipole while its net charge stays zero.";
      } else {
        observation.textContent = "Each ion produces a field that polarizes its neighbor. Set either charge to zero to explore an ion beside a neutral atom.";
      }
    }

    const maxCationRadius = Number(sliders.cationRadius.max);
    const refresh = mountWorkbench({
      get, readIons, updateControls, maxCationRadius,
      maxAnionRadius: Number(sliders.anionRadius.max),
      maxLeftExtension: maxCloudExtension * maxCationRadius
    });
    for (const [parameter, slider] of Object.entries(sliders)) {
      const fixedIon = parameter.startsWith("cation") ? "anion" : "cation";
      slider.addEventListener("input", () => refresh(false, fixedIon));
      slider.addEventListener("change", () => refresh(true, fixedIon));
    }
  }

  initNamedIons();
  if (document.getElementById("hypothetical-ions")) initHypotheticalIons();
})();
