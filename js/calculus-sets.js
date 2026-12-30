window.CalculusSets = (() => {
  "use strict";
  const tracks = {
    derivatives: { title: "Derivatives", grades: window.CalculusDerivatives },
    integration: { title: "Integration", grades: window.CalculusIntegration }
  };
  const grades = new Map();
  for (const [track, { grades: list }] of Object.entries(tracks)) {
    for (const grade of list) {
      grade.track = track;
      grade.number = Number(grade.id.slice(1));
      grade.questions.forEach((q, i) => {
        q.id = grade.id + "-" + (i + 1);
        q.gradeId = grade.id;
      });
      grades.set(grade.id, grade);
    }
  }

  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  // Shuffle each pool once. Draw one question from each grade in a random
  // order per round, so even a short mixed set samples many different skills.
  function mix(ids, count) {
    const pools = [...new Set(ids)].map(id => shuffled(grades.get(id).questions));
    const questions = [];
    while (questions.length < count && pools.some(pool => pool.length)) {
      for (const pool of shuffled(pools)) {
        if (pool.length) questions.push(pool.pop());
        if (questions.length === count) break;
      }
    }
    return questions;
  }

  function prepare(questions) {
    return questions.map(q => ({
      q, order: shuffled([0, 1, 2, 3]), answer: null, checked: false
    }));
  }

  function mark(items) {
    const missed = items.filter(item => item.answer !== 0);
    const blanks = missed.filter(item => item.answer === null).length;
    return { missed, blanks, score: items.length - missed.length };
  }

  return { tracks, grades, mix, prepare, mark };
})();
