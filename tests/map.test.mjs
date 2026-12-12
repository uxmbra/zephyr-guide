import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,mapPlaces,resolveRoute,validPin,MAP_SIZE,gangTurf,mappedGangs,searchGuide} from '../dist/core.js';
import {hasTile,tileUrl,findPostal} from '../dist/map.js';
const dist=new URL('../dist/',import.meta.url);
const guide=JSON.parse(fs.readFileSync(new URL('data/guide.json',dist)));
const postals=JSON.parse(fs.readFileSync(new URL('map/postals.json',dist)));

test('every crafting location, Cayo included, is pinned on the city map',()=>{
 for(const l of guide.locations){
  assert.ok(validPin(l.pin),l.id+' needs a "pin": [x, y] on the city map');
  assert.equal(l.mapImage,undefined,l.id+' has a pin, so it needs no map screenshot');
 }
});
test('each place on the city map has its own address, and its link leads to a real page',()=>{
 const places=mapPlaces(guide),ids=places.map(p=>p.id);
 assert.ok(places.length>=20);
 assert.equal(new Set(ids).size,ids.length);
 for(const p of places){
  assert.deepEqual(resolveRoute('#map/'+p.id,guide,[]),{category:'map',place:p.id});
  assert.notEqual(resolveRoute(p.href,guide,[]).category,'home',p.href);
 }
 assert.deepEqual(resolveRoute('#map',guide,[]),{category:'map'});
 assert.deepEqual(resolveRoute('#map/postal-216',guide,[]),{category:'map',postal:'216'});
 assert.deepEqual(resolveRoute('#map/nowhere',guide,[]),{category:'map'});
});
test('a hidden section keeps its map spots off the city map',()=>{
 const shown=mapPlaces({...guide,categories:guide.categories.map(c=>c.id==='gathering'?{...c,hidden:true}:c)});
 assert.ok(!shown.some(p=>p.group==='gathering'));
 assert.ok(mapPlaces(guide).some(p=>p.group==='gathering'));
});
test('a pin must be two numbers on the map, and a guide picture is a photo or a pin, never both',()=>{
 for(const pin of [[1],[1,2,3],['1','2'],[-1,5],[5,MAP_SIZE+1],[NaN,4],'1,2'])assert.equal(validPin(pin),false,JSON.stringify(pin));
 const withLocationPin=pin=>({...guide,locations:guide.locations.map((l,i)=>i?l:{...l,pin})});
 assert.throws(()=>validateData(withLocationPin([1]),[],{links:false}),/map pin/);
 assert.equal(validateData(withLocationPin([10,20]),[],{links:false}),true);
 const withImages=images=>({...guide,substanceGuides:{...guide.substanceGuides,cocaine:{...guide.substanceGuides.cocaine,images}}});
 assert.equal(validateData(withImages([{pin:[100,200],title:'Spot'}]),[],{links:false}),true);
 assert.throws(()=>validateData(withImages([{pin:[100,200],src:'images/a.webp'}]),[],{links:false}));
 assert.throws(()=>validateData(withImages([{pin:[100]}]),[],{links:false}));
});
test('every tile the map asks for exists, and open sea uses the one sea tile',()=>{
 const sizes={0:2,1:3,2:5,3:10,4:20,5:40};
 let count=0;
 for(const [z,cols] of Object.entries(sizes))for(let x=0;x<cols;x++)for(let y=0;y<cols;y++){
  const file=new URL(tileUrl(Number(z),x,y),dist);
  assert.ok(fs.existsSync(file),tileUrl(Number(z),x,y));
  assert.equal(fs.existsSync(new URL(`map/tiles/${z}/${x}/${y}.webp`,dist)),hasTile(Number(z),x,y),`map/tiles/${z}/${x}/${y}.webp and the TILES list in map.js disagree`);
  if(hasTile(Number(z),x,y))count++;
 }
 assert.equal(tileUrl(5,99,0),'map/sea.webp');
 // Nothing is left in the tiles folder that the map would never ask for.
 const files=fs.readdirSync(new URL('map/tiles/',dist),{recursive:true}).filter(name=>name.endsWith('.webp'));
 assert.equal(files.length,count);
});
test('the postal finder knows the postals the guide uses, and says so when one is missing',()=>{
 for(const [code,at] of Object.entries(postals)){assert.match(code,/^\d{1,4}$/);assert.ok(validPin(at),code);}
 assert.ok(Object.keys(postals).length>900);
 for(const code of ['174','54','2008','938','1007','906','924','707','720','3031','308','3029','215','216','323','121','954','3021','817','168','1355'])assert.ok(postals[code],'postal '+code+' is used in the guide but is not in map/postals.json');
 assert.deepEqual(findPostal(postals,'216'),{code:'216',at:postals['216']});
 assert.deepEqual(findPostal(postals,' 0216 '),{code:'216',at:postals['216']});
 assert.ok(findPostal(postals,'abc').error);
 const gap=[...Array(3000).keys()].find(n=>n>100&&!postals[n]&&postals[n-1]);
 const missing=findPostal(postals,String(gap));
 assert.equal(missing.missing,String(gap));
 assert.ok(missing.near.includes(String(gap-1)),'the postal just below is offered');
 for(const near of missing.near){assert.ok(postals[near]);assert.ok(Math.abs(near-gap)<=10);}
});
test('Cayo Perico is on the map with its own postals, south east of the city',()=>{
 const cayo=Object.entries(postals).filter(([code])=>/^13\d\d$/.test(code));
 assert.ok(cayo.length>=40);
 for(const [,[x,y]] of cayo){assert.ok(x>postals['54'][0]&&y>postals['54'][1],'Cayo lies south east of Los Santos');assert.ok(hasTile(5,Math.floor(x/256),Math.floor(y/256)));}
 const bench=guide.locations.find(l=>l.id==='cayo-ammo');
 assert.equal(bench.postcode,'1355');
 assert.ok(Math.hypot(bench.pin[0]-postals['1355'][0],bench.pin[1]-postals['1355'][1])<60,'the Cayo bench is next to postal 1355');
});
test('the Cayo rob zone is shaded on the map, and a zone must be a real shape',()=>{
 const zone=guide.mapZones.find(z=>z.id==='cayo-rob-zone');
 assert.ok(zone.points.length>=3);
 for(const [x,y] of zone.points)assert.ok(x>postals['54'][0]&&y>postals['54'][1],'the zone is on Cayo');
 const inside=([px,py])=>{let hit=false;for(let i=0,j=zone.points.length-1;i<zone.points.length;j=i++){const [xi,yi]=zone.points[i],[xj,yj]=zone.points[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)hit=!hit;}return hit;};
 assert.ok(inside(guide.locations.find(l=>l.id==='cayo-ammo').pin),'the Cayo bench is inside the rob zone');
 assert.ok(!inside(postals['1310']),'the north of Cayo is outside it');
 const withZones=mapZones=>({...guide,mapZones});
 for(const bad of ['x',[{id:'a',title:'A',points:[[1,2],[3,4]]}],[{id:'A b',title:'A',points:[[1,2],[3,4],[5,6]]}],[{id:'a',title:'',points:[[1,2],[3,4],[5,6]]}],[{id:'a',title:'A',points:[[1,2],[3,4],[5,MAP_SIZE+1]]}]])
  assert.throws(()=>validateData(withZones(bad),[],{links:false}),/zone/i,JSON.stringify(bad));
 assert.equal(validateData(withZones([{id:'a',title:'A',points:[[1,2],[3,4],[5,6]]}]),[],{links:false}),true);
});
test('gangs have a name and a colour, and their turf is on the map with its own address',()=>{
 const ids=guide.gangs.map(g=>g.id);
 assert.equal(new Set(ids).size,ids.length);
 for(const g of guide.gangs){assert.ok(g.name.trim());assert.match(g.color,/^#[0-9a-f]{6}$/i,g.name);}
 assert.ok(guide.gangs.some(g=>g.name==='Madrazo'&&g.note==='Admins'));
 const turf=gangTurf(guide);
 assert.equal(turf.length,guide.gangTurf.length,'every gang area names a gang in the gangs list');
 assert.ok(turf.some(t=>t.gang.id==='madrazo'));
 for(const g of mappedGangs(guide)){
  assert.deepEqual(resolveRoute('#map/gang-'+g.id,guide,[]),{category:'map',gang:g.id});
  assert.equal(searchGuide(g.name,guide,[])[0]?.hash,'#map/gang-'+g.id,'searching '+g.name+' finds its turf');
 }
 assert.deepEqual(resolveRoute('#map/gang-nobody',guide,[]),{category:'map'});
 // Racing crews are not hostile: they are marked apart from the gangs, and search says so.
 const crews=mappedGangs(guide).filter(g=>g.kind==='racing').map(g=>g.id);
 assert.deepEqual(crews,['vice','nocturnal']);
 assert.equal(searchGuide('Vice',guide,[])[0]?.detail,'Racing crew area on the city map');
 // Madrazo's area is the Tongva Hills vineyard, around postal 911.
 const [x,y]=postals['911'],madrazo=turf.find(t=>t.gang.id==='madrazo').points;
 const xs=madrazo.map(p=>p[0]),ys=madrazo.map(p=>p[1]);
 assert.ok(x>Math.min(...xs)&&x<Math.max(...xs)&&y>Math.min(...ys)&&y<Math.max(...ys),'postal 911 is inside the Madrazo area');
 // An outline traced along both sides of a line comes out as a thin sliver with nothing inside to shade or click.
 // Real areas, even the long strip along a freeway, are far rounder than that.
 for(const t of turf){
  const p=t.points,edge=i=>p[(i+p.length-1)%p.length];
  const area=Math.abs(p.reduce((s,q,i)=>s+edge(i)[0]*q[1]-q[0]*edge(i)[1],0))/2;
  const perimeter=p.reduce((s,q,i)=>s+Math.hypot(q[0]-edge(i)[0],q[1]-edge(i)[1]),0);
  assert.ok(4*Math.PI*area/perimeter**2>.05,t.id+' encloses an area, not just a line');
 }
});
test('a gang needs a name and a #rrggbb colour, and an area must name a listed gang',()=>{
 const ok={id:'a',name:'A',color:'#123456'},area={id:'a-1',gang:'a',points:[[1,2],[3,4],[5,6]]};
 const check=(gangs,gangTurf)=>validateData({...guide,gangs,gangTurf},[],{links:false});
 assert.equal(check([ok],[area]),true);
 assert.equal(check([{...ok,outline:'#000000'}],[area]),true);
 assert.equal(check([{...ok,kind:'racing'}],[area]),true);
 for(const gang of [{...ok,color:'red'},{...ok,color:'#12345'},{...ok,name:''},{...ok,id:'A B'},{...ok,note:3},{...ok,outline:'black'},{...ok,outline:3},{...ok,kind:'drift'}])assert.throws(()=>check([gang],[]),/gang/i,JSON.stringify(gang));
 assert.throws(()=>check([ok,ok],[]),/gang/i);
 for(const bad of [{...area,gang:'b'},{...area,points:[[1,2],[3,4]]},{...area,points:[[1,2],[3,4],[5,MAP_SIZE+1]]}])assert.throws(()=>check([ok],[bad]),/gang area/i,JSON.stringify(bad));
 assert.throws(()=>check([ok],[area,area]),/gang area/i);
});
test('the map library ships with its licence, and the page loads it only when a map is shown',()=>{
 for(const file of ['map/leaflet-1.9.4.js','map/leaflet-1.9.4.css','map/LEAFLET-LICENSE.txt','map/sea.webp'])assert.ok(fs.existsSync(new URL(file,dist)),file);
 // app/citymap.js is the City map page and is loaded with the rest; map.js (the map itself) and the library are not.
 assert.doesNotMatch(fs.readFileSync(new URL('index.html',dist),'utf8'),/leaflet|"map\.js/);
});
