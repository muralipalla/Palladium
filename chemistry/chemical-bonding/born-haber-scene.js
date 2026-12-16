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
const actionWindows = [
  null,
  [0.36, 0.92], // Na leaves the metal
  [1.68, 1.97], // Cl–Cl separates
  [2.60, 2.94], // electron leaves Na
  [3.29, 3.83], // Cl captures the electron
  [4.32, 4.94], // ions dock in the lattice
];

export function particleActionProgress(step, stage) {
  return step ? progress(stage, ...actionWindows[step]) : 0;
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
  electron: ['#ffffff', '#acf8ff', '#56cadd', '#24849e', '#c4fcff', '#06353c'],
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
    ctx.font = `700 ${radius * (label.length > 2 ? 0.82 : 0.94)}px system-ui, sans-serif`;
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

function molecule(ctx, center, angle) {
  const dx = 18 * Math.cos(angle);
  const dy = 18 * Math.sin(angle);
  const left = offset(center, -dx, -dy);
  const right = offset(center, dx, dy);
  line(ctx, left, right, '#b7e6a0', 4);
  ball(ctx, left, 14, 'Cl');
  ball(ctx, right, 14, 'Cl');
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
  const sodium = compact ? point(291, 116) : point(311, 110);
  const chlorine = offset(gas, -66, 23);
  const partner = offset(gas, 67, -22);
  const electron = compact ? offset(sodium, 39, 39) : offset(between(sodium, chlorine, 0.47), 0, -14);
  const crystal = compact ? point(300, 455) : point(401, 350);
  const overview = compact ? view(point(271, 235), 440, 350) : view(point(345, 143), 630, 276);
  const metalClose = view(between(surface, sodium, 0.24), 256, 156);
  const dissociated = view(gas, 205, 126);
  const ionized = view(between(sodium, electron, 0.4), 145, 112);
  const captured = view(offset(chlorine, 8, -2), 138, 88);
  const camera = [
    [0, overview], [0.36, metalClose], [1, view(between(surface, sodium, 0.62), 253, 154)],
    [1.27, overview], [1.58, view(gas, 168, 112)], [1.73, view(gas, 168, 112)], [2, dissociated],
    [2.29, view(between(sodium, gas, 0.5), 360, compact ? 245 : 175)], [2.62, ionized], [3, ionized],
    [3.31, view(between(sodium, chlorine, 0.52), 245, compact ? 220 : 146)], [3.85, captured], [4, captured],
    [4.29, view(between(sodium, crystal, 0.50), 380, compact ? 410 : 330)],
    [4.81, view(offset(crystal, 0, 30), 305, 210)], [5, view(offset(crystal, 0, 47), 254, 192)],
  ];
  const gasNeighbors = [
    offset(gas, compact ? 17 : -75, compact ? -75 : -66),
    offset(gas, compact ? 96 : 65, compact ? -84 : -76),
    offset(gas, 112, 7), offset(gas, 46, 73),
  ];
  return { gas, gasNeighbors, sodium, chlorine, partner, electron, crystal, camera };
}

const wideLayout = createLayout(false);
const compactLayout = createLayout(true);

function crystalSite(center, column, row) {
  return offset(center, (column - 2.5) * 30 - row * 5, column * 2.2 + row * 27);
}

function surroundingLattice(ctx, center, stage) {
  if (stage <= 4.13) return;
  ctx.save();
  ctx.globalAlpha = progress(stage, 4.13, 4.50);
  const drift = 1 - progress(stage, 4.35, 4.92);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      if (row === 0 && (column === 2 || column === 3)) continue;
      const isNa = (row + column) % 2 === 0;
      const site = crystalSite(center, column, row);
      const place = offset(site, drift * (column - 2.5) * 23, drift * (row - 1.5) * 28);
      ball(ctx, place, isNa ? 12.5 : 15.5, isNa ? 'Na' : 'Cl', isNa ? '+' : '−');
    }
  }
  ctx.restore();
}

