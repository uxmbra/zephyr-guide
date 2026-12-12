// Photos and live maps inside a page: the thumbnails, the enlarged photo with its arrows, and the small map on a location
// or in a guide. The map itself is drawn by ../map.js.
import {esc,thumbFor,mapPlaces,validPin,gangTurf} from '../core.js';
import {$,guide} from './state.js';
import {postalLabel,postalTag} from './ui.js';
// The map code and its library load only when a map is on screen.
export const mapModule=()=>import('../map.js').then(m=>{m.setZones(guide.mapZones);m.setTurf(gangTurf(guide));return m;});
// Pages show the small copy of a photo; if that is missing the full picture is used instead.
export function photo(src,alt,title,detail){const thumb=thumbFor(src);return `<div class="photo-slot">${src?`<button data-photo="${esc(src)}" data-alt="${esc(alt||title)}" aria-label="Enlarge ${esc(title)}"><img src="${esc(thumb)}"${thumb===src?'':` data-full="${esc(src)}"`} alt="${esc(alt||title)}" loading="lazy" decoding="async"></button>`:`<div class="photo-placeholder"><span>⌖</span><p>${title.includes('Map')?'Map image':'Bench photo'} awaiting upload</p></div>`}<div class="photo-caption"><span>${esc(title)}</span><small>${esc(detail)}</small></div></div>`;}
// A live map where a screenshot of the map used to be. It starts when it scrolls near the screen (map.js), and its
// Expand button opens a bigger one. A place without a pin keeps its screenshot.
const ARROW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
function mapSlot(place,alt,title,detail){
  const options={places:[{id:place.id,pin:place.pin,title:place.title,group:place.group,label:place.title}],focus:place.id};
  return `<div class="photo-slot map-slot"><div class="live-map" data-map="${esc(JSON.stringify(options))}" role="region" aria-label="${esc(alt||'Map showing '+place.title)}"></div><div class="photo-caption"><span>${esc(title)}</span><small>${esc(detail)}</small><a class="map-open" href="#map/${esc(place.id)}">Open in city map${ARROW}</a></div></div>`;
}
export function locationMap(l,title){const place=validPin(l.pin)&&mapPlaces(guide).find(p=>p.id===l.id);return place?mapSlot(place,l.mapAlt,title,postalLabel(l)+' '+l.postcode):photo(l.mapImage,l.mapAlt,title,postalLabel(l)+' '+l.postcode);}
export function guideMap(entry,image){const place=mapPlaces(guide).find(p=>p.pin===image.pin);return place?mapSlot(place,image.alt,image.title||'',image.detail||''):'';}
// What opens when a pin is tapped: where it is, its postal and a link to the page about it.
export function mapPopup(place){
  const postal=place.postcode?postalTag({postcode:place.postcode,postcodeType:place.postcodeType}):'';
  const here=location.hash===place.href;
  return `<p class="eyebrow">${esc(place.kicker)}</p><strong class="map-popup-title">${esc(place.title)}</strong>${place.detail?`<p class="map-popup-detail">${esc(place.detail)}</p>`:''}${place.warning?`<p class="map-popup-warning">⚠ ${esc(place.warning)}</p>`:''}<div class="map-popup-actions">${postal}${here?'':`<a class="button" href="${esc(place.href)}">${place.group==='crafting'?'View location':'Open guide'}</a>`}</div>`;
}
function bindLiveMaps(){if(document.querySelector('.live-map[data-map]'))mapModule().then(m=>m.bindMaps(document,mapPopup)).catch(()=>{});}
export function bindPhotos(){bindLiveMaps();document.querySelectorAll('[data-photo]').forEach(b=>{const img=b.querySelector('img');b.onclick=()=>showPhoto(b);img.onerror=()=>{if(img.dataset.full){const full=img.dataset.full;delete img.dataset.full;img.src=full;return;}b.disabled=true;b.innerHTML='<div class="photo-placeholder"><p>Image unavailable. Update the image path.</p></div>';};});}
// The enlarged view opens at once with the small copy that is already on screen, then swaps in the full picture once it has
// loaded. With no connection the small copy simply stays. When the page has several photos, the arrows (or the arrow keys, or
// a swipe) step through them in the order they appear.
const pagePhotos=()=>[...document.querySelectorAll('#content [data-photo]:not(:disabled)')];
let shownPhoto=null;
function showPhoto(button){
  const img=button.querySelector('img'),src=button.dataset.photo,alt=button.dataset.alt,all=pagePhotos(),at=all.indexOf(button);
  const large=$('#large-photo'),small=img.currentSrc||img.src,swap=img.hasAttribute('data-full');
  shownPhoto=button;
  large.src=small;large.alt=alt;large.dataset.want=src;large.classList.toggle('filling',swap&&img.naturalWidth>=800);
  $('#photo-caption').textContent=alt;
  $('#photo-steps').hidden=all.length<2;$('#photo-count').textContent=all.length>1?`${at+1} of ${all.length}`:'';
  if(!$('#photo-dialog').open)$('#photo-dialog').showModal();
  if(!swap)return;
  const full=new Image();full.onload=()=>{if(large.dataset.want===src&&$('#photo-dialog').open){large.src=src;large.classList.remove('filling');}};full.src=src;
}
function stepPhoto(by){const all=pagePhotos();if(all.length<2||!$('#photo-dialog').open)return;showPhoto(all[(Math.max(0,all.indexOf(shownPhoto))+by+all.length)%all.length]);}
$('#photo-prev').onclick=()=>stepPhoto(-1);
$('#photo-next').onclick=()=>stepPhoto(1);
$('#photo-dialog').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepPhoto(e.key==='ArrowLeft'?-1:1);}});
{let from=null;const picture=$('#large-photo');
 picture.addEventListener('touchstart',e=>{from=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
 picture.addEventListener('touchend',e=>{if(!from)return;const dx=e.changedTouches[0].clientX-from.x,dy=e.changedTouches[0].clientY-from.y;from=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)stepPhoto(dx<0?1:-1);},{passive:true});}
