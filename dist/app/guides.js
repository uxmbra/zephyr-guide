// The written guides (substances, gathering, heists): the chooser above each, the chapters, and steps that can be ticked off.
import {SUBSTANCE_SECTIONS,GUIDE_SECTIONS,GUIDE_TEXT_FIELDS,GATHERING_METHODS,esc,stepKey} from '../core.js';
import {$,guide,recipes,S,hasGuideText,heistGuides,itemName,productName} from './state.js';
import {icon} from './ui.js';
import {photo,guideMap,bindPhotos} from './media.js';
import {currentHash,render} from './router.js';
const STEPS_KEY='zephyr-steps';
export function renderGatheringMethods(){
  const host=$('#gathering-methods');host.hidden=S.category!=='gathering';
  if(host.hidden){host.innerHTML='';return;}
  host.innerHTML=`<p class="eyebrow">GATHERING METHOD</p><div class="tier-options gathering-options" role="group" aria-label="Gathering method">${Object.entries(GATHERING_METHODS).map(([id,name])=>`<button data-gathering="${id}" aria-pressed="${S.gatheringMethod===id}"><span>${name}</span><small>${hasGuideText(guide.gatheringGuides?.[id])?'Read guide':'Details coming soon'}</small></button>`).join('')}</div>`;
  host.querySelectorAll('[data-gathering]').forEach(b=>b.onclick=()=>{S.gatheringMethod=b.dataset.gathering;render();host.querySelector(`[data-gathering="${S.gatheringMethod}"]`).focus();});
}
// Gathering has no recipes, so it shows the chosen method without the calculator or crafting plan.
export function renderGathering(){
  const entry=guide.gatheringGuides?.[S.gatheringMethod];
  if(hasGuideText(entry)){$('#content').innerHTML=`<article class="substance-guide"><header class="guide-intro"><p class="eyebrow">ZEPHYR RP · GATHERING GUIDE</p><h2>${esc(GATHERING_METHODS[S.gatheringMethod])}</h2><p class="muted">Your reference for this activity in the city.</p></header><div class="guide-chapters">${GUIDE_TEXT_FIELDS.map(key=>guideChapter(entry,key,'gathering')).join('')}</div></article>`;bindPhotos();return;}
  $('#content').innerHTML=`<div class="empty"><p class="eyebrow">THE GUIDE IS GROWING</p><h2>${esc(GATHERING_METHODS[S.gatheringMethod])}</h2><p class="muted">Locations, tools and yields for ${esc(GATHERING_METHODS[S.gatheringMethod])} have not been supplied yet.<br>Details will appear here as the guide expands.</p></div>`;
}
export function renderSubstanceSections(){
  const host=$('#substance-sections');host.hidden=S.category!=='substances';
  if(host.hidden){host.innerHTML='';return;}
  host.innerHTML=`<p class="eyebrow">SUBSTANCE GUIDES</p><div class="tier-options substance-options" role="group" aria-label="Substance section">${Object.entries(SUBSTANCE_SECTIONS).map(([id,name])=>`<button data-substance="${id}" aria-pressed="${S.substanceSection===id}"><span>${icon(guide.substanceGuides?.[id]?.icon)}${name}</span><small>${esc(substanceStatus(guide.substanceGuides?.[id]))}</small></button>`).join('')}</div>`;
  host.querySelectorAll('[data-substance]').forEach(b=>b.onclick=()=>{S.substanceSection=b.dataset.substance;S.selectedId=undefined;render();host.querySelector(`[data-substance="${S.substanceSection}"]`).focus();});
}
// A substance can carry a short status for its chooser button (such as "Disabled for now") and a notice shown at the top of its guide.
const substanceStatus=entry=>entry?.status?.trim()||(hasGuideText(entry)?'Read guide':'Details coming soon');
export function renderSubstanceGuide(){
  const entry=guide.substanceGuides?.[S.substanceSection]||{};
  $('#page-title').textContent='Substance guides';$('#breadcrumb').textContent='GUIDES';
  $('#page-description').textContent='Explore the in-city process, what to bring and where to go.';
  $('#content').innerHTML=`<article class="substance-guide"><header class="guide-intro"><p class="eyebrow">ZEPHYR RP · CITY GUIDE</p><h2>${icon(entry.icon,'medium')}${SUBSTANCE_SECTIONS[S.substanceSection]}</h2><p class="muted">${hasGuideText(entry)?'Your reference for this activity in the city.':entry.notice?.trim()?'More details will be added here when they are confirmed.':'This guide is ready for your city-specific information.'}</p></header>${entry.notice?.trim()?`<div class="guide-notice" role="note">${entry.notice.trim().split('\n').map(s=>s.trim()).filter(Boolean).map(line=>`<p>${esc(line)}</p>`).join('')}</div>`:''}${hasGuideText(entry)||!entry.notice?.trim()?`<div class="guide-chapters">${GUIDE_TEXT_FIELDS.map(key=>guideChapter(entry,key,'substance')).join('')}</div>`:''}</article>`;bindPhotos();
}
// A step line ending in a colon heads a group of steps, such as "Growing the weed:"; numbering restarts under each heading.
function stepGroups(lines){const groups=[];for(const line of lines){if(line.endsWith(':')&&line.length>1)groups.push({title:line.slice(0,-1),steps:[]});else{if(!groups.length)groups.push({title:'',steps:[]});groups.at(-1).steps.push(line);}}const page=currentHash(),done=stepsDone[page]||[],seen=new Set();const key=line=>{let k=stepKey(line);for(let n=2;seen.has(k);n++)k=stepKey(line)+'-'+n;seen.add(k);return k;};return `<div class="guide-steps" data-steps="${esc(page)}">${groups.map(g=>`${g.title?`<h4 class="step-group">${esc(g.title)}</h4>`:''}${g.steps.length?`<ol>${g.steps.map(line=>{const k=key(line);return `<li><label class="step-check"><input type="checkbox" data-step="${k}" ${done.includes(k)?'checked':''}><span>${esc(line)}</span></label></li>`;}).join('')}</ol>`:''}`).join('')}<p class="fine steps-progress"><span data-steps-progress>${stepsProgress(done.filter(k=>seen.has(k)).length,seen.size)}</span> <button type="button" class="quiet" data-steps-clear ${done.some(k=>seen.has(k))?'':'hidden'}>Start over</button></p></div>`;}
// Ticked steps are remembered per guide on this device, so a run can be picked up where it was left.
let stepsDone=(()=>{try{const saved=JSON.parse(localStorage.getItem(STEPS_KEY));return saved&&typeof saved==='object'&&!Array.isArray(saved)?Object.fromEntries(Object.entries(saved).filter(([,list])=>Array.isArray(list)).map(([page,list])=>[page,list.filter(k=>typeof k==='string').slice(0,200)])):{};}catch{return {};}})();
const stepsProgress=(done,total)=>done?`${done} of ${total} steps done.`:'Tick steps off as you go. Your place is saved on this device.';
function saveSteps(box){
  const boxes=[...box.querySelectorAll('[data-step]')],done=boxes.filter(b=>b.checked).map(b=>b.dataset.step);
  if(done.length)stepsDone[box.dataset.steps]=done;else delete stepsDone[box.dataset.steps];
  try{if(Object.keys(stepsDone).length)localStorage.setItem(STEPS_KEY,JSON.stringify(stepsDone));else localStorage.removeItem(STEPS_KEY);}catch{}
  box.querySelector('[data-steps-progress]').textContent=stepsProgress(done.length,boxes.length);box.querySelector('[data-steps-clear]').hidden=!done.length;
}
document.addEventListener('change',e=>{const box=e.target.matches?.('[data-step]')&&e.target.closest('[data-steps]');if(box)saveSteps(box);});
document.addEventListener('click',e=>{const clear=e.target.closest('[data-steps-clear]');if(!clear)return;const box=clear.closest('[data-steps]');box.querySelectorAll('[data-step]').forEach(b=>b.checked=false);saveSteps(box);box.querySelector('[data-step]')?.focus();});
function guideChapter(entry,key,prefix){const value=entry[key]||'';const lines=value.split('\n').map(s=>s.trim()).filter(Boolean);return `<section class="guide-chapter" id="${prefix}-${key}"><h3>${GUIDE_SECTIONS[key]}</h3>${lines.length?(key==='steps'?stepGroups(lines):key==='requirements'||key==='tips'?`<ul>${lines.map(line=>`<li>${esc(line)}</li>`).join('')}</ul>`:lines.map(line=>`<p>${esc(line)}</p>`).join('')):'<p class="muted">Details have not been supplied yet.</p>'}${key==='locations'&&entry.images?.length?`<div class="photos guide-photos">${entry.images.map(image=>image.pin?guideMap(entry,image):photo(image.src,image.alt,image.title||'',image.detail||'')).join('')}</div>`:''}</section>`;}
// Heist guides link to heist item recipes by ID; an item page lists every guide that uses any method for that item.
const guidesUsing=r=>heistGuides().filter(g=>(g.itemIds||[]).some(id=>{const linked=recipes.find(x=>x.id===id);return linked&&productName(linked)===productName(r);}));
// Links between guides and items are plain addresses, so the router selects the target and the back button works.
const heistItemLink=r=>`<a href="#heist/${esc(r.id)}" class="item-link">${esc(r.name)}</a>`;
const heistGuideLink=g=>`<a href="#heist-guides/${esc(g.id)}" class="item-link">${esc(g.name)}</a>`;
export function renderHeistGuide(){
  const guides=heistGuides();
  $('#breadcrumb').textContent='GUIDES';
  $('#page-description').textContent='Plan the job: what to bring, where to go and which heist items to craft.';
  if(!guides.length){$('#content').innerHTML=`<div class="empty"><p class="eyebrow">THE GUIDE IS GROWING</p><h2>Heist guides</h2><p class="muted">No heist guides have been supplied yet.<br>Each guide will link to the heist items it needs, and each item will link back to its guides.</p></div>`;return;}
  if(!guides.some(g=>g.id===S.heistGuideId))S.heistGuideId=guides[0].id;
  const entry=guides.find(g=>g.id===S.heistGuideId),items=(entry.itemIds||[]).map(id=>recipes.find(r=>r.id===id)).filter(Boolean);
  const itemsChapter=`<section class="guide-chapter" id="heist-guide-items"><h3>Heist items used</h3>${items.length?`<ul class="item-links">${items.map(r=>`<li>${heistItemLink(r)}<small>${esc(r.ingredients.map(i=>itemName(i.itemId)).join(' + '))}</small></li>`).join('')}</ul>`:'<p class="muted">No heist items have been linked to this guide yet.</p>'}</section>`;
  const chapters=GUIDE_TEXT_FIELDS.map(key=>guideChapter(entry,key,'heist-guide')+(key==='requirements'?itemsChapter:'')).join('');
  $('#content').innerHTML=`<div class="guide-picker"><p class="eyebrow">HEIST GUIDES</p><div class="tier-options heist-guide-options" role="group" aria-label="Heist guide">${guides.map(g=>`<button data-heist-guide="${esc(g.id)}" aria-pressed="${g.id===S.heistGuideId}"><span>${esc(g.name)}</span><small>${(g.itemIds||[]).length?(g.itemIds.length===1?'1 heist item':g.itemIds.length+' heist items'):'Read guide'}</small></button>`).join('')}</div></div><article class="substance-guide"><header class="guide-intro"><p class="eyebrow">ZEPHYR RP · HEIST GUIDE</p><h2>${esc(entry.name)}</h2><p class="muted">${GUIDE_TEXT_FIELDS.some(key=>entry[key]?.trim())?'Your reference for this job in the city.':'This guide is ready for your city-specific information.'}</p></header><div class="guide-chapters">${chapters}</div></article>`;
  document.querySelectorAll('[data-heist-guide]').forEach(b=>b.onclick=()=>{S.heistGuideId=b.dataset.heistGuide;render();document.querySelector(`[data-heist-guide="${S.heistGuideId}"]`).focus();});
  bindPhotos();
}
export function usedInGuides(r){const guides=guidesUsing(r);return `<nav class="used-in" aria-label="Heist guides that use ${esc(productName(r))}"><p class="eyebrow">USED IN HEIST GUIDES</p>${guides.length?`<ul class="item-links">${guides.map(g=>`<li>${heistGuideLink(g)}</li>`).join('')}</ul>`:'<p class="muted">Not linked to a heist guide yet.</p>'}</nav>`;}
