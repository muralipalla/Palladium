const sigma = 1;
const equilibrium = sigma * 2 ** (1 / 6);

export const SOFT_SPHERE = Object.freeze({
  initialSeparation: 4 * sigma,
  sigma,
  epsilon: 1,
  densityWidth: 0.38 * sigma,
  contactDistance: equilibrium,
  equilibrium,
  stiffness: 24,
  minSpeed: 0.4,
  maxSpeed: 1.2,
  defaultSpeed: 0.8,
  mass: 1,
});

const reducedMass = SOFT_SPHERE.mass / 2;

// The prefactor keeps the area equal to one particle's mass at any positive width.
export function gaussianDensity(x, center, width = SOFT_SPHERE.densityWidth) {
  const offset = (x - center) / width;
  return SOFT_SPHERE.mass / (Math.sqrt(2 * Math.PI) * width) * Math.exp(-0.5 * offset ** 2);
}

// The radial force is the force on the right sphere. Positive values increase separation.
export function softPotential(kind, separation) {
  if (kind === 'lj') {
    const sixthPower = (SOFT_SPHERE.sigma / separation) ** 6;
    const scale = SOFT_SPHERE.epsilon;
    return {
      energy: 4 * scale * sixthPower * (sixthPower - 1),
      force: 24 * scale * sixthPower * (2 * sixthPower - 1) / separation,
    };
  }
  if (kind === 'harmonic') {
    const compression = Math.max(0, SOFT_SPHERE.contactDistance - separation);
    return {
      energy: 0.5 * SOFT_SPHERE.stiffness * compression ** 2,
      force: SOFT_SPHERE.stiffness * compression,
    };
  }
  throw new RangeError('Unknown soft-sphere potential');
}

function harmonicTrajectory(speed) {
  const { contactDistance, initialSeparation, stiffness } = SOFT_SPHERE;
  const relativeSpeed = 2 * speed;
  const angularFrequency = Math.sqrt(stiffness / reducedMass);
  const amplitude = relativeSpeed / angularFrequency;
  const compressionTime = Math.PI / (2 * angularFrequency);
  const flightTime = (initialSeparation - contactDistance) / relativeSpeed;
  const closestTime = flightTime + compressionTime;
  return {
    closestTime,
    closestSeparation: contactDistance - amplitude,
    separationAtOffset(offset) {
      if (offset <= compressionTime) {
        return contactDistance - amplitude * Math.cos(angularFrequency * offset);
      }
      return contactDistance + relativeSpeed * (offset - compressionTime);
    },
  };
}

function lennardJonesTrajectory(initialEnergy) {
  const { epsilon, initialSeparation } = SOFT_SPHERE;
  const turningPower = (1 + Math.sqrt(1 + initialEnergy / epsilon)) / 2;
  const closestSeparation = sigma / turningPower ** (1 / 6);
  const distance = initialSeparation - closestSeparation;
  const forceAtTurn = softPotential('lj', closestSeparation).force;

  // r = r_turn + distance * u² removes the integrable turning-point singularity
  // in dt/dr. The factored energy difference avoids subtracting U(r) from E.
  function timeDerivative(u) {
    if (u === 0) return Math.sqrt(2 * reducedMass * distance / forceAtTurn);
    const displacement = distance * u ** 2;
    const powerLoss = -turningPower * Math.expm1(-6 * Math.log1p(displacement / closestSeparation));
    const kinetic = 4 * epsilon * powerLoss * (2 * turningPower - powerLoss - 1);
    return 2 * distance * u / Math.sqrt(2 * kinetic / reducedMass);
  }

  // Tabulate time from closest approach using Simpson's rule over each interval.
  const intervals = 2048;
  const step = 1 / intervals;
  const timeByCoordinate = new Float64Array(intervals + 1);
  let startDerivative = timeDerivative(0);
  for (let i = 1; i <= intervals; i++) {
    const endDerivative = timeDerivative(i * step);
    const midpointDerivative = timeDerivative((i - 0.5) * step);
    timeByCoordinate[i] = timeByCoordinate[i - 1]
      + step / 6 * (startDerivative + 4 * midpointDerivative + endDerivative);
    startDerivative = endDerivative;
  }
  const closestTime = timeByCoordinate[intervals];
  return {
    closestTime,
    closestSeparation,
    separationAtOffset(offset) {
      let lower = 0;
      let upper = intervals;
      while (upper - lower > 1) {
        const middle = Math.floor((lower + upper) / 2);
        if (timeByCoordinate[middle] <= offset) lower = middle;
        else upper = middle;
      }
      const fraction = (offset - timeByCoordinate[lower]) / (timeByCoordinate[upper] - timeByCoordinate[lower]);
      return closestSeparation + distance * ((lower + fraction) * step) ** 2;
    },
  };
}

export function createSoftCollision(kind, speed = SOFT_SPHERE.defaultSpeed) {
  const { initialSeparation, maxSpeed, minSpeed, contactDistance } = SOFT_SPHERE;
  if (!Number.isFinite(speed) || speed < minSpeed || speed > maxSpeed) {
    throw new RangeError('Sphere speed is outside the supported range');
  }
  const initialEnergy = 0.5 * reducedMass * (2 * speed) ** 2 + softPotential(kind, initialSeparation).energy;
  const trajectory = kind === 'harmonic' ? harmonicTrajectory(speed) : lennardJonesTrajectory(initialEnergy);
  const { closestTime, closestSeparation } = trajectory;
  const duration = 2 * closestTime;

  return {
    duration,
    closestTime,
    closestSeparation,
    initialEnergy,
    sample(time) {
      const offset = Math.min(closestTime, Math.max(-closestTime, time - closestTime));
      const separation = trajectory.separationAtOffset(Math.abs(offset));
      const { energy: potential, force } = softPotential(kind, separation);
      const kinetic = offset === 0 ? 0 : Math.max(0, initialEnergy - potential);
      const relativeVelocity = offset === 0 ? 0 : Math.sign(offset) * Math.sqrt(2 * kinetic / reducedMass);
      // Prescribe longitudinal compression from the separation below the nominal diameter.
      // Both force laws continue to use center-to-center separation directly.
      const longitudinalStretch = Math.min(1, separation / contactDistance);
      return { separation, relativeVelocity, kinetic, potential, force, energy: kinetic + potential, longitudinalStretch };
    },
  };
}
