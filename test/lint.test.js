// Design-system lint: colours live only in htet/src/theme.css (so a theme change is one file), and interview code stays within its page budget.
// Run: node --test test/lint.test.js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),files=[...fs.readdirSync(path.join(R,'htet/src')).filter(f=>/\.(js|css)$/.test(f)&&f!=='theme.css').map(f=>'htet/src/'+f),
 ...fs.readdirSync(path.join(R,'interview')).filter(f=>/\.(js|css)$/.test(f)).map(f=>'interview/'+f)];
test('no colour literals outside theme.css',()=>{
 for(const f of files){const s=fs.readFileSync(path.join(R,f),'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,'');
  const m=s.match(/(?<![\w&])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?![\w-]*\()|\b(?:rgb|hsl)a?\(\s*\d/);
  assert.equal(m&&m[0],null,`${f} has a colour literal: ${m&&m[0]}`)}
});
test('interview code and shared lesson renderers stay under 250 KB of page weight',()=>{
 const own=['merge','workspace','learn','questions','live','widgets'].map(n=>`interview/${n}.js`).concat('interview/styles.css',...['diagram','chart','notes'].map(n=>`htet/src/${n}.js`));
 const kb=own.reduce((t,f)=>t+fs.statSync(path.join(R,f)).size,0)/1024;assert.ok(kb<250,`${kb.toFixed(0)} KB`);
});
