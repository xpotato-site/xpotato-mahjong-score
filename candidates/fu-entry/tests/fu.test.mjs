import test from 'node:test';import assert from 'node:assert/strict';
import {tally,defaults as d} from '../src/fu.mjs';
const fixtures=[
 ['平和ツモ',{win:'tsumo'},20,20], ['平和ロン',{},30,30],
 ['七対子固定',{shape:'chiitoi',win:'tsumo'},25,25],
 ['鳴いた平和形',{groups:['c','s','s','s']},30,30],
 ['鳴いた平和形をツモ',{groups:['c','s','s','s'],win:'tsumo'},22,30],
 ['暗刻・雀頭・嵌張',{groups:['t8','s','s','s'],pair:'value',wait:'inside'},42,50],
 ['ロン牌は明刻だが門前ロン',{groups:['r4','s','s','s'],wait:'pair'},34,40],
 ['暗槓とツモ',{groups:['k32','s','s','s'],win:'tsumo'},54,60],
 ['明槓・暗刻・役牌・単騎',{groups:['o16','t4','s','s'],win:'tsumo',pair:'value',wait:'single'},46,50],
 ['連風は2符',{pair:'double',doubleFu:2},32,40],
 ['連風は4符',{pair:'double',doubleFu:4},34,40],
 ['ツモで完成した刻子は暗刻',{win:'tsumo',wait:'pair',groups:['t4','s','s','s']},26,30]
];
for(const [n,s,sum,fu] of fixtures)test(n,()=>{const a=tally({...d,...s});assert.equal(a.sum,sum);assert.equal(a.fu,fu);assert.equal(a.rows.reduce((n,[,v])=>n+v,0),sum);});
test('待ちと面子の矛盾で古い値を確定しない',()=>{for(const v of [{wait:'pair'},{wait:'pair',win:'tsumo'},{win:'tsumo',wait:'pair',groups:['r2','s','s','s']},{wait:'two',groups:['t4','k16','t4','o16']},{groups:['s','s','s','bad']},{groups:['r4','r2','s','s'],wait:'pair'}])assert.throws(()=>tally({...d,...v}));});
