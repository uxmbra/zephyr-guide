// Pins: any recipe, written guide or material can be kept at the top of the menu. They are saved on this device.
import {esc,pinDetails} from '../core.js';
import {$,PINS_KEY,RECENT_KEY,RECENT_LIMIT,guide,recipes,S} from './state.js';
import {toast} from './ui.js';
import {currentHash,render} from './router.js';
const PIN_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/></svg>';
// Recently viewed: the same kinds of page a pin can hold, remembered as they are opened so the home page can offer them again.
export function noteVisit(){
  const page=pinDetails(currentHash(),guide,recipes);
  if(!page||S.recent[0]===page.hash)return;
  S.recent=[page.hash,...S.recent.filter(hash=>hash!==page.hash)].slice(0,RECENT_LIMIT);
  try{localStorage.setItem(RECENT_KEY,JSON.stringify(S.recent));}catch{}
}
export function clearRecent(){S.recent=[];try{localStorage.removeItem(RECENT_KEY);}catch{}}
function savePins(){try{if(S.pins.length)localStorage.setItem(PINS_KEY,JSON.stringify(S.pins));else localStorage.removeItem(PINS_KEY);}catch{}}
export function renderPins(){
  const list=S.pins.map(hash=>pinDetails(hash,guide,recipes)).filter(Boolean),here=currentHash(),current=pinDetails(here,guide,recipes),host=$('#pins'),button=$('#pin-page');
  host.hidden=!list.length;
  host.innerHTML=list.length?`<p class="eyebrow" id="pins-title">PINNED</p><ul aria-labelledby="pins-title">${list.map(pin=>`<li><a href="${esc(pin.hash)}" ${pin.hash===here?'aria-current="page"':''}><span>${esc(pin.label)}</span><small>${esc(pin.detail)}</small></a><button type="button" data-unpin="${esc(pin.hash)}" aria-label="Unpin ${esc(pin.label)}, ${esc(pin.detail)}" title="Unpin">×</button></li>`).join('')}</ul>`:'';
  button.hidden=!current;
  if(!current)return;
  const pinned=S.pins.includes(current.hash);
  button.dataset.hash=current.hash;button.setAttribute('aria-pressed',String(pinned));
  button.innerHTML=`${PIN_ICON}<span>${pinned?'Pinned':'Pin '+esc(current.label)}</span>`;
  button.title=pinned?'Unpin '+current.label:'Keep '+current.label+' at the top of the menu';
}
$('#pin-page').onclick=e=>{const hash=e.currentTarget.dataset.hash,name=pinDetails(hash,guide,recipes).label;if(S.pins.includes(hash)){S.pins=S.pins.filter(pin=>pin!==hash);toast(name+' unpinned.');}else{S.pins=[...S.pins,hash];toast(name+' pinned to the top of the menu.');}savePins();renderPins();};
$('#pins').onclick=e=>{const button=e.target.closest('[data-unpin]');if(!button)return;S.pins=S.pins.filter(pin=>pin!==button.dataset.unpin);savePins();if(S.category==='home')render();else renderPins();($('#pins [data-unpin]')||$('#search-input')).focus();};
