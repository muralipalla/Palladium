(() => {
  "use strict";

  const { element, formula, prose } = MathDisplay;
  const notes = window.MathematicsNotes;
  const find = id => document.getElementById(id);
  const search = find("search");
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

  const topics = notes.flatMap(group => group.topics.map(topic => ({
    ...topic, group,
    keywords: normalise([group.title, topic.id, topic.title, topic.intro,
      topic.grades?.some(id => id.startsWith("i")) ? "integrals integration antiderivatives" : "",
      topic.grades?.some(id => id.startsWith("d")) ? "derivatives differentiation differentiate" : "",
      ...topic.entries.flatMap(entry => [entry.label, entry.tex])].join(" "))
  })));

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
    card.append(element("div", "kicker", topic.group.title), heading, prose("p", topic.intro, "intro"));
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
        const name = grade.startsWith("d") ? "Derivatives" : "Integration";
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
    const section = target?.group || notes.find(group => group.id === hash) || notes[0];
    const query = normalise(search.value);
    visible = topics.filter(topic => query
      ? query.split(" ").every(term => topic.keywords.includes(term))
      : topic.group === section);
    for (const link of categories) {
      if (!query && link.hash === "#" + section.id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    find("found").textContent = query
      ? visible.length ? `${visible.length} matching topic${visible.length === 1 ? "" : "s"}` : "No matching topics. Try a shorter search."
      : "";
    find("printNotes").disabled = !visible.length;
    document.querySelector(".contents").hidden = !visible.length;
    const title = query ? "Search results" : section.title;
    contents.replaceChildren(element("h2", "", title));
    jump.replaceChildren(new Option("↑ Back to all notes", "top"));
    const top = element("a", "study-link", "↑ Back to all notes");
    top.href = "#top";
    contents.append(top);
    for (const topic of visible) {
      const link = element("a", "", topic.title);
      link.href = "#" + topic.id;
      contents.append(link);
      jump.add(new Option(topic.title, topic.id));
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
    if (search.value) {
      target.scrollIntoView({ behavior: "instant" });
      target.focus({ preventScroll: true });
    } else if (location.hash === "#" + id) target.scrollIntoView();
    else location.hash = id;
  }

  function navigate() {
    search.value = "";
    render();
    if ([...categories].some(link => link.hash === location.hash) || !location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  MathDisplay.ready().then(() => {
    render();
    for (const link of categories) link.addEventListener("click", () => {
      if (location.hash === link.hash) navigate();
    });
    jump.addEventListener("change", () => goToTopic(jump.value));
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
