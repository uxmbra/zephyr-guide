import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,AMMO_METHODS,locationWarnings,warningTitles} from '../dist/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json'),ammo=read('ammo.json');
test('ammo recipes are split into Mainland and Cayo crafting methods',()=>{
 assert.deepEqual(AMMO_METHODS,{mainland:'Mainland',cayo:'Cayo'});
 assert.equal(validateData(guide,ammo),true);
 assert.deepEqual(ammo.filter(r=>r.method==='mainland').map(r=>r.name),['9mm','.38 LC','.44 Magnum','5.56x45','.45 ACP','.50 AE','12 Gauge']);
 assert.deepEqual(ammo.filter(r=>r.method==='cayo').map(r=>[r.name,r.outputQuantity,r.craftTimeSeconds,r.ingredients.map(i=>i.itemId+':'+i.quantity).join(',')]),[
  ['9mm',120,30,'bullet-casings:60,brass:60,gun-powder:60,copper:60'],
  ['.38 LC',40,60,'steel:20,brass:20,gun-powder:20,copper:20'],
  ['.44 Magnum',40,60,'steel:10,brass:10,gun-powder:10,copper:10'],
  ['5.56x45',120,20,'bullet-casings:60,brass:90,gun-powder:90,copper:90'],
  ['.45 ACP',120,30,'bullet-casings:60,brass:60,gun-powder:60,copper:60'],
  ['.50 AE',120,30,'bullet-casings:60,brass:60,gun-powder:60,copper:60'],
  ['12 Gauge',40,60,'steel:20,brass:20,gun-powder:20,copper:20']]);
 assert.ok(ammo.filter(r=>r.method==='cayo').every(r=>r.benchId==='cayo-ammo'));
 const bench=guide.benches.find(b=>b.id==='cayo-ammo'),loc=guide.locations.find(l=>l.id===bench.locationId);
 assert.equal(loc.postcode,'1355');assert.equal(loc.postcodeType,'closest');
 const mainland=guide.locations.find(l=>l.id==='mainland-938');
 // Both ammo benches are locked to the leadership of the gangs holding the ammo vendors; Cayo is in the rob zone as well.
 assert.deepEqual(locationWarnings(mainland).map(w=>w.title),['Leadership only']);
 assert.deepEqual(locationWarnings(loc).map(w=>w.title),['Leadership only','Rob zone']);
 for(const l of [mainland,loc])assert.match(l.warnings[0].text,/leadership of the gangs that hold the ammo vendors/);
 // It is not yet known whether these benches stay or are replaced by new ones, and both say so.
 for(const l of [mainland,loc])assert.match(l.warnings[0].text,/don't know yet if this bench will stay/);
 assert.match(loc.warnings[1].text,/rob zone/i);
 assert.equal(warningTitles(loc),'Leadership only · Rob zone');
 assert.equal(warningTitles({}),'');
 const withLoc=change=>({...guide,locations:guide.locations.map(l=>l.id===loc.id?{...l,...change}:l)});
 for(const warnings of ['Rob zone',[{title:'Rob zone'}],[{title:'',text:'x'}],[{title:'x',text:' '}],[{title:1,text:'x'}],[null]])assert.throws(()=>validateData(withLoc({warnings}),ammo),JSON.stringify(warnings));
 // The old single warning fields would be ignored by the pages, so they are refused rather than silently dropped.
 assert.throws(()=>validateData(withLoc({warning:'Old style'}),ammo),/warnings list/);
 assert.throws(()=>validateData(withLoc({warningTitle:'Old style'}),ammo),/warnings list/);
 assert.equal(validateData(withLoc({warnings:[]}),ammo),true);
 for(const method of [undefined,null,'','island','Mainland'])assert.throws(()=>validateData(guide,[{...ammo[0],method}]));
 for(const method of Object.keys(AMMO_METHODS))assert.equal(validateData(guide,[{...ammo[0],method}]),true);
});
