// The app's own scripts, for tests that check how something is written whichever file it lives in.
import fs from 'node:fs';
const dist=new URL('../dist/',import.meta.url);
// app.js first, then everything in app/.
export const appFiles=()=>['app.js',...fs.readdirSync(new URL('app/',dist)).filter(name=>name.endsWith('.js')).sort().map(name=>'app/'+name)];
export const readApp=file=>fs.readFileSync(new URL(file,dist),'utf8');
export const appSource=()=>appFiles().map(readApp).join('\n');
// The files a script names with a plain import, and those it only fetches when asked (import()).
export const importsOf=file=>{
  const text=readApp(file),resolve=target=>new URL(target,new URL(file,'file:///')).pathname.slice(1);
  return {
    now:[...text.matchAll(/^import\s(?:[^'";]*?\sfrom\s*)?'([^']+)';/gm)].map(m=>resolve(m[1])),
    later:[...text.matchAll(/\bimport\(\s*'([^']+)'\s*\)/g)].map(m=>resolve(m[1])),
  };
};
