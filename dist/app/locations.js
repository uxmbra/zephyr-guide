// Locations & benches: every crafting location with its map, bench photo and notes.
import {esc} from '../core.js';
import {$,guide,recipes} from './state.js';
import {postalLabel,postalTag,warningBanner} from './ui.js';
import {photo,locationMap,bindPhotos} from './media.js';
import {navigate} from './router.js';
export function renderLocations(){
  const locations=guide.locations.map(location=>{const benches=guide.benches.filter(b=>b.locationId===location.id);return {location,benches,title:benches.length===1?benches[0].name:location.name};}).sort((a,b)=>a.title.localeCompare(b.title,'en',{numeric:true}));
  $('#page-description').textContent=`${locations.length} locations · Each entry pairs its map with its bench photo. Sorted by name.`;
  const jump=locations.length>2?`<nav class="location-jump" aria-label="Jump to a location"><p class="eyebrow">JUMP TO</p><ul class="item-links">${locations.map(({location:l,title})=>`<li><a class="item-link" href="#locations/${esc(l.id)}">${esc(title)} <small>${/\d/.test(l.postcode)?esc(l.postcode):'No postal'}</small></a></li>`).join('')}</ul></nav>`:'';
  $('#content').innerHTML=jump+locations.map(({location:l,benches,title})=>`<section class="location-section location-entry" id="location-${esc(l.id)}" aria-label="${esc(title)} — ${postalLabel(l).toLowerCase()} ${esc(l.postcode)}"><div class="section-header"><div><p class="eyebrow">CRAFTING LOCATION</p><h2>${esc(title)}</h2></div>${postalTag(l)}</div><div class="photos">${locationMap(l,'Map location')}${benches.map(b=>photo(b.image,b.imageAlt,benches.length===1?'Bench & surroundings':b.name,postalLabel(l)+' '+l.postcode)).join('')}</div><div class="location-entry-footer"><div>${warningBanner(l)}${l.notes?`<p class="location-notes">${esc(l.notes)}</p>`:''}${benches.filter(b=>b.notes).map(b=>`<p class="location-notes">${benches.length>1?esc(b.name)+': ':''}${esc(b.notes)}</p>`).join('')}</div><div class="location-entry-actions">${benches.filter(b=>recipes.some(r=>r.benchId===b.id)).map(b=>`<button data-bench="${esc(b.id)}">${benches.length===1?'View recipes':'View '+esc(b.name)+' recipes'}</button>`).join('')}</div></div></section>`).join('')||'<div class="empty">No locations added yet.</div>';
  bindPhotos();
  document.querySelectorAll('[data-bench]').forEach(b=>b.onclick=()=>{const r=recipes.find(r=>r.benchId===b.dataset.bench);navigate('#'+r.categoryId+'/'+r.id);});
}
