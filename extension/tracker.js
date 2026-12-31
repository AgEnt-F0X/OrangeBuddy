(()=>{
  const store=chrome.storage.local;
  const today=ABStats.dateKey;
  let last=Date.now(),input=last,playingUntil=0;
  let timing=false,power=true,tracking=true,mode='always',paused=false,ready=false,focused=document.hasFocus(),visible=!document.hidden;
  let frame=null,connected=false,frameSince=0;
  let previousRoute='',previousTitle='',detected,subject='',activity='',current;
  // Use only visible page headings, never question wording or answer text.
  function onPage(detected){
    let {activity,subject}=detected;
    const path=location.pathname.replace(/\/$/,'');
    const shown=node=>node&&node.getClientRects().length&&!node.closest('[hidden],[aria-hidden=true]');
    if(/\/(?:sectionals?|mocks?)\/review$/i.test(path)){
      const section=document.querySelector('main section.questions.uns');
      const header=section?.firstElementChild?.firstElementChild;
      const heading=document.querySelector('main main .leading-tight > span:last-child');
      const label=heading?.textContent.trim()||'';
      const hint=shown(header)?ABStats.subjectOf(header.innerText.split('>')[0]):'other';
      if(hint!=='other')subject=hint;
      else if(/^VA Sectional Review$/i.test(label))subject='va';
      else if(/^(MCQ|SA|QA) Sectional Review$/i.test(label))subject='quants';
    }
    if(/^\/practice\/(?:topicExam|topic-test)/i.test(path)){
      const card=document.querySelector('main .uns.mx-11.mt-5');
      const crumb=card?.previousElementSibling?.querySelector('p.text-gray-400');
      if(shown(crumb)&&crumb.textContent.includes('>')){
        const hint=ABStats.subjectOf(crumb.textContent.split('>')[0]);
        if(hint!=='other')subject=hint;
      }
    }
    if(/^\/videos?\b/i.test(path)){
      const quiz=[...document.querySelectorAll('main .bg-FA:has(label input[type=radio]),main .bg-FA:has(input[type=number])')].some(shown);
      if(quiz)activity='practice';
      else if(document.querySelector('iframe[src^="https://player.vdocipher.com/v2/"]'))activity='video';
    }
    if(/^\/daily-(?:RC|DILR)$/i.test(path)&&
      [...document.querySelectorAll('main button,main [role=tab]')].some(b=>shown(b)&&/^(Attempt|Review|Leaderboard|Analytics)$/.test(b.textContent.trim()))&&
      !document.querySelector('main .uns.mx-11.mt-5,main .question-card'))activity='browse';
    if(/^\/learn\/(?:vocabulary|idioms)$/i.test(path)&&
      document.querySelector('main a[href$="/leaderboard"]')&&!document.querySelector('main input[type=radio],main .bg-action[aria-pressed]'))activity='browse';
    if(/^\/vocabulary\/crossword$/i.test(path)&&!document.querySelector('main input[maxlength="1"],main [role=grid]')&&
       [...document.querySelectorAll('main button')].some(b=>shown(b)&&b.textContent.trim()==='Generate'))activity='browse';
    return {subject,activity};
  }
  function categorize(){
    const route=location.pathname+location.search;
    if(route!==previousRoute){
      previousRoute=route;subject=activity='';playingUntil=0;input=Date.now();
      detected=ABStats.classify(route,document.title);
    }else if(previousTitle!==document.title)detected=ABStats.classify(route,document.title);
    previousTitle=document.title;
    const page=onPage(detected);
    current={subject:subject||page.subject,activity:activity||page.activity};
  }
  categorize();
  async function clockAction(op,name){
    if(op==='stop'||op==='start')await flush();
    const res=await chrome.runtime.sendMessage({type:'ab-clock',op,name});
    if(res&&!res.error){timing=!!res.clock?.running;ui.clock?.(res.clock)}
    return res;
  }
  const ui=ABBuddy({
    clockAction,
    override(s,a){flush();subject=s;activity=a;categorize();render()},
    async pause(){await flush();await store.set({studyPaused:!paused})},
    minimize(value){store.set({buddySmall:value,abDisplay:value?'orange':'always'})}
  });
  function flush(){
    const end=Date.now(),start=last;
    last=end;
    if(!ready||paused||!visible||!focused||!chrome.runtime?.id||current.activity==='browse'||end<=start||end-start>15000)return;
    const sample={start,end,lastInput:input,focused,visible,playing:playingUntil>start,playUntil:playingUntil,...current};
    return new Promise(resolve=>chrome.runtime.sendMessage({type:'ab-sample',sample},ok=>resolve(!chrome.runtime.lastError && ok)));
  }
  function render(hasSignal=false){
    const next=current.activity==='video'?document.querySelector('iframe[src^="https://player.vdocipher.com/v2/"]'):null;
    if(frame!==next){if(frame)playingUntil=0;frame=next;connected=false;frameSince=Date.now()}
    if(hasSignal)connected=true;
    ui.update({waiting:current.activity==='video'&&playingUntil<=Date.now(),playerMissing:!!frame&&!connected&&!paused&&Date.now()-frameSince>10000,paused,current,subject,activity,away:!focused||!visible,
      idle:Date.now()-input>=120000 && !(current.activity==='video'&&playingUntil>Date.now())});
  }
  function event(){
    flush();categorize();focused=document.hasFocus();visible=!document.hidden;render();
  }
  function interaction(e){
    if(!e.isTrusted)return;
    const now=Date.now();
    const wasIdle=now-input>=120000;
    if(wasIdle)flush();
    input=now;
    if(wasIdle)render();
  }
  for(const name of ['pointerdown','pointermove','keydown','wheel','touchstart'])window.addEventListener(name,interaction,{passive:true,capture:true});
  window.addEventListener('focus',event);
  window.addEventListener('blur',event);
  document.addEventListener('visibilitychange',event);
  window.addEventListener('pagehide',()=>{flush();visible=false});
  window.addEventListener('pageshow',event);
  window.navigation?.addEventListener('currententrychange',event);
  window.addEventListener('popstate',event);
  function media(playing){
    const now=Date.now();
    if(playing!==(now<playingUntil)){
      flush();
      input=now;
    }
    playingUntil=playing?now+9000:0;
  }
  chrome.runtime.onMessage.addListener((msg,from,reply)=>{
    if(msg?.type==='ab-clock-state'){timing=!!msg.clock?.running;ui.clock?.(msg.clock);return}
    if(msg?.type==='ab-clock-command'&&from.id===chrome.runtime.id){
      clockAction(msg.op,msg.name).then(reply,e=>reply({error:e.message}));
      return true;
    }
    if((msg?.type==='ab-play'||msg?.type==='ab-ready') && /^\/videos?\b/.test(location.pathname)){
      if(msg.type==='ab-play')media(msg.playing);
      else if(msg.type==='ab-ready'&&playingUntil){flush();playingUntil=0}
      render(true);
    }
  });
  store.onChanged.addListener(changes=>{
    if(changes.abPower||changes.studyPaused||changes.abDisplay){
      if(changes.abPower)power=changes.abPower.newValue!==false;
      if(changes.studyPaused)tracking=!changes.studyPaused.newValue;
      if(changes.abDisplay)mode=changes.abDisplay.newValue||'always';
      if(changes.abPower||changes.studyPaused)last=input=Date.now();
      paused=!power||!tracking;ui.display?.(power?mode:'hidden');render();
    }
    if(changes.buddySmall)ui.small(!!changes.buddySmall.newValue);
    if(changes[today()])ui.totals(changes[today()].newValue||{});
  });
  let key=today();
  store.get([key,'studyPaused','buddySmall','abDisplay','abPower']).then(data=>{
    power=data.abPower!==false;tracking=!data.studyPaused;paused=!power||!tracking;
    mode=data.abDisplay||(data.buddySmall?'orange':'always');
    ui.display?.(power?mode:'hidden');
    if(ui.clock)clockAction('read').catch(()=>{});
    ui.small(!!data.buddySmall);ui.totals(data[key]||{});
    ready=true;render();
  });
  // Detect the lesson's practice overlay without observing player mutations.
  // Recheck only on lesson pages, at the existing half-second tick.
  const tick=setInterval(()=>{
    if(!chrome.runtime?.id){clearInterval(tick);ui.remove();return}
    if(document.hidden||!power)return;
    ui.mount();
    if(previousRoute!==location.pathname+location.search){event();window.dispatchEvent(new Event('ab-route-change'))}
    if(key!==today()){
      const next=key=today();
      store.get(next).then(data=>{if(next===key)ui.totals(data[next]||{})});
    }
    if(!activity&&/^\/videos?\b/i.test(location.pathname)&&onPage(detected).activity!==current.activity)event();
    if(last+(timing?1000:2000)<=Date.now()||focused!==document.hasFocus()||previousTitle!==document.title)event();
    else if(!paused && Date.now()-input>=120000 && Date.now()-input<120300)render();
  },500);
})();




