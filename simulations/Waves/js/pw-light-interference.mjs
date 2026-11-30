import {
  SLIT_MIN, SLIT_MAX, singleSlitIntensity, doubleSlitIntensity,
} from './pw-slit-model.mjs';

const REFERENCE_WAVELENGTH = 550;
const BAND_COUNT = 228;
const SCREEN_X = 305;
const SCREEN_TOP = 19;
const SCREEN_BOTTOM = 247;
const SCREEN_WIDTH = 22;
const svgNamespace = 'http://www.w3.org/2000/svg';

function wavelengthColor(wavelength) {
  const samples = [
    [420, [155, 108, 255]],
    [470, [75, 162, 255]],
    [520, [80, 237, 150]],
    [550, [171, 251, 79]],
    [585, [255, 225, 86]],
    [620, [255, 146, 75]],
    [680, [255, 82, 111]],
  ];
  const upper = samples.findIndex(([value]) => value >= wavelength);
  if (upper <= 0) return `rgb(${samples[0][1].join(', ')})`;
  const [start, low] = samples[upper - 1];
  const [end, high] = samples[upper];
  const mix = (wavelength - start) / (end - start);
  return `rgb(${low.map((value, i) => Math.round(value + (high[i] - value) * mix)).join(', ')})`;
}

export function mountLightInterference(container) {
  if (!container) return;
  container.innerHTML = `
    <div class="pw-optics">
      <div class="pw-optics-controls">
        <label>Open slits
          <select class="pw-optics-slits">
            <option value="both">Both slits</option>
            <option value="one">One slit</option>
          </select>
        </label>
        <label>Wavelength <output class="pw-optics-wavelength-value" aria-hidden="true"></output>
          <input class="pw-optics-wavelength" type="range" min="420" max="680" step="5" value="550" aria-label="Light wavelength">
        </label>
        <label class="pw-optics-plate-control">
          <input class="pw-optics-plate-input" type="checkbox"> Insert phase plate
        </label>
      </div>

      <figure class="pw-optics-figure">
        <div class="pw-optics-diagram">
          <div class="pw-optics-diagram-labels" aria-hidden="true">
            <span>Light source</span><span>Slit mask</span><span>Screen</span>
          </div>
          <svg viewBox="0 0 400 266" preserveAspectRatio="none" role="img" aria-label="Schematic of a light source, slit mask and vertical detector screen.">
            <path class="pw-optics-beam" d="M 54 126 L 155 91 L 155 175 L 54 140 Z"/>
            <circle class="pw-optics-source" cx="48" cy="133" r="9"/>
            <path class="pw-optics-mask" d="M 164 19 V 103 M 164 116 V 150 M 164 163 V 247"/>
            <path class="pw-optics-blocked" d="M 164 150 V 163" visibility="hidden"/>
            <rect class="pw-optics-phase-plate" x="176" y="145" width="9" height="23" rx="2" visibility="hidden"/>
            <rect class="pw-optics-detector" x="305" y="19" width="22" height="228" rx="2"/>
            <g class="pw-optics-screen-bands" aria-hidden="true"></g>
            <path class="pw-optics-mark" d="M 330 133 H 339"/>
          </svg>
        </div>
        <figcaption>
          <strong>Try it.</strong> Block one slit to see the broad diffraction pattern. Open both slits and insert the phase plate to shift the fringes. Change the wavelength to vary their spacing. Apparatus spacing is schematic.
        </figcaption>
      </figure>

      <p class="pw-optics-center" role="status">Center intensity <strong></strong></p>
      <details class="pw-optics-detail">
        <summary>How does the phase plate move the fringes?</summary>
        <p>The model assumes equal, coherent illumination at both slits. The transparent plate adds a fixed optical delay in the lower path. At 550 nm the delay is half a wavelength, so a bright center becomes dark. A single slit diffracts on its own. The center reading is relative to both slits open with the plate removed.</p>
      </details>
    </div>`;

  const slits = container.querySelector('.pw-optics-slits');
  const wavelengthInput = container.querySelector('.pw-optics-wavelength');
  const wavelengthOutput = container.querySelector('.pw-optics-wavelength-value');
  const plateInput = container.querySelector('.pw-optics-plate-input');
  const diagram = container.querySelector('svg');
  const blockedSlit = diagram.querySelector('.pw-optics-blocked');
  const phasePlate = diagram.querySelector('.pw-optics-phase-plate');
  const source = diagram.querySelector('.pw-optics-source');
  const beam = diagram.querySelector('.pw-optics-beam');
  const screen = diagram.querySelector('.pw-optics-screen-bands');
  const centerIntensity = container.querySelector('.pw-optics-center strong');
  const bandHeight = (SCREEN_BOTTOM - SCREEN_TOP) / BAND_COUNT;
  const bands = Array.from({ length: BAND_COUNT }, (_, index) => {
    const element = document.createElementNS(svgNamespace, 'rect');
    element.setAttribute('x', SCREEN_X + 1);
    element.setAttribute('width', SCREEN_WIDTH - 2);
    element.setAttribute('y', SCREEN_TOP + index * bandHeight);
    element.setAttribute('height', bandHeight);
    screen.append(element);
    return { element, position: SLIT_MAX - (SLIT_MAX - SLIT_MIN) * (index + 0.5) / BAND_COUNT };
  });

  function render() {
    const wavelength = Number(wavelengthInput.value);
    const ratio = wavelength / REFERENCE_WAVELENGTH;
    const both = slits.value === 'both';
    const plateInserted = both && plateInput.checked;
    const phase = plateInserted ? Math.PI / ratio : 0;
    const intensity = position => both
      ? doubleSlitIntensity(position, ratio, phase)
      : singleSlitIntensity(position, ratio) / 4;
    const color = wavelengthColor(wavelength);

    wavelengthOutput.textContent = `${wavelength} nm`;
    wavelengthInput.setAttribute('aria-valuetext', `${wavelength} nanometers`);
    plateInput.disabled = !both;
    blockedSlit.setAttribute('visibility', both ? 'hidden' : 'visible');
    phasePlate.setAttribute('visibility', plateInserted ? 'visible' : 'hidden');
    source.setAttribute('fill', color);
    beam.setAttribute('fill', color);
    screen.setAttribute('fill', color);
    for (const { element, position } of bands) {
      element.setAttribute('fill-opacity', Math.sqrt(intensity(position)));
    }

    const percent = Math.round(100 * intensity(0));
    centerIntensity.textContent = `${percent}%`;
    const configuration = both ? 'Both slits open' : 'One slit open';
    const plateStatus = plateInserted ? ' with the phase plate inserted' : '';
    diagram.setAttribute('aria-label', `Schematic of a light source, slits and a vertical screen. ${configuration}${plateStatus}. Relative intensity at the center of the screen is ${percent} percent.`);
  }

  slits.addEventListener('change', render);
  wavelengthInput.addEventListener('input', render);
  plateInput.addEventListener('change', render);
  render();
}
