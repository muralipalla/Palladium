(() => {
  const options = {
    3000: { peak: "966 nm · infrared", alt: "At 3,000 K the wavelength spectrum peaks at 966 nm, beyond the red end of the visible band." },
    6000: { peak: "483 nm · visible light", alt: "At 6,000 K the peak has moved to a shorter wavelength, 483 nm, inside the visible band." }
  };
  const controls = document.getElementById("demo-controls");
  const plot = document.getElementById("demo-plot");
  const reading = document.getElementById("demo-reading");
  function update() {
    const temperature = controls.querySelector(":checked").value;
    plot.src = `assets/images/explore-blackbody-${temperature}.webp`;
    plot.alt = options[temperature].alt;
    reading.textContent = "Peak at " + options[temperature].peak;
  }
  controls.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  controls.hidden = false;
  update();
})();
