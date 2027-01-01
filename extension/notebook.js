(() => {
  const statuses=['wrong','correct','skipped','answered','saved'];
  const clean=(v,n=8000)=>typeof v==='string'?v.replace(/https?:\/\/[^\s]+/ig,'[link]').replace(/\s+/g,' ').trim().slice(0,n):'';
  const count=(book,day)=>Object.values(book).filter(r=>r.completed===day).length;
  function save(book,e,day,completedDay=day){
    const prompt=clean(e.prompt);
    if(!prompt)throw Error('Enter the question first.');
    const choices=Array.isArray(e.choices)?e.choices.slice(0,12).map(v=>clean(v,1500)).filter(Boolean):[];
    // The same stem can be used for several sets. Compare on a copy, since
    // positional answers (e.g. option B) must stay with their displayed order.
    const topicCapture=e.auto&&e.source==='topic';
    const topicReview=topicCapture&&!!clean(e.answer,4000);
    const canonical=t=>t.normalize('NFC').replace(/[\u200b\ufeff]/g,'').replace(/−/g,'-')
      .replace(/\s*([=+^*/()<>×÷·])\s*/g,'$1').replace(/\s+([,?.])/g,'$1').trim();
    const records=Object.values(book);
    let variants=records.filter(r=>r.prompt===prompt);
    if(topicCapture&&!variants.length&&records.length){
      const stem=canonical(prompt);
      variants=records.filter(r=>r.source==='topic'&&canonical(r.prompt)===stem);
    }
    const key=JSON.stringify([...choices].sort());
    const match=variants.find(r=>r.id!==e.id&&JSON.stringify([...(r.choices||[])].sort())===key);
    let near;
    if(topicCapture&&!match&&choices.length){
      const signature=rows=>JSON.stringify(rows.map(canonical).sort());
      const sig=signature(choices);
      const matches=variants.filter(r=>r.source==='topic'&&signature(r.choices||[])===sig);
      if(matches.length===1)near=matches[0];
    }
    let prev;
    if(e.id){
      if(!Object.hasOwn(book,e.id))throw Error('Question no longer exists.');
      if(match)throw Error('That question already exists.');
      prev=book[e.id];
    }else if(match||near)prev=match||near;
    else if(variants.length===1&&(!choices.length||!variants[0].choices?.length)){
      // Upgrade a draft or a legacy prompt-only capture in place.
      prev=variants[0];
    }else if(variants.length>1&&!choices.length){
      if(e.auto)return null;
      throw Error('Multiple questions have this wording. Add the choices or edit a specific one.');
    }
    // A stem often appears before its options on client-side navigation.
    // Do not attach an answer to an option set we have not seen yet.
    if(e.auto&&!choices.length&&prev?.choices?.length){
      if(!topicReview||prev.source!=='topic'||variants.length!==1)return null;
      // An index without the review's option order is not a verified choice.
      if(/^Option \d+$/i.test(e.answer))return null;
    }
    if(!e.auto&&!e.id&&prev?.corrected)throw Error('This question has a correction. Use Edit to change it.');
    const id=prev?.id||crypto.randomUUID();
    const level=Number(e.level);
    const status=statuses.includes(e.status)?e.status:'saved';
    const graded=['correct','wrong','answered'].includes(status);
    const updated={id,prompt,status,created:prev?.created||Date.now(),level:[1,2,3,4,5].includes(level)?level:0,topic:clean(e.topic,80)||'Unsorted',
      choices,answer:clean(e.answer,4000),notes:clean(e.notes,2000),saved:prev?.saved||day,
      completed:graded?prev?.completed||completedDay:e.id?null:prev?.completed||null,
      due:prev?.due||null,streak:prev?.streak||0};
    const explanation=(typeof e.explanation==='string'?e.explanation.slice(0,12000).split(/\r?\n/).map(v=>clean(v,12000)).filter(Boolean).join('\n'):'')||prev?.explanation;
    if(explanation)updated.explanation=explanation;
    const origin=prev?.completed&&!e.id?prev:e;
    updated.source=Object.hasOwn(sources,origin.source)?origin.source:prev?.source||sourceOf(e);
    updated.subject=['quants','va','other'].includes(origin.subject)?origin.subject:prev?.subject||subjectOf(e);
    if(prev?.completed&&!e.id)updated.level=prev.level||updated.level;
    if(prev&&!e.id){
      if(topicCapture)updated.prompt=prev.prompt;
      if(!graded&&prev.completed)updated.status=prev.status;
      if(e.auto&&status==='saved'&&prev.status==='skipped')updated.status='skipped';
      if(!choices.length)updated.choices=prev.choices;
      if(!updated.answer){
        updated.answer=prev.answer;
        if(prev.answer&&prev.choices?.length)updated.choices=prev.choices;
      }
      if(!updated.level)updated.level=prev.level;
      if(updated.topic==='Unsorted')updated.topic=prev.topic;
      updated.notes=prev.notes;
      if(e.auto){
        if(prev.manual){
          // A hand-saved draft can later receive its first confirmed grade.
          // Keep the user's own fields and any explicit result corrections.
          if(prev.status==='saved' && !prev.corrected && graded){
            prev.status=status;prev.completed=completedDay;
            if(!prev.answer&&updated.answer){
              prev.answer=updated.answer;
              // A positional answer and its corresponding order travel together.
              if(choices.length)prev.choices=choices;
            }
            if(!prev.choices.length)prev.choices=updated.choices;
            if(!prev.level)prev.level=updated.level;
            if(prev.topic==='Unsorted')prev.topic=updated.topic;
          }
          if(!prev.answer&&topicReview){
            prev.answer=updated.answer;
            if(choices.length)prev.choices=choices;
          }
          if(explanation&&!prev.explanation)prev.explanation=explanation;
          return prev;
        }
        if(prev.status==='wrong' && status!=='correct')updated.status='wrong';
        if(prev.status==='correct' && status==='answered')updated.status='correct';
      }
    }
    updated.manual=Boolean(e.id||!e.auto);
    updated.corrected=Boolean(prev?.corrected||(e.id&&prev.status!==status));
    return book[id]=updated;
  }
  function rate(book,id,remembered,day){
    if(!Object.hasOwn(book,id))throw Error('Unknown question');
    const r=book[id];
    r.streak=remembered?Math.min(r.streak+1,4):0;
    const date=new Date(day+'T12:00:00Z');
    date.setUTCDate(date.getUTCDate()+[1,3,7,14,30][r.streak]);
    r.due=date.toISOString().slice(0,10);
    return r;
  }

  const sources={topic:'Topic Test',video:'Video practice',mock:'Mock',sectional:'Sectional',rc:'Daily RC',other:'Other'};
  const sourceOf=q=>Object.hasOwn(sources,q.source)?q.source:q.topic==='Daily RC'?'rc':'other';
  const subjectOf=q=>['va','quants','other'].includes(q.subject)?q.subject:globalThis.ABStats?.subjectOf(q.topic)||'other';
  const roman=['','I','II','III','IV','V'];
  const originLabel=q=>sources[sourceOf(q)]+(sourceOf(q)==='topic'?' '+(roman[q.level]||'· Level unknown'):'');
  const signature=q=>JSON.stringify([clean(q.prompt),[...(q.choices||[])].map(v=>clean(v,1500)).sort()]);
  const history=(book,removed)=>({...removed,...book});
  function breakdown(host,records,day,open){
    const rows=new Map(),cols=['quants','va'],totals={quants:0,va:0,other:0};
    for(const q of Object.values(records)){
      if(q.completed!==day)continue;
      const key=sourceOf(q),level=key==='topic'?q.level||0:0,sub=subjectOf(q);
      const id=Object.keys(sources).indexOf(key)*10+level;
      if(!rows.has(id))rows.set(id,{key,level,label:originLabel(q),quants:0,va:0,other:0});
      rows.get(id)[sub]++;totals[sub]++;
    }
    if(totals.other)cols.push('other');
    const table=document.createElement('table');
    table.setAttribute('aria-label','Distinct graded questions today');
    const head=table.createTHead().insertRow();
    for(const name of ['Today',...cols.map(c=>({va:'VA',quants:'Quants',other:'Other'})[c])]){
      const th=document.createElement('th');th.textContent=name;head.append(th);
    }
    const body=table.createTBody();
    for(const [,r] of [...rows].sort(([a],[b])=>a-b)){
      const tr=body.insertRow();tr.insertCell().textContent=r.label;
      for(const c of cols){
        const td=tr.insertCell();
        if(!r[c]){td.textContent='0';continue}
        const b=document.createElement('button');b.textContent=r[c];
        b.setAttribute('aria-label',r.label+' '+c+' '+r[c]+' completed');
        b.onclick=()=>open([r.key,c,r.level,day].join('/'));td.append(b);
      }
    }
    const foot=table.createTFoot().insertRow();
    foot.insertCell().textContent='Completed';
    for(const c of cols)foot.insertCell().textContent=totals[c];
    host.replaceChildren(table);
  }
  function merge(book,data,today){
    const fail=()=>{throw Error('Invalid notebook. Choose an unmodified AfterBoards JSON export.')};
    if(data?.schema!==1||!data.questions||typeof data.questions!=='object'||Array.isArray(data.questions))fail();
    const entries=Object.entries(data.questions);
    if(!entries.length||entries.length>15000)fail();
    const seen=new Set(Object.values(book).map(signature)),added={};
    const validDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v);
    for(const [id,q] of entries){
      if(!q||q.id!==id||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||id in Object.prototype||
        !statuses.includes(q.status)||!clean(q.prompt)||!Array.isArray(q.choices)||q.choices.length>12||
        q.choices.some(x=>!clean(x)||x.length>1500)||![0,1,2,3,4,5].includes(q.level)||
        !validDay(q.saved)||(q.completed!=null&&!validDay(q.completed))||(q.due!=null&&!validDay(q.due))||
        (['correct','wrong','answered'].includes(q.status)!==!!q.completed)||
        !Number.isInteger(q.streak)||q.streak<0||q.streak>4||(q.created!=null&&!Number.isFinite(q.created))||
        Object.entries({prompt:8000,topic:80,notes:2000,answer:4000}).some(([k,n])=>typeof q[k]!=='string'||q[k].length>n))fail();
      const sig=signature(q);
      if(Object.hasOwn(book,id)||seen.has(sig))continue;
      const record=save({}, {...q,id:null,auto:true},today);
      Object.assign(record,{id,created:q.created||Date.parse(q.saved),saved:q.saved,completed:q.completed||null,due:q.due||null,
        streak:q.streak,manual:q.manual===true,corrected:q.corrected===true});
      added[id]=record;seen.add(sig);
    }
    return {added,total:entries.length};
  }
  const api={save,count,rate,sources,sourceOf,subjectOf,originLabel,signature,history,breakdown,merge};

  if(typeof module!=='undefined')module.exports=api;
  else globalThis.ABNotebook=api;
})();
