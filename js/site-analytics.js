(() => {
  "use strict";

  const measurementId = "G-97Q24MY5MH";
  const disableFlag = "ga-disable-" + measurementId;
  const alreadyDisabled = window[disableFlag] === true;
  const preferenceKey = "palladium.analytics.exclude";
  const preferencesPage = document.currentScript.hasAttribute("data-preferences");

  function readExclusion() {
    try {
      return localStorage.getItem(preferenceKey) === "1";
    } catch {
      return null;
    }
  }

  function syncPreference() {
    const excluded = readExclusion();
    window[disableFlag] = alreadyDisabled || excluded !== false;
    if (preferencesPage) {
      const status = document.getElementById("visit-status");
      const button = document.getElementById("change-preference");
      button.disabled = excluded === null;
      if (excluded === null) {
        status.textContent = "This browser is blocking site storage. Palladium skips Analytics while it cannot read your preference.";
      } else {
        status.textContent = excluded ? "Visits from this profile are excluded." : "Visits from this profile are included.";
        button.textContent = excluded ? "Include my visits again" : "Exclude my visits";
      }
    }
  }

  syncPreference();
  window.addEventListener("pageshow", syncPreference);
  window.addEventListener("storage", (event) => {
    if (event.key === preferenceKey || event.key === null) syncPreference();
  });

  if (preferencesPage) {
    document.getElementById("change-preference").addEventListener("click", () => {
      try {
        if (readExclusion()) localStorage.removeItem(preferenceKey);
        else localStorage.setItem(preferenceKey, "1");
        syncPreference();
      } catch {
        document.getElementById("visit-status").textContent = "This browser could not save the change. Check that Palladium can store site data and try again.";
      }
    });
    return;
  }

  if (window[disableFlag] || window.self !== window.top ||
      location.origin !== "https://muralipalla.github.io" || !location.pathname.startsWith("/Palladium/")) {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", measurementId);
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
  document.head.appendChild(tag);
})();
