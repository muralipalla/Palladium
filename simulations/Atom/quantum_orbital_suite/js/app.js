import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  makeOrbitalProfile,
  sampleOrbitalCloud,
  orbitalLabel
} from './orbital-math.js';
import { makeOrbitalSurface } from './density-surface.js';
import { drawRadialPlot } from './plotting.js';

const dom = {
  viewer: document.getElementById('viewer'),
  nSlider: document.getElementById('nSlider'),
  lSlider: document.getElementById('lSlider'),
  mSlider: document.getElementById('mSlider'),
  nValue: document.getElementById('nValue'),
  lValue: document.getElementById('lValue'),
  mValue: document.getElementById('mValue'),
  modeSelect: document.getElementById('modeSelect'),
  resolutionSelect: document.getElementById('resolutionSelect'),
  pointSizeSlider: document.getElementById('pointSizeSlider'),
  opacitySlider: document.getElementById('opacitySlider'),
  scaleSlider: document.getElementById('scaleSlider'),
  pointSizeValue: document.getElementById('pointSizeValue'),
  opacityValue: document.getElementById('opacityValue'),
  scaleValue: document.getElementById('scaleValue'),
  rotXSlider: document.getElementById('rotXSlider'),
  rotYSlider: document.getElementById('rotYSlider'),
  rotZSlider: document.getElementById('rotZSlider'),
  rotXValue: document.getElementById('rotXValue'),
  rotYValue: document.getElementById('rotYValue'),
  rotZValue: document.getElementById('rotZValue'),
  regenerateButton: document.getElementById('regenerateButton'),
  cameraButton: document.getElementById('cameraButton'),
  orientationButton: document.getElementById('orientationButton'),
  snapshotButton: document.getElementById('snapshotButton'),
  autoRotateCheck: document.getElementById('autoRotateCheck'),
  axesCheck: document.getElementById('axesCheck'),
  orbitalLabel: document.getElementById('orbitalLabel'),
  statusText: document.getElementById('statusText'),
  radialPlot: document.getElementById('radialPlot'),
  radialDetails: document.getElementById('radialDetails')
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(48, 1, 0.05, 200);
camera.position.set(7.5, 5.2, 9.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(100, 100);
renderer.outputColorSpace = THREE.SRGBColorSpace;
dom.viewer.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);
controls.maxDistance = 80;
controls.minDistance = 2.5;

const orbitalGroup = new THREE.Group();
scene.add(orbitalGroup);

const axes = new THREE.AxesHelper(4.2);
scene.add(axes);

const nucleus = new THREE.Mesh(
  new THREE.SphereGeometry(0.09, 24, 24),
  new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x527fbf, emissiveIntensity: 0.55 })
);
orbitalGroup.add(nucleus);

// White light panels appear as soft reflections on the latex finish. Only
// the reflection map sees them, so the actual orbital background stays black.
function surfaceReflections() {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x10141c);
  function panel(width, height, x, y, z, intensity) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(intensity, intensity, intensity),
      side: THREE.DoubleSide
    });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    card.position.set(x, y, z);
    card.lookAt(0, 0, 0);
    studio.add(card);
  }
  panel(6, 3.2, -3, 6, 6, 4.2);
  panel(1.8, 6, 6, 2, 1, 2.4);
  panel(4, 2.5, 0, 3, -6, 2);
  const generator = new THREE.PMREMGenerator(renderer);
  const reflections = generator.fromScene(studio, 0.035, 0.1, 40, {size: 128});
  generator.dispose();
  for (const card of studio.children) {
    card.geometry.dispose();
    card.material.dispose();
  }
  return reflections;
}
let reflections;
// First find the nearest patch of the contour in each pixel. This keeps the
// rear of a torus or a lobe from blending over the surface facing the viewer.
const surfaceDepth = new THREE.MeshBasicMaterial({
  transparent: true, colorWrite: false, depthWrite: true
});
const cloudBehindSurface = new THREE.PointsMaterial({
  vertexColors: true, transparent: true, depthWrite: false,
  depthFunc: THREE.GreaterDepth, blending: THREE.AdditiveBlending
});
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
keyLight.position.set(4, 7, 9);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xc9e6ff, 0.9);
rimLight.position.set(-5, -1, -3);
scene.add(rimLight);

let cloudObject = null;
let surfaceObject = null;
let pendingTimer = null;
let profile = null;
const resolutions = {
  low: {points:8000, divisions:30},
  high: {points:35000, divisions:200}
};

function numberValue(element) {
  return Number(element.value);
}

