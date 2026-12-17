import * as THREE from "../../vendor/three/three.module.min.js";
import { vbAxes, vbHybridDirections, vbSiteOrbitals, vbInitialYaw, vbInitialTilt, vbSeparatedOffset,
  vbBondedOffset, vbCHSeparatedLength, vbCHBondLength, vbBondComponents, vbAllComponents, vbBondYaw, vbBondTilt } from "./models.js";
import { vbLobeProfile, vbSRadius, vbBondSurfaces, vbApproachPose } from "./valence-field.js";

const up = new THREE.Vector3(0, 1, 0);
const alongBond = new THREE.Vector3(1, 0, 0);
const phaseColors = [0x43dfe9, 0xffaf52];
const hydrogenOrbital = 0xbb9aff, axialSigma = 0x91f4a9;

function membrane(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tint: { value: new THREE.Color(color) }, visibility: { value: 1 } },
    vertexShader: `
      varying vec3 viewNormal;
      void main() {
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float visibility;
      varying vec3 viewNormal;
      void main() {
        vec3 n = normalize(viewNormal);
        float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 1.8);
        float light = max(0.0, dot(n, normalize(vec3(-0.50, 0.74, 0.64))));
        float gloss = pow(max(0.0, dot(n, normalize(vec3(-0.37, 0.49, 0.82)))), 54.0);
        vec2 fill = (n.xy - vec2(0.73, 0.18)) * vec2(14.0, 4.5);
        gloss += 0.35 * exp(-dot(fill, fill));
        vec3 surface = tint * (0.45 + 0.87 * light + 0.65 * rim);
        surface = mix(surface, vec3(0.94, 0.98, 1.0), 0.88 * gloss + 0.17 * rim);
        float opacity = 0.28 + 0.18 * light + 0.44 * rim + 0.44 * gloss;
        gl_FragColor = vec4(surface, visibility * min(opacity, 0.96));
        #include <colorspace_fragment>
      }`
  });
}

function lettering(text, color, outline) {
  const image = document.createElement("canvas");
  image.height = 96;
  image.width = text.length > 1 ? 36 + 46 * text.length : 96;
  const ctx = image.getContext("2d");
  ctx.font = "700 70px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (outline) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = outline;
    ctx.strokeText(text, image.width / 2, 48);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, image.width / 2, 48);
  const map = new THREE.CanvasTexture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false });
}

