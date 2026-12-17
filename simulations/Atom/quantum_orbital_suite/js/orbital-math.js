const PI = Math.PI;
const TWO_PI = 2 * Math.PI;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function factorial(n) {
  if (n < 0) return NaN;
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

export function binomial(n, k) {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= k; i += 1) {
    result *= (n - k + i) / i;
  }
  return result;
}

export function associatedLaguerre(k, alpha, x) {
  // L_k^alpha(x) = sum_i (-1)^i * C(k+alpha, k-i) * x^i / i!
  let sum = 0;
  for (let i = 0; i <= k; i += 1) {
    const sign = (i % 2 === 0) ? 1 : -1;
    sum += sign * binomial(k + alpha, k - i) * Math.pow(x, i) / factorial(i);
  }
  return sum;
}

export function associatedLegendre(l, m, x) {
  // Includes the Condon-Shortley phase (-1)^m.
  m = Math.abs(m);
  x = clamp(x, -1, 1);
  if (m > l) return 0;

  let pmm = 1;
  if (m > 0) {
    const somx2 = Math.sqrt(Math.max(0, 1 - x * x));
    let fact = 1;
    for (let i = 1; i <= m; i += 1) {
      pmm *= -fact * somx2;
      fact += 2;
    }
  }

  if (l === m) return pmm;

  let pmmp1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pmmp1;

  let pll = 0;
  for (let ll = m + 2; ll <= l; ll += 1) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
    pmm = pmmp1;
    pmmp1 = pll;
  }

  return pll;
}

export function radialR(n, l, r) {
  if (n < 1 || l < 0 || l > n - 1 || r < 0) return 0;
  const rho = (2 * r) / n; // a0 = 1
  const k = n - l - 1;
  const alpha = 2 * l + 1;
  const norm = Math.sqrt(Math.pow(2 / n, 3) * factorial(k) / (2 * n * factorial(n + l)));
  return norm * Math.exp(-rho / 2) * Math.pow(rho, l) * associatedLaguerre(k, alpha, rho);
}

export function realSphericalHarmonic(l, m, theta, phi) {
  const absM = Math.abs(m);
  if (absM > l) return 0;

  const x = Math.cos(theta);
  const p = associatedLegendre(l, absM, x);
  const norm = Math.sqrt(((2 * l + 1) / (4 * PI)) * factorial(l - absM) / factorial(l + absM));

  if (m === 0) return norm * p;
  if (m > 0) return Math.sqrt(2) * norm * p * Math.cos(absM * phi);
  return Math.sqrt(2) * norm * p * Math.sin(absM * phi);
}

export function psiValue(n, l, m, r, theta, phi) {
  return radialR(n, l, r) * realSphericalHarmonic(l, m, theta, phi);
}

export function psiDensity(n, l, m, r, theta, phi) {
  const psi = psiValue(n, l, m, r, theta, phi);
  return psi * psi;
}

export function radialProbability(n, l, r) {
  const rr = radialR(n, l, r);
  return r * r * rr * rr;
}

// Invert an increasing tabulated function on the unit interval.
export function inverseTable(table, value) {
  let lo = 0, hi = table.length - 1;
  if (value <= table[lo]) return 0;
  if (value >= table[hi]) return 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (table[mid] < value) lo = mid;
    else hi = mid;
  }
  return (lo + (value - table[lo]) / (table[hi] - table[lo])) / (table.length - 1);
}

function cumulativeDistribution(weight, steps) {
  const table = new Float64Array(steps + 1);
  let previous = weight(0);
  for (let i = 1; i <= steps; i++) {
    const next = weight(i / steps);
    table[i] = table[i - 1] + (previous + next) / (2 * steps);
    previous = next;
  }
  const total = table[steps];
  for (let i = 1; i <= steps; i++) table[i] /= total;
  return table;
}

const halfPi = PI / 2;
const azimuthQuarter = cumulativeDistribution(t => Math.cos(halfPi * t) ** 2, 512);

function samplePhi(m, u) {
  if (m === 0) return TWO_PI * u;
  const sectors = 4 * Math.abs(m), sector = Math.floor(u * sectors);
  const angle = halfPi * inverseTable(azimuthQuarter, u * sectors - sector);
  const offset = sector % 2 === 0 ? angle : halfPi - angle;
  return ((sector * halfPi + offset + (m < 0 ? halfPi : 0)) / Math.abs(m)) % TWO_PI;
}

function radicalInverse(index, base) {
  let value = 0, place = 1 / base;
  while (index > 0) {
    value += (index % base) * place;
    index = Math.floor(index / base);
    place /= base;
  }
  return value;
}

export function makeOrbitalProfile(n, l, m) {
  // r = n² t/(1−t) covers the whole half-line. Include the radial Jacobian dr/dt.
  const scale = n * n;
  const radialCDF = cumulativeDistribution(t => {
    if (t === 1) return 0;
    return radialProbability(n, l, scale * t / (1 - t)) * scale / (1 - t) ** 2;
  }, 4096);
  const radiusAt = u => {
    const t = inverseTable(radialCDF, u);
    return scale * t / (1 - t);
  };
  const polarCDF = cumulativeDistribution(t => associatedLegendre(l, m, 2 * t - 1) ** 2, 2048);
  const cosineAt = u => 2 * inverseTable(polarCDF, u) - 1;

  // A deterministic Hammersley sample covers the three probability coordinates.
  // Its tenth density percentile estimates the contour enclosing 90% probability.
  const count = l === 0 ? 4096 : 16384;
  const densities = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const r = radiusAt((i + .5) / count);
    const theta = Math.acos(cosineAt(radicalInverse(i + 1, 2)));
    // All quadrants have the same distribution of squared amplitudes.
    const phase = halfPi * inverseTable(azimuthQuarter, radicalInverse(i + 1, 3));
    const phi = m === 0 ? 0 : (phase + (m < 0 ? halfPi : 0)) / Math.abs(m);
    densities[i] = psiDensity(n, l, m, r, theta, phi);
  }
  densities.sort();
  const contourDensity = densities[Math.floor(densities.length / 10)];
  // This quantile sizes the view and radial chart. It never bounds cloud samples.
  return {n, l, m, radiusAt, cosineAt, viewRadius:radiusAt(.9999), contourDensity};
}

export function sampleOrbitalCloud(profile, count, random = Math.random) {
  const {n, l, m, viewRadius, radiusAt, cosineAt} = profile;
  const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const radius = radiusAt(random()), cosine = cosineAt(random()), phi = samplePhi(m, random());
    const sine = Math.sqrt(Math.max(0, 1 - cosine * cosine)), distance = radius / viewRadius;
    const offset = 3 * i;
    positions[offset] = distance * sine * Math.cos(phi);
    positions[offset + 1] = distance * cosine;
    positions[offset + 2] = distance * sine * Math.sin(phi);
    const positive = psiValue(n, l, m, radius, Math.acos(cosine), phi) >= 0;
    colors[offset] = positive ? .27 : 1;
    colors[offset + 1] = positive ? .61 : .53;
    colors[offset + 2] = positive ? 1 : .22;
  }
  return {positions, colors};
}

export function orbitalLabel(n, l, m) {
  const names = ['s', 'p', 'd', 'f', 'g', 'h'];
  return `${n}${names[l] ?? `l=${l}`}, m = ${m}`;
}
