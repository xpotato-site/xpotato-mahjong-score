import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const root=new URL('../',import.meta.url),out=new URL('offline/',root);
mkdirSync(out,{recursive:true});
for(const [name,source,modules] of [['mahjong-score','src/',['score.mjs','app.mjs']],['mahjong-fu','candidates/fu-entry/src/',['score.mjs','fu.mjs','app.mjs']]]){
 const base=new URL(source,root), get=file=>readFileSync(new URL(file,base),'utf8');
 const js=modules.map(file=>get(file).replace(/^import [^\n]+from ['"][^'"]+['"];\s*/gm,'').replace(/^export (?=(const|function) )/gm,'')).join('\n;\n');
 if(/(^|\n)\s*import\s+(?!\()|\bimport\(/.test(js)||/<\/script/i.test(js))throw Error('A new module dependency or closing script tag needs review.');
 const css=get('style.css');if(/<\/style/i.test(css))throw Error('Closing style tag needs review.');
 const template=get('index.html');
 const page=name==='mahjong-score' ? template.replace(/<a data-quick-table-link href="[^"]+">[^<]*<\/a>/,'') : template;
 const html=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace('<a href="../" class="home">Xpotato</a>','<span class="home">Xpotato</span>').replace('<script type="module" src="app.mjs"></script>','<script type="module">'+js+'</script>').replace('<meta name="viewport"', '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'"><meta name="viewport"');
 writeFileSync(new URL(name+'.html',out),html);
 console.log(name+'.html: '+Buffer.byteLength(html)+' bytes');
}
