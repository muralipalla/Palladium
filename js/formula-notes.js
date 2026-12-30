// Both subjects use the same searchable, printable notebook. The optional
// section filter and grade bookmarks are supplied by Mathematics.
window.showFormulaNotes = function (notes, config) {
  "use strict";

  const { element, formula, prose } = MathDisplay;
  const { sections = new Map(), links = {} } = config;
  const find = id => document.getElementById(id);
  const search = find("search");
  const filter = document.querySelector(".note-tools select");
  const filterGroup = filter?.options[0].value;
  for (const [id, name] of sections) filter.add(new Option(name, id));
  const categories = document.querySelectorAll(".note-categories a");
  const contents = find("topics");
  const jump = find("jump");
  const sheets = find("sheets");
  const cache = new Map();
  let visible = [];
  let current;
  let searchTimer;

  function normalise(value) {
    return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
      .replaceAll("∫", " integral ").replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim();
  }

  const topics = notes.flatMap(group => group.topics.map(topic => {
    const section = topic.section || group.title;
    return {
      ...topic, group, section,
      keywords: normalise([group.title, section, topic.keywords, topic.id, topic.title, topic.intro,
        ...topic.entries.flatMap(entry => [entry.label, entry.tex])].join(" "))
    };
  }));

  function addLinks(container, id) {
    for (const [text, href] of links[id]) {
      const link = element("a", "study-link", text + " →");
      link.href = href;
      container.append(link);
    }
  }

  function topicSheet(topic) {
    if (cache.has(topic.id)) return cache.get(topic.id);
    const card = element("section", "sheet");
    card.id = topic.id;
    card.tabIndex = -1;
    const heading = element("h2", "", topic.title);
    const anchor = element("a", "permalink", "#");
    anchor.href = "#" + topic.id;
    anchor.setAttribute("aria-label", "Link to " + topic.title);
    heading.append("\u00a0", anchor);
    card.append(element("div", "kicker", topic.section), heading, prose("p", topic.intro, "intro"));
    const list = element("dl", "formulas");
    for (const { label, tex } of topic.entries) {
      const row = element("div");
      const value = element("dd");
      value.append(formula(tex, true));
      row.append(element("dt", "", label), value);
      list.append(row);
    }
    const example = element("div", "example");
    example.append(element("strong", "", "Worked example"), prose("p", topic.example));
    card.append(list, example);

    if (links[topic.id]) {
      const actions = element("div", "actions");
      addLinks(actions, topic.id);
      card.append(actions);
    }
    cache.set(topic.id, card);
    return card;
  }

  function render() {
    clearTimeout(searchTimer);
    const hash = location.hash.slice(1);
    const target = topics.find(t => t.id === hash || t.grades?.includes(hash));
    const sectionId = sections.has(hash) ? filterGroup : hash;
    const section = target?.group || notes.find(group => group.id === sectionId) || notes[0];
    // Grade links open the corresponding set of notes, ready to read or print.
    const selected = sections.has(hash) ? hash : target?.grades?.includes(hash)
      ? [...sections.keys()].find(id => sections.get(id) === target.section) : null;
    const query = normalise(search.value);
    if (filter) {
      filter.hidden = section.id !== filterGroup || !!query;
      filter.value = selected || filterGroup;
    }
    // A search for definite integrals should not also select every indefinite integral.
    const terms = query.split(" ").map(term => term === "definite" ? " definite" : term);
    visible = topics.filter(topic => query
      ? terms.every(term => topic.keywords.includes(term))
      : topic.group === section && (!selected || topic.section === sections.get(selected)));
    for (const link of categories) {
      if (!query && link.hash === "#" + section.id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    find("found").textContent = query
      ? visible.length ? `${visible.length} matching topic${visible.length === 1 ? "" : "s"}` : "No matching topics. Try a shorter search."
      : "";
    find("printNotes").disabled = !visible.length;
    document.querySelector(".contents").hidden = !visible.length;
    const title = query ? "Search results" : sections.get(selected) || section.title;
    contents.replaceChildren(element("h2", "", title));
    jump.replaceChildren(new Option("↑ Back to all notes", "top"));
    const top = element("a", "study-link", "↑ Back to all notes");
    top.href = "#top";
    contents.append(top);
    let options = jump;
    for (const topic of visible) {
      if ((query || (topic.group.id === filterGroup && !selected)) && options.label !== topic.section) {
        contents.append(element("h3", "", topic.section));
        options = element("optgroup");
        options.label = topic.section;
        jump.append(options);
      }
      const link = element("a", "", topic.title);
      link.href = "#" + topic.id;
      contents.append(link);
      options.append(new Option(topic.title, topic.id));
    }
    if (!query && links[section.id]) addLinks(contents, section.id);
    sheets.replaceChildren(...visible.map(topicSheet));
    current = null;
    if (target && !query) find(target.id).scrollIntoView({ behavior: "instant" });
    updateCurrent();
  }

  function updateCurrent() {
    if (!visible.length) return;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const top = atEnd ? visible.at(-1)
      : visible.findLast(topic => find(topic.id).getBoundingClientRect().top < 120) || visible[0];
    if (current === top) return;
    current = top;
    for (const link of contents.querySelectorAll("a")) {
      if (link.hash === "#" + top.id) {
        link.setAttribute("aria-current", "location");
        if (link.offsetTop < contents.scrollTop || link.offsetTop + link.offsetHeight > contents.scrollTop + contents.clientHeight) {
          contents.scrollTop = link.offsetTop - 60;
        }
      } else link.removeAttribute("aria-current");
    }
    jump.value = top.id;
  }

  function goToTopic(id) {
    if (!id) return;
    if (id === "top") {
      search.value = "";
      history.replaceState(null, "", location.pathname + location.search + "#" + current.group.id);
      navigate();
      return;
    }
    const target = find(id);
    if (search.value || (filter && !filter.hidden && filter.value !== filterGroup)) {
      target.scrollIntoView({ behavior: "instant" });
      target.focus({ preventScroll: true });
    } else if (location.hash === "#" + id) target.scrollIntoView();
    else location.hash = id;
  }

  function navigate() {
    search.value = "";
    render();
    if (sections.has(location.hash.slice(1)) || [...categories].some(link => link.hash === location.hash) || !location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  MathDisplay.ready().then(() => {
    render();
    for (const link of categories) link.addEventListener("click", () => {
      if (location.hash === link.hash) navigate();
    });
    jump.addEventListener("change", () => goToTopic(jump.value));
    filter?.addEventListener("change", () => { location.hash = filter.value; });
    contents.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link?.getAttribute("href").startsWith("#") || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      goToTopic(link.hash.slice(1));
    });
    find("printNotes").addEventListener("click", () => window.print());
    // The first keystroke alone can otherwise typeset hundreds of unrelated formulas.
    search.addEventListener("input", () => {
      clearTimeout(searchTimer);
      if (!search.value) return render();
      find("printNotes").disabled = true;
      searchTimer = setTimeout(render, search.value.length < 3 ? 280 : 140);
    });
    window.addEventListener("hashchange", navigate);
    window.addEventListener("scroll", updateCurrent, { passive: true });
  });
};
