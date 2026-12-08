const pendulumModel = (() => {
  const step = 1 / 480;
  const radiansPerDegree = Math.PI / 180;
  const referenceAirDensity = 1.225;
  const dragCoefficient = 0.47;

  function makeModel({ stringLength, radius, mass, releaseAngle, gravity, airResistance = 0 }) {
    const length = stringLength + radius;
    const frequency = Math.sqrt(gravity / length);
    const drag = airResistance * referenceAirDensity * dragCoefficient * Math.PI * radius ** 2 * length / (2 * mass);
    return {
      stringLength, radius, mass, releaseAngle, gravity, airResistance,
      length, weight: mass * gravity, initialAngle: releaseAngle * radiansPerDegree,
      frequency, smallAnglePeriod: 2 * Math.PI / frequency, drag,
    };
  }

  function startRun(model) {
    return { time: 0, angle: model.initialAngle, velocity: 0, rightTurnTime: 0, period: null, cycles: 0 };
  }

  function smallAngleAt(model, time) {
    return model.initialAngle * Math.cos(model.frequency * time);
  }

  function acceleration(model, angle, velocity) {
    return -(model.frequency ** 2) * Math.sin(angle) - model.drag * velocity * Math.abs(velocity);
  }

  function advance(model, run) {
    const { angle, velocity, time } = run;
    const k1 = acceleration(model, angle, velocity);
    const v2 = velocity + step * k1 / 2;
    const k2 = acceleration(model, angle + step * velocity / 2, v2);
    const v3 = velocity + step * k2 / 2;
    const k3 = acceleration(model, angle + step * v2 / 2, v3);
    const v4 = velocity + step * k3;
    const k4 = acceleration(model, angle + step * v3, v4);

    run.angle += step * (velocity + 2 * v2 + 2 * v3 + v4) / 6;
    run.velocity += step * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    run.time += step;
    if (velocity > 0 && run.velocity <= 0) {
      const crossing = time + step * velocity / (velocity - run.velocity);
      run.period = crossing - run.rightTurnTime;
      run.rightTurnTime = crossing;
      run.cycles++;
    }
  }

  return { step, radiansPerDegree, makeModel, startRun, smallAngleAt, advance };
})();
