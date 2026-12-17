export const elements = {
  H:  { name: "hydrogen",   valence: 1, color: "#ffd483" },
  B:  { name: "boron",      valence: 3, color: "#ffbd91" },
  C:  { name: "carbon",     valence: 4, color: "#9ccaff" },
  N:  { name: "nitrogen",   valence: 5, color: "#acb8ff" },
  O:  { name: "oxygen",     valence: 6, color: "#ff9baa" },
  F:  { name: "fluorine",   valence: 7, color: "#8ce9bb" },
  Na: { name: "sodium",     valence: 1, color: "#ffd483" },
  P:  { name: "phosphorus", valence: 5, color: "#ffaf87" },
  S:  { name: "sulfur",     valence: 6, color: "#ffe478" },
  Cl: { name: "chlorine",   valence: 7, color: "#87e5c7" },
  Xe: { name: "xenon",      valence: 8, color: "#d9b4ff" }
};

export const radians = degrees => Math.PI * degrees / 180;

// The face names refer to a square aligned with the page. A bond entry names
// the two atoms and the face supplying a single electron on each free atom.
export const lewisFaceDistance = 32;
export const lewisPairSpacing = 16;
const singleSpan = 2 * lewisFaceDistance;
const doubleSpan = singleSpan + lewisPairSpacing;
const tripleSpan = singleSpan + 2 * lewisPairSpacing;
const faces = ["top", "right", "bottom", "left"];

export function facingSide(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "top" : "bottom";
}

function atom(symbol, x, y, pairs = [], singles = []) {
  return { symbol, x, y, pairs, singles };
}

const methane = {
  formula: "CH₄", name: "Methane",
  atoms: [atom("C", 260, 140), atom("H", 260, 140 - singleSpan), atom("H", 260 + singleSpan, 140),
    atom("H", 260, 140 + singleSpan), atom("H", 260 - singleSpan, 140)],
  bonds: [[0, 1, "top", "bottom"], [0, 2, "right", "left"], [0, 3, "bottom", "top"], [0, 4, "left", "right"]],
  complete: "Four C–H bonds give carbon an octet. Each hydrogen shares one pair and has a duet."
};

export const lewisExamples = {
  water: {
    formula: "H₂O", name: "Water",
    atoms: [atom("O", 260, 140, ["top", "bottom"]), atom("H", 260 - singleSpan, 140), atom("H", 260 + singleSpan, 140)],
    bonds: [[0, 1, "left", "right"], [0, 2, "right", "left"]],
    complete: "Two lone pairs and two shared pairs give oxygen eight electrons. Each hydrogen counts two. The VSEPR model shows water’s bent shape."
  },
  hydrogen: {
    formula: "H₂", name: "Hydrogen", atoms: [atom("H", 260 - singleSpan / 2, 140), atom("H", 260 + singleSpan / 2, 140)],
    bonds: [[0, 1, "right", "left"]], complete: "Each hydrogen counts the same shared pair. Two electrons fill a hydrogen 1s shell."
  },
  methane,
  carbonDioxide: {
    formula: "CO₂", name: "Carbon dioxide",
    atoms: [atom("C", 260, 140), atom("O", 260 - doubleSpan, 140, ["top", "bottom"]), atom("O", 260 + doubleSpan, 140, ["top", "bottom"])],
    bonds: [[0, 1, "left", "right"], [0, 2, "right", "left"], [0, 1, "top", "left"], [0, 2, "bottom", "right"]],
    complete: "Two C=O double bonds give all three atoms octets. Each oxygen retains two lone pairs."
  },
  nitrogen: {
    formula: "N₂", name: "Nitrogen",
    atoms: [atom("N", 260 - tripleSpan / 2, 140, ["left"]), atom("N", 260 + tripleSpan / 2, 140, ["right"])],
    bonds: [[0, 1, "right", "left"], [0, 1, "top", "top"], [0, 1, "bottom", "bottom"]],
    complete: "The triple bond contains three shared pairs. Each nitrogen also has a lone pair, giving eight electrons around each atom."
  },
  salt: {
    formula: "NaCl", name: "Sodium chloride", ionic: true,
    atoms: [atom("Na", 156, 140, [], ["right"]), atom("Cl", 364, 140, ["top", "right", "bottom"], ["left"])], bonds: [],
    complete: "Na⁺ has a filled inner shell exposed after losing its outer electron. Cl⁻ has eight outer electrons. The ions occur in a 1∶1 ratio in the crystal."
  }
};

