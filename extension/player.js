(() => {
  if(window===top)return;
  const ancestors=location.ancestorOrigins;
  let parentOrigin=ancestors?.[ancestors.length-1];
  if(!parentOrigin && window.parent===window.top && document.referrer){
    try{parentOrigin=new URL(document.referrer).origin}catch{return}
  }
  if (!/^https:\/\/([a-z0-9-]+\.)*afterboards\.in$/i.test(parentOrigin||'')) return;
  // Relay playback state only. Never inspect the source URL, captions or video frames.
  chrome.runtime.sendMessage({type:'ab-ready'}).catch(()=>{});
  let lastPulse=0;
  function pulse(e){
    if(!(e.target instanceof HTMLVideoElement)||!chrome.runtime?.id)return;
    const now=Date.now();
    const playing=!e.target.paused&&!e.target.ended&&e.target.readyState>=3&&!['waiting','emptied','seeking'].includes(e.type);
    if(e.type==='timeupdate' && (!playing||now-lastPulse<4000))return;
    lastPulse=now;
    chrome.runtime.sendMessage({type:'ab-media',playing}).catch(()=>{});
  }
  for(const event of ['playing','pause','ended','waiting','emptied','seeking','timeupdate','webkitbeginfullscreen','webkitendfullscreen'])document.addEventListener(event,pulse,true);

  const style=document.createElement('style');
  style.textContent = `
    html body [data-ab-fade], html body [data-ab-before]::before, html body [data-ab-after]::after {
      background-image:none!important;
      background-color:transparent!important;
    }
    html body [data-ab-toolbar] {
      background:rgba(18,18,20,.82)!important;
    }
    body button, body [role=button], body h1, body h2, body h3,
    body [role=slider] {filter:drop-shadow(0 1px 2px #0009)}
    body {text-shadow:0 1px 3px #000}
  `;
  let enabled=false,timer;
  function inspect(){
    if(!enabled) return;
    for(const el of document.querySelectorAll('div,section,header,footer,aside,nav,span')){
      if(el.offsetWidth<innerWidth*.55 || el.closest('[role=slider]'))continue;
      for(const [pseudo,key] of [['','abFade'],['::before','abBefore'],['::after','abAfter']]){
        if(el.dataset[key]!==undefined)continue;
        const s=getComputedStyle(el,pseudo||null);
        if(!s.backgroundImage.includes('linear-gradient(') || parseFloat(s.height)<24)continue;
        if(!/rgba?\((?:0, 0, 0|[123]?\d, [123]?\d, [123]?\d)[,)]/.test(s.backgroundImage))continue;
        el.dataset[key]='';
      }
    }
    for(const b of document.querySelectorAll('button,[role=button]')){
      for(let row=b.parentElement;row && row!==document.body;row=row.parentElement){
        if(row.offsetWidth>=innerWidth*.6 && row.offsetHeight>=24 && row.offsetHeight<=72 && row.getBoundingClientRect().bottom>innerHeight*.8 && row.querySelectorAll('button,[role=button]').length>=2){
          row.dataset.abToolbar='';
          break;
        }
      }
    }
  }
  function schedule(){
    if(!enabled||timer)return;
    timer=setTimeout(()=>{timer=null;inspect()},120);
  }
  function apply(value){
    enabled=value;
    if(!enabled){style.remove();return}
    document.head.append(style);
    schedule();
  }
  document.addEventListener('pointerenter',schedule,{passive:true});
  document.addEventListener('loadedmetadata',schedule,true);
  document.addEventListener('fullscreenchange',schedule);
  for(const name of ['webkitbeginfullscreen','webkitendfullscreen','touchstart']){
    document.addEventListener(name,schedule,{capture:true,passive:true});
  }
  window.addEventListener('resize',schedule);
  const sync=()=>chrome.storage.local.get({enabled:true,abPower:true}).then(v=>apply(v.enabled&&v.abPower));
  chrome.storage.local.onChanged.addListener(c=>{if(c.enabled||c.abPower)sync()});
  sync();
  setTimeout(schedule,1200);
  setTimeout(schedule,3500);
})();

