"use strict";

const groups = JSON.parse(document.querySelector("#study-data").textContent);
const stateKey = "ncert-chemistry-review-v1";
const nav = document.querySelector("#collections");
const list = document.querySelector("#chapters");
const search = document.querySelector("#search");
const topicsToggle = document.querySelector("#show-topics");
const subtopicsToggle = document.querySelector("#show-subtopics");
const choosePdf = document.querySelector("#choose-pdf");
const pdfFile = document.querySelector("#pdf-file");
const pdfStatus = document.querySelector("#pdf-status");
const groupPdf = document.querySelector("#group-pdf");
const progress = document.querySelector("#total-progress");
const totalCount = document.querySelector("#total-count");
const state = loadState();
const pdfs = new Map();
let active = 0;
let pdfRequest = 0;
const openChapters = new Set([chapterId(groups[0].chapters[0])]);
const openTopics = new Set();
const allItems = [...new Set(groups.flatMap(group => group.chapters.flatMap(chapter =>
  chapter.topics.flatMap(topic => itemIds(chapter, topic))
)))];
progress.max = allItems.length;

function storageUnavailable() {
  document.querySelector("#storage-note").textContent =
    "Your browser could not save changes. Keep this page open to retain your progress and notes.";
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(stateKey));
    return { reviewed: saved?.reviewed ?? {}, notes: saved?.notes ?? {} };
  } catch {
    storageUnavailable();
    return { reviewed: {}, notes: {} };
  }
}

function saveState() {
  try { localStorage.setItem(stateKey, JSON.stringify(state)); }
  catch { storageUnavailable(); }
}

function make(tag, css, label) {
  const node = document.createElement(tag);
  if (css) node.className = css;
  if (label) node.textContent = label;
  return node;
}

