// Site search: results are plain links, so choosing one is ordinary navigation.
import {esc,searchGuide} from '../core.js';
import {$,guide,recipes} from './state.js';
import {navigate} from './router.js';
import {icon,itemIconTag,recipeIconTag} from './ui.js';
// A result for a material, recipe or substance guide shows its in-game icon, when it has one.
function resultIcon(hash){
  const [section,id]=hash.slice(1).split('/');
  if(!id)return '';
  if(section==='materials')return itemIconTag(id);
  if(section==='substances')return icon(guide.substanceGuides?.[id]?.icon);
  return recipeIconTag(recipes.find(r=>r.id===id&&r.categoryId===section));
}
function renderSearch(){
  const input=$('#search-input'),results=$('#search-results'),query=input.value.trim();
  const matches=guide&&query?searchGuide(query,guide,recipes):[];
  results.hidden=!query;
  results.innerHTML=matches.length?`<ul>${matches.map(m=>`<li><a href="${esc(m.hash)}">${resultIcon(m.hash)}<span>${esc(m.label)}</span><small>${esc(m.detail)}</small></a></li>`).join('')}</ul>`:query?'<p class="muted">Nothing matches that. Try a recipe, material, guide, bench or postcode.</p>':'';
  input.setAttribute('aria-expanded',String(!results.hidden));
}
function closeSearch(){$('#search-input').value='';renderSearch();}
$('#search-input').oninput=renderSearch;
$('#search-input').onkeydown=e=>{const first=$('#search-results a');if(e.key==='ArrowDown'&&first){e.preventDefault();first.focus();}else if(e.key==='Enter'){e.preventDefault();if(first){navigate(first.getAttribute('href'));closeSearch();}}else if(e.key==='Escape')closeSearch();};
$('#search-results').onkeydown=e=>{const links=[...$('#search-results').querySelectorAll('a')],index=links.indexOf(document.activeElement);if(e.key==='ArrowDown'&&index<links.length-1){e.preventDefault();links[index+1].focus();}else if(e.key==='ArrowUp'){e.preventDefault();(index>0?links[index-1]:$('#search-input')).focus();}else if(e.key==='Escape'){closeSearch();$('#search-input').focus();}};
$('#search-results').onclick=e=>{if(e.target.closest('a'))setTimeout(closeSearch);};
$('#search').onsubmit=e=>e.preventDefault();
// The slash key jumps to the search box from anywhere on the page.
// Ctrl+K (Cmd+K on a Mac) does the same, and also works while typing in another field.
document.addEventListener('keydown',e=>{const slash=e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName),combo=e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey;if((slash||combo)&&!document.querySelector('dialog[open]')){e.preventDefault();$('#search-input').focus();$('#search-input').select();}});
document.addEventListener('click',e=>{if(!e.target.closest('#search'))$('#search-results').hidden=true;});
$('#search-input').onfocus=renderSearch;
