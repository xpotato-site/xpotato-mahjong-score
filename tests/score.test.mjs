import {test} from 'node:test';
import assert from 'node:assert/strict';
import {score,DEFAULT,FUS} from '../dist/score.mjs';
const simple=[// fu, han, child ron, dealer ron, child paid on tsumo, dealer paid on tsumo
 [30,1,1000,1500,300,500],[30,2,2000,2900,500,1000],
 [30,3,3900,5800,1000,2000],[30,4,7700,11600,2000,3900],
 [40,1,1300,2000,400,700],[40,2,2600,3900,700,1300],[40,3,5200,7700,1300,2600],
 [50,3,6400,9600,1600,3200],[60,3,7700,11600,2000,3900],
 [70,3,8000,12000,2000,4000],[80,2,5200,7700,1300,2600],
 [90,1,2900,4400,800,1500],[100,1,3200,4800,800,1600],[110,2,7100,10600,1800,3600],
 [25,3,3200,4800,800,1600], [120,5,8000,12000,2000,4000]
];
for(const [fu,han,cr,dr,ct,dt] of simple)test(fu+'符'+han+'翻／親子・ツモロン',()=>{
 const rule={fu,han,kiriage:false};
 assert.equal(score(rule).total,cr);assert.equal(score({...rule,seat:'dealer'}).total,dr);
 assert.deepEqual(score({...rule,win:'tsumo'}).rows.map(x=>[x.count,x.per]),[[1,dt],[2,ct]]);
 assert.deepEqual(score({...rule,win:'tsumo',seat:'dealer'}).rows.map(x=>[x.count,x.per]),[[3,dt]]);
});
test('20符と25符の境界・110符1翻ロン',()=>{
 assert.deepEqual(score({fu:20,han:2,win:'tsumo'}).rows.map(x=>x.per),[700,400]);
 assert.equal(score({fu:25,han:2}).total,1600);assert.equal(score({fu:110,han:1}).total,3600);
 for(const [fu,han,win] of [[20,1,'tsumo'],[20,4,'ron'],[25,1,'ron'],[25,2,'tsumo'],[110,1,'tsumo']])assert.throws(()=>score({fu,han,win}));
});
test('切り上げは基本点1920の2通りのみ。30符3翻は切り上がらない',()=>{
 for(const [fu,han] of [[60,3],[30,4]])for(const [seat,expect] of [['child',8000],['dealer',12000]]){
  const s=score({fu,han,seat,kiriage:true});assert.equal(s.tier,'切り上げ満貫');assert.equal(s.total,expect);
 }
 assert.equal(score({fu:30,han:3,kiriage:true}).total,3900);
});
test('通常役の上限と役満・複合役満を区別',()=>{
 for(const [han,points] of [[5,8000],[6,12000],[7,12000],[8,16000],[10,16000],[11,24000],[12,24000],[13,24000]])assert.equal(score({han}).total,points);
 assert.equal(score({han:13,kazoe:true}).total,32000);assert.equal(score({han:13,kazoe:false,yakuman:2}).total,64000);
 assert.equal(score({yakuman:4,seat:'dealer',win:'tsumo'}).rows[0].per,64000);
});
test('供託は支払者に重ねず、受取に一度だけ加える',()=>{
 const ron=score({honba:2,sticks:3});assert.equal(ron.rows[0].per,4500);assert.equal(ron.total,7500);
 const t=score({win:'tsumo',honba:2,sticks:3});assert.deepEqual(t.rows.map(r=>r.per),[2200,1200]);assert.equal(t.total,7600);
});
test('不正・端数・空欄は数値として通さない',()=>{
 for(const inv of [{honba:NaN},{honba:0.1},{sticks:-1},{fu:22},{han:0},{han:14},{win:'foo'},{seat:'north'},{kiriage:1},{kazoe:'false'},{yakuman:5}])assert.throws(()=>score(inv));
});
test('全モードで点数保存と100点切上げ',()=>{
 let count=0;
 for(const fu of FUS)for(let han=1;han<=13;han++)for(const win of ['ron','tsumo'])for(const seat of ['child','dealer'])for(const kiriage of [true,false])for(const kazoe of [true,false]){
  let a;try{a=score({...DEFAULT,fu,han,win,seat,kiriage,kazoe,honba:1,sticks:2});}catch{continue;}count++;
  assert.equal(a.deposits,2000);assert.equal(a.total,a.rows.reduce((s,r)=>s+r.count*r.per,2000));for(const r of a.rows){assert.equal(r.rounded%100,0);assert.ok(r.rounded>=r.raw&&r.rounded<r.raw+100);}
 }
 assert.ok(count>1900);
});
