// NIST ASD v5.12 ground-state configurations and successive ionization energies in eV.
// https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html (all spectra for each element).
// Use the tabulated central values, including evaluated and theoretical thresholds.
export const kilojoulesPerMolePerEV = 96.48533212331;

// For these elements (Z ≤ 18), charge states with equal electron counts have the
// same occupied subshells. Columns give the configuration and the subshell ionized.
const groundStatesByElectronCount = [
  ['No bound electrons', null],
  ['1s¹', '1s'],
  ['[He]', '1s'],
  ['[He] 2s¹', '2s'],
  ['[He] 2s²', '2s'],
  ['[He] 2s² 2p¹', '2p'],
  ['[He] 2s² 2p²', '2p'],
  ['[He] 2s² 2p³', '2p'],
  ['[He] 2s² 2p⁴', '2p'],
  ['[He] 2s² 2p⁵', '2p'],
  ['[Ne]', '2p'],
  ['[Ne] 3s¹', '3s'],
  ['[Ne] 3s²', '3s'],
  ['[Ne] 3s² 3p¹', '3p'],
  ['[Ne] 3s² 3p²', '3p'],
  ['[Ne] 3s² 3p³', '3p'],
  ['[Ne] 3s² 3p⁴', '3p'],
  ['[Ne] 3s² 3p⁵', '3p'],
  ['[Ne] 3s² 3p⁶', '3p'],
];

function species(name, shells, thresholdsEV, comparison) {
  const protons = shells.reduce((sum, count) => sum + count, 0);
  const states = groundStatesByElectronCount.slice(0, protons + 1).reverse();
  return {
    name, protons, shells, comparison,
    energy: thresholdsEV.map((ev) => Math.round(ev * kilojoulesPerMolePerEV * 10)),
    configuration: states.map(([configuration]) => configuration),
    orbital: states.slice(0, -1).map(([, subshell]) => subshell),
  };
}

export const elements = {
  Na: species('Sodium', [2, 8, 1], [
      5.13907696, 47.28636, 71.6200, 98.936, 138.404, 172.23,
      208.504, 264.192, 299.856, 1465.0992, 1648.702285,
    ],
    'Sodium’s single 3s electron is relatively easy to remove. Na⁺ has neon’s closed-shell configuration. The second ionization removes a 2p electron from what was the neutral atom’s core.'),
  Mg: species('Magnesium', [2, 8, 2], [
      7.646236, 15.035271, 80.1436, 109.2654, 141.33, 186.76,
      225.02, 265.924, 327.99, 367.489, 1761.8049, 1962.663889,
    ],
    'The first two removals take the two 3s electrons. Mg²⁺ then has neon’s closed-shell configuration, [Ne]. Removing a 2p electron from this inner n = 2 shell takes 5.33 times the photon energy needed to remove the second 3s electron.'),
  Cl: species('Chlorine', [2, 8, 7], [
      12.967633, 23.81364, 39.80, 53.24, 67.68, 96.94,
      114.2013, 348.306, 400.851, 456.7, 530.0, 591.58,
      656.30, 750.23, 809.198, 3658.34366, 3946.29179,
    ],
    'The first five removals empty 3p, and the next two empty 3s. The eighth removes a 2p electron from a closed shell closer to the nucleus.'),
  Ar: species('Argon', [2, 8, 8], [
      15.7596119, 27.62967, 40.735, 59.58, 74.84, 91.290,
      124.41, 143.4567, 422.60, 479.76, 540.4, 619.0,
      685.5, 755.13, 855.5, 918.375, 4120.66559, 4426.22407,
    ],
    'Argon starts with a filled n = 3 shell. After six 3p and two 3s electrons are removed, the ninth ionization reaches the n = 2 shell.'),
  Ne: species('Neon', [2, 8], [
      21.564541, 40.96297, 63.4233, 97.1900, 126.247, 157.934,
      207.271, 239.0970, 1195.8082, 1362.199256,
    ],
    'Neon starts with a filled n = 2 shell. After eight removals only 1s² remains. The ninth ionization removes the first of these tightly bound 1s electrons.'),
};
