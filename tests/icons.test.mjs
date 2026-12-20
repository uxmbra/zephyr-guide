import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,itemIcon,recipeIcon,safeIcon} from '../dist/core.js';
// In-game inventory icons: a material, recipe or substance guide names one as "icon": "icons/items/<name>.webp".
// scripts/add-icon.py makes the picture and sets the field.
const dist=new URL('../dist/',import.meta.url);
const read=file=>JSON.parse(fs.readFileSync(new URL('data/'+file,dist)));
const guide=read('guide.json'),recipes=guide.categories.flatMap(c=>read(c.file));
const named=[
 ...guide.items.map(i=>[i.name,i.icon]),
 ...recipes.map(r=>[r.name,r.icon]),
 ...Object.entries({...guide.substanceGuides,...guide.gatheringGuides}).map(([id,g])=>[id,g.icon]),
].filter(([,icon])=>icon!==undefined);
const folder=new URL('icons/items/',dist);
const files=()=>fs.existsSync(folder)?fs.readdirSync(folder).filter(name=>name.endsWith('.webp')):[];

test('every icon the data names is a small picture in dist/icons/items',()=>{
 assert.ok(named.length>=10);
 for(const [name,icon] of named){
  assert.ok(safeIcon(icon),name+': write the icon as icons/items/<name>.webp');
  assert.ok(fs.existsSync(new URL(icon,dist)),name+': '+icon+' is missing. Run: python3 scripts/add-icon.py <picture> <id>');
  assert.ok(fs.statSync(new URL(icon,dist)).size<=40*1024,icon+' is over 40 KB. Run it through scripts/add-icon.py to shrink it');
 }
});
test('no icon in dist/icons/items is left unused',()=>{
 const used=new Set(named.map(([,icon])=>icon));
 assert.deepEqual(files().filter(name=>!used.has('icons/items/'+name)),[]);
});
test('a recipe shows its own icon, else what it makes, else the blueprint it uses',()=>{
 const g={items:[{id:'gold-ingot',name:'Gold Ingot',icon:'icons/items/gold-ingot.webp'},{id:'ap-pistol-blueprint',name:'AP Pistol Blueprint',icon:'icons/items/ap.webp'},{id:'iron',name:'Iron',icon:'icons/items/iron.webp'},{id:'steel',name:'Steel'}]};
 assert.equal(itemIcon(g,'gold-ingot'),'icons/items/gold-ingot.webp');
 assert.equal(itemIcon(g,'steel'),'');
 assert.equal(itemIcon(g,'nothing'),'');
 assert.equal(recipeIcon(g,{outputItemId:'gold-ingot',ingredients:[{itemId:'iron'}]}),'icons/items/gold-ingot.webp');
 assert.equal(recipeIcon(g,{ingredients:[{itemId:'iron'},{itemId:'ap-pistol-blueprint'}]}),'icons/items/ap.webp');
 assert.equal(recipeIcon(g,{icon:'icons/items/own.webp',outputItemId:'gold-ingot',ingredients:[]}),'icons/items/own.webp');
 // Iron is an ingredient, not a blueprint, so it does not stand in for the recipe.
 assert.equal(recipeIcon(g,{outputItemId:'steel',ingredients:[{itemId:'iron'}]}),'');
 assert.equal(recipeIcon(g,undefined),'');
});
test('the real data: ammo and guns have their own icons, a gun without one borrows its blueprint\'s, smelting its ingot\'s',()=>{
 const byId=id=>recipes.find(r=>r.id===id);
 assert.equal(recipeIcon(guide,byId('ammo-556x45')),'icons/items/ammo-556x45.webp');
 assert.equal(recipeIcon(guide,byId('ammo-cayo-556x45')),'icons/items/ammo-556x45.webp');
 // A gun with a picture of its own shows the gun; one without would show its blueprint.
 assert.equal(recipeIcon(guide,byId('weapon-ap-pistol')),'icons/items/weapon-ap-pistol.webp');
 assert.equal(recipeIcon(guide,{...byId('weapon-ap-pistol'),icon:undefined}),itemIcon(guide,'ap-pistol-blueprint'));
 assert.equal(recipeIcon(guide,recipes.find(r=>r.categoryId==='smelting'&&r.outputItemId==='gold-ingot')),itemIcon(guide,'gold-ingot'));
});
test('a badly written icon is refused when the data is checked',()=>{
 const clone=()=>structuredClone(guide);
 assert.equal(validateData(guide,recipes),true);
 for(const bad of ['images/steel.webp','icons/items/steel.png','https://example.com/a.webp','icons/items/../x.webp','',7]){
  const g=clone();g.items[0].icon=bad;assert.throws(()=>validateData(g,recipes),/icon/,String(bad));
  const r=structuredClone(recipes);r[0].icon=bad;assert.throws(()=>validateData(guide,r),/icon/,String(bad));
  const s=clone();s.substanceGuides.cocaine.icon=bad;assert.throws(()=>validateData(s,recipes),/icon/,String(bad));
 }
});
test('every page that names a material or recipe can show its icon',()=>{
 const app=name=>fs.readFileSync(new URL('app/'+name,dist),'utf8');
 assert.match(app('ui.js'),/export const materialLink=id=>`<a class="material-link" href="#materials\/\$\{esc\(id\)\}">\$\{itemIconTag\(id\)\}/);
 assert.match(app('materials.js'),/itemIconTag\(x\.id,'medium'\)/,'the materials list');
 assert.match(app('materials.js'),/itemIconTag\(m\.id,'large'\)/,'a material\'s own page');
 assert.match(app('crafting.js'),/recipeIconTag\(current,'medium'\)/,'the calculator heading');
 assert.match(app('crafting.js'),/recipeIconTag\(rows\.find/,'the recipe picker');
 assert.match(app('search.js'),/resultIcon\(m\.hash\)/,'search results');
 assert.match(app('guides.js'),/icon\(entry\.icon,'medium'\)/,'a substance guide');
 // The name is always written beside an icon, so screen readers skip the picture.
 assert.match(app('ui.js'),/<img class="item-icon \$\{size\}" src="\$\{esc\(src\)\}" alt=""/);
});
test('icons from other projects keep their credit and licence beside them',()=>{
 const credits=fs.readFileSync(new URL('CREDITS.md',folder),'utf8');
 assert.match(credits,/ox_inventory/);assert.match(credits,/lation_mining/);
 assert.match(fs.readFileSync(new URL('GPL-3.0.txt',folder),'utf8'),/GNU GENERAL PUBLIC LICENSE\s+Version 3/);
});
