import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateData,GATHERING_METHODS,validPin} from '../dist/core.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name,import.meta.url)));
const guide=read('guide.json');
const withGathering=gatheringGuides=>({...guide,gatheringGuides});
test('metal detecting guide has its steps and its images exist',()=>{
 assert.equal(validateData(guide,[]),true);
 const metal=guide.gatheringGuides['metal-detecting'];
 for(const key of ['overview','requirements','locations','steps'])assert.ok(metal[key].trim(),key);
 assert.equal(metal.steps.split('\n').length,7);
 for(const image of metal.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
});
test('hobo camps has its own tab beside bin diving, with every photo',()=>{
 assert.deepEqual(Object.keys(GATHERING_METHODS).slice(0,2),['hobo-camps','bin-diving']);
 const hobo=guide.gatheringGuides['hobo-camps'];
 for(const key of ['overview','requirements','locations','steps','tips'])assert.ok(hobo[key].trim(),key);
 assert.equal(hobo.images.length,8);
 for(const image of hobo.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
});
test('bin diving guide has its steps and its images exist',()=>{
 const bins=guide.gatheringGuides['bin-diving'];
 for(const key of ['overview','requirements','locations','steps','tips'])assert.ok(bins[key].trim(),key);
 assert.equal(bins.steps.split('\n').length,4);
 for(const image of bins.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
});
test('recycling centre guide covers both options and its images exist',()=>{
 const recycling=guide.gatheringGuides['recycling-centre'];
 for(const key of ['overview','requirements','locations','steps','tips'])assert.ok(recycling[key].trim(),key);
 assert.equal(recycling.steps.split('\n').length,7);
 assert.equal(recycling.images.length,6);
 for(const image of recycling.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
 assert.deepEqual(Object.keys(guide.gatheringGuides).sort(),Object.keys(GATHERING_METHODS).sort());
});
test('scrap yard guide has its steps and its map exists',()=>{
 const scrap=guide.gatheringGuides['scrap-yard'];
 for(const key of ['overview','requirements','locations','steps','tips'])assert.ok(scrap[key].trim(),key);
 assert.equal(scrap.steps.split('\n').length,6);
 for(const image of scrap.images)assert.ok(image.pin?validPin(image.pin):fs.existsSync(new URL('../dist/'+image.src,import.meta.url)),image.src||image.title);
});
test('gathering guides only use known methods and plain sections',()=>{
 for(const guides of [[],{'gold-panning':{}},{'scrap-yard':{steps:3}},{'scrap-yard':{extra:''}},{'scrap-yard':{images:[{src:'../a.png'}]}}])assert.throws(()=>validateData(withGathering(guides),[]));
 assert.equal(validateData(withGathering({'scrap-yard':{overview:'Bring a crowbar'}}),[]),true);
});
