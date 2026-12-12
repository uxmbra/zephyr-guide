import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {stamp,stampFor} from '../scripts/stamp.mjs';
import {appFiles,importsOf} from './app-source.mjs';
const dist=new URL('../dist/',import.meta.url);
const read=file=>fs.readFileSync(new URL(file,dist),'utf8');
const html=read('index.html');
const scripts=fs.readdirSync(dist).filter(name=>name.endsWith('.js'));
// Every script the guide runs: the ones beside the page and the parts of the main script in app/.
const code=[...scripts.filter(name=>name!=='sw.js'),...appFiles().filter(name=>name.startsWith('app/'))];
// A throwaway copy of the scripts, stylesheets and pages, to stamp the way the publish step does.
function copyOfSite(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zephyr-stamp-'));
 fs.mkdirSync(path.join(dir,'app'));fs.mkdirSync(path.join(dir,'map'));
 for(const name of fs.readdirSync(dist).filter(name=>/\.(?:js|css|html)$/.test(name)))fs.copyFileSync(new URL(name,dist),path.join(dir,name));
 for(const name of fs.readdirSync(new URL('app/',dist)))fs.copyFileSync(new URL('app/'+name,dist),path.join(dir,'app',name));
 fs.writeFileSync(path.join(dir,'map','leaflet-1.9.4.js'),'// stand-in for the map library');
 return dir;
}
const stampsIn=text=>[...text.matchAll(/\?v=([\w-]*)/g)].map(m=>m[1]);
test('no version numbers are written by hand: the files in the repository name each other plainly',()=>{
 // The publish step adds the stamps (scripts/stamp.mjs). A number typed here would be one more thing to forget to change.
 for(const name of ['index.html','404.html',...code,'theme.css','business.css'])assert.doesNotMatch(read(name),/\.(?:js|css)\?v=/,name+' should not carry a ?v= version');
});
test('publishing stamps every script and stylesheet with one version, everywhere it is named',()=>{
 const dir=copyOfSite();
 try{
  const {version,changed}=stamp(dir),after=name=>fs.readFileSync(path.join(dir,name),'utf8');
  assert.match(version,/^[0-9a-f]{10}$/);
  // Each page names every local script and stylesheet with the stamp.
  const page=after('index.html');
  for(const [,url] of page.matchAll(/<(?:link|script)[^>]*?(?:href|src)="([^"]+\.(?:js|css)[^"]*)"/g))assert.ok(url.endsWith('?v='+version),url+' is not stamped');
  for(const name of ['theme.css','business.css','app.js','core.js','business.js','app/state.js','app/router.js'])assert.ok(page.includes(`"${name}?v=${version}"`),name);
  // Each script names every other script with the same stamp, whether it loads it straight away or later.
  for(const name of code){
   const text=after(name),plain=read(name),wanted=importsOf(name);
   assert.equal(stampsIn(text).length,wanted.now.length+wanted.later.length,name+' should have one stamp for each script it names');
   for(const found of stampsIn(text))assert.equal(found,version,name);
   assert.equal(text.replaceAll('?v='+version,''),plain,name+' should be changed in no other way');
  }
  assert.match(after('app.js'),new RegExp(`import\\('\\./app/editor\\.js\\?v=${version}'\\)`),'the editor, loaded on demand, is stamped too');
  assert.match(after('app/media.js'),new RegExp(`import\\('\\.\\./map\\.js\\?v=${version}'\\)`),'and so is the map');
  // The offline worker must keep one address, and the map library has its version in its name.
  assert.equal(after('sw.js'),read('sw.js'));
  assert.doesNotMatch(after('map.js'),/leaflet[^'"]*\?v=/);
  assert.ok(changed.includes('index.html')&&changed.includes('app.js')&&!changed.includes('sw.js'));
  // Stamping again changes nothing, and the stamp only moves when a script or stylesheet does.
  assert.deepEqual(stamp(dir),{version,changed:[]});
  fs.appendFileSync(path.join(dir,'index.html'),'<!-- a change to the page alone -->');
  assert.equal(stampFor(dir),version);
  fs.appendFileSync(path.join(dir,'app','plan.js'),'\n// a change to one script');
  const next=stamp(dir);
  assert.notEqual(next.version,version);
  assert.ok(next.changed.includes('index.html')&&next.changed.includes('app.js'));
  assert.equal(new Set(stampsIn(after('index.html')+code.map(after).join(''))).size,1,'no old stamp is left behind');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('stamped scripts still run, and a script that names a missing file stops the publish',async()=>{
 const dir=copyOfSite();
 try{
  stamp(dir);
  const business=await import(pathToFileURL(path.join(dir,'business.js')).href);
  assert.equal(typeof business.renderBusiness,'function');
  fs.rmSync(path.join(dir,'app','pins.js'));
  assert.throws(()=>stamp(dir),/names .*pins\.js, which is not in/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('the page announces every script it needs straight away, and none it does not',()=>{
 // Scripts named in the page download side by side and are saved for offline use on the first visit. One left out would
 // load a step late and be missing with no connection; the editor and the map are fetched only when they are opened.
 const needed=new Set(['app.js']),later=new Set();
 for(const file of needed){const found=importsOf(file);found.now.forEach(f=>needed.add(f));found.later.forEach(f=>later.add(f));}
 const preloaded=[...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1]);
 assert.deepEqual([...preloaded].sort(),[...needed].sort());
 assert.equal(new Set(preloaded).size,preloaded.length,'each script is announced once');
 assert.deepEqual([...later].sort(),['app/editor.js','map.js']);
 for(const file of later)assert.equal(needed.has(file),false,file+' should only load when it is asked for');
 assert.match(html,/<script type="module" src="app\.js"><\/script>/);
 // Every file in app/ is used by something.
 for(const file of appFiles())assert.ok(needed.has(file)||later.has(file),file+' is not loaded by anything');
});
test('the parts of the main script depend on each other in one direction only',()=>{
 // A loop (a needs b, b needs a) runs in an order that is hard to predict and breaks in ways that are hard to find.
 const graph=Object.fromEntries(code.map(file=>[file,importsOf(file).now])),state={};
 const visit=(file,trail)=>{
  if(state[file]==='done')return;
  assert.notEqual(state[file],'open',`these scripts need each other in a loop: ${[...trail,file].join(' > ')}`);
  state[file]='open';for(const next of graph[file]||[])visit(next,[...trail,file]);state[file]='done';
 };
 for(const file of code)visit(file,[]);
 // The shared pieces at the bottom know nothing about the pages built on them.
 assert.deepEqual(graph['app/state.js'],['core.js']);
 for(const file of ['app/ui.js','app/media.js','app/menu.js','app/router.js'])
  for(const needs of graph[file])assert.ok(['core.js','business.js','app/state.js','app/ui.js','app/media.js','app/menu.js'].includes(needs),`${file} should not need ${needs}`);
});
test('the publish step runs the tests, then stamps the files, then uploads them',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 const tests=workflow.indexOf('npm test'),stamps=workflow.indexOf('node scripts/stamp.mjs dist'),upload=workflow.indexOf('upload-pages-artifact');
 assert.ok(tests>0&&stamps>tests&&upload>stamps,'expected npm test, then node scripts/stamp.mjs dist, then the upload');
});
test('the page loads nothing from another site, and every local file it names exists',()=>{
 const head=html.slice(0,html.indexOf('</head>'));
 for(const [,url] of head.matchAll(/<(?:link|script)[^>]*?(?:href|src)="([^"]+)"/g)){
  if(url.startsWith('data:'))continue;
  assert.doesNotMatch(url,/^(https?:)?\/\//,'the page should not load '+url+' from another site');
  assert.ok(fs.existsSync(new URL(url.split('?')[0],dist)),url+' is missing from dist/');
 }
 for(const [,url] of read('theme.css').matchAll(/url\(([^)]+)\)/g))assert.ok(fs.existsSync(new URL(url,dist)),url+' is missing from dist/');
 assert.ok(fs.existsSync(new URL('fonts/OFL.txt',dist)),'the font licence must ship with the font');
});
test('the home-screen manifest is valid and its icons exist',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 for(const key of ['name','short_name','start_url','display','background_color','theme_color'])assert.equal(typeof manifest[key],'string',key);
 assert.ok(manifest.icons.some(i=>i.sizes==='192x192')&&manifest.icons.some(i=>i.sizes==='512x512'));
 for(const icon of manifest.icons){
  const file=fs.readFileSync(new URL(icon.src,dist));
  assert.equal(file.subarray(1,4).toString(),'PNG',icon.src);
  assert.equal(file.readUInt32BE(16)+'x'+file.readUInt32BE(20),icon.sizes,icon.src+' is not the size the manifest says');
 }
});
test('the link preview points at a real picture on the live site',()=>{
 const image=html.match(/<meta property="og:image" content="([^"]+)"/)[1],site=html.match(/<meta property="og:url" content="([^"]+)"/)[1];
 assert.match(site,/^https:\/\/.+\/$/);
 assert.ok(image.startsWith(site));
 const file=fs.readFileSync(new URL(image.slice(site.length),dist));
 assert.equal(file.readUInt16BE(0),0xffd8,'the preview should be a JPEG');
 assert.ok(file.length<300*1024,'keep the preview picture under 300 KB');
 for(const tag of ['og:title','og:description','og:type'])assert.match(html,new RegExp(`<meta property="${tag}" content="[^"]+">`));
});
