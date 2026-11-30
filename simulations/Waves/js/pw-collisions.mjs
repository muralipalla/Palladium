import { MODEL_LIMITS, collisionModel } from './particle-wave-model.mjs';
import { SOFT_SPHERE, createSoftCollision, gaussianDensity, softPotential } from './soft-sphere-model.mjs';
import { createPlot } from './particle-wave-plot.mjs';
import { createCollisionDisks } from './collision-disks.mjs';

const colors = ['#52e9ff', '#ffae72'];
const rigidDomain = [-8, 8];
const softDomain = [-4, 4];
const samples = (domain, fn) => Array.from({length: 301}, (_, i) => {
  const x = domain[0] + i * (domain[1] - domain[0]) / 300;
  return [x, fn(x)];
});

const collisionCard = (type, name, description) => `
  <article class="comparison-card" data-model="${type}">
    <h3>${name}</h3>
    <p>${description}</p>
    <div class="comparison-transport">
      <button type="button" data-action="play">Play</button>
      <button type="button" data-action="reset">Reset</button>
      <button type="button" data-action="closest">Closest approach</button>
    </div>
    <label class="comparison-slider">Time <output aria-hidden="true">0.00</output>
      <input type="range" min="0" step="any" value="0" aria-label="${name} time">
    </label>
    ${type === 'soft' ? `<label class="comparison-select">Interaction
      <select aria-label="Soft collision interaction">
        <option value="lj">Lennard–Jones</option>
        <option value="harmonic">Harmonic contact</option>
      </select></label>
      <label class="comparison-slider">Initial speed <output class="speed-value">0.80</output>
        <input class="speed-input" type="range" min="0.4" max="1.2" step="0.05" value="0.8" aria-label="Soft particle initial speed">
      </label>` : ''}
    <div class="comparison-figure">
      <svg class="comparison-plot"></svg>
      <svg class="comparison-disks"></svg>
    </div>
    <p class="comparison-caption"></p>
    ${type === 'soft' ? `<details class="comparison-potential"><summary>View interaction potential</summary>
      <svg class="comparison-energy"></svg><p>Dot marks U(r). Dashed line is the conserved total energy.</p>
      <label class="comparison-quadratic"><input type="checkbox"> Show quadratic near the Lennard–Jones minimum (violet)</label>
    </details>` : ''}
  </article>`;

