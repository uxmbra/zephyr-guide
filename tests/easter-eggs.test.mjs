// The hidden extras: the secret page and the codes around the guide. They must stay out of the way of everything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const dist=new URL('../dist/',import.meta.url);
const read=file=>fs.readFileSync(new URL(file,dist),'utf8');
const html=read('index.html'),spotter=read('easter-egg.js'),fx=read('easter-egg-fx.js'),page=read('easter-egg.html');

test('the guide listens for secrets without waiting on them or downloading their effects',()=>{
 assert.match(html,/<script type="module" src="easter-egg\.js"><\/script>\s*<\/body>/,'easter-egg.js loads last, after the guide');
 // The listener is saved for offline use on its own, so it must not need another file to start.
 assert.doesNotMatch(spotter,/^import\s/m,'easter-egg.js should have no static imports');
 assert.deepEqual([...spotter.matchAll(/\bimport\(\s*'([^']+)'\s*\)/g)].map(m=>m[1]),['./easter-egg-fx.js']);
 assert.doesNotMatch(html,/modulepreload" href="easter-egg/,'the effects are fetched only when a secret is found');
});
test('every secret that can be triggered is listed, and every listed one has an effect',async()=>{
 const {EGGS}=await import(new URL('easter-egg-list.js',dist));
 const ids=EGGS.map(e=>e.id);
 assert.equal(new Set(ids).size,ids.length,'each secret is listed once');
 for(const egg of EGGS)assert.ok(egg.icon&&egg.name&&egg.hint&&egg.found,egg.id+' needs an icon, name, hint and found line');
 const words=spotter.match(/const WORDS=\{[^}]*\}/)[0];
 const triggered=new Set([...spotter.matchAll(/play\('([a-z]+)'/g),...words.matchAll(/:'([a-z]+)'/g)].map(m=>m[1]));
 for(const id of triggered)assert.ok(ids.includes(id),id+' is triggered but not in EGGS');
 const effects=[...fx.slice(fx.indexOf('const EFFECTS'),fx.indexOf('\n};',fx.indexOf('const EFFECTS'))).matchAll(/^ {2}(?:async )?([a-z]+)\(/gm)].map(m=>m[1]);
 assert.deepEqual(effects.sort(),ids.filter(id=>id!=='logo').sort(),'every secret except the logo has an effect');
});
test('found secrets are remembered once each, and a broken saved list is ignored',async()=>{
 const store=new Map();
 globalThis.localStorage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,String(value))};
 try{
  const {foundEggs,recordEgg}=await import(new URL('easter-egg-list.js',dist));
  assert.deepEqual(foundEggs(),[]);
  assert.equal(recordEgg('cash'),true);
  assert.equal(recordEgg('cash'),false);
  assert.equal(recordEgg('wanted'),true);
  assert.deepEqual(foundEggs(),['cash','wanted']);
  store.set('zephyr-eggs','["cash","not-a-secret"]');
  assert.deepEqual(foundEggs(),['cash']);
  store.set('zephyr-eggs','{oops');
  assert.deepEqual(foundEggs(),[]);
 }finally{delete globalThis.localStorage;}
});
test('the secret page wears the visitor\'s theme and names only files that exist',()=>{
 assert.ok(page.indexOf('zephyr-theme')<page.indexOf('<link rel="stylesheet"'),'the saved theme is applied before the styles load');
 assert.ok(page.indexOf('href="theme.css"')<page.indexOf('href="easter-egg.css"'),'theme.css comes first');
 for(const [,url] of page.matchAll(/(?:href|src)="([^"#]+)"/g))if(!/^(?:[a-z]+:|\.\/$)/.test(url))assert.ok(fs.existsSync(new URL(url,dist)),url+' is missing from dist/');
 assert.match(page,/<meta name="robots" content="noindex">/);
 // Colours come from the theme, apart from the paper certificate and the police lights.
 const css=read('easter-egg.css').replace(/\/\*[\s\S]*?\*\//g,'').split('\n').filter(line=>!line.startsWith('.certificate')).join('\n');
 assert.equal(css.replace(/background:white!important/,'').match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/gi),null,'easter-egg.css names a colour outside the theme');
});
