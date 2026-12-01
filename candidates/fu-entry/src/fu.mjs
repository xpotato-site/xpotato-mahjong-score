export const melds=Object.freeze({
 s:['順子（門前）',0,false],c:['チー',0,true],
 t4:['暗刻・中張牌',4,false],t8:['暗刻・一九字牌',8,false],
 m2:['ポン・中張牌',2,true],m4:['ポン・一九字牌',4,true],
 r2:['ロンで完成した刻子・中張牌',2,false],r4:['ロンで完成した刻子・一九字牌',4,false],
 k16:['暗槓・中張牌',16,false],k32:['暗槓・一九字牌',32,false],
 o8:['明槓・中張牌',8,true],o16:['明槓・一九字牌',16,true]
});
export const pairs=Object.freeze({plain:'数牌・客風牌',value:'三元牌・場風牌・自風牌',double:'場風と自風が同じ風牌'});
export const waits=Object.freeze({two:'両面',inside:'嵌張（カンチャン）',edge:'辺張（ペンチャン）',single:'単騎',pair:'シャンポン'});
const validated=(obj,key)=>Object.hasOwn(obj,key);
export function tally(s){
 if(!['ron','tsumo'].includes(s.win))throw RangeError('和了方法を選んでください。');
 if(s.shape==='chiitoi')return {rows:[['七対子（固定）',25]],sum:25,fu:25,reason:'七対子は25符固定。門前ロン・ツモ・待ちの符を足しません。'};
 if(s.shape!=='regular'||!Array.isArray(s.groups)||s.groups.length!==4||s.groups.some(x=>!validated(melds,x)))throw RangeError('4つの面子を選んでください。');
 if(!validated(pairs,s.pair)||!validated(waits,s.wait)||![2,4].includes(s.doubleFu))throw RangeError('雀頭・待ち・連風牌の設定を確認してください。');
 const r=s.groups.filter(x=>x==='r2'||x==='r4').length;
 if(r>1||r&&(s.win!=='ron'||s.wait!=='pair'))throw RangeError('ロンで完成した刻子は、ロン・シャンポン待ちで1組だけ選びます。');
 if(s.wait==='pair'&&s.win==='ron'&&!r)throw RangeError('和了牌でできた面子を「ロンで完成した刻子」にしてください。');
 if(s.wait==='pair'&&s.win==='tsumo'&&!s.groups.some(x=>x==='t4'||x==='t8'))throw RangeError('ツモのシャンポン待ちは、完成した面子を暗刻にしてください。');
 if(['two','edge','inside'].includes(s.wait)&&!s.groups.includes('s'))throw RangeError('順子を完成させる待ちでは、鳴いていない順子が1組以上必要です。');
 const closed=s.groups.every(x=>!melds[x][2]), onlyRuns=s.groups.every(x=>['s','c'].includes(x));
 if(closed&&onlyRuns&&s.pair==='plain'&&s.wait==='two'&&s.win==='tsumo')return {rows:[['平和ツモ（固定）',20]],sum:20,fu:20,reason:'平和のツモは20符。ツモの2符は加えません。'};
 const rows=[['副底',20]],add=(name,n)=>{if(n)rows.push([name,n])};
 if(s.win==='ron'&&closed)add('門前ロン',10);
 s.groups.forEach((key,i)=>add('面子'+(i+1)+'：'+melds[key][0],melds[key][1]));
 add('雀頭',s.pair==='double'?s.doubleFu:s.pair==='value'?2:0);
 add(waits[s.wait]+'待ち', ['single','edge','inside'].includes(s.wait)?2:0);
 if(s.win==='tsumo')add('ツモ',2);
 if(s.win==='ron'&&rows.length===1&&!closed)add('鳴いた平和形のロン',10);
 const sum=rows.reduce((n,[,v])=>n+v,0),fu=Math.ceil(sum/10)*10;
 return {rows,sum,fu,reason:sum===fu?'10符単位なので、そのままです。':'合計'+sum+'符を10符単位に切り上げます。'};
}
export const defaults={shape:'regular',win:'ron',groups:['s','s','s','s'],pair:'plain',wait:'two',doubleFu:2};