export function valenceTotal(example) {
  return example.atoms.reduce((total, site) => total + elements[site.symbol].valence, 0);
}

function radialStructure(center, outer, directions, radius) {
  const atoms = [atom(center, 260, 150)];
  const bonds = [];
  for (const angle of directions) {
    const x = 260 + radius * Math.cos(radians(angle));
    const y = 150 + radius * Math.sin(radians(angle));
    // Leave the face nearest the incoming bond free on each terminal fluorine.
    const inwardFace = facingSide(260 - x, 150 - y);
    const index = atoms.push(atom(outer, x, y, faces.filter(face => face !== inwardFace))) - 1;
    bonds.push([0, index]);
  }
  return { atoms, bonds };
}

export const exceptionExamples = {
  boron: {
    formula: "BF₃", name: "Boron trifluoride", kind: "Incomplete octet",
    ...radialStructure("B", "F", [-90, 30, 150], 94),
    note: "Each fluorine has an octet. The electron-deficient boron can accept a lone pair from another molecule."
  },
  nitricOxide: {
    formula: "NO", name: "Nitric oxide", kind: "Odd electron",
    atoms: [atom("N", 190, 150, ["left"], ["top"]), atom("O", 330, 150, ["top", "bottom"])], bonds: [[0, 1], [0, 1]],
    note: "An odd total leaves one electron unpaired. This Lewis structure places it on nitrogen."
  },
  sulfur: {
    formula: "SF₆", name: "Sulfur hexafluoride", kind: "Expanded octet",
    ...radialStructure("S", "F", [-90, -30, 30, 90, 150, 210], 102),
    note: "Each fluorine keeps three lone pairs. In space, the six S–F bonds point towards the vertices of an octahedron."
  },
  methane: {
    ...methane, kind: "Octet reference", note: "Four shared pairs fill carbon’s octet. Hydrogen’s first shell holds two electrons."
  }
};

export function electronsAt(example, index) {
  const site = example.atoms[index];
  const sharedPairs = example.bonds.filter(([a, b]) => a === index || b === index).length;
  const nonbonding = 2 * site.pairs.length + site.singles.length;
  return { sharedPairs, nonbonding, shell: 2 * sharedPairs + nonbonding };
}

export const vbExamples = {
  hydrogen: { formula: "H₂", name: "Hydrogen", atom: "H", sigma: "1s", pi: 0 },
  ethane: { formula: "C₂H₆", name: "Ethane", atom: "C", sigma: "sp³", pi: 0 },
  ethene: { formula: "C₂H₄", name: "Ethene", atom: "C", sigma: "sp²", pi: 1 },
  ethyne: { formula: "C₂H₂", name: "Ethyne", atom: "C", sigma: "sp", pi: 2 }
};
export const vbSeparatedOffset = 2.30, vbBondedOffset = .61;
export const vbCHBondLength = 1.06, vbCHSeparatedLength = 1.72;

function etheneFramework() {
  const sides = [-1, 1];
  const atoms = sides.map(side => ({ symbol: "C", position: [side * vbBondedOffset, 0, 0], central: true }));
  const bonds = [[0, 1, 2]], angles = [];
  for (const [carbon, side] of sides.entries()) {
    const other = 1 - carbon;
    // Turn the valence-bond model's xz molecular plane face-on for VSEPR.
    const hydrogens = vbHybridDirections(vbExamples.ethene, side).slice(1).map(([x, , z]) => {
      const position = [side * vbBondedOffset + x * vbCHBondLength, z * vbCHBondLength, 0];
      const h = atoms.push({ symbol: "H", position }) - 1;
      bonds.push([carbon, h, 1]);
      return h;
    });
    const [a, b] = hydrogens;
    angles.push([a, carbon, b], [other, carbon, a], [b, carbon, other]);
  }
  return { atoms, bonds, angles };
}

