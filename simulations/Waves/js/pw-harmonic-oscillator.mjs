const LEVELS = 5;
const COMPONENTS = [0.72, 0.52, 0.38, 0.24, 0.16];
const X_MIN = -4;
const X_MAX = 4;
const SAMPLE_COUNT = 180;

function hermite(n, x) {
  if (n === 0) return 1;
  if (n === 1) return 2 * x;
  let h0 = 1;
  let h1 = 2 * x;
  for (let order = 2; order <= n; order += 1) {
    const next = 2 * x * h1 - 2 * (order - 1) * h0;
    h0 = h1;
    h1 = next;
  }
  return h1;
}

function factorial(n) {
  let value = 1;
  for (let i = 2; i <= n; i += 1) value *= i;
  return value;
}

function eigenfunction(n, x) {
  const normalization = 1 / Math.sqrt(2 ** n * factorial(n) * Math.sqrt(Math.PI));
  return normalization * hermite(n, x) * Math.exp(-x * x / 2);
}

function pathFor(fn, baseline, scale) {
  const points = Array.from({ length: SAMPLE_COUNT + 1 }, (_, index) => {
    const x = X_MIN + (X_MAX - X_MIN) * index / SAMPLE_COUNT;
    const px = 230 + 510 * index / SAMPLE_COUNT;
    const py = baseline - scale * fn(x);
    return `${index === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`;
  });
  return points.join(' ');
}

function potentialPath() {
  const points = Array.from({ length: 61 }, (_, index) => {
    const x = -2.2 + 4.4 * index / 60;
    const px = 55 + 120 * (x + 2.2) / 4.4;
    const py = 280 - 40 * x * x;
    return `${index === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${Math.max(72, py).toFixed(2)}`;
  });
  return points.join(' ');
}

function energyLabel(n) {
  return `E${n} = ${n + 0.5} ħω`;
}

