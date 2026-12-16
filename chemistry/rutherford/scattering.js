// ke² = 1.44 MeV fm. E is the kinetic energy at infinity in MeV, b is in fm.
const coupling = 1.44 * 2 * 79;

export function scattering(b, energy) {
  const a = coupling / (2 * energy);
  const c = Math.hypot(a, b);

  // Repulsive Kepler hyperbola, rotated so the incoming asymptote points right.
  // u = 0 is periapsis. The same parameterization includes radial return at b = 0.
  function point(u) {
    return {
      x: -a + (b * b * Math.sinh(u) - a * a * Math.cosh(u)) / c,
      y: b + a * b * Math.exp(u) / c,
    };
  }

  // Physical time from closest approach multiplied by the incoming speed.
  const scaledTime = u => c * Math.sinh(u) + a * u;

  return { angle: 2 * Math.atan2(a, b), closest: a + c, point, scaledTime };
}
