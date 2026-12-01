/** Four-player riichi. Enter han excluding the two base han; no automatic hand interpretation. */
export const FUS = Object.freeze([20,25,30,40,50,60,70,80,90,100,110]);
export const DEFAULT = Object.freeze({win:'ron',seat:'child',fu:30,han:3,honba:0,sticks:0,kiriage:true,kazoe:false,yakuman:0});
const ceil100=n=>Math.ceil(n/100)*100;
function whole(n,min,max,name){if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(name+'の数値を確認してください。');}
export function score(input){
  const s={...DEFAULT,...input};
  if(!['ron','tsumo'].includes(s.win)||!['child','dealer'].includes(s.seat))throw new RangeError('親・子と和了方法を確認してください。');
  if(typeof s.kiriage!=='boolean'||typeof s.kazoe!=='boolean')throw new TypeError('採用ルールを確認してください。');
  whole(s.honba,0,99,'本場');whole(s.sticks,0,99,'供託');whole(s.yakuman,0,4,'役満の倍数');
  let tier='',base,formula;
  if(s.yakuman){base=8000*s.yakuman;tier=['','役満','二倍役満','三倍役満','四倍役満'][s.yakuman];formula=tier+'の基本点';}
  else{
    whole(s.han,1,13,'翻数');
    if(s.han<=4){
      if(!FUS.includes(s.fu))throw new RangeError('符を選んでください。');
      if(s.fu===20&&(s.win!=='tsumo'||s.han===1))throw new RangeError('20符は平和のツモ。ツモ・2翻以上を選んでください。');
      if(s.fu===25&&(s.han<2||(s.win==='tsumo'&&s.han<3)))throw new RangeError('25符は七対子。ロンは2翻、ツモは3翻以上です。');
      if(s.fu===110&&s.win==='tsumo'&&s.han===1)throw new RangeError('110符のツモは2翻以上です。');
      let raw=s.fu*(2**(s.han+2));
      if(s.kiriage&&raw===1920){tier='切り上げ満貫';base=2000;formula='基本点 1,920 → 切り上げ満貫';}
      else if(raw>=2000){tier='満貫';base=2000;formula='基本点が2,000以上のため満貫';}
      else {base=raw;formula=s.fu+' × 2^('+s.han+' + 2)';}
    }else{
      [tier,base]=s.han===5?['満貫',2000]:s.han<=7?['跳満',3000]:s.han<=10?['倍満',4000]:s.han<=12||!s.kazoe?['三倍満',6000]:['数え役満',8000];
      formula=tier+'の基本点';
    }
  }
  const rows=[];
  const add=(payer,count,multiple)=>{const raw=base*multiple,rounded=ceil100(raw),extra=s.honba*(s.win==='tsumo'?100:300);rows.push({payer,count,multiple,raw,rounded,extra,per:rounded+extra});};
  if(s.win==='ron')add('放銃者',1,s.seat==='dealer'?6:4);
  else if(s.seat==='dealer')add('子',3,2);
  else{add('親',1,2);add('子',2,1);}
  const payments=rows.reduce((sum,r)=>sum+r.count*r.per,0), deposits=s.sticks*1000;
  return {base,tier,formula,rows,payments,deposits,total:payments+deposits};
}
