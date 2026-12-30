'use strict';

const search = document.getElementById('search');
const matches = document.getElementById('matches');
const groups = [...document.querySelectorAll('.edition details')].map(details => ({
  details,
  subject: details.querySelector('summary span').textContent,
  count: details.querySelector('summary small'),
  label: details.querySelector('summary small').textContent,
  rows: [...details.querySelectorAll('li')]
}));
let previous;

function filterTopics() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length && !previous) previous = groups.map(g => g.details.open);
  let total = 0;
  groups.forEach(({details, subject, count, label, rows}, i) => {
    let n = 0;
    for (const row of rows) {
      const haystack = (subject + ' ' + row.querySelector('strong').textContent).toLowerCase();
      row.hidden = !words.every(word => haystack.includes(word));
      if (!row.hidden) n++;
    }
    total += n;
    details.hidden = !n;
    if (words.length) details.open = n > 0;
    else if (previous) details.open = previous[i];
    count.textContent = words.length ? n + ' of ' + label : label;
  });
  for (const edition of document.querySelectorAll('.edition')) {
    edition.hidden = !edition.querySelector('details:not([hidden])');
  }
  if (!words.length) previous = undefined;
  matches.textContent = !words.length ? '' : total
    ? total + ' matching topic' + (total === 1 ? '' : 's')
    : 'No matching topics. Try a shorter term or clear the search.';
}
document.querySelector('.lookup').hidden = false;
search.addEventListener('input', filterTopics);
document.getElementById('clear').addEventListener('click', () => {
  search.value = '';
  filterTopics();
  search.focus();
});
filterTopics();
