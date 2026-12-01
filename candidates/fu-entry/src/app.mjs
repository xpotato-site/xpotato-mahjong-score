import {melds,pairs,waits,tally} from './fu.mjs';
import {score} from './score.mjs';
const get=id=>document.getElementById(id),node=(tag,txt)=>{let e=document.createElement(tag);e.textContent=txt;return e;};
const fill=(s,values)=>Object.entries(values).forEach(([k,v])=>s.add(new Option(Array.isArray(v)?v[0]:v,k)));
for(let i=0;i<4;i++){const label=node('label','面子'+(i+1)),sel=node('select','');sel.id='group'+i;fill(sel,melds);label.append(sel);get('groups').append(label);}
fill(get('pair'),pairs);fill(get('wait'),waits);
for(let i=1;i<=13;i++)get('han').add(new Option(i===13?'13翻以上':i+'翻',i));
let fu=0;
function pay(){let msg='';const h=get('han').value;if(fu&&h){try{const s=score({fu,han:Number(h),win:get('win').value,seat:get('seat').value});msg=s.rows.map(r=>r.payer+' '+r.per.toLocaleString('ja-JP')+'点'+(r.count>1?'ずつ':'')).join(' ／ ');}catch(e){msg=e.message;}}get('point').textContent=msg;}
get('han').addEventListener('input',pay);get('seat').addEventListener('input',pay);
function draw(){fu=0;get('toScore').hidden=true;const regular=get('shape').value==='regular';get('normal').hidden=!regular;
get('lines').replaceChildren();get('why').textContent='';get('err').textContent='';get('answer').textContent='—';
try{const a=tally({shape:get('shape').value,win:get('win').value,groups:[0,1,2,3].map(i=>get('group'+i).value),pair:get('pair').value,wait:get('wait').value,doubleFu:Number(get('dou').value)});
fu=a.fu;get('toScore').hidden=false;get('answer').textContent=a.fu+'符';for(const [l,n] of a.rows){const row=node('div','');row.className='line';row.append(node('dt',l),node('dd',n+'符'));get('lines').append(row);}get('why').textContent=a.reason;
}catch(e){get('err').textContent=e.message;}pay();}
get('form').addEventListener('input',draw);draw();
