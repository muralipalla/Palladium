const keplerModel = (() => {
  const TAU = 2 * Math.PI;

  function periodYears(semiMajorAxis) {
    return Math.sqrt(semiMajorAxis ** 3);
  }

  function createOrbit(semiMajorAxis, eccentricity) {
    return {
      a: semiMajorAxis,
      b: semiMajorAxis * Math.sqrt(1 - eccentricity ** 2),
      c: semiMajorAxis * eccentricity,
      e: eccentricity,
      period: periodYears(semiMajorAxis),
    };
  }

  function eccentricAnomaly(meanAnomaly, eccentricity) {
    // E - e sin(E) is strictly increasing for a bound ellipse and |E - M| <= e.
    let lower = meanAnomaly - eccentricity;
    let upper = meanAnomaly + eccentricity;
    for (let iteration = 0; iteration < 44; iteration++) {
      const middle = (lower + upper) / 2;
      if (middle - eccentricity * Math.sin(middle) < meanAnomaly) lower = middle;
      else upper = middle;
    }
    return (lower + upper) / 2;
  }

  function positionAtAnomaly(orbit, anomaly) {
    return { x: orbit.a * Math.cos(anomaly), y: orbit.b * Math.sin(anomaly) };
  }

  function stateAtTime(orbit, fractionOfPeriod) {
    const anomaly = eccentricAnomaly(TAU * fractionOfPeriod, orbit.e);
    const position = positionAtAnomaly(orbit, anomaly);
    const distance = orbit.a * (1 - orbit.e * Math.cos(anomaly));
    // Vis-viva with GM = 4 pi² AU³/yr² in this normalized solar model.
    const speed = TAU * Math.sqrt(2 / distance - 1 / orbit.a);
    return { ...position, anomaly, distance, speed };
  }

  function sweptSector(orbit, startTime, duration) {
    const start = stateAtTime(orbit, startTime).anomaly;
    // Keep the end on the same continuous time axis across perihelion.
    const end = stateAtTime(orbit, startTime + duration).anomaly;
    return { start, end, area: Math.PI * orbit.a * orbit.b * duration };
  }

  function orbitClock(orbit, elapsedYears) {
    const quotient = elapsedYears / orbit.period;
    const nearest = Math.round(quotient);
    // Values within floating-point roundoff represent the same crossing.
    const turns = Math.abs(quotient - nearest) <= 4 * Number.EPSILON * Math.max(1, quotient) ? nearest : quotient;
    const laps = Math.floor(turns);
    // Perihelion crossings fall on integer turns, including those between frames.
    const measured = laps > 0 ? laps * orbit.period - (laps - 1) * orbit.period : null;
    return { phase: turns - laps, laps, measured };
  }

  function fitPowerLaw(points) {
    if (new Set(points.map(point => point.a)).size < 2) return null;
    const logs = points.map(point => ({ x: Math.log10(point.a), y: Math.log10(point.period) }));
    const meanX = logs.reduce((sum, point) => sum + point.x, 0) / logs.length;
    const meanY = logs.reduce((sum, point) => sum + point.y, 0) / logs.length;
    let xx = 0;
    let xy = 0;
    let yy = 0;
    for (const { x, y } of logs) {
      xx += (x - meanX) ** 2;
      xy += (x - meanX) * (y - meanY);
      yy += (y - meanY) ** 2;
    }
    const exponent = xy / xx;
    const intercept = meanY - exponent * meanX;
    const residual = logs.reduce((sum, { x, y }) => sum + (y - (intercept + exponent * x)) ** 2, 0);
    return { exponent, intercept, coefficient: 10 ** intercept, rSquared: yy ? 1 - residual / yy : null };
  }

  return { createOrbit, periodYears, positionAtAnomaly, stateAtTime, sweptSector, orbitClock, fitPowerLaw };
})();
