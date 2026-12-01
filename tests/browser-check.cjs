const fs=require('node:fs'), {spawn}=require('node:child_process'), http=require('node:http'), path=require('node:path'), os=require('node:os'), assert=require('node:assert/strict');
const port=18732, appPort=18733, root=path.resolve(__dirname,'../web');
const server=http.createServer((req,res)=>{
 const m={'/':['index.html','text/html'],'/style.css':['style.css','text/css'],'/calc.js':['calc.js','text/javascript'],'/app.js':['app.js','text/javascript']}[req.url];
 if(!m){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',m[1]+'; charset=UTF-8');res.end(fs.readFileSync(path.join(root,m[0])));
});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'yo-gano-browser-'));
const chrome=spawn(process.env.CHROME || 'chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--disable-gpu','--user-data-dir='+profile,'--remote-debugging-port='+port,'about:blank'],{stdio:'ignore'});
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
let ws;
(async()=>{
 await new Promise(ok=>server.listen(appPort,'127.0.0.1',ok));
 let target;
 for(let tries=0;tries<100&&!target;tries++){
  try{target=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page');}catch{}
  if(!target)await pause(50);
 }
 assert(target,'Chromium not available');
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail;});
 let seq=0;const waiters=new Map();const errors=[];
 ws.onmessage=({data})=>{
  const msg=JSON.parse(data);
  if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);
  const complete=waiters.get(msg.id);
  if(complete){waiters.delete(msg.id);complete(msg);}
 };
 const send=(method,params={})=>new Promise((ok,fail)=>{
  const id=++seq;
  waiters.set(id,m=>m.error?fail(Error(JSON.stringify(m.error))):ok(m.result));
  ws.send(JSON.stringify({id,method,params}));
 });
 const ev=async expression=>{
  const shot=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(shot.exceptionDetails)throw Error(shot.exceptionDetails.exception.description);
  return shot.result.value;
 };
 const txt=id=>ev('document.getElementById('+JSON.stringify(id)+').textContent');
 const click=sel=>ev('document.querySelector('+JSON.stringify(sel)+').click()');
 const visible=id=>ev('!!document.getElementById('+JSON.stringify(id)+').getClientRects().length');
 const input=(id,value)=>ev(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const wait=async()=>{
  for(let i=0;i<100;i++){
    try{if(await ev("document.readyState==='complete' && typeof window.YoGanoCalc==='object' && !!document.getElementById('profit')"))return;}catch{}
    await pause(50);
  }
  throw Error('Timed out loading app');
 };
 await send('Runtime.enable'); await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:393,height:820,deviceScaleFactor:1,mobile:true});
 await send('Page.navigate',{url:'http://127.0.0.1:'+appPort+'/'});
 await wait();
 assert.equal(await txt('profit'),'—');
 await ev("document.getElementById('charge').focus()");
 await send('Input.insertText',{text:'100.000'});
 assert.equal(await txt('profit'),'$100.000');
 await click('#add');assert.equal(await visible('editor'),true);
 await click('#vat-choice');assert.equal(await visible('vat-help'),true);assert.equal(await visible('manual'),false);
 await click('#commit');
 assert.equal(await txt('gross'),'$100.000');assert.equal(await txt('iva-amount'),'$19.000');assert.equal(await txt('profit'),'$81.000');
 await click('#add');
 assert.equal(await ev("document.querySelector('#vat-choice').disabled"),true);
 await click('[data-name="Traslado"]');await input('amount','12.00');await click('#commit');
 assert.match(await txt('error'),/válido/);
 await input('amount','5.000');await click('#commit');
 assert.equal(await txt('profit'),'$76.000');assert.equal(await txt('deductions'),'$24.000');
 await click('[aria-label="Editar Traslado"]');await input('amount','8.000');await click('#commit');
 assert.equal(await txt('profit'),'$73.000');
 await click('#add');await input('name','Gasto descartado');await input('amount','999');await click('#cancel');
 assert.equal(await txt('count'),'2');
 await send('Page.reload');await pause(400);await wait();
 assert.equal(await txt('profit'),'$73.000');assert.equal(await txt('count'),'2');
 for(const width of [320,360,393,480,820]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:true});
  assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'),true,'overflow at '+width);
 }
 await send('Emulation.setDeviceMetricsOverride',{width:393,height:820,deviceScaleFactor:1,mobile:true});
 const {data}=await send('Page.captureScreenshot',{format:'png'});
 fs.mkdirSync('build',{recursive:true});fs.writeFileSync('build/yo-gano-preview.png',Buffer.from(data,'base64'));
 await click('[aria-label="Quitar IVA 19%"]');assert.equal(await txt('profit'),'$92.000');
 await input('charge','7.000');assert.equal(await txt('profit'),'−$1.000');assert.match(await txt('profit-label'),/pérdida/);
 await input('charge','8.000');assert.equal(await txt('profit'),'$0');
 await input('charge','abc');assert.equal(await txt('profit'),'—');assert.match(await txt('charge-note'),/válido/);
 assert.deepEqual(errors,[]);
 console.log('OK: cobro inalterado, IVA, sugerencias, editar, quitar, cancelar, recarga, cinco anchos, pérdida, cero y validación.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{ws?.close();chrome.kill();server.close();});
