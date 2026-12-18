import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchGuide,materialsCost,planStops,stepKey,expandPlan,combinePlan,shownCategories,EXTRA_PAGES,resolveRoute} from '../dist/core.js';
import {appSource} from './app-source.mjs';
const dist=new URL('../dist/',import.meta.url);
const text=file=>fs.readFileSync(new URL(file,dist),'utf8');
const read=name=>JSON.parse(text('data/'+name));
const guide=read('guide.json'),recipes=guide.categories.flatMap(c=>read(c.file));
const app=appSource(),html=text('index.html');
// A small guide with known prices, so these tests do not depend on what things cost in the city this week.
const small={
 ...guide,
 items:[{id:'ore',name:'Ore'},{id:'bar',name:'Bar'},{id:'cap',name:'Cap'},{id:'plan',name:'Plan'}],
 locations:[{id:'forge',name:'Forge',postcode:'12',pin:[100,100]},{id:'shed',name:'Shed',postcode:'34',postcodeType:'closest',warnings:[{title:'Leadership only',text:'Locked.'},{title:'Rob zone',text:'Often robbed.'}]}],
 benches:[{id:'forge-bench',name:'Forge',locationId:'forge'},{id:'shed-bench',name:'Gun bench',locationId:'shed'}],
 playerPrices:[{itemId:'ore',clean:10},{itemId:'bar',clean:[40,60],dirty:25},{itemId:'cap',clean:{buy:[1,2],sell:5}},{id:'gun',name:'Gun',category:'guns',clean:9000}]
};
const smallRecipes=[
 {id:'smelt-bar',name:'Bar',categoryId:'smelting',benchId:'forge-bench',outputItemId:'bar',outputQuantity:1,ingredients:[{itemId:'ore',quantity:2}]},
 {id:'gun',name:'Gun',categoryId:'weapons',benchId:'shed-bench',outputQuantity:1,ingredients:[{itemId:'bar',quantity:3},{itemId:'cap',quantity:4},{itemId:'plan',quantity:1}]},
 {id:'knife',name:'Knife',categoryId:'melee',benchId:'shed-bench',outputQuantity:1,ingredients:[{itemId:'bar',quantity:1}]}
];
const rows=(...list)=>list.map(([itemId,missing])=>({itemId,missing}));

test('the cost of a list of materials is a range built from the player prices',()=>{
 const cost=materialsCost(small,smallRecipes,rows(['ore',10],['bar',2],['cap',4],['plan',1]));
 // A single price counts once, a range gives both ends, and buy and sell prices give the lowest and the highest.
 assert.equal(cost.low,10*10+2*40+4*1);
 assert.equal(cost.high,10*10+2*60+4*5);
 assert.deepEqual(cost.priced,['ore','bar','cap']);
 assert.deepEqual(cost.unknown,['plan'],'a material without a price is named, never counted as free');
});
test('materials that are already owned cost nothing, and dirty prices are kept apart',()=>{
 const cost=materialsCost(small,smallRecipes,rows(['ore',0],['bar',2],['plan',0]));
 assert.deepEqual([cost.low,cost.high,cost.priced,cost.unknown],[80,120,['bar'],[]]);
 const dirty=materialsCost(small,smallRecipes,rows(['ore',5],['bar',2]),'dirty');
 assert.deepEqual([dirty.low,dirty.high,dirty.unknown],[50,50,['ore']]);
 assert.deepEqual(materialsCost(small,smallRecipes,[]),{low:0,high:0,priced:[],unknown:[]});
});
test('a crafted item that happens to share a price entry is not treated as a material',()=>{
 const cost=materialsCost(small,smallRecipes,rows(['gun',1]));
 assert.deepEqual([cost.low,cost.priced,cost.unknown],[0,[],['gun']]);
});
test('every material price the real guide uses for costs is a whole positive amount',()=>{
 const needed=combinePlan(recipes,recipes.filter(r=>shownCategories(guide).some(c=>c.id===r.categoryId)&&r.categoryId!=='business').map(r=>({recipeId:r.id,quantity:r.outputQuantity})));
 const cost=materialsCost(guide,recipes,needed);
 assert.ok(cost.priced.length>10,'the guide prices a good share of its materials');
 assert.ok(Number.isSafeInteger(cost.low)&&Number.isSafeInteger(cost.high)&&cost.low>0&&cost.high>=cost.low);
 for(const id of [...cost.priced,...cost.unknown])assert.ok(guide.items.some(i=>i.id===id),id+' is a known material');
});

