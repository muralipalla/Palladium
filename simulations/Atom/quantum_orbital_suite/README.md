# Hydrogen Orbital Probability Visualizer

A static HTML + Three.js website for visualizing hydrogen-like atomic orbitals.

## What it shows

- Quantum number controls for `n`, `l`, and `m`.
- A true probability cloud sampled from `|psi(r, theta, phi)|^2`.
- A phase-colored, equal-density surface enclosing approximately 90% of the probability. Low and High change the cloud point count and surface detail.
- XY, YZ and ZX cuts pair a clipped 3D view with a face-on map of the density through the nucleus.
- Radial distribution plot: `r^2 |R_nl(r)|^2`.
- Mouse camera controls and X/Y/Z orbital orientation sliders.
- PNG snapshot export.

## Run locally

Because the app uses ES modules, run it through a tiny local server instead of double-clicking the file:

```bash
cd quantum_orbital_suite
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Deploy on GitHub Pages

Upload the folder contents to your repository and enable GitHub Pages. No build step is required.

## Notes for teaching

The cloud samples the radial and angular probability distributions. The radial plot's upper limit sets the display scale. Cloud points can occur beyond that distance. Both resolutions use the same model and density contour.

The code uses dimensionless Bohr radius units with `a0 = 1`.
