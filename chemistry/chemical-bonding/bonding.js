import { initIonization } from './ionization.js';
import { initAffinity } from './affinity.js';
import { initIonicSolid } from './ionic.js';

initIonization(document.querySelector('[data-ionization]'));
initAffinity(document.querySelector('[data-affinity]'));
initIonicSolid(document.querySelector('[data-ionic-solid]'));
