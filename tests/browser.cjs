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

