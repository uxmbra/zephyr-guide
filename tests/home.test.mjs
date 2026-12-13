import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {homeSections,SECTION_NOTES,EXTRA_PAGES,resolveRoute,pinDetails,shownCategories,pageShown} from '../dist/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json'),recipes=guide.categories.flatMap(c=>read(c.file));
test('the home page is where a visitor lands without an address',()=>{
 assert.equal(EXTRA_PAGES.home,'Home');
 for(const hash of ['','#','#home','#no-such-page'])assert.deepEqual(resolveRoute(hash,guide,recipes),{category:'home'},hash);
 assert.equal(guide.categories.some(c=>c.id==='home'),false,'home must not also be a category');
 assert.equal(pinDetails('#home',guide,recipes),null);
 assert.match(fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),/<a class="brand" href="#home"/,'the logo leads home');
});
test('the home page has a card for every section, once, each with a line about it',()=>{
 const groups=homeSections(guide),ids=groups.flatMap(g=>g.ids);
 assert.deepEqual([...ids].sort(),[...shownCategories(guide).map(c=>c.id),...['locations','map','callouts','materials','prices'].filter(id=>pageShown(guide,id))].sort());
 assert.equal(new Set(ids).size,ids.length);
 // Hidden sections need a line too, so bringing one back is a one-word change.
 for(const id of [...ids,...guide.categories.map(c=>c.id)])assert.ok(SECTION_NOTES[id]?.trim(),`Add a line about "${id}" to SECTION_NOTES in dist/core.js so its home page card says what it is.`);
 for(const group of groups){assert.ok(group.title&&group.note);assert.ok(group.ids.length);}
 assert.deepEqual(groups.map(g=>g.title),['Crafting','Guides','Reference']);
});
test('a category the home page has not heard of still gets a card, and missing ones leave no gap',()=>{
 const extra=homeSections({categories:[...guide.categories,{id:'fishing',name:'Fishing'}]});
 assert.equal(extra[0].ids.at(-1),'fishing');
 const few=homeSections({categories:[{id:'ammo',name:'Ammo'}]});
 assert.deepEqual(few.map(g=>[g.title,g.ids]),[['Crafting',['ammo']],['Reference',['locations','map','callouts','materials','prices']]]);
});
test('the home page map shows the island its dots are placed on',()=>{
 const home=fs.readFileSync(new URL('../dist/app/home.js',import.meta.url),'utf8'),script=fs.readFileSync(new URL('../scripts/map/make-island.py',import.meta.url),'utf8');
 const box=home.match(/const ISLAND=\[([\d,\s]+)\]/)?.[1].replace(/\s/g,''),made=script.match(/^BOX = \(([\d,\s]+)\)/m)?.[1].replace(/\s/g,'');
 assert.ok(box&&made);
 assert.equal(box,made,'ISLAND in dist/app/home.js and BOX in scripts/map/make-island.py must name the same part of the map');
 assert.ok(fs.statSync(new URL('../dist/city-outline.webp',import.meta.url)).size<80000,'dist/city-outline.webp is missing or too large; run python3 scripts/map/make-island.py');
 assert.match(fs.readFileSync(new URL('../dist/theme.css',import.meta.url),'utf8'),/url\(city-outline\.webp\)/);
});
test('the home page hides the usual page heading because its hero has the title',()=>{
 assert.match(fs.readFileSync(new URL('../dist/app/router.js',import.meta.url),'utf8'),/\$\('#main'\)\.dataset\.page=S\.category/);
 assert.match(fs.readFileSync(new URL('../dist/theme.css',import.meta.url),'utf8'),/main\[data-page=home\] \.page-heading\{display:none\}/);
 assert.match(fs.readFileSync(new URL('../dist/app/home.js',import.meta.url),'utf8'),/<h1 id="home-title">/);
});
test('recently viewed pages are remembered on the device, newest first, without repeats',()=>{
 const pins=fs.readFileSync(new URL('../dist/app/pins.js',import.meta.url),'utf8'),app=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
 assert.match(pins,/export function noteVisit\(\)/);
 assert.match(app,/afterRender\.push\([^)]*noteVisit/,'every page drawn is noted');
 // Only pages a pin could hold are remembered: recipes, written guides and materials.
 for(const hash of ['#ammo/ammo-9mm','#substances/cocaine','#materials/steel'])assert.ok(pinDetails(hash,guide,recipes),hash);
 for(const hash of ['#home','#map','#locations','#plan'])assert.equal(pinDetails(hash,guide,recipes),null,hash);
});
