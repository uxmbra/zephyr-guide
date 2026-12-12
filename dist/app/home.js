// Home: what the guide is, a way straight into it and where everything lives. The tiles, figures, map pins and search
// suggestions come from the data, so it stays current on its own; a returning visitor also gets their pins and plan near the top.
import {esc,fmt,EXTRA_PAGES,pinDetails,SECTION_NOTES,homeSections,shownCategories,isShown,mapPlaces,searchGuide} from '../core.js';
import {$,guide,recipes,S} from './state.js';
import {categoryLabels,guideCategories,categoryCount,categoryDetail,sectionIcon} from './menu.js';
import {renderHomeNews,openChangelog} from './changelog.js';
import {clearRecent} from './pins.js';
import {render} from './router.js';
// The part of the city map that city-outline.webp shows, in map pixels (left, top, right, bottom). The picture is the postal map
// cut down to the coastline and roads; if it is ever remade, keep this in step so the pins land in the right places.
const ISLAND=[2400,400,9100,10100];
// Search suggestions under the search box. Only those that find something are shown, so a renamed recipe drops out by itself.
const TRY=['9mm','Steel','Vector','Cocaine','174'];
const HOME_STEPS=[['Pick what to make','Choose a section and a recipe, or search for it.'],['Say how many','Get every material, rounded up to full crafts, and how long it takes.'],['Head to the bench','Copy the postcode and follow the map and photo to the spot.']];
const icon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const SEARCH_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
const EXTRAS=[
 ['Pins','Pin a recipe, guide or material to keep it at the top of the menu.','M12 17v5M9 3h6l-1 6 3 3H7l3-3-1-6Z',''],
 ['Works offline','Saved on your device after your first visit. Add it to your home screen.','M12 3v12m0 0-4-4m4 4 4-4M5 21h14',''],
 ['Themes','Zephyr purple, light, high contrast and more.','M12 3a9 9 0 1 0 0 18c1 0 2-1 2-2s-1-2 0-3 2 0 4 0 3-2 3-4c0-5-4-9-9-9ZM7.5 11.5h.01M10.5 7.5h.01M15.5 8.5h.01','theme'],
];
export function renderHome(){
  const label=id=>categoryLabels[id]||guide.categories.find(c=>c.id===id)?.name||EXTRA_PAGES[id];
  const tile=id=>{const count=categoryCount(id);return `<a class="home-tile${count?'':' pending'}" href="#${esc(id)}">${sectionIcon(id)}<span class="home-tile-text"><strong>${esc(label(id))}</strong><span>${esc(SECTION_NOTES[id]||'Recipes and where to craft them.')}</span></span><small>${categoryDetail(id,count)}</small></a>`;};
  // Sections that are still empty go to the end of their group.
  const groups=homeSections(guide).map(group=>({...group,ids:[...group.ids.filter(categoryCount),...group.ids.filter(id=>!categoryCount(id))]}));
  const group=g=>`<div class="home-group home-group-${esc(g.title.toLowerCase())}"><h3>${esc(g.title)} <small>${esc(g.note)}</small></h3><div class="home-tiles">${g.ids.map(tile).join('')}</div></div>`;
  const guides=guideCategories.filter(id=>isShown(guide,id)).reduce((sum,id)=>sum+categoryCount(id),0),first=shownCategories(guide).find(c=>recipes.some(r=>r.categoryId===c.id));
  const stats=[[recipes.length,'recipes'],[guide.items.length,'materials'],[guide.locations.length,'crafting spots'],[guides,guides===1?'written guide':'written guides']];
  const tries=TRY.filter(q=>searchGuide(q,guide,recipes).length);
  // The map picture carries a dot for every place the City map shows.
  const [left,top,right,bottom]=ISLAND,places=mapPlaces(guide);
  // Each dot names its place on hover and opens it on the City map. They are left out of the tab order: the City map
  // link beside them reaches the same places for keyboards and screen readers, without 26 stops on the way down the page.
  const dots=places.filter(p=>p.pin[0]>=left&&p.pin[0]<=right&&p.pin[1]>=top&&p.pin[1]<=bottom).map(p=>`<a class="${p.group==='crafting'?'':'other'}" href="#map/${esc(p.id)}" tabindex="-1" data-name="${esc(p.title)}" style="left:${((p.pin[0]-left)/(right-left)*100).toFixed(2)}%;top:${((p.pin[1]-top)/(bottom-top)*100).toFixed(2)}%"></a>`).join('');
  const link=page=>`<li><a class="item-link" href="${esc(page.hash)}">${esc(page.label)} <small>${esc(page.detail)}</small></a></li>`;
  const pinned=S.pins.map(hash=>pinDetails(hash,guide,recipes)).filter(Boolean);
  const recent=S.recent.filter(hash=>!S.pins.includes(hash)).map(hash=>pinDetails(hash,guide,recipes)).filter(Boolean).slice(0,4);
  const kept=S.plan.length||pinned.length?`<ul class="item-links">${S.plan.length?`<li><a class="item-link" href="#plan">Your plan <small>${S.plan.length} ${S.plan.length===1?'recipe':'recipes'}</small></a></li>`:''}${pinned.map(link).join('')}</ul>`:'';
  const resume=kept||recent.length?`<section class="home-resume" aria-labelledby="home-resume-title"><h2 class="eyebrow" id="home-resume-title">PICK UP WHERE YOU LEFT OFF</h2>${kept}${recent.length?`<div class="home-recent"><h3 id="home-recent-title">Recently viewed</h3><ul class="item-links" aria-labelledby="home-recent-title">${recent.map(link).join('')}</ul><button type="button" class="quiet" data-home="clear-recent">Clear</button></div>`:''}</section>`:'';
  const planNote=S.plan.length?`${S.plan.length} ${S.plan.length===1?'recipe':'recipes'} queued`:'Combine several recipes';
  $('#content').innerHTML=`<div class="home">
<section class="home-hero" aria-labelledby="home-title">
 <div class="home-hero-text">
  <p class="eyebrow">YOUR CITY COMPANION</p>
  <h1 id="home-title">Everything you need to craft in Zephyr</h1>
  <p class="home-lead"><span class="home-lead-long">Pick what you want to make and the guide tells you what you need, how long it takes and where to craft it, with a map and a photo of the bench.</span><span class="home-lead-short">What you need, how long it takes and where to craft it.</span></p>
  <button type="button" class="home-search" data-home="search">${SEARCH_ICON}<span>Search recipes, materials, guides or a postcode</span><kbd aria-hidden="true">/</kbd></button>
  ${tries.length?`<div class="home-try"><span>Try</span>${tries.map(q=>`<button type="button" data-try="${esc(q)}" aria-label="Search for ${esc(q)}">${esc(q)}</button>`).join('')}</div>`:''}
  <ul class="home-stats">${stats.map(([n,name])=>`<li><strong>${fmt(n)}</strong><span>${name}</span></li>`).join('')}</ul>
 </div>
 <div class="home-art"><span class="home-island" aria-hidden="true"></span><span class="home-dots" aria-hidden="true">${dots}</span><a class="home-art-label" href="#map">${icon('M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14')}<span>City map <small>${places.length} places</small></span></a></div>
</section>
${resume}
<section class="home-sections" aria-labelledby="home-sections-title"><div class="home-heading"><p class="eyebrow">EXPLORE THE GUIDE</p><h2 id="home-sections-title">Where do you want to go?</h2></div>
${groups.length?group(groups[0]):''}${groups.length>1?`<div class="home-split">${groups.slice(1).map(group).join('')}</div>`:''}
</section>
<section class="home-how" aria-labelledby="home-steps-title"><div class="home-heading"><p class="eyebrow">HOW IT WORKS</p><h2 id="home-steps-title">Three steps to any craft</h2></div><ol class="home-steps">${HOME_STEPS.map(([title,text])=>`<li><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol>${first?`<a class="button primary" href="#${esc(first.id)}">Browse recipes</a>`:''}</section>
<section class="home-tools" aria-labelledby="home-tools-title"><div class="home-heading"><p class="eyebrow">HANDY TOOLS</p><h2 id="home-tools-title">Do more with the guide</h2></div>
 <div class="home-features">
  <a class="home-feature" href="#plan">${icon('M9 5h10M9 12h10M9 19h10M4 5h.01M4 12h.01M4 19h.01')}<strong>Crafting plan</strong><span>Queue up several recipes for one combined materials list. Break it down to raw ore, take off what you have, or send it to your crew as a link.</span><small>${planNote}</small></a>
  <a class="home-feature" href="#map">${icon('M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14')}<strong>City map</strong><span>Every bench and guide spot on the postal map, with a finder for any postal and the Cayo rob zone shaded.</span><small>${places.length} places</small></a>
  <a class="home-feature" href="#materials">${icon('m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5')}<strong>Materials</strong><span>Not sure where something comes from? Look up any material to see how to get it and every recipe that uses it.</span><small>${guide.items.length} materials</small></a>
 </div>
 <ul class="home-extras">${EXTRAS.map(([title,text,path,action])=>`<li>${icon(path)}<span><strong>${title}</strong> ${text}</span>${action?`<button type="button" class="quiet" data-home="${action}">Pick one</button>`:''}</li>`).join('')}</ul>
</section>
<div class="home-bottom">
 <section id="home-news" aria-labelledby="home-news-title" hidden></section>
 <section class="home-help" aria-labelledby="home-help-title"><h2 id="home-help-title">Spotted something wrong?</h2><p>Recipes change and new things reach the city all the time. If a recipe looks off or a bench has moved, say so and the guide will get updated.</p><button type="button" data-home="feedback">Report it</button></section>
</div>
</div>`;
  const search=$('#search-input');
  const actions={search:()=>{search.scrollIntoView({block:'center'});search.focus();},news:openChangelog,theme:()=>$('#theme-dialog').showModal(),feedback:()=>$('#feedback-dialog').showModal(),'clear-recent':()=>{clearRecent();render();($('.home-resume a')||$('.home-search'))?.focus({preventScroll:true});}};
  $('#content').onclick=e=>{
    if(S.category!=='home')return;
    const button=e.target.closest('[data-home]');if(button)return actions[button.dataset.home]();
    // A suggestion fills in the search box and opens its results. It waits for this click to finish, because a click
    // outside the search box closes the results.
    const suggestion=e.target.closest('[data-try]');
    if(suggestion)setTimeout(()=>{search.value=suggestion.dataset.try;search.scrollIntoView({block:'center'});search.focus();search.dispatchEvent(new Event('input'));});
  };
  renderHomeNews();
}
