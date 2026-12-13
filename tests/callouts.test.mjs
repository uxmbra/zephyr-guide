import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,resolveRoute,searchGuide,calloutAreas,calloutRegions,calloutAt,insideArea,EXTRA_PAGES,mapPlaces,homeSections,pageShown} from '../dist/core.js';
const dist=new URL('../dist/',import.meta.url);
const published=JSON.parse(fs.readFileSync(new URL('data/guide.json',dist)));
// The page can be hidden in guide.json (hiddenPages) while outlines are being made; these tests check it as if it were shown.
const guide={...published,hiddenPages:(published.hiddenPages||[]).filter(id=>id!=='callouts')};
const postals=JSON.parse(fs.readFileSync(new URL('map/postals.json',dist)));
const read=file=>fs.readFileSync(new URL(file,dist),'utf8');
const area=points=>Math.abs(points.reduce((sum,[x0,y0],i)=>{const [x1,y1]=points[(i+1)%points.length];return sum+x0*y1-x1*y0;},0))/2;

test('every callout is a real area with its own name and address',()=>{
 const callouts=calloutAreas(guide);
 assert.equal(callouts.length,guide.callouts.length,'every callout needs at least three points on the map');
 assert.ok(callouts.length>=30);
 for(const c of callouts){
  assert.ok(area(c.points)>2000,`Callout ${c.id} is a sliver; check its points`);
  assert.deepEqual(resolveRoute('#callouts/'+c.id,guide,[]),{category:'callouts',callout:c.id});
 }
 // Two callouts can share a name (there are two helipads on Cayo); each then needs a note saying which one it is.
 const names=new Map();for(const c of callouts)names.set(c.name,[...(names.get(c.name)||[]),c]);
 for(const [name,list] of names)if(list.length>1)for(const c of list)assert.ok(c.note,`There is more than one "${name}" callout, so ${c.id} needs a note saying which one it is.`);
});
test('callouts do not overlap, so a spot is only ever in one',()=>{
 const callouts=calloutAreas(guide);
 // Every corner of an area may sit on a neighbour's edge, but not well inside it.
 for(const a of callouts)for(const b of callouts){
  if(a===b)continue;
  const deep=a.points.filter(p=>insideArea(b.points,p)&&!a.points.some(q=>q!==p&&Math.hypot(q[0]-p[0],q[1]-p[1])<1)&&[[-6,0],[6,0],[0,-6],[0,6]].every(([dx,dy])=>insideArea(b.points,[p[0]+dx,p[1]+dy])));
  assert.equal(deep.length,0,`Callout ${a.id} reaches into ${b.id}`);
 }
});
test('the Callouts page has its own address and its own map, apart from the city map',()=>{
 assert.equal(EXTRA_PAGES.callouts,'Callouts');
 assert.deepEqual(resolveRoute('#callouts',guide,[]),{category:'callouts'});
 assert.deepEqual(resolveRoute('#callouts/postal-1355',guide,[]),{category:'callouts',postal:'1355'});
 assert.deepEqual(resolveRoute('#callouts/no-such-place',guide,[]),{category:'callouts'});
 assert.ok(!mapPlaces(guide).some(p=>p.group==='callouts'),'callouts stay off the city map');
 const app=read('app.js'),page=read('app/callouts.js'),media=read('app/media.js');
 assert.match(app,/callouts:renderCallouts/);
 assert.match(page,/createMap\(el,\{callouts,/,'the Callouts page draws its map in callouts mode');
 assert.doesNotMatch(media,/callout/,'small maps inside other pages never show callouts');
 assert.match(read('index.html'),/<link rel="modulepreload" href="app\/callouts\.js">/);
});
test('a postal finds the callout it is in',()=>{
 assert.equal(calloutAt(guide,postals['1355'])?.callout.id,'mansion');
 assert.equal(calloutAt(guide,postals['1355']).inside,true);
 // A postal in the city is nowhere near Cayo, so it is in no callout yet.
 assert.equal(calloutAt(guide,postals['216'],160),null);
 // Just off the coast is "near" the closest callout.
 const square={...guide,callouts:[{id:'box',name:'Box',points:[[100,100],[200,100],[200,200],[100,200]]}]};
 assert.deepEqual(calloutAt(square,[150,150]),{callout:square.callouts[0],inside:true});
 assert.deepEqual(calloutAt(square,[250,150],60),{callout:square.callouts[0],inside:false});
 assert.equal(calloutAt(square,[250,150],40),null);
 // Most Cayo postals are in a callout.
 const cayo=Object.entries(postals).filter(([code])=>/^13\d\d$/.test(code)),found=cayo.filter(([,at])=>calloutAt(guide,at,160));
 assert.ok(found.length>=cayo.length*.9,`only ${found.length} of ${cayo.length} Cayo postals are in or near a callout`);
});
test('callouts are listed by region and can be searched by name or other name',()=>{
 assert.deepEqual(calloutRegions(guide).map(r=>r.name),['Cayo Perico']);
 const hit=searchGuide('big docks',guide,[]);
 assert.equal(hit[0].hash,'#callouts/big-docks');
 const aliased={...guide,callouts:[{id:'legion',name:'Legion',aliases:['Legion Square'],points:[[0,0],[10,0],[0,10]]}]};
 assert.equal(searchGuide('legion square',aliased,[])[0].hash,'#callouts/legion');
 assert.ok(searchGuide('callouts',guide,[]).some(r=>r.hash==='#callouts'));
});
test('callouts in guide.json are checked',()=>{
 const check=callouts=>validateData({...guide,callouts},[],{links:false});
 const ok={id:'a',name:'A',points:[[0,0],[10,0],[0,10]]};
 assert.doesNotThrow(()=>check([ok,{...ok,id:'b',region:'City',aliases:['Bee'],note:'The other one.'}]));
 assert.throws(()=>check([ok,ok]),/own id/);
 assert.throws(()=>check([{...ok,name:' '}]),/needs a name/);
 assert.throws(()=>check([{...ok,points:[[0,0],[1,1]]}]),/three points/);
 assert.throws(()=>check([{...ok,points:[[0,0],[1,1],[99999,1]]}]),/three points/);
 assert.throws(()=>check([{...ok,aliases:'Bee'}]),/aliases/);
 assert.throws(()=>check([{...ok,colour:'#ffffff'}]),/unknown field: colour/);
 assert.throws(()=>check({}),/must be a list/);
});
test('the Callouts page can be hidden without losing its data',()=>{
 const hidden={...guide,hiddenPages:['callouts']};
 assert.equal(pageShown(hidden,'callouts'),false);
 assert.deepEqual(resolveRoute('#callouts/big-docks',hidden,[]),{category:'home'});
 assert.ok(!homeSections(hidden).some(g=>g.ids.includes('callouts')));
 assert.ok(!searchGuide('big docks',hidden,[]).some(r=>r.hash.startsWith('#callouts')));
 assert.ok(!searchGuide('callouts',hidden,[]).some(r=>r.hash.startsWith('#callouts')));
 assert.match(fs.readFileSync(new URL('app/router.js',dist),'utf8'),/\.filter\(id=>pageShown\(guide,id\)\)/,'the menu leaves hidden pages out');
 assert.doesNotThrow(()=>validateData(hidden,[],{links:false}));
 assert.throws(()=>validateData({...guide,hiddenPages:['home']},[],{links:false}),/hiddenPages/);
 assert.throws(()=>validateData({...guide,hiddenPages:'callouts'},[],{links:false}),/hiddenPages/);
});
