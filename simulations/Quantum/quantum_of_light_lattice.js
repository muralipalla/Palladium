// Three.js view of the exact allowed mode triples for the selected band.
(async () => {
  'use strict';
  const holder = document.getElementById('latticeScene');
  const status = document.getElementById('latticeStatus');
  const modeData = window.quantumLightModeData;
  if (!modeData) {
    status.textContent = 'The 3D lattice data could not be loaded; the numerical mode-count graphs remain available.';
    return;
  }

  try {
    const source = new URL('../../vendor/three/three.module.min.js', document.baseURI);
    const THREE = await import(source.href);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setClearColor(0x08131f, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    holder.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 500);
    const centre = new THREE.Vector3(16, 16, 16);
    let azimuth = .82;
    let elevation = .52;
    let distance = 160;
    let shellVisible = true;
    let points = null;
    let shells = [];

    function positionCamera() {
      const horizontal = distance * Math.cos(elevation);
      camera.position.set(centre.x + horizontal * Math.cos(azimuth), centre.y + distance * Math.sin(elevation), centre.z + horizontal * Math.sin(azimuth));
      camera.lookAt(centre);
    }

    function render() { renderer.render(scene, camera); }
    function resize() {
      const width = Math.max(1, holder.clientWidth);
      const height = Math.max(1, holder.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (camera.aspect < 1) distance = Math.max(distance, 160 / camera.aspect);
      positionCamera();
      render();
    }

    const grid = new THREE.GridHelper(50, 10, 0x39566c, 0x263d50);
    grid.position.set(25, 0, 25);
    scene.add(grid);
    const axes = [
      { end: [53, 0, 0], color: 0xff8f9f, label: 'nₓ' },
      { end: [0, 53, 0], color: 0xa0e8a6, label: 'nᵧ' },
      { end: [0, 0, 53], color: 0x78b5ff, label: 'n𝓏' }
    ];
    axes.forEach(axis => {
      const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(...axis.end)]);
      scene.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: axis.color })));
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(axis.label, 64, 32);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
      sprite.position.set(...axis.end);
      sprite.scale.set(6, 3, 1);
      scene.add(sprite);
    });

    function disposeBand() {
      if (points) {
        scene.remove(points);
        points.geometry.dispose();
        points.material.dispose();
        points = null;
      }
      shells.forEach(shell => {
        scene.remove(shell);
        shell.geometry.dispose();
        shell.material.dispose();
      });
      shells = [];
    }

    function makeShell(radius) {
      // Positive octant: Three.js sphere x = -r cos(phi) sin(theta).
      const geometry = new THREE.SphereGeometry(radius, 24, 14, Math.PI / 2, Math.PI / 2, 0, Math.PI / 2);
      const material = new THREE.MeshBasicMaterial({ color: 0xc6c7ff, wireframe: true, transparent: true, opacity: .12, depthWrite: false });
      const shell = new THREE.Mesh(geometry, material);
      shell.visible = shellVisible;
      scene.add(shell);
      return shell;
    }

    function renderBand() {
      disposeBand();
      const index = Number(document.getElementById('countBand').value);
      const entry = modeData.lattice[index];
      const totalTriples = entry.bulk + entry.boundary;
      const stride = Number(document.getElementById('latticeDensity').value);
      const visiblePoints = [];
      entry.slices.forEach((slice, nz) => slice.forEach(point => {
        let hash = (Math.imul(point.nx, 73856093) ^ Math.imul(point.ny, 19349663) ^ Math.imul(nz, 83492791)) >>> 0;
        hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
        hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
        hash = (hash ^ (hash >>> 16)) >>> 0;
        if (stride === 1 || hash % stride === 0) visiblePoints.push({ ...point, nz });
      }));
      renderer.domElement.dataset.band = String(index);
      renderer.domElement.dataset.triples = String(totalTriples);
      renderer.domElement.dataset.displayed = String(visiblePoints.length);
      const positions = new Float32Array(visiblePoints.length * 3);
      const colors = new Float32Array(visiblePoints.length * 3);
      const two = new THREE.Color(0x78e9fa);
      const one = new THREE.Color(0xffd275);
      let offset = 0;
      visiblePoints.forEach(point => {
        const nz = point.nz;
        positions.set([point.nx, point.ny, nz], offset);
        const color = point.polarizations === 2 ? two : one;
        colors.set([color.r, color.g, color.b], offset);
        offset += 3;
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const material = new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, opacity: .92, depthWrite: false });
      points = new THREE.Points(geometry, material);
      scene.add(points);
      const [low, high] = modeData.bands[index];
      shells = [makeShell(2 / high), makeShell(2 / low)];
      document.getElementById('latticeViewSummary').textContent = stride === 1
        ? `Showing all ${totalTriples.toLocaleString('en-US')} triples.`
        : `Showing ${visiblePoints.length.toLocaleString('en-US')} of ${totalTriples.toLocaleString('en-US')} triples for clarity; the mode count below includes every triple.`;
      render();
    }

    document.getElementById('countBand').addEventListener('change', renderBand);
    document.getElementById('densityBand').addEventListener('change', renderBand);
    document.getElementById('latticeDensity').addEventListener('change', renderBand);
    document.getElementById('latticeReset').addEventListener('click', () => { azimuth = .82; elevation = .52; distance = 160; resize(); });
    document.getElementById('latticeLeft').addEventListener('click', () => { azimuth -= .3; positionCamera(); render(); });
    document.getElementById('latticeRight').addEventListener('click', () => { azimuth += .3; positionCamera(); render(); });
    document.getElementById('latticeZoomIn').addEventListener('click', () => { distance = Math.max(75, distance * .82); positionCamera(); render(); });
    document.getElementById('latticeZoomOut').addEventListener('click', () => { distance = Math.min(320, distance / .82); positionCamera(); render(); });
    document.getElementById('latticeShell').addEventListener('click', event => {
      shellVisible = !shellVisible;
      shells.forEach(shell => { shell.visible = shellVisible; });
      event.currentTarget.setAttribute('aria-pressed', String(shellVisible));
      event.currentTarget.textContent = shellVisible ? 'Hide shell' : 'Show shell';
      render();
    });

    let drag = null;
    renderer.domElement.addEventListener('pointerdown', event => {
      drag = { x: event.clientX, y: event.clientY };
      renderer.domElement.setPointerCapture(event.pointerId);
    });
    renderer.domElement.addEventListener('pointermove', event => {
      if (!drag) return;
      azimuth -= (event.clientX - drag.x) * .008;
      elevation = Math.max(-1.2, Math.min(1.2, elevation + (event.clientY - drag.y) * .008));
      drag = { x: event.clientX, y: event.clientY };
      positionCamera();
      render();
    });
    renderer.domElement.addEventListener('pointerup', () => { drag = null; });
    renderer.domElement.addEventListener('pointercancel', () => { drag = null; });
    renderer.domElement.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      const note = document.createElement('p');
      note.className = 'lattice-status';
      note.textContent = 'The 3D graphics context was lost. The numerical mode counts remain available.';
      holder.replaceChildren(note);
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(holder);
    else window.addEventListener('resize', resize);
    positionCamera();
    resize();
    renderBand();
  } catch (error) {
    status.textContent = 'The 3D view is unavailable. The exact numerical mode counts remain available. If opening a local file, try the HTTPS lesson; otherwise check WebGL support.';
    holder.replaceChildren(status);
    console.error('Unable to initialize the 3D cavity-mode lattice:', error);
  }
})();