function state() {
  return {
    n: numberValue(dom.nSlider),
    l: numberValue(dom.lSlider),
    m: numberValue(dom.mSlider),
    mode: dom.modeSelect.value,
    resolution: resolutions[dom.resolutionSelect.value],
    pointSize: numberValue(dom.pointSizeSlider),
    opacity: numberValue(dom.opacitySlider),
    visualScale: numberValue(dom.scaleSlider)
  };
}

function syncQuantumConstraints() {
  const n = numberValue(dom.nSlider);
  dom.lSlider.max = String(n - 1);
  if (numberValue(dom.lSlider) > n - 1) dom.lSlider.value = String(n - 1);

  const l = numberValue(dom.lSlider);
  dom.mSlider.min = String(-l);
  dom.mSlider.max = String(l);
  if (numberValue(dom.mSlider) < -l) dom.mSlider.value = String(-l);
  if (numberValue(dom.mSlider) > l) dom.mSlider.value = String(l);

  dom.nValue.value = dom.nSlider.value;
  dom.lValue.value = dom.lSlider.value;
  dom.mValue.value = dom.mSlider.value;

  dom.pointSizeValue.value = Number(dom.pointSizeSlider.value).toFixed(3);
  dom.opacityValue.value = Number(dom.opacitySlider.value).toFixed(2);
  dom.scaleValue.value = Number(dom.scaleSlider.value).toFixed(1);
}

function setStatus(message) {
  dom.statusText.textContent = message;
}

function disposeObject(object) {
  if (!object) return;
  if (object.geometry) object.geometry.dispose();
  if (object.material) object.material.dispose();
  orbitalGroup.remove(object);
}

function updateOrientation() {
  const rx = THREE.MathUtils.degToRad(numberValue(dom.rotXSlider));
  const ry = THREE.MathUtils.degToRad(numberValue(dom.rotYSlider));
  const rz = THREE.MathUtils.degToRad(numberValue(dom.rotZSlider));
  orbitalGroup.rotation.set(rx, ry, rz);

  dom.rotXValue.value = `${dom.rotXSlider.value}°`;
  dom.rotYValue.value = `${dom.rotYSlider.value}°`;
  dom.rotZValue.value = `${dom.rotZSlider.value}°`;
}

function updateVisibility() {
  const mode = dom.modeSelect.value;
  if (cloudObject) cloudObject.visible = (mode === 'cloud' || mode === 'both');
  if (surfaceObject) surfaceObject.visible = (mode === 'surface' || mode === 'both');
  axes.visible = dom.axesCheck.checked;
}

function updateCloud(count) {
  if (!cloudObject) {
    const geometry = new THREE.BufferGeometry();
    for (const attribute of ['position', 'color']) {
      geometry.setAttribute(attribute, new THREE.BufferAttribute(new Float32Array(resolutions.high.points * 3), 3));
    }
    cloudObject = new THREE.Points(geometry, new THREE.PointsMaterial({
      vertexColors:true, transparent:true, sizeAttenuation:true, depthWrite:false, blending:THREE.AdditiveBlending
    }));
    // Occluded points are composited underneath the surface. Points in front
    // are drawn after it. Both passes use the same probability samples.
    const behind = new THREE.Points(geometry, cloudBehindSurface);
    behind.renderOrder = 1;
    cloudObject.add(behind);
    cloudObject.renderOrder = 3;
    cloudObject.userData.sampled = 0;
    orbitalGroup.add(cloudObject);
  }
  const sampled = cloudObject.userData.sampled, geometry = cloudObject.geometry;
  if (count > sampled) {
    const extra = sampleOrbitalCloud(profile, count - sampled);
    const positions = geometry.getAttribute('position'), colors = geometry.getAttribute('color');
    positions.array.set(extra.positions, sampled * 3);
    colors.array.set(extra.colors, sampled * 3);
    positions.needsUpdate = colors.needsUpdate = true;
    cloudObject.userData.sampled = count;
    geometry.computeBoundingSphere();
  }
  geometry.setDrawRange(0, count);
}

function createSurface(divisions) {
  const surface = makeOrbitalSurface(profile, divisions);
  reflections ??= surfaceReflections();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(surface.vertices, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(surface.colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(surface.indices, 1));
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    transparent: true,
    roughness: 0.4,
    metalness: 0,
    specularIntensity: 0.55,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    envMap: reflections.texture,
    depthFunc: THREE.EqualDepth,
    depthWrite: false
  });

  surfaceObject = new THREE.Mesh(geometry, material);
  surfaceObject.add(new THREE.Mesh(geometry, surfaceDepth));
  surfaceObject.renderOrder = 2;
  surfaceObject.userData.divisions = divisions;
  orbitalGroup.add(surfaceObject);
}

