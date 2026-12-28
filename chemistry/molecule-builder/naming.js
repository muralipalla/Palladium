// This function is also run in a worker. Keep it independent of the editor and DOM.
function checkedName(engine, drawn) {
  "use strict";
  // Where the engine returns a retained name, show the form used in class
  // alongside it. Both the final structure and its numbering come from the
  // parser, so no numbering is inferred from drawing order or coordinates.
  const systematic = {
    "acetic acid": "ethanoic acid", "formic acid": "methanoic acid",
    acetaldehyde: "ethanal", formaldehyde: "methanal",
    acetamide: "ethanamide", formamide: "methanamide", acetonitrile: "ethanenitrile",
    acetylene: "ethyne", toluene: "methylbenzene", anisole: "methoxybenzene",
    "1,2-xylene": "1,2-dimethylbenzene", "1,3-xylene": "1,3-dimethylbenzene",
    "1,4-xylene": "1,4-dimethylbenzene"
  };
  const result = engine.moleculeToName(drawn);
  if (result.omittedUnits || result.omittedStereo.length) throw Error("Incomplete name");
  const generated = result.text;
  const name = systematic[generated] || generated
    .replace(/^([a-z]+yl) acetate$/, "$1 ethanoate")
    .replace(/^([a-z]+yl) formate$/, "$1 methanoate");
  const parsed = engine.nameToMolecule(name);
  const n = drawn.atoms.length;
  const stereo = drawn.stereo || [], decoded = parsed.stereo || [];
  if (parsed.atoms.length !== n || drawn.bonds.length !== parsed.bonds.length ||
      parsed.atoms.some(a => a.charge || a.isotope || a.radical_electrons) ||
      decoded.length !== stereo.length || parsed.stereo_groups?.length ||
      [...stereo, ...decoded].some(s => s.kind !== "tetrahedral" || !["clockwise", "anticlockwise"].includes(s.winding))) {
    throw Error("Different structure");
  }

  function graph(mol) {
    const edges = mol.atoms.map(() => new Map());
    for (const { atoms: [a,b], order } of mol.bonds) {
      edges[a].set(b, order);
      edges[b].set(a, order);
    }
    const keys = mol.atoms.map((a, i) => [a.element, a.hydrogens,
      ...Array.from(edges[i], ([j]) => mol.atoms[j].element).sort()].join("/"));
    return { edges, keys };
  }

  const source = graph(drawn), target = graph(parsed);
  const candidates = source.keys.map(key => target.keys.flatMap((other, i) => key === other ? [i] : []));
  const match = Array(n).fill(-1), used = new Set();

  // The name parser may list the four ligands in a different order. An odd
  // permutation must reverse the stored winding for the same stereoisomer.
  function sameStereo() {
    return stereo.every(s => {
      const other = decoded.find(t => t.center === match[s.center]);
      if (!other) return false;
      const order = s.neighbors.map(i => other.neighbors.indexOf(match[i]));
      if (order.includes(-1) || new Set(order).size !== 4) return false;
      let inversions = 0;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < i; j++) if (order[j] > order[i]) inversions++;
      }
      return (inversions % 2 === 0) === (s.winding === other.winding);
    });
  }

  // Equivalent Kekulé drawings of a benzene ring may disagree on *all six*
  // bond orders. Only accept isolated alternating six-carbon flips.
  function benzeneFlips() {
    const changes = source.edges.map((edges, i) => Array.from(edges.keys()).filter(j =>
      edges.get(j) !== target.edges[match[i]].get(match[j])));
    const visited = new Set();
    for (let i = 0; i < n; i++) {
      if (visited.has(i) || !changes[i].length) continue;
      const ring = new Set([i]);
      for (const j of ring) {
        if (drawn.atoms[j].element !== 6 || changes[j].length !== 2) return false;
        const orders = changes[j].map(k => source.edges[j].get(k)).sort();
        if (orders.join() !== "double,single") return false;
        for (const k of changes[j]) {
          if (!["single", "double"].includes(target.edges[match[j]].get(match[k]))) return false;
          ring.add(k);
        }
        visited.add(j);
      }
      if (ring.size !== 6) return false;
    }
    return true;
  }

  // Map atoms bijectively, extending along an already matched edge whenever possible.
  function search(allowFlip) {
    if (used.size === n) return (!allowFlip || benzeneFlips()) && sameStereo();
    let i = -1, rank = Infinity;
    for (let k = 0; k < n; k++) {
      if (match[k] !== -1) continue;
      const score = candidates[k].length - (n + 1) * [...source.edges[k].keys()].filter(j => match[j] >= 0).length;
      if (score < rank) { rank = score; i = k; }
    }
    next: for (const j of candidates[i]) {
      if (used.has(j)) continue;
      for (const [k, order] of source.edges[i]) {
        if (match[k] === -1) continue;
        const other = target.edges[j].get(match[k]);
        if (!other || (order !== other && !allowFlip)) continue next;
      }
      match[i] = j;
      used.add(j);
      if (search(allowFlip)) return true;
      used.delete(j);
      match[i] = -1;
    }
    return false;
  }

  if (!search(false) && !(drawn.bonds.length >= n && search(true))) throw Error("Name does not match drawing");
  const locants = match.map(j => {
    if (!parsed.parent?.includes(j)) return "";
    return parsed.atoms[j].locants?.find(x => /^\d+[a-z]?$/.test(x)) || "";
  });
  const labels = locants.filter(Boolean);
  return {
    name, other: name === generated ? "" : generated,
    locants: labels.length > 1 && new Set(labels).size === labels.length ? locants : []
  };
}

