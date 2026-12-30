(() => {
  "use strict";

  const { element, formula, prose } = MathDisplay;
  const notes = window.MathematicsNotes;
  const tracks = Object.values(window.CalculusTracks);
  const trackFor = id => tracks.find(track => id?.startsWith(track.prefix));
  const find = id => document.getElementById(id);
  const search = find("search");
  const filter = find("calculusFilter");
  const sections = new Map(Object.entries(window.CalculusTracks).map(([key, track]) => ["calculus-" + key, track.title]));
  for (const [id, name] of sections) filter.add(new Option(name, id));
  const categories = document.querySelectorAll(".note-categories a");
  const contents = find("topics");
  const jump = find("jump");
  const sheets = find("sheets");
  const cache = new Map();
  const related = {
    "standard-angles": "trig_angles_quiz_v1.html",
    "related-angles": "trig_angles_quiz_v1.html",
    "pythagorean-identities": "pythagorean_identities_quiz.html",
    "sum-difference": "sum_difference_identities_quiz.html",
    "multiple-angles": "double_triple_identities_quiz.html",
    indices: "exponents_quiz.html",
    logarithms: "logarithms_quiz.html",
    progressions: "geometric_progressions_quiz.html",
    "standard-limits": "calculus_evaluation_of_limits.html"
  };
  let visible = [];
  let current;

  function normalise(value) {
    return value.toLowerCase().replaceAll("∫", " integral ").replace(/[^a-z0-9]+/g, " ").trim();
  }

  const topics = notes.flatMap(group => group.topics.map(topic => {
    const track = topic.id === "implicit-parametric" ? window.CalculusTracks.derivatives : trackFor(topic.grades?.[0]);
    const section = track?.title || (group.id === "calculus" ? "Foundations" : group.title);
    return {
      ...topic, group, section,
      keywords: normalise([group.title, section, track?.keywords, topic.id, topic.title, topic.intro,
        ...topic.entries.flatMap(entry => [entry.label, entry.tex])].join(" "))
    };
  }));

  function practiceLink(text, href) {
    const link = element("a", "study-link", text);
    link.href = "../quizzes/" + href;
    return link;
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
    heading.append(" ", anchor);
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

    if (topic.grades?.length) {
      const links = element("div", "actions");
      for (const grade of topic.grades) {
        const name = trackFor(grade).title;
        links.append(practiceLink(`${name} · Grade ${grade.slice(1)} →`, "calculus_practice.html#" + grade));
      }
      card.append(links);
    } else if (related[topic.id]) {
      const links = element("div", "actions");
      links.append(practiceLink("Try the related quiz →", related[topic.id]));
      card.append(links);
    }
    cache.set(topic.id, card);
    return card;
  }

  function render() {
    const hash = location.hash.slice(1);
    const target = topics.find(t => t.id === hash || t.grades?.includes(hash));
    const sectionId = sections.has(hash) ? "calculus" : hash;
    const section = target?.group || notes.find(group => group.id === sectionId) || notes[0];
    // Grade links open the corresponding set of notes, ready to read or print.
    const selected = sections.has(hash) ? hash : target?.grades?.includes(hash)
      ? [...sections.keys()].find(id => sections.get(id) === target.section) : null;
    const query = normalise(search.value);
    filter.hidden = section.id !== "calculus" || !!query;
    filter.value = selected || "calculus";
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
      if ((query || (topic.group.id === "calculus" && !selected)) && options.label !== topic.section) {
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
    if (!query && section.id !== "calculus") {
      const path = section.id === "algebra" ? "maths_skill_builders.html#algebra" : "trigonometry_skill_builder.html";
      contents.append(practiceLink("Related quizzes →", path));
    }
    sheets.replaceChildren(...visible.map(topicSheet));
    current = null;
    if (target && !query) find(target.id).scrollIntoView({ behavior: "instant" });
    updateCurrent();
  }

  function updateCurrent() {
    if (!visible.length) return;
    const top = visible.findLast(topic => find(topic.id).getBoundingClientRect().top < 120) || visible[0];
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
    if (search.value || (!filter.hidden && filter.value !== "calculus")) {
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
    filter.addEventListener("change", () => { location.hash = filter.value; });
    contents.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link?.getAttribute("href").startsWith("#") || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      goToTopic(link.hash.slice(1));
    });
    find("printNotes").addEventListener("click", () => window.print());
    search.addEventListener("input", render);
    window.addEventListener("hashchange", navigate);
    window.addEventListener("scroll", updateCurrent, { passive: true });
  });
})();
