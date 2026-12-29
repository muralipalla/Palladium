'use strict';
const examples = [
  {
    "exam": "Practice",
    "subject": "Mathematics",
    "chapter": "Quadratic equations",
    "year": "Sample",
    "ref": "Original practice \u00b7 Mathematics",
    "question": [
      [
        "t",
        "Let "
      ],
      [
        "i",
        "x^2-(a+3)x+2a=0"
      ],
      [
        "t",
        " have two real roots whose difference is 3. Find the sum of all possible values of "
      ],
      [
        "i",
        "a"
      ],
      [
        "t",
        "."
      ]
    ],
    "choices": [
      [
        [
          "i",
          "-2"
        ]
      ],
      [
        [
          "i",
          "0"
        ]
      ],
      [
        [
          "i",
          "2"
        ]
      ],
      [
        [
          "i",
          "4"
        ]
      ]
    ]
  },
  {
    "exam": "Practice",
    "subject": "Physics",
    "chapter": "Work and energy",
    "year": "Sample",
    "ref": "Original practice \u00b7 Physics",
    "question": [
      [
        "t",
        "A cart of mass "
      ],
      [
        "i",
        "2\\,\\mathrm{kg}"
      ],
      [
        "t",
        " starts from rest on a level track. The net force along the track varies with the distance "
      ],
      [
        "i",
        "x"
      ],
      [
        "t",
        " measured in metres."
      ],
      [
        "d",
        "F(x)=(12-3x)\\,\\mathrm N,\\qquad 0\\le x\\le4."
      ],
      [
        "t",
        "What is the greatest speed of the cart over this interval, in metres per second?"
      ]
    ],
    "choices": [
      [
        [
          "i",
          "2\\sqrt{3}"
        ]
      ],
      [
        [
          "i",
          "4"
        ]
      ],
      [
        [
          "i",
          "2\\sqrt{6}"
        ]
      ],
      [
        [
          "i",
          "6"
        ]
      ]
    ]
  },
  {
    "exam": "Practice",
    "subject": "Chemistry",
    "chapter": "Chemical equilibrium",
    "year": "Sample",
    "ref": "Original practice \u00b7 Chemistry",
    "question": [
      [
        "t",
        "A sealed vessel initially contains only nitrogen dioxide at a pressure of "
      ],
      [
        "i",
        "1.20\\,\\mathrm{bar}"
      ],
      [
        "t",
        ". At constant temperature and volume the pressure falls to "
      ],
      [
        "i",
        "0.90\\,\\mathrm{bar}"
      ],
      [
        "t",
        " as equilibrium is established."
      ],
      [
        "d",
        "\\ce{2NO2(g) <=> N2O4(g)}"
      ],
      [
        "t",
        "What fraction of the original nitrogen dioxide molecules has reacted? Assume ideal behaviour."
      ]
    ],
    "choices": []
  }
];
const byId = id => document.getElementById(id);
const fields = ['exam','subject','chapter','year'];
const picker = byId('question');
let bank = examples;
let subset = [];
function putParts(parent, parts) {
  for (const [kind,value] of parts) {
    if (kind === 'g') {
      const image = new Image();
      image.alt = 'Question diagram';
      image.src = 'data:image/svg+xml;base64,' + value;
      parent.append(image);
    } else {
      const span = document.createElement('span');
      if (kind === 't') {
        span.className = 'prose';
        span.textContent = value;
      } else {
        katex.render(value, span, {displayMode:kind === 'd',trust:false,strict:'ignore',
          throwOnError:false,maxExpand:5000,maxSize:50});
      }
      parent.append(span);
    }
  }
}
function draw() {
  const i = picker.selectedIndex;
  const q = subset[i];
  byId('back').disabled = i === 0;
  byId('next').disabled = i === subset.length-1;
  byId('total').textContent = 'of ' + subset.length;
  byId('ref').textContent = (bank === examples ? '' : 'JEE '+q.exam+' · '+q.chapter+' · ') + q.ref;
  const stem = byId('stem');
  stem.replaceChildren();
  putParts(stem,q.question);
  const choices = byId('choices');
  choices.replaceChildren();
  for (const item of q.choices) {
    const li = document.createElement('li');
    putParts(li,item);
    choices.append(li);
  }
}
function populate(from = 0) {
  subset = bank;
  fields.forEach((name,index) => {
    const el = byId(name);
    if (index >= from) {
      el.replaceChildren();
      if (name === 'year' && bank !== examples) el.add(new Option('All years',''));
      const values = [...new Set(subset.map(q => String(q[name])))];
      if (name === 'year') values.sort().reverse();
      if (name === 'chapter') values.sort();
      for (const value of values) el.add(new Option(value,value));
      el.disabled = el.options.length === 1;
    }
    if (el.value) subset = subset.filter(q => String(q[name]) === el.value);
  });
  picker.replaceChildren();
  subset.forEach((_,i) => picker.add(new Option(i+1,i)));
  draw();
}
function use(questions) {
  bank = questions;
  document.body.classList.toggle('samples',bank === examples);
  byId('demo').hidden = bank === examples;
  byId('status').textContent = bank === examples ? 'Original examples · Try each subject' :
    bank.length.toLocaleString('en-IN') + ' questions · Open on this device';
  populate();
}
function validParts(parts) {
  return Array.isArray(parts) && parts.length > 0 && parts.every(part =>
    Array.isArray(part) && part.length === 2 && typeof part[1] === 'string' &&
    (part[0] === 'g' ? /^[A-Za-z0-9+/]+=*$/.test(part[1]) :
     ['t','d','i'].includes(part[0]) && part[1].length < 30000));
}
function valid(q) {
  return q && ['exam','subject','chapter','ref'].every(k => typeof q[k]==='string' && q[k].trim()) &&
    (Number.isInteger(q.year) || (typeof q.year==='string' && q.year.trim())) &&
    validParts(q.question) && Array.isArray(q.choices) && q.choices.every(validParts);
}
const file = byId('file');
byId('open').onclick = () => file.click();
file.onchange = async () => {
  const input = file.files[0];
  if (!input) return;
  file.value = '';
  try {
    if (input.size > 64*1024*1024) throw Error();
    const data = JSON.parse(await input.text());
    if (data.format !== 'jee-tex-1' || !Array.isArray(data.questions) || !data.questions.length ||
        data.questions.length > 15000 || !data.questions.every(valid)) throw Error();
    use(data.questions);
  } catch {
    byId('status').textContent = 'Cannot read this question set. Check the sample format and 64 MB limit.';
  }
};
fields.forEach((key,i) => byId(key).onchange = () => populate(i+1));
picker.onchange = draw;
byId('next').onclick = () => {picker.selectedIndex++; draw()};
byId('back').onclick = () => {picker.selectedIndex--; draw()};
byId('print').onclick = () => window.print();
byId('demo').onclick = () => use(examples);
use(examples);
