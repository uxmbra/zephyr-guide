// Which page is showing. Reads the address, updates what the visitor has chosen (S), draws the menu and the page, and
// remembers how far down each page was so Back, Forward and refresh return to the same spot.
//
// Pages are not imported here: app.js fills in `pages`, `choosers` and `afterRender`. That keeps every page free to call
// render() and navigate() without the files importing each other in a circle.
import {resolveRoute,EXTRA_PAGES,encodePlan,shownCategories,pageShown} from '../core.js';
import {$,guide,recipes,S,recipe,itemName,savePlan} from './state.js';
import {toast} from './ui.js';
import {categoryCount,categoryLink} from './menu.js';
const SITE_TITLE='Zephyr City Field Guide';
// Back and Forward return to the spot you left, and a refresh keeps your place. A browser normally does this by itself, but
// here each page is drawn after the address changes, so it has nothing to scroll to. Instead every stop in the tab's history
// is given a short name, and how far down the page it was is remembered against that name for as long as the tab is open.
const PLACES_KEY='zephyr-places';
let places=(()=>{try{const saved=JSON.parse(sessionStorage.getItem(PLACES_KEY));return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};}catch{return {};}})();
let stop=null,leaving=null;
try{history.scrollRestoration='manual';}catch{}
// Following a link to something with the same name as the address (the plan box on a recipe page) makes the browser scroll
// to it before the page changes, so the position is noted at the click, while it is still the reader's own.
const noteLeaving=()=>{leaving={y:scrollY,at:performance.now()};};
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a)return;noteLeaving();if(a.hasAttribute('data-reveal')&&!(e.ctrlKey||e.metaKey||e.shiftKey||e.button))S.revealHash=a.getAttribute('href');},true);
export function keepPlace(y=leaving&&performance.now()-leaving.at<1000?leaving.y:scrollY){
  leaving=null;if(!stop)return;
  delete places[stop];places[stop]=Math.round(y);
  const names=Object.keys(places);for(const old of names.slice(0,Math.max(0,names.length-60)))delete places[old];
}
// Names the stop the tab is on now, and returns where it was scrolled to if it has been here before.
export function enterPage(){
  const known=history.state?.stop;
  if(typeof known==='string'){stop=known;return places[known];}
  stop=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{history.replaceState({stop},'');}catch{}
}
addEventListener('pagehide',()=>{keepPlace(scrollY);try{sessionStorage.setItem(PLACES_KEY,JSON.stringify(places));}catch{}});
// Following a link starts the new page at the top; loading data or previewing an edit keeps the scroll position.
// A different page appears at once where it should be; moving within the page you are on glides there (unless the device asks for less motion).
export function route(scroll=false){
  if(!guide)return;
  const r=resolveRoute(location.hash,guide,recipes),behavior=r.category===S.category?'auto':'instant',reveal=!!r.recipeId&&S.revealHash===location.hash;
  S.revealHash=null;
  S.category=r.category;
  if(S.category==='materials')S.materialId=r.material;
  if(S.category==='prices'){S.priceKey=r.price;if(r.money)S.priceMoney=r.money;}
  if(S.category==='callouts')S.calloutSub=r.postal?'postal-'+r.postal:r.callout||'';
  if(S.category==='map')S.mapSub=r.postal?'postal-'+r.postal:r.gang?'gang-'+r.gang:r.place||'';
  if(r.tier)S.weaponTier=r.tier;if(r.method)S.ammoMethod=r.method;if(r.substance)S.substanceSection=r.substance;if(r.gathering)S.gatheringMethod=r.gathering;if(r.heistGuide)S.heistGuideId=r.heistGuide;
  if(r.recipeId&&r.recipeId!==S.selectedId){S.selectedId=r.recipeId;S.quantity=recipe().outputQuantity;S.availableAmount=null;}
  const choices=recipes.filter(x=>x.categoryId===S.category);
  // Pages without recipes (locations, materials, the plan, empty sections) leave the last recipe and amount alone, so going back restores them.
  if(choices.length&&!choices.some(x=>x.id===S.selectedId)){S.selectedId=choices[0].id;S.quantity=choices[0].outputQuantity;}
  // A shared plan fills an empty plan straight away. If there is already a plan here, the visitor is asked what to do with the new one.
  let loaded=false;S.sharedPlan=null;
  if(S.category==='plan'&&r.shared){if(!S.plan.length){S.plan=r.shared;savePlan();loaded=true;}else if(encodePlan(S.plan)!==encodePlan(r.shared))S.sharedPlan=r.shared;}
  render();
  const target=r.location&&$('#location-'+r.location)||r.price&&$('#price-'+r.price)||reveal&&revealRecipe(r.recipeId);
  if(target)target.scrollIntoView({behavior});else if(scroll)scrollTo({top:0,behavior});
  if(loaded)toast('Shared plan loaded. It is saved on this device now.');
}
// A link from a materials list (the Materials page, a plan, "Where it goes") opens the recipe's page scrolled to the recipe itself,
// which glows for a moment so it is clear what the link led to: the calculator, or the recipe's card on the Business page.
function revealRecipe(id){
  const el=S.category==='business'?document.querySelector(`[data-quota="${CSS.escape(id)}"]`)?.closest('.stock-part'):$('.calculator');
  if(!el)return null;
  el.classList.remove('revealed');void el.offsetWidth;el.classList.add('revealed');
  el.addEventListener('animationend',()=>el.classList.remove('revealed'),{once:true});
  return el;
}
// Go to an address, re-rendering if the page is already there.
export function navigate(hash){if(location.hash===hash)route(true);else{noteLeaving();location.hash=hash;}}
export function currentHash(){const r=recipe(),sub=S.category==='substances'?S.substanceSection:S.category==='gathering'?S.gatheringMethod:S.category==='heist-guides'?S.heistGuideId:S.category==='materials'?S.materialId:S.category==='prices'?S.priceMoney+(S.priceKey?'/'+S.priceKey:''):S.category==='plan'?(S.sharedPlan?encodePlan(S.sharedPlan):''):S.category==='map'?S.mapSub:S.category==='callouts'?S.calloutSub:r?.categoryId===S.category&&S.category!=='business'?r.id:'';return '#'+S.category+(sub?'/'+sub:'');}
// The pages of the guide by section id, filled in by app.js. A section with no page of its own is a list of recipes and gets the crafting page.
export const pages={};
// Also filled in by app.js: the choosers drawn above a page (tier, method, guide), and what is refreshed after any redraw (the plan count, the pins).
export const choosers=[],afterRender=[];
export function render(){
  renderPage();
  const c=guide.categories.find(c=>c.id===S.category);
  document.title=S.category==='home'?SITE_TITLE:(S.category==='materials'&&S.materialId?itemName(S.materialId)+' — ':'')+(c?c.name:EXTRA_PAGES[S.category])+' — '+SITE_TITLE;
  for(const draw of afterRender)draw();
  // Keep the address in step with what is on screen so any page can be bookmarked or shared.
  // The home page keeps the plain address it was opened with.
  if(S.category!=='locations'&&S.category!=='map'&&S.category!=='callouts'&&!(S.category==='home'&&!location.hash)&&location.hash!==currentHash())history.replaceState(history.state,'',currentHash());
}
function renderPage(){
  const navigationFocused=$('#navigation').contains(document.activeElement);
  $('#navigation').innerHTML=categoryLink('home',EXTRA_PAGES.home,1)+shownCategories(guide).map(c=>categoryLink(c.id,c.name,categoryCount(c.id))).join('')+['locations','map','callouts','materials','prices'].filter(id=>pageShown(guide,id)).map(id=>categoryLink(id,EXTRA_PAGES[id],categoryCount(id))).join('');
  // Choosing the section you are already on takes you back to the top of it.
  $('#navigation').querySelectorAll('a').forEach(a=>a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();navigate(a.getAttribute('href'));});
  // On narrow screens the menu scrolls sideways, so keep the current page in view.
  const nav=$('#navigation'),activeLink=nav.querySelector('.active');if(activeLink&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=activeLink.offsetLeft-(nav.clientWidth-activeLink.offsetWidth)/2;
  if(navigationFocused)$('#navigation [aria-current="page"]')?.focus({preventScroll:true});
  const c=guide.categories.find(c=>c.id===S.category);
  for(const draw of choosers)draw();
  $('#main').dataset.page=S.category;
  $('#page-title').textContent=S.category==='home'?'Everything you need to craft in Zephyr':c?c.name:EXTRA_PAGES[S.category];
  $('#breadcrumb').textContent=c?'CRAFTING':S.category.toUpperCase();
  $('#page-description').textContent=S.category==='home'?'Pick what you want to make and the guide tells you what you need, how long it takes and where to craft it, with a map and a photo of the bench.':S.category==='gathering'?'Know where to find raw materials, what to bring and what you’ll get.':S.category==='smelting'?'Start with the ore you have. See your yield, fuel requirements and leftovers.':S.category==='materials'?'Look up any material: how to get it and every recipe that uses it.':S.category==='prices'?'What players pay each other for materials, guns, ammo, BP’s and drugs, in clean or dirty money.':S.category==='plan'?'Everything you have queued up, combined into one materials list.':S.category==='map'?'Every spot in the guide on the postal map. Tap a pin for details, or find any postal.':S.category==='callouts'?'The names everyone uses on comms for each part of the map. Tap an area to see its name, or type a postal to find the callout it is in.':c?'Choose a recipe, prepare your materials, find your bench.':'Know where to go. Find the bench when you get there.';
  (Object.hasOwn(pages,S.category)?pages[S.category]:pages.crafting)();
}
