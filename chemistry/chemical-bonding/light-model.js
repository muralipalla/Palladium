export function lightModelControl(name) {
  return `<fieldset class="bond-light-model">
    <legend>Light model</legend>
    <div class="bond-light-choices">
      <label><input type="radio" name="${name}" value="wave" checked><span>Wave</span></label>
      <label><input type="radio" name="${name}" value="photon"><span>Photon</span></label>
    </div>
  </fieldset>`;
}
