import { scattering } from './scattering.js';
import { initFoilExperiment } from './foil.js';

const $ = id => document.getElementById(id);
const scope = $('encounter');
const bInput = $('impact');
const eInput = $('energy');
const launch = $('launch');
const impactPresets = scope.closest('section').querySelectorAll('[data-impact]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const aqua = '#7af5df';
const gold = '#ffca68';
let state, view, frame = 0, phase = 'preview', started = 0, duration;

function drawing(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const pixelW = Math.round(w * ratio), pixelH = Math.round(h * ratio);
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return {ctx, w, h};
}

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function arrow(ctx, x, y, angle, color, size = 7) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * .65, -size * .55);
  ctx.lineTo(-size * .45, 0);
  ctx.lineTo(-size * .65, size * .55);
  ctx.fill();
  ctx.restore();
}

function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function text(ctx, value, x, y, color, size = 12, align = 'left') {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function makeView() {
  const w = scope.clientWidth, h = scope.clientHeight;
  const scale = Math.min(w / 510, h / 410);
  const cx = .54 * w, cy = .75 * h;
  function pixel(u) {
    const {x, y} = state.model.point(u);
    return {x: cx + x * scale, y: cy - y * scale};
  }
  // From periapsis, each branch crosses the frame once for this field of view.
  function boundary(direction) {
    let inner = 0, outer = 12;
    for (let i = 0; i < 30; i++) {
      const mid = (inner + outer) / 2, p = pixel(direction * mid);
      // The incoming marker and its label start just inside the left edge.
      if (p.x >= (direction < 0 ? 12 : 0) && p.x <= w && p.y >= 0 && p.y <= h) inner = mid;
      else outer = mid;
    }
    return direction * inner;
  }
  const first = boundary(-1), last = boundary(1);
  return {cx, cy, scale, pixel, first, last, t0: state.model.scaledTime(first), t1: state.model.scaledTime(last)};
}

function path(ctx, end, color, width) {
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const p = view.pixel(view.first + (end - view.first) * i / 200);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function draw(u) {
  const {ctx, w, h} = drawing(scope);
  const {cx, cy, scale, pixel, first, last} = view;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  const beamY = cy - state.b * scale;
  ctx.setLineDash([5, 5]);
  line(ctx, 0, beamY, w * .16, beamY, '#73869b');
  ctx.setLineDash([]);
  if (state.b > 0) {
    const x = w * .14;
    line(ctx, x, cy, cx, cy, '#334458');
    line(ctx, x, cy, x, beamY, '#b4bfd0');
    for (const y of [cy, beamY]) line(ctx, x - 4, y, x + 4, y, '#b4bfd0');
    text(ctx, 'b', x - 8, (beamY + cy) / 2 + 3, '#d9e7f5', 13, 'right');
  }
  const scaleX = w - 14, scaleY = h - 17, length = 50 * scale;
  line(ctx, scaleX - length, scaleY, scaleX, scaleY, '#9caec0');
  for (const x of [scaleX - length, scaleX]) line(ctx, x, scaleY - 3, x, scaleY + 3, '#9caec0');
  text(ctx, '50 fm', scaleX, scaleY - 7, '#b8c8d6', 11, 'right');

  if (phase !== 'preview') {
    path(ctx, u, aqua, 2.7);
    for (const mark of [first * .84, last * .56]) {
      if (mark > u) continue;
      const p = pixel(mark), q = pixel(mark + .002);
      arrow(ctx, p.x, p.y, Math.atan2(q.y - p.y, q.x - p.x), aqua, 6);
    }
  }
  const radius = Math.max(4, Math.min(9, 9 * scale));
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 3.1);
  glow.addColorStop(0, '#ffca68'); glow.addColorStop(.36, '#b57c2678'); glow.addColorStop(1, '#b57c2600');
  dot(ctx, cx, cy, radius * 3.1, glow);
  dot(ctx, cx, cy, radius, gold);
  line(ctx, cx - radius * .5, cy, cx + radius * .5, cy, '#41270e', 1.5);
  line(ctx, cx, cy - radius * .5, cx, cy + radius * .5, '#41270e', 1.5);
  text(ctx, 'Au', cx, cy + radius + 17, gold, 13, 'center');
  if (phase !== 'done') {
    const p = pixel(u);
    dot(ctx, p.x, p.y, 7, '#60e5d547'); dot(ctx, p.x, p.y, 4, '#a6fff0');
    text(ctx, 'α', Math.max(20, p.x - 7), p.y - 10, aqua, 14, 'right');
  }
}

function angleDiagram() {
  const {ctx, w, h} = drawing($('angle-view'));
  if (phase !== 'done') return;
  const x = w * .5, y = h - 9, r = 34, angle = -state.model.angle;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  line(ctx, x - r, y, x + r, y, '#879dae');
  ctx.beginPath(); ctx.arc(x, y, 20, angle, 0); ctx.strokeStyle = '#7ea8af'; ctx.stroke();
  line(ctx, x, y, x + dx * r, y + dy * r, aqua, 2);
  arrow(ctx, x + dx * r, y + dy * r, angle, aqua, 5);
  dot(ctx, x, y, 3, gold);
}

function elapsedFrame(now) {
  const fraction = Math.min(1, Math.max(0, (now - started) / duration));
  if (fraction === 1) {
    finishEncounter();
    return;
  }
  const target = view.t0 + fraction * (view.t1 - view.t0);
  let l = view.first, r = view.last;
  for (let i = 0; i < 26; i++) {
    const mid = (l + r) / 2;
    if (state.model.scaledTime(mid) < target) l = mid;
    else r = mid;
  }
  draw((l + r) / 2);
  frame = requestAnimationFrame(elapsedFrame);
}

function resetEncounter() {
  cancelAnimationFrame(frame);
  const b = Number(bInput.value), energy = Number(eInput.value);
  state = {b, energy, model: scattering(b, energy)};
  view = makeView();
  phase = 'preview';
  launch.textContent = reducedMotion.matches ? 'Show completed path' : 'Launch α particle';
  $('b-out').textContent = b + ' fm';
  $('e-out').textContent = energy.toFixed(1) + ' MeV';
  bInput.setAttribute('aria-valuetext', b + ' femtometres');
  eInput.setAttribute('aria-valuetext', energy.toFixed(1) + ' megaelectronvolts');
  $('angle').textContent = '—';
  $('outcome').textContent = 'Launch the alpha particle to measure its deflection.';
  for (const preset of impactPresets) preset.setAttribute('aria-pressed', Number(preset.dataset.impact) === b);
  angleDiagram();
  draw(view.first);
}

function finishEncounter() {
  phase = 'done';
  launch.textContent = reducedMotion.matches ? 'Show completed path' : 'Replay α particle';
  const degrees = (state.model.angle * 180 / Math.PI).toFixed(1);
  $('angle').textContent = degrees + '°';
  const result = state.b === 0 ? 'The particle stops and reverses.' : state.model.angle > Math.PI / 2 ? 'The particle returns toward the source.' : 'The particle leaves in the forward half of the detector.';
  $('outcome').textContent = result + ' Deflection ' + degrees + '°. Closest approach ' + state.model.closest.toFixed(1) + ' fm.';
  angleDiagram();
  draw(view.last);
}

function launchParticle() {
  cancelAnimationFrame(frame);
  if (reducedMotion.matches) {
    finishEncounter();
    return;
  }
  phase = 'playing';
  launch.textContent = 'Restart α particle';
  $('angle').textContent = '—';
  $('outcome').textContent = 'Alpha particle in flight.';
  angleDiagram();
  // A common slowdown factor preserves the relative speed at different energies.
  duration = 5.2 * (view.t1 - view.t0) / Math.sqrt(state.energy / 5);
  started = performance.now();
  elapsedFrame(started);
}

function nuclearModel() {
  const {ctx, w, h} = drawing($('atom'));
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const cx = w * .49, cy = h * .50;
  for (const [fx, fy] of [[.14,.33],[.28,.75],[.48,.17],[.59,.84],[.71,.29],[.84,.65]]) {
    const x = w * fx, y = h * fy;
    dot(ctx, x, y, 6.5, '#549dde');
    line(ctx, x - 3.4, y, x + 3.4, y, '#081827', 1.8);
  }
  dot(ctx, cx, cy, 8, gold);
  line(ctx, cx - 4, cy, cx + 4, cy, '#41270e', 1.6);
  line(ctx, cx, cy - 4, cx, cy + 4, '#41270e', 1.6);
  text(ctx, 'Nucleus', cx + 13, cy + 3, gold);
  text(ctx, 'Electron', w * .14 + 12, h * .33 + 3, '#a8d4ff');
}

bInput.addEventListener('input', resetEncounter);
eInput.addEventListener('input', resetEncounter);
for (const preset of impactPresets) {
  preset.addEventListener('click', () => { bInput.value = preset.dataset.impact; resetEncounter(); });
}
launch.addEventListener('click', launchParticle);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && phase === 'playing') {
    cancelAnimationFrame(frame);
    finishEncounter();
  } else if (phase === 'preview') {
    resetEncounter();
  } else {
    launch.textContent = reducedMotion.matches ? 'Show completed path' : 'Replay α particle';
  }
});
new ResizeObserver(() => {
  view = makeView();
  if (phase !== 'playing') draw(phase === 'done' ? view.last : view.first);
  angleDiagram();
}).observe(scope);
new ResizeObserver(nuclearModel).observe($('atom'));
resetEncounter();
nuclearModel();

const foilExperiment = initFoilExperiment({
  canvas: $('foil'),
  runButton: $('foil-run'),
  resetButton: $('foil-reset'),
  zoomButton: $('foil-zoom'),
  status: $('foil-status'),
  onNucleus() {
    resetEncounter();
    const heading = $('lab-title');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  },
});

$('back-to-foil').addEventListener('click', () => foilExperiment.reset());
