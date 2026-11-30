export const SLIT_MIN = -5;
export const SLIT_MAX = 5;

const SLIT_WIDTH_TO_SPACING = 0.2;
const INTEGRATION_STEPS = 1000;

export function singleSlitIntensity(u, ratio) {
  const angle = SLIT_WIDTH_TO_SPACING * Math.PI * u / ratio;
  const sinc = angle === 0 ? 1 : Math.sin(angle) / angle;
  return sinc ** 2;
}

export function doubleSlitIntensity(u, ratio, phase = 0) {
  const angle = Math.PI * u / ratio + phase / 2;
  return singleSlitIntensity(u, ratio) * Math.cos(angle) ** 2;
}

// Coordinates are scaled by the reference fringe spacing, u = yd/(λ₀L).
// The independent-path comparison keeps the one-slit spread and adds the
// two identical probability profiles without a coherence term.
export function createSlitDistribution(ratio, mode = 'coherent', phase = 0) {
  if (!Number.isFinite(ratio) || ratio <= 0) throw new RangeError('Wavelength ratio must be positive.');
  let intensity;
  switch (mode) {
    case 'coherent': intensity = u => doubleSlitIntensity(u, ratio, phase); break;
    case 'single':
    case 'independent': intensity = u => singleSlitIntensity(u, ratio); break;
    default: throw new RangeError(`Unknown slit mode: ${mode}`);
  }

  const span = SLIT_MAX - SLIT_MIN;
  const step = span / INTEGRATION_STEPS;
  let sum = (intensity(SLIT_MIN) + intensity(SLIT_MAX)) / 2;
  for (let i = 1; i < INTEGRATION_STEPS; i++) sum += intensity(SLIT_MIN + i * step);
  const area = sum * step;

  return {
    density(u) {
      return u >= SLIT_MIN && u <= SLIT_MAX ? intensity(u) / area : 0;
    },
    sample(random = Math.random) {
      // Both relative intensity functions are bounded above by one.
      while (true) {
        const u = SLIT_MIN + span * random();
        if (random() < intensity(u)) return u;
      }
    },
  };
}
