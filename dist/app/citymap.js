// The City map page: every place with a pin, filters by kind, a list to jump to each one and a postal finder.
import {esc,mapPlaces,mappedGangs} from '../core.js';
import {$,guide,S,EDITING} from './state.js';
import {postalLabel,copyText} from './ui.js';
import {mapModule,mapPopup} from './media.js';
const MAP_GROUPS={crafting:'Crafting','substances':'Substance guides','gathering':'Gathering','heist-guides':'Heist guides'};
let cityMap=null;
export function renderCityMap(){
  const places=mapPlaces(guide),existing=$('#city-map');
  // Moving between places on this page (Back, Forward, a link) keeps the map that is already open and just moves it.
  if(existing?.isConnected&&cityMap){showMapSub();return;}
  const groups=Object.keys(MAP_GROUPS).filter(g=>places.some(p=>p.group===g)),mapped=mappedGangs(guide),gangs=mapped.filter(g=>g.kind!=='racing'),crews=mapped.filter(g=>g.kind==='racing');
  $('#content').innerHTML=`<section class="city-map" aria-label="City map"><div class="city-map-tools"><form id="postal-form" class="postal-form" role="search" autocomplete="off"><label for="postal-input">Find a postal</label><div class="postal-row"><input id="postal-input" type="text" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="e.g. 216" enterkeyhint="search"><button class="primary" type="submit">Find</button></div><p id="postal-status" class="muted" role="status" aria-live="polite">Every postal number printed on the map can be found here.</p></form>${groups.length>1||mapped.length?`<div class="map-filters" role="group" aria-label="Show on the map">${groups.map(g=>`<button type="button" class="map-filter map-filter-${g}" data-map-group="${g}" aria-pressed="true"><span class="map-dot" aria-hidden="true"></span>${MAP_GROUPS[g]}</button>`).join('')}${gangs.length?'<button type="button" class="map-filter map-filter-turf" id="map-turf-toggle" aria-pressed="true"><span class="map-dot" aria-hidden="true"></span>Gang turf</button>':''}${crews.length?'<button type="button" class="map-filter map-filter-crew" id="map-crew-toggle" aria-pressed="true"><span class="map-dot" aria-hidden="true"></span>Racing crews</button>':''}</div>`:''}${guide.mapZones?.length?`<p class="map-zone-note"><span class="map-zone-swatch" aria-hidden="true"></span>Red areas are rob zones. Anything you carry there can be taken.</p>`:''}<nav class="map-places" aria-label="Places on the map">${turfList(gangs,'map-gangs','turf','GANG TURF')}${turfList(crews,'map-crews','crews','RACING CREWS','Not hostile')}${groups.map(g=>`<div class="map-place-group" data-group="${g}"><p class="eyebrow">${esc(MAP_GROUPS[g]).toUpperCase()}</p><ul>${places.filter(p=>p.group===g).map(p=>`<li><button type="button" data-map-place="${esc(p.id)}"><span class="map-dot map-dot-${g}" aria-hidden="true"></span><span>${esc(p.title)}<small>${esc(p.group==='crafting'?(p.postcode?postalLabel(p)+' '+p.postcode:'No postal'):p.kicker)}</small></span></button></li>`).join('')}</ul></div>`).join('')}</nav>${EDITING?'<p id="map-coords" class="map-coords">Click the map to read a spot as a pin: <code>[x, y]</code>.</p>':''}</div><div class="city-map-frame"><div class="live-map city-map-canvas" id="city-map" role="region" aria-label="Interactive city map with ${places.length} places"></div></div></section>`;
  const el=$('#city-map');
  cityMap=null;
  mapModule().then(m=>m.createMap(el,{places:places.map(p=>({...p,label:p.title})),mode:'full',popup:mapPopup,onFocus:p=>setMapSub(p.id),
    onPick:EDITING?(x,y)=>{$('#map-coords').innerHTML=`Pin for that spot: <code>[${x}, ${y}]</code> <button type="button" class="quiet" id="copy-coords">Copy</button>`;$('#copy-coords').onclick=()=>copyText(`[${x}, ${y}]`,'Pin copied.','Copying is blocked here.');}:null}).then(handle=>{if(handle&&el.isConnected){cityMap=handle;showMapSub();}})).catch(()=>{el.classList.add('map-failed');el.dataset.message='The map could not load. Refresh to try again.';});
  document.querySelectorAll('[data-map-place]').forEach(b=>b.onclick=()=>{setMapSub(b.dataset.mapPlace);cityMap?.focus(b.dataset.mapPlace);if(matchMedia('(max-width: 1000px)').matches)$('#city-map').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});});
  document.querySelectorAll('[data-map-group]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');const shown=new Set([...document.querySelectorAll('[data-map-group][aria-pressed="true"]')].map(x=>x.dataset.mapGroup));cityMap?.filter(p=>shown.has(p.group));document.querySelectorAll('.map-place-group:not(.map-gangs):not(.map-crews)').forEach(g=>{g.hidden=!shown.has(g.dataset.group);});});
  document.querySelectorAll('[data-map-gang]').forEach(b=>b.onclick=()=>{setMapSub('gang-'+b.dataset.mapGang);showTurf(true,kindOf(b.dataset.mapGang));cityMap?.focusGang(b.dataset.mapGang);if(matchMedia('(max-width: 1000px)').matches)$('#city-map').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});});
  $('#map-turf-toggle')?.addEventListener('click',()=>showTurf($('#map-turf-toggle').getAttribute('aria-pressed')!=='true'));
  $('#map-crew-toggle')?.addEventListener('click',()=>showTurf($('#map-crew-toggle').getAttribute('aria-pressed')!=='true','racing'));
  $('#postal-form').onsubmit=e=>{e.preventDefault();findPostalOnMap($('#postal-input').value);};
}
// The list of gangs, or of racing crews, that have an area on the map. Each button flies to its area.
const turfList=(list,className,group,title,note)=>list.length?`<div class="map-place-group ${className}" data-group="${group}"><p class="eyebrow">${title}</p><ul>${list.map(g=>`<li><button type="button" data-map-gang="${esc(g.id)}"><span class="map-swatch" style="background:${esc(g.color)}${g.outline?';box-shadow:inset 0 0 0 2px '+esc(g.outline):''}" aria-hidden="true"></span><span>${esc(g.name)}${g.note||note?`<small>${esc(g.note||note)}</small>`:''}</span></button></li>`).join('')}</ul></div>`:'';
const kindOf=id=>(guide.gangs||[]).find(g=>g.id===id)?.kind==='racing'?'racing':'gang';
// Gang turf (or racing crews, with kind 'racing') on or off, with the button and the list following.
function showTurf(show,kind='gang'){const racing=kind==='racing',button=$(racing?'#map-crew-toggle':'#map-turf-toggle');if(button)button.setAttribute('aria-pressed',String(show));const list=document.querySelector(racing?'.map-crews':'.map-gangs');if(list)list.hidden=!show;cityMap?.showTurf(show,kind);}
// Keeps the address in step with what the map shows, without adding a stop to the tab's history for every pin.
// The map reports its focus a moment after it opens; by then the visitor may be on another page, whose address must be left alone.
function setMapSub(sub){if(S.category!=='map'||!location.hash.startsWith('#map'))return;S.mapSub=sub;const hash='#map'+(sub?'/'+sub:'');if(location.hash!==hash)history.replaceState(history.state,'',hash);}
function showMapSub(){
  if(!cityMap)return;
  if(S.mapSub.startsWith('postal-')){const code=S.mapSub.slice(7);$('#postal-input').value=code;findPostalOnMap(code);}
  else if(S.mapSub.startsWith('gang-')){showTurf(true,kindOf(S.mapSub.slice(5)));cityMap.focusGang(S.mapSub.slice(5));}
  else if(S.mapSub)cityMap.focus(S.mapSub);
}
async function findPostalOnMap(code){
  const statusLine=$('#postal-status');
  try{
    const m=await mapModule(),index=await m.postalIndex(),found=m.findPostal(index,code);
    if(!statusLine.isConnected)return;
    if(found.error){statusLine.textContent=found.error;return;}
    if(found.missing){statusLine.innerHTML=`Postal ${esc(found.missing)} isn’t in the finder.${found.near.length?` Close by: ${found.near.map(n=>`<button type="button" class="link-button" data-near-postal="${esc(n)}">${esc(n)}</button>`).join(' or ')}.`:' Try a nearby number.'}`;statusLine.querySelectorAll('[data-near-postal]').forEach(b=>b.onclick=()=>{$('#postal-input').value=b.dataset.nearPostal;findPostalOnMap(b.dataset.nearPostal);});return;}
    statusLine.textContent=`Postal ${found.code} is ringed on the map.`;
    setMapSub('postal-'+found.code);
    (cityMap||(await new Promise(r=>setTimeout(r,300)),cityMap))?.showPostal(found.code,found.at);
  }catch{if(statusLine.isConnected)statusLine.textContent='The postal finder needs a connection the first time it is used.';}
}
