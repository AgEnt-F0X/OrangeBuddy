// Event pages load the dependencies in manifest order.
if(typeof importScripts==='function')importScripts('stats.js','notebook.js');

function senderOrigin(sender){
  if(sender.origin!=null)return sender.origin;
  try{return new URL(sender.url).origin}catch{return ''}
}
const dayCache=new Map(); let pending=Promise.resolve();
// The same queue orders starts, final samples, notebook credits and tab closes.
const sessionKey=id=>'buddy-clock-'+id;
async function clockFor(id){
  const key=sessionKey(id);
  return (await chrome.storage.session?.get(key))?.[key];
}
// One small record per tab session. Only the current record changes on ticks.
async function checkpoint(clock){
  const store=chrome.storage.local;
  const first=!clock.archive;
  clock.archive ||= 'session-'+crypto.randomUUID();
  const record={name:clock.name,started:clock.started,updated:Date.now(),
    totals:clock.totals,questions:clock.questions,ids:clock.ids||[]};
  const update={[clock.archive]:record};
  const {abSessions=[]}=await store.get('abSessions');
  if(!first&&!abSessions.includes(clock.archive))return;
  if(first){
    const index=[clock.archive,...abSessions];
    update.abSessions=index.slice(0,100);
    if(index.length>100)await store.remove(index.slice(100));
  }
  await store.set(update);
}
async function publish(id,clock){
  await checkpoint(clock);
  const {ids,...summary}=clock;
  await chrome.storage.session.set({[sessionKey(id)]:clock});
  chrome.tabs.sendMessage?.(id,{type:'ab-clock-state',clock:summary},{frameId:0}).catch(()=>{});
}
async function command(id,m){
  if(!chrome.storage.session)throw Error('This browser lacks session storage.');
  let clock=await clockFor(id);
  if(m.op==='start'&&!clock?.running){
    const data=await chrome.storage.local.get(['studyPaused','abPower']);
    if(data.studyPaused||data.abPower===false)throw Error('Enable study tracking first.');
    clock={name:String(m.name||'').trim().slice(0,40)||'Session '+((clock?.number||0)+1),
      number:(clock?.number||0)+1,started:Date.now(),running:true,totals:{study:0,idle:0},questions:0};
    await publish(id,clock);
  }
  if(m.op==='stop'&&clock?.running){
    clock.running=false;
    await publish(id,clock);
  }
  return {clock:clock||null,tabId:id};
}
async function credit(id,entries){
  if(!entries.length)return;
  const clock=await clockFor(id);
  if(!clock?.running)return;
  clock.ids=[...new Set([...(clock.ids||[]),...entries])];
  clock.questions=clock.ids.length;
  await publish(id,clock);
}
async function storeSample(s,id) {
  if(!s || !Number.isFinite(s.start)||!Number.isFinite(s.end)||s.end<=s.start||s.end-s.start>15000||Math.abs(Date.now()-s.end)>60000)return;
  const keys=[...new Set([ABStats.dateKey(s.start),ABStats.dateKey(s.end)])];
  const data=await chrome.storage.local.get([...keys,'studyPaused','abPower']);
  if(data.studyPaused||data.abPower===false)return;
  const midnight=new Date(s.end).setHours(0,0,0,0);
  const updates={};
  const session=chrome.storage.session;
  const previous=session && keys.some(key=>!dayCache.has(key))
    ? await session.get('ab-overlap').catch(()=>({})) : {};

  for(const key of keys){
    const day=data[key]||{};
    ABStats.restore(day,dayCache.get(key)||previous['ab-overlap']?.[key]);
    const before=(day.study||0)+(day.idle||0);
    const part=keys.length===1?s:key===keys[0]?{...s,end:midnight}:{...s,start:midnight};
    ABStats.add(day,part);
    if((day.study||0)+(day.idle||0)!==before)updates[key]=day;
  }
  if(Object.keys(updates).length){
    await chrome.storage.local.set(updates);
    const clock=await clockFor(id);
    if(clock?.running&&clock.started<s.end){
      ABStats.add(clock.totals,{...s,start:Math.max(clock.started,s.start)});
      await publish(id,clock);
    }
    for(const [key,day] of Object.entries(updates))dayCache.set(key,ABStats.checkpoint(day));
    while(dayCache.size>2)dayCache.delete(dayCache.keys().next().value);
    if(session)await session.set({'ab-overlap':Object.fromEntries(dayCache)}).catch(()=>{});
  }
}
chrome.runtime.onMessage.addListener((msg,from,reply)=>{
  if(!msg||!from?.tab||from.id!==chrome.runtime.id)return;
  if((msg.type==='ab-media'||msg.type==='ab-ready') && senderOrigin(from)==='https://player.vdocipher.com' && (from.frameId??0)!==0){
    chrome.tabs.sendMessage(from.tab.id,{type:msg.type==='ab-ready'?'ab-ready':'ab-play',playing:msg.playing===true},{frameId:0}).catch(()=>{});
    return;
  }
  if(!['ab-clock','ab-sample'].includes(msg.type)||(from.frameId??0)!==0||!/^https:\/\/([\w-]+\.)*afterboards\.in$/i.test(senderOrigin(from)))return;
  if(msg.type==='ab-clock'){
    pending=pending.then(()=>command(from.tab.id,msg)).then(reply,e=>reply({error:e.message}));
    return true;
  }
  pending=pending.then(()=>storeSample(msg.sample,from.tab.id)).then(()=>reply(true)).catch(()=>reply(false));
  return true;
});

