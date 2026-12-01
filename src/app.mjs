import {DEFAULT,FUS,score} from './score.mjs';
const el=id=>document.getElementById(id), f=el('form'), h=el('han'), u=el('fu');
const opt=(target,value,label)=>target.add(new Option(label,value));
for(let i=1;i<=13;i++)opt(h,i,i===13?'13翻以上':i+'翻');
for(let i=1;i<=4;i++)opt(h,'y'+i,['','役満','二倍役満','三倍役満','四倍役満'][i]);
for(const n of FUS)opt(u,n,n===25?'25符（七対子）':n+'符');
h.value=String(DEFAULT.han);u.value=String(DEFAULT.fu);
const num=n=>new Intl.NumberFormat('ja-JP').format(n), pts=n=>num(n)+'点';
const node=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;return e;};
function render(){
 const d=new FormData(f), special=h.value.startsWith('y'), han=special?0:Number(h.value), yakuman=special?Number(h.value.slice(1)):0;
 u.disabled=special||han>=5;
 const info={win:d.get('win'),seat:d.get('seat'),han,fu:Number(u.value),honba:el('honba').valueAsNumber,sticks:el('sticks').valueAsNumber,kiriage:d.has('kiriage'),kazoe:d.has('kazoe'),yakuman};
 const comparison=el('comparison'), compareRows=el('compareRows');
 comparison.hidden=u.disabled;compareRows.replaceChildren();
 if(!u.disabled){
   el('compareCaption').textContent=info.fu+'符・本場と供託を除く支払い';
   for(let n=1;n<=4;n++){
     let summary='成立しません';
     try{const alt=score({...info,han:n,honba:0,sticks:0});summary=alt.rows.map(r=>r.payer+' '+pts(r.per)+(r.count>1?'ずつ':'')).join(' ／ ');}catch{}
     const line=node('div','');line.className='compare-row';line.append(node('dt',n+'翻'),node('dd',summary));compareRows.append(line);
   }
 }
 const status=el('invalid'), payers=el('payers'), work=el('work');
 el('condition').textContent=[info.seat==='dealer'?'親':'子',info.win==='tsumo'?'ツモ':'ロン',h.selectedOptions[0].textContent,...(u.disabled?[]:[info.fu+'符'])].join('・');
 payers.replaceChildren();work.replaceChildren();el('total').textContent='—';el('breakdown').textContent='';status.hidden=true;el('math').hidden=true;
 try{
  const s=score(info);
  for(const r of s.rows){
   const row=node('div','');row.className='payment';row.append(node('dt',r.payer+(r.count>1?'（'+r.count+'人・各）':'')),node('dd',pts(r.per)));payers.append(row);
  }
  el('total').textContent=pts(s.total);
  el('breakdown').textContent='他家から '+pts(s.payments)+' ＋ 供託 '+pts(s.deposits);
  work.append(node('p',s.formula+' ＝ '+num(s.base)+(s.tier?'':'（基本点）')));
  for(const r of s.rows)work.append(node('p',r.payer+'：'+num(s.base)+' × '+r.multiple+' → '+pts(r.rounded)+' ＋ 本場 '+pts(r.extra)+' ＝ '+pts(r.per)));
  work.append(node('p','各人の支払いは100点単位で切り上げ。本場は1本につきロン300点、ツモは各100点。'));
  if(s.tier)el('condition').textContent+='　'+s.tier;
  el('math').hidden=false;
 }catch(e){status.textContent=e.message;status.hidden=false;}
}
f.addEventListener('input',render);f.addEventListener('submit',ev=>ev.preventDefault()); render();
