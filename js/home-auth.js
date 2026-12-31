(() => {
  "use strict";

  const client = window.supabaseClient;
  const signInLink = document.getElementById("signInLink");
  const profileMenu = document.getElementById("profileMenu");
  const indicator = document.getElementById("signedInIndicator");
  const adminLink = document.getElementById("adminLink");
  const adminResultsLink = document.getElementById("adminResultsLink");
  let renderVersion = 0;
  let currentUserId = null;

  function displayName(user) {
    const metadata = user?.user_metadata || {};
    return metadata.display_name || metadata.full_name || metadata.name || user?.email?.split("@")[0] || "Learner";
  }

  async function render(session) {
    const version = ++renderVersion;
    const user = session?.user;
    if (currentUserId !== (user?.id || null)) profileMenu.open = false;
    currentUserId = user?.id || null;
    signInLink.hidden = !!user;
    profileMenu.hidden = !user;
    adminLink.hidden = true;
    adminResultsLink.hidden = true;

    if (!user) return;
    indicator.textContent = `Signed in as ${displayName(user)}`;

    const { data, error } = await client.rpc("is_site_admin");
    if (version === renderVersion && !error && data === true) {
      adminLink.hidden = false;
      adminResultsLink.hidden = false;
    }
  }

  document.addEventListener("click", (event) => {
    if (profileMenu.open && !profileMenu.contains(event.target)) profileMenu.open = false;
  });
  document.addEventListener("focusin", (event) => {
    if (profileMenu.open && !profileMenu.contains(event.target)) profileMenu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && profileMenu.open) {
      profileMenu.open = false;
      profileMenu.querySelector("summary").focus();
    }
  });

  if (!client) return;
  client.auth.onAuthStateChange((_event, session) => { void render(session); });
  void client.auth.getSession().then(({ data }) => {
    if (renderVersion === 0) void render(data.session);
  });
})();
