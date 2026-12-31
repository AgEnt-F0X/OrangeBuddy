(() => {
  function subjectOf(info){
    const words=String(info).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[^a-z0-9]+/gi,' ').toLowerCase();
    if(/\b(verbal|va|varc|english|vocab\w*|idioms?|grammar|phrasal|rc|reading comprehension|para ?jumbles?|paragraphs?|word battle|crossword|sentence|spelling|synonyms?|antonyms?|cloze|odd one out|fill in the blanks)\b/.test(words))return 'va';
    if(/\b(qa|quant\w*|algebra|parabolas?|arithmetic|geometry|modern mat\w*|number systems?|math\w*|trigonometry|percentages?|probability|calculus|logarithms?|equations?|permutations?|indices|modulus|inequalities|ratios?|polynomials?|averages?|profit|mensuration|combinations?|functions?|progressions?|sequences?|set theory|coordinate|time and work|speed and distance|mixtures?|alligation)\b/.test(words))return 'quants';
    return 'other';
  }
  const classify=(path,title='')=>{
    const url=new URL(path,'https://www.afterboards.in');
    const route=url.pathname.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
    const params=[];
    url.searchParams.forEach((value,key)=>{if(/^(section|subject|topic|t|st|category|chapter|subtopic|skill)$/i.test(key))params.push(value)});
    const subject=[route,...params,title].map(subjectOf).find(x=>x!=='other')||'other';
    let activity='browse';
    if(!/^\/(dashboard|forums?|settings|profile|my activity|notifications|tickets)(\/|$)/.test(route) && route!=='/'){
      if(/^\/videos?(\/|$)/.test(route)) activity=url.searchParams.has('sn')||/^\/videos?\/.+/.test(route)?'video':'browse';
      else if(/\b(practice|practise|test\w*|quiz\w*|mock\w*|pyp\w*|past papers?|daily (rc|dilr)|questions?|exercise\w*|word battle|crossword|sectional\w*|drills?)\b/.test(route.replace(/[^a-z0-9]+/g,' ')) || /^(test|practice|mock|quiz)\b/i.test(title)) activity='practice';
      else if(/learn|vocab|phrasal|flashcard|idiom|revision|concept|reading|lesson|solution/.test(route)) activity='reading';
    }
    // Index pages are menus, even when a title contains the word 'test'.
    if(/^\/(testimonials|practice(\/(sectional|review))?|mocks?|sectionals?|word[- ]battle|attempt[- ]past[- ]year[- ]paper|past[- ]year[- ]questions(\/analyser)?|deep analytics(\/.*)?|learn\/(vocabulary|idioms)\/leaderboard)\/?$/.test(route))activity='browse';
    return {subject,activity};
  };
  // The worker retains a short overlap window in memory only. It lets a final
  // sample from the previous tab arrive after the new tab's first sample.
  const recent=new WeakMap();
  function add(day,s){
    if(!s.focused||!s.visible||!['practice','reading','video'].includes(s.activity)||!['va','other','quants'].includes(s.subject))return day;
    if(![s.start,s.end,s.lastInput].every(Number.isFinite)||s.end-s.start>15000||s.end<=s.start)return day;
    if(s.playUntil!=null&&!Number.isFinite(s.playUntil))return day;
    const history=recent.get(day)||{floor:day.until||0,ranges:[]};
    let position=Math.max(s.start,history.floor);
    if(position>=s.end)return day;
    const video=s.activity==='video';
    const activeUntil=s.lastInput+120000;
    // For lessons, only confirmed playback earns study time. A short pause
    // is neither playback nor idle. A missing heartbeat expires mid-sample.
    const cutoff=video?(s.playing?Math.min(s.end,s.playUntil??s.end):s.start):activeUntil;
    const idleAfter=video?Math.max(cutoff,activeUntil):activeUntil;
    if(video&&cutoff<=position&&idleAfter>=s.end)return day;
    function credit(end){
      if(end<=position)return;
      const amount=Math.max(0,Math.min(end,cutoff)-position);
      for(const key of ['study',s.subject,s.activity])day[key]=(day[key]||0)+amount;
      day.idle=(day.idle||0)+Math.max(0,end-Math.max(position,idleAfter));
    }
    for(const [a,b] of history.ranges){
      if(a>=s.end)break;
      credit(a);
      position=Math.max(position,b);
      if(position>=s.end)break;
    }
    credit(s.end);
    day.until=Math.max(s.end,day.until||0);
    history.floor=Math.max(history.floor,day.until-90000);
    history.ranges.push([s.start,s.end]);
    const merged=[];
    for(const range of history.ranges.sort((a,b)=>a[0]-b[0])){
      if(range[1]<=history.floor)continue;
      const prev=merged.at(-1);
      if(prev && prev[1]>=range[0])prev[1]=Math.max(prev[1],range[1]);
      else merged.push(range);
    }
    history.ranges=merged;recent.set(day,history);
    return day;
  }

  function dateKey(time=Date.now()){
    const d=new Date(time);
    return 'study-'+[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  // Persist only the current overlap window in browser-session storage.
  function checkpoint(day){
    const history=recent.get(day);
    return history && {history,until:day.until,study:day.study,idle:day.idle};
  }
  function restore(day,value){
    if(!value || !['until','study','idle'].every(k=>day[k]===value[k]))return;
    const h=value.history;
    if(h && Number.isFinite(h.floor) && Array.isArray(h.ranges))recent.set(day,h);
  }
  function reviewDay(text){
    const v=String(text||'').trim();
    const match=v.match(/^(\d{1,2})[ /-](\d{1,2}|[a-zA-Z]+)[ /-](\d{4})$/);
    if(!match)return '';
    const month=Number(match[2])||'january february march april may june july august september october november december'.split(' ').findIndex(m=>m===match[2].toLowerCase()||m.slice(0,3)===match[2].toLowerCase())+1;
    const day=Number(match[1]),year=Number(match[3]);
    const d=new Date(year,month-1,day);
    if(year<2020||d.getMonth()!==month-1||d.getDate()!==day||d.getTime()>Date.now())return '';
    return dateKey(d).slice(6);
  }
  // One small, text-only control shared by the toolbar and the isolated Buddy panel.
  function sessionControl(host,command){
    const input=document.createElement('input'),action=document.createElement('button');
    const info=document.createElement('div'),result=document.createElement('strong'),line=document.createElement('div');
    input.maxLength=40;input.placeholder='Session 1';input.setAttribute('aria-label','Session name');
    line.className='sessionLine';line.append(input,result,action);
    info.className='sessionInfo';info.setAttribute('role','status');
    host.append(line,info);
    let current;
    function update(clock){
      current=clock;
      const running=!!clock?.running;
      const seconds=Math.floor((clock?.totals.study||0)/1000);
      const pair=n=>String(n).padStart(2,'0');
      const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pair).join(':');
      const stats=time+' · '+(clock?.questions||0)+' Q';
      input.hidden=running;result.hidden=!running;
      result.textContent=stats;
      input.placeholder='Session '+((clock?.number||0)+1);
      action.textContent=running?'End session':'Start session';
      const caption=running?clock.name+' · This tab':clock?'Finished '+clock.name+' · '+stats:'Active study and new graded questions in this tab.';
      if(info.textContent!==caption)info.textContent=caption;
    }
    action.onclick=async()=>{
      action.disabled=true;
      try{
        const response=await command(current?.running?'stop':'start',input.value);
        if(response?.error||!response)throw Error(response?.error||'Open AfterBoards in this tab first.');
        input.value='';update(response.clock);
      }catch(e){info.textContent=e.message}
      finally{action.disabled=false}
    };
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();action.click()}};
    update(null);
    return update;
  }
  const api={sessionControl,classify,subjectOf,reviewDay,add,dateKey,checkpoint,restore};
  if(typeof module!=='undefined') module.exports=api;
  else globalThis.ABStats=api;
})();



