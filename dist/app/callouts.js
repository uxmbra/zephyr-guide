// The Callouts page: the names players use on comms for each part of the map, on a map of their own (no pins, gang turf or
// rob zones), with a list to jump to each one, a filter, and a postal finder that says which callout a postal is in.
import {esc,calloutAreas,calloutRegions,calloutAt} from '../core.js';
import {$,guide,S,EDITING} from './state.js';
import {copyText} from './ui.js';
import {mapModule} from './media.js';
// How far outside every area a postal can be and still be called "near" the closest callout, in map pixels.
const NEAR=160;
let calloutMap=null;
export function renderCallouts(){
  const callouts=calloutAreas(guide),existing=$('#callout-map');
  // Moving between callouts on this page (Back, Forward, a link) keeps the map that is already open and just moves it.
  if(existing?.isConnected&&calloutMap){showCalloutSub();return;}
  calloutMap=null;
  if(!callouts.length){$('#content').innerHTML='<div class="empty">No callouts added yet.</div>';return;}
  const regions=calloutRegions(guide);
  $('#content').innerHTML=`<section class="city-map callout-page" aria-label="Callouts"><div class="city-map-tools"><form id="callout-postal-form" class="postal-form" role="search" autocomplete="off"><label for="callout-postal-input">Which callout is a postal in?</label><div class="postal-row"><input id="callout-postal-input" type="text" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="e.g. 1355" enterkeyhint="search"><button class="primary" type="submit">Find</button></div><p id="callout-postal-status" class="muted" role="status" aria-live="polite">Type a postal to see the callout it is in.</p></form><div class="postal-form"><label for="callout-filter">Find a callout</label><input id="callout-filter" type="search" placeholder="e.g. docks" autocomplete="off" enterkeyhint="search"></div><nav class="map-places" aria-label="Callouts">${regions.map(r=>`<div class="map-place-group callout-group"><p class="eyebrow">${esc(r.name).toUpperCase()} · ${r.callouts.length}</p><ul>${[...r.callouts].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})).map(c=>`<li data-callout-keys="${esc([c.name,...(c.aliases||[])].join(' ').toLowerCase())}"><button type="button" data-callout="${esc(c.id)}"><span class="map-dot map-dot-callout" aria-hidden="true"></span><span>${esc(c.name)}${c.aliases?.length||c.note?`<small>${esc(c.aliases?.length?'Also '+c.aliases.join(', '):c.note)}</small>`:''}</span></button></li>`).join('')}</ul></div>`).join('')}<p id="callout-none" class="muted" hidden>No callout has that name.</p></nav>${EDITING?'<p id="callout-coords" class="map-coords">Click the map to read a spot as a pin: <code>[x, y]</code>.</p>':''}</div><div class="city-map-frame"><div class="live-map city-map-canvas" id="callout-map" role="region" aria-label="Map of ${callouts.length} callouts"></div></div></section>`;
  const el=$('#callout-map');
  mapModule().then(m=>m.createMap(el,{callouts,mode:'full',onCallout:c=>setCalloutSub(c.id),
    onPick:EDITING?(x,y)=>{$('#callout-coords').innerHTML=`Pin for that spot: <code>[${x}, ${y}]</code> <button type="button" class="quiet" id="copy-callout-coords">Copy</button>`;$('#copy-callout-coords').onclick=()=>copyText(`[${x}, ${y}]`,'Pin copied.','Copying is blocked here.');}:null}).then(handle=>{if(handle&&el.isConnected){calloutMap=handle;showCalloutSub();}})).catch(()=>{el.classList.add('map-failed');el.dataset.message='The map could not load. Refresh to try again.';});
  document.querySelectorAll('[data-callout]').forEach(b=>b.onclick=()=>{setCalloutSub(b.dataset.callout);calloutMap?.focusCallout(b.dataset.callout);if(matchMedia('(max-width: 1000px)').matches)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});});
  $('#callout-filter').oninput=e=>filterCallouts(e.target.value);
  $('#callout-postal-form').onsubmit=e=>{e.preventDefault();findCalloutForPostal($('#callout-postal-input').value);};
}
// Shows only the callouts whose name (or other name) has every word typed.
function filterCallouts(text){
  const words=String(text).toLowerCase().trim().split(/\s+/).filter(Boolean);let shown=0;
  document.querySelectorAll('[data-callout-keys]').forEach(li=>{li.hidden=!words.every(w=>li.dataset.calloutKeys.includes(w));if(!li.hidden)shown++;});
  document.querySelectorAll('.callout-group').forEach(g=>{g.hidden=!g.querySelector('li:not([hidden])');});
  $('#callout-none').hidden=shown>0;
}
// Keeps the address in step with what the map shows, without adding a stop to the tab's history each time.
function setCalloutSub(sub){if(S.category!=='callouts'||!location.hash.startsWith('#callouts'))return;S.calloutSub=sub;const hash='#callouts'+(sub?'/'+sub:'');if(location.hash!==hash)history.replaceState(history.state,'',hash);}
function showCalloutSub(){
  if(!calloutMap)return;
  if(S.calloutSub.startsWith('postal-')){const code=S.calloutSub.slice(7);$('#callout-postal-input').value=code;findCalloutForPostal(code);}
  else if(S.calloutSub)calloutMap.focusCallout(S.calloutSub);
}
async function findCalloutForPostal(code){
  const statusLine=$('#callout-postal-status');
  try{
    const m=await mapModule(),index=await m.postalIndex(),found=m.findPostal(index,code);
    if(!statusLine.isConnected)return;
    if(found.error){statusLine.textContent=found.error;return;}
    if(found.missing){statusLine.textContent=`Postal ${found.missing} isn’t on the map.${found.near.length?' Close by: '+found.near.join(' or ')+'.':''}`;return;}
    const spot=calloutAt(guide,found.at,NEAR);
    statusLine.innerHTML=spot?`Postal ${esc(found.code)} is ${spot.inside?'in':'near'} <button type="button" class="link-button" data-callout-link="${esc(spot.callout.id)}">${esc(spot.callout.name)}</button>.`:`Postal ${esc(found.code)} isn’t in any callout yet. It is ringed on the map.`;
    statusLine.querySelector('[data-callout-link]')?.addEventListener('click',e=>{setCalloutSub(e.target.dataset.calloutLink);calloutMap?.focusCallout(e.target.dataset.calloutLink);});
    setCalloutSub('postal-'+found.code);
    calloutMap?.showPostal(found.code,found.at);
  }catch{if(statusLine.isConnected)statusLine.textContent='The postal finder needs a connection the first time it is used.';}
}
