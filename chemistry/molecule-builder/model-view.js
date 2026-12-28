// The 3D view reads the sketch but never edits it. Only load the larger
// chemistry bundle and Three.js when a learner asks to see a model.
function createMoleculeViewer(readState, updateExport) {
  "use strict";
  const $ = id => document.getElementById(id);
  const bench = document.querySelector(".workbench");
  const panel = $("model-view"), canvas = $("model-canvas"), status = $("model-status");
  const spin = $("spin"), hydrogens = $("hydrogens"), labels = $("model-labels");
  const full = $("fullscreen");
  const colours = {
    C: "#536785", H: "#f2f6ff", O: "#f34846", N: "#398eff", S: "#ffd23e",
    F: "#75e3ae", Cl: "#55cf67", Br: "#bb542f", I: "#b481ec"
  };
  const radii = { C: .36, H: .215, O: .34, N: .35, S: .42, F: .31, Cl: .41, Br: .45, I: .49 };
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, s) => a.map(v => v * s);
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const unit = a => mul(a, 1 / Math.hypot(...a));
  const cross = ([a,b,c], [x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
  const pointers = new Map();
  let active = false, expanded = false, worker, timer, offline, renderer, loading;
  let source, model, overlay, parts, coordinates, axes, radius, zoom, serial = 0;
  let spinning = false, frame, lastTime;

  function setFull(value) {
    expanded = value;
    bench.classList.toggle("expanded", value);
    const text = value ? "Exit full screen" : "Full screen";
    full.title = text;
    full.setAttribute("aria-label", text);
    full.querySelector("span").textContent = text;
    full.querySelector("use").setAttribute("href", value ? "#shrink" : "#expand");
    bench.scrollTop = 0;
  }
  function exitFull() {
    if (document.fullscreenElement === bench) document.exitFullscreen().catch(() => setFull(false));
    else setFull(false);
  }
  full.onclick = () => {
    if (expanded) { exitFull(); return; }
    // The fixed, viewport-sized workbench also works on phones that
    // restrict the native Fullscreen API to videos.
    setFull(true);
    if (document.fullscreenEnabled && bench.requestFullscreen) bench.requestFullscreen().catch(() => {});
  };
  document.addEventListener("fullscreenchange", () => setFull(document.fullscreenElement === bench));
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
    if (expanded) { e.preventDefault(); exitFull(); }
    else if (active) { e.preventDefault(); select(false); $("show-2d").focus(); }
  });

  function select(value) {
    if (value === active) return;
    active = value;
    panel.hidden = !value;
    bench.classList.toggle("model-mode", value);
    $("show-2d").setAttribute("aria-pressed", !value);
    $("show-3d").setAttribute("aria-pressed", value);
    updateExport();
    pointers.clear();
    if (active) {
      refresh();
      requestAnimationFrame(() => { if (active && model) paint(); });
    } else {
      setSpin(false);
      if (worker) { cancel(); source = null; }
    }
  }
  $("show-2d").onclick = () => select(false);
  $("show-3d").onclick = () => select(true);

  function cancel() {
    serial++;
    worker?.terminate();
    worker = null;
    clearTimeout(timer);
  }
  function script(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = () => reject(Error("The 3D resources could not load. Check the lesson files and try again."));
      document.head.append(el);
    });
  }
  function geometry(m) {
    if (location.protocol === "file:") {
      // Browsers block file workers and ES module imports on direct opens.
      offline ||= Promise.all([script("../../vendor/openchemlib/openchemlib-core.js"),
        script("model-geometry.js?v=3d-1")]);
      return offline.then(() => spatialModel(m));
    }
    return new Promise((resolve, reject) => {
      worker = new Worker("model-geometry.js?v=3d-1");
      timer = setTimeout(() => reject(Error("The model took too long. Try a smaller structure.")), 20000);
      worker.onerror = () => reject(Error("Could not load the 3D chemistry tools. Reopen the 3D view to retry."));
      worker.onmessage = ({ data }) => data.model ? resolve(data.model) : reject(Error(data.error));
      worker.postMessage(m);
    });
  }
  async function loadRenderer() {
    if (location.protocol !== "file:") {
      try {
        const THREE = await import("../../vendor/three/three.module.min.js");
        const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
        if (gl) return webGL(THREE, gl);
      } catch { /* Use the same coordinates on a software canvas. */ }
    }
    return software();
  }
  function controls(enabled) {
    for (const el of panel.querySelectorAll("button, input")) el.disabled = !enabled;
    updateExport();
  }
  async function refresh() {
    if (!active) return;
    const { m, locants, highlight } = readState();
    const key = JSON.stringify([locants, highlight, hydrogens.checked]);
    if (m === source) {
      if (model && key !== overlay) populate();
      return;
    }
    cancel();
    setSpin(false);
    source = m;
    model = null;
    controls(false);
    labels.replaceChildren();
    $("elements").replaceChildren();
    $("model-note").textContent = "";
    $("model-export-error").textContent = "";
    if (!Molecule.connected(m)) {
      status.textContent = "Join the fragments in the 2D drawing to see a model.";
      return;
    }
    status.textContent = "Building the 3D model…";
    const job = serial;
    try {
      const [data, display] = await Promise.all([geometry(m), loading ||= loadRenderer()]);
      if (job !== serial) return;
      model = data;
      renderer = display;
      $("model-note").textContent = model.unspecified ?
        "One possible arrangement is shown. Return to 2D to set the unspecified R/S or E/Z configuration." : "";
      status.textContent = "";
      reset();
      populate();
      controls(true);
    } catch (err) {
      if (job !== serial) return;
      model = source = null;
      status.textContent = err.message || "Unable to build this model. Return to the 2D drawing to check the structure.";
    } finally {
      if (job === serial) { clearTimeout(timer); worker?.terminate(); worker = null; }
    }
  }

  // Orient the longest heavy-atom span across the screen. The orthogonal
  // basis is always right handed, so rotating cannot mirror a stereocentre.
  function reset() {
    setSpin(false);
    zoom = 1;
    const points = model.atoms.map(p => [p.x, -p.y, -p.z]);
    let left = 0, right = 0, longest = 0;
    for (let i = 0; i < source.atoms.length; i++) for (let j = 0; j < i; j++) {
      const d = Math.hypot(...sub(points[i], points[j]));
      if (d > longest) { longest = d; left = j; right = i; }
    }
    if (source.atoms[left].x > source.atoms[right].x) [left, right] = [right, left];
    const x = longest ? unit(sub(points[right], points[left])) : [1,0,0];
    let z = cross(x, Math.abs(x[1]) > .9 ? [0,0,1] : [0,1,0]);
    for (const p of points.slice(0, source.atoms.length)) {
      const candidate = cross(x, sub(p, points[left]));
      if (Math.hypot(...candidate) > Math.hypot(...z)) z = candidate;
    }
    z = unit(z);
    if (z[2] < 0) z = mul(z, -1);
    axes = [x, cross(z, x), z];
    const aligned = points.map(p => axes.map(axis => dot(axis, p)));
    const middle = [0,1,2].map(i => {
      const values = aligned.map(p => p[i]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    coordinates = aligned.map(p => sub(p, middle));
    radius = Math.max(...coordinates.map((p,i) => Math.hypot(...p) + radii[model.atoms[i].el]));
    // Choose an initial camera angle that separates nearby atoms in the
    // projection. In particular, avoid looking straight down a C=O bond.
    let best, cost = Infinity;
    const angles = points.length > 100 ? [-.3] : [-.3, .3, -.6, .6, -.9, .9, -1.2, 1.2];
    for (const tilt of angles) for (const yaw of [.22,-.22,.48,-.48]) {
      axes = [[1,0,0], [0,1,0], [0,0,1]];
      rotate(yaw, tilt);
      const image = coordinates.map(p => [dot(axes[0], p), dot(axes[1], p)]);
      let loss = .06 * (tilt * tilt + yaw * yaw);
      for (let i = 1; i < image.length; i++) for (let j = 0; j < i; j++) {
        const heavy = i < source.atoms.length;
        const target = radii[model.atoms[i].el] + radii[model.atoms[j].el] + (heavy ? .5 : .18);
        const d = Math.hypot(image[i][0] - image[j][0], image[i][1] - image[j][1]);
        if (d < target) loss += (heavy ? 5 : 1) * (target - d) ** 2;
      }
      if (loss < cost) { cost = loss; best = axes; }
    }
    axes = best;
  }

  function populate() {
    const { locants, highlight } = readState();
    overlay = JSON.stringify([locants, highlight, hydrogens.checked]);
    labels.replaceChildren();
    $("elements").replaceChildren();
    const visible = i => hydrogens.checked || model.atoms[i].el !== "H";
    const seen = new Set();
    parts = [];
    model.atoms.forEach(({ el }, i) => {
      if (!visible(i)) return;
      if (!seen.has(el)) {
        const key = document.createElement("span");
        key.style.setProperty("--atom", colours[el]);
        key.textContent = el;
        $("elements").append(key);
        seen.add(el);
      }
      const part = { point: coordinates[i], radius: radii[el], color: colours[el] };
      if (locants[i]) {
        part.label = document.createElement("span");
        part.label.textContent = locants[i];
        labels.append(part.label);
      }
      parts.push(part);
    });
    for (const { a, b, order } of model.bonds) {
      if (!visible(a) || !visible(b)) continue;
      const direction = unit(sub(coordinates[b], coordinates[a]));
      let side = cross(direction, Math.abs(direction[2]) > .9 ? [0,1,0] : [0,0,1]);
      if (order === 2) {
        // Offset a double bond within the plane of its substituents.
        const neighbour = model.bonds.find(e => (e.a === a && e.b !== b) || (e.b === a && e.a !== b));
        if (neighbour) {
          const v = sub(coordinates[neighbour.a === a ? neighbour.b : neighbour.a], coordinates[a]);
          const plane = sub(v, mul(direction, dot(direction, v)));
          if (Math.hypot(...plane) > .1) side = plane;
        }
      }
      const gold = highlight[a] && highlight[b];
      for (let i = 0; i < order; i++) {
        const offset = mul(unit(side), (i - (order - 1) / 2) * (order === 2 ? .20 : .165));
        parts.push({ from: add(coordinates[a], offset), to: add(coordinates[b], offset),
          radius: order > 1 ? .056 : gold ? .118 : .086, color: gold ? "#ffb839" : "#adbed1" });
      }
    }
    renderer.build(parts);
    paint();
  }

  function rotate(yaw, tilt) {
    function turn(i, j, a) {
      const u = axes[i], v = axes[j], c = Math.cos(a), s = Math.sin(a);
      axes[i] = add(mul(u,c), mul(v,s));
      axes[j] = sub(mul(v,c), mul(u,s));
    }
    turn(0, 2, yaw);
    turn(1, 2, tilt);
  }
  function cameraScale(w, h) {
    // Yaw leaves the vertical extent and zoom fixed during automatic spin.
    const vertical = Math.max(1.5, ...coordinates.map((p,i) => Math.abs(dot(axes[1], p)) + radii[model.atoms[i].el]));
    return zoom * .43 * Math.min(w / radius, h / vertical, h * 1.65 / radius);
  }
  function renderFrame(w, h, scale, ratio) {
    const project = p => [w / 2 + dot(axes[0], p) * scale, h / 2 - dot(axes[1], p) * scale, dot(axes[2], p)];
    renderer.paint(w, h, scale, project, ratio);
    return project;
  }
  function paint() {
    if (!active || !model || !parts || !renderer) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const project = renderFrame(w, h, cameraScale(w, h), Math.min(2, devicePixelRatio));
    for (const part of parts) if (part.label) {
      const [x,y,z] = project(part.point);
      part.label.style.left = x + "px";
      part.label.style.top = y + "px";
      part.label.style.zIndex = Math.max(0, Math.round(100 + z * 4));
    }
  }

  // Capture synchronously before a name lookup or the next spin frame.
  // Render at print resolution and copy the WebGL buffer in the same task.
  // Temporarily back the camera out only if an atom would be cropped.
  function snapshot() {
    if (!active || !model || !renderer) throw Error("The 3D view is not ready.");
    const image = document.createElement("canvas");
    const w = image.width = 1920;
    const height = Math.round(w * Math.max(.52, Math.min(1, canvas.clientHeight / canvas.clientWidth)));
    const ctx = image.getContext("2d");
    const atoms = parts.filter(p => p.point);
    const extent = axis => Math.max(...atoms.map(p => Math.abs(dot(axes[axis], p.point)) + p.radius));
    const vertical = extent(1);
    const scale = Math.min(cameraScale(w, height), .45 * w / extent(0), .45 * height / vertical);
    // Trim excess paper above and below wide molecules on portrait screens.
    const h = image.height = Math.min(height, Math.ceil(2 * vertical * scale + 192));
    try {
      const project = renderFrame(w, h, scale, 1);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      // A fine edge separates light hydrogen spheres from the white paper.
      ctx.save();
      ctx.shadowColor = "#21345199";
      ctx.shadowBlur = 7;
      ctx.drawImage(canvas, 0, 0, w, h);
      ctx.restore();
      // Parent numbers are HTML overlays on screen. Project their anchors
      // again at export scale, drawing the closest labels last.
      const marks = atoms.filter(p => p.label).map(p => ({
        position: project(p.point), text: p.label.textContent
      })).sort((a,b) => a.position[2] - b.position[2]);
      const size = Math.min(42, Math.max(23, scale * .24));
      ctx.font = "bold " + size + "px Arial,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const { position: [x,y], text } of marks) {
        const width = ctx.measureText(text).width + size * .54;
        ctx.fillStyle = "#04101ce0";
        ctx.beginPath();
        ctx.roundRect(x - width / 2, y - size * .62, width, size * 1.24, size * .34);
        ctx.fill();
        ctx.fillStyle = "#ffe096";
        ctx.fillText(text, x, y + size * .05);
      }
      return image;
    } finally {
      paint();
    }
  }

  function webGL(T, gl) {
    const display = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    canvas.dataset.renderer = "three";
    const scene = new T.Scene(), group = new T.Group();
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 500);
    camera.position.z = 200;
    const key = new T.DirectionalLight(0xfff7ef, 2.25);
    key.position.set(-4, 6, 5);
    const rim = new T.DirectionalLight(0xc2e2ff, 2.4);
    rim.position.set(2, 3, -4);
    scene.add(group, key, rim, new T.HemisphereLight(0xf6faff, 0x9bb3d6, 1.5));
    const sphere = new T.SphereGeometry(1, 36, 24);
    const stick = new T.CylinderGeometry(1, 1, 1, 16);
    const materials = new Map(), up = new T.Vector3(0, 1, 0);
    let width, height, pixelRatio;
    return {
      build(items) {
        group.clear();
        for (const { point, from, to, radius, color } of items) {
          if (!materials.has(color)) materials.set(color, new T.MeshPhongMaterial({
            color, specular: 0x565c6b, shininess: 48
          }));
          const mesh = new T.Mesh(point ? sphere : stick, materials.get(color));
          if (point) {
            mesh.position.set(...point);
            mesh.scale.setScalar(radius);
          } else {
            const delta = sub(to, from);
            mesh.position.set(...mul(add(from, to), .5));
            mesh.quaternion.setFromUnitVectors(up, new T.Vector3(...unit(delta)));
            mesh.scale.set(radius, Math.hypot(...delta), radius);
          }
          group.add(mesh);
        }
      },
      paint(w, h, scale, project, ratio) {
        if (w !== width || h !== height || ratio !== pixelRatio) {
          display.setDrawingBufferSize(w, h, ratio);
          width = w; height = h; pixelRatio = ratio;
        }
        camera.right = w / (2 * scale);
        camera.left = -camera.right;
        camera.top = h / (2 * scale);
        camera.bottom = -camera.top;
        camera.updateProjectionMatrix();
        group.matrixAutoUpdate = false;
        group.matrix.set(...axes[0], 0, ...axes[1], 0, ...axes[2], 0, 0, 0, 0, 1);
        group.matrixWorldNeedsUpdate = true;
        display.render(scene, camera);
      }
    };
  }

  // Direct file opens and devices without WebGL2 can still rotate the same
  // XYZ model. Depth-sort the atoms and the two halves of each bond.
  function software() {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Graphics are unavailable in this browser. Try reopening the page.");
    canvas.dataset.renderer = "canvas";
    let items;
    return {
      build(parts) {
        items = parts.flatMap(part => {
          if (part.point) return [part];
          const mid = mul(add(part.from, part.to), .5);
          return [{ ...part, to: mid }, { ...part, from: mid }];
        });
      },
      paint(w, h, scale, project, ratio) {
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
          canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const layers = items.map(item => {
          const p = project(item.point || item.from), q = item.to && project(item.to);
          return { item, p, q, depth: q ? (p[2] + q[2]) / 2 : p[2] + item.radius };
        });
        for (const { item, p: [x,y], q } of layers.sort((a,b) => a.depth - b.depth)) {
          const r = scale * item.radius;
          ctx.beginPath();
          if (q) {
            ctx.lineCap = "round"; ctx.lineWidth = 2 * r; ctx.strokeStyle = item.color;
            ctx.moveTo(x, y); ctx.lineTo(q[0], q[1]); ctx.stroke();
          } else {
            const fill = ctx.createRadialGradient(x-r*.35, y-r*.4, 0, x, y, r);
            fill.addColorStop(0, "#ffffff"); fill.addColorStop(.3, item.color); fill.addColorStop(1, "#172741");
            ctx.fillStyle = fill; ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
          }
        }
      }
    };
  }

  function setSpin(on) {
    spinning = on;
    spin.setAttribute("aria-pressed", on);
    cancelAnimationFrame(frame);
    if (on) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    if (!spinning || !active) return;
    rotate(Math.min(50, now - lastTime) * .00062, 0);
    lastTime = now;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function magnify(factor) {
    zoom = Math.max(.35, Math.min(4, zoom * factor));
    paint();
  }
  spin.onclick = () => setSpin(!spinning);
  hydrogens.onchange = populate;
  $("model-minus").onclick = () => magnify(1 / 1.2);
  $("model-plus").onclick = () => magnify(1.2);
  $("model-reset").onclick = () => { reset(); paint(); };
  canvas.addEventListener("wheel", e => {
    if (!model) return;
    e.preventDefault();
    magnify(Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * .0015));
  }, { passive: false });
  canvas.onpointerdown = e => {
    if (!model || e.button !== 0) return;
    setSpin(false);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  function separation() {
    const [a,b] = pointers.values();
    return Math.max(1, Math.hypot(...sub(a,b)));
  }
  canvas.onpointermove = e => {
    const p = pointers.get(e.pointerId);
    if (!p || !model) return;
    const gap = pointers.size > 1 ? separation() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (gap) magnify(separation() / gap);
    else {
      rotate((e.clientX - p[0]) * .011, (p[1] - e.clientY) * .011);
      paint();
    }
  };
  canvas.onlostpointercapture = canvas.onpointerup = canvas.onpointercancel = e => pointers.delete(e.pointerId);
  canvas.onkeydown = e => {
    if (!model || e.ctrlKey || e.metaKey || e.altKey) return;
    const moves = { ArrowUp: [0,.15], ArrowDown: [0,-.15], ArrowLeft: [-.15,0], ArrowRight: [.15,0] };
    if (moves[e.key]) { setSpin(false); rotate(...moves[e.key]); paint(); }
    else if (e.key === "+" || e.key === "=") magnify(1.2);
    else if (e.key === "-") magnify(1 / 1.2);
    else if (e.key === "Home") { reset(); paint(); }
    else return;
    e.preventDefault();
  };
  new ResizeObserver(paint).observe(canvas);
  return { get active() { return active; }, get ready() { return active && !!model; }, refresh, snapshot };
}