function makeCard(root, type) {
  const soft = type === 'soft';
  const domain = soft ? softDomain : rigidDomain;
  const card = root.querySelector(`[data-model="${type}"]`);
  const graph = card.querySelector('.comparison-plot');
  const diskSvg = card.querySelector('.comparison-disks');
  const plot = createPlot(graph, {
    xDomain: domain, xTicks: soft ? [-4, -2, 0, 2, 4] : [-8, -4, 0, 4, 8],
    yDomain: soft ? [0, 1.7] : [0, 1.4], yTicks: soft ? [0, 0.5, 1, 1.5] : [0, 0.5, 1],
    xLabel: soft ? 'Position x / σ' : 'Position x', yLabel: 'Line mass density',
    title: soft ? 'Soft particle density' : 'Rigid particle density',
    description: soft ? 'Two Gaussian profiles narrow during close approach and recover on separation.' :
      'Two top-hat profiles approach, touch and rebound.',
  });
  const disks = createCollisionDisks(diskSvg, {
    domain, radius: soft ? SOFT_SPHERE.densityWidth : MODEL_LIMITS.collision.halfWidth, diffuse: soft,
  });
  const select = card.querySelector('select');
  const timeInput = card.querySelector('input[type=range]');
  const timeOutput = card.querySelector('output');
  const speed = card.querySelector('.speed-input');
  const speedOutput = card.querySelector('.speed-value');
  const quadratic = card.querySelector('.comparison-quadratic');
  const play = card.querySelector('[data-action=play]');
  const reset = card.querySelector('[data-action=reset]');
  const closest = card.querySelector('[data-action=closest]');
  const caption = card.querySelector('.comparison-caption');
  let run = soft ? createSoftCollision('lj') : null;
  let energyPlot;
  let t = 0;
  let request = 0;
  let previous;
  const duration = () => soft ? run.duration : MODEL_LIMITS.collision.tMax;

  if (soft) {
    energyPlot = createPlot(card.querySelector('.comparison-energy'), {
      xDomain: [0.7, 4.1], xTicks: [1, 2, 3, 4],
      yDomain: [-1.2, 1.72], yTicks: [-1, 0, 1],
      xLabel: 'Separation r / σ', yLabel: 'Energy / ε',
      title: 'Interaction potential and energy', description: 'The curve shows pair potential and the moving marker shows the current separation.',
    });
  }

  function draw() {
    timeInput.max = duration();
    timeInput.value = t;
    timeOutput.value = t.toFixed(2);
    if (soft) {
      const state = run.sample(t);
      const half = state.separation / 2;
      const width = SOFT_SPHERE.densityWidth * state.longitudinalStretch;
      const centers = [-half, half];
      const traces = centers.map((center, i) => ({
        points: samples(domain, x => gaussianDensity(x, center, width)), color: colors[i], width: 3,
        dash: i ? '6 3' : undefined, fill: true, fillOpacity: 0.28,
      }));
      plot.update({traces});
      disks.update(...centers, state.longitudinalStretch);
      caption.textContent = `Axial compression ${(100 * (1 - state.longitudinalStretch)).toFixed(1)}% · separation ${state.separation.toFixed(2)}σ`;
      const potential = samples([0.7, 4.1], r => softPotential(select.value, r).energy);
      const energyTraces = [
        {points: potential, color: colors[0], width: 2.5},
        {points: [[0.7, run.initialEnergy], [4.1, run.initialEnergy]], color: colors[1], dash: '6 4'},
      ];
      if (select.value === 'lj' && quadratic.querySelector('input').checked) {
        const minimum = SOFT_SPHERE.equilibrium;
        energyTraces.push({
          points: samples([0.86 * minimum, 1.27 * minimum], r => -1 + 36 / minimum ** 2 * (r - minimum) ** 2),
          color: '#d1bbff', dash: '3 5',
        });
      }
      energyPlot.update({traces: energyTraces, markers: [{x: state.separation, y: state.potential, color: '#ffffff', radius: 4}]});
    } else {
      const {left, right} = collisionModel(t);
      const trace = (body, index) => ({
        points: [[body.minX, 0], [body.minX, body.density], [body.maxX, body.density], [body.maxX, 0]],
        color: colors[index], width: 3, fill: true, fillOpacity: 0.28,
      });
      plot.update({traces: [trace(left, 0), trace(right, 1)]});
      disks.update(left.center, right.center);
      caption.textContent = `Gap ${(right.minX - left.maxX).toFixed(2)} · equal masses exchange velocities at contact`;
    }
  }

  function pause() {
    cancelAnimationFrame(request);
    request = 0;
    previous = undefined;
    play.textContent = 'Play';
  }

  function animate(now) {
    if (previous !== undefined) t = Math.min(duration(), t + Math.min((now - previous) / 1000, 0.08));
    previous = now;
    draw();
    if (t >= duration()) pause();
    else request = requestAnimationFrame(animate);
  }

  function seek(time) {
    pause();
    t = time;
    draw();
  }

  play.addEventListener('click', () => {
    if (request) return pause();
    if (t >= duration()) t = 0;
    play.textContent = 'Pause';
    request = requestAnimationFrame(animate);
  });
  reset.addEventListener('click', () => seek(0));
  closest.addEventListener('click', () => seek(soft ? run.closestTime : MODEL_LIMITS.collision.contactTime));
  timeInput.addEventListener('input', () => seek(Number(timeInput.value)));
  if (soft) select.addEventListener('change', () => {
    run = createSoftCollision(select.value, Number(speed.value));
    quadratic.hidden = select.value !== 'lj';
    seek(0);
  });
  if (soft) speed.addEventListener('input', () => {
    speedOutput.value = Number(speed.value).toFixed(2);
    run = createSoftCollision(select.value, Number(speed.value));
    seek(0);
  });
  if (soft) quadratic.querySelector('input').addEventListener('change', draw);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  draw();
}

export function mountCollisions(root) {
  const target = root.querySelector('#collision-lab');
  target.innerHTML = collisionCard('rigid', 'Rigid bodies', 'Top-hat densities and rigid spheres.') +
    collisionCard('soft', 'Soft particles', 'Gaussian densities compress during close approach.');
  makeCard(target, 'rigid');
  makeCard(target, 'soft');
}
