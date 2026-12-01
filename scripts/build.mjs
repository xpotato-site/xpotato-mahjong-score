import {copyFileSync,existsSync,mkdirSync,readFileSync,readdirSync} from 'node:fs';
const src=new URL('../src/',import.meta.url),dist=new URL('../dist/',import.meta.url);
const originals = ['index.html', 'app.mjs', 'score.mjs', 'style.css'];
const sheetFiles = originals.filter(name => name !== 'score.mjs').map(name => 'quick-table/' + name);
const names = [...originals, ...sheetFiles];
const expected = new Set(names);
const checkOnly = process.argv.includes('--check');

function checkEntries(directory, prefix = '') {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory() && name === 'quick-table') {
      checkEntries(new URL(name + '/', dist), name + '/');
    } else if (!entry.isFile() || !expected.has(name)) {
      throw new Error('unexpected entry in dist: ' + name);
    }
  }
}

if (!existsSync(dist)) {
  if (checkOnly) throw new Error('dist is absent');
  mkdirSync(dist, { recursive: true });
}
checkEntries(dist);
if (!checkOnly) {
  mkdirSync(new URL('quick-table/', dist), { recursive: true });
  for (const name of names) copyFileSync(new URL(name, src), new URL(name, dist));
}
for(const name of names)if(!readFileSync(new URL(name,src)).equals(readFileSync(new URL(name,dist))))throw new Error(name+' differs: run node scripts/build.mjs');
console.log(names.length+' source and release files are byte-identical');