async function updateBadge() {
  if(!chrome.action)return;
  try{
    const {abPower:paletteEnabled} = await chrome.storage.local.get({abPower:true});
    await Promise.allSettled([['setBadgeBackgroundColor',{color:paletteEnabled?'#37373c':'#555963'}],
    ['setBadgeText',{text:paletteEnabled?'':'OFF'}],
    ['setTitle',{title:'OrangeBuddy 9.4.0 — extension ' + (paletteEnabled?'on':'off')}]
  ].map(async ([method,args])=>chrome.action[method]?.(args)));
  }catch{ /* Badge availability must not block capture or tracking. */ }
}
chrome.storage.local.onChanged?.addListener(c=>{if(c.abPower)updateBadge()});
chrome.runtime.onInstalled.addListener(updateBadge);
chrome.runtime.onStartup?.addListener(updateBadge);
updateBadge();






const ownPage=chrome.runtime.getURL('review.html');
async function handleNote(m,from,internal){
  const local=chrome.storage.local,session=chrome.storage.session;
  async function readContext(){
    if(!session)return;
    try{return (await session.get(key))[key]}catch{return}
  }
  const key='ab-context-'+from.tab?.id;
  // Browser sender.url can still name the original document after pushState.
  // The authenticated content script supplies only the current pathname.
  const path=m.path||new URL(from.url).pathname;
  function completionDay(q,context,today){
    let date=/mock|sectional/i.test(path)?q.reviewDay:'';
    if(/^\/daily-RC\/review\/?$/i.test(path))date=q.reviewDay;
    if(/^\/practice\/(topicExam|topic-test)\/review\/?$/i.test(path)&&context?.time>Date.now()-1800000&&
      (!context.topic||context.topic===q.topic))date=context.reviewDay;
    return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=today?date:today;
  }
  const digest=async q=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ABNotebook.signature(q)))),x=>x.toString(16).padStart(2,'0')).join('');
  async function restoreCredit(q,removed){
    if(!q||!Object.keys(removed).length)return;
    const hash=await digest(q);
    for(const [id,old] of Object.entries(removed)){
      if(old.hash!==hash)continue;
      if(old.completed){
        q.completed=old.completed;
        if(q.status==='saved'||q.status==='skipped')q.status='answered';
      }
      delete removed[id];return true;
    }
  }
  if(m.op==='clear-context'&&!internal){
    await session?.remove(key);
    return;
  }
  if(m.op==='context'){
    if(session && !internal && typeof m.topic==='string' && m.topic.length<=80 && !/https?:/i.test(m.topic))
      await session.set({[key]:{topic:m.topic,level:m.level,reviewDay:m.reviewDay,time:Date.now()}});
    return;
  }
  if(!internal&&(await local.get('abPower')).abPower===false)return;
  if(m.op==='open'){
    if(m.newEntry){
      const draftId=crypto.randomUUID();
      const raw=m.draft&&typeof m.draft==='object'?m.draft:{prompt:m.prompt};
      const sanitize=(v,n)=>typeof v==='string'?v.slice(0,n).replace(/https?:\/\/\S+/ig,'[link]').trim():'';
      const context=await readContext();
      const validCtx=path.startsWith('/practice/')&&context?.time>Date.now()-1800000?context:null;
      const statuses=['wrong','correct','skipped','answered','saved'];
      const lvl=Number(raw.level);
      const draft={
        source:raw.source,subject:raw.subject,prompt:sanitize(raw.prompt,8000),
        choices:Array.isArray(raw.choices)?raw.choices.slice(0,12).map(c=>sanitize(c,1500)).filter(Boolean):[],
        topic:sanitize(raw.topic,80)||sanitize(validCtx?.topic,80),
        level:[1,2,3,4,5].includes(lvl)?lvl:([1,2,3,4,5].includes(Number(validCtx?.level))?Number(validCtx.level):0),
        status:statuses.includes(raw.status)?raw.status:'saved',
        answer:sanitize(raw.answer,4000)
      };
      // Explicit Save works even when passive review capture is turned off.
      if(!internal&&m.saveNow&&draft.prompt){
        const {abBook:book={},abRemoved={}}=await local.get(['abBook','abRemoved']);
        const today=ABStats.dateKey().slice(6);
        const previous=new Set(Object.values(book).filter(q=>q.completed).map(q=>q.id));
        const saved=ABNotebook.save(book,{...draft,auto:true},today,completionDay({...draft,reviewDay:raw.reviewDay},context,today));
        if(saved){
          const restored=await restoreCredit(saved,abRemoved);
          await local.set({abBook:book,abRemoved});
          if(!restored&&saved.completed===today&&!previous.has(saved.id))await credit(from.tab.id,[saved.id]);
          Object.assign(draft,saved);
        }
      }
      if(!session){
        if(!draft.id)throw Error('Session storage is required to open this draft.');
        await chrome.tabs.create({url:ownPage,active:m.background!==true});
        return {saved:true};
      }
      await session.set({[draftId]:draft});
      await chrome.tabs.create({url:ownPage+'#new-'+draftId,active:m.background!==true});
      return {saved:!!draft.id};
     }else await chrome.tabs.create({url:ownPage+(/^[a-z]+\/[a-z]+\/[0-5]\/\d{4}-\d\d-\d\d$/.test(m.focus)?'#today/'+m.focus:''),active:m.background!==true});
    return;
  }
  const {abBook:book={},abAuto=true,abRemoved={}}=await local.get(['abBook','abAuto','abRemoved']);
  const today=ABStats.dateKey().slice(6);
  if(internal&&m.op==='import'){
    const {added,total}=ABNotebook.merge(book,m.data,today);
    const amount=Object.keys(added).length;
    if(amount!==m.expected)throw Error('Notebook changed. Preview your backup again.');
    for(const q of Object.values(added)){
      if(Object.hasOwn(abRemoved,q.id)&&abRemoved[q.id].hash!==await digest(q))throw Error('This backup conflicts with a deleted question. Existing data was kept.');
      await restoreCredit(q,abRemoved);
    }
    await local.set({abBook:{...book,...added},abRemoved});
    return {amount};
  }
  const newGrades=[];
  if(m.op==='capture'&&!internal){
    const previous=new Set(Object.values(book).filter(q=>q.completed).map(q=>q.id));
    if(!abAuto)return;
    const context=await readContext();
    for(const q of m.items.slice(0,60)){
      if(q.source==='topic'&&path.startsWith('/practice/')&&context?.time>Date.now()-1800000){
        if(!q.topic)q.topic=context.topic;
        if(!q.level)q.level=context.level;
      }
      if(Object.keys(abRemoved).length){
        const hash=await digest(q);
        if(Object.values(abRemoved).some(r=>r.hash===hash))continue;
      }
      const completed=completionDay(q,context,today);
      const saved=ABNotebook.save(book,{...q,id:null,auto:true},today,completed);
      if(saved?.completed===today&&!previous.has(saved.id)){
        previous.add(saved.id);newGrades.push(saved.id);
      }
    }
  }else if(internal && m.op==='save')await restoreCredit(ABNotebook.save(book,m.entry,today),abRemoved);
  else if(internal && m.op==='delete'&&Object.hasOwn(book,m.id)){
    const q=book[m.id];
    abRemoved[m.id]={completed:q.completed,source:ABNotebook.sourceOf(q),subject:ABNotebook.subjectOf(q),level:q.level,hash:await digest(q)};
    delete book[m.id];
    await local.set({abBook:book,abRemoved});return;
  }
  else if(internal && m.op==='rate')ABNotebook.rate(book,m.id,m.remembered,today);
  else return;
  await local.set({abBook:book,abRemoved});
  if(newGrades.length)await credit(from.tab.id,newGrades);
}
chrome.runtime.onMessage.addListener((m,from,reply)=>{
  if(m?.type!=='ab-notes'||from.id!==chrome.runtime.id)return;
  const internal=from.url?.split('#')[0]===ownPage;
  if(!internal && ((from.frameId??0)!==0||!/^https:\/\/([\w-]+\.)*afterboards\.in$/i.test(senderOrigin(from))))return;
  pending=pending.then(()=>handleNote(m,from,internal)).then(result=>reply({ok:true,...result}),e=>reply({error:e?.message||'Could not save the question.'}));
  return true;
});
chrome.tabs.onRemoved?.addListener(id=>{
  pending=pending.then(()=>chrome.storage.session?.remove(['ab-context-'+id,sessionKey(id)])).catch(()=>{});
});

