// All changes are enthalpies in kJ per mole of solid formed.
function cycle(compound, formation, gasAtoms, steps, crystal, scale, source) {
  const cumulative = [];
  let total = 0;
  for (const step of steps) {
    total += step.change;
    cumulative.push(total);
  }
  const lattice = { ...crystal, phase: "lattice", change: formation - total };
  return { compound, gasAtoms, steps: [...steps, lattice], cumulative: [...cumulative, formation], scale, source };
}

export const cycles = {
  NaCl: cycle("NaCl", -411, "Na(g) + Cl(g)", [
    {
      phase: "start", label: "Start", title: "Starting materials",
      equation: "Na(s) + ½Cl₂(g)", change: 0,
      detail: "The reference state contains solid sodium and chlorine gas. All enthalpies are per mole of NaCl formed. Distances and motion are schematic.",
      caption: "A sodium metal lattice and several chlorine molecules.",
    },
    {
      phase: "metal", label: "Atomize Na", title: "Atomize sodium",
      equation: "Na(s) → Na(g)", change: 108,
      detail: "Energy is absorbed as an atom separates from solid sodium, becoming an isolated gas-phase atom.",
      caption: "One surface atom leaves the sodium lattice and becomes Na(g).",
    },
    {
      phase: "dissociation", label: "Split Cl₂", title: "Atomize chlorine",
      equation: "½Cl₂(g) → Cl(g)", change: 121,
      detail: "Breaking one mole of Cl–Cl bonds makes two moles of chlorine atoms. Count half the bond dissociation enthalpy to supply one mole of Cl atoms.",
      caption: "One Cl₂ molecule splits. Follow one Cl atom through the rest of the cycle.",
    },
    {
      phase: "ionization", label: "Make Na⁺", title: "Ionize sodium",
      equation: "Na(g) → Na⁺(g) + e⁻", change: 496,
      detail: "Removing sodium’s outer 3s electron produces Na⁺ with the electron configuration [Ne].",
      caption: "The isolated sodium atom loses its 3s electron, forming Na⁺(g).",
    },
    {
      phase: "attachment", label: "Make Cl⁻", title: "Add an electron to chlorine",
      equation: "Cl(g) + e⁻ → Cl⁻(g)", change: -349,
      detail: "Chlorine gains the electron and forms Cl⁻ with the configuration [Ar]. Making both separated ions from gaseous atoms costs 496 − 349 = 147 kJ mol⁻¹.",
      caption: "One chlorine atom captures the electron, forming Cl⁻(g).",
    },
  ], {
    label: "Form NaCl", title: "Assemble the sodium chloride lattice",
    equation: "Na⁺(g) + Cl⁻(g) → NaCl(s)",
    detail: "Na⁺ and Cl⁻ assemble into a three-dimensional crystal in a 1:1 ratio. The drawing shows one layer. In the bulk, each ion has six nearest neighbors of the opposite charge.",
    caption: "The two ions take neighboring sites in the NaCl crystal.",
  }, { max: 800, min: -500, guides: [800, 400, 0, -400] },
  'Rounded cycle data from <a href="https://nrich.maths.org/problems/what-salt">NRICH</a>. The <a href="https://webbook.nist.gov/cgi/cbook.cgi?ID=C7647145&amp;Mask=2&amp;Units=SI">NIST Chemistry WebBook</a> gives −411.12 kJ mol⁻¹ for standard formation of NaCl(s).'),

  MgO: cycle("MgO", -602, "Mg(g) + O(g)", [
    {
      phase: "start", label: "Start", title: "Starting materials",
      equation: "Mg(s) + ½O₂(g)", change: 0,
      detail: "The reference state contains solid magnesium and oxygen gas. Each mole of MgO requires one mole of Mg and half a mole of O₂. Distances and motion are schematic.",
      caption: "A magnesium metal lattice and several oxygen molecules.",
    },
    {
      phase: "metal", label: "Free Mg", title: "Atomize magnesium",
      equation: "Mg(s) → Mg(g)", change: 147,
      detail: "Separating magnesium atoms from the metal requires energy before either 3s electron is removed.",
      caption: "One Mg atom leaves the surface of the metal.",
    },
    {
      phase: "dissociation", label: "Split O₂", title: "Atomize oxygen",
      equation: "½O₂(g) → O(g)", change: 249,
      detail: "Splitting one mole of O₂ gives two moles of O atoms. One mole of MgO needs one mole of O atoms, so this step uses half the O₂ bond dissociation enthalpy.",
      caption: "O₂ splits. Follow one oxygen atom through the cycle.",
    },
    {
      phase: "ionization", label: "Mg⁺", title: "First ionization of magnesium",
      equation: "Mg(g) → Mg⁺(g) + e⁻", change: 738,
      detail: "A neutral Mg atom has two 3s electrons. Removing the first leaves Mg⁺ with one 3s electron.",
      caption: "The first 3s electron leaves Mg, forming Mg⁺.",
    },
    {
      phase: "ionization", label: "Mg²⁺", title: "Second ionization of magnesium",
      equation: "Mg⁺(g) → Mg²⁺(g) + e⁻", change: 1451,
      detail: "The remaining 3s electron is more tightly bound in Mg⁺. Removing it costs 1,451 kJ mol⁻¹ and leaves Mg²⁺ with the closed-shell configuration [Ne].",
      caption: "The second 3s electron leaves Mg⁺. Both electrons are now free.",
    },
    {
      phase: "attachment", label: "O⁻", title: "First electron attachment to oxygen",
      equation: "O(g) + e⁻ → O⁻(g)", change: -141,
      detail: "A neutral oxygen atom binds the first electron and releases energy. One electron from magnesium is still free.",
      caption: "One electron joins oxygen to form O⁻.",
    },
    {
      phase: "attachment", label: "O²⁻", title: "Second electron attachment to oxygen",
      equation: "O⁻(g) + e⁻ → O²⁻(g)", change: 798,
      detail: "Adding an electron to an already negative O⁻ ion costs energy. Isolated O²⁻ is unstable. It serves as a formal gas-phase state in this cycle, and the crystal stabilizes oxide ions.",
      caption: "Energy is supplied to add the second electron to O⁻.",
    },
  ], {
    label: "MgO", title: "Assemble the magnesium oxide lattice",
    equation: "Mg²⁺(g) + O²⁻(g) → MgO(s)",
    detail: "Mg²⁺ and O²⁻ occupy alternating sites in the rock-salt structure. Their opposite double charges produce strong attraction that more than offsets the energy needed to prepare the gaseous ions.",
    caption: "Mg²⁺ and O²⁻ take neighboring sites in solid MgO.",
  }, { max: 3600, min: -900, guides: [3000, 2000, 1000, 0, -600] },
  'Rounded MgO cycle data from Burrows et al., <cite>Chemistry³</cite>, 3rd ed., chapter 6. <a href="https://www.vaia.com/en-us/textbooks/chemistry/chemistry-introducing-inorganic-organic-and-physical-chemistry-3-edition/chapter-6/problem-13-construct-a-born-haber-cycle-for-the-formation-of/">Worked MgO cycle</a>.'),
};