export function createVBModel() {
  const group = new THREE.Group(), sphere = new THREE.SphereGeometry(1, 64, 48);
  const lobes = {}, bondGroups = new Map(), geometries = new Map();
  for (const kind of ["p", "hybrid"]) {
    lobes[kind] = [0, 1].map(polarity => new THREE.LatheGeometry(
      vbLobeProfile(kind, polarity).points.map(([u, r]) => new THREE.Vector2(r, u)), 72
    ));
  }
  const plastic = color => new THREE.MeshPhongMaterial({ color, specular: 0xffffff, shininess: 75 });
  const hydrogen = plastic(0xf3f1e8), carbon = plastic(0x7288a9);
  const hSourceMaterial = membrane(hydrogenOrbital), chBondMaterial = membrane(hydrogenOrbital);
  const ink = { H: lettering("H", "#172338"), C: lettering("C", "#ffffff", "#35485c") };
  const signs = [lettering("+", "#f2ffff", "#273e50"), lettering("−", "#fff5e4", "#423348")];
  const bondLabels = new Map();
  function bondLettering(text) {
    if (!bondLabels.has(text)) bondLabels.set(text, lettering(text, "#ffffff", "#1b2b3d"));
    return bondLabels.get(text);
  }

  function makeShell(centre, polarity) {
    const mesh = new THREE.Mesh(sphere, membrane(phaseColors[polarity]));
    const sign = new THREE.Sprite(signs[polarity]);
    mesh.renderOrder = 1;
    sign.renderOrder = 2;
    centre.add(mesh, sign);
    return { mesh, sign };
  }

  const sites = [-1, 1].map(side => {
    const centre = new THREE.Group();
    const atom = new THREE.Mesh(sphere, carbon), label = new THREE.Sprite(ink.C);
    centre.add(atom, label);
    group.add(centre);
    // Four valence orbitals per carbon. Reuse their surfaces as the basis changes.
    const slots = Array.from({ length: 4 }, () => [makeShell(centre, 0), makeShell(centre, 1)]);
    const neighbours = Array.from({ length: 3 }, () => {
      const ball = new THREE.Mesh(sphere, hydrogen), tag = new THREE.Sprite(ink.H);
      const cloud = new THREE.Mesh(sphere, hSourceMaterial), bond = new THREE.Mesh(sphere, chBondMaterial);
      const partner = new THREE.Group(), direction = new THREE.Vector3();
      ball.scale.setScalar(.19);
      tag.scale.setScalar(.23);
      cloud.scale.setScalar(vbSRadius);
      cloud.name = "H 1s";
      bond.name = "C–H σ";
      cloud.renderOrder = bond.renderOrder = 1;
      partner.add(ball, tag, cloud);
      centre.add(partner, bond);
      return { partner, tag, cloud, bond, direction };
    });
    return { side, centre, atom, label, slots, neighbours };
  });

  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)]),
    new THREE.LineDashedMaterial({ color: 0xa4bacb, dashSize: .085, gapSize: .065 })
  );
  axis.computeLineDistances();
  group.add(axis);
  let activeBonds = [], sourceShells = [];

  function geometryOf(surface) {
    if (geometries.has(surface)) return geometries.get(surface);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(surface.positions, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(surface.normals, 3));
    geometry.setIndex(surface.indices);
    geometries.set(surface, geometry);
    return geometry;
  }

  function combinedSurfaces(kind, component) {
    const key = kind + component;
    if (bondGroups.has(key)) return bondGroups.get(key);
    const result = new THREE.Group();
    result.name = ["σ", "π₁", "π₂"][component];
    result.rotation.x = component === 2 ? Math.PI / 2 : 0;
    for (const surface of vbBondSurfaces(kind)) {
      const polarity = Number(surface.sign < 0);
      const mesh = new THREE.Mesh(geometryOf(surface), membrane(phaseColors[polarity]));
      mesh.renderOrder = 1;
      result.add(mesh);
      for (const loop of surface.section) {
        const mark = new THREE.Sprite(signs[polarity]);
        mark.userData.polarity = polarity;
        const [x, y] = loop.reduce(([sx, sy], [px, py]) => [sx + px, sy + py], [0, 0]);
        mark.position.set(x / loop.length, y / loop.length, 0);
        mark.scale.setScalar(.20);
        mark.renderOrder = 2;
        result.add(mark);
      }
    }
    result.visible = false;
    group.add(result);
    bondGroups.set(key, result);
    return result;
  }

  function setModel(example, stage, component, focus) {
    const isH = example.atom === "H", bonded = stage === "bonded";
    for (const bond of activeBonds) bond.visible = false;
    activeBonds = bonded ? vbBondComponents(example, component).map(i => {
      const bond = combinedSurfaces(isH ? "s" : i ? "p" : "hybrid", i);
      const together = component === vbAllComponents;
      bond.userData.opacity = together && i ? .66 : 1;
      if (i === 0) bond.children[0].material.uniforms.tint.value.set(together ? axialSigma : phaseColors[0]);
      for (const mark of bond.children.filter(child => child.isSprite)) {
        const polarity = mark.userData.polarity;
        const symbol = !i ? "σ" : (example.pi === 1 ? "π" : bond.name) + (polarity ? "⁻" : "⁺");
        mark.material = together ? bondLettering(symbol) : signs[polarity];
        const image = mark.material.map.image, height = together ? .27 : .20;
        mark.scale.set(height * image.width / image.height, height, 1);
      }
      return bond;
    }) : [];
    sourceShells = [];
    for (const { side, atom, label, slots, neighbours } of sites) {
      atom.scale.setScalar(isH ? .255 : .235);
      atom.material = isH ? hydrogen : carbon;
      label.material = ink[example.atom];
      label.scale.setScalar(isH ? .32 : .29);
      const orbitals = vbSiteOrbitals(example, stage, component, side, focus);
      slots.forEach((pair, i) => {
        const orbital = orbitals[i];
        pair.forEach(({ mesh, sign }, polarity) => {
          mesh.visible = sign.visible = Boolean(orbital && !(orbital.kind === "s" && polarity));
          if (!mesh.visible) return;
          const spherical = orbital.kind === "s";
          const direction = new THREE.Vector3(...orbital.direction);
          if (polarity) direction.negate();
          mesh.geometry = spherical ? sphere : lobes[orbital.kind][polarity];
          mesh.quaternion.setFromUnitVectors(up, direction);
          mesh.scale.setScalar(spherical ? vbSRadius : 1);
          const axisColor = stage === "unbonded" && orbital.axis && vbAxes[orbital.axis].color;
          const highlightSigma = bonded && component === vbAllComponents && orbital.kind === "hybrid" && orbital.direction[0] === -side && !polarity;
          mesh.material.uniforms.tint.value.set(axisColor || (highlightSigma ? axialSigma : phaseColors[polarity]));
          sign.scale.setScalar(orbital.kind === "hybrid" && polarity ? .15 : .21);
          const markAt = spherical ? .66 * vbSRadius : vbLobeProfile(orbital.kind, polarity).centre;
          sign.position.copy(direction).multiplyScalar(markAt);
          const marked = !(orbital.kind === "hybrid" && polarity);
          sourceShells.push({ mesh, sign, marked });
        });
      });
      const hDirections = stage !== "unbonded" && !isH ? vbHybridDirections(example, side).slice(1) : [];
      neighbours.forEach(({ partner, direction, bond }, i) => {
        partner.visible = i < hDirections.length;
        bond.visible = false;
        if (!partner.visible) return;
        direction.fromArray(hDirections[i]);
        if (bonded) {
          bond.geometry = geometryOf(vbBondSurfaces("ch")[0]);
          bond.position.copy(direction).multiplyScalar(vbCHBondLength / 2);
          bond.quaternion.setFromUnitVectors(alongBond, direction);
        }
      });
    }
    axis.visible = bonded && component > 0;
  }

  function setApproach(fraction) {
    const { close, combined } = vbApproachPose(fraction);
    const offset = vbSeparatedOffset + (vbBondedOffset - vbSeparatedOffset) * close;
    const distance = vbCHSeparatedLength + (vbCHBondLength - vbCHSeparatedLength) * close;
    hSourceMaterial.uniforms.visibility.value = 1 - combined;
    chBondMaterial.uniforms.visibility.value = combined;
    for (const { centre, side, neighbours } of sites) {
      centre.position.x = side * offset;
      for (const { partner, cloud, bond, direction } of neighbours) {
        if (!partner.visible) continue;
        partner.position.copy(direction).multiplyScalar(distance);
        cloud.visible = combined < 1;
        bond.visible = combined > 0;
      }
    }
    axis.scale.x = offset;
    for (const { mesh, sign, marked } of sourceShells) {
      mesh.visible = combined < 1;
      mesh.material.uniforms.visibility.value = 1 - combined;
      sign.visible = marked && combined < .5;
    }
    for (const bond of activeBonds) {
      bond.visible = combined > 0;
      for (const object of bond.children) {
        if (object.isMesh) object.material.uniforms.visibility.value = combined * bond.userData.opacity;
        else object.visible = combined > .75;
      }
    }
  }

  function faceLabels(towardsCamera) {
    for (const { atom, label, neighbours } of sites) {
      label.position.copy(towardsCamera).multiplyScalar(atom.scale.x + .006);
      for (const { partner, tag } of neighbours) {
        if (partner.visible) tag.position.copy(towardsCamera).multiplyScalar(.196);
      }
    }
  }
  return { group, setModel, setApproach, faceLabels };
}