function pageReference(group, page, wording = "p. " + page) {
  const pdf = pdfs.get(group);
  if (!pdf) return make("span", "page", wording);

  const link = make("a", "page", wording);
  link.href = pdf.url + "#page=" + page;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function showPdfControls(group) {
  const pdf = pdfs.get(group);
  choosePdf.textContent = pdf ? "Change local PDF" : "Select local PDF";
  groupPdf.hidden = !pdf;
  pdfStatus.removeAttribute("data-error");
  if (pdf) {
    groupPdf.href = pdf.url;
    pdfStatus.textContent = "Using " + pdf.name;
  } else {
    groupPdf.removeAttribute("href");
    pdfStatus.textContent = `Choose ${group.pdf} from your device to activate page links. The file stays on your device.`;
  }
}

function chapterId(chapter) { return active + "-" + chapter.key; }
function topicId(chapter, topic) { return chapter.key + "." + topic.section; }
function itemIds(chapter, topic) {
  const parent = topicId(chapter, topic);
  return topic.subtopics.length ? topic.subtopics.map((_, index) => parent + "." + index) : [parent];
}

function checkbox(ids, name) {
  const input = make("input");
  input.type = "checkbox";
  input.setAttribute("aria-label", name);
  input.reviewIds = ids;
  input.addEventListener("change", () => {
    for (const id of ids) {
      if (input.checked) state.reviewed[id] = true;
      else delete state.reviewed[id];
    }
    saveState();
    updateProgress();
  });
  return input;
}

function renderTopic(group, chapter, topic, matches) {
  const wrapper = make("div", "topic");
  const row = make("div", "topic-row");
  const ids = itemIds(chapter, topic);
  const number = make("span", "section-number", topic.section);
  const label = make("span", "", topic.topic);
  const page = pageReference(group, topic.page);
  row.append(checkbox(ids, "Review " + topic.topic));

  if (!topic.subtopics.length) {
    const name = make("span", "topic-label");
    name.append(number, label);
    row.append(name, page);
    wrapper.append(row);
    return wrapper;
  }

  const disclosure = make("button", "topic-disclosure");
  disclosure.type = "button";
  disclosure.append(number, label, make("span", "chevron"));
  const children = make("ul", "subtopics");
  const visitId = active + "-" + topicId(chapter, topic);
  children.id = "sub-" + visitId;
  disclosure.setAttribute("aria-controls", children.id);

  function show(expanded) {
    disclosure.setAttribute("aria-expanded", String(expanded));
    children.hidden = !expanded;
  }

  show(subtopicsToggle.checked || Boolean(search.value.trim()) || openTopics.has(visitId));
  disclosure.addEventListener("click", () => {
    const expanded = children.hidden;
    if (expanded) openTopics.add(visitId);
    else openTopics.delete(visitId);
    show(expanded);
  });

  for (const index of matches) {
    const subtopic = topic.subtopics[index];
    const item = make("li");
    const itemLabel = make("label");
    itemLabel.append(checkbox([ids[index]], "Review " + subtopic.label), make("span", "", subtopic.label));
    item.append(itemLabel);
    if (subtopic.page && subtopic.page !== topic.page) item.append(pageReference(group, subtopic.page));
    children.append(item);
  }
  row.append(disclosure, page);
  wrapper.append(row, children);
  return wrapper;
}

function chapterCard(group, chapter, filtered, query) {
  const card = make("details", "chapter");
  const id = chapterId(chapter);
  card.open = Boolean(query) || topicsToggle.checked || openChapters.has(id);
  const summary = make("summary", "chapter-bar");
  const name = make("span", "chapter-text");
  name.append(make("span", "chapter-meta", `Class ${chapter.grade} · Unit ${chapter.unit} · ${chapter.edition}`),
    make("span", "chapter-name", chapter.title));
  const count = make("span", "chapter-count");
  count.reviewIds = chapter.topics.flatMap(topic => itemIds(chapter, topic));
  count.title = "Reviewed items in this chapter";
  summary.append(make("span", "chevron"), name, count);
  summary.addEventListener("click", () => {
    if (card.open) openChapters.delete(id);
    else openChapters.add(id);
  });

  const body = make("div", "chapter-body");
  const links = make("div", "chapter-actions");
  const pdfLabel = pdfs.has(group) ? "Open chapter · PDF p. " + chapter.first + " ↗" : "Starts on collection PDF p. " + chapter.first;
  links.append(pageReference(group, chapter.first, pdfLabel));
  body.append(links);
  for (const [topic, matches] of filtered) body.append(renderTopic(group, chapter, topic, matches));

  const notes = make("label", "notes", "Planning notes");
  const field = make("textarea");
  field.rows = 2;
  field.value = state.notes[chapter.key] || "";
  field.addEventListener("input", () => {
    state.notes[chapter.key] = field.value;
    saveState();
  });
  notes.append(field);
  body.append(notes);
  card.append(summary, body);
  return card;
}

function render() {
  const group = groups[active];
  const query = search.value.trim().toLowerCase();
  const visible = [];
  for (const chapter of group.chapters) {
    const chapterMatch = chapter.title.toLowerCase().includes(query);
    const filtered = [];
    for (const topic of chapter.topics) {
      const topicMatch = chapterMatch || (topic.section + " " + topic.topic).toLowerCase().includes(query);
      const matches = topic.subtopics.flatMap((entry, index) =>
        topicMatch || entry.label.toLowerCase().includes(query) ? [index] : []
      );
      if (topicMatch || matches.length) filtered.push([topic, matches]);
    }
    if (filtered.length) visible.push(chapterCard(group, chapter, filtered, query));
  }
  list.replaceChildren(...visible);
  document.querySelector("#empty").hidden = visible.length !== 0;
  updateProgress();
}

function updateProgress() {
  const count = ids => ids.reduce((done, id) => done + Number(Boolean(state.reviewed[id])), 0);
  for (const input of list.querySelectorAll('input[type="checkbox"]')) {
    const done = count(input.reviewIds);
    input.checked = done === input.reviewIds.length;
    input.indeterminate = done > 0 && done < input.reviewIds.length;
  }
  for (const badge of list.querySelectorAll(".chapter-count")) {
    badge.textContent = count(badge.reviewIds) + " / " + badge.reviewIds.length;
  }
  progress.value = count(allItems);
  totalCount.textContent = progress.value + " / " + progress.max;
}

function selectCollection(index) {
  active = index;
  for (const [buttonIndex, button] of Array.from(nav.children).entries()) {
    if (buttonIndex === active) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
  document.querySelector("#group-title").textContent = groups[active].title;
  showPdfControls(groups[active]);
  render();
}

for (const [index, group] of groups.entries()) {
  const button = make("button", "", group.title);
  button.type = "button";
  button.addEventListener("click", () => selectCollection(index));
  nav.append(button);
}

choosePdf.addEventListener("click", () => pdfFile.click());
pdfFile.addEventListener("change", async () => {
  const [file] = pdfFile.files;
  pdfFile.value = "";
  if (!file) return;

  const request = ++pdfRequest;
  const group = groups[active];
  try {
    const signature = await file.slice(0, 5).text();
    if (request !== pdfRequest) return;
    if (signature !== "%PDF-") throw new Error("Invalid PDF signature");

    const url = URL.createObjectURL(file.slice(0, file.size, "application/pdf"));
    const previous = pdfs.get(group);
    if (previous) URL.revokeObjectURL(previous.url);
    pdfs.set(group, { url, name: file.name });
    if (groups[active] === group) {
      showPdfControls(group);
      render();
    }
  } catch {
    if (request === pdfRequest && groups[active] === group) {
      pdfStatus.setAttribute("data-error", "");
      pdfStatus.textContent = `Could not open this file. Select the collection PDF, ${group.pdf}.`;
    }
  }
});

search.addEventListener("input", render);
topicsToggle.addEventListener("change", () => {
  openChapters.clear();
  if (!topicsToggle.checked) {
    subtopicsToggle.checked = false;
    openTopics.clear();
  }
  render();
});
subtopicsToggle.addEventListener("change", () => {
  openTopics.clear();
  if (subtopicsToggle.checked) topicsToggle.checked = true;
  render();
});

selectCollection(0);
document.querySelector("#progress-panel").hidden = false;
document.querySelector("#review-layout").hidden = false;
