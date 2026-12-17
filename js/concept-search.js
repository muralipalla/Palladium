import { loadCatalog } from "./concept-catalog.js";

const form = document.querySelector("#concept-form");
const input = document.querySelector("#concept-query");
const feedback = document.querySelector("#result-status");
const list = document.querySelector("#concept-results");
const examples = document.querySelector("#search-examples");
const more = document.querySelector("#more-results");
const issue = document.querySelector("#search-issue");
const issueText = document.querySelector("#search-issue-message");
const pageSize = 12;
const common = new Set("a an the is are what how why does do can to of and vs versus in on for with".split(" "));
let catalog, pending, matches = [], shown = 0;

function normalize(value = "") {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/['’]s\b/g, "").replace(/[’']/g, "")
    .replace(/black[\s-]+body/g, "blackbody").replace(/\bmaths?\b/g, "mathematics")
    .replace(/(ion|polar|hybrid)is/g, "$1iz").replace(/polarisab/g, "polarizab")
    .replace(/\bfazans?\b/g, "fajans").replace(/π/g, " pi ").replace(/σ/g, " sigma ")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function prepare(entry) {
  const title = normalize(entry.title);
  const metadata = normalize([entry.subject, entry.kind, entry.context, entry.keywords].join(" "));
  return { ...entry, searchableTitle: title, fields: [title, metadata, normalize(entry.description)] };
}

function rank(entry, phrase, tokens) {
  let points = entry.searchableTitle === phrase ? 80 : entry.searchableTitle.includes(phrase) ? 28 : 0;
  for (const term of tokens) {
    const strength = entry.fields.map((field, i) => {
      const values = field.split(" ");
      if (values.includes(term)) return [13, 7, 4][i];
      return values.some(word => word.startsWith(term)) ? [8, 4, 2][i] : 0;
    });
    const best = Math.max(...strength);
    if (!best) return 0;
    points += best;
  }
  return points + (entry.kind === "Interactive module" || entry.kind === "Quiz" ? 3 : 0);
}

function nextPage() {
  const batch = matches.slice(shown, shown + pageSize);
  for (const item of batch) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "result-link";
    link.href = item.href;
    const meta = document.createElement("small");
    meta.textContent = [item.subject, item.kind, item.context].filter(Boolean).join(" · ");
    const name = document.createElement("strong");
    name.textContent = item.title;
    link.append(meta, name);
    if (item.description) {
      const detail = document.createElement("span");
      detail.textContent = item.description;
      link.append(detail);
    }
    li.append(link);
    list.append(li);
  }
  shown += batch.length;
  more.hidden = shown >= matches.length;
}

function render() {
  const raw = input.value.trim();
  const phrase = normalize(raw);
  const tokens = [...new Set(phrase.split(" ").filter(w => w && !common.has(w)))];
  list.replaceChildren();
  matches = [];
  shown = 0;
  more.hidden = true;
  examples.hidden = false;
  feedback.textContent = "";
  if (!raw) return;
  if (!tokens.length) {
    feedback.textContent = "Enter a concept or subject, such as waves or chemistry.";
    return;
  }
  if (!catalog) {
    if (pending) feedback.textContent = "Searching the catalogues…";
    return;
  }
  matches = catalog.map(item => ({ item, score: rank(item, phrase, tokens) }))
    .filter(hit => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .map(hit => hit.item);
  examples.hidden = matches.length > 0;
  feedback.textContent = matches.length ?
    matches.length + (matches.length === 1 ? " result" : " results") + " for “" + raw + "”" :
    "No matches for “" + raw + "”. Try a shorter term or choose one of the examples.";
  nextPage();
}

function load() {
  if (catalog || pending) return;
  issue.hidden = true;
  pending = loadCatalog().then(result => {
    catalog = result.entries.map(prepare);
    if (result.incomplete) {
      issueText.textContent = "Some collections could not be loaded. The available results are shown.";
      issue.hidden = false;
    }
  }).catch(() => {
    issueText.textContent = "The catalogues could not be loaded. Try again or browse a subject below.";
    issue.hidden = false;
  }).finally(() => { pending = null; render(); });
}

function showQuery() {
  if (input.value.trim()) load();
  render();
}

function restoreQuery() {
  input.value = (new URL(location.href).searchParams.get("q") || "").slice(0, input.maxLength);
  showQuery();
}

function queryAddress() {
  const url = new URL(location.href);
  const term = input.value.trim();
  if (term) url.searchParams.set("q", term);
  else url.searchParams.delete("q");
  return url;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const url = queryAddress();
  if (url.href !== location.href) history.pushState(null, "", url);
  showQuery();
});
// A live result can be followed before Enter. Keep its search on the Back button.
list.addEventListener("click", event => {
  if (event.target.closest("a")) history.replaceState(null, "", queryAddress());
});
input.addEventListener("input", showQuery);
more.addEventListener("click", () => {
  const previous = shown;
  nextPage();
  list.children[previous]?.querySelector("a")?.focus();
});
document.querySelector("#search-retry").addEventListener("click", () => { catalog = null; load(); render(); });
window.addEventListener("popstate", restoreQuery);
restoreQuery();
