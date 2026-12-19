// Small pieces every page uses: the toast, copying, postcode tags, and how names, times and money are written.
import {formatDuration,esc,fmt,locationWarnings,itemIcon,recipeIcon} from '../core.js';
import {$,guide,itemName} from './state.js';
export const status=(message,error=false)=>{$('#status').textContent=message;$('#status').classList.toggle('error',error);};
export const duration=seconds=>formatDuration(seconds);
export const postalLabel=location=>location.postcode===''?'No postal':location.postcodeType==='closest'?'Closest postal':'Postcode';
// A postcode tag copies its number, ready to paste into the in-game GPS. Locations without a number stay plain labels.
const COPY_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
export const postalTag=location=>{const text=postalLabel(location).toUpperCase()+' '+esc(location.postcode);return /\d/.test(location.postcode)?`<button type="button" class="tag" data-copy-postal="${esc(location.postcode)}" title="Copy postcode" aria-label="${esc(postalLabel(location))} ${esc(location.postcode)}, copy">${text}${COPY_ICON}</button>`:`<span class="tag">${text}</span>`;};
export const warningBanner=location=>locationWarnings(location).map(w=>`<div class="warning-banner" role="note"><strong>⚠ ${esc(w.title)}</strong><span>${esc(w.text)}</span></div>`).join('');
// In-game inventory icons. The name always sits beside one, so the picture itself is left out for screen readers (alt="").
// Anything without an icon yet simply shows none. `size` is a class: small (beside text), medium or large.
export const icon=(src,size='small')=>src?`<img class="item-icon ${size}" src="${esc(src)}" alt="" width="96" height="96" loading="lazy" decoding="async">`:'';
export const itemIconTag=(id,size)=>icon(itemIcon(guide,id),size);
export const recipeIconTag=(r,size)=>icon(recipeIcon(guide,r),size);
// Material names link to their page: how to get it and what else uses it.
export const materialLink=id=>`<a class="material-link" href="#materials/${esc(id)}">${itemIconTag(id)}${esc(itemName(id))}</a>`;
// A short confirmation near the bottom of the screen, where it is visible however far down the page you are.
let toastTimer;
export function toast(message,button){
  const host=$('#toast');host.innerHTML=`<span></span>${button?'<button type="button" class="quiet"></button>':''}`;
  host.querySelector('span').textContent=message;
  if(button){const b=host.querySelector('button');b.textContent=button.label;b.onclick=()=>{host.hidden=true;button.action();};}
  host.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{host.hidden=true;},button?8000:5000);
}
// What the missing materials would cost at clean player prices, and the benches the plan sends you to. Both follow the amounts as they are typed.
export const nameList=names=>names.length>2?names.slice(0,-1).join(', ')+' and '+names.at(-1):names.join(' and ');
export const costRange=cost=>'$'+fmt(cost.low)+(cost.high!==cost.low?' to $'+fmt(cost.high):'');
// Copying: a postcode from any location tag, or the address of the page being viewed.
export async function copyText(text,done,failed){try{await navigator.clipboard.writeText(text);toast(done);}catch{toast(failed);}}
document.addEventListener('click',e=>{const tag=e.target.closest('[data-copy-postal]');if(tag)copyText(tag.dataset.copyPostal,'Postcode '+tag.dataset.copyPostal+' copied.','Copying is blocked here. The postcode is '+tag.dataset.copyPostal+'.');});
