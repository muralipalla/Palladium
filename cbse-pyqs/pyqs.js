/* Source-backed practice library. A draft label is never promoted automatically. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const pageSize = 24;
  const params = new URLSearchParams(location.search);
  const state = {manifest:null, subject:params.get('subject') || 'physics', questions:[], filtered:[], page:0, token:0};
  const cache = new Map();
  const controls = ['query','chapter','year','exam','review'];
  const text = (tag, content, cls) => { const node=document.createElement(tag);node.textContent=content;if(cls)node.className=cls;return node; };
  const getSubject = () => state.manifest.subjects.find(s=>s.id===state.subject);
  const chapterTitle = id => getSubject().chapters.find(c=>c.id===id)?.title || id;
  const reference = q => [q.year, q.printedSet && 'Set ' + q.printedSet, 'Paper ' + q.paperCode,
    'Question ' + q.number, q.marks && q.marks + (q.marks === 1 ? ' mark' : ' marks')].filter(Boolean).join(' · ');
  const sourceLink = q => {const a=text('a','Official CBSE bundle ↗');a.href=q.sourceUrl;a.target='_blank';a.rel='noopener';return a;};
  const readable = value => value.replace(/[\uE000-\uF8FF\u0900-\u097F]/g,'').replace(/\s+/g,' ').trim();

  function syncURL(){
    const url=new URL(location.href);url.searchParams.set('subject',state.subject);
    for(const id of controls){const value=$(id).value;value?url.searchParams.set(id,value):url.searchParams.delete(id);}
    history.replaceState(null,'',url);
  }

  async function loadSubject(id){
    if(!state.manifest.subjects.some(s=>s.id===id)) id='physics';
    state.subject=id;state.page=0;
    const token=++state.token;
    for(const button of $('subjects').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.subject===id));
    $('results-status').textContent='Loading this subject…';
    try{
      if(!cache.has(id))cache.set(id,fetch(`data/${id}.json`).then(r=>{if(!r.ok)throw new Error('Question data could not be loaded.');return r.json();}));
      const data=await cache.get(id);if(token!==state.token)return;
      const corrections = window.CBSE_SOURCE_CORRECTIONS || {questions:{},codes:{}};
      state.questions = data.questions.map(q => {
        const code = corrections.codes[q.id.replace(/-q\d+$/, '')];
        return {...q, ...(code ? {paperCode:code} : {}), ...corrections.questions[q.id]};
      });
      const previous=params.get('chapter') || '';
      $('chapter').replaceChildren(new Option('All chapters',''));
      const counts=new Map();for(const q of state.questions)for(const chapter of q.chapters)counts.set(chapter,(counts.get(chapter)||0)+1);
      for(const chapter of getSubject().chapters)$('chapter').add(new Option(`${chapter.title} (${counts.get(chapter.id)||0})`,chapter.id));
      $('chapter').add(new Option(`Chapter review needed (${state.questions.filter(q=>!q.chapters.length).length})`,'unassigned'));
      if([...$('chapter').options].some(o=>o.value===previous))$('chapter').value=previous;
      for(const id of controls.filter(id=>id!=='chapter'))$(id).value=params.get(id)||'';
      $('syllabus-source').replaceChildren(text('span','Chapter reference: '));
      const link=text('a',`${getSubject().name} · CBSE curriculum`);link.href=getSubject().syllabus;link.target='_blank';link.rel='noopener';$('syllabus-source').append(link);
      renderPapers();filter();
      const target = params.get('question');
      const entry = target && state.questions.find(q => q.id === target);
      if (entry && !$('question-dialog').open) openQuestion(entry);
    }catch(error){$('results-status').textContent=error.message+' Please reload.';}
  }

  function filter(){
    const query=$('query').value.toLowerCase().trim(),chapter=$('chapter').value,year=$('year').value,exam=$('exam').value,review=$('review').value;
    state.filtered=state.questions.filter(q=>(!year||String(q.year)===year)&&(!exam||q.exam===exam)&&(!review||q.status===review)&&(!chapter||(chapter==='unassigned'?!q.chapters.length:q.chapters.includes(chapter)))&&(!query||[q.paperCode,`q${q.number}`,`question ${q.number}`,q.displayText,...q.chapters.map(chapterTitle)].join(' ').toLowerCase().includes(query)));
    state.page=0;syncURL();render();
  }

  function render(){
    $('questions').replaceChildren();
    const start=state.page*pageSize;
    for(const q of state.filtered.slice(start,start+pageSize)){
      const card=document.createElement('article');card.className='question-card';card.id=q.id;
      const top=text('div','', 'question-top');
      const meta=text('div',reference(q),'question-reference');meta.append(document.createElement('br'),text('span',`${q.exam} · ${getSubject().name} (${getSubject().code})`));
      const badge=text('span',q.status==='checked'?'Checked transcription':'Review draft',`review-badge ${q.status==='checked'?'checked':''}`);top.append(meta,badge);card.append(top);
      const tags=text('div','','chapter-tags');for(const id of q.chapters)tags.append(text('span',chapterTitle(id)));if(!q.chapters.length)tags.append(text('span','Chapter review needed'));card.append(tags);
      card.append(text('p',readable(q.preview)||'Open the English source snapshot to read this question.','question-preview'));
      const actions=text('div','','question-actions'),open=text('button','Open question & source →');open.type='button';open.addEventListener('click',()=>openQuestion(q));actions.append(open,sourceLink(q));card.append(actions);$('questions').append(card);
    }
    const total=state.filtered.length,first=total?start+1:0,last=Math.min(start+pageSize,total);
    $('results-status').textContent=`${total.toLocaleString()} questions · ${state.filtered.filter(q=>q.status==='draft').length.toLocaleString()} review drafts`;
    $('page-status').textContent=`${first}–${last} of ${total.toLocaleString()}`;$('previous').disabled=state.page===0;$('next').disabled=start+pageSize>=total;$('empty').hidden=total>0;
  }

  async function openQuestion(q){
    $('dialog-reference').textContent=reference(q);$('dialog-body').replaceChildren();
    const body=$('dialog-body');body.append(text('p',`${getSubject().name} · ${q.exam} · source PDF page${q.parts.length>1?'s':''} ${[...new Set(q.parts.map(p=>p.page))].join(', ')}`,'source-label'));
    if(q.codeStatus.includes('review'))body.append(text('p','Paper code was read from the archive filename and needs comparison with the printed header.','dialog-note'));
    const jump = text('button', 'Suggest a correction');
    jump.type = 'button';
    jump.className = 'text-button';
    jump.addEventListener('click', () => body.querySelector('.glyph-review input')?.focus());
    body.append(jump, text('h2','English source snapshot'));
    if(q.contextParts?.length){const context=document.createElement('details');context.append(text('summary','Shared assertion / reason instructions'),text('p',q.contextNote,'dialog-note'));for(const part of q.contextParts){const image=document.createElement('img');image.src=part.image;image.className='source-image';image.alt=`Shared source instructions, paper ${q.paperCode}, page ${part.page}`;image.loading='lazy';context.append(image);}body.append(context);}
    for(const part of q.parts){const image=document.createElement('img');image.className='source-image';image.src=part.image;image.alt=`English question ${q.number}, paper ${q.paperCode}, ${q.year}, source page ${part.page}`;image.loading='lazy';body.append(image);}
    for(const part of q.parts)if(part.replacementUrl){const note=text('p','The official page is damaged. This English snapshot comes from a matching secondary scan: ','dialog-note');const link=text('a',`replacement PDF, page ${part.replacementPage}`);link.href=part.replacementUrl;link.target='_blank';link.rel='noopener';note.append(link);body.append(note);}
    const details=document.createElement('details');details.append(text('summary',q.status==='checked'?'Original question transcription':'View OCR transcription draft'));
    const content=text('div',q.displayText,'transcription');details.append(content);
    if(q.status==='draft')details.append(text('p','This draft is unverified. Equations and chemical structures may be incomplete or misread. The source snapshot above is the reference; no answers are inferred.','dialog-note'));
    body.append(details);
    if(q.corrected){const edited=document.createElement('details');edited.append(text('summary','Edited question — grammar / technical clarification'));const corrected=text('div',q.corrected.displayText,'transcription');edited.append(corrected,text('p',q.corrected.changes,'dialog-note'));body.append(edited);edited.addEventListener('toggle',()=>{if(edited.open&&window.MathJax?.typesetPromise)window.MathJax.typesetPromise([corrected]).catch(()=>{});});}
    if(q.status==='checked'){const review=document.createElement('details');review.append(text('summary','Editorial verification — may reveal the answer'),text('p',q.reviewNote,'dialog-note'));body.append(review);}else body.append(text('p','Grammar and technical review are pending. A corrected version will be added only after comparison with the source.','dialog-note'));
    if (q.glyphReview) body.append(text('p', q.glyphReview, 'dialog-note'));
    body.append(window.CBSEGlyphSuggestions.showForm(q, getSubject()), sourceLink(q));
    $('question-dialog').showModal();
    details.addEventListener('toggle',()=>{if(details.open&&window.MathJax?.typesetPromise)window.MathJax.typesetPromise([content]).catch(()=>{});});
  }

  function renderPapers(){
    const papers=state.manifest.papers.filter(p=>p.subject===state.subject);$('papers').replaceChildren();
    for(const paper of papers){const row=document.createElement('tr');for(const value of [paper.year,paper.exam,getSubject().name,paper.paperCode,`${paper.questionCount}${paper.expectedQuestionCount?' / '+paper.expectedQuestionCount:''}`])row.append(text('td',String(value)));const cell=document.createElement('td');cell.append(sourceLink(paper));row.append(cell);$('papers').append(row);}
    const complete=papers.filter(p=>p.sequenceComplete).length,coverage=text('div','','coverage-grid');
    for(const [title,description] of [['Source papers',`${papers.length} unique PDFs · original paper codes retained`],['Question sequence',`${complete} papers match the printed question count; remaining papers need boundary review`],['Review status','Source snapshots accompany drafts. Suggested chapter placement requires review.']]){const cell=text('div','','coverage-cell');cell.append(text('strong',title),text('span',description));coverage.append(cell);}$('coverage').replaceChildren(coverage);
  }

  for(const id of controls)$(id).addEventListener(id==='query'?'input':'change',filter);
  $('reset').addEventListener('click',()=>{for(const id of controls)$(id).value='';filter();});
  $('previous').addEventListener('click',()=>{state.page--;render();$('questions').scrollIntoView({block:'start'});});
  $('next').addEventListener('click',()=>{state.page++;render();$('questions').scrollIntoView({block:'start'});});
  $('close-dialog').addEventListener('click',()=>$('question-dialog').close());
  $('question-dialog').addEventListener('click',event=>{if(event.target===$('question-dialog'))$('question-dialog').close();});

  fetch('data/manifest.json').then(response=>{if(!response.ok)throw new Error('The question library could not load.');return response.json();}).then(manifest=>{
    const coverCodes = window.CBSE_SOURCE_CORRECTIONS?.codes || {};
    for (const paper of manifest.papers) if (coverCodes[paper.id]) paper.paperCode = coverCodes[paper.id];
    state.manifest=manifest;$('question-total').textContent=manifest.questionCount.toLocaleString();$('collection-total').textContent=`English question entries · ${manifest.sourceFileCount} source files · ${manifest.uniquePaperCount} unique papers`;$('review-totals').textContent=`${manifest.checkedCount.toLocaleString()} individually checked; ${manifest.draftCount.toLocaleString()} review drafts.`;
    for(const subject of manifest.subjects){const button=text('button',subject.name);button.type='button';button.dataset.subject=subject.id;button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>{params.delete('question');params.delete('chapter');params.delete('query');for(const id of controls)params.delete(id);loadSubject(subject.id);});$('subjects').append(button);}
    loadSubject(state.subject);
  }).catch(error=>{$('results-status').textContent=error.message;});
})();