test('the plan lists each bench once, smelting first, with what is made there',()=>{
 const plan=[{recipeId:'gun',quantity:2},{recipeId:'knife',quantity:1}];
 const view=expandPlan(smallRecipes,plan,{},{});
 const stops=planStops(small,smallRecipes,plan,view.steps);
 assert.deepEqual(stops.map(s=>s.name),['Forge','Gun bench']);
 assert.deepEqual(stops[0],{benchId:'forge-bench',name:'Forge',locationId:'forge',postcode:'12',postcodeType:'',warning:'',onMap:true,recipes:['Bar']});
 assert.deepEqual(stops[1],{benchId:'shed-bench',name:'Gun bench',locationId:'shed',postcode:'34',postcodeType:'closest',warning:'Leadership only · Rob zone',onMap:false,recipes:['Gun','Knife']});
});
test('smelting that is not needed, or not broken down, adds no stop',()=>{
 const plan=[{recipeId:'knife',quantity:1}];
 assert.deepEqual(planStops(small,smallRecipes,plan).map(s=>s.name),['Gun bench']);
 const owned=expandPlan(smallRecipes,plan,{bar:5},{});
 assert.deepEqual(planStops(small,smallRecipes,plan,owned.steps).map(s=>s.name),['Gun bench'],'enough bars are owned, so there is no trip to the forge');
 assert.deepEqual(planStops(small,smallRecipes,[]),[]);
 assert.deepEqual(planStops(small,smallRecipes,[{recipeId:'gone',quantity:1}]),[],'a recipe the guide no longer has is passed over');
});
test('every real recipe has a stop with a location the Locations page can open',()=>{
 for(const r of recipes.filter(r=>r.benchId)){
  const [stop]=planStops(guide,recipes,[{recipeId:r.id,quantity:1}]);
  assert.ok(stop,r.id+' has a bench');
  assert.equal(resolveRoute('#locations/'+stop.locationId,guide,recipes).category,'locations');
  if(stop.onMap)assert.equal(resolveRoute('#map/'+stop.locationId,guide,recipes).place,stop.locationId,r.id+' opens its pin on the city map');
 }
});

test('a step keeps the same short key until its wording changes',()=>{
 assert.equal(stepKey('Wait 15 minutes.'),stepKey('Wait 15 minutes.'));
 assert.notEqual(stepKey('Wait 15 minutes.'),stepKey('Wait 16 minutes.'));
 assert.match(stepKey('Wait for the batch to finish — then bag it.'),/^[a-z0-9]{1,7}$/);
 assert.match(stepKey(''),/^[a-z0-9]+$/);
 // Real guides: no two different steps of one guide share a key.
 for(const entry of [...Object.values(guide.substanceGuides||{}),...Object.values(guide.gatheringGuides||{}),...(guide.heistGuides||[])]){
  const steps=[...new Set(String(entry.steps||'').split('\n').map(s=>s.trim()).filter(Boolean))];
  assert.equal(new Set(steps.map(stepKey)).size,steps.length);
 }
});
test('ticked steps are saved per guide and can be cleared',()=>{
 assert.match(app,/const STEPS_KEY='zephyr-steps'/);
 assert.match(app,/data-steps="\$\{esc\(page\)\}"/,'ticks are stored under the address of the guide');
 assert.match(app,/data-steps-clear/);
 assert.match(app,/localStorage\.removeItem\(STEPS_KEY\)/,'nothing is left behind once every tick is cleared');
});

test('search finds the pages and sections of the guide by name',()=>{
 const first=q=>searchGuide(q,guide,recipes)[0];
 assert.deepEqual([first('prices').hash,first('prices').detail],['#prices','Page']);
 assert.equal(first('city map').hash,'#map');
 assert.equal(first('postal map').hash,'#map');
 assert.equal(first('shopping list').hash,'#plan');
 assert.equal(first('benches').hash,'#locations');
 for(const c of shownCategories(guide))assert.ok(searchGuide(c.name,guide,recipes).some(r=>r.hash==='#'+c.id&&r.detail==='Section'),c.name+' is found by its name');
 for(const c of guide.categories.filter(c=>c.hidden))assert.ok(!searchGuide(c.name,guide,recipes).some(r=>r.hash==='#'+c.id),c.name+' is hidden, so search does not offer it');
 for(const id of ['locations','map','materials','prices','plan'])assert.ok(searchGuide(EXTRA_PAGES[id],guide,recipes).some(r=>r.hash==='#'+id&&r.detail==='Page'),EXTRA_PAGES[id]+' is found by its name');
});
test('search finds a marked area of the map by its title',()=>{
 const zoned={...guide,mapZones:[{title:'Rob zone',detail:'Everything south west of the line.',points:[[0,0],[1,1],[2,0]]}]};
 const hit=searchGuide('rob zone',zoned,recipes)[0];
 assert.deepEqual([hit.label,hit.hash],['Rob zone','#map']);
 assert.ok(!searchGuide('rob zone',{...guide,mapZones:[]},recipes).some(r=>r.hash==='#map'&&r.label==='Rob zone'));
});

test('the map only rewrites the address while the map page is open',()=>{
 const body=app.match(/function setMapSub\(sub\)\{([^\n]*)\}/)[1];
 assert.match(body,/^if\(S\.category!=='map'\|\|!location\.hash\.startsWith\('#map'\)\)return;/,'a late report from the map must not replace the address of the page the visitor moved on to');
});
test('the page has a back to top button and Ctrl+K reaches the search box',()=>{
 assert.match(html,/<button id="to-top" class="to-top" type="button" aria-label="Back to top"[^>]* hidden>/);
 assert.match(app,/toTop\.hidden=scrollY<innerHeight\*1\.5/);
 assert.match(app,/e\.key\.toLowerCase\(\)==='k'&&\(e\.ctrlKey\|\|e\.metaKey\)/);
});
test('the prices page says the usual checked date once and offers a jump to each group',()=>{
 assert.match(app,/r\.updated&&r\.updated!==checked\?/,'a row only carries its own date when it differs from the usual one');
 assert.match(app,/data-price-jump="\$\{id\}"/);
 assert.match(app,/id="price-group-\$\{id\}"/);
});
