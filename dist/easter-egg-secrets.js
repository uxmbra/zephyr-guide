// The secret page's list of the guide's other hidden extras: found ones by name, the rest as a hint.
import {EGGS,foundEggs,recordEgg} from './easter-egg-list.js';
recordEgg('logo');
const found=foundEggs(),grid=document.querySelector('#secret-grid');
document.querySelector('#secret-count').textContent=`${found.length} OF ${EGGS.length} FOUND`;
for(const egg of EGGS){
  const card=document.createElement('div'),got=found.includes(egg.id);
  card.className=got?'unlocked':'';
  card.innerHTML='<span aria-hidden="true"></span><h3></h3><p></p>';
  card.querySelector('span').textContent=got?egg.icon:'?';
  card.querySelector('h3').textContent=got?egg.name:'Not found yet';
  card.querySelector('p').textContent=got?egg.found:'Hint: '+egg.hint;
  grid.append(card);
}