function equatorial(count, y = 0) {
  const radial = Math.sqrt(1 - y * y);
  return Array.from({ length: count }, (_, i) => {
    const a = radians(360 * i / count);
    return [radial * Math.cos(a), y, radial * Math.sin(a)];
  });
}
const up = [0, 1, 0], down = [0, -1, 0], left = [-1, 0, 0], right = [1, 0, 0];
const axes = [...equatorial(4), up, down];
const trigonalBipyramid = [...equatorial(3), up, down];
const waterHalfAngle = radians(104.5 / 2);
const pyramidalY = -Math.sqrt((Math.cos(radians(107)) + .5) / 1.5);
export const shapeExamples = {
  water: {
    formula: "H₂O", name: "Water", center: "O", outer: "H", geometry: "Tetrahedral", shape: "Bent", notation: "AX₂E₂",
    sites: [[-Math.sin(waterHalfAngle), -Math.cos(waterHalfAngle), 0], [Math.sin(waterHalfAngle), -Math.cos(waterHalfAngle), 0],
      [0, Math.sqrt(1/3), Math.sqrt(2/3)], [0, Math.sqrt(1/3), -Math.sqrt(2/3)]], lone: [2, 3], angle: "H–O–H ≈ 104.5°"
  },
  methane: {
    formula: "CH₄", name: "Methane", center: "C", outer: "H", geometry: "Tetrahedral", shape: "Tetrahedral", notation: "AX₄",
    sites: [...equatorial(3, -1/3), up], lone: [], angle: "H–C–H ≈ 109.5°"
  },
  ammonia: {
    formula: "NH₃", name: "Ammonia", center: "N", outer: "H", geometry: "Tetrahedral", shape: "Trigonal pyramidal", notation: "AX₃E",
    sites: [...equatorial(3, pyramidalY), up], lone: [3], angle: "H–N–H ≈ 107°"
  },
  carbonDioxide: {
    formula: "CO₂", name: "Carbon dioxide", center: "C", outer: "O", geometry: "Linear", shape: "Linear", notation: "AX₂",
    sites: [left, right], lone: [], angle: "O–C–O = 180°"
  },
  boron: {
    formula: "BF₃", name: "Boron trifluoride", center: "B", outer: "F", geometry: "Trigonal planar", shape: "Trigonal planar", notation: "AX₃",
    sites: [[0, 1, 0], [Math.sqrt(3)/2, -.5, 0], [-Math.sqrt(3)/2, -.5, 0]], lone: [], angle: "F–B–F = 120°"
  },
  ethene: {
    formula: vbExamples.ethene.formula, name: vbExamples.ethene.name, notation: "AX₃ at each C",
    geometry: "Trigonal planar", shape: "Trigonal planar at each C", lone: [],
    angle: "Ideal bond angles of 120° at each carbon", framework: etheneFramework()
  },
  phosphorus: {
    formula: "PCl₅", name: "Phosphorus pentachloride (gas)", center: "P", outer: "Cl", geometry: "Trigonal bipyramidal", shape: "Trigonal bipyramidal", notation: "AX₅",
    sites: trigonalBipyramid, lone: [], angle: "Ideal angles of 90°, 120°, and 180°"
  },
  sulfur: {
    formula: "SF₆", name: "Sulfur hexafluoride", center: "S", outer: "F", geometry: "Octahedral", shape: "Octahedral", notation: "AX₆",
    sites: axes, lone: [], angle: "F–S–F = 90° or 180°"
  },
  xenon: {
    formula: "XeF₄", name: "Xenon tetrafluoride", center: "Xe", outer: "F", geometry: "Octahedral", shape: "Square planar", notation: "AX₄E₂",
    sites: axes, lone: [4, 5], angle: "F–Xe–F = 90° or 180°"
  }
};