export function drawBornHaberScene(ctx, width, height, stage) {
  if (width <= 0 || height <= 0) return;
  const layout = width / height < 1.6 ? compactLayout : wideLayout;
  const { gas, gasNeighbors, sodium, chlorine, partner, electron, crystal } = layout;
  const camera = framing(stage, layout.camera);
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
  for (const site of sodiumSites) ball(ctx, site, 17 - 0.9 * site.depth, 'Na');
  const separation = particleActionProgress(1, stage);
  if (separation > 0) {
    ctx.save();
    ctx.globalAlpha = backgroundOpacity * separation;
    ctx.strokeStyle = '#c6965a';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([2.5, 4]);
    ctx.beginPath();
    ctx.arc(surface.x, surface.y, 15.8, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  molecule(ctx, gasNeighbors[0], -0.61);
  molecule(ctx, gasNeighbors[1], 0.52);
  molecule(ctx, gasNeighbors[2], 1.07);
  molecule(ctx, gasNeighbors[3], -0.43);
  ctx.restore();
  const split = particleActionProgress(2, stage);
  const docking = particleActionProgress(5, stage);
  const initialCl = offset(gas, -18.3, 4);
  const left = between(between(initialCl, chlorine, split), crystalSite(crystal, 3, 0), docking);
  const right = between(offset(gas, 18.3, -4), partner, split);
  if (split < 0.45) {
    ctx.save();
    ctx.globalAlpha = 1 - progress(split, 0.03, 0.45);
    line(ctx, left, right, '#c7f7ab', 4.2);
    ctx.restore();
  }
  surroundingLattice(ctx, crystal, stage);
  ctx.save();
  ctx.globalAlpha = 1 - 0.76 * progress(stage, 2.13, 2.48);
  ball(ctx, right, 15, 'Cl', 'Cl');
  ctx.restore();
  const clCharged = stage >= 3.83;
  const clRadius = mix(15 + 4 * progress(stage, 3.83, 3.97), 15.5, docking);
  ctx.save();
  ctx.globalAlpha = 1 - 0.76 * progress(stage, 2.18, 2.59) * (1 - progress(stage, 3.05, 3.37));
  ball(ctx, left, clRadius, 'Cl', clCharged ? 'Cl⁻' : 'Cl', true);
  ctx.restore();

  const na = between(between(surface, sodium, separation), crystalSite(crystal, 2, 0), docking);
  // The cation arcs around the spectator gas on its way to the left lattice site.
  na.x -= 51 * Math.sin(Math.PI * docking);
  const naRadius = mix(mix(17, 14.2, progress(stage, 2.63, 2.86)), 12.5, docking);
  ball(ctx, na, naRadius, 'Na', stage >= 2.73 ? 'Na⁺' : 'Na', true);
  if (stage > 2.51 && stage < 3.83) {
    const detached = particleActionProgress(3, stage);
    const attached = particleActionProgress(4, stage);
    const dx = electron.x - chlorine.x;
    const dy = electron.y - chlorine.y;
    const distance = Math.hypot(dx, dy);
    const captureSite = offset(chlorine, 15 * dx / distance, 15 * dy / distance);
    const e = between(between(offset(sodium, 12, -9), electron, detached), captureSite, attached);
    ctx.save();
    ctx.globalAlpha = progress(stage, 2.51, 2.60) * (1 - progress(stage, 3.79, 3.83));
    ball(ctx, e, 5, 'electron', '−', true);
    if (detached > 0.55) tag(ctx, 'e⁻', offset(e, 0, -12), '#b6f8ff', scale);
    ctx.restore();
  }

  if (stage <= 0.28 || (stage > 1.18 && stage < 1.42)) {
    tag(ctx, 'Na(s) · sodium metal', point(158, 240), '#ffda9d', scale);
    tag(ctx, 'Cl₂(g) · chlorine gas', offset(gas, 20, 112), '#c4ee9c', scale);
  } else if (stage >= 0.84 && stage < 1.15) {
    tag(ctx, 'Na(g)', offset(na, 0, 31), '#ffda9d', scale);
  } else if (stage >= 1.48 && stage <= 2.15) {
    if (split < 0.18) tag(ctx, 'Cl₂(g)', offset(gas, 0, 33), '#c4ee9c', scale);
    if (split > 0.80) {
      tag(ctx, 'Cl(g)', offset(left, 0, 27), '#c4ee9c', scale);
      tag(ctx, 'Cl(g)', offset(right, 0, 27), '#c4ee9c', scale);
    }
  } else if (stage >= 4.93) {
    tag(ctx, 'NaCl(s)', offset(crystal, -8, 123), '#f5f3e9', scale);
  }
  ctx.restore();
}
