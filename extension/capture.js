(()=>{
  const store=chrome.storage.local;
  const send=(op,data={})=>new Promise(resolve=>{
    if(op==='capture'||op==='save-visible'||op==='open')data={...data,path:location.pathname};
    if(!chrome.runtime?.id)return resolve({error:'Reload this tab to use the notebook.'});
    chrome.runtime.sendMessage({type:'ab-notes',op,...data},response=>resolve(response||{error:chrome.runtime.lastError?.message||'Save failed'}));
  });
  function painted(el){
    if(typeof el.checkVisibility==='function')return el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
    if(getComputedStyle(el).visibility!=='visible')return false;
    for(let node=el;node;node=node.parentElement){
      const style=getComputedStyle(node);
      if(style.opacity==='0'||style.contentVisibility==='hidden')return false;
    }
    return true;
  }
  const visible=el=>!!(el && el.getClientRects().length && !el.closest('[hidden],[aria-hidden=true],template,script,style,[inert]') && painted(el));
  function read(el,omit='',skip=null){
    if(!visible(el))return '';
    const atom=v=>/^[a-z0-9.]+$/i.test(v)?v:'('+v+')';
    const walk=node=>{
      if(node.nodeType===3)return node.nodeValue;
      if(node.nodeType!==1||skip?.has(node)||node!==el&&(node.matches('button')||omit&&node.matches(omit)))return '';
      const katexFallback=node.classList?.contains('katex-html')&&node.closest('.katex')&&!node.closest('.katex').querySelector('.katex-mathml');
      if(node.matches('[hidden],[inert],template,script,style,textarea,input,annotation,select')||(!katexFallback&&node.matches('[aria-hidden=true]')))return '';
      const s=getComputedStyle(node);
      if(s.contentVisibility==='hidden'||s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return '';
      if(node.matches('details:not([open])'))return '';
      const tag=node.tagName.toUpperCase();
      if(tag==='IMG')return ' ['+(node.alt||'image')+'] ';
      if(tag==='BR')return '\n';
      const kids=[...node.children];
      if(tag==='MSUP'&&kids.length>=2)return walk(kids[0])+'^('+walk(kids[1]).trim()+')';
      if(tag==='MSUB'&&kids.length>=2)return walk(kids[0])+'_('+walk(kids[1]).trim()+')';
      if(tag==='MSUBSUP'&&kids.length>=3)return walk(kids[0])+'_('+walk(kids[1]).trim()+')^('+walk(kids[2]).trim()+')';
      if(tag==='MFRAC'&&kids.length>=2)return atom(walk(kids[0]).trim())+'/'+atom(walk(kids[1]).trim());
      if(tag==='MSQRT')return 'sqrt('+[...node.childNodes].map(walk).join('').trim()+')';
      if(tag==='MROOT'&&kids.length>=2)return 'root('+walk(kids[1]).trim()+', '+walk(kids[0]).trim()+')';
      const text=[...node.childNodes].map(walk).join('');
      if(tag==='MTR')return text+'\n';
      if(tag==='MTD')return text+' ';
      return tag==='SUP'?'^('+text+')':tag==='SUB'?'_('+text+')':(s.display==='block'||s.display==='list-item')?'\n'+text+'\n':text;
    };
    return walk(el).replace(/[ \t]+/g,' ').replace(/\n+/g,'\n').trim();
  }
  function status(value){
    const s=value.trim();
    if(/^(?:not attempted|skipped|unanswered|unattempted|not answered)$/i.test(s))return 'skipped';
    if(/^(?:incorrect|wrong|you answered incorrectly|incorrect answer|your answer (?:is|was) (?:incorrect|wrong))[.!]?$/i.test(s))return 'wrong';
    if(/^(?:correct|right|you answered correctly|your answer (?:is|was) correct)[.!]?$/i.test(s))return 'correct';
    return /^answered$/i.test(s)?'answered':'';
  }
  const markers='div.uns.mx-11.mt-5, [data-question], [data-question-id], [data-testid="question-card"], .question-card, .question-container, .question-block, article';
  const stems='[data-question-text], .question-text, .question-stem, [data-testid="question-text"], [class*="questionText"], .question-content, .question-body, [id="question-text"]';
  const optionSelector='.option, [data-option], .answer-option, [data-testid="option"], [role=radio], label:has(input[type=radio])';
  const feedback='[data-correct-answer],.correct-answer,.solution,.explanation,.feedback,[data-feedback],.question-result,.result-label,.answer-key,.your-answer';
  const removeLabels=text=>text.split('\n').filter(l=>!/^(?:(?:correct|incorrect|your) (?:answer|option)|answer key|explanation|solution)(?:\s*[:\-]|$)/i.test(l.trim())).join('\n').trim();
  const solHeaderRe=/^([✅❌])?\s*(correct answer|correct option|answer key)\s*[:\-]\s*(.*)$/iu;
  function levelPills(root){
    if(!root)return 0;
    for(const box of root.querySelectorAll('div')){
      if(![4,5].includes(box.children.length)||!visible(box))continue;
      const kids=[...box.children];
      if(kids.every(k=>k.tagName==='DIV'&&k.className.includes('bg-theme')&&visible(k))){
        const n=kids.filter(k=>k.classList.contains('bg-theme')).length;
        if(n>=1&&n<=5)return n;
      }
    }
    return 0;
  }
  function shellMeta(card,qNum){
    const shell=card.parentElement;
    if(!shell||shell===document.body)return {topic:'',level:0,status:''};
    if(shell.querySelectorAll(markers).length>1||(shell.innerText.match(/(?:^|\n)\s*(?:question|q\.?)\s*(?:no\.?)?\s*#?\d+\b/gi)||[]).length>1){
      return {topic:'',level:0,status:''};
    }
    const outside=[...shell.querySelectorAll('p,span,div')].filter(el=>!card.contains(el)&&visible(el));
    const crumb=outside.find(el=>el.tagName==='P'&&/>/.test(el.textContent)&&!el.closest('button'));
    const topic=crumb?read(crumb).split('>').pop().trim():'';
    const level=levelPills(shell);
    const pal=[...shell.querySelectorAll('button')].filter(b=>!card.contains(b)&&visible(b)&&/^\d+$/.test(b.textContent.trim()));
    // During a question change the focus ring can briefly lag behind the heading.
    const active=qNum?pal.find(b=>b.textContent.trim()===qNum)
      :pal.find(b=>/(?:^|\s)(?:border-blue-\d+|ring-blue-\d+)(?:\s|$)/.test(b.className)||b.getAttribute('aria-current')==='true');
    let pStatus='';
    if(active){
      const cls=active.className;
      if(/(?:^|\s)bg-(?:emerald|green)-\d+(?:\s|$)/.test(cls))pStatus='correct';
      else if(/(?:^|\s)bg-(?:red|rose)-\d+(?:\s|$)/.test(cls))pStatus='wrong';
      else if(active.classList.contains('bg-EB'))pStatus='skipped';
    }
    return {topic,level,status:pStatus};
  }
  // The review palette, not the solution cross, distinguishes wrong from skipped.
  function examQuestion(section){
    const frame=section.firstElementChild;
    const [header,body,solution]=frame.children;
    const number=header?.innerText.match(/^Q\s*(\d+):/i)?.[1];
    if(!number||!visible(section)||!body)return;
    const marker=[...section.parentElement.querySelectorAll('button')].find(b=>b.innerText.trim()===number);
    const cls=marker?.className||'';
    const status=/\bbg-emerald-\d+/.test(cls)?'correct':/\bbg-red-\d+/.test(cls)?'wrong':marker?.classList.contains('bg-EB')?'skipped':'saved';
    const panel=body.lastElementChild,stem=panel?.firstElementChild;
    if(!stem?.matches('.px-1'))return;
    const prompt=read(stem);
    const options=[...panel.querySelectorAll('label:has(input[type=radio])')].filter(visible);
    const choices=options.map(el=>read(el));
    if(!prompt||prompt==='[image]'||choices.some(x=>!x)||choices.length===1||
      (!choices.length&&!panel.innerText.includes('Entered answer')&&!panel.querySelector('input')))return;
    const crumb=header.innerText.split('\n').map(x=>x.trim()).filter(Boolean);
    const i=crumb.indexOf('>');
    const topic=i>0?crumb[i+1]:'';
    const root=section.closest('main');
    const context=root.innerText.slice(0,340);
    const subject=ABStats.subjectOf(i>0?crumb[i-1]:'');
    const reviewDay=ABStats.reviewDay(context.match(/\b\d{1,2} [a-z]{3,9} \d{4}\b/i)?.[0]);
    const lines=solution?read(solution).split('\n').filter(Boolean):[];
    const result=lines[0]?.match(solHeaderRe);
    const raw=result?.[3]?.trim()||'',idx=Number(raw)-1;
    const answer=result?.[2]?.toLowerCase()==='correct option'&&choices[idx]?
      'Option '+raw+' ('+String.fromCharCode(65+idx)+'): '+choices[idx]:raw;
    return {prompt,choices,topic,level:0,status,answer,source:exam(),reviewDay,
      subject:subject!=='other'?subject:/VA Sectional/i.test(context)?'va':/\b(MCQ|SA|QA) Sectional/i.test(context)?'quants':ABStats.subjectOf(topic),
      explanation:result?lines.slice(1).join('\n').slice(0,12000):''};
  }
  function topicButtons(card,options){
    // Some Topic Tests use a group of plain buttons instead of radios.
    if(!options.length&&card.matches('.uns.mx-11.mt-5,[data-question],.question-card')){
      const groups=new Map();
      for(const el of card.querySelectorAll('button')){
        if(!visible(el)||el.closest(feedback)||!el.innerText.trim()||
          /^(?:next|previous|submit|save|clear|mark|report|skip|exit|finish|review|back)\b/i.test(el.innerText.trim()))continue;
        const parent=el.parentElement;
        if(!groups.has(parent))groups.set(parent,[]);
        groups.get(parent).push(el);
      }
      const rows=[...groups.values()].filter(g=>g.length>=2&&g.length<=12);
      if(rows.length===1)options.push(...rows[0]);
    }
  }
  // Only use visible solution text or an explicit correctness marker.
  // A checked radio or a typed response is never an answer key by itself.
  function topicKey(card,options,choices){
    const pattern=/^(?:[✅❌✓✔✗✘]\uFE0F?\s*)?(?:the\s+)?(correct\s+(?:answer|option|choice|response)|answer key|answer)(?:\s+is)?(?:\s*[:=–—-]\s*|\s+|$)(.*)$/i;
    const position=i=>i>=0&&i<choices.length?'Option '+(i+1)+' ('+String.fromCharCode(65+i)+'): '+choices[i]:'';
    const scopes=[card];
    const next=card.nextElementSibling;
    if(next&&next.matches('.solution,.explanation,[data-feedback],.rounded-2xl')&&!next.querySelector(markers)&&!next.matches(markers))scopes.push(next);
    for(const root of scopes){
      const nodes=[root,...root.querySelectorAll('p,div,span,b,strong,h3,h4,h5,li,td,dt,.correct-answer,[data-correct-answer]')];
      for(const el of nodes){
        const explicit=el.matches('.correct-answer,[data-correct-answer]');
        if(!explicit&&!/^(?:[✅❌✓✔✗✘]\uFE0F?\s*)?(?:the\s+)?(?:correct|answer)/i.test(el.textContent.trim()))continue;
        if(!visible(el)||el.closest(optionSelector+','+stems+',.katex,button'))continue;
        const lines=read(el).split('\n').map(t=>t.trim()).filter(Boolean);
        const match=lines[0]?.match(pattern);
        if(!match&&!explicit)continue;
        const kind=match?.[1]?.toLowerCase()||'';
        if(kind==='answer'&&!el.closest('.solution,.explanation,[data-feedback],.rounded-2xl')&&!explicit)continue;
        let value=match?match[2].trim():lines[0];
        if(!value)value=lines[1]||(el!==root&&el.nextElementSibling&&!el.nextElementSibling.matches(markers+','+optionSelector)?
          read(el.nextElementSibling).split('\n')[0].trim():'');
        if(!value||value.length>1500||/^(?:solution|explanation|your answer|question|report|show solution|next)\b/i.test(value))continue;
        const m=value.match(/^(?:(?:option|choice)\s*)?[\[(]?([1-9]|1[0-2]|[a-l])[\]).]?(?:\s*[:–-]\s*.*)?$/i);
        if(m&&(/option|choice/.test(kind)||/^(option|choice)\b/i.test(value)||choices.length&&/^[a-l]$/i.test(m[1]))){
          const i=/^\d+$/.test(m[1])?+m[1]-1:m[1].toUpperCase().charCodeAt(0)-65;
          if(!choices.length||position(i))return {answer:position(i)||'Option '+(i+1)};
          continue;
        }
        return {answer:value};
      }
    }
    const marked=options.filter(el=>el.matches('[data-correct=true],.correct-answer')||
      [...el.querySelectorAll('[data-correct=true],.correct-answer')].some(visible)||
      (review()||el.matches(':disabled')||el.querySelector('input:disabled'))&&el.matches('.border-Green,.bg-GreenVeryLight'));
    if(marked.length===1&&options.length===choices.length)return {answer:position(options.indexOf(marked[0]))};
    return {};
  }
  function extract(card){
    if(examReview()&&card.matches('section.questions.uns'))return examQuestion(card);
    if(!visible(card)||card.closest('nav,aside,header'))return;
    // A reviewed RC has a scrollable passage before the question. Only
    // capture graded, disabled choices, and never include the whole passage.
    const daily=dailyReview();
    if(daily&&(!card.matches('.uns.mx-11.mt-5')||!card.querySelector('input[type=radio]:disabled')||card.querySelector('input[type=radio]:enabled')))return;
    const passage=daily?card.querySelector(':scope > .selectable.overflow-auto'):null;
    const parts=[...card.querySelectorAll(stems)].filter(el=>visible(el)&&!el.querySelector(stems));
    if(parts.length>1)return;
    // Wait for the math tree. Capturing a placeholder creates a second prompt on hydration.
    for(const formula of card.querySelectorAll('.katex')){
      if(visible(formula)&&!formula.closest(feedback)&&!formula.querySelector('.katex-mathml,.katex-html')?.textContent.trim())return;
    }
    // Prefer a complete line including a grade icon in a sibling span. Avoid walking
    // entire KaTeX / explanation subtrees for every candidate element.
    let solHead=null;
    for(const el of card.querySelectorAll('div,p,strong,span')){
      if(passage?.contains(el)||!solHeaderRe.test(el.textContent.trim().split('\n')[0])||el.closest(optionSelector))continue;
      const line=read(el).trim();
      if(!solHeaderRe.test(line))continue;
      solHead=el;
      if(/^[✅❌]/u.test(line))break;
    }
    const solBox=solHead?(solHead.closest('.rounded-2xl,details,[data-feedback],.solution,.explanation')||(solHead.parentElement!==card?solHead.parentElement:null)):null;
    const solSkip=new Set();
    if(solBox&&solBox!==card)for(const child of solBox.children){
      if(child!==solHead&&!child.contains(solHead))solSkip.add(child);
    }
    if(passage)solSkip.add(passage);
    const lines=read(card,'',solSkip).split('\n').map(x=>x.trim()).filter(Boolean);
    const gradeLines=read(card,stems+','+optionSelector,solSkip).split('\n').map(x=>x.trim()).filter(Boolean);
    const explicit=read(card.querySelector('[data-feedback],.question-result,.result-label'));
    const qNumMatch=lines.find(x=>/^(?:question|q\.?)\s*(?:no\.?)?\s*#?(\d+)\b/i.test(x))?.match(/^(?:question|q\.?)\s*(?:no\.?)?\s*#?(\d+)\b/i);
    const meta=shellMeta(card,qNumMatch?.[1]||'');
    let signal=[card.dataset.result||'',card.dataset.status||'',explicit,...gradeLines].map(status).find(Boolean)||meta.status;
    // Only infer a result from comparable option labels on the graded review.
    function fieldValue(pattern){
      const i=gradeLines.findIndex(x=>pattern.test(x));
      if(i<0)return '';
      const value=gradeLines[i].replace(pattern,'').trim();
      if(value)return value;
      const next=gradeLines[i+1]||'';
      return /^(?:option\s+)?[A-E]$|^-?\d+(?:\.\d+)?$/i.test(next)?next:'';
    }
    const correct=/^(?:[✅❌]\s*)?(?:correct answer|correct option|answer key)(?:\s*[:\-]|$)/iu;
    const chosenRe=/^(?:your answer|your option|selected option|your response)(?:\s*[:\-]|$)/i;
    const hasChosenLine=gradeLines.some(x=>chosenRe.test(x));
    const chosen=fieldValue(chosenRe);
    const options=[...card.querySelectorAll(optionSelector)].filter(el=>visible(el)&&!el.parentElement.closest(optionSelector)
      &&!el.closest(feedback)&&!(solBox&&solBox!==card&&solBox.contains(el)));
    const topicPage=!daily&&!exam()&&/^\/practice\//i.test(location.pathname);
    if(topicPage)topicButtons(card,options);
    const choices=options.map(el=>removeLabels(read(el,feedback))).filter(Boolean);
    const key=topicPage?topicKey(card,options,choices):{};
    const solMatch=solHead?read(solHead).trim().match(solHeaderRe):null;
    const solMark=solMatch?.[1]||'';
    const solKind=solMatch?.[2]?.toLowerCase()||'';
    const solVal=solMatch?.[3]?.trim()||'';
    const answerNode=[...card.querySelectorAll('[data-correct-answer],.correct-answer')].find(el=>visible(el)&&!el.closest(optionSelector));
    let answer=key.answer||read(answerNode).replace(correct,'').trim();
    if(!answer){
      if(solKind==='correct option'&&/^\d+$/.test(solVal)){
        const idx=Number(solVal);
        answer=idx>=1&&idx<=choices.length?'Option '+idx+' ('+String.fromCharCode(64+idx)+'): '+choices[idx-1]:'Option '+idx;
      }else if(solVal)answer=solVal;
      else answer=fieldValue(correct);
    }
    if(topicPage&&!answer&&signal==='correct'&&review()){
      const checked=options.filter(el=>el.querySelector('input[type=radio]:checked:disabled'));
      if(checked.length===1&&options.length===choices.length)answer=choices[options.indexOf(checked[0])];
    }
    const label=v=>v.match(/^(?:option\s+)?\(?([A-E])\)?\.?$/i)?.[1].toUpperCase();
    if(review()){
      const picked=options.find(el=>el.querySelector('input[type=radio]:checked:disabled'));
      for(const row of options)if(row!==picked&&row.hasAttribute('data-ab-result'))row.removeAttribute('data-ab-result');
      if(picked){
        const grade=signal==='correct'||signal==='wrong'?signal:solMark==='✅'?'correct':solMark==='❌'?'wrong':'';
        if(grade)picked.dataset.abResult=grade;
        else picked.removeAttribute('data-ab-result');
      }
    }
    if(!signal&&solMark){
      if(solMark==='✅')signal='correct';
      else if(solMark==='❌'){
        const radios=options.filter(el=>el.matches('[role=radio]')||el.querySelector('input[type=radio]'));
        if(radios.length)signal=radios.some(el=>el.getAttribute('aria-checked')==='true'||el.querySelector('input[type=radio]:checked'))?'wrong':'skipped';
        else if(hasChosenLine)signal=chosen&&status(chosen)!=='skipped'?'wrong':'skipped';
      }
    }
    if(!signal&&answer&&chosen){
      if(status(chosen)==='skipped')signal='skipped';
      else if(label(chosen)&&label(answer))signal=label(chosen)===label(answer)?'correct':'wrong';
      else if(/^-?\d+(\.\d+)?$/.test(chosen))signal='answered';
      else if(chosen===answer)signal='correct';
    }
    if(daily&&(!answer||!signal))return;
    if(!signal&&!answer&&!gradeLines.some(x=>/^solution\s*:?$/i.test(x)))return;
    const latexParts=!parts[0]?[...card.querySelectorAll('.responsive-latex-container')].filter(el=>visible(el)&&!passage?.contains(el)&&!el.closest(optionSelector+','+feedback)&&!options.some(o=>o.contains(el))&&!(solBox&&solBox.contains(el))&&!el.querySelector('.responsive-latex-container')):[];
    const stem=parts[0]||(topicPage&&card.querySelector(':scope > .mt-3.text-lg'))||(latexParts.length===1?latexParts[0]:null);
    let prompt=read(stem,feedback+','+optionSelector).split(/\n\s*(?:(?:[✅❌]\s*)?(?:correct|your) (?:answer|option)|solution|explanation|answer key)(?:\s*[:\-]|\s*$)/im)[0].trim();
    if(!prompt){
      const start=lines.findIndex(x=>/^(?:question|q\.?)(?:\s*(?:no\.?|number))?\s*#?\d+\b/i.test(x));
      if(start<0)return;
      const body=lines.slice(start);
      body[0]=body[0].replace(/^(?:question|q\.?)(?:\s*(?:no\.?|number))?\s*#?\d+(?:\s*(?:of|\/)\s*\d+)?[.:)\s-]*/i,'');
      const parts=[];
      if(!choices.length){
        for(const line of body){
          if(/^(?:[✅❌]\s*)?(?:(?:correct|your) (?:answer|option)|solution|explanation)/iu.test(line))break;
          const match=line.match(/^(?:[A-E][.)]|\([A-E]\))\s+(.+)$/i);
          if(match)choices.push(match[1]);
        }
      }
      for(const line of body){
        if(!line||status(line)||/^\d{1,2}:\d{2}$/.test(line)||/^(?:level\s*[:\-]?\s*[1-5]|topic\s*:.*)$/i.test(line))continue;
        if(choices.includes(line)||/^(?:[A-E][.)]|\([A-E]\)|(?:[✅❌]\s*)?(?:correct|your) (?:answer|option)|solution|explanation|options?\b)/iu.test(line))break;
        parts.push(line);
      }
      prompt=parts.join(' ');
    }
    if(!prompt||prompt==='[image]'||prompt.length>8000)return;
    const field=name=>lines.find(x=>x.toLowerCase().startsWith(name+':'))?.split(':').slice(1).join(':').trim();
    const topic=card.dataset.topic||field('topic')||read(card.querySelector('[data-topic-name],.topic-name'))||meta.topic;
    const level=parseLevel(card.dataset.level||lines.join(' ').match(/\bLevel\s*[:\-]?\s*([1-5])\b/i)?.[1])||levelPills(card)||meta.level||0;
    if(daily){
      const date=[...document.querySelectorAll('main .gap-6 > .gap-1 > p.text-9C')].find(el=>visible(el)&&ABStats.reviewDay(el.textContent));
      return {prompt,topic:'Daily RC',level:0,status:signal,answer,choices,reviewDay:ABStats.reviewDay(date?.textContent)};
    }
    if(examReview()){
      const solution=solBox||card.querySelector('.solution,.explanation,[data-explanation]');
      const explanation=solution&&visible(solution)&&solution!==card?read(solution).slice(0,12000):'';
      const date=[...document.querySelectorAll('main [data-review-date],main .review-date')].find(visible);
      return {prompt,topic,level:0,status:signal||'saved',answer,choices,explanation,reviewDay:ABStats.reviewDay(date?.textContent)};
    }
    const solution=card.querySelector('.solution,.explanation,[data-explanation]')||solBox;
    const explanation=solution&&solution!==card&&visible(solution)&&!solution.contains(stem)?
      read(solution).split('\n').filter(line=>!solHeaderRe.test(line.trim())).join('\n').trim().slice(0,12000):'';
    return {prompt,topic,level,status:signal||'saved',answer,choices,explanation};
  }
  let auto=true,power=true,enabled=false,lastPath='',task,remembered='',captureError='',book={},show=true,notice='';
  let label,button,count,check,summary,openRow,removed={};
  const dailyReview=()=>/^\/daily-RC\/review\/?$/i.test(location.pathname);
  const exam=()=>location.pathname.match(/(?:^|\/)(mock|sectional)(?:s|Exam|Test|Tests|-test|-exam)?(?:\/|$)/i)?.[1].toLowerCase();
  const examReview=()=>exam()&&/\/(?:review|solutions?|results?|analysis)(?:\/|$)/i.test(location.pathname);
  const parseLevel=value=>['','I','II','III','IV','V'].indexOf(String(value).toUpperCase())>0?
    ['','I','II','III','IV','V'].indexOf(String(value).toUpperCase()):Number(value)||0;
  function identify(q,card){
    if(!q||q.source)return q;
    q.source=exam()||(dailyReview()?'rc':videoPage()?'video':/^\/practice\//i.test(location.pathname)?'topic':'other');
    const section=card?.closest('[data-subject],[data-section]');
    const heading=[...document.querySelectorAll('main [aria-selected=true],main [data-section-name],main .section-name')].find(visible);
    q.subject=[section?.dataset.subject,section?.dataset.section,q.topic,heading?.textContent,
      new URLSearchParams(location.search).get('section')].map(ABStats.subjectOf).find(x=>x!=='other')||'other';
    if(q.subject==='other'&&!exam())q.subject=ABStats.classify(location.href,document.title).subject;
    if(exam())q.level=0;
    if(q.source==='topic'&&!q.level)q.level=parseLevel(card?.innerText.match(/\blevel\s*[:\-]?\s*(I{1,3}|IV|V|[1-5])\b/i)?.[1]);
    return q;
  }
  const review=()=>examReview()||dailyReview()||/^\/practice\/(?:topicExam\/review|review|topic-test\/review)(?:\/|$)/i.test(location.pathname);
  let countedBook,countedRemoved,countedDay,amount=0;
  function display(){
    if(!label)return;
    const day=ABStats.dateKey().slice(6);
    if(book!==countedBook||countedRemoved!==removed||day!==countedDay){
      countedBook=book;countedRemoved=removed;countedDay=day;
      const records=ABNotebook.history(book,removed);
      amount=ABNotebook.count(records,day);
      if(summary){
        summary.firstElementChild.textContent=amount+' completed today';
        ABNotebook.breakdown(summary.lastElementChild,records,day,openRow);
      }
      button.textContent='Notebook ('+Object.keys(book).length+')';
    }
    const n=amount;
    if(summary)summary.hidden=!show;
    count.title='Distinct graded notebook questions today. Uses the review date when available, otherwise the first recorded grade.';
    count.textContent=show?' · '+n+' Q':'';
    check.checked=show;
    label.textContent=captureError||notice||(review()&&enabled?'Auto-save on · Open a graded question':'Saved on this browser');
  }
  function findCards(){
    if(examReview()){
      const sections=[...document.querySelectorAll('main section.questions.uns')].filter(visible);
      if(sections.length)return sections;
    }
    const cards=new Set(document.querySelectorAll(markers));
    for(const el of document.querySelectorAll(stems))cards.add(el.closest(markers)||el.parentElement);
    for(const el of document.querySelectorAll('main :is(h1,h2,h3,h4,p,span,strong,div)')){
      if(el.childElementCount>1 || !/^(?:question|q\.?)\s*(?:no\.?)?\s*#?\d+\b/i.test(el.textContent.trim().slice(0,60))||el.closest(markers))continue;
      let parent=el.parentElement;
      for(let i=0;i<6&&parent&&parent!==document.body;i++,parent=parent.parentElement){
        if(parent.innerText?.match(/(?:incorrect|wrong|unattempted|correct|solution)/i)){
          if((parent.innerText.match(/(?:^|\n)\s*(?:question|q\.?)\s*(?:no\.?)?\s*#?\d+\b/gi)||[]).length===1)cards.add(parent);
          break;
        }
      }
    }
    return [...cards].filter(el=>!el.querySelector(markers));
  }
  function commonAncestor(nodes){
    if(!nodes.length)return null;
    let node=nodes[0].parentElement;
    while(node&&node!==document.body&&!nodes.every(n=>node.contains(n)))node=node.parentElement;
    return node&&node!==document.body?node:null;
  }
  function overlap(el){
    if(!visible(el))return 0;
    const r=el.getBoundingClientRect();
    return Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))*
      Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left));
  }
  function videoDraft(box){
    const stem=box.querySelector(':scope > .mb-5')||box.firstElementChild;
    const prompt=read(stem,feedback+','+optionSelector);
    const rows=[...box.querySelectorAll('label:has(input[type=radio])')].filter(el=>visible(el)&&!el.closest(feedback));
    const choices=rows.map(el=>read(el,feedback));
    const selected=rows.find(row=>row.querySelector('input:checked:disabled'));
    const correct=rows.find(row=>row.matches('.border-Green,.bg-GreenVeryLight')&&row.querySelector('input:disabled'));
    const wrong=selected?.matches('.border-Red,.bg-RedVeryLight');
    const query=new URLSearchParams(location.search);
    return {prompt,choices,topic:box.dataset.topic||query.get('st')||query.get('t')||'',
      level:Number(box.dataset.level)||0,status:wrong?'wrong':correct&&correct===selected?'correct':'saved',
      answer:correct?choices[rows.indexOf(correct)]:'',detected:!!prompt&&prompt!=='[image]'&&choices.length>=2&&choices.every(Boolean)};
  }
  function extractDraft(){
    if(review()){
      const candidates=findCards().filter(visible).map(card=>{
        return {card,area:overlap(card)};
      }).sort((a,b)=>b.area-a.area);
      for(const item of candidates){
        if(!item.area)break;
        const draft=extract(item.card);
        if(draft)return {...draft,detected:true};
      }
      if(candidates.length>1)return {prompt:'',choices:[]};
    }
    const main=document.querySelector('main')||document.body;
    const isExcluded=el=>el.closest('nav,aside,header,ab-study-buddy,'+feedback);
    const video=/^\/videos(?:\/|$)/i.test(location.pathname);
    const boxes=[...main.querySelectorAll(video?markers+',.bg-FA':markers)]
      .filter(el=>!isExcluded(el)&&el.querySelector(stems+','+optionSelector));
    const current=boxes.filter(el=>!boxes.some(child=>child!==el&&el.contains(child)))
      .map(el=>({el,area:overlap(el)})).sort((a,b)=>b.area-a.area)[0];
    if(current&&!current.area)return {prompt:'',choices:[]};
    const root=current?.el||main;
    if(video&&root.matches('.bg-FA')&&root.querySelector('label input[type=radio]'))return videoDraft(root);
    const allOpts=[...root.querySelectorAll(optionSelector)].filter(el=>visible(el)&&!isExcluded(el)&&!el.parentElement.closest(optionSelector));
    const solSkip=new Set([...root.querySelectorAll('div,section')].filter(el=>visible(el)&&!isExcluded(el)&&el.matches('.solution,.explanation,[data-feedback],.rounded-2xl')&&el.querySelector('div,p,strong')&&solHeaderRe.test(read(el).split('\n')[0]?.trim()||'')));
    let card=null,choices=[];
    const stemPool=el=>[...el.querySelectorAll(stems+',.responsive-latex-container')].filter(n=>visible(n)&&!isExcluded(n)&&!n.closest(optionSelector)&&![...solSkip].some(s=>s.contains(n))&&!n.querySelector(stems+',.responsive-latex-container'));
    if(allOpts.length){
      let anc=commonAncestor(allOpts);
      for(let i=0;i<6&&anc&&root.contains(anc)&&anc!==document.body;i++,anc=anc.parentElement){
        if(stemPool(anc).length||read(anc,optionSelector+','+feedback,solSkip).trim().length>=8){card=anc;break;}
      }
      if(card)choices=allOpts.filter(el=>card.contains(el)).map(el=>removeLabels(read(el,feedback))).filter(Boolean);
    }
    if(!card){
      const sp=stemPool(root);
      if(sp.length===1)card=sp[0].closest(markers)||sp[0].parentElement;
      else if(sp.length>1)card=current?.el||findCards().find(overlap)||null;
    }
    if(!card||card===document.body){
      const sp=stemPool(root);
      if(!sp.length)return {prompt:'',choices:[]};
      card=root;
    }
    const sp=stemPool(card);
    const stemText=sp.length===1?read(sp[0],feedback+','+optionSelector,solSkip):'';
    let prompt=stemText.split(/\n\s*(?:(?:[✅❌]\s*)?(?:correct|your) (?:answer|option)|solution|explanation|answer key)(?:\s*[:\-]|\s*$)/im)[0].trim();
    if(!prompt){
      const lines=read(card,optionSelector+','+feedback,solSkip).split('\n').map(x=>x.trim()).filter(Boolean);
      const qIdx=lines.findIndex(x=>/^(?:question|q\.?)(?:\s*(?:no\.?|number))?\s*#?\d+\b/i.test(x));
      const body=qIdx>=0?lines.slice(qIdx):lines;
      if(qIdx>=0)body[0]=body[0].replace(/^(?:question|q\.?)(?:\s*(?:no\.?|number))?\s*#?\d+(?:\s*(?:of|\/)\s*\d+)?[.:)\s-]*/i,'');
      const out=[];
      for(const line of body){
        if(!line||status(line)||/^\d{1,2}:\d{2}$/.test(line)||/^(?:level\s*[:\-]?\s*[1-5]|topic\s*:.*)$/i.test(line))continue;
        if(choices.includes(line)||/^(?:[✅❌]\s*)?(?:correct|your) (?:answer|option)|^(?:solution|explanation|report|feedback|doubt|bookmark|next question|exit review)\b/iu.test(line))break;
        out.push(line);
      }
      prompt=out.join(' ').trim();
    }
    if(!prompt||prompt==='[image]')prompt='';
    const meta=shellMeta(card,'');
    const lines=read(card,'',solSkip).split('\n').map(x=>x.trim()).filter(Boolean);
    const field=name=>lines.find(x=>x.toLowerCase().startsWith(name+':'))?.split(':').slice(1).join(':').trim();
    const topic=card.dataset?.topic||field('topic')||read(card.querySelector('[data-topic-name],.topic-name'))||meta.topic||'';
    const level=parseLevel(card.dataset?.level||lines.join(' ').match(/\bLevel\s*[:\-]?\s*([1-5])\b/i)?.[1])||levelPills(card)||meta.level||0;
    const detected=!!overlap(card)&&(sp.some(el=>el.matches(stems))||choices.length>=2&&(!!current||sp.length===1));
    return {detected,prompt:prompt.slice(0,8000),choices:choices.slice(0,12),topic:topic.slice(0,80),level,status:'saved',answer:''};
  }
  const videoPage=()=>/^\/videos(?:\/|$)/i.test(location.pathname);
  function videoResults(){
    const items=[];
    for(const box of document.querySelectorAll('main .bg-FA:has(label input[type=radio]:disabled:checked)')){
      if(!overlap(box))continue;
      const q=videoDraft(box);
      if(q.detected&&q.answer&&['correct','wrong'].includes(q.status))items.push(q);
    }
    return items;
  }
  const topicAttempt=()=>!!(exam()&&!examReview())||/^\/practice\/(?:topicExam|topic-test)(?:\/attempt)?\/?$/i.test(location.pathname);
  // During an attempt, store only the rendered question and choices. Never
  // infer a grade from the selected radio or read what the student typed.
  function topicDrafts(currentOnly=false){
    const items=[];
    const cards=findCards();
    if(currentOnly){
      const current=cards.map(card=>({card,area:overlap(card)})).filter(x=>x.area)
        .sort((a,b)=>b.area-a.area)[0];
      if(!current)return [];
      cards.splice(0,cards.length,current.card);
    }
    for(const card of cards){
      if(!visible(card)||card.closest('nav,aside,header,dialog,[role=dialog],'+feedback))continue;
      const options=[...card.querySelectorAll(optionSelector)].filter(el=>visible(el)&&!el.closest(feedback)&&!el.parentElement.closest(optionSelector));
      topicButtons(card,options);
      const entry=card.querySelector('input:is([type=number],[type=text],:not([type])):enabled,textarea:enabled');
      const mcq=options.some(el=>el.matches('[role=radio]:not([aria-disabled=true]),button:enabled')||el.querySelector('input[type=radio]:enabled'));
      if(!exam()&&(card.querySelector('.solution,[data-feedback],.correct-answer,[data-correct-answer],[data-correct=true],input:disabled,button:disabled.border-Green,button:disabled.bg-GreenVeryLight')||
          /correct (?:answer|option|choice|response)|answer key/i.test(card.textContent)||card.dataset.result||card.dataset.status||
          card.nextElementSibling?.matches('.solution,.explanation,[data-feedback],.rounded-2xl'))){
        const result=extract(card);
        if(result?.answer||result?.status&&result.status!=='saved'){
          items.push(identify(result,card));continue;
        }
      }
      if(!mcq&&!visible(entry))continue;
      if([...card.querySelectorAll('.katex')].some(k=>visible(k)&&!k.querySelector('.katex-mathml,.katex-html')?.textContent.trim()))continue;
      const parts=[...card.querySelectorAll(stems+',.responsive-latex-container')].filter(n=>visible(n)&&!n.closest(optionSelector+','+feedback)&&!options.some(el=>el.contains(n))&&!n.querySelector(stems+',.responsive-latex-container'));
      const stem=parts.length===1?parts[0]:card.querySelector(':scope > .mt-3.text-lg');
      const prompt=read(stem,feedback+','+optionSelector);
      const choices=options.map(el=>removeLabels(read(el,feedback)));
      if(!prompt||prompt==='[image]'||prompt.length>8000||choices.length>12||
        (mcq&&choices.length<2)||choices.some(t=>!t||t.length>1500))continue;
      const meta=shellMeta(card,'');
      const topic=card.dataset.topic||meta.topic||document.title.match(/^(.+?)\s*\|\s*Practice\b/i)?.[1]||'';
      const level=parseLevel(card.dataset.level)||levelPills(card)||meta.level||0;
      items.push(identify({prompt,choices,topic,level,status:'saved',answer:''},card));
    }
    return items;
  }
  // A Topic Test review renders one solution at a time. Never drive an
  // attempt, answer an input or press the test's submit/exit controls.
  const topicRoute=()=>/^\/practice\/(?:topicExam|topic-test)(?:\/(?:attempt|review|results?))?\/?$/i.test(location.pathname);
  let scanning=false,scanned=false,openedResult=false,revision=0;
  function gradedFrame(){
    const cards=[...document.querySelectorAll('.uns.mx-11.mt-5')].filter(visible);
    if(cards.length!==1)return;
    const card=cards[0],shell=card.parentElement;
    const h=card.firstElementChild?.innerText.match(/Question\s*(\d+)\s*\/\s*(\d+)/i);
    if(!h||card.querySelector('input:enabled,textarea:enabled,[role=radio]:not([aria-disabled=true])'))return;
    const current=Number(h[1]),size=Number(h[2]);
    if(size<2||size>30||current<1||current>size)return;
    const solution=[...card.querySelectorAll('.rounded-2xl,.solution,[data-feedback]')].find(el=>
      visible(el)&&/^(?:[✅❌✔✓✘]\uFE0F?\s*)?correct\s+(?:option|answer|choice)\s*[:\-]/i.test(el.innerText.trim()));
    if(!solution)return;
    const buttons=[...shell.querySelectorAll('button')].filter(el=>!card.contains(el)&&visible(el)&&/^\d+$/.test(el.innerText.trim()));
    if(buttons.length!==size||buttons.some((el,i)=>el.form||el.parentElement!==buttons[0].parentElement||+el.innerText!==i+1))return;
    if(!/\/review\/?$/i.test(location.pathname)&&!buttons.every(el=>/\bbg-(?:red|green|emerald)-\d+|\bbg-EB\b/.test(el.className)))return;
    return {current,size,card,buttons};
  }
  function openGradedResult(){
    if(openedResult||/\/review\/?$/i.test(location.pathname)||document.querySelector('.uns.mx-11.mt-5 input:enabled'))return;
    const actions=[...document.querySelectorAll('main button, [role=dialog] button')].filter(el=>
      visible(el)&&!el.disabled&&!el.form&&/^(?:review(?: test| exam| answers| solutions)?|view (?:solutions|answers|review))$/i.test(el.innerText.trim()));
    if(actions.length!==1)return;
    const area=actions[0].closest('[role=dialog],main');
    if(!area||area.querySelector('input:enabled,textarea:enabled')||
      !/\b(?:test (?:completed|submitted)|(?:your )?score\s*[:\d]|you scored|test results)/i.test(area.innerText))return;
    openedResult=true;
    actions[0].click();
  }
  async function collectReview(first){
    scanning=scanned=true;
    const token=revision,start=first.current,size=first.size,items=[];
    const scroll=[scrollX,scrollY];
    let interrupted=false;
    const stop=e=>{if(e.isTrusted)interrupted=true};
    const events=['pointerdown','keydown','wheel','touchstart'];
    for(const e of events)window.addEventListener(e,stop,{capture:true,passive:true});
    const active=()=>!interrupted&&revision===token&&enabled&&chrome.runtime?.id&&!document.hidden&&topicRoute();
    const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    async function select(index){
      if(!active())return;
      const current=gradedFrame();
      if(!current||current.size!==size)return;
      if(current.current!==index){
        const button=current.buttons[index-1];
        if(button.disabled)return;
        button.click();
      }
      // Allow both the question heading and the typeset solution to settle.
      let previous='';
      for(let n=0;n<24&&active();n++){
        await delay(n<3?45:90);
        if(!active())return;
        const frame=gradedFrame();
        if(frame?.current!==index||frame.size!==size)continue;
        const q=extract(frame.card);
        if(!q?.answer||!q.prompt||items.some(x=>x.prompt===q.prompt&&JSON.stringify(x.choices)===JSON.stringify(q.choices)))continue;
        const signature=JSON.stringify([q.prompt,q.choices,q.answer,q.explanation]);
        if(signature===previous&&(q.explanation||n>=7))return identify(q,frame.card);
        previous=signature;
      }
    }
    try{
      notice='Saving Topic Test…';display();
      for(let offset=0;offset<size&&active();offset++){
        const index=(start-1+offset)%size+1;
        const q=await select(index);
        if(!q)break;
        items.push(q);
      }
    }finally{
      if(active()){
        const frame=gradedFrame();
        if(frame?.size===size&&frame.current!==start){
          frame.buttons[start-1].click();
          if(active())window.scrollTo(...scroll);
        }
      }
      for(const e of events)window.removeEventListener(e,stop,true);
      scanning=false;
      if(revision!==token){schedule();return}
      if(enabled&&items.length){
        const result=await send('capture',{items,wholeReview:true});
        if(revision!==token||!enabled)return;
        if(result.error)captureError='Review save failed. Reopen the review to retry.';
        else{
          captureError='';
          notice='Topic Test · '+result.answers+'/'+size+' answers · '+result.solutions+' explanations';
          if(items.length<size)notice+=' · Reopen to retry';
          remembered=JSON.stringify([items[0]]);
        }
      }else if(enabled)notice='Review paused. Reopen to retry.';
      display();
    }
  }
  function inspect(){
    if(!enabled||!chrome.runtime?.id||document.hidden||(!topicRoute()&&!review()&&!videoPage()&&!topicAttempt()))return;
    if(scanning)return;
    if(topicRoute()&&!scanned){
      const frame=gradedFrame();
      if(frame){
        collectReview(frame).catch(()=>{captureError='Reopen the review to retry.';display()});
        return;
      }
      openGradedResult();
    }
    const items=topicAttempt()?topicDrafts():videoPage()?videoResults():findCards().map(card=>identify(extract(card),card)).filter(Boolean);
    for(const q of items)if(!q.source)identify(q);
    if(!items.length){remembered='';if(notice){notice='';display()}return;}
    const signature=JSON.stringify(items);
    if(signature===remembered)return;
    remembered=signature;
    const path=lastPath;
    const batches=[];
    for(let i=0;i<items.length;i+=60)batches.push(send('capture',{items:items.slice(i,i+60)}));
    Promise.all(batches).then(responses=>{
      if(lastPath!==path||!enabled)return;
      const res=responses.find(r=>r.error)||{};
      if(res.error){captureError='Save failed. Check local storage.';remembered=''}
      else{captureError='';notice=topicAttempt()?(exam()?exam()==='mock'?'Mock':'Sectional':'Topic Test')+' saved · '+items.length+' visible':videoPage()?'Practice question saved':'Review saved · '+items.length+' visible'}
      display();
    });
  }
  let videoPending=false;
  function schedule(delay=topicAttempt()?110:350){
    if(!task&&!document.hidden)task=setTimeout(()=>{task=null;videoPending=false;inspect()},delay);
  }
  const observer=new MutationObserver(changes=>{
    if(videoPage()){
      if(document.hidden||task&&videoPending)return;
      // Ignore time updates and player controls, including while a lesson is playing.
      if(changes.some(r=>r.target.closest?.('.bg-FA')||[...r.addedNodes].some(n=>
        n.nodeType===1&&(n.matches('.bg-FA')||n.querySelector('.bg-FA'))))){
        if(!task||!videoPending){clearTimeout(task);task=null;videoPending=true;schedule(16)}
      }
      return;
    }
    if(task||document.hidden||scanning)return;
    if(changes.some(r=>!r.target.closest?.('head,script,style,ab-study-buddy')))schedule();
  });
  let today='', selected='', selectedAt=0,selectedNode;
  function route(){
    if(!chrome.runtime?.id){observer.disconnect();clearInterval(tick);return}
    const path=location.pathname+location.search;
    const day=ABStats.dateKey().slice(6);
    if(day!==today){today=day;display()}
    if(path===lastPath)return;
    if(topicAttempt()&&path!==lastPath)send('clear-context');
    selected='';
    revision++;scanned=openedResult=false;
    lastPath=path;notice=remembered='';
    observer.disconnect();clearTimeout(task);task=null;
    if(enabled&&videoPage()){
      observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','disabled','checked']});
      inspect();
    }else if(enabled&&(review()||topicAttempt()||topicRoute())){
      observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-result','data-status','data-correct','disabled','checked','hidden','aria-hidden','class','style','open','inert']});
      schedule();
    }
    display();
  }
  document.addEventListener('click',e=>{
    if(!/^\/practice\/review\/?$/i.test(location.pathname))return;
    const btn=e.target.closest?.('button');
    if(!btn||btn.innerText.trim()!=='Review')return;
    const row=btn.closest('tr,[role=row],.border-b');
    const topic=read(row?.querySelector('p,td'));
    const level=parseLevel(row?.innerText.match(/level\s*(IV|I{1,3}|V|[1-5])\b/i)?.[1])||levelPills(row)||0;
    const heading=row?.parentElement?.firstElementChild;
    const reviewDay=heading!==row&&heading?.matches('p')?ABStats.reviewDay(heading.textContent):'';
    send('context',{topic,level,reviewDay});
  },true);
  // Flush before the website replaces the card. No tab or focus changes.
  function flushAttempt(){
    if(!scanning&&enabled&&(topicAttempt()||review())&&chrome.runtime?.id)inspect();
  }
  document.addEventListener('click',flushAttempt,true);

  // A grade can arrive while off screen. Retry when it scrolls into view.
  document.addEventListener('scroll',()=>{if(enabled&&videoPage())schedule()},{passive:true,capture:true});
  window.navigation?.addEventListener('currententrychange',()=>setTimeout(route,0));
  const tick=setInterval(route,1000);
  window.navigation?.addEventListener('currententrychange',route);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){route();if(enabled&&(review()||topicAttempt()||videoPage())){clearTimeout(task);task=null;schedule()}}});
  store.onChanged.addListener(c=>{
    if(c.abAuto||c.abPower){
      if(c.abAuto)auto=c.abAuto.newValue!==false;
      if(c.abPower)power=c.abPower.newValue!==false;
      enabled=auto&&power;lastPath='';route();
    }
    if(c.abRemoved)removed=c.abRemoved.newValue||{};
    if(c.abBook)book=c.abBook.newValue||{};
    if(c.abShowCount)show=c.abShowCount.newValue!==false;
    if(c.abRemoved||c.abBook||c.abShowCount||c.abAuto)display();
  });
  store.get({abPower:true,abRemoved:{},abBook:{},abShowCount:true,abAuto:true}).then(data=>{
    removed=data.abRemoved||{};book=data.abBook;power=data.abPower;auto=data.abAuto;enabled=power&&auto;show=data.abShowCount;lastPath='';route();display();
  });
  globalThis.attachNotebook=root=>{
    label=root.querySelector('#noteStatus');button=root.querySelector('#notebook');count=root.querySelector('#questionCount');check=root.querySelector('#showQs');
    summary=root.querySelector('#completedRows');
    openRow=focus=>openNotebook({focus});
    check.onchange=()=>store.set({abShowCount:check.checked});
    // Opening the notebook must not steal focus from a timed test.
    function openNotebook(data={}){
      const background=!!(exam()&&!examReview())||!/\/(?:review|results?|analysis)(?:\/|$)/i.test(location.pathname)
        &&/\/(?:topicExam|topic-test|attempt|exam|test|mock(?:s|Exam)?|sectional(?:s|Exam)?)(?:\/|$)/i.test(location.pathname);
      send('open',{...data,background}).then(res=>{
        if(res.error)notice='Could not open the notebook.';
        else if(background)notice='Notebook opened in a background tab.';
        display();
      });
    }
    let savedId='';
    button.onclick=()=>openNotebook({savedId});
    const saveButton=root.querySelector('#saveQ');

    document.addEventListener('selectionchange',()=>{
      const sel=getSelection();
      if(sel&&!sel.isCollapsed&&sel.anchorNode?.getRootNode()===document){selected=sel.toString().slice(0,8000);selectedAt=Date.now();selectedNode=sel.anchorNode.parentElement}
    });
    saveButton.onclick=async()=>{
      if(saveButton.disabled)return;
      saveButton.disabled=true;
      captureError='';
      try{
        const attempt=topicAttempt();
        let item=attempt?topicDrafts(true)[0]:null;
        if(!item){
          const draft=extractDraft();
          if(draft?.detected&&draft.prompt)item=identify(draft);
        }
        if(!item&&Date.now()-selectedAt<30000&&selected.trim()&&selectedNode?.isConnected&&
          overlap(selectedNode)&&selectedNode.textContent.includes(selected)){
          item=identify({prompt:selected.trim(),choices:[],status:'saved'});
        }
        if(!item){
          notice='No question detected. Highlight the question text and try again.';
          return;
        }
        notice='Saving…';display();
        const result=await send('save-visible',{item});
        if(result.savedId){
          savedId=result.savedId;
          notice='Saved to Notebook';
        }else notice=result.error||'Could not save this question. Try again.';
      }catch{
        notice='Could not save. Reload this page after the test.';
      }finally{
        selected='';saveButton.disabled=false;display();
      }
    };
    display();
  };
})();

