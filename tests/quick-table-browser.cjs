const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'../dist');
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const srv=http.createServer(async(req,res)=>{
 try{const p=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+p+(p.endsWith('/')?'index.html':''));
  if(!f.startsWith(root+path.sep))throw Error();
  res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f));}
 catch{res.writeHead(404).end();}
});
const a4=(file)=>{
 const info=execFileSync('pdfinfo',[file],{encoding:'utf8'});
 assert.match(info,/^Pages:\s+1\s*$/m,info);
 const match=/^Page size:\s+([\d.]+) x ([\d.]+) pts/m.exec(info);
 assert.ok(match,info);
 assert.ok(Math.abs(Number(match[1])-595.276)<2 && Math.abs(Number(match[2])-841.89)<2,match[0]);
 const contents=execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'});
 const flat=contents.replace(/\s/g,'');
 for(const s of ['早見表','切り上げ満貫','数え役満','本場','供託','12,000','11,600','7700']){
  const compact=s.replace(',','');
  assert.ok(flat.replaceAll(',','').includes(compact),`Printed content missing: ${s}`);
 }
 assert.doesNotMatch(flat,/ブラウザの印刷設定|印刷する|計算機へ戻る/);
 return [Number(match[1]),Number(match[2])];
};
const key=(seat,win)=>seat+'-'+win;
(async()=>{
 const output=process.env.MAHJONG_PRINT_QA_OUT || await fs.mkdtemp(path.join(os.tmpdir(),'mahjong-print-qa-'));
 await fs.mkdir(output,{recursive:true});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const {DEFAULT,FUS,score}=await import('../dist/score.mjs');
 try{
  for(const width of [320,390,1200]){
   const context=await browser.newContext({viewport:{width,height:820},isMobile:width<500,hasTouch:width<500,locale:'ja-JP'});
   const page=await context.newPage();page.setDefaultTimeout(5800);
   const outside=[],errors=[],badHTTP=[];
   page.on('request',r=>{if(!r.url().startsWith(base+'/'))outside.push(r.url());});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))badHTTP.push(r.url());});
   await page.addInitScript(()=>{window.__printed=0;window.print=()=>{window.__printed+=1;};});
   await page.goto(base+'/');
   const calculator=page.getByRole('link',{name:/早見表/});
   assert.equal(await calculator.count(),1);
   assert.equal(await calculator.getAttribute('href'),'quick-table/index.html');
   await calculator.click();await page.waitForURL(base+'/quick-table/index.html');
   await page.evaluate(()=>document.fonts.ready);
   const settings=await page.locator('input[type=checkbox]').evaluateAll(es=>es.map(e=>[e.id,e.name,e.checked]));
   assert.deepEqual(settings.map(x=>x[2]),[DEFAULT.kiriage,DEFAULT.kazoe]);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   const snap=()=>page.locator('table').evaluateAll(tables=>tables.map(table=>{
    const parent=table.closest('section,figure,div');
    const cap=table.caption?.textContent||table.getAttribute('aria-label')||parent?.querySelector('h2,h3')?.textContent||'';
    return {caption:cap,rows:[...table.tBodies].flatMap(b=>[...b.rows].map(tr=>[...tr.cells].map(cell=>cell.textContent.trim())))};
   }));
   const nums=v=>Array.from(v.matchAll(/\d[\d,]*/g),x=>Number(x[0].replaceAll(',','')));
   const validate=async(kiriage,kazoe)=>{
    const tables=(await snap()).filter(t=>t.rows.length===FUS.length);
    assert.equal(tables.length,4,'four independent eleven-row tables');
    const done=new Set();
    for(const t of tables){
     const seat=t.caption.replace(/^\s+/,'').startsWith('親')?'dealer':t.caption.replace(/^\s+/,'').startsWith('子')?'child':null;
     const win=t.caption.includes('ツモ')?'tsumo':t.caption.includes('ロン')?'ron':null;
     assert.ok(seat&&win,t.caption);done.add(key(seat,win));
     for(const [i,row] of t.rows.entries()){
      assert.equal(row.length,5,t.caption+' '+i);
      assert.equal(nums(row[0])[0],FUS[i]);
      for(let n=1;n<=4;n++){
       let expected;
       try{expected=score({kiriage,kazoe,seat,win,fu:FUS[i],han:n,honba:0,sticks:0});}
       catch(err){assert.match(row[n],/^[—―–－-]+$/);continue;}
       const points=expected.rows.map(r=>r.per);
       if (seat==='child' && win==='tsumo') {
         assert.match(t.caption,/子1人／親1人/);
         points.reverse();
       }
       assert.deepEqual(nums(row[n]),points,t.caption+' '+FUS[i]+' '+n+' '+row[n]);
      }
     }
    }
    assert.equal(done.size,4);
   };
   const topChildRon=page.locator('#limits tbody tr[data-han="13"] td[data-seat="child"][data-win="ron"]');
   assert.equal(await topChildRon.innerText(),'24,000');
   assert.match(await page.locator('#limits tbody tr[data-han="13"] th').innerText(),/三倍満/);
   const comparison=page.locator('#kiriage-comparison tbody tr');
   assert.equal(await comparison.count(),4);
   for (const [fu,han] of [[30,4],[60,3]]) for (const [rule,value] of [[true,'12,000'],[false,'11,600']]) {
     const row=page.locator(`#kiriage-comparison tbody tr[data-fu="${fu}"][data-han="${han}"][data-kiriage="${rule}"]`);
     assert.equal(await row.locator('td[data-seat="dealer"][data-win="ron"]').innerText(),value);
   }
   await validate(true,false);
   const lookup='#child-ron tr[data-fu="30"] td[data-han="4"]';
   const first=await page.locator(lookup).boundingBox();
   assert.ok(first?.y>=0 && first.y+first.height<=820,'default child Ron remains visible without a click');
   assert.equal(await page.evaluate(()=>window.scrollY),0);
   assert.equal(await page.locator(lookup).textContent(),'8,000');
   assert.ok(await page.locator('#settings').evaluate(e=>!e.open),'rules initially collapsed');
   const nav=page.locator('.table-index');
   assert.equal(await nav.locator('a').count(),4);
   for(const [table,amount] of [['child-ron','8,000'],['child-tsumo','2,000/4,000'],['dealer-ron','12,000'],['dealer-tsumo','4,000']]){
    await page.evaluate(()=>window.scrollTo(0,0));
    const link=nav.locator('a[href="#'+table+'"]');
    assert.ok((await link.boundingBox()).height>=44);
    await link.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(id=>document.activeElement===document.getElementById(id).caption,table);
    const visible=await page.locator('#'+table+' tr[data-fu="30"] td[data-han="4"]').boundingBox();
    assert.ok(visible.y>=0 && visible.y+visible.height<=820,table);
    assert.equal(await page.locator('#'+table+' tr[data-fu="30"] td[data-han="4"]').textContent(),amount);
   }
   await page.evaluate(()=>window.scrollTo(0,0));
   const fixedHeading=page.locator('#child-ron thead th').first();
   await page.locator('#child-ron tbody tr').nth(5).evaluate(row=>{
     window.scrollTo(0,row.getBoundingClientRect().top+window.scrollY);
   });
   assert.ok(Math.abs((await fixedHeading.boundingBox()).y)<2,'screen heading follows the table scroll');
   await page.evaluate(()=>window.scrollTo(0,0));
   const a=page.locator('input[type=checkbox]').nth(0), b=page.locator('input[type=checkbox]').nth(1);
   await page.locator('#settings summary').click();
   await a.uncheck(); await b.check();
   await validate(false,true);
   assert.equal(await topChildRon.innerText(),'32,000');
   assert.match(await page.locator('#limits tbody tr[data-han="13"] th').innerText(),/数え役満/);
   assert.match(await page.locator('#screen-rules').innerText(),/切り上げ満貫 OFF\s+数え役満 ON/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await page.getByRole('button',{name:/印刷/}).click();
   assert.equal(await page.evaluate(()=>window.__printed),1);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   // Screen view should keep table row headers legible; switching print settings must not affect calculator.
   const calculatorTab=await context.newPage();await calculatorTab.goto(base+'/');
   assert.ok(await calculatorTab.locator('#form input[name=kiriage]').isChecked());
   assert.equal(await calculatorTab.locator('#form input[name=kazoe]').isChecked(),false);
   await calculatorTab.close();
   if(width!==390){await a.check();await b.uncheck();}
   await page.screenshot({path:path.join(output,`screen-${width}.png`)});
   await page.emulateMedia({media:'print'});
   assert.ok(await page.getByRole('button',{name:/印刷/}).isHidden());
   const file=path.join(output,`sheet-${width}.pdf`);
   await page.pdf({path:file,preferCSSPageSize:true,printBackground:false,displayHeaderFooter:false,scale:1});
   const size=a4(file);
   const actualRules=execFileSync('pdftotext',['-raw',file,'-'],{encoding:'utf8'}).replace(/\s/g,'');
   assert.ok(actualRules.includes(width===390?'切り上げ満貫OFF数え役満ON':'切り上げ満貫ON数え役満OFF'));
   assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);assert.deepEqual(badHTTP,[]);
   console.log(width+`px: unchanged calculator settings, all 4×11×4 cells match fixed core, two rules, fixed screen headings, print invocation and A4 one page (${size.join(' × ')} pt)`);
   await context.close();
  }
   console.log('Print artifacts: '+output);
 }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);srv.close();process.exitCode=1;});
