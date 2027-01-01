// Zephyr City Field Guide: where the app starts.
//
// The code is split by area into the files in app/. This file names the page each section opens, wires the few controls
// that belong to no single page, and loads the guide. MAINTAINING.md ("How the code is laid out") says what lives where.
import {calculate,validateData,MAX_QUANTITY} from './core.js';
import {configureBusiness} from './business.js';
import {$,guide,recipes,S,setData,EDITING,restorePlan} from './app/state.js';
import {status,copyText} from './app/ui.js';
import {keepPlace,enterPage,route,pages,choosers,afterRender,render} from './app/router.js';
import {saveOffline} from './app/offline.js';
import {renderPlanPage,updatePlanCount,planLink} from './app/plan.js';
import {renderGatheringMethods,renderGathering,renderSubstanceSections,renderSubstanceGuide,renderHeistGuide} from './app/guides.js';
import {renderAmmoMethods,renderWeaponTiers,renderBusinessPage,renderCrafting} from './app/crafting.js';
import {renderLocations} from './app/locations.js';
import {renderMaterials} from './app/materials.js';
import {renderPrices} from './app/prices.js';
import {renderCityMap} from './app/citymap.js';
import {renderCallouts} from './app/callouts.js';
import {renderHome} from './app/home.js';
import {renderPins,noteVisit} from './app/pins.js';
import './app/search.js';
import './app/themes.js';
// Data is revalidated on every visit (cache:'no-cache'), so a visitor always gets the latest files but unchanged ones are not downloaded again.
// On the first load the page itself has already asked for the data (window.guideData, started in index.html while the scripts
// were still downloading), so that head start is used; anything it could not fetch is asked for again here, which also gives the error to show.
async function load(){try{const first=!guide;if(guide)status('Loading latest guide…');const fetchJson=async file=>{const r=await fetch('data/'+file,{cache:'no-cache'});if(!r.ok)throw new Error('Could not load '+file);return r.json();};const started=window.guideData;window.guideData=null;const [early,earlyFiles]=(await started)||[];const g=early||await fetchJson('guide.json');validateData(g,[],{links:false});const groups=await Promise.all(g.categories.map(async(c,i)=>(earlyFiles&&await earlyFiles[i])||fetchJson(c.file)));groups.forEach((rows,i)=>{if(!Array.isArray(rows)||rows.some(r=>r.categoryId!==g.categories[i].id))throw new Error('Recipe file does not match its category.');});const all=groups.flat();validateData(g,all);setData(g,all);restorePlan();const place=first?enterPage():undefined;route();if(place!==undefined)scrollTo({top:place,behavior:'instant'});status('');if(first)saveOffline();}catch(e){$('#content .loading')?.remove();status('The guide could not be loaded: '+e.message+'. Refresh the page to try again.',true);}}
// Tapping into a number selects it, so typing replaces the amount instead of adding digits to it.
document.addEventListener('focusin',e=>{const field=e.target;if(field.matches?.('input[type=number]'))requestAnimationFrame(()=>{if(document.activeElement===field)field.select();});});
$('.skip').onclick=e=>{e.preventDefault();$('#main').focus();$('#main').scrollIntoView();};
// Reload data is a maintainer tool: visitors always get the latest data when they open or refresh the page.
$('#reload').hidden=!EDITING;
$('#reload').onclick=()=>{if(confirm('Reload published data? This discards any unexported editor preview. Your crafting plan is kept.'))load();};
// On the plan page the link carries the plan itself, so whoever opens it gets the same list.
$('#copy-link').onclick=()=>S.category==='plan'&&S.plan.length&&!S.sharedPlan?copyText(planLink(),'Link to your plan copied. Whoever opens it gets the same list.','Copying is blocked here. Use Copy plan link below, or copy the address from your browser’s address bar.'):copyText(location.href,'Link to this page copied.','Copying is blocked here. Copy the address from your browser’s address bar.');
// A window left open (an enlarged photo, say) is closed when the page changes, so it never sits on top of a different page after Back.
window.addEventListener('hashchange',()=>{$('#toast').hidden=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());keepPlace();const place=enterPage();route(true);if(place!==undefined)scrollTo({top:place,behavior:'instant'});});
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
// Clicking the dimmed backdrop closes a dialog, like pressing Escape.
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
// On a long page a button to return to the top appears once the visitor is well down it.
const toTop=$('#to-top');
if(toTop){
  const check=()=>{toTop.hidden=scrollY<innerHeight*1.5;};
  addEventListener('scroll',check,{passive:true});
  toTop.onclick=()=>{scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});$('#main').focus({preventScroll:true});};
  check();
}
$('#copy-discord').onclick=async e=>{const status=$('#copy-discord-status');try{await navigator.clipboard.writeText(e.currentTarget.dataset.username);status.textContent='Copied.';}catch{status.textContent='Copy failed. The username is uxmbra.';}};
$('#feedback').onclick=()=>$('#feedback-dialog').showModal();
$('#maintainer-contact').onclick=()=>$('#feedback-dialog').showModal();
// Manage guide data is a maintainer tool: open the guide with ?edit to show it.
$('#manage').hidden=!EDITING;
// The editor's code is fetched when it is asked for, so visitors never download it.
$('#manage').onclick=()=>{if(guide)import('./app/editor.js').then(editor=>{editor.renderEditor();$('#manager').showModal();}).catch(()=>status('The editor could not be loaded. Check your connection, refresh the page and try again.',true));};
if(document.modelContext?.registerTool){try{Promise.resolve(document.modelContext.registerTool({name:'configure_crafting_calculator',description:'Select a guide recipe and set its desired output quantity in the visible calculator. Does not add it to a plan or save guide data.',inputSchema:{type:'object',properties:{recipeId:{type:'string'},quantity:{type:'integer',minimum:1,maximum:MAX_QUANTITY}},required:['recipeId','quantity'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute(input){if(!input||typeof input.recipeId!=='string')throw new Error('Recipe ID is required.');const r=recipes.find(r=>r.id===input.recipeId);if(!r)throw new Error('Recipe not found.');const result=calculate(r,input.quantity);S.selectedId=r.id;S.quantity=input.quantity;S.category=r.categoryId;if(S.category==='business')configureBusiness(r.id,input.quantity);if(S.category==='weapons')S.weaponTier=r.tier;if(S.category==='ammo')S.ammoMethod=r.method;if(S.category==='substances')S.substanceSection=r.substance;S.smeltMode='target';history.replaceState(history.state,'','#'+S.category);render();return {recipe:r.name,...result};}})).catch(()=>{});}catch{}}
// The page each section opens. A section that is not named here is a list of recipes and opens the crafting page.
// To add a page: write its file in app/, import its render function above and name it here.
Object.assign(pages,{home:renderHome,locations:renderLocations,map:renderCityMap,callouts:renderCallouts,materials:renderMaterials,prices:renderPrices,plan:renderPlanPage,business:renderBusinessPage,substances:renderSubstanceGuide,'heist-guides':renderHeistGuide,gathering:renderGathering,crafting:renderCrafting});
// Drawn above every page, each showing itself only in its own section; then what is refreshed after every redraw.
choosers.push(renderWeaponTiers,renderAmmoMethods,renderSubstanceSections,renderGatheringMethods);
afterRender.push(updatePlanCount,renderPins,noteVisit);
load();
