'use strict';
const $=id=>document.getElementById(id), local=chrome.storage.local;
const day=()=>ABStats.dateKey().slice(6);
const due=q=>q.due?q.due<=lastDay:q.status==='wrong';
const date=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'});
const filters={all:()=>true,wrong:q=>q.status==='wrong',due,skipped:q=>q.status==='skipped'};
const titles={all:'All questions',wrong:'Wrong answers',due:'Due for review',skipped:'Skipped questions'};
const popup=location.hash==='#popup';
document.documentElement.classList.toggle('popup',popup);
let todayOnly=false,unknownLevel=false,removed={};
const subjects={quants:'Quants',va:'VA',other:'Other'};
for(const [id,items,label] of [['area',subjects,'subjects'],['origin',ABNotebook.sources,'sources']]){
  $(id).add(new Option('All '+label,''));
  const editor=$(id==='area'?'editArea':'editOrigin');
  editor.add(new Option('Automatic',''));
  for(const [key,value] of Object.entries(items)){
    $(id).add(new Option(value,key));editor.add(new Option(value,key));
  }
}
let book={},pin=null,level=0,filter='all',limit=25,editing,timeout,lastDay=day();
function node(tag,content,style){
  const el=document.createElement(tag);
  if(content)el.textContent=content;
  if(style)el.className=style;
  return el;
}
function button(label,fn,style){
  const b=node('button',label,style);
  b.onclick=fn;
  return b;
}
function toast(msg){
  clearTimeout(timeout);$('toast').textContent=msg;$('toast').hidden=false;
  timeout=setTimeout(()=>$('toast').hidden=true,3400);
}
async function send(op,fields){
  try{
    const res=await chrome.runtime.sendMessage({type:'ab-notes',op,...fields});
    if(!res?.ok)throw Error(res?.error||'Could not update the notebook.');
    return true;
  }catch(e){
    if($('preview').open)$('importInfo').textContent=e.message;
    else if($('retrySession').open)$('retryError').textContent=e.message;
    else if($('editor').open)$('error').textContent=e.message;
    else toast(e.message);
    return false;
  }
}
// Match balanced groups once. Only typeset unambiguous syntax emitted by capture.js.
// All text stays inert, including strings from imported notebooks.
function typeset(parent,text){
  text=text.replace(/[ \t]+([,.;:!?])(?=\s|$)/g,'$1');
  if(!/[\^_]|\)\s*\/\s*\(|\bsqrt\(/.test(text)){parent.append(text);return parent}
  const end=new Map(),stack=[];
  for(let i=0;i<text.length;i++){
    if(text[i]==='(')stack.push(i);
    if(text[i]===')'&&stack.length)end.set(stack.pop(),i);
  }
  function draw(el,start,stop,depth){
    if(depth>8){el.append(text.slice(start,stop));return}
    let from=start;
    for(let i=start;i<stop;i++){
      const exponent=text[i]==='^'||text[i]==='_';
      const radical=text.startsWith('sqrt(',i);
      const left=i+(exponent?1:radical?4:0),close=end.get(left);
      if(close===undefined||close>=stop||close===left+1)continue;
      let last=close,part;
      if(exponent||radical){
        part=node(radical?'span':text[i]==='^'?'sup':'sub','','math-index');
        if(radical){
          part.className='radical';part.append('√');
          const inside=node('span');draw(inside,left+1,close,depth+1);part.append(inside);
        }else draw(part,left+1,close,depth+1);
      }else{
        let slash=close+1;
        while(text[slash]===' ')slash++;
        if(text[slash]!=='/')continue;
        let den=slash+1;
        while(text[den]===' ')den++;
        last=end.get(den);
        if(last===undefined||last>=stop||last===den+1||last-i>240)continue;
        part=node('span','','fraction');
        part.setAttribute('role','math');
        part.setAttribute('aria-label',text.slice(i,last+1));
        for(const [a,b] of [[left+1,close],[den+1,last]]){
          const row=node('span');draw(row,a,b,depth+1);part.append(row);
        }
      }
      el.append(text.slice(from,i),part);
      i=last;from=i+1;
    }
    el.append(text.slice(from,stop));
  }
  draw(parent,0,text.length,0);
  return parent;
}
function explanation(q){
  const body=node('div','','reasoning');
  // Restore only recognizable headings in older, single-line explanations.
  let text=q.explanation.replace(/[ \t]+(?=(?:Meaning|What we need|Why it works|Why the others are wrong|(?:First|Second|Third|Fourth|Fifth) blank|Answer|Conclusion|Step \d+):)/gi,'\n')
    .replace(/[ \t]+(?=["“][^"”\n]{1,48}["”]\s+(?:means?|shows?|contradicts?|doesn't|does not)\b)/g,'\n')
    .replace(/[ \t]+(?=["“][^"”\n]{1,48}["”]\s*[-–—]\s)/g,'\n');
  for(const option of q.choices){
    if(!option.trim())continue;
    for(const mark of ['✓','✔','×','✗','✘','√']){
      const key=option+' '+mark;
      if(text.includes(key))text=text.split(key).join('\n'+key+'\n');
    }
  }
  for(const raw of text.split('\n')){
    const line=raw.trim();
    if(!line)continue;
    const title=line.match(/^((?:Meaning|What we need|Why it works|Why the others are wrong|(?:First|Second|Third|Fourth|Fifth) blank|Answer|Conclusion|Step \d+|Works perfectly|All wrong):)\s*/i);
    const option=q.choices.find(c=>line.startsWith(c+' ')&&/^[✓✔×✗✘√]$/.test(line.slice(c.length+1)));
    const p=node('p');
    if(option){
      p.className='reason-option '+(/[✓✔√]$/.test(line)?'yes':'no');
      typeset(p,line);
    }else if(title){
      p.append(node('strong',title[1]),' ');
      typeset(p,line.slice(title[0].length));
    }else typeset(p,line);
    body.append(p);
  }
  return body;
}
function card(q,onRated){
  const article=node('article'),meta=node('div','','meta'),choices=node('div','','choices');
  meta.append(node('span',q.status[0].toUpperCase()+q.status.slice(1),'tag '+q.status),
    node('span',[subjects[ABNotebook.subjectOf(q)],ABNotebook.originLabel(q),q.topic!=='Unsorted'?q.topic:''].filter(Boolean).join('  ·  ')+(q.level&&ABNotebook.sourceOf(q)!=='topic'?'  ·  Level '+q.level:'')));
  if(!onRated)meta.append(button('Edit',()=>edit(q),'push edit'));
  article.append(meta,typeset(node('p','','question'),q.prompt));
  if(q.choices.length){
    q.choices.forEach((text,i)=>{
      const choice=button("",()=>{
        const active=choice.getAttribute('aria-pressed')==='true';
        for(const b of choices.children)b.setAttribute('aria-pressed',String(b===choice&&!active));
      });
      choice.setAttribute('aria-pressed','false');
      choice.append(node('span',String.fromCharCode(i+65),'letter'),typeset(node('span','','choiceText'),text));
      choices.append(choice);
    });
    article.append(choices);
  }
  const actions=node('div','','flex actions');
  const pendingKey=!q.answer&&ABNotebook.sourceOf(q)==='topic';
  const reveal=button(pendingKey?'How to get the answer':'Reveal answer',()=>{
    // Match exact answer text or a position saved by the review extractor.
    // A bare number can be an answer in its own right.
    const key=(q.answer||'').trim();
    const pos=key.match(/^Option (\d+)(?: \([A-L]\): (.*))?$/);
    const hits=q.choices.flatMap((text,i)=>key&&text.trim()===key?[i]:[]);
    const index=hits.length===1?hits[0]:!hits.length&&pos&&(!pos[2]||pos[2]===q.choices[+pos[1]-1])?+pos[1]-1:-1;
    if(choices.children[index]){
      [...choices.children].forEach((choice,i)=>{
        choice.disabled=true;
        if(i===index)choice.dataset.grade='correct';
        else if(choice.getAttribute('aria-pressed')==='true')choice.dataset.grade='wrong';
      });
    }
    const box=node('div','','answer');
    if(pendingKey){
      box.append(node('b','Awaiting the answer key'),node('p','With auto-save on, keep the completed test visible while Buddy collects the answers. For a past test, open its review once in Practice → Review Tests. With auto-save off, click Save question on the graded question.'));
    }else{
      box.append(node('b',key?'Correct answer':'Answer unavailable'),typeset(node('p','','answerValue'),q.answer||'Open the graded review or use Edit to add the answer.'));
    }
    if(q.explanation)box.append(node('b','Explanation'),explanation(q));
    if(q.notes)box.append(node('b','Your notes'),typeset(node('p'),q.notes));
    const row=node('div','','flex');
    async function rate(remembered){
      for(const b of row.querySelectorAll('button'))b.disabled=true;
      if(await send('rate',{id:q.id,remembered})){
        if(onRated)return onRated(remembered);
        toast('Next review in '+(remembered?[3,7,14,30][Math.min(q.streak,3)]+' days':'1 day'));
      }else for(const b of row.querySelectorAll('button'))b.disabled=false;
    }
    row.append(button('Again',()=>rate(false)),button('Got it',()=>rate(true),'primary'),
      button('Hide answer',()=>{
        for(const choice of choices.children){choice.disabled=false;delete choice.dataset.grade}
        box.replaceWith(actions);reveal.focus();
      },'push edit'));
    box.append(row);actions.replaceWith(box);row.firstChild.focus({preventScroll:true});
  });
  actions.append(reveal,node('small',due(q)?'Due for review':q.due?'Review '+date(q.due):'Saved '+date(q.saved)));
  article.append(actions);
  return article;
}
// Freeze just the IDs for this run. Storage updates can repaint the list
// behind the dialog while each question keeps its local choice and reveal state.
function startRetry(ids,heading='Retry mistakes'){
  const dialog=$('retrySession'),content=$('retryContent');
  const run={index:0,known:0,again:0};
  function next(){
    if(!dialog.open||run!==activeRun)return;
    $('retryError').textContent='';
    dialog.scrollTop=0;
    while(run.index<ids.length&&!book[ids[run.index]])run.index++;
    const q=book[ids[run.index]];
    if(!q){
      $('retryLabel').textContent='Session complete';
      const result=node('p',run.known+' remembered · '+run.again+' to revisit tomorrow');
      const done=button('Back to notebook',()=>dialog.close(),'primary');
      content.replaceChildren(result,done);done.focus();
      return;
    }
    $('retryLabel').textContent=heading+' · '+(run.index+1)+' of '+ids.length;
    const current=card(q,remembered=>{
      if(remembered)run.known++;else run.again++;
      run.index++;next();
    });
    content.replaceChildren(current);
    current.querySelector('button').focus({preventScroll:true});
  }
  run.skipDeleted=()=>{if(!book[ids[run.index]]&&run.index<ids.length)next()};
  activeRun=run;
  dialog.showModal();
  next();
}
let activeRun;
$('endRetry').onclick=()=>$('retrySession').close();
$('retrySession').onclose=()=>{
  activeRun=null;
  $('retryContent').replaceChildren();
};
$('export').onclick=async ()=>{
  const snapshot={schema:1,exportedAt:new Date().toISOString(),pin,questions:book};
  const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'});
  const filename='afterboards-notebook-'+day()+'.json';
  if(navigator.share && navigator.canShare && matchMedia('(pointer: coarse)').matches){
    try{
      const files=[new File([blob],filename,{type:blob.type})];
      if(navigator.canShare({files})){await navigator.share({files});return}
    }catch(e){if(e?.name==='AbortError')return}
  }
  const anchor=document.createElement('a');
  anchor.href=URL.createObjectURL(blob);
  anchor.download=filename;
  document.body.append(anchor);
  try{anchor.click()}finally{anchor.remove()}
  setTimeout(()=>URL.revokeObjectURL(anchor.href),15000);
};
function topics(selected=$('topic').value){
  if(popup)return;
  const names=new Set(Object.values(book).map(q=>q.topic));
  if(pin)names.add(pin.topic);
  if(selected)names.add(selected);
  $('topic').replaceChildren(new Option('All topics',''));$('topics').replaceChildren();
  for(const name of [...names].sort()){
    $('topic').add(new Option(name,name));$('topics').append(new Option(name,name));
  }
  $('topic').value=selected;
}
let queue={key:'',ids:[]};
let cachedBook,cachedRemoved,cachedDay,records,ordered;
const searchText=new WeakMap();
function searchable(q){
  if(!searchText.has(q))searchText.set(q,[q.prompt,q.topic,q.notes,...q.choices].join(' ').toLowerCase());
  return searchText.get(q);
}
const sessions=new Map();
let linked=null;
const sessionSelect=$('sessionFilter');
function sessionSummary(){
  const item=sessions.get(sessionSelect.value);
  linked=item?new Set(item.ids):null;
  const duration=ms=>Math.floor((ms||0)/60000)+'m '+Math.floor((ms||0)/1000)%60+'s';
  $('sessionDetails').textContent=item?
    [duration(item.totals.study)+' studied',duration(item.totals.idle)+' idle',item.questions+' completed',
      duration(item.totals.quants)+' Quants',duration(item.totals.va)+' VA'].join('  ·  '):
    sessions.size?'Select a session to browse its completed questions.':'Start a session from OrangeBuddy on AfterBoards. Your last 100 sessions will appear here.';
}
const sessionLabel=item=>item.name+' · '+new Date(item.started).toLocaleString()+' · '+item.questions+' Q';
function sessionOptions(keys){
  const chosen=sessionSelect.value;
  sessionSelect.replaceChildren(new Option('All sessions',''));
  for(const key of keys){
    const item=sessions.get(key);
    if(item)sessionSelect.add(new Option(sessionLabel(item),key));
  }
  sessionSelect.value=chosen;
  if(sessionSelect.selectedIndex<0)sessionSelect.selectedIndex=0;
  $('sessions').hidden=false;
  sessionSummary();
}
async function loadSessions(){
  const {abSessions=[]}=await local.get('abSessions');
  const rows=await local.get(abSessions);
  for(const key of abSessions)if(rows[key])sessions.set(key,rows[key]);
  sessionOptions(abSessions);
}
sessionSelect.onchange=()=>{const selected=sessionSelect.value;clearFilters(selected)};
let priorityId='';
function render(){
  lastDay=day();
  const topic=$('topic').value,search=$('search').value.toLowerCase().trim();
  const pinned=!!pin&&pin.topic===topic&&pin.level===level;
  const area=$('area').value,source=$('origin').value;
  if(book!==cachedBook||removed!==cachedRemoved||lastDay!==cachedDay){
    cachedBook=book;cachedRemoved=removed;cachedDay=lastDay;
    records=ABNotebook.history(book,removed);
    $('today').textContent=ABNotebook.count(records,lastDay);
    ABNotebook.breakdown($('matrix'),records,lastDay,drill);
    ordered=Object.values(book).sort((a,b)=>Number(due(b))-Number(due(a))||b.created-a.created);
  }
  if(popup)return;
  $('onlyToday').setAttribute('aria-pressed',String(todayOnly));
  $('pin').disabled=!topic||!level;
  $('pin').textContent=pinned?'Unpin this set':pin?'Replace pin':'Pin topic & level';
  $('pinHelp').textContent=pin?'Opens to '+pin.topic+' · Level '+pin.level+'. Only saved questions repeat.':'Choose a topic and level to reopen this set next time.';
  const practice=$('practiceLevel');
  practice.hidden=!topic||!level;
  if(!practice.hidden){
    const pool=ordered.filter(q=>(!linked||linked.has(q.id))&&q.topic===topic&&q.level===level&&(!area||ABNotebook.subjectOf(q)===area)&&(!source||ABNotebook.sourceOf(q)===source)&&(!todayOnly||q.completed===lastDay)).map(q=>q.id);
    practice.disabled=!pool.length;
    $('pinHelp').textContent=pool.length?
      (pinned?'Pinned. ':'')+'Repeat up to five saved questions at this level. Your AfterBoards level stays the same.':
      'Open an earlier test in Practice → Review Tests to save questions at this level.';
    practice.onclick=()=>{
      const key=JSON.stringify([topic,level]);
      const available=new Set(pool);
      if(queue.key!==key)queue={key,ids:[]};
      queue.ids=queue.ids.filter(id=>available.has(id));
      if(!queue.ids.length){
        queue.ids=pool.slice();
        for(let i=queue.ids.length-1;i>0;--i){
          const j=Math.floor(Math.random()*(i+1));
          [queue.ids[i],queue.ids[j]]=[queue.ids[j],queue.ids[i]];
        }
      }
      startRetry(queue.ids.splice(0,5),topic+' · Level '+level);
    };
  }
  document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.level===level)));
  const scoped=q=>(!linked||linked.has(q.id))&&(!todayOnly||q.completed===lastDay)&&(!unknownLevel||!q.level)&&
    (!area||ABNotebook.subjectOf(q)===area)&&(!source||ABNotebook.sourceOf(q)===source);
  const set=ordered.filter(q=>scoped(q)&&(!topic||topic===q.topic)&&(!level||q.level===level)&&
    (!search||searchable(q).includes(search)));
  document.querySelectorAll('[data-filter]').forEach(b=>{
    const f=b.dataset.filter;b.setAttribute('aria-pressed',String(f===filter));
    b.querySelector('b').textContent=set.filter(filters[f]).length;
  });
  const matches=set.filter(filters[filter]);
  if(priorityId&&filter==='all'){
    const index=matches.findIndex(q=>q.id===priorityId);
    if(index>0)matches.unshift(...matches.splice(index,1));
  }
  if(filter==='due')matches.sort((a,b)=>(a.due||a.saved).localeCompare(b.due||b.saved));
  $('title').textContent=titles[filter];
  $('context').textContent=[topic,level?'Level '+level:unknownLevel?'Unknown level':'',todayOnly?Object.values(records).filter(q=>scoped(q)&&(!level||level===q.level)&&(!topic||topic===q.topic)).length+' completed':'',matches.length+' saved',pinned?'Pinned':'',filter==='due'?'Rate each retry to schedule the next review':''].filter(Boolean).join('   ·   ');
  const retry=matches.filter(filters.wrong).slice(0,5).map(q=>q.id);
  $('retry').hidden=!retry.length;
  $('retry').textContent=retry.length===1?'Retry 1 mistake':'Retry '+retry.length+' mistakes';
  $('retry').onclick=()=>startRetry(retry);
  $('export').disabled=!Object.keys(book).length;
  const list=$('list');
  list.replaceChildren(...matches.slice(0,limit).map(q=>card(q)));$('more').hidden=matches.length<=limit;
  if(!matches.length){
    const empty=node('div','','empty'),any=Object.keys(book).length;
    empty.append(node('strong',!any?'Save your first question':filter==='due'?'Nothing due here':'No matching questions'),
      node('p',!any?'Open a graded question in AfterBoards → Practice → Review Tests. You can also add one by hand.':'Try a different topic, level or filter.'));
    empty.append(any?button('Clear filters',clearFilters):button('Add a question',()=>edit(),'primary'));
    list.append(empty);
  }
}
function refresh(){limit=25;render()}
function edit(q={}){
  editing=q.id;
  $('editArea').value=q.subject||'';$('editOrigin').value=q.source||'';
  $('error').textContent='';$('remove').hidden=!editing;
  $('prompt').removeAttribute('aria-invalid');$('choices').removeAttribute('aria-invalid');
  $('editing').textContent=editing?'Edit question':'Add question';
  $('prompt').value=q.prompt||'';$('subject').value=q.topic||$('topic').value;
  $('difficulty').value=q.level??level;$('result').value=q.status||'saved';
  $('choices').value=(q.choices||[]).join('\n');$('answer').value=q.answer||'';$('notes').value=q.notes||'';
  $('editor').showModal();$('prompt').focus();
}
$('form').onsubmit=async e=>{
  e.preventDefault();
  $('error').textContent='';
  $('prompt').removeAttribute('aria-invalid');$('choices').removeAttribute('aria-invalid');
  const prompt=$('prompt').value.trim();
  if(!prompt){
    $('prompt').setAttribute('aria-invalid','true');
    $('error').textContent='Enter the question text before saving.';$('prompt').focus();return;
  }
  const entry={id:editing,subject:$('editArea').value||ABStats.subjectOf($('subject').value),source:$('editOrigin').value||'other',prompt,topic:$('subject').value,level:+$('difficulty').value,
    status:$('result').value,choices:$('choices').value.split('\n').filter(s=>s.trim()),answer:$('answer').value,notes:$('notes').value};
  if(entry.choices.length>12||entry.choices.some(c=>c.length>1500)){
    $('choices').setAttribute('aria-invalid','true');
    $('error').textContent='Use up to 12 choices of 1,500 characters each.';$('choices').focus();return;
  }
  if(await send('save',{entry})){$('editor').close();toast('Question saved')}
};
$('remove').onclick=async()=>{
  if(confirm('Delete this question? Its completion count will be kept.')&&await send('delete',{id:editing}))$('editor').close();
};
$('close').onclick=()=>$('editor').close();
$('add').onclick=()=>edit();
$('more').onclick=()=>{limit+=25;render()};
$('auto').onchange=()=>local.set({abAuto:$('auto').checked});
$('search').oninput=refresh;$('topic').onchange=refresh;
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;refresh()});
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{unknownLevel=false;level=+b.dataset.level;refresh()});
$('pin').onclick=async()=>{
  const topic=$('topic').value;
  if(!level||!topic)return;
  await local.set({abPin:pin?.topic===topic&&pin.level===level?null:{topic,level}});
};
local.onChanged.addListener(c=>{
  if(c.abRemoved)removed=c.abRemoved.newValue||{};
  if(c[ABStats.dateKey()])times(c[ABStats.dateKey()].newValue||{});
  if(c.paletteEnabled)$('palette').checked=c.paletteEnabled.newValue!==false;
  if(c.abShowCount)$('showCount').checked=c.abShowCount.newValue!==false;
  if(c.studyPaused)$('tracking').checked=!c.studyPaused.newValue;
  if(c.abAuto)$('auto').checked=c.abAuto.newValue!==false;
  if(c.abBook){book=c.abBook.newValue||{};activeRun?.skipDeleted()}
  if(c.abPin)pin=c.abPin.newValue;
  if(c.abBook||c.abRemoved||c.abPin){topics();render()}
});
if(!popup)local.onChanged.addListener(changes=>{
  for(const [key,c] of Object.entries(changes)){
    if(!key.startsWith('session-'))continue;
    if(c.newValue)sessions.set(key,c.newValue);else sessions.delete(key);
    if(c.newValue?.questions!==c.oldValue?.questions&&c.newValue){
      const option=Array.from(sessionSelect.options).find(o=>o.value===key);
      if(option)option.text=sessionLabel(c.newValue);
    }
    if(key===sessionSelect.value){
      const old=linked?.size;
      sessionSummary();
      if(old!==linked?.size)refresh();
    }
  }
  if(changes.abSessions)sessionOptions(changes.abSessions.newValue||[]);
});
async function init(){
  if(!popup)await loadSessions();
  const data=await local.get({abBook:{},abPin:null,abAuto:true,abRemoved:{},studyPaused:false,abShowCount:true,paletteEnabled:true,[ABStats.dateKey()]:{}});
  removed=data.abRemoved;times(data[ABStats.dateKey()]);
  $('tracking').checked=!data.studyPaused;$('showCount').checked=data.abShowCount;$('palette').checked=data.paletteEnabled;
  book=data.abBook;pin=data.abPin;
  const savedId=location.hash.startsWith('#saved/')?location.hash.slice(7):'';
  if(savedId&&Object.hasOwn(book,savedId)){
    // Show the saved card even when the default topic is pinned elsewhere.
    priorityId=savedId;
    history.replaceState(null,'',location.pathname);
  }
  level=priorityId?0:pin?.level||0;
  $('auto').checked=data.abAuto;topics(priorityId?'':pin?.topic||'');render();
  if(popup)showToday(true);
  else if(location.hash==='#settings')preferences(true);
  if(location.hash.startsWith('#today/'))drill(location.hash.slice(7));

}
setInterval(()=>{if(lastDay!==day()){lastDay=day();local.get(ABStats.dateKey()).then(x=>times(x[ABStats.dateKey()]||{}));render()}},10000);

function times(data){
  const format=ms=>{const m=Math.floor((ms||0)/60000);return m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m '+Math.floor((ms||0)/1000)%60+'s'};
  $('elapsed').textContent=format(data.study);
  $('times').replaceChildren(...Object.entries({quants:'Quants',va:'VA',video:'Videos',practice:'Practice',idle:'Idle'}).map(([key,title])=>{
    const el=node('div',title);el.append(node('b',format(data[key])));return el;
  }));
}
function clearFilters(selected=''){
  sessionSelect.value=typeof selected==='string'?selected:'';
  sessionSummary();
  for(const key of ['area','origin','topic','search'])$(key).value='';
  unknownLevel=todayOnly=false;level=0;filter='all';refresh();
}
function showToday(value){
  $('library').hidden=value;$('todayView').hidden=!value;
  document.querySelector('aside').hidden=value;
  document.querySelector('.layout').classList.toggle('dailyView',value);
}
function drill(path){
  if(popup)return chrome.tabs.create({url:chrome.runtime.getURL('review.html')+'#today/'+path});
  const [src,area,lvl]=path.split('/');
  clearFilters();showToday(false);$('area').value=area;$('origin').value=src;
  level=Number(lvl)||0;unknownLevel=src==='topic'&&!level;todayOnly=true;refresh();
}
$('daily').onclick=()=>showToday($('todayView').hidden);
$('back').onclick=()=>popup?chrome.tabs.create({url:chrome.runtime.getURL('review.html')}):showToday(false);
$('onlyToday').onclick=()=>{todayOnly=!todayOnly;refresh()};
$('area').onchange=$('origin').onchange=()=>{unknownLevel=false;refresh()};
$('reset').onclick=clearFilters;
function preferences(open){
  showToday(false);
  $('prefs').hidden=!open;
  $('settings').setAttribute('aria-expanded',String(open));
  history.replaceState(null,'',location.pathname+(open?'#settings':''));
  if(open){
    $('prefs').scrollIntoView({block:'nearest'});
    $('done').focus({preventScroll:true});
  }else $('settings').focus();
}
$('settings').onclick=()=>popup
  ?chrome.tabs.create({url:chrome.runtime.getURL('review.html')+'#settings'})
  :preferences($('prefs').hidden||$('library').hidden);
$('done').onclick=()=>preferences(false);
for(const [id,key] of [['tracking','studyPaused'],['showCount','abShowCount'],['palette','paletteEnabled']])
  $(id).onchange=()=>local.set({[key]:id==='tracking'?!$(id).checked:$(id).checked});
let pendingImport;
$('import').onclick=()=>$('file').click();
$('cancelImport').onclick=()=>$('preview').close();
$('preview').onclose=()=>pendingImport=null;
$('file').onchange=async()=>{
  const file=$('file').files[0];$('file').value='';
  if(!file)return;
  try{
    if(file.size>20*1024*1024)throw Error('Backup exceeds 20 MB.');
    const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
    const {added,total}=ABNotebook.merge(book,data,day());
    const expected=Object.keys(added).length;
    pendingImport={data,expected};
    $('importInfo').textContent=expected+' new · '+(total-expected)+' duplicates skipped. Your existing questions, settings and pin will stay unchanged.';
    $('confirmImport').disabled=!expected;
    $('preview').showModal();
  }catch(e){toast(e instanceof SyntaxError?'Choose a valid JSON backup.':e.message)}
};
$('confirmImport').onclick=async()=>{
  $('confirmImport').disabled=true;
  const batch=pendingImport;
  if(await send('import',batch)){
    $('preview').close();clearFilters();toast('Imported '+batch.expected+(batch.expected===1?' question':' questions'));
  }else $('confirmImport').disabled=false;
};
async function quickControls(){
  if(!popup){
    $('controls').append($('quick'));
    $('sessionTip').hidden=true;
  }
  $('quick').hidden=false;
  const keys={abPower:true,abTheme:'site',buddySmall:false,abDisplay:null,abLastDisplay:null,studyPaused:false};
  function show(s){
    const mode=s.abDisplay||(s.buddySmall?'orange':'always');
    $('power').checked=s.abPower;
    $('themeChoice').value=s.abTheme;
    $('visibleBuddy').checked=mode!=='hidden';
    $('displayRow').hidden=mode==='hidden';
    $('dockMode').value=mode==='hidden'?s.abLastDisplay||'always':mode;
    $('visibleBuddy').disabled=$('themeChoice').disabled=$('dockMode').disabled=!s.abPower;
    $('sessionBox').hidden=!popup||!s.abPower;
    $('sessionTip').textContent=!s.abPower?'Extension off. Your saved data stays here.':s.studyPaused?'Study tracking is paused.':'Closing this tab ends its session.';
  }
  show(await local.get(keys));
  local.onChanged.addListener(c=>{if(Object.keys(keys).some(k=>c[k]))local.get(keys).then(show)});
  $('power').onchange=()=>local.set({abPower:$('power').checked});
  $('themeChoice').onchange=()=>local.set({abTheme:$('themeChoice').value});
  function display(){
    const mode=$('dockMode').value;
    local.set({abLastDisplay:mode,abDisplay:$('visibleBuddy').checked?mode:'hidden',buddySmall:mode==='orange'});
  }
  $('dockMode').onchange=$('visibleBuddy').onchange=display;
  if(!popup)return;
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const command=(op,name)=>chrome.tabs.sendMessage(tab.id,{type:'ab-clock-command',op,name},{frameId:0});
  try{
    const update=ABStats.sessionControl($('sessionBox'),command);
    const response=await command('read');
    if(!response||response.error)throw Error();
    update(response.clock);
    chrome.storage.onChanged.addListener((c,area)=>{
      const change=c['buddy-clock-'+tab.id];
      if(area==='session'&&change)update(change.newValue);
    });
  }catch{
    $('sessionBox').textContent='Open an AfterBoards tab to start a session.';
  }
}
quickControls().catch(e=>toast(e.message));
init().catch(e=>toast(e.message));
