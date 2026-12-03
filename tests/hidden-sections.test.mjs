import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {shownCategories,isShown,homeSections,resolveRoute,searchGuide,pinDetails,validateData} from '../dist/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json'),recipes=guide.categories.flatMap(c=>read(c.file));
const unhide=g=>({...g,categories:g.categories.map(({hidden,...c})=>c)});
const homeIds=g=>homeSections(g).flatMap(group=>group.ids);
const app=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');

test('Generic items and Heist guides are hidden, and Heist items are still shown',()=>{
 assert.deepEqual(guide.categories.filter(c=>c.hidden).map(c=>c.id),['heist-guides','generic']);
 for(const id of ['heist-guides','generic']){
  assert.equal(isShown(guide,id),false,id);
  assert.equal(shownCategories(guide).some(c=>c.id===id),false,id);
  assert.equal(homeIds(guide).includes(id),false,id+' has no home page card');
  assert.deepEqual(resolveRoute('#'+id,guide,recipes),{category:'home'},id+' sends its address home');
 }
 assert.equal(isShown(guide,'heist'),true);
 assert.ok(homeIds(guide).includes('heist'));
 assert.deepEqual(resolveRoute('#heist/heist-thermite',guide,recipes),{category:'heist',recipeId:'heist-thermite'});
 assert.ok(searchGuide('thermite',guide,recipes).some(r=>r.hash==='#heist/heist-thermite'));
});

test('a hidden section keeps its data but stays out of search and pins',()=>{
 const withGuide={...guide,heistGuides:[{id:'fleeca',name:'Fleeca Bank',steps:'Drill the vault'}]};
 assert.equal(validateData(withGuide,recipes),true);
 assert.equal(searchGuide('fleeca',withGuide,recipes).length,0);
 assert.equal(pinDetails('#heist-guides/fleeca',withGuide,recipes),null);
 const generic={id:'generic-rope',name:'Rope',categoryId:'generic',benchId:null,outputQuantity:1,craftTimeSeconds:10,ingredients:[{itemId:'steel',quantity:1}],notes:''};
 assert.equal(searchGuide('rope',guide,[...recipes,generic]).length,0);
});

test('removing "hidden" brings a section back everywhere',()=>{
 const shown=unhide(guide),withGuide={...shown,heistGuides:[{id:'fleeca',name:'Fleeca Bank'}]};
 for(const id of ['heist-guides','generic']){assert.equal(isShown(shown,id),true);assert.ok(homeIds(shown).includes(id),id);assert.deepEqual(resolveRoute('#'+id,shown,recipes),{category:id});}
 assert.ok(searchGuide('fleeca',withGuide,recipes).some(r=>r.hash==='#heist-guides/fleeca'));
});

test('"hidden" must be true or false',()=>{
 const bad={...guide,categories:guide.categories.map(c=>c.id==='generic'?{...c,hidden:'yes'}:c)};
 assert.throws(()=>validateData(bad,recipes),/hidden/);
});

test('the menu, item pages and editor follow the hidden flag',()=>{
 assert.match(app,/\$\('#navigation'\)\.innerHTML=categoryLink\('home',EXTRA_PAGES\.home,1\)\+shownCategories\(guide\)/,'the menu lists only shown sections');
 assert.match(app,/category==='heist'&&isShown\(guide,'heist-guides'\)\?usedInGuides/,'heist items only link to guides while guides are shown');
 assert.match(app,/\.filter\(\(\[id\]\)=>id!=='heist-guides'\|\|isShown\(guide,id\)\)/,'the Heist guides editor tab hides with the section');
});