export function mountHarmonicOscillator(container) {
  if (!container) return;

  container.innerHTML = `
    <div class="pw-lab pw-harmonic-lab">
      <p class="pw-note">The one-dimensional quantum harmonic oscillator has discrete energies <i>E</i><sub>n</sub> = (n + ½)ℏω. Each level has a stationary wavefunction ψ<sub>n</sub>(x).</p>
      <div class="pw-harmonic-controls" role="group" aria-label="Quantum harmonic oscillator controls">
        <button type="button" class="pw-harmonic-play">Play evolution</button>
        <span class="pw-harmonic-control-label">Superposition components</span>
        ${Array.from({ length: LEVELS }, (_, n) => `<button type="button" class="pw-harmonic-level" data-level="${n}" aria-pressed="${n < 3}">n = ${n}</button>`).join('')}
      </div>
      <svg class="pw-harmonic-diagram" viewBox="0 0 800 545" role="img" aria-label="Quantum harmonic oscillator energy levels, stationary wavefunctions, evolving real wavefunction, time-dependent probability density, and a classical spring position marker.">
        <text class="pw-harmonic-heading" x="54" y="22">Potential and energy</text>
        <text class="pw-harmonic-heading" x="230" y="22">Stationary wavefunctions ψn(x)</text>
        <path class="pw-harmonic-axis" d="M 42 280 H 190 M 230 280 H 750"/>
        <path class="pw-harmonic-potential" d="${potentialPath()}"/>
        <text class="pw-harmonic-potential-label" x="112" y="70">U(x) = ½mω²x²</text>
        ${Array.from({ length: LEVELS }, (_, n) => {
          const y = 250 - n * 42;
          return `<path class="pw-harmonic-level-line" data-level-line="${n}" d="M 55 ${y} H 175"/><text class="pw-harmonic-energy-label" data-level-label="${n}" x="48" y="${y + 5}">${energyLabel(n)}</text><path class="pw-harmonic-wave-axis" d="M 230 ${y} H 740"/><path class="pw-harmonic-wave" data-wave="${n}" d=""/>`;
        }).join('')}
        <text class="pw-harmonic-x-label" x="735" y="296">x / x₀</text>
        <path class="pw-harmonic-super-axis" d="M 230 340 H 740"/>
        <path class="pw-harmonic-super-wave" d=""/>
        <text class="pw-harmonic-super-label" x="48" y="345">Re ψ(x,t)</text>
        <text class="pw-harmonic-super-label" x="48" y="362">evolving mix</text>
        <path class="pw-harmonic-probability-axis" d="M 230 495 H 740"/>
        <path class="pw-harmonic-probability" d=""/>
        <path class="pw-harmonic-classical-guide" d=""/>
        <circle class="pw-harmonic-classical-marker" cy="495" r="6"/>
        <text class="pw-harmonic-probability-label" x="48" y="490">TDPD |ψ(x,t)|²</text>
        <text class="pw-harmonic-probability-label" x="48" y="507">quantum probability density</text>
        <text class="pw-harmonic-classical-label" x="48" y="528">Classical spring: x₍cl₎(τ) = cos τ</text>
        <text class="pw-harmonic-x-label" x="735" y="511">x / x₀</text>
      </svg>
      <p class="pw-note pw-harmonic-status" aria-live="polite"></p>
    </div>`;

  const buttons = [...container.querySelectorAll('.pw-harmonic-level')];
  const playButton = container.querySelector('.pw-harmonic-play');
  const wavePaths = [...container.querySelectorAll('.pw-harmonic-wave')];
  const superPath = container.querySelector('.pw-harmonic-super-wave');
  const probabilityPathElement = container.querySelector('.pw-harmonic-probability');
  const classicalGuide = container.querySelector('.pw-harmonic-classical-guide');
  const classicalMarker = container.querySelector('.pw-harmonic-classical-marker');
  const status = container.querySelector('.pw-harmonic-status');
  let phase = 0;
  let animation = null;
  let lastTime = null;

  function render() {
    const active = buttons.map(button => button.getAttribute('aria-pressed') === 'true');
    wavePaths.forEach((path, n) => {
      const baseline = 250 - n * 42;
      path.setAttribute('d', pathFor(x => eigenfunction(n, x), baseline, 28));
      path.classList.toggle('is-active', active[n]);
    });
    const total = active.reduce((sum, isActive, n) => sum + (isActive ? COMPONENTS[n] : 0), 0);
    const normalization = total === 0 ? 1 : total;
    const realPart = x => active.reduce((sum, isActive, n) => sum + (isActive ? COMPONENTS[n] * Math.cos((n + 0.5) * phase) * eigenfunction(n, x) : 0), 0) / normalization;
    const imaginaryPart = x => active.reduce((sum, isActive, n) => sum - (isActive ? COMPONENTS[n] * Math.sin((n + 0.5) * phase) * eigenfunction(n, x) : 0), 0) / normalization;
    superPath.setAttribute('d', pathFor(realPart, 330, 54));
    probabilityPathElement.setAttribute('d', pathFor(x => realPart(x) ** 2 + imaginaryPart(x) ** 2, 495, 150));
    const classicalX = Math.cos(phase);
    const classicalPx = 230 + 510 * (classicalX - X_MIN) / (X_MAX - X_MIN);
    classicalGuide.setAttribute('d', `M ${classicalPx.toFixed(2)} 470 V 495`);
    classicalMarker.setAttribute('cx', classicalPx.toFixed(2));
    const selected = active.map((isActive, n) => isActive ? `n = ${n}` : '').filter(Boolean);
    status.textContent = selected.length
      ? `Shown below: ${selected.join(' + ')}. ${selected.length === 1 ? 'A single energy eigenstate has a stationary probability density.' : `Different energies make the superposition change in time. τ = ${phase.toFixed(2)}. Orange marks the classical spring position.`}`
      : 'Select one or more levels to build a superposition.';
  }

  function pause() {
    if (animation === null) return;
    cancelAnimationFrame(animation);
    animation = null;
    lastTime = null;
    playButton.textContent = 'Play evolution';
  }

  function advance(now) {
    if (lastTime !== null) phase = (phase + (now - lastTime) / 1000) % (2 * Math.PI);
    lastTime = now;
    render();
    animation = requestAnimationFrame(advance);
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    const isPressed = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!isPressed));
    render();
  }));
  playButton.addEventListener('click', () => {
    if (animation !== null) {
      pause();
      render();
      return;
    }
    playButton.textContent = 'Pause evolution';
    animation = requestAnimationFrame(advance);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animation !== null) {
      pause();
      render();
    }
  });
  render();
}
