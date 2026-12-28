// NCERT XI, Hydrocarbons §9.3.2. For an open chain, keep the principal
// group and multiple bonds in the parent before comparing chain lengths.
// Only intervene when the engine has placed a multiple bond in a branch.
function classroomChain(engine, m, parsed, { sites = [], alkenes = [] } = {}) {
  const carbon = i => m.atoms[i].element === 6;
  const links = m.bonds.filter(b => b.atoms.every(carbon));
  const multiple = links.filter(b => b.order !== "single");
  const parent = new Set(parsed.parent);
  const included = parsed.bonds.filter(b => b.order !== "single" &&
    b.atoms.every(i => parent.has(i) && parsed.atoms[i].element === 6));
  if (!multiple.length || included.length >= multiple.length || m.bonds.length !== m.atoms.length - 1) return;

  const halogens = { 9: "fluoro", 17: "chloro", 35: "bromo", 53: "iodo" };
  const roots = ["", "meth", "eth", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec", "undec", "dodec"];
  const count = ["", "", "di", "tri", "tetra", "penta", "hexa"];
  const adj = m.atoms.map(() => []);
  for (const { atoms: [a, b] } of m.bonds) { adj[a].push(b); adj[b].push(a); }
  // For the palette, suffix priority runs from acids and esters through
  // amides, nitriles, aldehydes, ketones, alcohols, thiols and amines.
  // Alphabetise lower priority prefixes together with alkyl groups and halogens.
  const prefixes = new Map(), functional = [];
  let methoxyCount = 0;
  for (const [i, { element }] of m.atoms.entries()) {
    if (element === 6 || element === 1) continue;
    if (halogens[element]) { prefixes.set(i, halogens[element]); continue; }
    if (adj[i].some(j => !carbon(j))) return;
    if (element === 8 && adj[i].length === 2) {
      const methyl = adj[i].find(j => m.atoms[j].hydrogens === 3);
      if (methyl === undefined) return;
      const anchor = adj[i].find(j => j !== methyl);
      methoxyCount++;
      prefixes.set(i, "methoxy");
      if (adj[anchor].some(j => m.atoms[j].element === 8 && j !== i && !m.atoms[j].hydrogens)) {
        functional.push({ anchor, atoms: [i, methyl], rank: 9 });
      }
      continue;
    }
    if (adj[i].length !== 1) return;
    const anchor = adj[i][0];
    const order = m.bonds.find(b => b.atoms.includes(i)).order;
    if (element === 8 && order === "double") {
      const partner = adj[anchor].find(j => j !== i && [7, 8].includes(m.atoms[j].element));
      const rank = partner !== undefined ? (m.atoms[partner].element === 8 ? 9 : 8) :
        m.atoms[anchor].hydrogens ? 6 : 5;
      functional.push({ anchor, atoms: partner === undefined ? [i] : [i, partner], rank });
      prefixes.set(i, "oxo");
    } else if (element === 7 && order === "triple") {
      functional.push({ anchor, atoms: [i], rank: 7 });
    } else if (order === "single") {
      functional.push({ anchor, atoms: [i], rank: { 8: 4, 16: 3, 7: 2 }[element] });
      prefixes.set(i, { 8: "hydroxy", 16: "sulfanyl", 7: "amino" }[element]);
    } else return;
  }
  if (links.length !== m.atoms.filter(a => a.element === 6).length - methoxyCount - 1) return;
  const highest = Math.max(...functional.map(g => g.rank));
  const principal = functional.filter(g => g.rank === highest);
  const groups = [...new Set(principal.flatMap(g => g.atoms))];
  const anchors = [...new Set(principal.map(g => g.anchor))];
  const required = new Set([...multiple.flatMap(b => b.atoms), ...anchors]);
  const ends = adj.flatMap((near, i) => carbon(i) && near.filter(carbon).length === 1 ? [i] : []);
  const paths = [];
  function walk(path) {
    const i = path.at(-1);
    if (path.length > 1 && ends.includes(i)) {
      if ([...required].every(j => path.includes(j))) paths.push(path);
      return;
    }
    for (const j of adj[i]) if (carbon(j) && j !== path.at(-2)) walk([...path, j]);
  }
  for (const i of ends) walk([i]);
  if (!paths.length) return;
  // A substituted alkyl group is numbered from its point of attachment.
  // Include simple branched groups such as (1-methylethyl) in the same
  // search, so the branch cannot displace the C=C from the parent.
  function combine(branches) {
    const names = [...new Set(branches.map(b => b[1]))].sort((a, b) =>
      a.replace(/^[^a-z]+/, "").localeCompare(b.replace(/^[^a-z]+/, "")));
    const sorted = names.map(key => branches.filter(b => b[1] === key).map(b => b[0]));
    const text = names.map((key, i) => {
      const list = sorted[i];
      const repeat = key.startsWith("(") ? ["", "", "bis", "tris"] : count;
      if (repeat[list.length] === undefined) throw Error("Unsupported substituent count");
      return list.join(",") + "-" + repeat[list.length] + key;
    }).join("-");
    return { text, locants: sorted.flat() };
  }
  function alkyl(prev, start) {
    const options = [];
    function extend(path) {
      const at = path.at(-1);
      const next = adj[at].filter(k => carbon(k) && k !== (path.at(-2) ?? prev));
      if (next.length) for (const k of next) extend([...path, k]);
      else options.push(path);
    }
    extend([start]);
    const n = Math.max(...options.map(p => p.length));
    if (!roots[n]) throw Error("Unsupported branch length");
    const choices = options.filter(p => p.length === n).map(path => {
      const arms = [];
      for (const [k, i] of path.entries()) for (const j of adj[i]) {
        if (j === prev || path.includes(j) || m.atoms[j].element === 1) continue;
        const key = carbon(j) ? alkyl(i, j) : prefixes.get(j);
        if (!key || key.startsWith("(")) throw Error("Unsupported nested branch");
        arms.push([k + 1, key]);
      }
      return arms;
    });
    choices.sort((a, b) => b.length - a.length || compare(a.map(g => g[0]), b.map(g => g[0])));
    const stem = roots[n] + "yl";
    return choices[0].length ? "(" + combine(choices[0]).text + stem + ")" : stem;
  }
  function compare(a, b) {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  }
  const longest = Math.max(...paths.map(path => path.length));
  const candidates = [];
  for (const chain of paths.filter(p => p.length === longest)) {
    const branches = [];
    const loc = i => chain.indexOf(i) + 1;
    const bondLoc = b => Math.min(...b.atoms.map(loc));
    const positions = list => list.sort((a, b) => a - b);
    for (const i of chain) for (const j of adj[i]) {
      if (loc(j) || groups.includes(j) || m.atoms[j].element === 1) continue;
      const key = carbon(j) ? alkyl(i, j) : prefixes.get(j);
      if (!key) throw Error("Unsupported prefix");
      branches.push([loc(i), key]);
    }
    const prefix = combine(branches);
    const score = [...positions(anchors.map(loc)),
      ...positions(multiple.map(bondLoc)), ...positions(multiple.filter(b => b.order === "double").map(bondLoc)),
      -branches.length, ...branches.map(b => b[0]), ...prefix.locants];
    candidates.push({ chain, score, prefix: prefix.text, loc, bondLoc });
  }
  candidates.sort((a, b) => compare(a.score, b.score));
  const { chain, prefix, loc, bondLoc } = candidates[0];

  // Reuse the naming engine for the parent suffix and unsaturation. Cap the
  // removed single-bond substituents with hydrogen on this temporary copy.
  const keep = [...chain, ...groups];
  const core = { nazuchem_ir: 1, atoms: keep.map(i => ({ ...m.atoms[i],
    hydrogens: m.atoms[i].hydrogens + adj[i].filter(j => !keep.includes(j)).length })),
    bonds: m.bonds.filter(b => b.atoms.every(i => keep.includes(i)))
      .map(b => ({ order: b.order, atoms: b.atoms.map(i => keep.indexOf(i)) })) };
  const suffix = engine.moleculeToName(core).text;
  const stereo = (m.stereo || []).map(s => s.kind === "tetrahedral" ?
    [loc(s.center), sites.find(t => t.center === s.center)?.rs] :
    [bondLoc(m.bonds[s.bond]), alkenes.find(t => t.bond === s.bond)?.ez]);
  if (stereo.some(([n, tag]) => !n || !tag)) throw Error("Cannot verify configuration on the parent");
  const tags = stereo.sort((a, b) => a[0] - b[0]).map(([n, tag]) => n + tag);
  const lead = tags.length ? "(" + tags.join(",") + ")-" : "";
  const name = suffix.startsWith("methyl ") ? "methyl " + lead + prefix + suffix.slice(7) : lead + prefix + suffix;
  const simple = suffix.match(/^([a-z]+)-(\d+)-(ene|yne)$/);
  const other = simple ? lead + prefix + "-" + simple[2] + "-" + simple[1] + simple[3] : "";
  return { name, other };
}

// This function is also run in a worker. Keep it independent of the editor and DOM.
function checkedName(engine, drawn, descriptors) {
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
  let name = systematic[generated] || generated
    .replace(/^([a-z]+yl) acetate$/, "$1 ethanoate")
    .replace(/^([a-z]+yl) formate$/, "$1 methanoate");
  let parsed = engine.nameToMolecule(name);
  const school = classroomChain(engine, drawn, parsed, descriptors);
  if (school) {
    name = school.name;
    parsed = engine.nameToMolecule(name);
  }
  const n = drawn.atoms.length;
  const stereo = drawn.stereo || [], decoded = parsed.stereo || [];
  if (parsed.atoms.length !== n || drawn.bonds.length !== parsed.bonds.length ||
      parsed.atoms.some(a => a.charge || a.isotope || a.radical_electrons) ||
      decoded.length !== stereo.length || parsed.stereo_groups?.length ||
      [...stereo, ...decoded].some(s => s.kind === "double_bond" ? !["cis", "trans"].includes(s.relation) :
        s.kind !== "tetrahedral" || !["clockwise", "anticlockwise"].includes(s.winding))) {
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

  // Compare sides after aligning the endpoints. Selecting the other ligand
  // at just one end reverses the stored cis/trans relation for the same E/Z.
  function sameAlkene(s) {
    const ends = drawn.bonds[s.bond].atoms.map(i => match[i]);
    const index = parsed.bonds.findIndex(b => b.order === "double" && b.atoms.every(i => ends.includes(i)));
    const other = decoded.find(t => t.kind === "double_bond" && t.bond === index);
    if (!other) return false;
    let changes = 0;
    for (let i = 0; i < 2; i++) {
      const end = ends[i];
      const ref = other.refs[parsed.bonds[index].atoms.indexOf(end)];
      const ligand = match[s.refs[i]];
      if (target.edges[end].get(ref) !== "single" || target.edges[end].get(ligand) !== "single") return false;
      if (ref !== ligand) changes++;
    }
    return (changes % 2 === 0) === (s.relation === other.relation);
  }

  // The name parser may list the four ligands in a different order. An odd
  // permutation must reverse the stored winding for the same stereoisomer.
  function sameStereo() {
    return stereo.every(s => {
      if (s.kind === "double_bond") return sameAlkene(s);
      const other = decoded.find(t => t.kind === "tetrahedral" && t.center === match[s.center]);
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
    name, other: school ? school.other : name === generated ? "" : generated,
    locants: labels.length > 1 && new Set(labels).size === labels.length ? locants : []
  };
}

// Bundle the pure functions into a worker so file:// copies and the hosted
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
      const code = new Blob([loadNazuchem.toString(), "\n", classroomChain.toString(), "\n", checkedName.toString(), `
        loadNazuchem().then(engine => {
          self.onmessage = ({ data }) => {
            try { postMessage({ id: data.id, value: checkedName(engine, data.molecule, data.descriptors) }); }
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
  async function reveal(molecule, finish, descriptors) {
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
    worker.postMessage({ id, molecule, descriptors });
  }
  return { start, cancel, reveal };
})();
