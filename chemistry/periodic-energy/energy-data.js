(() => {
  "use strict";

  // N_A × (joules per eV) ÷ 1000, using the exact SI defining constants.
  const kilojoulesPerMolePerEv = 6.02214076e23 * 1.602176634e-19 / 1000;

  // Atomic number, symbol, name, period, group, first ionization energy (eV),
  // electron affinity (eV or "unbound"), and optional estimated-ionization flag.
  // Null affinities omit missing data, limits, and estimates without a direct measurement.
  // Both detached series use null for group, matching the 15-element display rows.
  const rows = [
    // Period 1
    [1, "H", "Hydrogen", 1, 1, 13.59844, 0.754195],
    [2, "He", "Helium", 1, 18, 24.587389011, "unbound"],
    // Period 2
    [3, "Li", "Lithium", 2, 1, 5.391714996, 0.618049],
    [4, "Be", "Beryllium", 2, 2, 9.322699, "unbound"],
    [5, "B", "Boron", 2, 13, 8.298019, 0.279723],
    [6, "C", "Carbon", 2, 14, 11.260288, 1.2621226],
    [7, "N", "Nitrogen", 2, 15, 14.53413, "unbound"],
    [8, "O", "Oxygen", 2, 16, 13.618055, 1.4611136],
    [9, "F", "Fluorine", 2, 17, 17.42282, 3.4011898],
    [10, "Ne", "Neon", 2, 18, 21.564541, "unbound"],
    // Period 3
    [11, "Na", "Sodium", 3, 1, 5.13907696, 0.547926],
    [12, "Mg", "Magnesium", 3, 2, 7.646236, "unbound"],
    [13, "Al", "Aluminium", 3, 13, 5.985769, 0.43283],
    [14, "Si", "Silicon", 3, 14, 8.15168, 1.3895212],
    [15, "P", "Phosphorus", 3, 15, 10.486686, 0.746609],
    [16, "S", "Sulfur", 3, 16, 10.3600167, 2.0771042],
    [17, "Cl", "Chlorine", 3, 17, 12.967633, 3.612725],
    [18, "Ar", "Argon", 3, 18, 15.7596119, "unbound"],
    // Period 4
    [19, "K", "Potassium", 4, 1, 4.34066373, 0.501459],
    [20, "Ca", "Calcium", 4, 2, 6.113154921, 0.02455],
    [21, "Sc", "Scandium", 4, 3, 6.56149, 0.17938],
    [22, "Ti", "Titanium", 4, 4, 6.82812, 0.07554],
    [23, "V", "Vanadium", 4, 5, 6.746187, 0.52766],
    [24, "Cr", "Chromium", 4, 6, 6.76651, 0.675928],
    [25, "Mn", "Manganese", 4, 7, 7.434038, "unbound"],
    [26, "Fe", "Iron", 4, 8, 7.9024681, 0.153236],
    [27, "Co", "Cobalt", 4, 9, 7.88101, 0.662255],
    [28, "Ni", "Nickel", 4, 10, 7.639878, 1.157368],
    [29, "Cu", "Copper", 4, 11, 7.72638, 1.23578],
    [30, "Zn", "Zinc", 4, 12, 9.394197, "unbound"],
    [31, "Ga", "Gallium", 4, 13, 5.999302, 0.301166],
    [32, "Ge", "Germanium", 4, 14, 7.899435, 1.2326764],
    [33, "As", "Arsenic", 4, 15, 9.78855, 0.8048],
    [34, "Se", "Selenium", 4, 16, 9.752368, 2.0206047],
    [35, "Br", "Bromine", 4, 17, 11.81381, 3.363588],
    [36, "Kr", "Krypton", 4, 18, 13.9996055, "unbound"],
    // Period 5
    [37, "Rb", "Rubidium", 5, 1, 4.1771281, 0.485916],
    [38, "Sr", "Strontium", 5, 2, 5.69486745, 0.05206],
    [39, "Y", "Yttrium", 5, 3, 6.21726, 0.31129],
    [40, "Zr", "Zirconium", 5, 4, 6.634126, 0.433283],
    [41, "Nb", "Niobium", 5, 5, 6.75885, 0.9174],
    [42, "Mo", "Molybdenum", 5, 6, 7.09243, 0.74723],
    [43, "Tc", "Technetium", 5, 7, 7.11938, null],
    [44, "Ru", "Ruthenium", 5, 8, 7.3605, 1.04627],
    [45, "Rh", "Rhodium", 5, 9, 7.4589, 1.14289],
    [46, "Pd", "Palladium", 5, 10, 8.336839, 0.56214],
    [47, "Ag", "Silver", 5, 11, 7.576234, 1.30447],
    [48, "Cd", "Cadmium", 5, 12, 8.99382, "unbound"],
    [49, "In", "Indium", 5, 13, 5.7863558, 0.38392],
    [50, "Sn", "Tin", 5, 14, 7.343918, 1.11207],
    [51, "Sb", "Antimony", 5, 15, 8.608389, 1.047401],
    [52, "Te", "Tellurium", 5, 16, 9.009808, 1.970875],
    [53, "I", "Iodine", 5, 17, 10.451236, 3.0590465],
    [54, "Xe", "Xenon", 5, 18, 12.1298437, "unbound"],
    // Period 6
    [55, "Cs", "Caesium", 6, 1, 3.89390572743, 0.471626],
    [56, "Ba", "Barium", 6, 2, 5.2116646, 0.14462],
    [57, "La", "Lanthanum", 6, null, 5.5769, 0.557546],
    [58, "Ce", "Cerium", 6, null, 5.5386, 0.60016],
    [59, "Pr", "Praseodymium", 6, null, 5.4702, 0.10923, true],
    [60, "Nd", "Neodymium", 6, null, 5.52475, 0.09748],
    [61, "Pm", "Promethium", 6, null, 5.58187, null],
    [62, "Sm", "Samarium", 6, null, 5.643722, null],
    [63, "Eu", "Europium", 6, null, 5.670385, 0.116],
    [64, "Gd", "Gadolinium", 6, null, 6.1498, null],
    [65, "Tb", "Terbium", 6, null, 5.8638, 0.13131],
    [66, "Dy", "Dysprosium", 6, null, 5.939061, null],
    [67, "Ho", "Holmium", 6, null, 6.0215, null],
    [68, "Er", "Erbium", 6, null, 6.1077, null],
    [69, "Tm", "Thulium", 6, null, 6.184402, null],
    [70, "Yb", "Ytterbium", 6, null, 6.25416, null],
    [71, "Lu", "Lutetium", 6, null, 5.425871, 0.23882],
    [72, "Hf", "Hafnium", 6, 4, 6.82507, 0.178],
    [73, "Ta", "Tantalum", 6, 5, 7.549571, 0.328859],
    [74, "W", "Tungsten", 6, 6, 7.86403, 0.8165],
    [75, "Re", "Rhenium", 6, 7, 7.83352, 0.060396],
    [76, "Os", "Osmium", 6, 8, 8.43823, 1.077661],
    [77, "Ir", "Iridium", 6, 9, 8.96702, 1.564057],
    [78, "Pt", "Platinum", 6, 10, 8.95883, 2.1251],
    [79, "Au", "Gold", 6, 11, 9.225554, 2.30861],
    [80, "Hg", "Mercury", 6, 12, 10.437504, "unbound"],
    [81, "Tl", "Thallium", 6, 13, 6.1082873, 0.320053],
    [82, "Pb", "Lead", 6, 14, 7.4166799, 0.356721],
    [83, "Bi", "Bismuth", 6, 15, 7.285516, 0.942362],
    [84, "Po", "Polonium", 6, 16, 8.41807, null],
    [85, "At", "Astatine", 6, 17, 9.31751, 2.41578],
    [86, "Rn", "Radon", 6, 18, 10.7485, "unbound"],
    // Period 7
    [87, "Fr", "Francium", 7, 1, 4.0727411, null],
    [88, "Ra", "Radium", 7, 2, 5.2784239, null],
    [89, "Ac", "Actinium", 7, null, 5.380235, null],
    [90, "Th", "Thorium", 7, null, 6.3067, 0.60769],
    [91, "Pa", "Protactinium", 7, null, 5.89, null, true],
    [92, "U", "Uranium", 7, null, 6.19405, 0.31497],
    [93, "Np", "Neptunium", 7, null, 6.265608, null],
    [94, "Pu", "Plutonium", 7, null, 6.02576, null],
    [95, "Am", "Americium", 7, null, 5.97381, null],
    [96, "Cm", "Curium", 7, null, 5.992241, null],
    [97, "Bk", "Berkelium", 7, null, 6.19785, null],
    [98, "Cf", "Californium", 7, null, 6.281878, null],
    [99, "Es", "Einsteinium", 7, null, 6.3684, null],
    [100, "Fm", "Fermium", 7, null, 6.5, null, true],
    [101, "Md", "Mendelevium", 7, null, 6.58, null, true],
    [102, "No", "Nobelium", 7, null, 6.62621, null],
    [103, "Lr", "Lawrencium", 7, null, 4.96, null],
    [104, "Rf", "Rutherfordium", 7, 4, 6.02, null, true],
    [105, "Db", "Dubnium", 7, 5, 6.8, null, true],
    [106, "Sg", "Seaborgium", 7, 6, 7.8, null, true],
    [107, "Bh", "Bohrium", 7, 7, 7.7, null, true],
    [108, "Hs", "Hassium", 7, 8, 7.6, null, true],
    [109, "Mt", "Meitnerium", 7, 9, null, null],
    [110, "Ds", "Darmstadtium", 7, 10, null, null],
    [111, "Rg", "Roentgenium", 7, 11, null, null],
    [112, "Cn", "Copernicium", 7, 12, null, null],
    [113, "Nh", "Nihonium", 7, 13, null, null],
    [114, "Fl", "Flerovium", 7, 14, null, null],
    [115, "Mc", "Moscovium", 7, 15, null, null],
    [116, "Lv", "Livermorium", 7, 16, null, null],
    [117, "Ts", "Tennessine", 7, 17, null, null],
    [118, "Og", "Oganesson", 7, 18, null, null],
  ];

  // Selected PubChem Pauling-scale values. Leave poorly documented values for
  // astatine, francium, and the late actinoids blank, along with unsupplied data.
  const paulingValues = {
    H: 2.20,
    Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98,
    Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.90, P: 2.19, S: 2.58, Cl: 3.16,
    K: 0.82, Ca: 1.00, Sc: 1.36, Ti: 1.54, V: 1.63, Cr: 1.66, Mn: 1.55,
    Fe: 1.83, Co: 1.88, Ni: 1.91, Cu: 1.90, Zn: 1.65, Ga: 1.81, Ge: 2.01,
    As: 2.18, Se: 2.55, Br: 2.96, Kr: 3.00,
    Rb: 0.82, Sr: 0.95, Y: 1.22, Zr: 1.33, Nb: 1.60, Mo: 2.16, Tc: 1.90,
    Ru: 2.20, Rh: 2.28, Pd: 2.20, Ag: 1.93, Cd: 1.69, In: 1.78, Sn: 1.96,
    Sb: 2.05, Te: 2.10, I: 2.66, Xe: 2.60,
    Cs: 0.79, Ba: 0.89, La: 1.10, Ce: 1.12, Pr: 1.13, Nd: 1.14, Sm: 1.17,
    Gd: 1.20, Dy: 1.22, Ho: 1.23, Er: 1.24, Tm: 1.25, Lu: 1.27, Hf: 1.30,
    Ta: 1.50, W: 2.36, Re: 1.90, Os: 2.20, Ir: 2.20, Pt: 2.28, Au: 2.54,
    Hg: 2.00, Tl: 1.62, Pb: 2.33, Bi: 2.02, Po: 2.00,
    Ra: 0.90, Ac: 1.10, Th: 1.30, Pa: 1.50, U: 1.38, Np: 1.36, Pu: 1.28
  };

  const elements = rows.map(([number, symbol, name, period, group, ionizationEv, affinityEv, ionizationEstimated = false]) => {
    const bound = typeof affinityEv === "number";
    return {
      number,
      symbol,
      name,
      period,
      group,
      ionization: ionizationEv === null ? null : ionizationEv * kilojoulesPerMolePerEv,
      ionizationEstimated,
      affinity: bound ? affinityEv * kilojoulesPerMolePerEv : null,
      affinityStatus: bound ? "bound" : affinityEv === "unbound" ? "unbound" : "no-data",
      electronegativity: paulingValues[symbol] ?? null
    };
  });

  const sources = [
    {
      name: "NIST Atomic Spectra Database · first ionization energies",
      url: "https://physics.nist.gov/cgi-bin/ASD/ie.pl?at_num_out=on&e_out=0&el_name_out=on&format=0&order=0&sp_name_out=on&spectra=H-Ds+i&submit=Retrieve+Data&units=1"
    },
    {
      name: "Ning and Lu (2022) · atomic electron affinities, Table 3",
      url: "https://info.phys.tsinghua.edu.cn/henucl/ning/148.pdf#page=13"
    },
    {
      name: "NIST Chemistry WebBook · atomic hydrogen",
      url: "https://webbook.nist.gov/cgi/cbook.cgi?ID=C12385136&Mask=20"
    },
    {
      name: "NIST Chemistry WebBook · gas-phase ion thermochemistry",
      url: "https://webbook.nist.gov/chemistry/ion/"
    },
    {
      name: "IUPAC Gold Book · electron affinity convention",
      url: "https://goldbook.iupac.org/terms/view/E01977"
    },
    {
      name: "PubChem · electronegativity on the Pauling scale",
      url: "https://pubchem.ncbi.nlm.nih.gov/ptable/electronegativity/"
    }
  ];

  window.PeriodicEnergyData = { elements, sources };
})();
