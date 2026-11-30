import * as THREE from '../../../vendor/three/three.module.min.js';
import { createPlot } from './particle-wave-plot.mjs';

const colorE = '#59e9ff';
const colorB = '#ffb77a';
const length = 12;
const count = 25;
const wavelength = 6;
const speed = 2;
const duration = 6;
const waveAt = (x, t) => Math.cos(2 * Math.PI * (x - speed * t) / wavelength);

export function mountEM3D(container) {
  container.innerHTML = `
    <div class="em3d-lab">
      <div class="em3d-scene" role="img" aria-label="Three-dimensional plane wave traveling in positive x. Cyan arrows show the electric field along y. Orange arrows show c times the magnetic field along z. The two fields are in phase."></div>
      <div class="em3d-legend"><span><i style="--swatch:${colorE}"></i>Electric field Eᵧ/E₀</span><span><i style="--swatch:${colorB}"></i>Magnetic field cB𝓏/E₀</span><span><i class="em3d-white"></i>Propagation +x</span></div>
      <p class="em3d-note">Arrow lengths show field magnitude, and directions show the sign. Drag to rotate the view. Both fields reverse together at each zero crossing.</p>
      <div class="em3d-controls"><button type="button" class="em3d-play">Play</button><button type="button" class="em3d-reset">Reset</button><label>Time <output aria-hidden="true">0.00</output><input type="range" min="0" max="6" step="0.01" value="0" aria-label="Electromagnetic wave time"></label></div>
      <p class="em3d-formula">Eᵧ/E₀ = cB𝓏/E₀ = cos[2π(x − ct)/λ]. The view samples a plane wave in vacuum, with scaled λ = 6 and c = 2.</p>
    </div>`;

  const sceneHolder = container.querySelector('.em3d-scene');
  const play = container.querySelector('.em3d-play');
  const reset = container.querySelector('.em3d-reset');
  const slider = container.querySelector('input');
  const clock = container.querySelector('output');
  const note = container.querySelector('.em3d-note');
  let time = 0;
  let request = 0;
  let last;
  let render;

  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setClearColor(0x05080f, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    sceneHolder.append(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    let azimuth = 0.9;
    let elevation = 0.45;
    function positionCamera() {
      const cosAzimuth = Math.cos(azimuth);
      const sinAzimuth = Math.sin(azimuth);
      const cosElevation = Math.cos(elevation);
      const sinElevation = Math.sin(elevation);
      const verticalScale = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.9;
      const horizontalScale = verticalScale * camera.aspect;
      let distance = 0;
      // The wave occupies the x-y and x-z planes. Fit their extrema at the
      // current orientation so rotation keeps all arrows inside the view.
      for (const x of [-6.45, 6.45]) {
        for (const [y, z] of [[-1.9, 0], [1.9, 0], [0, -1.9], [0, 1.9]]) {
          const towardCamera = cosElevation * cosAzimuth * x + sinElevation * y + cosElevation * sinAzimuth * z;
          const screenX = sinAzimuth * x - cosAzimuth * z;
          const screenY = -sinElevation * cosAzimuth * x + cosElevation * y - sinElevation * sinAzimuth * z;
          distance = Math.max(distance, towardCamera + Math.max(Math.abs(screenX) / horizontalScale, Math.abs(screenY) / verticalScale));
        }
      }
      camera.position.set(distance * cosElevation * cosAzimuth,
        distance * sinElevation, distance * cosElevation * sinAzimuth);
      camera.lookAt(0, 0, 0);
      camera.far = Math.max(100, distance + 20);
      camera.updateProjectionMatrix();
    }
    positionCamera();

    const origin = new THREE.Vector3(-length / 2 - 0.45, 0, 0);
    const axis = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, length + 0.9, 0xcdd9e7, 0.35, 0.16);
    scene.add(axis);
    const xCoords = Array.from({ length: count }, (_, i) => -length / 2 + i * length / (count - 1));
    const eArrows = [];
    const bArrows = [];
    for (const x of xCoords) {
      const base = new THREE.Vector3(x, 0, 0);
      const e = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), base, 1, colorE, 0.20, 0.12);
      const b = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), base, 1, colorB, 0.20, 0.12);
      eArrows.push(e);
      bArrows.push(b);
      scene.add(e, b);
    }
    const lineE = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: colorE }));
    const lineB = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: colorB }));
    scene.add(lineE, lineB);
    const lineSamples = 241;
    const ePoints = new Float32Array(lineSamples * 3);
    const bPoints = new Float32Array(lineSamples * 3);
    lineE.geometry.setAttribute('position', new THREE.BufferAttribute(ePoints, 3));
    lineB.geometry.setAttribute('position', new THREE.BufferAttribute(bPoints, 3));
    const amplitude = 1.9;

    function resize() {
      const w = Math.max(1, sceneHolder.clientWidth);
      const h = Math.max(1, sceneHolder.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      positionCamera();
      renderer.render(scene, camera);
    }
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(sceneHolder);
    else window.addEventListener('resize', resize);

    let drag = null;
    renderer.domElement.addEventListener('pointerdown', event => {
      drag = { x: event.clientX, y: event.clientY };
      renderer.domElement.setPointerCapture(event.pointerId);
    });
    renderer.domElement.addEventListener('pointermove', event => {
      if (!drag) return;
      azimuth -= (event.clientX - drag.x) * 0.007;
      elevation = Math.max(-1.15, Math.min(1.15, elevation + (event.clientY - drag.y) * 0.007));
      drag = { x: event.clientX, y: event.clientY };
      positionCamera();
      renderer.render(scene, camera);
    });
    const endDrag = () => { drag = null; };
    renderer.domElement.addEventListener('pointerup', endDrag);
    renderer.domElement.addEventListener('pointercancel', endDrag);

    render = () => {
      for (let i = 0; i < count; i++) {
        const field = waveAt(xCoords[i], time);
        for (const [arrow, unit] of [[eArrows[i], new THREE.Vector3(0, 1, 0)], [bArrows[i], new THREE.Vector3(0, 0, 1)]]) {
          const size = Math.abs(field) * amplitude;
          arrow.visible = size > 0.025;
          if (arrow.visible) {
            arrow.setDirection(unit.multiplyScalar(Math.sign(field)));
            arrow.setLength(size, Math.min(0.22, size * 0.35), Math.min(0.13, size * 0.22));
          }
        }
      }
      for (let i = 0; i < lineSamples; i++) {
        const x = -length / 2 + i * length / (lineSamples - 1);
        const f = waveAt(x, time) * amplitude;
        ePoints.set([x, f, 0], i * 3);
        bPoints.set([x, 0, f], i * 3);
      }
      lineE.geometry.attributes.position.needsUpdate = true;
      lineB.geometry.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
    };
    resize();
  } catch (error) {
    sceneHolder.innerHTML = '<svg class="em3d-fallback"></svg>';
    sceneHolder.removeAttribute('role');
    sceneHolder.removeAttribute('aria-label');
    note.textContent = 'The 3D view is unavailable in this browser. This graph shows the normalized electric and magnetic components in phase.';
    const plot = createPlot(sceneHolder.querySelector('svg'), {
      xDomain: [-6, 6], xTicks: [-6, -3, 0, 3, 6], xLabel: 'Position x',
      yDomain: [-1.2, 1.2], yTicks: [-1, 0, 1], yLabel: 'Normalized field component',
      title: 'Electromagnetic field components', description: 'Electric E_y and cB_z travel in phase along positive x.',
    });
    render = () => {
      const samples = Array.from({ length: 241 }, (_, i) => {
        const x = -6 + i * 12 / 240;
        return [x, waveAt(x, time)];
      });
      plot.update({ traces: [
        { points: samples, color: colorE, width: 4 },
        { points: samples, color: colorB, width: 2.5, dash: '6 6' },
      ] });
    };
  }

  function draw() {
    slider.value = time;
    clock.value = time.toFixed(2);
    render();
  }
  function pause() {
    cancelAnimationFrame(request);
    request = 0;
    last = undefined;
    play.textContent = 'Play';
  }
  function animate(now) {
    if (last !== undefined) time = Math.min(duration, time + Math.min((now - last) / 1000, 0.08));
    last = now;
    draw();
    if (time >= duration) pause();
    else request = requestAnimationFrame(animate);
  }
  play.addEventListener('click', () => {
    if (request) return pause();
    if (time >= duration) time = 0;
    play.textContent = 'Pause';
    request = requestAnimationFrame(animate);
  });
  reset.addEventListener('click', () => { pause(); time = 0; draw(); });
  slider.addEventListener('input', () => { pause(); time = Number(slider.value); draw(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  draw();
}