export function createVBViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setClearColor(0x000000);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-4, 4, 2, -2, .1, 40);
  const model = createVBModel();
  scene.add(model.group, camera, new THREE.HemisphereLight(0xf1f5ff, 0x28354a, 1.05));
  const key = new THREE.DirectionalLight(0xfff6de, 1.80), rim = new THREE.DirectionalLight(0xa1d7ff, 1.05);
  key.position.set(-4, 6, 4);
  rim.position.set(5, 2, -1);
  scene.add(key, rim);

  const direction = new THREE.Vector3();
  const initialYaw = vbInitialYaw, initialTilt = vbInitialTilt;
  let yaw = initialYaw, tilt = initialTilt, close = 0, hasHydrogens = false, defaultView = true, drag, lastWidth = 0, lastHeight = 0;
  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    if (width !== lastWidth || height !== lastHeight) {
      renderer.setSize(width, height, false);
      lastWidth = width;
      lastHeight = height;
    }
    if (defaultView) {
      yaw = initialYaw + (vbBondYaw - initialYaw) * close;
      tilt = initialTilt + (vbBondTilt - initialTilt) * close;
    }
    direction.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
    camera.position.copy(direction).multiplyScalar(12);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    // Leave room for the three axes when the pair is separated, then zoom in
    // slightly as the centres approach. Both π components use the same view.
    const aspect = width / height;
    const margin = hasHydrogens ? (vbCHSeparatedLength + vbSRadius + .10 - 1.98) * (1 - close) : 0;
    const fullHeight = Math.max((vbSeparatedOffset + 1.98 + margin) / aspect, 1.92 + margin + vbSeparatedOffset * Math.abs(camera.matrixWorld.elements[4]));
    const halfHeight = Math.max(1.84, fullHeight / (1 + .44 * close));
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.right = halfHeight * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    model.faceLabels(direction);
    renderer.render(scene, camera);
  }

  function setView(view) {
    defaultView = view === "reset";
    yaw = view === "end" ? Math.PI / 2 : view === "side" ? 0 : initialYaw;
    tilt = view === "reset" ? initialTilt : 0;
    draw();
  }
  function rotate(dx, dy) {
    defaultView = false;
    yaw -= dx;
    tilt = THREE.MathUtils.clamp(tilt + dy, -Math.PI / 2 + .015, Math.PI / 2 - .015);
    draw();
  }
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const step = Math.PI / Math.max(140, canvas.clientHeight);
    rotate((event.clientX - drag.x) * step, (event.clientY - drag.y) * step);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("keydown", event => {
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") setView("reset");
    else if (steps[event.key]) rotate(steps[event.key][0] * Math.PI / 12, steps[event.key][1] * Math.PI / 12);
    else return;
    event.preventDefault();
  });
  new ResizeObserver(draw).observe(canvas.parentElement);
  return {
    setView,
    setModel(example, stage, component, focus) {
      hasHydrogens = example.atom === "C" && stage !== "unbonded";
      model.setModel(example, stage, component, focus);
    },
    setApproach(fraction) { close = vbApproachPose(fraction).close; model.setApproach(fraction); draw(); }
  };
}
