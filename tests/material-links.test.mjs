import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {materialIndex,materialLinks,recipeHash,resolveRoute,validateData,GATHERING_METHODS} from '../dist/core.js';
import {appSource} from './app-source.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json'),recipes=guide.categories.flatMap(c=>read(c.file));
const app=appSource();
const unhide=g=>({...g,categories:g.categories.map(({hidden,...c})=>c)});

// Opening the address must land on the page of exactly that recipe or guide, not on the home page or another recipe.
function assertOpens(g,rs,link,from){
 const route=resolveRoute(link.hash,g,rs);
 assert.equal(route.category,link.categoryId,`${from}: ${link.hash} opens ${route.category} instead`);
 if(link.recipeId)assert.equal(route.recipeId,link.recipeId,`${from}: ${link.hash} does not open its recipe`);
 if(link.gathering)assert.equal(route.gathering,link.gathering,`${from}: ${link.hash} does not open its Gathering guide`);
}

test('every link on every material page opens the recipe or guide it names',()=>{
 let count=0;
 for(const item of guide.items)for(const link of materialLinks(guide,recipes,item.id)){assertOpens(guide,recipes,link,item.name);count++;}
 assert.ok(count>=recipes.reduce((sum,r)=>sum+r.ingredients.length,0),'every ingredient of every recipe gives a link');
});

test('every recipe address opens that recipe, including Business recipes',()=>{
 for(const r of recipes)assertOpens(guide,recipes,{hash:recipeHash(r),recipeId:r.id,categoryId:r.categoryId},r.name);
 assert.equal(recipeHash({categoryId:'business',id:'business-repair-kit'}),'#business/business-repair-kit');
});

test('recipes in a hidden section are left off material pages rather than linking to nowhere',()=>{
 const rope={id:'generic-rope',name:'Rope',categoryId:'generic',benchId:null,outputQuantity:1,craftTimeSeconds:10,ingredients:[{itemId:'steel',quantity:1}],outputItemId:'rubber',notes:''};
 const all=[...recipes,rope],steel=materialIndex(guide,all).find(m=>m.id==='steel'),rubber=materialIndex(guide,all).find(m=>m.id==='rubber');
 assert.equal(steel.usedIn.some(u=>u.recipe.id==='generic-rope'),false);
 assert.deepEqual(rubber.madeBy,[]);
 for(const item of guide.items)for(const link of materialLinks(guide,all,item.id))assertOpens(guide,all,link,item.name);
 // Unhidden, the section and its links come back, and still open the right recipe.
 const shown=unhide(guide);
 assert.ok(materialIndex(shown,all).find(m=>m.id==='steel').usedIn.some(u=>u.recipe.id==='generic-rope'));
 for(const link of materialLinks(shown,all,'steel'))assertOpens(shown,all,link,'Steel');
});

test('an item can point to the Gathering guides that say where to find it',()=>{
 const g={...guide,items:guide.items.map(i=>i.id==='metal-scrap'?{...i,gathering:['scrap-yard','bin-diving']}:i)};
 assert.equal(validateData(g,recipes),true);
 const links=materialLinks(g,recipes,'metal-scrap').filter(l=>l.gathering);
 assert.deepEqual(links.map(l=>l.hash),['#gathering/scrap-yard','#gathering/bin-diving']);
 for(const link of links)assertOpens(g,recipes,link,'Metal Scrap');
 for(const bad of [['mining'],'scrap-yard',['scrap-yard','scrap-yard']])
  assert.throws(()=>validateData({...g,items:g.items.map(i=>i.id==='metal-scrap'?{...i,gathering:bad}:i)},recipes),/gathering/);
 for(const item of guide.items)for(const id of item.gathering||[])assert.ok(Object.hasOwn(GATHERING_METHODS,id));
});

test('materials lists link with recipeHash and reveal the recipe they open',()=>{
 // The Materials page, the plan list and "Where it goes" all mark their links so the page scrolls to the recipe and highlights it.
 assert.match(app,/const link=\(r,text,note\)=>`<li><a class="item-link" href="\$\{esc\(recipeHash\(r\)\)\}" data-reveal>/);
 assert.match(app,/<a href="\$\{esc\(recipeHash\(r\)\)\}" data-reveal>\$\{recipeIconTag\(r\)\}\$\{esc\(r\.name\)\}<\/a>/);
 assert.match(app,/function gotoRecipe\(id\)\{const r=recipes\.find\(r=>r\.id===id\);S\.revealHash=recipeHash\(r\);navigate\(S\.revealHash\);\}/);
 assert.match(app,/\|\|reveal&&revealRecipe\(r\.recipeId\)/);
 assert.doesNotMatch(app,/href="#\$\{esc\(r\.categoryId\)\}\/\$\{esc\(r\.id\)\}"/,'build recipe links with recipeHash');
});