export const vbAxes = {
  x: { direction: [1, 0, 0], color: "#55e2eb" },
  y: { direction: [0, 1, 0], color: "#cb9dff" },
  z: { direction: [0, 0, 1], color: "#ffc270" }
};

export const vbInitialYaw = Math.PI / 4, vbInitialTilt = Math.asin(1 / Math.sqrt(3));
export const vbBondYaw = .46, vbBondTilt = .42;
export const vbAllComponents = -1;

export function vbBondComponents(example, selection) {
  return selection === vbAllComponents
    ? Array.from({ length: 1 + example.pi }, (_, i) => i)
    : [selection];
}

export function vbHybridDirections(example, side) {
  const directions = [[-side, 0, 0]];
  const other = 3 - example.pi;
  const axial = 1 / other, radial = Math.sqrt(1 - axial * axial);
  for (let i = 0; i < other; i++) {
    // Stagger the two methyl groups around the ethane C–C axis.
    const stagger = other === 3 ? Math.PI / 6 + (side > 0 ? Math.PI / 3 : 0) : 0;
    const angle = 2 * Math.PI * i / other + stagger;
    directions.push([side * axial, radial * Math.sin(angle), radial * Math.cos(angle)]);
  }
  return directions;
}

export function vbSiteOrbitals(example, stage, component, side, focus = "all") {
  if (example.atom === "H") return [{ kind: "s", direction: [0, 1, 0] }];
  const p = axis => ({ kind: "p", axis, direction: vbAxes[axis].direction });
  if (stage === "unbonded") {
    return (focus === "all" ? Object.keys(vbAxes) : [focus]).map(p);
  }
  const hybrids = vbHybridDirections(example, side).map(direction => ({ kind: "hybrid", direction }));
  const unhybridized = ["y", "z"].slice(0, example.pi).map(p);
  if (stage === "hybridized") return [...hybrids, ...unhybridized];
  const central = [hybrids[0], ...unhybridized];
  return [...vbBondComponents(example, component).map(i => central[i]), ...hybrids.slice(1)];
}

export const moExamples = {
  oxygen:   { formula: "O₂", name: "Oxygen",     valence: 12, ordering: "late" },
  hydrogen: { formula: "H₂", name: "Hydrogen",   valence: 2,  ordering: "first" },
  hydrogenIon: { formula: "H₂⁺", name: "Hydrogen molecular ion", valence: 1, ordering: "first" },
  helium:   { formula: "He₂", name: "Helium pair", valence: 4, ordering: "first" },
  boron:    { formula: "B₂", name: "Diboron",    valence: 6,  ordering: "early" },
  carbon:   { formula: "C₂", name: "Dicarbon",   valence: 8,  ordering: "early" },
  nitrogen: { formula: "N₂", name: "Nitrogen",   valence: 10, ordering: "early" },
  fluorine: { formula: "F₂", name: "Fluorine",   valence: 14, ordering: "late" }
};

function level(label, orbitals = 1, antibonding = false) { return { label, orbitals, antibonding }; }
const sLevels = shell => [level("σ " + shell + "s"), level("σ* " + shell + "s", 1, true)];
const sigmaP = level("σ 2p"), piP = level("π 2p", 2);
const antiP = [level("π* 2p", 2, true), level("σ* 2p", 1, true)];
export const moLevels = {
  first: sLevels(1),
  early: [...sLevels(2), piP, sigmaP, ...antiP],
  late: [...sLevels(2), sigmaP, piP, ...antiP]
};

export function fillLevels(species, count) {
  let remaining = count, bonding = 0, antibonding = 0, unpaired = 0;
  const levels = moLevels[species.ordering].map(level => {
    const used = Math.min(remaining, 2 * level.orbitals);
    remaining -= used;
    const occupancy = Array.from({ length: level.orbitals }, (_, i) =>
      Number(i < used) + Number(i + level.orbitals < used));
    unpaired += occupancy.filter(n => n === 1).length;
    if (level.antibonding) antibonding += used;
    else bonding += used;
    return { ...level, occupancy };
  });
  return { levels, bonding, antibonding, unpaired, order: (bonding - antibonding) / 2 };
}
