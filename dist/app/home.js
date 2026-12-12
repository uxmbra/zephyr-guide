// Home: what the guide is, how to use it and where everything lives. The cards and figures come from the data, so it stays
// current on its own; a returning visitor also gets their pins and plan at the top.
import {esc,fmt,EXTRA_PAGES,pinDetails,SECTION_NOTES,homeSections,shownCategories,isShown} from '../core.js';
import {$,guide,recipes,S} from './state.js';
import {categoryLabels,guideCategories,categoryCount,categoryDetail,sectionIcon} from './menu.js';
import {renderHomeNews,openChangelog} from './changelog.js';
const HOME_STEPS=[['Pick what to make','Choose a section, then a recipe. Search finds any recipe, material, guide or postcode.'],['Say how many','The calculator rounds up to full crafts and lists every material and how long it takes.'],['Head to the bench','Each recipe shows its bench with a postcode to copy, a map and a photo of the spot.']];
const HOME_TOOLS=[
 ['Crafting plan','Queue up several recipes and get one combined materials list. Break it down to raw ore, take off what you already have, or send it to your crew as a link.','<a class="item-link" href="#plan">Open your plan</a>'],
 ['Search','Find any recipe, material, guide, bench or postcode. It also looks inside the written guides, takes several words such as “cayo 9mm”, and forgives a small typo.','<button type="button" class="item-link" data-home="search">Search the guide</button>'],
 ['Materials','Not sure where something comes from? Look up any material to see how to get it and every recipe that uses it.','<a class="item-link" href="#materials">Browse materials</a>'],
 ['Pins','Use the Pin button beside a page title to keep a recipe, guide or material at the top of the menu.',''],
 ['Works offline','After your first visit the guide is saved on your device, so it still opens if your connection drops. On a phone you can add it to your home screen.',''],
 ['Themes','Zephyr purple, light, high contrast and more. Your pick is saved on this device.','<button type="button" class="item-link" data-home="theme">Pick a theme</button>'],
];
export function renderHome(){
  const label=id=>categoryLabels[id]||guide.categories.find(c=>c.id===id)?.name||EXTRA_PAGES[id];
  const card=id=>{const count=categoryCount(id);return `<a class="home-card${count?'':' pending'}" href="#${esc(id)}">${sectionIcon(id)}<span><strong>${esc(label(id))}</strong><span>${esc(SECTION_NOTES[id]||'Recipes and where to craft them.')}</span><small>${categoryDetail(id,count)}</small></span></a>`;};
  // Sections that are still empty go to the end of their group.
  const groups=homeSections(guide).map(group=>({...group,ids:[...group.ids.filter(categoryCount),...group.ids.filter(id=>!categoryCount(id))]}));
  const guides=guideCategories.filter(id=>isShown(guide,id)).reduce((sum,id)=>sum+categoryCount(id),0),first=shownCategories(guide).find(c=>recipes.some(r=>r.categoryId===c.id));
  const stats=[[recipes.length,'recipes'],[guide.items.length,'materials'],[guide.locations.length,'crafting locations'],[guides,guides===1?'written guide':'written guides']];
  const pinned=S.pins.map(hash=>pinDetails(hash,guide,recipes)).filter(Boolean);
  const resume=pinned.length||S.plan.length?`<section class="home-resume" aria-labelledby="home-resume-title"><p class="eyebrow" id="home-resume-title">PICK UP WHERE YOU LEFT OFF</p><ul class="item-links">${S.plan.length?`<li><a class="item-link" href="#plan">Your plan <small>${S.plan.length} ${S.plan.length===1?'recipe':'recipes'}</small></a></li>`:''}${pinned.map(pin=>`<li><a class="item-link" href="${esc(pin.hash)}">${esc(pin.label)} <small>${esc(pin.detail)}</small></a></li>`).join('')}</ul></section>`:'';
  $('#content').innerHTML=`<div class="home">
<section class="home-hero" aria-label="Start here"><div class="home-actions"><button type="button" class="primary" data-home="search">Search the guide</button>${first?`<a class="button" href="#${esc(first.id)}">Browse recipes</a>`:''}<button type="button" data-home="news">What’s new</button></div><ul class="home-stats">${stats.map(([n,name])=>`<li><strong>${fmt(n)}</strong><span>${name}</span></li>`).join('')}</ul></section>
${resume}
<section aria-labelledby="home-steps-title"><p class="eyebrow">HOW IT WORKS</p><h2 id="home-steps-title">Three steps to anything in the guide</h2><ol class="home-steps">${HOME_STEPS.map(([title,text])=>`<li><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol></section>
<section aria-labelledby="home-sections-title"><p class="eyebrow">EXPLORE THE GUIDE</p><h2 id="home-sections-title">Where do you want to go?</h2>${groups.map(group=>`<div class="home-group"><h3>${group.title} <small>${group.note}</small></h3><div class="home-cards">${group.ids.map(card).join('')}</div></div>`).join('')}</section>
<section aria-labelledby="home-tools-title"><p class="eyebrow">HANDY TOOLS</p><h2 id="home-tools-title">What else it can do</h2><div class="home-tools">${HOME_TOOLS.map(([title,text,action])=>`<article><h3>${title}</h3><p>${text}</p>${action}</article>`).join('')}</div></section>
<section id="home-news" aria-labelledby="home-news-title" hidden></section>
<section class="home-help" aria-labelledby="home-help-title"><div><h2 id="home-help-title">Spotted something wrong?</h2><p>Recipes change and new things get added to the city all the time. If a recipe looks off, a bench has moved or you know something the guide does not, say so and it will get updated.</p></div><button type="button" data-home="feedback">Report it</button></section>
</div>`;
  const actions={search:()=>{$('#search-input').scrollIntoView({block:'center'});$('#search-input').focus();},news:openChangelog,theme:()=>$('#theme-dialog').showModal(),feedback:()=>$('#feedback-dialog').showModal()};
  $('#content').onclick=e=>{const button=e.target.closest('[data-home]');if(button&&S.category==='home')actions[button.dataset.home]();};
  renderHomeNews();
}