// Bundle the two pure functions into a worker so file:// copies and the hosted
// site share the same implementation. Terminate long searches without losing edits.
const Namer = (() => {
  let worker, loading, request = 0, timer;
  function start() {
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      if (typeof loadNazuchem === "function") return resolve();
      const script = document.createElement("script");
      script.src = "../../vendor/nazuchem/browser.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    }).then(() => new Promise((resolve, reject) => {
      const code = new Blob([loadNazuchem.toString(), "\n", checkedName.toString(), `
        loadNazuchem().then(engine => {
          self.onmessage = ({ data }) => {
            try { postMessage({ id: data.id, value: checkedName(engine, data.molecule) }); }
            catch { postMessage({ id: data.id, error: true }); }
          };
          postMessage({ ready: true });
        }).catch(() => postMessage({ error: true }));
      `], { type: "text/javascript" });
      const url = URL.createObjectURL(code);
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onerror = reject;
      worker.onmessage = ({ data }) => data.ready ? resolve() : reject();
    })).catch(() => {
      reset();
      throw Error("The naming engine could not load. Check the lesson files and try a recent browser.");
    });
    return loading;
  }
  function reset() {
    worker?.terminate();
    worker = loading = null;
  }
  function cancel() {
    request++;
    if (timer) {
      clearTimeout(timer);
      timer = null;
      reset();
    }
  }
  async function reveal(molecule, finish) {
    const id = ++request;
    try { await start(); }
    catch (error) { if (id === request) finish(null, error.message); return; }
    if (id !== request) return;
    timer = setTimeout(() => {
      cancel();
      finish(null, "Naming took too long. Try simplifying the drawing.");
    }, 6500);
    worker.onerror = () => {
      cancel();
      finish(null, "The name could not be checked. Try simplifying the drawing.");
    };
    worker.onmessage = ({ data }) => {
      if (id !== request || data.id !== id) return;
      clearTimeout(timer);
      timer = null;
      finish(data.value, data.error ? "No verified name for this structure. Check the bonds or try a simpler molecule." : "");
    };
    worker.postMessage({ id, molecule });
  }
  return { start, cancel, reveal };
})();
