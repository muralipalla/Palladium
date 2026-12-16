// Particle positions and camera time are schematic. A single stage coordinate
// drives both, so scrubbing or reversing a step traces the same particles.
const TAU = 2 * Math.PI;
const point = (x, y) => ({ x, y });
const offset = (p, dx, dy) => point(p.x + dx, p.y + dy);
const mix = (a, b, t) => a + (b - a) * t;
const between = (a, b, t) => point(mix(a.x, b.x, t), mix(a.y, b.y, t));

function progress(stage, start, end) {
  const t = Math.min(1, Math.max(0, (stage - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Each interval covers the particle movement after the camera finds its subject.
// The enthalpy diagram uses the same fraction to reveal the step's energy change.
const atomizationWindows = [null, [0.36, 0.92], [1.68, 1.97]];
const actionWindows = {
  NaCl: [...atomizationWindows, [2.60, 2.94], [3.29, 3.83], [4.32, 4.94]],
  MgO: [...atomizationWindows, [2.60, 2.94], [3.21, 3.84], [4.29, 4.83], [5.39, 5.91], [6.32, 6.94]],
};

export function particleActionProgress(step, stage, compound = 'NaCl') {
  return step ? progress(stage, ...actionWindows[compound][step]) : 0;
}

// A small patch of bcc sodium, projected along three non-collinear axes.
// Draw the body centres and corner sites back to front, without covalent bonds.
function metalSite(i, j, k) {
  return point(90 + 37 * i + 20 * j, 178 + 10 * i - 17 * j - 37 * k);
}
const sodiumSites = [];
const surface = metalSite(3, 1, 2);
for (const depth of [1, 0.5, 0]) {
  const bodyCentre = depth === 0.5;
  for (let z = bodyCentre ? 0.5 : 0; z <= 2; z++) {
    for (let i = bodyCentre ? 0.5 : 0; i <= 3; i++) {
      if (depth === 1 && i === 3 && z === 2) continue; // the tracked surface atom
      sodiumSites.push({ ...metalSite(i, depth, z), depth });
    }
  }
}

const palettes = {
  Na: ['#fff3bd', '#ffc668', '#c07232', '#673a21', '#fbd598', '#36220b'],
  Cl: ['#deffb3', '#a8e378', '#57a552', '#245638', '#c5f69e', '#133618'],
  Mg: ['#f1edff', '#c7bdff', '#867ec5', '#423d78', '#d5ceff', '#211c43'],
  O: ['#ffdfce', '#ff9e86', '#d85e60', '#743648', '#ffbaaa', '#401725'],
  electron: ['#ffffff', '#acf8ff', '#56cadd', '#24849e', '#c4fcff', '#06353c'],
};

// Magnesium has hexagonally close-packed metal layers. B sites sit over the
// triangular hollows of A; the top A layer repeats the bottom layer.
const magnesiumSites = [];
for (let layer = 0; layer < 3; layer++) {
  for (let j = 2; j >= 0; j--) {
    for (let i = 0; i < 4; i++) {
      if (i === 3 && j === 2 && layer === 2) continue; // tracked surface atom
      const b = layer % 2;
      magnesiumSites.push({ ...offset(surface,
        32 * (i - 3) + 14 * (j - 2) + b * 46 / 3,
        7 * (i - 3) - 14 * (j - 2) - 28 * (layer - 2) - b * 7 / 3), depth: j / 2 });
    }
  }
}

const materials = {
  NaCl: { metal: 'Na', nonmetal: 'Cl', sites: sodiumSites, metalName: 'sodium', gasName: 'chlorine', charge: 1 },
  MgO: { metal: 'Mg', nonmetal: 'O', sites: magnesiumSites, metalName: 'magnesium', gasName: 'oxygen', charge: 2 },
};

function ball(ctx, location, radius, kind, label = '', tracked = false) {
  const { x, y } = location;
  const [glint, face, shade, edge, rim, ink] = palettes[kind];
  const fill = ctx.createRadialGradient(x - radius * 0.34, y - radius * 0.36, radius * 0.04, x, y, radius);
  fill.addColorStop(0, glint);
  fill.addColorStop(0.43, face);
  fill.addColorStop(0.84, shade);
  fill.addColorStop(1, edge);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = tracked ? 1.5 : 0.8;
  ctx.strokeStyle = tracked ? '#fff9e7' : rim;
  ctx.stroke();
  if (label) {
    ctx.fillStyle = ink;
    const labelSize = label.length > 3 ? 0.68 : label.length > 2 ? 0.82 : 0.94;
    ctx.font = `700 ${radius * labelSize}px system-ui, sans-serif`;
    ctx.fillText(label, x, y + 0.4);
  }
}

function line(ctx, a, b, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function tag(ctx, text, location, color, scale) {
  ctx.font = `600 ${Math.max(11, Math.min(20, 14 * Math.sqrt(scale))) / scale}px system-ui, sans-serif`;
  ctx.lineWidth = 4 / scale;
  ctx.strokeStyle = '#000';
  ctx.strokeText(text, location.x, location.y);
  ctx.fillStyle = color;
  ctx.fillText(text, location.x, location.y);
}

function gasBond(ctx, left, right, kind) {
  if (kind === 'Cl') {
    line(ctx, left, right, '#c7f7ab', 4.2);
    return;
  }
  const angle = Math.atan2(right.y - left.y, right.x - left.x);
  const dx = -3 * Math.sin(angle), dy = 3 * Math.cos(angle);
  line(ctx, offset(left, dx, dy), offset(right, dx, dy), '#ffbaaa', 2.2);
  line(ctx, offset(left, -dx, -dy), offset(right, -dx, -dy), '#ffbaaa', 2.2);
}

function molecule(ctx, center, angle, kind) {
  const dx = 18 * Math.cos(angle);
  const dy = 18 * Math.sin(angle);
  const left = offset(center, -dx, -dy);
  const right = offset(center, dx, dy);
  gasBond(ctx, left, right, kind);
  ball(ctx, left, 14, kind);
  ball(ctx, right, 14, kind);
}

const view = (center, width, height) => ({ ...center, width, height });
function framing(stage, keys) {
  let last = keys[0];
  for (const next of keys.slice(1)) {
    if (next[0] >= stage) {
      const t = progress(stage, last[0], next[0]);
      return view(between(last[1], next[1], t),
        mix(last[1].width, next[1].width, t), mix(last[1].height, next[1].height, t));
    }
    last = next;
  }
  return last[1];
}

function createLayout(compact) {
  const gas = compact ? point(353, 283) : point(485, 132);
  const metalAtom = compact ? point(291, 116) : point(311, 110);
  const nonmetalAtom = offset(gas, -66, 23);
  const partner = offset(gas, 67, -22);
  const electron = compact ? offset(metalAtom, 39, 39) : offset(between(metalAtom, nonmetalAtom, 0.47), 0, -14);
  const secondElectron = offset(electron, -10, -29);
  const crystal = compact ? point(300, 455) : point(401, 350);
  const overview = compact ? view(point(271, 235), 440, 350) : view(point(345, 143), 630, 276);
  const metalClose = view(between(surface, metalAtom, 0.24), 256, 156);
  const dissociated = view(gas, 205, 126);
  const ionized = view(between(metalAtom, electron, 0.4), 145, 112);
  const captured = view(offset(nonmetalAtom, 8, -2), 138, 88);
  const overviewToIonization = [
    [0, overview], [0.36, metalClose], [1, view(between(surface, metalAtom, 0.62), 253, 154)],
    [1.27, overview], [1.58, view(gas, 168, 112)], [1.73, view(gas, 168, 112)], [2, dissociated],
    [2.29, view(between(metalAtom, gas, 0.5), 360, compact ? 245 : 175)], [2.62, ionized], [3, ionized],
  ];
  const captureWide = view(between(metalAtom, nonmetalAtom, 0.52), 245, compact ? 220 : 146);
  // Keep the remaining free electron on screen after the first O attachment.
  const oxygenWithElectron = view(between(nonmetalAtom, secondElectron, 0.5), 185, compact ? 250 : 135);
  function approachCrystal(start) {
    return [
      [start + 0.29, view(between(metalAtom, crystal, 0.50), 380, compact ? 410 : 330)],
      [start + 0.81, view(offset(crystal, 0, 30), 305, 210)],
      [start + 1, view(offset(crystal, 0, 47), 254, 192)],
    ];
  }
  const cameras = {
    NaCl: [...overviewToIonization, [3.31, captureWide], [3.85, captured], [4, captured], ...approachCrystal(4)],
    MgO: [...overviewToIonization, [4, ionized], [4.28, captureWide], [4.86, oxygenWithElectron],
      [5.38, oxygenWithElectron], [5.92, captured], [6, captured], ...approachCrystal(6)],
  };
  const gasNeighbors = [
    offset(gas, compact ? 17 : -75, compact ? -75 : -66),
    offset(gas, compact ? 96 : 65, compact ? -84 : -76),
    offset(gas, 112, 7), offset(gas, 46, 73),
  ];
  return { gas, gasNeighbors, metalAtom, nonmetalAtom, partner, freeSites: [electron, secondElectron], crystal, cameras };
}

const wideLayout = createLayout(false);
const compactLayout = createLayout(true);

function crystalSite(center, column, row) {
  return offset(center, (column - 2.5) * 30 - row * 5, column * 2.2 + row * 27);
}

function surroundingLattice(ctx, center, assemblyTime, material) {
  if (assemblyTime <= 0.13) return;
  ctx.save();
  ctx.globalAlpha = progress(assemblyTime, 0.13, 0.50);
  const drift = 1 - progress(assemblyTime, 0.35, 0.92);
  const magnitude = material.charge === 2 ? '2' : '';
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      if (row === 0 && (column === 2 || column === 3)) continue;
      const isMetal = (row + column) % 2 === 0;
      const site = crystalSite(center, column, row);
      const place = offset(site, drift * (column - 2.5) * 23, drift * (row - 1.5) * 28);
      ball(ctx, place, isMetal ? 12.5 : 15.5, isMetal ? material.metal : material.nonmetal, magnitude + (isMetal ? '+' : '−'));
    }
  }
  ctx.restore();
}

export function drawBornHaberScene(ctx, width, height, stage, compound = 'NaCl') {
  if (width <= 0 || height <= 0) return;
  const material = materials[compound];
  const { metal, nonmetal, charge } = material;
  const firstCapture = 3 + charge;
  const latticeStep = firstCapture + charge;
  const layout = width / height < 1.6 ? compactLayout : wideLayout;
  const { gas, gasNeighbors, metalAtom, nonmetalAtom, partner, freeSites, crystal } = layout;
  const camera = framing(stage, layout.cameras[compound]);
  const scale = Math.min(width / camera.width, height / camera.height);
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-camera.x, -camera.y);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Keep the sample visible for orientation as the camera singles out the reacting particles.
  const backgroundOpacity = 1 - 0.76 * progress(stage, 1.29, 1.65);
  ctx.save();
  ctx.globalAlpha = backgroundOpacity;
  for (const site of material.sites) ball(ctx, site, 17 - 0.9 * site.depth, metal);
  const separation = particleActionProgress(1, stage, compound);
  if (separation > 0) {
    ctx.save();
    ctx.globalAlpha = backgroundOpacity * separation;
    ctx.strokeStyle = palettes[metal][2];
    ctx.lineWidth = 1.1;
    ctx.setLineDash([2.5, 4]);
    ctx.beginPath();
    ctx.arc(surface.x, surface.y, 15.8, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  molecule(ctx, gasNeighbors[0], -0.61, nonmetal);
  molecule(ctx, gasNeighbors[1], 0.52, nonmetal);
  molecule(ctx, gasNeighbors[2], 1.07, nonmetal);
  molecule(ctx, gasNeighbors[3], -0.43, nonmetal);
  ctx.restore();
  const split = particleActionProgress(2, stage, compound);
  const docking = particleActionProgress(latticeStep, stage, compound);
  const left = between(between(offset(gas, -18.3, 4), nonmetalAtom, split), crystalSite(crystal, 3, 0), docking);
  const right = between(offset(gas, 18.3, -4), partner, split);
  if (split < 0.45) {
    ctx.save();
    ctx.globalAlpha = 1 - progress(split, 0.03, 0.45);
    gasBond(ctx, left, right, nonmetal);
    ctx.restore();
  }
  surroundingLattice(ctx, crystal, stage - (latticeStep - 1), material);
  ctx.save();
  ctx.globalAlpha = 1 - 0.76 * progress(stage, 2.13, 2.48);
  ball(ctx, right, 15, nonmetal, nonmetal);
  ctx.restore();

  // Each electron has one release site, one point in the gas and one capture
  // event. Both Mg electrons survive the camera changes between these events.
  const windows = actionWindows[compound];
  let electronsLost = 0, electronsGained = 0, cationRadius = 17, anionRadius = 15;
  for (let i = 0; i < charge; i++) {
    const detached = particleActionProgress(3 + i, stage, compound);
    const captureEnd = windows[firstCapture + i][1];
    if (detached >= 0.32) electronsLost++;
    if (stage >= captureEnd) electronsGained++;
    cationRadius -= (i === 0 ? 2.8 : 1.5) * detached;
    anionRadius += (i === 0 ? 4 : 2.5) * progress(stage, captureEnd, captureEnd + 0.10);
  }
  const metalIon = metal + ['', '⁺', '²⁺'][electronsLost];
  const nonmetalIon = nonmetal + ['', '⁻', '²⁻'][electronsGained];
  ctx.save();
  ctx.globalAlpha = 1 - 0.76 * progress(stage, 2.18, 2.59) * (1 - progress(stage, firstCapture - 0.95, firstCapture - 0.63));
  ball(ctx, left, mix(anionRadius, 15.5, docking), nonmetal, nonmetalIon, true);
  ctx.restore();

  const trackedMetal = between(between(surface, metalAtom, separation), crystalSite(crystal, 2, 0), docking);
  // The cation arcs around the spectator gas on its way to the left lattice site.
  trackedMetal.x -= 51 * Math.sin(Math.PI * docking);
  ball(ctx, trackedMetal, mix(cationRadius, 12.5, docking), metal, metalIon, true);
  for (let i = 0; i < charge; i++) {
    const releaseStart = windows[3 + i][0], captureEnd = windows[firstCapture + i][1];
    if (stage <= releaseStart - 0.09 || stage >= captureEnd) continue;
    const detached = particleActionProgress(3 + i, stage, compound);
    const attached = particleActionProgress(firstCapture + i, stage, compound);
    const electron = freeSites[i];
    const dx = electron.x - nonmetalAtom.x;
    const dy = electron.y - nonmetalAtom.y;
    const distance = Math.hypot(dx, dy);
    const captureSite = offset(nonmetalAtom, anionRadius * dx / distance, anionRadius * dy / distance);
    const releaseSite = offset(metalAtom, i === 0 ? 12 : 9, i === 0 ? -9 : -11);
    const e = between(between(releaseSite, electron, detached), captureSite, attached);
    ctx.save();
    ctx.globalAlpha = progress(stage, releaseStart - 0.09, releaseStart) * (1 - progress(stage, captureEnd - 0.04, captureEnd));
    ball(ctx, e, 5, 'electron', '−', true);
    if (detached > 0.55) tag(ctx, 'e⁻', offset(e, 0, i === 0 ? 12 : -12), '#b6f8ff', scale);
    ctx.restore();
  }

  if (stage <= 0.28 || (stage > 1.18 && stage < 1.42)) {
    tag(ctx, `${metal}(s) · ${material.metalName} metal`, point(158, 240), palettes[metal][4], scale);
    tag(ctx, `${nonmetal}₂(g) · ${material.gasName} gas`, offset(gas, 20, 112), palettes[nonmetal][4], scale);
  } else if (stage >= 0.84 && stage < 1.15) {
    tag(ctx, `${metal}(g)`, offset(trackedMetal, 0, 31), palettes[metal][4], scale);
  } else if (stage >= 1.48 && stage <= 2.15) {
    if (split < 0.18) tag(ctx, `${nonmetal}₂(g)`, offset(gas, 0, 33), palettes[nonmetal][4], scale);
    if (split > 0.80) {
      tag(ctx, `${nonmetal}(g)`, offset(left, 0, 27), palettes[nonmetal][4], scale);
      tag(ctx, `${nonmetal}(g)`, offset(right, 0, 27), palettes[nonmetal][4], scale);
    }
  } else if (stage >= latticeStep - 0.07) {
    tag(ctx, `${compound}(s)`, offset(crystal, -8, 123), '#f5f3e9', scale);
  }
  ctx.restore();
}
