const assert=require('node:assert/strict'), path=require('node:path'), {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{for(const name of ['mahjong-score','mahjong-fu']){
 const c=await b.newContext({offline:true,viewport:{width:390,height:845}}),p=await c.newPage(),network=[],errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});p.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.resolve(__dirname,'../offline',name+'.html')).href;
 await p.goto(url);
 if(name==='mahjong-score'){await p.waitForFunction(()=>document.querySelector('#total').textContent==='3,900点');await p.getByLabel('ツモ',{exact:true}).check();assert.equal(await p.locator('#total').textContent(),'4,000点');}
 else{await p.waitForFunction(()=>document.querySelector('#answer').textContent==='30符');await p.selectOption('#win','tsumo');assert.equal(await p.locator('#answer').textContent(),'20符');}
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await c.close();console.log(name+': opened file URL offline and recalculated without HTTP');}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
