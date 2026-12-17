(() => {
  const frame = document.getElementById("bohr-preview");
  if (!frame) return;
  let observer;

  function fitModel() {
    observer?.disconnect();
    const body = frame.contentDocument?.body;
    if (!body?.querySelector("#canvasWrap")) return;
    function resize() {
      const height = Math.ceil(body.getBoundingClientRect().height);
      if (height > 0 && frame.clientHeight !== height) frame.style.height = height + "px";
    }
    resize();
    observer = new ResizeObserver(resize);
    observer.observe(body);
  }

  frame.addEventListener("load", fitModel);
  fitModel();
})();
