// The original sketch and its atom indices stay in the editor. All changes
// here, including the addition of explicit hydrogens, are on a separate graph.
function spatialModel(sketch) {
  "use strict";
  const M = Molecule, G = OCL.Molecule;
  const m = M.tidy(sketch);
  const sites = M.stereoSites(m), alkenes = M.alkeneSites(m);
  const wedges = new Map(sites.filter(s => s.rs).map(s => [s.bond, s]));
  const hydrogenCount = M.hydrogens(m);
  const n = m.atoms.length;
  const total = n + hydrogenCount.reduce((a, b) => a + b, 0);
  const ring = m.bonds.length >= n;

  // A small, repeatable out-of-plane displacement lets the force field
  // relax tetrahedral groups out of a flat drawing. Keep the sketched C=C
  // sides as a starting point, especially for cis alkenes.
  function fromSketch() {
    const g = M.graphFor(m, new Map(), true);
    g.scaleCoords(1.48 / M.length);
    g.addImplicitHydrogens();
    let seed = 473;
    const jitter = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296 - .5;
    };
    for (let i = 0; i < g.getAllAtoms(); i++) {
      g.setAtomZ(i, (i % 2 ? .21 : -.21) + .34 * jitter());
      g.setAtomX(i, g.getAtomX(i) + .03 * jitter());
      g.setAtomY(i, g.getAtomY(i) + .03 * jitter());
    }
    return g;
  }
  function fromConformer() {
    const g = M.graphFor(m, wedges, true);
    g.ensureHelperArrays(G.cHelperCIP);
    return new OCL.ConformerGenerator(42).getOneConformerAsMolecule(g);
  }

  // Rebuild a clean molecule from XYZ alone. Reading stereo flags on the
  // source graph could merely return the cached 2D assignments.
  function verify(g, reflect = false) {
    if (g.getAllAtoms() !== total) return;
    const q = new G(total, g.getAllBonds()), atoms = [], bonds = [];
    for (let i = 0; i < total; i++) {
      const el = g.getAtomLabel(i);
      if (i < n ? g.getAtomMapNo(i) !== i + 1 || el !== m.atoms[i].el : el !== "H") return;
      const x = g.getAtomX(i), y = g.getAtomY(i), z = g.getAtomZ(i) * (reflect ? -1 : 1);
      if (![x, y, z].every(Number.isFinite)) return;
      const j = q.addAtom(g.getAtomicNo(i));
      q.setAtomX(j, x); q.setAtomY(j, y); q.setAtomZ(j, z);
      atoms.push({ el, x, y, z });
    }
    for (let i = 0; i < g.getAllBonds(); i++) {
      const a = g.getBondAtom(0, i), b = g.getBondAtom(1, i), order = g.getBondOrder(i);
      q.setBondOrder(q.addBond(a, b), order);
      bonds.push({ a, b, order });
    }
    q.ensureHelperArrays(G.cHelperCIP);
    if (q.getBonds() !== m.bonds.length || hydrogenCount.some((h, i) => q.getExplicitHydrogens(i) !== h)) return;
    for (const { a, b, order } of m.bonds) {
      const index = q.getBond(a, b);
      if (index < 0 || q.getBondOrder(index) !== order) return;
    }
    for (const { bond, ez } of alkenes) {
      if (!ez) continue;
      const { a, b } = m.bonds[bond];
      const expected = ez === "E" ? G.cBondCIPParityEorP : G.cBondCIPParityZorM;
      if (q.getBondCIPParity(q.getBond(a, b)) !== expected) return;
    }
    const wrong = [...wedges.values()].filter(({ center, rs }) =>
      q.getAtomCIPParity(center) !== (rs === "R" ? G.cAtomCIPParityRorM : G.cAtomCIPParitySorP));
    // The mirror image is useful only if every assigned centre is inverted.
    // Check it again from scratch, including all the double bonds.
    if (wrong.length) {
      if (!reflect && wrong.length === wedges.size) return verify(g, true);
      return;
    }
    const unspecified = sites.some(s => !s.rs) || alkenes.some(s => !s.ez);
    return { atoms, bonds, unspecified };
  }

  const attempts = ring || wedges.size > 1 ? [fromConformer, fromSketch] : [fromSketch, fromConformer];
  for (const build of attempts) {
    try {
      const g = build();
      if (!g) continue;
      const field = new OCL.ForceFieldMMFF94(g, "MMFF94");
      if (field.minimise({ maxIts: 900 }) !== 0 || !Number.isFinite(field.getTotalEnergy())) continue;
      const checked = verify(g);
      if (checked) return checked;
    } catch { /* Try the other starting geometry if this one is unsupported. */ }
  }
  throw Error("Could not verify a 3D model for this structure. Check the bonds or try a simpler molecule.");
}

if (typeof importScripts === "function") {
  importScripts("../../vendor/openchemlib/openchemlib-core.js", "molecule.js?v=3d-1");
  self.onmessage = ({ data }) => {
    try { self.postMessage({ model: spatialModel(data) }); }
    catch (error) { self.postMessage({ error: error.message }); }
  };
}
