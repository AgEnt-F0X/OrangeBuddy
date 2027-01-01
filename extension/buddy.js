globalThis.ABBuddy=function(actions){
  const host=document.createElement('ab-study-buddy');
  host.style.cssText='all:initial!important;position:fixed!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;right:calc(16px + env(safe-area-inset-right,0px))!important;z-index:2147483600!important;pointer-events:none!important';
  const root=host.attachShadow({mode:'closed'});
  const groups=[['quants','Quants','#ffa158'],['va','Verbal ability','#aba0ff'],['other','Other','#89bac9'],['practice','Practice','#75d9ae'],['video','Videos','#76b8ed'],['reading','Reading','#ceb3ef'],['idle','Idle','#9e9fa8']];
  root.innerHTML=`<style>
    :host{color-scheme:dark!important}
    *{box-sizing:border-box} [hidden]{display:none!important}
    .wrap{font:14px/1.4 'Segoe UI',sans-serif;color:#f4f3f0;display:grid;justify-items:end;gap:9px;pointer-events:none;font-variant-numeric:tabular-nums slashed-zero;color-scheme:dark;text-align:left}
    .dock,section{pointer-events:auto;background:#222225;border:1px solid #404044;box-shadow:0 8px 26px rgba(0,0,0,.35)}
    .dock,button,.row,header,footer{display:flex;align-items:center}
    .dock{border-radius:30px;overflow:hidden;padding:2px}
    button,select{font:inherit;color:inherit;background:none;border:0;cursor:pointer;gap:6px;border-radius:10px;padding:6px 9px;white-space:nowrap}
    button:hover,select:hover{background:#ffffff10}
    button:focus-visible,select:focus-visible{outline:2px solid #ffa158;outline-offset:-2px}
    #toggle{font-weight:650;font-size:14px;padding:0 6px 0 0;border-radius:26px}
    #toggle svg{width:36px;height:36px} .tiny #toggle{padding:0}.tiny #questionCount,.tiny #short,.tiny #shrink{display:none}
    #shrink,#close{font-size:18px;color:#b8b8be;padding:2px 8px}
    section{border-radius:20px;padding:18px;width:min(328px,calc(100vw - 32px));max-height:calc(100dvh - 84px - env(safe-area-inset-bottom,0px) - env(safe-area-inset-top,0px));overflow:auto}
    header{gap:10px} header div{flex:1} strong{font-size:26px;letter-spacing:-.8px;display:block;line-height:1.2}
    small,h3{color:#adadB3;font-size:12px}h3{font-weight:600;margin:15px 0 7px;letter-spacing:.04em}
    #state{color:#ffb67f;margin:12px 0 8px;font-size:13px}
    .row,footer{justify-content:space-between;gap:8px}.row{margin:6px 0;font-size:13px}.row b{font-weight:600}
    .dot{width:8px;height:8px;border-radius:50%;display:inline-block;margin-right:9px}
    .bar{height:6px;border-radius:5px;display:flex;background:#37373b;overflow:hidden}
    hr{border:0;border-top:1px solid #39393d;margin:13px 0}
    select{color-scheme:dark;background:#2e2e32;color:#f4f3f0;min-width:0;max-width:100%;width:100%;font-size:12px;padding:7px}
    option,optgroup{color-scheme:dark;background:#252528;color:#f4f3f0}
    .dd{position:relative;min-width:0}
    .dd select{display:none!important}
    .dd-btn{width:100%;background:#2e2e32;color:#f4f3f0;font-size:12px;padding:7px 9px;border-radius:10px;justify-content:space-between;text-align:left;border:1px solid #3f3f43;min-width:0}
    .dd-btn:hover,.dd-btn[aria-expanded=true]{background:#37373b;border-color:#54545a}
    .dd-btn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dd-btn svg{width:12px;height:12px;flex-shrink:0;opacity:.75;transition:transform .16s cubic-bezier(.22,1,.36,1)}
    .dd-btn[aria-expanded=true] svg{transform:rotate(180deg)}
    .dd-menu{position:absolute;left:0;right:0;bottom:calc(100% + 6px);z-index:20;background:#242427;border:1px solid #46464c;border-radius:12px;padding:4px;box-shadow:0 12px 28px rgba(0,0,0,.55);display:grid;gap:2px}
    .dd-opt{width:100%;font-size:12px;padding:6px 8px;border-radius:8px;justify-content:space-between;text-align:left;color:#e8e7e4;background:transparent}
    .dd-opt:hover{background:#333338}
    .dd-opt:focus-visible{background:#333338;outline:2px solid #ff984f;outline-offset:-2px}
    .dd-opt[aria-selected=true]{background:#412d20;color:#ffc493;font-weight:600}
    .dd-opt[aria-selected=true]::after{content:'•';color:#ff984f;font-size:14px;line-height:1}
    #questionCount{color:#ffb77e} #questionCount:empty{display:none} #noteStatus{display:block;margin:6px 0 13px} #notebook,#saveQ{font-weight:600;background:#353539;font-size:13px} #notebook{background:#553622;color:#ffc493;box-shadow:0 2px 8px rgba(255,149,76,.14)} #notebook:hover,#saveQ:hover{background:#59463c} #showQs{accent-color:#ff994e;margin:0 6px 0 0} label{display:flex;align-items:center;font-size:13px;cursor:pointer}
    footer button{font-size:12px;border:1px solid #4e4e54;white-space:nowrap}
    footer small{font-size:11.5px;line-height:1.45;font-weight:400}
    .options{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:14px}
    @media(prefers-reduced-motion:no-preference){button{transition:background .16s cubic-bezier(.22,1,.36,1),box-shadow .16s cubic-bezier(.22,1,.36,1)}#toggle:hover svg{transform:rotate(-8deg)}svg{transition:transform .18s cubic-bezier(.22,1,.36,1)}}
    section{width:min(356px,calc(100vw - 32px));transform-origin:bottom right;font-variant-numeric:tabular-nums}
    #completedRows{margin-bottom:12px;font-size:13px}
    summary{cursor:pointer;color:#ffb678;font-weight:600}
    table{border-collapse:collapse;width:100%;margin-top:8px;font-size:13px}
    td,th{text-align:right;padding:5px 2px;border-bottom:1px solid #ffffff14}
    th{font-weight:500;color:#b7b7bc}td:first-child,th:first-child{text-align:left}
    td button{background:transparent;color:#ffb678;padding:3px 9px;font:inherit}
    #total,#short{font-variant-numeric:tabular-nums}
    @media(prefers-reduced-motion:no-preference){section:not([hidden]){animation:appear .15s ease-out}@keyframes appear{from{opacity:0;transform:scale(.975)}}}
    .dock[data-mode="orange"] :is(#short,#questionCount,#shrink),
    .dock[data-mode="hover"]:not(:hover,:focus-within) :is(#short,#questionCount),
    .dock[data-mode="hover"] #shrink {display:none}
    .dock[data-mode="orange"] #toggle,.dock[data-mode="hover"]:not(:hover,:focus-within) #toggle{padding:0}
    #session{margin:12px 0;border-block:1px solid #ffffff1a;padding:11px 0 9px}
    .sessionLine{display:flex;align-items:center;gap:8px;justify-content:space-between}
    .sessionLine input{width:0;min-width:0;flex:1;background:#171719;color:#f4f3f0;border:1px solid #46464b;border-radius:8px;font:inherit;padding:6px 8px}
    .sessionLine strong{font-size:15px;letter-spacing:.1px}
    .sessionLine button{background:#4d3222;color:#ffbd89;font-size:13px;font-weight:600}
    .sessionInfo{font-size:12px;color:#bdbdc3;margin-top:5px;overflow-wrap:anywhere}
    section{scrollbar-width:thin;scrollbar-color:#56565c transparent}
    @media(max-height:900px){
      section{padding:13px 16px}
      .row{margin:3px 0}
      h3{margin:7px 0 4px}
      #state{margin:5px 0}
      #session{margin:7px 0;padding:6px 0}
      .options,#completedRows{margin-bottom:6px}
      hr{margin:7px 0}
      #session+.row+small{display:block;line-height:1.25}
    }
    @media(max-height:790px){
      .row{margin:2px 0}
      #noteStatus{margin:5px 0}
      .sessionInfo{margin-top:3px}
      header svg{width:38px;height:38px}
      header strong{font-size:22px}
    }
  </style>
  <div class="wrap">
    <section hidden role="dialog" aria-label="Study time today">
      <header><svg viewBox="0 0 68 68" width="48" height="48" aria-hidden="true">

    <path fill="#713c18" d="M31 21Q31 10 27 6L31 5Q36 11 35 21Z"/>
    <path fill="#83cc60" d="M33 15Q36 0 55 5Q49 19 33 15Z"/>
    <path fill="#469448" d="M33 15Q45 9 55 5Q49 19 33 15Z"/>
    <path fill="#ff9829" d="M7 39C6 22 20 12 33 16C49 11 62 24 61 40C60 55 49 64 34 64C19 64 8 55 7 39Z"/>
    <path fill="#f0751e" d="M8 44C21 63 53 60 61 36C62 53 50 64 34 64C20 64 11 56 8 44Z"/><path d="M16 31Q17 26 23 24" stroke="#ffe094" stroke-width="3" stroke-linecap="round" fill="none"/>
    <g fill="#ec622b"><ellipse cx="19" cy="45" rx="5" ry="3"/><ellipse cx="49" cy="45" rx="5" ry="3"/></g>
    <g fill="#402111"><ellipse cx="24" cy="39" rx="2.7" ry="3.9"/><ellipse cx="44" cy="39" rx="2.7" ry="3.9"/></g>
    <path d="M29 44Q34 51 39 44" fill="none" stroke="#402111" stroke-linecap="round" stroke-width="2.5"/>
  </svg><div><small>Study time today</small><strong id="total"></strong></div><button id="close" aria-label="Close">&times;</button></header>
      <div id="state"></div><small id="signal" hidden>Video tracking is unconfirmed. Allow access to afterboards.in and player.vdocipher.com, then reload the lesson. Idle time starts after two minutes without input.</small>
      <div id="session"></div><div class="row"><span>Idle &middot; excluded</span><b id="idle"></b></div>
      <small>Idle after 2 minutes without input. Videos count only while playing.</small>
      <h3>Count this page as</h3>
      <div class="options"><select id="subject" aria-label="Subject"><option value="">Auto subject</option><option value="quants">Quants</option><option value="va">Verbal ability</option><option value="other">Other</option></select>
      <select id="activity" aria-label="Activity"><option value="">Auto activity</option><option value="practice">Practice</option><option value="video">Videos</option><option value="reading">Reading</option><option value="browse">Exclude</option></select></div>
      <hr><details id="completedRows"><summary>Completed today</summary><div></div></details><label title="Distinct graded notebook questions by review date, or first recorded grade if undated"><input type="checkbox" id="showQs">Show graded questions today</label>
      <div class="row"><button id="notebook">Notebook</button><button id="saveQ" title="Save the current question directly to your notebook">+ Save question</button></div><small id="noteStatus" role="status"></small>
      <footer><small>Estimates on this browser<br>Subject and activity overlap.</small><button id="pause">Pause</button></footer>
    </section>
    <div class="dock"><button id="toggle" aria-expanded="false" aria-label="Open study time"><span id="short"></span><span id="questionCount"></span></button><button id="shrink" aria-label="Minimize timer" title="Minimize timer">&minus;</button></div>
  </div>`;
  const $=q=>root.querySelector(q),panel=$('section'),toggle=$('#toggle');
  toggle.prepend($('header svg').cloneNode(true));
  const divider=$('section hr');
  for(const [index,title] of ['Subject','Activity'].entries()){
    const heading=document.createElement('h3'),bar=document.createElement('div');
    heading.textContent=title;bar.className='bar';
    divider.before(heading,bar);
    for(const [key,label,color] of groups.slice(index*3,index*3+3)){
      const segment=document.createElement('i');
      segment.id='bar-'+key;segment.style.background=color;bar.append(segment);
      const row=document.createElement('div'),name=document.createElement('span');
      const dot=document.createElement('i'),value=document.createElement('b');
      row.className='row';dot.className='dot';dot.style.background=color;
      name.append(dot,label);value.id=key;row.append(name,value);divider.before(row);
    }
  }
  const format=(v=0)=>{const s=Math.floor(v/1000);return s>=3600?Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m':s>=60?Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s':s+'s'};
  const chevron=document.createElement("template");
  chevron.innerHTML=`<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>`;
  const dropdowns=[];
  function closeMenus(except=null){
    for(const d of dropdowns){if(d!==except){d.menu.hidden=true;d.btn.setAttribute('aria-expanded','false')}}
  }
  function setupDropdown(sel){
    const wrap=document.createElement('div');wrap.className='dd';
    sel.parentNode.insertBefore(wrap,sel);wrap.append(sel);
    const btn=document.createElement('button');btn.type='button';btn.className='dd-btn';
    btn.setAttribute('aria-haspopup','listbox');btn.setAttribute('aria-expanded','false');
    btn.setAttribute('aria-label',sel.getAttribute('aria-label')||'Select');
    const lbl=document.createElement('span');btn.append(lbl);btn.append(chevron.content.cloneNode(true));
    const menu=document.createElement('div');menu.className='dd-menu';menu.setAttribute('role','listbox');menu.hidden=true;
    const opts=[...sel.options].map(o=>{
      const b=document.createElement('button');b.type='button';b.className='dd-opt';b.setAttribute('role','option');
      b.dataset.value=o.value;b.textContent=o.textContent;
      b.onclick=()=>{sel.value=o.value;sync();closeMenus();btn.focus();actions.override($('#subject').value,$('#activity').value)};
      menu.append(b);return b;
    });
    let synced;
    const sync=()=>{
      if(synced===sel.value)return;
      synced=sel.value;
      const cur=[...sel.options].find(o=>o.value===sel.value)||sel.options[0];
      lbl.textContent=cur?cur.textContent:'';
      for(const b of opts)b.setAttribute('aria-selected',String(b.dataset.value===sel.value));
    };
    btn.onclick=()=>{
      const opening=menu.hidden;closeMenus(d);menu.hidden=!opening;btn.setAttribute('aria-expanded',String(opening));
      if(opening)(opts.find(b=>b.getAttribute('aria-selected')==='true')||opts[0])?.focus();
    };
    btn.onkeydown=e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(menu.hidden)btn.click()}
    };
    menu.onkeydown=e=>{
      const i=opts.indexOf(root.activeElement);
      if(e.key==='ArrowDown'){e.preventDefault();opts[(i+1)%opts.length]?.focus()}
      else if(e.key==='ArrowUp'){e.preventDefault();opts[(i-1+opts.length)%opts.length]?.focus()}
      else if(e.key==='Home'){e.preventDefault();opts[0]?.focus()}
      else if(e.key==='End'){e.preventDefault();opts[opts.length-1]?.focus()}
    };
    wrap.append(menu,btn);
    const d={sel,btn,menu,sync};dropdowns.push(d);sync();return d;
  }
  const ddSubject=setupDropdown($('#subject')),ddActivity=setupDropdown($('#activity'));
  const updateClock=ABStats.sessionControl($('#session'),actions.clockAction);
  function outside(event){if(!event.composedPath().includes(host))open(false,false)}
  function frameBlur(){if(document.activeElement?.tagName==='IFRAME')open(false,false)}
  function open(value,restore=true){
    closeMenus();panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));
    if(value){
      panel.scrollTop=0;
      document.addEventListener('pointerdown',outside,true);
      document.addEventListener('click',outside,true);
      window.addEventListener('blur',frameBlur);
      $('#close').focus({preventScroll:true});
    }else{
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('click',outside,true);
      window.removeEventListener('blur',frameBlur);
      if(restore)toggle.focus({preventScroll:true});
    }
  }
  toggle.onclick=()=>{open(panel.hidden)};
  $('#close').onclick=()=>open(false);
  $('#shrink').onclick=()=>{open(false);actions.minimize(true)};
  $('#pause').onclick=actions.pause;
  $('#subject').onchange=$('#activity').onchange=()=>{ddSubject.sync();ddActivity.sync();actions.override($('#subject').value,$('#activity').value)};
  root.addEventListener('click',e=>{if(!e.composedPath().some(n=>n.classList?.contains('dd')))closeMenus()});
  for(const evt of ['keydown','keyup','click','pointerdown'])root.addEventListener(evt,e=>{
    e.stopPropagation();
    if(evt==='keydown'&&e.key==='Escape'){
      if(dropdowns.some(d=>!d.menu.hidden)){const active=dropdowns.find(d=>!d.menu.hidden);closeMenus();active?.btn.focus()}
      else open(false);
    }
  });
  globalThis.attachNotebook?.(root);
  document.documentElement.append(host);
  const names=Object.fromEntries(groups.map(([k,v])=>[k,v]));
  let paused=false,time='0s';
  function put(el,value){if(el.textContent!==value)el.textContent=value}
  function caption(){
    put($('#short'),paused?'Paused':time);
    if(toggle.title!=='Today · '+time)toggle.title='Today · '+time;
  }
  return {
    update(s){
      paused=s.paused;caption();
      $('#subject').value=s.subject;$('#activity').value=s.activity;
      ddSubject.sync();ddActivity.sync();
      put($('#pause'),paused?'Resume':'Pause');
      $('#signal').hidden=!s.playerMissing;
      put($('#state'),paused?'Tracking paused':s.current.activity==='browse'?'Browsing · timer stopped':s.away?'Tab inactive':s.idle?'Idle · timer stopped':s.waiting?'Waiting for video playback':names[s.current.subject]+' · '+names[s.current.activity]);
    },
    totals(day){
      time=format(day.study);caption();put($('#total'),time);
      for(const [key] of groups){
        put($('#'+key),format(day[key]));
        if(key!=='idle')$('#bar-'+key).style.width=((day[key]||0)/(day.study||1)*100)+'%';
      }
    },
    clock:updateClock,
    display(mode){
      if(mode==='hidden')open(false,false);
      $('.wrap').hidden=mode==='hidden';
      $('.dock').dataset.mode=mode;
      $('.dock').classList.remove('tiny');
    },
    small(value){if(!$('.dock').dataset.mode)$('.dock').classList.toggle('tiny',value)},
    mount(){if(!host.isConnected)document.documentElement.append(host)},
    remove(){open(false,false);host.remove()}
  };
};


