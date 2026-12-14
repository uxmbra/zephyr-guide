import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,combinePlan,validPin} from '../dist/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json'),bm=read('blackmarket.json');
test('five blackmarket guns are valid, single output and use the bench near postal 2001',()=>{
 assert.equal(validateData(guide,bm),true);
 assert.deepEqual(bm.map(r=>r.name),['ST84 Skullnsword','M4A1 Arctic White','BAS-P Red','VX84 Whity','Revolver Whity']);
 assert.ok(bm.every(r=>r.categoryId==='blackmarket'&&r.outputQuantity===1&&r.benchId==='blackmarket-2001'));
 const bench=guide.benches.find(b=>b.id==='blackmarket-2001'),loc=guide.locations.find(l=>l.id===bench.locationId);
 assert.equal(loc.postcode,'2001');
 assert.ok(validPin(loc.pin),loc.id+' needs a pin on the city map');
 assert.ok(bench.image&&fs.existsSync(new URL('../dist/'+bench.image,import.meta.url)),bench.image);
});
test('blackmarket quantities match the supplied recipes',()=>{
 assert.deepEqual(bm.map(r=>r.ingredients.map(i=>[i.itemId,i.quantity])),[
  [['skull-n-sword-blueprint',1],['iron',420],['steel',350],['rubber',60],['plastic',85],['silver-ingot',40],['zephyr-lubricant-spray',2]],
  [['m4a1-arctic-white-blueprint',1],['iron',420],['steel',350],['rubber',200],['brass',135],['zephyr-lubricant-spray',4],['gold-ingot',50]],
  [['bas-p-blueprint',1],['iron',420],['steel',350],['rubber',60],['plastic',85],['silver-ingot',40],['zephyr-lubricant-spray',2]],
  [['vx84-machine-pistol-blueprint',1],['iron',420],['steel',350],['rubber',60],['plastic',85],['silver-ingot',40],['zephyr-lubricant-spray',2],['gold-ingot',20]],
  [['white-revolver-blueprint',1],['iron',420],['steel',350],['rubber',60],['plastic',85],['silver-ingot',40],['zephyr-lubricant-spray',2]],
 ]);
 assert.equal(new Set(bm.map(r=>r.ingredients[0].itemId)).size,5);
 const totals=combinePlan(bm,[{recipeId:'blackmarket-m4a1-arctic-white',quantity:1},{recipeId:'blackmarket-vx84-whity',quantity:2}]);
 assert.equal(totals.find(i=>i.itemId==='gold-ingot').quantity,90);
 assert.equal(totals.find(i=>i.itemId==='iron').quantity,1260);
});
test('blackmarket craft times are marked as not yet known',()=>{
 assert.ok(bm.every(r=>r.craftTimeSeconds===null&&guide.pendingCraftTimeRecipeIds.includes(r.id)));
});
