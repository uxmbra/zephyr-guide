import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,validPin} from '../dist/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json');
const withImages=images=>({...guide,substanceGuides:{...guide.substanceGuides,cocaine:{...guide.substanceGuides.cocaine,images}}});
test('cocaine guide has every section and its images exist',()=>{
 assert.equal(validateData(guide,[]),true);
 const cocaine=guide.substanceGuides.cocaine;
 for(const key of ['overview','requirements','locations','steps','tips'])assert.ok(cocaine[key].trim(),key);
 assert.equal(cocaine.steps.split('\n').length,8);
 for(const image of cocaine.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
});
test('substance guide images must be safe paths',()=>{
 for(const images of ['images/a.webp',[{}],[{src:'http://example.com/a.png'}],[{src:'../a.png'}],[{src:'images/a.webp',title:3}]])assert.throws(()=>validateData(withImages(images),[]));
 assert.equal(validateData(withImages([{src:'images/a.webp',title:'A'}]),[]),true);
});
test('weed guide has every section, grouped steps and its images exist',()=>{
 const weed=guide.substanceGuides.weed;
 for(const key of ['overview','requirements','locations','steps','tips'])assert.ok(weed[key].trim(),key);
 const headings=weed.steps.split('\n').filter(line=>line.endsWith(':'));
 assert.deepEqual(headings,['Growing the weed:','Bagging the weed:']);
 assert.equal(weed.images.length,7);
 for(const image of weed.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
});
test('meth and lsd carry a status and notice instead of an empty guide',()=>{
 const {meth,lsd}=guide.substanceGuides;
 assert.equal(meth.status,'Disabled for now');assert.match(meth.notice,/disabled/);
 assert.equal(lsd.status,'Syndicated Org drug');assert.match(lsd.notice,/Syndicates/);
 const withMeth=meth=>({...guide,substanceGuides:{...guide.substanceGuides,meth}});
 assert.throws(()=>validateData(withMeth({...meth,status:3}),[]));
 assert.throws(()=>validateData(withMeth({...meth,status:'x'.repeat(41)}),[]));
 assert.throws(()=>validateData(withMeth({...meth,notice:['a']}),[]));
});
