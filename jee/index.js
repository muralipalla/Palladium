'use strict';
const find=id=>document.getElementById(id);
const exam=find('exam'),subject=find('subject'),chapter=find('chapter'),year=find('year'),tech=find('tech');
const option=(el,v,t)=>el.add(new Option(t,v));
const link=(url,txt)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+txt+'</a>';
const years=[2026,2025,2024,2023,2022];
for(const y of years)option(year,y,y);
for(const code of 'MPCALD')option(subject,code,catalog.subjects[code]);
function populate(){
 chapter.innerHTML='';
 const isArch='ALD'.includes(subject.value);
 if(isArch){exam.value='Main';tech.checked=false}
 for(const k of Object.keys(catalog.topics).sort())if(k[0]===subject.value)option(chapter,k,catalog.topics[k]);
 display()
}
function display(){
 const code=chapter.value;
 let count=0, rows=[];
 for(const [ex,name,y,course,url,by,partial] of catalog.papers){
  if((exam.value!=='*'&&exam.value!==ex)||(year.value!=='*'&&+year.value!==y)||(tech.checked&&!['BTech','Advanced'].includes(course))||!by[code])continue;
  let chips=by[code].map(([num,pg])=>link(url+'#page='+pg,'Q'+num+' <span>p. '+pg+' ↗</span>')).join('');
  count+=by[code].length;
  rows.push('<div class="entry"><div><strong>JEE '+ex+'</strong><small>'+name+(partial?' · Partial':'')+'</small></div><div class="chips">'+chips+'</div></div>');
 }
 find('results').innerHTML=rows.join('')||'<div class="entry">No paper matches these filters. Try a different year or chapter.</div>';
 find('results').scrollTop=0;
 find('hits').textContent=count+' question reference'+(count===1?'':'s')+' in '+rows.length+' paper'+(rows.length===1?'':'s');
}
subject.onchange=populate;
chapter.onchange=year.onchange=display;
exam.onchange=()=>{if(exam.value==='Advanced'&&'ALD'.includes(subject.value)){subject.value='M';populate()}else display()};
tech.onchange=()=>{if(tech.checked&&'ALD'.includes(subject.value)){subject.value='M';populate()}else display()};
populate();
find('yearkeys').innerHTML=years.map(y=>{
 const keys=catalog.keys.filter(k=>k[1]===y);
 return '<details '+(y===2026?'open':'')+'><summary>'+y+' · '+keys.length+' official documents</summary><div class="links">'+keys.map(([ex,yr,s,p,t,u])=>link(u,(ex==='Main'?'Main · Session '+s+' · Paper '+p:'Advanced · Paper '+p)+' · '+t+' ↗')).join('')+'</div></details>'
}).join('');
