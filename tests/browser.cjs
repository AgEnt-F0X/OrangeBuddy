const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const dir=path.resolve(__dirname,'../extension');
(async()=>{
 const b=await chromium.launchPersistentContext('',{channel:'chromium',executablePath:process.env.CHROME_BIN,headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 try{

 const p=b.pages()[0];p.setDefaultTimeout(9000);

 const cdp=await b.newCDPSession(p);
 const settings=values=>w.evaluate(values=>chrome.storage.local.set(values),values);
 const get=()=>w.evaluate(async()=>({session:await chrome.storage.session.get(null),local:await chrome.storage.local.get(null)}));
 const domain='https://www.afterboards.in';
 await p.route(domain+'/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html class="dark"><style>body{background:#19191b;color:#fff}.bg-action{background:#80c5ff;color:#09263d}.bg-background{background:#171719}</style><main><button id="outside" onclick="this.textContent=1">Outside</button><button class="bg-action"><span class="rounded-ds-button bg-background">3</span> Test</button><div class="uns"><label><input type="radio" class="accent-red-400" name="option2" checked disabled> Wrong</label><label><input type="radio" class="accent-green-400" name="option1" checked disabled> Right</label></div></main></html>'}));
 const visit=async path=>{await p.goto(domain+path);await p.waitForSelector('ab-study-buddy',{state:'attached'});await p.waitForFunction(()=>document.documentElement.dataset.abColours==='on');};
 const check=async(fn)=>{for(let i=0;i<60;i++){if(await fn())return;await p.waitForTimeout(90)}throw Error(String(fn))};
 await visit('/learn/idioms/Pack%201/test');
 await visit('/learn/idioms/Pack%201/test');
 const w=b.serviceWorkers().find(w=>w.url().endsWith('/worker.js'))||await b.waitForEvent('serviceworker',{predicate:w=>w.url().endsWith('/worker.js'),timeout:35000});
 const root=async()=>{
   const {object}=await cdp.send('DOM.resolveNode',{backendNodeId:(await cdp.send('DOM.describeNode',{objectId:(await cdp.send('Runtime.evaluate',{expression:"document.querySelector('ab-study-buddy')"})).result.objectId,depth:1,pierce:true})).node.shadowRoots[0].backendNodeId});
   return object.objectId;
 };
 const buddy=async expression=>(await cdp.send('Runtime.callFunctionOn',{objectId:await root(),functionDeclaration:'function(){const $=s=>this.querySelector(s);return '+expression+'}',returnByValue:true})).result.value;
 const click=async selector=>{const pt=await buddy("(()=>{const e=$('"+selector+"');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");await p.mouse.click(...pt)};
 assert.equal(await p.locator('.bg-background').evaluate(x=>getComputedStyle(x).color),'rgb(245, 249, 255)');
 assert.deepEqual(await p.locator('label').evaluateAll(a=>a.map(x=>getComputedStyle(x).backgroundColor)),Array(2).fill('rgba(0, 0, 0, 0)'));
 assert.deepEqual(await p.locator('label input').evaluateAll(a=>a.map(x=>getComputedStyle(x).outlineColor)),['rgb(255, 121, 126)','rgb(80, 224, 164)']);
 await click('#toggle');await p.waitForTimeout(200);assert.equal(await buddy("$('section').hidden"),false);
 await p.click('#outside');assert.equal(await p.innerText('#outside'),'1');assert.equal(await buddy("$('section').hidden"),true);
 await settings({abDisplay:'orange',abTheme:'light'});await p.waitForFunction(()=>!document.documentElement.classList.contains('dark'));
 await check(async()=>await buddy("$('#short').offsetWidth")===0);
 await settings({abDisplay:'hover',abTheme:'dark'});await check(async()=>await buddy("$('.dock').dataset.mode")==='hover');
 await p.mouse.move(1240,685);await check(async()=>await buddy("$('#short').offsetWidth")>0);
 await settings({abDisplay:'hidden'});await check(async()=>await buddy("$('.wrap').hidden"));
 await settings({abDisplay:'always',abPower:false});await p.waitForFunction(()=>document.documentElement.dataset.abColours==='off');
 await settings({abPower:true});await check(async()=>!(await buddy("$('.wrap').hidden")));
 console.log('PASS outside click, native class switching, extension power, hover, hidden, orange only, selected tile, review colours');
 await visit('/daily-RC');
 await p.evaluate(()=>document.querySelector('main').innerHTML=['History','Culture','Economy','Politics','Business','Science'].map(t=>'<div><button><span class="rounded-full h-2 w-2"></span></button><span class="stay-light shrink-0 rounded-full" style="background-color:pink">'+t+'</span></div>').join(''));
 await p.waitForSelector('[data-ab-rc=pill]');
 const badges=()=>p.locator('[data-ab-rc=pill]').evaluateAll(a=>a.map(n=>getComputedStyle(n).backgroundColor));
 const orig=await badges();assert.equal(new Set(orig).size,6);
 assert.equal(await p.locator('[data-ab-rc=dot]').count(),6);
 await p.locator('[data-ab-rc=pill]').first().evaluate(n=>n.firstChild.data='Culture');
 await p.waitForTimeout(80);assert.equal((await badges())[0],orig[1]);
 await settings({paletteEnabled:false});await p.waitForFunction(()=>document.documentElement.dataset.abColours==='off');
 assert.deepEqual(await badges(),Array(6).fill('rgb(255, 192, 203)'));
 await settings({paletteEnabled:true});
 console.log('PASS RC topics, mobile dots, changing lists, restoring site colours');
 await settings({abAuto:false,abPin:{topic:'Geometry',level:4}});
 await visit('/practice/topicExam');
 const showQuestion=async html=>p.evaluate(html=>document.querySelector('main').innerHTML=html,html);
 const cards=async()=>Object.values((await get()).local.abBook||{});
 const notice=()=>buddy("$('#noteStatus').textContent");
 await showQuestion('<div class="uns mx-11 mt-5" data-topic="Algebra" data-level="2"><div class="mt-3 text-lg">Find the value of 3 + 4</div><div><button>6</button><button>7</button></div></div>');
 await click('#toggle');await p.waitForTimeout(250);
 const before=b.pages().length;
 await click('#saveQ');
 await check(async()=>await notice()==='Saved to Notebook');
 assert.equal(b.pages().length,before);
 const [q]=await cards();
 assert.equal(q.prompt,'Find the value of 3 + 4');assert.deepEqual(q.choices,['6','7']);
 assert.equal(q.topic,'Algebra');assert.equal(q.level,2);assert.equal(q.source,'topic');assert.equal(q.status,'saved');
 await click('#saveQ');await p.waitForTimeout(220);
 assert.equal((await cards()).length,1);assert.equal(b.pages().length,before);
 const tab=b.waitForEvent('page',{timeout:6000});await click('#notebook');const library=await tab;
 library.setDefaultTimeout(5000);
 await library.waitForSelector('#list article');
 assert.match(await library.innerText('#list'),/Find the value of 3/);
 assert.equal(await library.locator('dialog[open]').count(),0);
 await library.reload();await library.waitForSelector('#reset');await library.click('#reset');
 assert.match(await library.innerText('#list'),/Find the value of 3/);
 await p.bringToFront();
 await showQuestion('<article data-question><p class="question-text">Enter the smaller root</p><input type="number" value="789"></article>');
 await click('#saveQ');await check(async()=> (await cards()).length===2);
 assert.ok((await cards()).some(c=>c.prompt==='Enter the smaller root'));
 assert.ok(!JSON.stringify(await cards()).includes('"789"'));
 await check(async()=> (await library.innerText('#list')).includes('Enter the smaller root'));
 await showQuestion('<div>Loading…</div>');
 await click('#saveQ');await check(async()=>/No question/.test(await notice()));
 assert.equal(b.pages().length,before+1);assert.equal((await cards()).length,2);
 await settings({abAuto:true});
 await showQuestion('<article data-question><p class="question-text">Choose the larger integer</p><label><input type="radio">10</label><label><input type="radio">20</label></article>');
 await check(async()=> (await cards()).length===3);
 await click('#saveQ');await check(async()=>await notice()==='Saved to Notebook');
 assert.equal((await cards()).length,3);assert.equal(b.pages().length,before+1);
 // In an attempt a checked radio alone is not the answer key.
 const larger=()=>cards().then(rows=>rows.find(x=>x.prompt==='Choose the larger integer'));
 await p.locator('label input').first().check();
 await click('#saveQ');await p.waitForTimeout(200);
 assert.equal((await larger()).answer,'');
 const firstId=(await larger()).id;
 await p.evaluate(()=>{
   document.querySelectorAll('label input').forEach(el=>el.disabled=true);
   document.querySelector('article').insertAdjacentHTML('beforeend','<div class="solution"><p>❌ Correct Option: 2</p><p>Twenty is larger.</p></div>');
 });
 await check(async()=> (await larger()).answer==='Option 2 (B): 20');
 assert.equal((await larger()).id,firstId);assert.equal((await larger()).status,'wrong');
 assert.match((await larger()).explanation,/Twenty/);
 await visit('/practice/topicExam/review');
 await showQuestion('<div class="uns mx-11 mt-5" data-topic="Algebra"><div class="mt-3 text-lg">Find the value of 3+4</div><div><button disabled>7</button><button disabled>6</button></div><div class="solution"><strong>Correct option:</strong><div>A</div></div></div>');
 await check(async()=> (await cards()).find(t=>t.id===q.id)?.answer==='Option 1 (A): 7');
 assert.equal((await cards()).length,3);
 const savedCard=library.locator('article').filter({hasText:'Find the value'});
 await savedCard.getByText('Reveal answer').click({timeout:4000});
 assert.equal(await savedCard.locator('.answerValue').innerText(),'Option 1 (A): 7');
 assert.match(await savedCard.locator('[data-grade=correct]').innerText(),/7/);
 await p.bringToFront();
 await settings({abAuto:false});
 await showQuestion('<article data-question><p class="question-text">Enter the smaller root</p><div class="solution"><div>Correct Answer</div><div>−12</div></div></article>');
 await click('#toggle');await p.waitForTimeout(250);await click('#saveQ');
 await check(async()=> (await cards()).some(t=>t.prompt==='Enter the smaller root'&&t.answer==='−12'));
 assert.equal((await cards()).length,3);
 assert.equal(b.pages().length,before+1);
 await showQuestion('');await settings({abAuto:true});
 console.log('PASS visible keys, wrong selection, same-page grading, reordered choices, old cards, numeric answer, notebook reveal');
 await library.close();await showQuestion('');await settings({abBook:{},abPin:null});
 console.log('PASS direct save, no new tab, deduplication, pinned view, reload, live notebook, numeric, auto on/off, empty screen');
 // The completed Topic Test uses a numbered palette and one mounted card.
 await visit('/practice/topicExam');
 await p.evaluate(()=>{
   const main=document.querySelector('main');
   window.steps=[];
   window.draw=(n,review)=>{
     main.innerHTML='<div><div><div class="palette">'+[1,2,3,4,5].map(k=>'<button class="bg-red-200">'+k+'</button>').join('')+'</div><p>Algebra > Inequalities</p></div>'+
       '<div class="uns mx-11 mt-5"><div>Question '+n+'/5:</div><div class="mt-3 text-lg">Calculate '+n+' + 10</div>'+
       '<label><input type="radio" checked '+(review?'disabled':'')+'>0</label><label><input type="radio" '+(review?'disabled':'')+'>'+(n+10)+'</label>'+
       (review?'<div><div class="rounded-2xl"><div>❌ Correct Option: 2</div><div>Step '+n+' explanation</div></div><button>Report</button></div>':'')+'</div></div>';
     main.querySelectorAll('button').forEach(b=>b.onclick=()=>{
       window.steps.push(b.innerText);
       setTimeout(()=>window.draw(+b.innerText,review),18);
     });
   };
   window.draw(3,false);
 });
 await p.waitForTimeout(600);
 assert.deepEqual(await p.evaluate(()=>window.steps),[]);
 await p.evaluate(()=>{
   const main=document.querySelector('main');
   main.innerHTML='<h3>Test completed</h3><button>Review Test</button>';
   main.querySelector('button').onclick=()=>{history.pushState({},'','/practice/topicExam/review');window.draw(3,true)};
 });
 await check(async()=>/5\/5 answers · 5 explanations/.test(await notice()));
 await p.waitForTimeout(550);
 assert.deepEqual(await p.evaluate(()=>window.steps),['4','5','1','2','3']);
 assert.equal((await cards()).length,5);
 for(const item of await cards()){
   const n=+item.prompt.match(/Calculate (\d)/)[1];
   assert.equal(item.answer,'Option 2 (B): '+(10+n));
   assert.equal(item.explanation,'Step '+n+' explanation');
 }
 await settings({abAuto:false});await p.evaluate(()=>{window.steps=[];window.draw(1,true)});
 await p.waitForTimeout(500);assert.deepEqual(await p.evaluate(()=>window.steps),[]);
 await showQuestion('');await settings({abAuto:true,abBook:{}});
 console.log('PASS no navigation in active attempt, completion, 5 answer keys and explanations, original question restored, auto-save off');
 await visit('/practice/topicExam/review');
 await click('#toggle');await p.waitForTimeout(200);
 await buddy("$('.sessionLine input').value='Algebra'");
 await click('.sessionLine button');
 const clock=async()=>Object.entries((await get()).session).find(([k])=>k.startsWith('buddy-clock-'))?.[1];
 await check(async()=>(await clock())?.running);assert.equal((await clock()).questions,0);
 await p.evaluate(()=>document.querySelector('main').insertAdjacentHTML('beforeend','<article data-question data-result="correct" data-topic="Algebra"><p class="question-text">Find x given x+1=3</p></article>'));
 await check(async()=>(await clock()).questions===1);
 await check(async()=>(await clock()).totals.study>0);
 const start=(await clock()).started;
 await p.reload();await p.waitForSelector('ab-study-buddy',{state:'attached'});
 await check(async()=>await buddy("$('.sessionInfo').textContent.includes('Algebra')"));
 assert.equal((await clock()).started,start);
 await click('#toggle');await p.waitForTimeout(230);await click('.sessionLine button');
 await check(async()=>!(await clock()).running);
 const finished=await clock();assert.equal(finished.questions,1);
 await click('.sessionLine button');await check(async()=>(await clock()).running);
 assert.equal((await clock()).questions,0);
 const data=await get();assert.ok(Object.entries(data.local).some(([k,d])=>k.startsWith('study-')&&d.study>=finished.totals.study));
 const spare=await b.newPage();await p.close();
 await spare.waitForTimeout(500);assert.equal(await clock(),undefined);
 await spare.goto(w.url().replace('worker.js','review.html#settings'));
 await spare.waitForSelector('#sessionFilter');
 assert.equal(await spare.locator('#sessionFilter option').count(),3);
 await spare.selectOption('#sessionFilter',{index:2});
 assert.match(await spare.innerText('#sessionDetails'),/1 completed/);
 assert.equal(await spare.locator('article').count(),1);
 await spare.selectOption('#sessionFilter',{index:1});
 assert.equal(await spare.locator('article').count(),0);
 await spare.click('#reset');
 assert.equal(await spare.locator('article').count(),1);
 console.log('PASS saved sessions after tab close, question filtering, reset');
 console.log('PASS named session, timed credit, real capture, refresh, stop, reset, day totals, tab cleanup');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})

