// Notes use the track names without loading the question banks.
window.CalculusTracks = {
  derivatives: {
    title: "Derivatives", prefix: "d", keywords: "differentiate differentiation",
    get grades() { return window.CalculusDerivatives; }
  },
  applications: {
    title: "Applications of derivatives", prefix: "a", keywords: "AOD differentiation applied calculus",
    get grades() { return window.CalculusApplications; }
  },
  integration: {
    title: "Elementary integration", prefix: "i", keywords: "indefinite integrals antiderivatives",
    get grades() { return window.CalculusIntegration; }
  },
  "definite-integrals": {
    title: "Definite integrals", prefix: "f", keywords: "definite integration",
    get grades() { return window.CalculusDefiniteIntegrals; }
  },
  "standard-integrals": {
    title: "Standard integrals", prefix: "s", keywords: "standard forms indefinite integration quadratics radicals antiderivatives",
    get grades() { return window.CalculusStandardIntegrals; }
  },
  "multi-concept": {
    title: "Multi-concept integrals", prefix: "m", keywords: "multiconcept multistep multi step combined techniques integration",
    get grades() { return window.CalculusMultistepIntegrals; }
  }
};
