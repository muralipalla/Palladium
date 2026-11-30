import { mountClassical } from './pw-classical.mjs';
import { mountCollisions } from './pw-collisions.mjs';
import { mountParticleState } from './pw-particle-state.mjs';
import { mountQuantum } from './pw-quantum.mjs';
import { mountEM3D } from './pw-em-3d.mjs';
import { mountUncertainty } from './pw-uncertainty.mjs';
import { mountDoubleSlit } from './pw-double-slit.mjs';
import { mountLightInterference } from './pw-light-interference.mjs';
import { mountPhotoelectric } from './pw-photoelectric.mjs';

mountClassical(document);
mountCollisions(document);
mountParticleState(document.getElementById('particle-state-lab'));
mountQuantum(document.getElementById('quantum-lab'));
mountEM3D(document.getElementById('em-lab'));
mountUncertainty(document.getElementById('uncertainty-lab'));
mountDoubleSlit(document.getElementById('double-slit-lab'));
mountLightInterference(document.getElementById('light-interference-lab'));
mountPhotoelectric(document.getElementById('photoelectric-lab'));
