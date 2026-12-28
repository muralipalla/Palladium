(() => {
  "use strict";
  const M = Molecule, D = Drawing;
  const $ = selector => document.querySelector(selector);
  const canvas = $("#canvas"), hint = $("#hint"), guide = $("dialog");
  const drawing = $("#drawing"), preview = $("#preview"), reveal = $("#reveal");
  const finish = $("#finish"), layout = $("#layout"), save = $("#export"), caption = $("#caption");
  const modelSave = $("#model-export"), modelCaption = $("#model-caption");
  const touch = matchMedia("(pointer: coarse)").matches;
  const click = touch ? "Tap" : "Click";
  const mint = "#66efce";
  const bondNames = ["", "Single", "Double", "Triple"];
  const ringNames = { r3: "Three-membered ring", r4: "Four-membered ring", r5: "Five-membered ring", r6: "Six-membered ring", benzene: "Benzene" };
  const examples = {
    alcohol: "Branched alcohol", ketone: "Cyclic ketone", enyne: "Double & triple",
    aromatic: "Aromatic acid", ester: "Ester", amine: "Branched amine"
  };
  const past = [], future = [];
  let m = M.empty(), tool = "1", answer = null, pending = false, drag = null, cursor = null;
  let layouts = null, layoutFailed = false, saving = false;
  let sites = [], focus = -1;
  let alkenes = [], focusBond = -1;
  let view = { x: 0, y: 0, scale: 1 };
  const width = () => canvas.clientWidth;
  const height = () => canvas.clientHeight;
  const bondTool = () => Boolean(Number(tool));
  const viewer = createMoleculeViewer(() => ({ m, ...displayOptions() }), updateExport);

  for (const [key, title] of Object.entries(ringNames)) {
    $("#rings .tools").insertAdjacentHTML("beforeend", '<button data-tool="' + key + '" title="' + title +
      '" aria-label="' + title + '">' + D.polygon(key) + '</button>');
  }
  for (const [key, [label, title, element]] of Object.entries(M.groups)) {
    const halogen = title === element;
    const color = element === "S" ? "sulfur" : ["NH2", "CN"].includes(key) ? "nitrogen" : "oxygen";
    const content = halogen ? '<b data-el="' + element + '">' + label + '</b>' :
      '<b class="' + color + '">' + label + '</b><small>' + title + '</small>';
    $(halogen ? "#halogens .tools" : "#groups .tools").insertAdjacentHTML("beforeend",
      '<button data-tool="' + key + '" title="Add ' + title + '">' + content + '</button>');
  }
  for (const [key, title] of Object.entries(examples)) {
    const button = document.createElement("button");
    button.innerHTML = D.thumbnail(M.example(key)) + title;
    button.addEventListener("click", () => {
      choose("1");
      commit(M.example(key), true);
      if (canvas.getBoundingClientRect().top < 0) canvas.scrollIntoView({ block: "center" });
    });
    $("#examples").append(button);
  }

  function warn(text) {
    hint.classList.add("warning");
    hint.textContent = text;
  }

  function instructions() {
    hint.classList.remove("warning");
    let message;
    if (tool === "finished") {
      const numbered = answer?.locants.length && $("#numbers").checked;
      const highlighted = answer?.locants.length && $("#highlight-parent").checked;
      const status = highlighted ? "Gold marks the parent structure. " :
        numbered ? "Gold numbers mark the parent atoms. " : "Finished. ";
      message = status + click + " an atom to resume drawing.";
      if (focus >= 0) message = "Set the highlighted bond’s direction below. " + click + " an atom to resume.";
      if (focusBond >= 0) message = focus >= 0 ? "Violet marks the C=C for E/Z. Green marks the bond for R/S." :
        "Compare the higher-priority group at each end of the violet C=C.";
      else if (focus < 0 && m.bonds.some(({ a, b, order }) => order === 2 &&
        m.atoms[a].el === "C" && m.atoms[b].el === "C" &&
        (M.neighbours(m, a).length === 1 || M.neighbours(m, b).length === 1))) {
        message = "No E/Z at =CH₂. Both groups at this end are hydrogen. " + click + " an atom to resume.";
      }
    } else if (tool === "move") message = "Drag an atom to reposition it, or drag empty space to pan.";
    else if (tool === "erase") message = click + " an atom or bond to remove it. Undo restores the last edit.";
    else if (M.isRing(tool)) {
      message = !m.atoms.length ? click + " to place the centre of the ring." :
        click + " an atom to attach a ring or a bond to share that edge.";
    } else if (M.groups[tool]) {
      message = m.atoms.length ? click + " a carbon to add " + M.groups[tool][0] + ", or aim from the green highlight by selecting empty space." :
        click + " to place a carbon with " + M.groups[tool][0] + " attached.";
    } else if (!m.atoms.length) message = bondNames[tool] + " bond selected. Each unlabelled end or corner represents a carbon atom.";
    else if (m.atoms.length === 1) message = click + " empty space to draw a " + bondNames[tool].toLowerCase() + " bond.";
    else if (tool !== "1") message = click + " a bond to make it " + bondNames[tool].toLowerCase() + " or empty space to extend.";
    else message = click + " empty space to extend or an atom to branch.";
    if (m.atoms.length && bondTool() && !touch) message += " Right-click or press Esc to finish.";
    hint.textContent = message;
    if (layoutFailed) warn("Couldn’t tidy this structure. Your sketch is unchanged. " + click + " an atom to resume.");
    if (m.atoms.length && !M.connected(m)) warn("Separate fragments. Choose Single and drag between atoms to join them, or undo the cut.");
  }

  function point(x, y) {
    return { x: (x - width() / 2) / view.scale + view.x, y: (y - height() / 2) / view.scale + view.y };
  }
  function local(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function fit(force = true) {
    if (!m.atoms.length || !width() || !height()) { view = { x: 0, y: 0, scale: 1 }; return; }
    const box = D.bounds(m);
    const scale = Math.min(force ? 1.25 : view.scale, (width() - 34) / (box.width + 105), (height() - 68) / (box.height + 88));
    if (!force && Math.abs(box.x - view.x) + box.width / 2 + 44 < width() / (2 * view.scale) &&
        (box.y - view.y + box.height / 2 + 44) * view.scale < height() / 2 - 58 &&
        (view.y - box.y + box.height / 2 + 44) * view.scale < height() / 2) return;
    // Keep tall structures clear of the export and zoom controls.
    const offset = Math.max(8, box.height / 2 + 44 - (height() / 2 - 58) / scale);
    view = { x: box.x, y: box.y + offset, scale };
  }
  function displayOptions() {
    // Both overlays use the same verified mapping, even when numbers are hidden.
    const parent = answer?.locants || [];
    return {
      labels: $("#labels").checked, sites, alkenes,
      locants: $("#numbers").checked ? parent : [],
      highlight: $("#highlight-parent").checked ? parent : []
    };
  }
  function render(scene = m) {
    viewer.refresh();
    const transform = "translate(" + width()/2 + " " + height()/2 + ") scale(" + view.scale + ") translate(" + -view.x + " " + -view.y + ")";
    drawing.setAttribute("transform", transform);
    preview.setAttribute("transform", transform);
    preview.replaceChildren();
    drawing.innerHTML = D.molecule(scene, {
      ...displayOptions(), focus, focusBond, alkenes: scene === m ? alkenes : [],
      selected: ["finished", "erase", "move"].includes(tool) ? -1 : scene.active
    });
    $(".empty").hidden = !!scene.atoms.length;
    const title = M.isRing(tool) ? click + " to place a ring" : M.groups[tool] ? click + " to place a carbon with " + M.groups[tool][0] :
      click + " to place your first carbon";
    $(".empty strong").textContent = title;
    $(".empty span").textContent = M.isRing(tool) ? "Choose a bond or functional group to build on it." :
      click + " again to build a chain, or choose a ring.";
  }
  function updateExport() {
    caption.disabled = save.disabled = !m.atoms.length || saving || !!pending;
    modelCaption.disabled = modelSave.disabled = !viewer.ready || saving || !!pending;
    $("#export span").textContent = pending === "export" ? "Checking…" : "Export PNG";
    $("#model-export span").textContent = pending === "export" ? "Checking…" : "Export 3D PNG";
  }
  function updateStereo() {
    const finished = tool === "finished";
    alkenes = M.alkeneSites(m);
    $("#ez").hidden = !finished || !alkenes.length;
    if ($("#ez").hidden) focusBond = -1;
    else {
      const active = alkenes.find(s => s.bond === focusBond) || alkenes[0];
      focusBond = active.bond;
      const title = alkenes.length > 1 ? "C=C " + (alkenes.indexOf(active) + 1) + " of " + alkenes.length : "Double bond";
      $("#ez-value").textContent = title + " · " + (active.ez || "Unassigned");
      $("#next-alkene").hidden = alkenes.length < 2;
      document.querySelectorAll("[data-geometry]").forEach(button => {
        button.setAttribute("aria-pressed", button.dataset.geometry === active.ez);
      });
    }
    sites = finished || m.atoms.some(a => a.parity) ? M.stereoSites(m) : [];
    const panel = $("#stereo");
    panel.hidden = !finished || !sites.length;
    if (panel.hidden) { focus = -1; return; }
    const current = sites.find(s => s.center === focus) || sites[0];
    focus = current.center;
    const title = sites.length > 1 ? "Centre " + (sites.indexOf(current) + 1) + " of " + sites.length :
      current.rs ? "Configuration" : "R/S";
    $("#configuration").textContent = title + " · " + (current.rs || "Unassigned");
    $("#next-center").hidden = sites.length < 2;
    document.querySelectorAll("[data-depth]").forEach(button => {
      button.setAttribute("aria-pressed", button.dataset.depth === current.direction);
    });
  }
  function update() {
    const blank = !m.atoms.length;
    $("#show-3d").disabled = blank;
    $("#back").disabled = !past.length;
    $("#forward").disabled = !future.length;
    $("#clear").disabled = blank;
    updateExport();
    updateStereo();
    const finished = tool === "finished";
    finish.hidden = !!layouts;
    layout.hidden = !layouts;
    $("#layout span").textContent = m === layouts?.original ? "Tidy layout" : "Original sketch";
    finish.disabled = blank || finished;
    finish.classList.toggle("finished", finished);
    $("#finish span").textContent = finished ? "Finished" : "Finish Drawing";
    $("#finish use").setAttribute("href", finished ? "#check" : "#hand");
    for (const button of document.querySelectorAll(".bar [data-tool]")) button.disabled = blank;
    $("#formula").textContent = blank ? "—" : M.formula(m);
    $("#answer").hidden = !answer;
    $("#name").textContent = answer?.name || "";
    $("#other").textContent = answer?.other ? "Also called " + answer.other : "";
    $("#numbering").hidden = !answer?.locants.length;
    if (answer?.locants.length) {
      const parent = answer.locants;
      const bonds = m.bonds.filter(({ a, b }) => parent[a] && parent[b]);
      const cyclic = bonds.length >= parent.filter(Boolean).length;
      $("#highlight-label").textContent = cyclic ? "Highlight parent ring" : "Highlight parent chain";
    }
    reveal.disabled = blank || !!pending;
    reveal.classList.toggle("showing", !!answer);
    $("#reveal span").textContent = pending === "reveal" ? "Checking name…" : answer ? "Hide name" : "Reveal IUPAC name";
    instructions();
    render();
  }
  function load(next, center) {
    Namer.cancel();
    pending = false;
    answer = null;
    layouts = null;
    layoutFailed = false;
    m = next;
    if (!m.atoms.length && ["finished", "erase", "move"].includes(tool)) choose("1");
    if (m.atoms.length) Namer.start().catch(() => {}); // Warm up during drawing. Reveal reports load failures.
    fit(center);
    update();
  }
  function commit(next, center = false) {
    past.push(m);
    if (past.length > 100) past.shift();
    future.length = 0;
    load(next, center);
  }
  function history(from, to) {
    if (!from.length) return;
    to.push(m);
    load(from.pop(), false);
  }
  function choose(key) {
    if (!m.atoms.length && ["erase", "move"].includes(key)) return;
    if (key !== "finished") {
      layouts = null;
      layoutFailed = false;
    }
    if (key !== "finished" && (answer || pending)) {
      Namer.cancel();
      pending = false;
      answer = null;
    }
    tool = key;
    canvas.dataset.mode = key;
    canvas.classList.remove("can-resume");
    document.querySelectorAll("[data-tool]").forEach(button => {
      button.setAttribute("aria-pressed", button.dataset.tool === key);
    });
    const panel = $('[data-tool="' + key + '"]')?.closest("section");
    if (panel?.parentNode === $("aside")) openPanel(panel.id);
    update();
  }
  // Keep the two views separate from chemical edit history. Repeated finish
  // and name requests should preserve the view the learner chose.
  function finishDrawing() {
    drag = null;
    if (tool !== "finished" && m.atoms.length) {
      try {
        const tidy = M.tidy(m);
        if (tidy.atoms.some((p, i) => M.distance(p, m.atoms[i]) > .1)) {
          layouts = { original: m, tidy };
          m = tidy;
        }
      } catch {
        layoutFailed = true;
      }
      fit();
    }
    choose(m.atoms.length ? "finished" : "1");
  }
  function openPanel(id) {
    document.querySelectorAll("[data-panel]").forEach(tab => {
      const visible = tab.dataset.panel === id;
      tab.setAttribute("aria-pressed", visible);
      $("#" + tab.dataset.panel).classList.toggle("open", visible);
    });
  }

  // Build an edit on a copy. Preview, click, drag and keyboard edits use the
  // same valence rules and either commit all atoms in a group or none of them.
  function edit(p, start = -1) {
    const { atom, bond } = D.hit(m, p, view.scale);
    const next = structuredClone(m);
    if (tool === "erase") {
      if (atom < 0 && bond < 0) return;
      M.erase(next, atom, bond);
    } else if (tool === "move") {
      if (atom >= 0) m.active = atom;
      return;
    } else if (bondTool()) {
      if (start >= 0) {
        if (start === atom) return;
        if (atom >= 0) {
          M.connect(next, start, atom, +tool);
          next.active = atom;
        } else next.active = M.add(next, p, "C", start, +tool);
      } else if (atom >= 0) {
        m.active = atom;
        return;
      } else if (bond >= 0) {
        if (next.bonds[bond].order === +tool) return;
        M.connect(next, next.bonds[bond].a, next.bonds[bond].b, +tool);
      } else next.active = M.add(next, p, "C", m.active, +tool);
    } else return M.place(next, tool, p, atom, bond);
    return M.validate(next);
  }

  function apply(p, start) {
    if (tool === "finished") {
      const { atom } = D.hit(m, p, view.scale);
      if (atom >= 0) {
        m.active = atom;
        choose("1");
      }
      return;
    }
    try {
      const next = edit(p, start);
      if (next) {
        commit(next);
        if (M.isRing(tool) || M.groups[tool]) choose("1");
      } else update();
    } catch (error) { preview.replaceChildren(); warn(error.message); }
  }

  function hover(p, keyboard = false) {
    const { atom, bond } = D.hit(m, p, view.scale);
    if (tool === "finished") {
      canvas.classList.toggle("can-resume", atom >= 0);
      preview.innerHTML = keyboard ? D.dot(p, 9 / view.scale, "none", 'stroke="#ffda84" stroke-width="2"') : "";
      return;
    }
    let ghost = "";
    const color = tool === "erase" ? "#ff929e" : mint;
    if (atom >= 0) ghost = D.dot(m.atoms[atom], 14, "none", 'stroke="' + color + '" stroke-width="2"');
    else if (bond >= 0) ghost = D.bondLines(m, m.bonds[bond], color, 5);
    if (m.atoms.length && (M.isRing(tool) || M.groups[tool] || (bondTool() && (drag?.atom >= 0 || (atom < 0 && bond < 0))))) {
      try {
        const next = edit(p, drag?.atom);
        if (next) {
          for (const edge of next.bonds.slice(m.bonds.length)) ghost += D.bondLines(next, edge, mint, 2);
          for (const a of next.atoms.slice(m.atoms.length)) ghost += D.dot(a, 4, mint);
        }
      } catch { /* Invalid preview. Explain the issue on click. */ }
    }
    if (keyboard) ghost += D.dot(p, 9 / view.scale, "none", 'stroke="#ffda84" stroke-width="2"');
    preview.innerHTML = '<g opacity=".75" stroke-dasharray="' + (atom >= 0 || bond >= 0 ? "none" : "5 5") + '">' + ghost + '</g>';
  }

  canvas.addEventListener("contextmenu", e => {
    if (!m.atoms.length) return;
    e.preventDefault();
    finishDrawing();
  });
  canvas.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    cursor = null;
    const from = local(e), p = point(from.x, from.y);
    drag = { from, atom: D.hit(m, p, view.scale).atom, original: { ...view }, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!e.isPrimary) return;
    const to = local(e), p = point(to.x, to.y);
    if (!drag) { hover(p); return; }
    if (M.distance(to, drag.from) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (tool === "move") {
      if (drag.atom < 0) {
        view.x = drag.original.x + (drag.from.x - to.x) / view.scale;
        view.y = drag.original.y + (drag.from.y - to.y) / view.scale;
        render();
      } else {
        const next = structuredClone(m);
        Object.assign(next.atoms[drag.atom], p);
        render(next);
      }
    } else if (bondTool()) hover(p);
  });
  canvas.addEventListener("pointerup", e => {
    if (!e.isPrimary || !drag) return;
    const to = local(e), p = point(to.x, to.y);
    const { atom, moved, from } = drag;
    drag = null;
    if (tool === "finished") {
      if (!moved && atom >= 0 && D.hit(m, p, view.scale).atom === atom) apply(p);
      return;
    }
    if (moved && tool === "move") {
      if (atom < 0) return;
      const next = structuredClone(m);
      Object.assign(next.atoms[atom], p);
      try { commit(M.validate(next, true)); } catch (error) { render(); warn(error.message); }
    } else if (moved && bondTool() && atom >= 0) apply(p, atom);
    else if (moved && bondTool() && !m.atoms.length) {
      const first = M.empty();
      M.add(first, point(from.x, from.y));
      first.active = M.add(first, p, "C", 0, +tool);
      try { commit(M.validate(first)); } catch (error) { warn(error.message); }
    } else apply(p);
  });
  canvas.addEventListener("pointercancel", () => { drag = null; render(); });
  canvas.addEventListener("pointerleave", () => preview.replaceChildren());
  canvas.addEventListener("blur", () => { cursor = null; preview.replaceChildren(); });

  function zoom(factor) {
    view.scale = Math.min(3, Math.max(.14, view.scale * factor));
    render();
  }
  $("#minus").onclick = () => zoom(1 / 1.25);
  $("#plus").onclick = () => zoom(1.25);
  $("#center").onclick = () => { fit(); render(); };
  $("#guide").onclick = () => guide.showModal();
  $("#labels").onchange = () => render();
  $("#numbering").onchange = () => { instructions(); render(); };
  $("#back").onclick = () => history(past, future);
  $("#forward").onclick = () => history(future, past);
  $("#clear").onclick = () => { choose("1"); commit(M.empty()); };
  finish.onclick = finishDrawing;
  layout.onclick = () => {
    m = m === layouts.original ? layouts.tidy : layouts.original;
    fit();
    update();
  };
  $("#next-center").onclick = () => {
    const index = sites.findIndex(s => s.center === focus);
    focus = sites[(index + 1) % sites.length].center;
    update();
  };
  function assignDepth(direction) {
    const site = sites.find(s => s.center === focus);
    if (!site || site.direction === direction) return;
    const refresh = answer || pending === "reveal";
    try {
      const next = M.setStereo(m, site, direction);
      // The alternate view needs the same parity, even if the projection
      // requires reversing the wedge. Never reuse a previous configuration.
      let alternate = null;
      if (layouts) {
        const original = m === layouts.original;
        const other = structuredClone(original ? layouts.tidy : layouts.original);
        other.atoms.forEach((a, i) => { a.parity = next.atoms[i].parity; });
        try {
          M.validate(other, true);
          alternate = original ? { original: next, tidy: other } : { original: other, tidy: next };
        } catch { /* A degenerate sketch cannot display the new configuration. */ }
      }
      commit(next);
      layouts = alternate;
      if (refresh) checkName("reveal");
      else update();
    } catch (error) { warn(error.message); }
  }
  document.querySelectorAll("[data-depth]").forEach(b => b.onclick = () => assignDepth(b.dataset.depth));
  $("#next-alkene").onclick = () => {
    const index = alkenes.findIndex(s => s.bond === focusBond);
    focusBond = alkenes[(index + 1) % alkenes.length].bond;
    update();
  };
  function assignGeometry(choice) {
    const site = alkenes.find(s => s.bond === focusBond);
    if (!site || site.ez === choice) return;
    const refresh = answer || pending === "reveal";
    try {
      const next = M.setAlkene(m, focusBond, choice);
      let alternate = null;
      if (layouts) {
        const original = m === layouts.original;
        const other = original ? layouts.tidy : layouts.original;
        const otherSite = M.alkeneSites(other).find(s => s.bond === focusBond);
        if (otherSite && (!choice || otherSite.geometry === choice)) {
          const synced = M.setAlkene(other, focusBond, choice);
          alternate = original ? { original: next, tidy: synced } : { original: synced, tidy: next };
        }
      }
      commit(next, true);
      layouts = alternate;
      if (refresh) checkName("reveal");
      else update();
    } catch (error) { warn(error.message); }
  }
  document.querySelectorAll("[data-geometry]").forEach(b => b.onclick = () => assignGeometry(b.dataset.geometry));
  $("#try-ez").onchange = event => {
    const key = event.target.value;
    event.target.value = "";
    try {
      let sample = M.example(key);
      if (key === "mixed") {
        sample = M.setStereo(sample, M.stereoSites(sample)[0], "away");
        sample = M.setAlkene(sample, 4, "E");
      } else if (key === "diene") sample = M.setAlkene(sample, 1, "Z");
      choose("1");
      commit(sample, true);
      finishDrawing();
      canvas.scrollIntoView({ block: "center" });
    } catch (error) { warn(error.message); }
  };
  $("#try-rs").onclick = () => {
    const sample = M.example("butanol");
    const [site] = M.stereoSites(sample);
    if (!site) { warn("The stereochemistry tools could not load. Reload the builder to try again."); return; }
    choose("1");
    commit(M.setStereo(sample, site, "toward"), true);
    finishDrawing();
    canvas.scrollIntoView({ block: "center" });
  };
  async function download(name, frame) {
    saving = true;
    updateExport();
    const formula = M.formula(m);
    const filename = (frame ? "molecule-3D-" : "molecule-") + formula + ".png";
    try {
      const blob = frame ? await D.modelPNG(frame, name, formula) : await D.png(m, { ...displayOptions(), name });
      const link = document.createElement("a");
      link.download = filename;
      link.href = URL.createObjectURL(blob);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      if (frame) $("#model-export-error").textContent = "Couldn’t save the model. Try Export 3D PNG again.";
      else warn("Couldn’t export the image. Try Export PNG again.");
    } finally {
      saving = false;
      updateExport();
    }
  }
  caption.onchange = instructions;
  function exportPNG(withCaption, frame) {
    if (!withCaption) download(null, frame);
    else if (answer) download(answer.name, frame);
    else checkName("export", frame);
  }
  save.onclick = () => exportPNG(caption.checked);
  modelCaption.onchange = () => { $("#model-export-error").textContent = ""; };
  modelSave.onclick = () => {
    $("#model-export-error").textContent = "";
    try { exportPNG(modelCaption.checked, viewer.snapshot()); }
    catch { $("#model-export-error").textContent = "Couldn’t capture the model. Reset the 3D view and try again."; }
  };
  document.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => choose(b.dataset.tool));
  document.querySelectorAll("[data-panel]").forEach(b => b.onclick = () => openPanel(b.dataset.panel));
  reveal.onclick = () => {
    if (answer) { answer = null; update(); return; }
    if (!viewer.active) finishDrawing();
    checkName("reveal");
  };

  // A caption uses the same verified result as Reveal, but must not change
  // the learner's view, finish an active sketch or expose hidden numbers.
  function checkName(purpose, frame) {
    const forPNG = purpose === "export";
    const report = message => {
      if (frame) $("#model-export-error").textContent = message + " Uncheck IUPAC name & formula to save just the model.";
      else warn(message + (forPNG ? " Uncheck IUPAC name & formula to export the drawing alone." : ""));
    };
    if (!M.connected(m)) {
      if (forPNG) report("Join the fragments to include a name.");
      else instructions();
      return;
    }
    if (!m.atoms.some(a => a.el === "C")) { report("An organic structure needs at least one carbon."); return; }
    pending = purpose;
    update();
    Namer.reveal(M.toIR(m, alkenes), (value, error) => {
      pending = false;
      if (!forPNG) answer = value;
      update();
      if (error) { report(error); return; }
      if (forPNG) { download(value.name, frame); return; }
      if (answer && $("#answer").getBoundingClientRect().bottom > innerHeight) {
        $("#answer").scrollIntoView({ block: "nearest" });
      }
    }, { sites, alkenes });
  }
  document.addEventListener("keydown", e => {
    if (guide.open || e.altKey || viewer.active || e.defaultPrevented) return;
    const key = e.key.toLowerCase();
    if (key === "escape") {
      e.preventDefault();
      finishDrawing();
      return;
    }
    if (drag) return;
    if (e.ctrlKey || e.metaKey) {
      if (!["z", "y"].includes(key)) return;
      (key === "y" || e.shiftKey ? $("#forward") : $("#back")).click();
    } else if (["1", "2", "3", "m", "e"].includes(key)) {
      choose(({ m: "move", e: "erase" })[key] || key);
    } else if (e.target === canvas && (key.startsWith("arrow") || key === "enter")) {
      cursor ||= { x: width()/2, y: height()/2 };
      const step = e.shiftKey ? 4 : 19;
      if (key === "arrowleft") cursor.x -= step;
      if (key === "arrowright") cursor.x += step;
      if (key === "arrowup") cursor.y -= step;
      if (key === "arrowdown") cursor.y += step;
      cursor.x = Math.max(8, Math.min(width() - 8, cursor.x));
      cursor.y = Math.max(8, Math.min(height() - 8, cursor.y));
      const p = point(cursor.x, cursor.y);
      if (key === "enter") apply(p);
      hover(p, true);
    } else return;
    e.preventDefault();
  });

  new ResizeObserver(() => {
    if (width() && height()) { fit(false); render(); }
  }).observe(canvas);
  choose("1");
  $(".workbench").removeAttribute("inert");
})();
