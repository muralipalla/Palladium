/* Proposed readings stay attached to the source occurrence, even if chapter groupings change. */
(() => {
  'use strict';
  const prefix = 'palladium.cbse.glyph.v1.';
  const el = (tag, value) => {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    return node;
  };

  function readSuggestions() {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix))
      .map(key => JSON.parse(localStorage.getItem(key)))
      .sort((a, b) => a.savedAt.localeCompare(b.savedAt));
  }

  function exportSuggestions(status) {
    try {
      const suggestions = readSuggestions();
      if (!suggestions.length) {
        status.textContent = 'No suggestions saved in this browser yet.';
        return;
      }
      const data = JSON.stringify({version: 1, collection: 'Palladium CBSE PYQs', suggestions}, null, 2);
      const url = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
      const link = el('a');
      link.href = url;
      link.download = 'CBSE-glyph-suggestions-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Exported ' + suggestions.length + ' saved suggestions.';
    } catch {
      status.textContent = 'Browser storage could not be read. Check site storage permissions.';
    }
  }

  function showForm(question, subject) {
    const section = el('section');
    section.className = 'glyph-review';
    section.append(el('h2', 'Suggest a correction'));
    const form = el('form');
    form.setAttribute('aria-label', 'Glyph correction suggestion');
    const localArchive = document.documentElement.dataset.localSuggestions === 'yes' && location.protocol === 'http:';
    const page = el('select');
    for (const n of new Set(question.parts.map(part => part.page))) page.add(new Option('Page ' + n, n));
    const context = el('input');
    context.required = true;
    context.maxLength = 500;
    context.placeholder = 'For example, option B, between 1.60 and 10';
    const proposal = el('textarea');
    proposal.required = true;
    proposal.maxLength = 2400;
    proposal.rows = 3;
    proposal.placeholder = 'Enter the symbol, equation, or wording you see in the source.';
    for (const [title, control] of [['Source page', page], ['Where in the question?', context], ['Suggested reading', proposal]]) {
      const label = el('label', title);
      label.append(control);
      form.append(label);
    }
    const save = el('button', 'Save suggestion');
    save.type = 'submit';
    const download = el('button', 'Export my suggestions');
    download.type = 'button';
    const status = el('p');
    status.setAttribute('role', 'status');
    const list = el('ul');
    function refresh() {
      try {
        const mine = readSuggestions().filter(s => s.questionId === question.id);
        list.replaceChildren(...mine.map(s => el('li', 'Page ' + s.page + ' · ' + s.context + ' → ' + s.suggestion)));
      } catch {
        status.textContent = 'Browser storage is unavailable.';
      }
    }
    download.addEventListener('click', () => exportSuggestions(status));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!context.value.trim() || !proposal.value.trim()) {
        status.textContent = 'Enter the location and a suggested reading.';
        return;
      }
      const item = {id: crypto.randomUUID(), questionId: question.id, subject: subject.name, year: question.year,
        session: question.exam, set: question.printedSet || null, paperCode: question.paperCode,
        questionNumber: question.number, sourceFile: question.sourceMember, sourceSha256: question.sourceSha256,
        page: Number(page.value), context: context.value.trim(), suggestion: proposal.value.trim(),
        sourceUrl: question.sourceUrl, savedAt: new Date().toISOString()};
      try {
        localStorage.setItem(prefix + item.id, JSON.stringify(item));
        context.value = ''; proposal.value = '';
        refresh();
        status.textContent = 'Suggestion saved in this browser.';
        if (localArchive) {
          try {
            const response = await fetch('glyph-suggestions', {
              method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(item)
            });
            if (!response.ok) throw new Error('Local save unavailable');
            status.textContent = 'Suggestion saved in your local question-paper folder and in this browser.';
          } catch {
            status.textContent = 'Saved in this browser. Export your suggestions to keep a file copy.';
          }
        }
      } catch {
        status.textContent = 'Could not save. Your text is still in the form.';
      }
    });
    form.append(save, download, status);
    section.append(form, el('p', localArchive ? 'Suggestions are also saved in the local question-paper folder for editorial review.' : 'Suggestions stay in this browser. Export a copy to share for editorial review.'), list);
    refresh();
    return section;
  }

  window.CBSEGlyphSuggestions = {showForm, exportSuggestions};
  const download = document.getElementById('export-suggestions');
  if (download) download.addEventListener('click', () => exportSuggestions(document.getElementById('suggestion-status')));
})();