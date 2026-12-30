(() => {
  "use strict";

  const kinematics = ["Practise kinematics", "../quizzes/universal_quiz_latex.html?subject=physics"];
  const links = {
    mechanics: [["Physics quizzes", "quizzes.html"]],
    motion: [kinematics, ["Try the hill puzzle", "../quizzes/einstein_two_mile_trap.html"]],
    "constant-acceleration": [kinematics],
    projectiles: [["Trace a projectile", "../simulations/Mechanics/projectile_trajectory_improved.html"], kinematics],
    "forces-friction": [["Practise Newton’s laws", "../quizzes/newtons-laws.html"]],
    "circular-motion": [kinematics],
    "momentum-collisions": [["Simulate an elastic collision", "../simulations/Mechanics/elastic_collision.html"]],
    "rotational-motion": [["Explore angular momentum", "../simulations/Mechanics/angular_momentum.html"]],
    "moment-of-inertia": [["Compare moments of inertia", "../simulations/Mechanics/angular_momentum.html"]],
    satellites: [["Explore Kepler’s laws", "../simulations/Mechanics/kepler_laws.html"]],
    "springs-pendulums": [["Time a pendulum", "../simulations/Mechanics/simple_pendulum.html"]],
    "travelling-waves": [["Explore wave phase", "../simulations/Waves/wave_illus.html"]],
    "wave-interference": [["Combine two waves", "../simulations/Waves/wave_interference_two_waves.html"]],
    "standing-waves": [["Find nodes and antinodes", "../simulations/Waves/stationary_wave_modes.html"]],
    "electromagnetic-waves": [["Explore electromagnetic waves", "../simulations/Waves/light_emwaves.html"]],
    "thermal-radiation": [["Explore blackbody radiation", "../simulations/Thermal/black_body_radiative_balance.html"]],
    "double-slit": [["Explore double-slit interference", "../simulations/Waves/particle_wave.html#double-slit"]]
  };

  showFormulaNotes(window.PhysicsNotes, { links });
})();
