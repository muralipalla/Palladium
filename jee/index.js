'use strict';
// Preserve bookmarks from the former combined guide.
if (location.hash === '#syllabus') location.replace('syllabus/');

const find = id => document.getElementById(id);
const [exam, subject, chapter, year, format, tech] = ['exam','subject','chapter','year','format','tech'].map(find);
const option = (el,v,t) => el.add(new Option(t,v));
const query = new URLSearchParams(location.search);
const choose = (el,v) => { if ([...el.options].some(o => o.value === v)) el.value = v; };
const archive = 'https://nta.ac.in/Downloads';
function link(url, label) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = label;
  return a;
}
function node(tag, label, style) {
  const el = document.createElement(tag);
  if (style) el.className = style;
  if (label) el.textContent = label;
  return el;
}
for (const y of [2026,2025,2024,2023,2022]) option(year,y,y);
for (const code of 'MPCALD') option(subject,code,catalog.subjects[code]);
catalog.formats.forEach((label,i) => option(format,i,label));
for (const [ex,name,,,url] of catalog.papers) {
  if (ex === 'AAT') find('aat').append(link(url,name+' ↗'));
}
const more = find('more');
const pageSize = 10;
let shown = 0;
function nextPapers() {
  const entries = find('results').children;
  const start = shown;
  shown = Math.min(entries.length, shown + pageSize);
  for (let i = start; i < shown; i++) entries[i].hidden = false;
  more.hidden = shown >= entries.length;
  more.textContent = 'Show ' + Math.min(pageSize, entries.length - shown) + ' more';
  if (start) entries[start]?.querySelector('a')?.focus({preventScroll: true});
}
more.addEventListener('click', nextPapers);
function populate(initial) {
  const desired = initial ? query.get('chapter') : chapter.value;
  chapter.replaceChildren();
  if ('ALD'.includes(subject.value)) {
    exam.value = 'Main';
    tech.checked = false;
  }
  for (const k of Object.keys(catalog.topics).sort()) {
    if (k[0] !== subject.value) continue;
    const available = catalog.papers.some(([ex,,,course,,by]) =>
      (exam.value === '*' || exam.value === ex) &&
      (!tech.checked || ['BTech','Advanced'].includes(course)) && by[k]?.length);
    if (available) option(chapter,k,catalog.topics[k]);
  }
  choose(chapter,desired);
  display();
}
function display() {
  const advanced = exam.value === 'Advanced';
  tech.closest('label').hidden = advanced || 'ALD'.includes(subject.value);
  const filters = new URLSearchParams();
  for (const input of [exam,subject,chapter,year,format]) {
    if (input.value !== '*' && !(input === subject && input.value === 'M') &&
        !(input === chapter && input.value === 'M01')) filters.set(input.id,input.value);
  }
  if (!tech.checked) filters.set('papers','all');
  if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + (filters.size ? '?' + filters : '') + location.hash);
  const rows = document.createDocumentFragment();
  let count = 0;
  for (const [ex,name,y,course,url,by,partial] of catalog.papers) {
    if ((exam.value !== '*' && exam.value !== ex) || (year.value !== '*' && +year.value !== y)) continue;
    if (tech.checked && !['BTech','Advanced'].includes(course)) continue;
    const hits = (by[chapter.value] || []).filter(q => format.value === '*' || q[2] === +format.value);
    if (!hits.length) continue;
    const row = node('article','','entry');
    row.hidden = true;
    const info = node('div');
    const fallback = !hits[0][1];
    info.append(node('strong','JEE '+ex),node('small',name+(partial?' · Partial':'')));
    if (fallback) info.append(node('small','Page unavailable · NTA archive','fallback'));
    const chips = node('div','','chips');
    for (const [num,pg,type] of hits) {
      const label = catalog.formats[type];
      const a = link(pg ? url+'#page='+pg : archive, 'Q'+num);
      a.append(node('span',pg ? 'p. '+pg+' ↗' : 'Archive ↗'), node('small',label));
      a.setAttribute('aria-label', ['JEE '+ex,name,catalog.subjects[subject.value],'Question '+num,label,pg ? 'PDF page '+pg : 'Find paper in NTA archive'].join(', '));
      chips.append(a);
    }
    row.append(info,chips);
    rows.append(row);
    count += hits.length;
  }
  const papers = rows.childElementCount;
  find('results').replaceChildren(count ? rows : node('div','No questions match. Try a different chapter or select all years and formats.','entry'));
  find('topic').textContent = catalog.topics[chapter.value];
  shown = 0;
  nextPapers();
  find('hits').textContent = count+' question'+(count===1?'':'s')+' in '+papers+' paper'+(papers===1?'':'s');
}
find('reset').onclick = () => {
  for (const select of [exam, subject, year, format]) select.selectedIndex = 0;
  tech.checked = true;
  chapter.selectedIndex = -1;
  populate(false);
};
subject.onchange = () => populate(false);
chapter.onchange = year.onchange = format.onchange = display;
exam.onchange = tech.onchange = () => {
  if ((exam.value==='Advanced'||tech.checked) && 'ALD'.includes(subject.value)) {
    subject.value='M';
    populate(false);
  } else populate(false);
};
for (const input of [exam,year,format]) choose(input,query.get(input.id));
choose(subject,query.get('subject') || query.get('chapter')?.charAt(0));
tech.checked = query.get('papers') !== 'all';
populate(true);
