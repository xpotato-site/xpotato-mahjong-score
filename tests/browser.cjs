const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=path.resolve(__dirname,'../dist');const srv=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const files={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/score.mjs':'score.mjs','/style.css':'style.css'};
 if(!files[pathname]){res.writeHead(404);res.end();return;}
 const name=files[pathname];res.setHeader('Content-Type',name.endsWith('mjs')?'text/javascript':name.endsWith('css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(dir,name)));
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 for(const width of [320,390,1200]){
  const ctx=await browser.newContext({viewport:{width,height:860},hasTouch:width<650});
  const page=await ctx.newPage();const bad=[],errors=[];
  page.on('request',r=>{if(!r.url().startsWith(base))bad.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForSelector('#total:not(:empty)');assert.equal(await page.locator('#total').textContent(),'3,900点');
  const geom=()=>page.locator('#honba,#sticks,#han,#fu,#settings,#resultTitle').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}));const before=await geom();
  await page.locator('#honba').fill('99');await page.locator('#sticks').fill('99');assert.equal(await page.locator('#total').textContent(),'132,600点');
  assert.deepEqual(await geom(),before);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.locator('#honba').fill('2');await page.locator('#sticks').fill('3');await page.getByLabel('ツモ',{exact:true}).check();
  assert.equal(await page.locator('#total').textContent(),'7,600点');assert.deepEqual(await page.locator('#payers dd').allTextContents(),['2,200点','1,200点']);
  await page.locator('#honba').fill('');assert.equal(await page.locator('#total').textContent(),'—');assert.match(await page.locator('#invalid').textContent(),/本場/);
  await page.locator('#honba').fill('0');await page.locator('#sticks').fill('0');await page.locator('#fu').selectOption('25');await page.locator('#han').selectOption('2');
  assert.match(await page.locator('#invalid').textContent(),/七対子/);
  await page.getByLabel('ロン',{exact:true}).check();assert.equal(await page.locator('#total').textContent(),'1,600点');
  await page.locator('#fu').selectOption('30');await page.locator('#han').selectOption('4');assert.equal(await page.locator('#total').textContent(),'8,000点');
  await page.getByText('卓のルール',{exact:true}).click();await page.getByLabel('切り上げ満貫',{exact:true}).uncheck();assert.equal(await page.locator('#total').textContent(),'7,700点');
  await page.locator('#han').selectOption('13');assert.equal(await page.locator('#fu').isDisabled(),true);assert.equal(await page.locator('#total').textContent(),'24,000点');
  await page.getByLabel('13翻以上を数え役満にする').check();assert.equal(await page.locator('#total').textContent(),'32,000点');
  await page.locator('#han').selectOption('y2');await page.getByLabel('親',{exact:true}).check();await page.getByLabel('ツモ',{exact:true}).check();assert.deepEqual(await page.locator('#payers dd').allTextContents(),['32,000点']);
  await page.locator('#han').selectOption('3');await page.getByLabel('子',{exact:true}).check();await page.getByText('同じ符の早見表',{exact:true}).click();assert.equal(await page.locator('#compareRows div:visible').count(),4);
  await page.getByText('計算の内訳',{exact:true}).click();assert.match(await page.locator('#work').textContent(),/100点単位/);
  if(width<650){await page.getByText('支払いを見る',{exact:true}).click();assert.ok(page.url().endsWith('#resultTitle'));}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.locator('#fu').focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'honba');
  const color=await page.evaluate(()=>{document.body.style.setProperty('--bt-accent','rgb(62, 81, 44)');return getComputedStyle(document.querySelector('#total')).color});assert.equal(color,'rgb(62, 81, 44)');
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  console.log(width+'px: payment flow, invalid recovery, rule variants, controls do not shift, comparison, keyboard, host tokens and local-only load passed');await ctx.close();
 }
}finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);srv.close();process.exitCode=1;});
