export function initSkillsPlanner(skillGroups, storagePrefix) {
  const skillsById = new Map(skillGroups.flatMap(group => group.skills.map(skill => [skill.id, skill])));
  const list = document.querySelector("#skill-groups");
  const sidebar = document.querySelector("#skills-nav");
  const search = document.querySelector("#skill-search");
  const grade = document.querySelector("#skill-grade");
  const empty = document.querySelector("#skills-empty");
  const progress = document.querySelector("#total-progress");
  const totalCount = document.querySelector("#total-count");
  const template = document.querySelector("#skill-template");
  const ticks = new Map();
  const notes = new Map();

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function storageUnavailable() {
    document.querySelector("#storage-note").textContent = "Keep this page open to retain progress and notes for this session. Browser storage is unavailable.";
  }

  function load(key) {
    try { return localStorage.getItem(key) ?? ""; }
    catch { storageUnavailable(); return ""; }
  }

  function save(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      storageUnavailable();
    }
  }

  function updateProgress() {
    let complete = 0;
    for (const tick of ticks.values()) complete += Number(tick.checked);
    progress.value = complete;
    totalCount.textContent = complete + " / " + progress.max;
  }

  function renderSkill(skill, groupTitle) {
    const row = template.content.firstElementChild.cloneNode(true);
    row.id = skill.id;
    row.querySelector("h3").textContent = skill.title;
    row.querySelector(".skill-grade").textContent = "Class " + skill.grade;
    const scope = skill.scope || (skill.formative ? "Formative only" : "");
    const scopeBadge = row.querySelector(".skill-scope");
    scopeBadge.textContent = scope;
    scopeBadge.hidden = !scope;
    row.querySelector(".skill-goal").textContent = skill.goal;

    const requirements = row.querySelector(".skill-requirements ul");
    for (const prerequisite of skill.prerequisites) {
      const item = make("li");
      if (prerequisite.startsWith("#")) {
        const link = make("a", "", skillsById.get(prerequisite.slice(1)).title);
        link.href = prerequisite;
        item.append(link);
      } else {
        item.textContent = prerequisite;
      }
      requirements.append(item);
    }
    if (skill.resource) {
      const resource = row.querySelector(".skill-resource");
      [resource.textContent, resource.href] = skill.resource;
      resource.hidden = false;
    }

    for (const input of row.querySelectorAll("input[data-stage]")) {
      const key = storagePrefix + skill.id + ":" + input.dataset.stage;
      const stage = input.nextElementSibling.textContent;
      input.setAttribute("aria-label", stage + " · " + skill.title);
      input.checked = load(key) === "1";
      ticks.set(key, input);
      input.addEventListener("change", () => {
        save(key, input.checked ? "1" : "");
        updateProgress();
      });
    }

    const requirementNames = Array.from(requirements.children, item => item.textContent);
    const searchableText = [groupTitle, skill.title, skill.goal, ...requirementNames, scope].join(" ").toLowerCase();
    return { row, grade: skill.grade, searchableText };
  }

  const sections = skillGroups.map((group, index) => {
    const link = make("a", "", group.title);
    link.href = "#" + group.id;
    sidebar.append(link);

    const section = make("details", "skill-group");
    section.id = group.id;
    section.open = index === 0;
    const summary = make("summary");
    const count = make("span", "skill-count");
    summary.append(make("h2", "", group.title), count);

    const skills = group.skills.map(skill => renderSkill(skill, group.title));
    const content = make("div", "skill-group-content");
    content.append(...skills.map(skill => skill.row));

    const noteKey = storagePrefix + "notes:" + group.id;
    const label = make("label", "skills-notes", "Planning notes");
    const field = make("textarea");
    field.rows = 2;
    field.setAttribute("aria-label", "Planning notes · " + group.title);
    field.value = load(noteKey);
    notes.set(noteKey, field);
    field.addEventListener("input", () => save(noteKey, field.value));
    label.append(field);
    content.append(label);

    section.append(summary, content);
    list.append(section);
    return { section, count, skills };
  });

  function filterSkills() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let total = 0;
    for (const { section, count, skills } of sections) {
      let shown = 0;
      for (const skill of skills) {
        const visible = (!grade.value || skill.grade === grade.value) && words.every(word => skill.searchableText.includes(word));
        skill.row.hidden = !visible;
        shown += Number(visible);
      }
      section.hidden = shown === 0;
      count.textContent = shown + (shown === 1 ? " skill" : " skills");
      if (shown && words.length) section.open = true;
      total += shown;
    }
    empty.hidden = total > 0;
  }

  function reveal(hash, focus = false) {
    const target = document.getElementById(hash.slice(1));
    const section = target?.closest(".skill-group");
    if (!section) return;
    if (section.hidden || target.hidden) {
      search.value = "";
      grade.value = "";
      filterSkills();
    }
    section.open = true;
    target.scrollIntoView();
    if (focus) {
      const focusTarget = target === section ? section.querySelector("summary") : target;
      focusTarget.focus({ preventScroll: true });
    }
  }

  document.querySelector(".skills-layout").addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    reveal(link.hash, true);
  });

  window.addEventListener("hashchange", () => reveal(location.hash));
  window.addEventListener("storage", event => {
    if (event.storageArea !== localStorage) return;
    if (event.key === null) {
      for (const tick of ticks.values()) tick.checked = false;
      for (const field of notes.values()) field.value = "";
      updateProgress();
      return;
    }
    const tick = ticks.get(event.key);
    if (tick) {
      tick.checked = event.newValue === "1";
      updateProgress();
    }
    const field = notes.get(event.key);
    if (field && field !== document.activeElement) field.value = event.newValue ?? "";
  });

  search.addEventListener("input", filterSkills);
  grade.addEventListener("change", filterSkills);
  progress.max = ticks.size;
  updateProgress();
  filterSkills();
  document.querySelector("#skills-progress").hidden = false;
  document.querySelector("#skills-layout").hidden = false;
  reveal(location.hash);
}
