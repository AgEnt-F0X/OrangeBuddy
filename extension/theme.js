// Use AfterBoards' own theme classes. Explicit overrides stay in this browser.
(()=>{
  let root,base,applied,settings;
  const classes=()=>['light','dark','charcoal'].filter(c=>root.classList.contains(c)).join(' ');
  // AfterBoards reuses the same inline colour for several unrelated subjects.
  const hues=new Map(Object.entries({history:351,economy:148,politics:270,culture:179,
    business:38,science:207,technology:233,philosophy:24,psychology:316,
    environment:90,education:51,society:190,health:8}));
  let rcRoot,frame;
  function topics(){
    frame=0;
    for(const badge of rcRoot.querySelectorAll('main span.stay-light.rounded-full.shrink-0')){
      const name=badge.textContent.trim().toLowerCase();
      if(!name)continue;
      const hue=hues.get(name)??Array.from(name).reduce((n,ch)=>(n*31+ch.codePointAt(0))%360,0);
      const dot=badge.previousElementSibling?.querySelector('span.rounded-full.h-2.w-2');
      for(const el of [badge,dot])if(el){
        const type=el===badge?'pill':'dot';
        if(el.dataset.abRc!==type)el.dataset.abRc=type;
        if(el.style.getPropertyValue('--ab-hue')!==String(hue))el.style.setProperty('--ab-hue',hue);
      }
    }
  }
  function queueTopics(){if(!frame)frame=requestAnimationFrame(topics)}
  const topicObserver=new MutationObserver(queueTopics);
  function watchTopics(next){
    if(next===rcRoot)return;
    topicObserver.disconnect();cancelAnimationFrame(frame);frame=0;
    rcRoot=next;
    if(next){
      topicObserver.observe(next,{childList:true,subtree:true,characterData:true});
      queueTopics();
    }
  }
  function attach(){
    if(!document.documentElement||!chrome.runtime?.id||!settings)return;
    if(root!==document.documentElement){
      observer.disconnect();root=document.documentElement;
      observer.observe(root,{attributes:true,attributeFilter:['class','data-ab-colours','data-keep-light']});
      applied=undefined;base=classes();
    }
    const current=classes();
    if(current!==applied)base=current;
    const on=settings.abPower!==false;
    const colours=on&&settings.paletteEnabled!==false?'on':'off';
    if(root.dataset.abColours!==colours)root.dataset.abColours=colours;
    const path=location.pathname;
    const page=/^\/leaderboard\/?$/i.test(path)?'leaderboard':/^\/daily-RC\/?$/i.test(path)?'rc':/^\/learn\/(vocabulary|idioms|phrasal-verbs)/i.test(path)?'words':'';
    if(root.dataset.abPage!==page)root.dataset.abPage=page;
    let target=base;
    if(on&&!root.hasAttribute('data-keep-light')){
      if(settings.abTheme==='dark')target=base.includes('charcoal')?'dark charcoal':'dark';
      if(settings.abTheme==='light')target='light';
    }
    watchTopics(page==='rc'&&colours==='on'&&target.includes('dark')&&!root.hasAttribute('data-keep-light')?root:null);
    applied=target;
    if(current!==target)for(const token of ['light','dark','charcoal'])root.classList.toggle(token,target.split(' ').includes(token));
  }
  const observer=new MutationObserver(attach);
  new MutationObserver(attach).observe(document,{childList:true});
  const sync=()=>chrome.storage.local.get({paletteEnabled:true,abTheme:'site',abPower:true}).then(s=>{settings=s;attach()});
  chrome.storage.local.onChanged.addListener(c=>{if(c.paletteEnabled||c.abTheme||c.abPower)sync()});
  window.addEventListener('pageshow',sync);
  window.addEventListener('ab-route-change',attach);
  window.addEventListener('popstate',attach);
  window.navigation?.addEventListener('currententrychange',attach);
  sync();
})();
