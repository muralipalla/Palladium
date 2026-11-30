export const MODEL_LIMITS = Object.freeze({
    xMin: -10,
    xMax: 10,
    collision: Object.freeze({
        tMax: 6,
        contactTime: 3,
        speed: 19 / 12,
        halfWidth: 1.25,
    }),
    acoustic: Object.freeze({
        tMax: 6,
        speed: 2,
        wavelength: 6,
        maxAmplitude: 0.22,
        defaultAmplitude: 0.12,
    }),
    electromagnetic: Object.freeze({
        tMax: 6,
        speed: 3,
        wavelength: 6,
    }),
    interference: Object.freeze({
        tMax: 8,
        overlapTime: 4,
        speed: 1.5,
        wavelength: 2.4,
        envelopeWidth: 1.5,
        maxAmplitude: 1,
    }),
});

const TAU = 2 * Math.PI;

function uniformRod(center, halfWidth, density, velocity, mass) {
    return {
        minX: center - halfWidth,
        maxX: center + halfWidth,
        center,
        density,
        velocity,
        mass,
    };
}

// Equal masses exchange velocities at contact in a one-dimensional elastic collision.
export function collisionModel(t) {
    const { speed, halfWidth, contactTime } = MODEL_LIMITS.collision;
    const centerDistance = halfWidth + speed * Math.abs(t - contactTime);
    const leftVelocity = t < contactTime ? speed : -speed;
    const mass = 2 * halfWidth;

    return {
        left: uniformRod(-centerDistance, halfWidth, 1, leftVelocity, mass),
        right: uniformRod(centerDistance, halfWidth, 1, -leftVelocity, mass),
        contactTime,
        atContact: t === contactTime,
    };
}

// Background density is 1. u = c * (rho - 1) solves linearized continuity
// for this right-traveling wave. Displacement is evaluated at a reference
// material coordinate and is consistent to first order in amplitude.
export function acousticModel(x, t, amplitude = MODEL_LIMITS.acoustic.defaultAmplitude) {
    const { speed, wavelength } = MODEL_LIMITS.acoustic;
    const waveNumber = TAU / wavelength;
    const phase = waveNumber * (x - speed * t);
    const perturbation = amplitude * Math.cos(phase);

    return {
        density: 1 + perturbation,
        perturbation,
        velocity: speed * perturbation,
        displacement: -amplitude / waveNumber * Math.sin(phase),
    };
}

// Display E_y/E_0 and c B_z/E_0 on the same normalized amplitude scale.
export function electromagneticModel(x, t) {
    const { speed, wavelength } = MODEL_LIMITS.electromagnetic;
    const field = Math.cos(TAU / wavelength * (x - speed * t));

    return { electric: field, magnetic: field };
}

// Each entire waveform translates without changing shape. At overlap, the
// two carrier arguments differ only by the selected relative phase.
export function interferenceModel(x, t, phase = 0, amplitude = 1) {
    const { speed, overlapTime, wavelength, envelopeWidth } = MODEL_LIMITS.interference;
    const center = speed * (t - overlapTime);
    const relativeXFirst = x - center;
    const relativeXSecond = x + center;
    const waveNumber = TAU / wavelength;
    const first = Math.exp(-0.5 * (relativeXFirst / envelopeWidth) ** 2) * Math.cos(waveNumber * relativeXFirst);
    const second = amplitude * Math.exp(-0.5 * (relativeXSecond / envelopeWidth) ** 2) * Math.cos(waveNumber * relativeXSecond + phase);

    return { first, second, sum: first + second };
}
