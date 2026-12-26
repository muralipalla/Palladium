(() => {
  'use strict';
  const inventory = window.CBSE_BOOKS;
  if (!inventory) return;
  const page = document.documentElement;
  const books = page.dataset.books || '';
  const localOriginals = page.dataset.originals === 'yes';
  const get = id => document.getElementById(id);
  const form = get('lookup-form');
  const panels = [...document.querySelectorAll('.subject-group')];
  const tabs = [...document.querySelectorAll('.subject-nav a')];
  const params = new URLSearchParams(location.search);
  let selected = inventory.subjects.find(subject => subject.id === (params.get('subject') || location.hash.slice(1))) || inventory.subjects[0];
  let matches = [];
  let shown = 0;
  const text = (tag, label, cls) => {
    const node = document.createElement(tag);
    node.textContent = label;
    if (cls) node.className = cls;
    return node;
  };
  function syncAddress() {
    const url = new URL(location.href);
    url.searchParams.set('subject', selected.id);
    url.hash = '';
    try { history.replaceState(null, '', url); } catch {}
  }
  function showSubject() {
    panels.forEach(panel => panel.hidden = panel.id !== selected.id);
    tabs.forEach(tab => {
      if (tab.dataset.id === selected.id) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    const topics = get('lookup-chapter');
    topics.replaceChildren(new Option('All chapters', ''));
    selected.chapters.forEach((chapter, idx) => topics.add(new Option(chapter.title, String(idx))));
    get('results').replaceChildren();
    get('match-status').textContent = '';
    get('show-more').hidden = true;
  }
  function renderMore() {
    const next = matches.slice(shown, shown + 30);
    const list = get('results');
    for (const [question, refs] of next) {
      const [id, , chapterIdx, pdfPage] = question;
      const chapter = selected.chapters[chapterIdx];
      const item = document.createElement('article');
      item.className = 'result';
      const heading = document.createElement('div');
      const marks = [...new Set(question[5].map(ref => ref[3]))].sort((a,b) => a-b);
      const allocation = marks.length === 1 ? marks[0] + (marks[0] === 1 ? ' mark' : ' marks') : marks.join(' / ') + ' marks by source';
      heading.append(text('h3', id), text('p', chapter.title + ' · ' + allocation, 'location'));
      const open = text('a', 'Open PDF · p. ' + pdfPage);
      open.href = books + chapter.file + '#page=' + pdfPage;
      const details = document.createElement('details');
      details.open = refs.length <= 2;
      const all = question[5];
      details.append(text('summary', all.length === 1 ? '1 source' : all.length + ' sources'));
      const ul = document.createElement('ul');
      for (const [paperIndex, number, firstPage, marks] of all) {
        const [, year, session, code, set, orig, url, paperId] = inventory.papers[paperIndex];
        const li = document.createElement('li');
        const a = text('a', year + ' ' + session + ' · Set ' + set + ' · Paper ' + code + ' · Q' + number + ' · ' + marks + (marks === 1 ? ' mark' : ' marks'));
        a.href = localOriginals ? books + '../../' + orig.split('/').map(encodeURIComponent).join('/') + '#page=' + firstPage : url;
        li.append(a);
        if (localOriginals) li.append(document.createTextNode(' · original PDF p. ' + firstPage));
        const suggest = text('a', 'Suggest a correction');
        suggest.href = books + '../paper-archive.html?' + new URLSearchParams({
          subject: selected.id,
          question: paperId + '-q' + String(number).padStart(2, '0')
        });
        li.append(document.createTextNode(' · '), suggest);
        ul.append(li);
      }
      details.append(ul);
      item.append(heading, open, details);
      list.append(item);
    }
    shown += next.length;
    get('show-more').hidden = shown >= matches.length;
  }
  function search() {
    const query = get('lookup-code').value.toLowerCase().trim().replace(/\s*\/\s*/g, '/');
    const yr = get('lookup-year').value;
    const set = get('lookup-set').value.trim();
    const number = get('lookup-number').value.trim().replace(/^q\s*/i, '');
    const topic = get('lookup-chapter').value;
    matches = [];
    for (const question of inventory.questions) {
      const [id, subject, primary, , other, refs] = question;
      if (selected.id !== subject) continue;
      if (topic !== '' && primary !== Number(topic) && !other.includes(Number(topic))) continue;
      const refsFound = refs.filter(([paperIndex, n]) => {
        const [, year, , code, printedSet] = inventory.papers[paperIndex];
        return (!yr || year === Number(yr)) && (!set || set === printedSet) &&
          (!number || Number(number) === n) &&
          (!query || id.toLowerCase().includes(query) || code.toLowerCase().includes(query));
      });
      if (refsFound.length) matches.push([question, refsFound]);
    }
    get('results').replaceChildren();
    shown = 0;
    get('match-status').textContent = matches.length.toLocaleString() + (matches.length === 1 ? ' distinct question' : ' distinct questions') + ' in ' + selected.title + '.';
    renderMore();
  }
  tabs.forEach(tab => tab.addEventListener('click', event => {
    event.preventDefault();
    selected = inventory.subjects.find(subject => subject.id === tab.dataset.id);
    const hadResults = get('match-status').textContent.length > 0;
    showSubject();
    syncAddress();
    if (hadResults) search();
  }));
  form.addEventListener('submit', event => { event.preventDefault(); search(); });
  get('clear-search').addEventListener('click', () => { form.reset(); showSubject(); });
  get('show-more').addEventListener('click', renderMore);
  showSubject();
  if (location.hash === '#lookup') get('lookup').open = true;
  if (params.get('chapter')) {
    const ci = selected.chapters.findIndex(ch => ch.id === params.get('chapter'));
    if (ci >= 0) get('lookup-chapter').value = String(ci);
  }
  if (params.has('query') || params.has('year') || params.has('chapter') || params.has('code') || params.has('q')) {
    get('lookup-code').value = params.get('code') || params.get('query') || '';
    get('lookup-year').value = params.get('year') || '';
    get('lookup-number').value = params.get('q') || '';
    get('lookup').open = true;
    search();
  }
})();