function updateAppearance() {
  const params = state();
  if (cloudObject) {
    cloudObject.scale.setScalar(params.visualScale);
    cloudObject.material.size = params.pointSize;
    cloudObject.material.opacity = params.opacity;
    cloudBehindSurface.size = params.pointSize;
    cloudBehindSurface.opacity = params.opacity;
    cloudObject.children[0].visible = params.mode === 'both';
  }
  if (surfaceObject) {
    surfaceObject.scale.setScalar(params.visualScale);
    surfaceObject.material.opacity = params.opacity;
  }
}

function rebuildOrbital() {
  window.clearTimeout(pendingTimer);
  syncQuantumConstraints();
  const params = state();
  if (!profile || profile.n !== params.n || profile.l !== params.l || profile.m !== params.m) {
    disposeObject(cloudObject);
    disposeObject(surfaceObject);
    cloudObject = surfaceObject = null;
    profile = makeOrbitalProfile(params.n, params.l, params.m);
    dom.orbitalLabel.textContent = orbitalLabel(params.n, params.l, params.m);
    updateRadialPlot();
  }
  const {points, divisions} = params.resolution;
  const details = [];
  if (params.mode !== 'surface') {
    updateCloud(points);
    details.push(points.toLocaleString() + ' cloud points');
  }
  if (params.mode !== 'cloud') {
    if (surfaceObject?.userData.divisions !== divisions) {
      disposeObject(surfaceObject);
      createSurface(divisions);
    }
    details.push('Density surface at ' + profile.contourDensity.toExponential(2) + ' a₀⁻³');
  }
  updateAppearance();
  updateVisibility();
  setStatus(details.join(' · '));
}

function scheduleRebuild() {
  window.clearTimeout(pendingTimer);
  syncQuantumConstraints();
  setStatus('Preparing orbital…');
  pendingTimer = window.setTimeout(rebuildOrbital, 70);
}

function resize() {
  const rect = dom.viewer.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function resetCamera() {
  camera.position.set(7.5, 5.2, 9.5);
  controls.target.set(0, 0, 0);
  controls.update();
}

function resetOrientation() {
  dom.rotXSlider.value = '0';
  dom.rotYSlider.value = '0';
  dom.rotZSlider.value = '0';
  updateOrientation();
}

function saveSnapshot() {
  renderer.render(scene, camera);
  const link = document.createElement('a');
  const params = state();
  link.download = `orbital_${params.n}_${params.l}_${params.m}.png`;
  link.href = renderer.domElement.toDataURL('image/png');
  link.click();
}

['input', 'change'].forEach((eventName) => {
  dom.nSlider.addEventListener(eventName, scheduleRebuild);
  dom.lSlider.addEventListener(eventName, scheduleRebuild);
  dom.mSlider.addEventListener(eventName, scheduleRebuild);
  for (const control of [dom.pointSizeSlider, dom.opacitySlider, dom.scaleSlider]) {
    control.addEventListener(eventName, () => { syncQuantumConstraints(); updateAppearance(); });
  }
});

dom.modeSelect.addEventListener('change', scheduleRebuild);
dom.resolutionSelect.addEventListener('change', scheduleRebuild);
dom.regenerateButton.addEventListener('click', () => {
  disposeObject(cloudObject);
  cloudObject = null;
  rebuildOrbital();
});
dom.cameraButton.addEventListener('click', resetCamera);
dom.orientationButton.addEventListener('click', resetOrientation);
dom.snapshotButton.addEventListener('click', saveSnapshot);
dom.axesCheck.addEventListener('change', updateVisibility);

dom.rotXSlider.addEventListener('input', updateOrientation);
dom.rotYSlider.addEventListener('input', updateOrientation);
dom.rotZSlider.addEventListener('input', updateOrientation);

function updateRadialPlot() {
  if (profile && dom.radialDetails.open) {
    drawRadialPlot(dom.radialPlot, profile.n, profile.l, profile.viewRadius);
  }
}

dom.radialDetails.addEventListener('toggle', updateRadialPlot);
new ResizeObserver(resize).observe(dom.viewer);
new ResizeObserver(updateRadialPlot).observe(dom.radialPlot);

function animate() {
  requestAnimationFrame(animate);
  if (dom.autoRotateCheck.checked) orbitalGroup.rotation.y += 0.005;
  controls.update();
  renderer.render(scene, camera);
}

syncQuantumConstraints();
updateOrientation();
resize();
rebuildOrbital();
animate();
