// Shared renderer for the local MathJax bundle. All prose stays plain text.
window.MathJax = { startup: { typeset: false } };

window.MathDisplay = (() => {
  async function ready() {
    await MathJax.startup.promise;
    // With automatic typesetting off, install the SVG and assistive MathML styles once.
    MathJax.startup.document.updateDocument();
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formula(tex, display = false) {
    const container = element("span", display ? "math-block" : "math-inline");
    const math = MathJax.tex2svg(tex, { display });
    if (parseFloat(math.querySelector("svg").getAttribute("width")) > 28) container.classList.add("wide");
    container.append(math);
    return container;
  }

  function prose(tag, text, className) {
    const node = element(tag, className);
    let offset = 0;
    for (const match of text.matchAll(/\\\((.*?)\\\)/gs)) {
      node.append(text.slice(offset, match.index), formula(match[1]));
      offset = match.index + match[0].length;
    }
    node.append(text.slice(offset));
    return node;
  }

  return { ready, element, formula, prose };
})();
