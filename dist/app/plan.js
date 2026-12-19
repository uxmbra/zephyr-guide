// The crafting plan: the list of recipes, the combined materials, time, cost and where to craft, sharing and copying.
import {calculate,combinePlan,MAX_QUANTITY,planDuration,esc,fmt,recipeHash,encodePlan,expandPlan,materialsCost,planStops} from '../core.js';
import {$,guide,recipes,S,itemName,savePlan} from './state.js';
import {duration,postalLabel,postalTag,materialLink,toast,nameList,costRange,recipeIconTag} from './ui.js';
import {render} from './router.js';
export function renderPlanPage(){$('#content').innerHTML=sharedBanner()+'<div id="plan" class="wide"></div>';bindShared();renderPlan();}
// The top bar always shows how many recipes are in the plan and links to the plan page.
export function updatePlanCount(){const badge=$('#plan-count'),link=$('#plan-link');badge.hidden=!S.plan.length;badge.textContent=S.plan.length;link.setAttribute('aria-label',S.plan.length?`Crafting plan, ${S.plan.length} recipe${S.plan.length===1?'':'s'}`:'Crafting plan');if(S.category==='plan')link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
// The plan is drawn in pieces so that typing a new amount can refresh the notes, time and materials table without
// replacing the field being typed in or the buttons around it (replacing a button mid-click would swallow the click).
const planNote=p=>{const calc=calculate(recipes.find(r=>r.id===p.recipeId),p.quantity);return `${fmt(calc.batches)} craft${calc.batches===1?'':'s'} · ${fmt(calc.output)} output · ${duration(calc.totalTimeSeconds)}${calc.totalTimeSeconds===null?' (time pending)':' crafting'}`;};
// Materials the guide has a recipe for (the smelted metals) can be broken down into what it takes to make them.
const breakable=()=>combinePlan(recipes,S.plan).filter(t=>recipes.some(r=>r.outputItemId===t.itemId)).map(t=>itemName(t.itemId));
function planView(){return S.rawMode&&breakable().length?expandPlan(recipes,S.plan,S.inventory,S.methods):{steps:[],materials:combinePlan(recipes,S.plan,S.inventory)};}
const methodLabel=r=>r.ingredients.filter(i=>i.itemId!=='coal-ore').map(i=>itemName(i.itemId)).join(' + ')||itemName(r.ingredients[0].itemId);
const stepVerb=(s,n)=>s.recipe.categoryId==='smelting'?(n===1?'smelt':'smelts'):(n===1?'craft':'crafts');
const stepNote=s=>s.batches?`${fmt(s.batches)} ${stepVerb(s,s.batches)} ${s.batches===1?'makes':'make'} ${fmt(s.output)}${s.output>s.missing?', '+fmt(s.output-s.missing)+' spare':''} · ${s.totalTimeSeconds===null?'time pending':duration(s.totalTimeSeconds)}`:s.quantity?'You have enough, nothing to make':'Not needed';
function planTime(view){const timing=planDuration(recipes,S.plan,view.steps);return `<strong>${timing.unknownRecipes?'Total time incomplete':'Total crafting time: '+duration(timing.totalSeconds)}</strong><p class="fine">${timing.unknownRecipes?duration(timing.knownSeconds)+' known; '+timing.unknownRecipes+(timing.unknownRecipes===1?' recipe still needs':' recipes still need')+' a duration. ':''}${view.steps.length?'Includes the smelting. ':''}Consecutive crafts only; travel and gathering excluded.</p>`;}
function planExtras(view){
  const cost=materialsCost(guide,recipes,view.materials),stops=planStops(guide,recipes,S.plan,view.steps);
  const costBox=cost.priced.length?`<div class="plan-cost"><p class="eyebrow">COST TO BUY WHAT YOU NEED</p><strong>About ${costRange(cost)}</strong><p class="fine">At <a href="#prices/clean">clean player prices</a>, which move with supply.${cost.unknown.length?' Not counted, no price yet: '+esc(nameList(cost.unknown.map(itemName)))+'.':''}</p></div>`:'';
  const stopsBox=stops.length?`<div class="plan-stops"><p class="eyebrow">WHERE TO CRAFT IT</p><ul>${stops.map(s=>`<li><div><a href="#locations/${esc(s.locationId)}">${esc(s.name)}</a>${s.warning?` <span class="stop-warning">${esc(s.warning)}</span>`:''}<small>${esc(nameList(s.recipes))}</small></div><div class="stop-actions">${s.postcode?postalTag(s):''}${s.onMap?`<a class="stop-map" href="#map/${esc(s.locationId)}">Map</a>`:''}</div></li>`).join('')}</ul></div>`:'';
  return costBox+stopsBox;
}
function planRows(view){
  const row=(t,extra='')=>`<tr class="${t.quantity?'':'none'}"><td>${materialLink(t.itemId)}${extra}</td><td data-required="${esc(t.itemId)}">${fmt(t.quantity)}</td><td><input type="number" min="0" max="1000000000000" step="1" inputmode="numeric" data-owned="${esc(t.itemId)}" aria-label="${esc(itemName(t.itemId))} already owned" value="${t.owned}"></td><td data-missing="${esc(t.itemId)}">${fmt(t.missing)}</td></tr>`;
  if(!view.steps.length)return view.materials.map(t=>row(t)).join('');
  const method=s=>s.options.length>1?`<select data-method="${esc(s.itemId)}" aria-label="What to make ${esc(itemName(s.itemId))} from">${s.options.map(o=>`<option value="${esc(o.id)}" ${o.id===s.recipe.id?'selected':''}>From ${esc(methodLabel(o))}</option>`).join('')}</select>`:`<small>From ${esc(methodLabel(s.recipe))}</small>`;
  return `<tr class="plan-group"><th colspan="4" scope="colgroup">Make these first</th></tr>${view.steps.map(s=>row(s,`<small data-step-note="${esc(s.itemId)}">${esc(stepNote(s))}</small>${method(s)}`)).join('')}<tr class="plan-group"><th colspan="4" scope="colgroup">Gather or buy these</th></tr>${view.materials.map(t=>row(t)).join('')}`;
}
function planProblem(){const invalid=!!document.querySelector('.plan input[aria-invalid]');$('#copy-plan').disabled=invalid;$('#share-plan').disabled=invalid;return invalid;}
// After an amount changes, every figure worked out from it is refreshed where it stands. The rows themselves never change while
// typing (a row is listed even when its amount drops to 0), so no field loses its place.
function refreshPlan(){
  const view=planView();
  for(const t of [...view.steps,...view.materials]){const required=document.querySelector(`[data-required="${t.itemId}"]`);if(!required)continue;required.textContent=fmt(t.quantity);required.closest('tr').classList.toggle('none',!t.quantity);document.querySelector(`[data-missing="${t.itemId}"]`).textContent=fmt(t.missing);}
  for(const s of view.steps){const note=document.querySelector(`[data-step-note="${s.itemId}"]`);if(note)note.textContent=stepNote(s);}
  $('.plan-time').innerHTML=planTime(view);
  $('.plan-extras').innerHTML=planExtras(view);
  $('#plan-status').textContent=planProblem()?'Correct the highlighted amounts.':'';
}
export const planLink=()=>location.origin+location.pathname+'#plan/'+encodePlan(S.plan);
function planTextExtras(view){
  const cost=materialsCost(guide,recipes,view.materials),stops=planStops(guide,recipes,S.plan,view.steps);
  return (cost.priced.length?`\n\nCost to buy what is needed: about ${costRange(cost)} clean at player prices${cost.unknown.length?' (no price yet for '+nameList(cost.unknown.map(itemName))+')':''}`:'')+(stops.length?'\n\nWhere to craft:\n'+stops.map(s=>`${s.name}${s.postcode?' ('+postalLabel(s).toLowerCase()+' '+s.postcode+')':''}: ${nameList(s.recipes)}${s.warning?' ['+s.warning+']':''}`).join('\n'):'');
}
function planText(){
  const view=planView(),timing=planDuration(recipes,S.plan,view.steps),line=t=>`${itemName(t.itemId)}: ${t.quantity} required / ${t.owned} owned / ${t.missing} needed`;
  return 'ZEPHYR RP — Crafting plan\n'+S.plan.map(p=>{const r=recipes.find(r=>r.id===p.recipeId),calc=calculate(r,p.quantity);return `${r.name}: ${p.quantity} requested (${calc.batches} craft${calc.batches===1?'':'s'}; time: ${duration(calc.totalTimeSeconds)})`;}).join('\n')+'\n'+(timing.unknownRecipes?'Time incomplete: '+duration(timing.knownSeconds)+' known; '+timing.unknownRecipes+(timing.unknownRecipes===1?' recipe is':' recipes are')+' missing a duration.':'Total crafting time: '+duration(timing.totalSeconds))+(view.steps.length?'\n\nMake first:\n'+view.steps.map(s=>`${line(s)}${s.batches?` (${s.batches} ${stepVerb(s,s.batches)} from ${methodLabel(s.recipe)})`:''}`).join('\n')+'\n\nGather or buy:\n':'\n\n')+view.materials.map(line).join('\n')+planTextExtras(view);
}
export function renderPlan(){
  updatePlanCount();
  if(!$('#plan'))return;
  savePlan();
  const view=planView(),names=breakable(),some=names.length>3?names.slice(0,3).join(', ')+' and more':names.join(', ').replace(/, ([^,]*)$/,' and $1');
  $('#plan').innerHTML=`<section class="plan"><div class="section-header"><h2>Your crafting plan</h2><span class="muted">Saved on this device</span></div>${!S.plan.length?`<p class="muted">${S.category==='plan'?'Your plan is empty. Open any recipe, set how many you need and choose Add to crafting plan. Everything you add is combined here into one materials list.':'Add recipes to combine their materials into one preparation list. It stays here until you clear it.'}</p>`:`<ul>${S.plan.map(p=>{const r=recipes.find(r=>r.id===p.recipeId);return `<li><div><a href="${esc(recipeHash(r))}" data-reveal>${recipeIconTag(r)}${esc(r.name)}</a> <small data-plan-note="${esc(p.recipeId)}">${planNote(p)}</small></div><div class="plan-entry"><input type="number" min="1" max="${MAX_QUANTITY}" step="1" inputmode="numeric" data-plan-quantity="${esc(p.recipeId)}" aria-label="How many ${esc(r.name)} you want" value="${p.quantity}"><button data-remove="${esc(p.recipeId)}" aria-label="Remove ${esc(r.name)} from plan">Remove</button></div></li>`;}).join('')}</ul>${names.length?`<label class="plan-raw"><input type="checkbox" id="plan-raw" ${S.rawMode?'checked':''}><span><strong>Break down to raw materials</strong><small>Works out the smelting for ${esc(some)}, so the list shows what to gather.</small></span></label>`:''}<div class="plan-time">${planTime(view)}</div><div class="plan-extras">${planExtras(view)}</div><table><thead><tr><th>Material</th><th>Required</th><th>You have</th><th>Still need</th></tr></thead><tbody>${planRows(view)}</tbody></table><p class="fine">Change an amount in the list to update the totals. Repeated requests for the same recipe are combined before rounding to full crafts. ${view.steps.length?'What you already have of a metal reduces how much is smelted, and so the ore for it.':'Inventory reduces the shopping list, not the number of crafts.'}</p><div class="plan-actions"><button id="copy-plan">Copy materials list</button><button id="share-plan">Copy plan link</button><button id="clear-plan" class="quiet">Clear plan</button></div><p id="plan-status" role="status" class="fine"></p>`}</section>`;
  if(!S.plan.length)return;
  // Typing a new amount updates that recipe and everything worked out from it straight away.
  document.querySelectorAll('[data-plan-quantity]').forEach(input=>input.oninput=()=>{
    const entry=S.plan.find(p=>p.recipeId===input.dataset.planQuantity),n=Number(input.value);
    try{if(input.value.trim()==='')throw new Error('Enter a whole number from 1 to 1,000,000.');calculate(recipes.find(r=>r.id===entry.recipeId),n);}
    catch(e){input.setAttribute('aria-invalid','true');planProblem();$('#plan-status').textContent=e.message;return;}
    input.removeAttribute('aria-invalid');entry.quantity=n;savePlan();
    document.querySelector(`[data-plan-note="${entry.recipeId}"]`).textContent=planNote(entry);
    refreshPlan();
  });
  document.querySelectorAll('[data-owned]').forEach(input=>input.oninput=()=>{
    const n=Number(input.value);
    if(!Number.isSafeInteger(n)||n<0||n>1e12||input.value===''){input.setAttribute('aria-invalid','true');planProblem();$('#plan-status').textContent='Owned quantities must be whole numbers from 0 to 1,000,000,000,000.';return;}
    input.removeAttribute('aria-invalid');S.inventory[input.dataset.owned]=n;savePlan();refreshPlan();
  });
  // Switching the breakdown on or off, or choosing another way to make a metal, changes which rows there are, so the plan is redrawn.
  if($('#plan-raw'))$('#plan-raw').onchange=e=>{S.rawMode=e.target.checked;renderPlan();$('#plan-raw').focus();};
  document.querySelectorAll('[data-method]').forEach(select=>select.onchange=()=>{S.methods[select.dataset.method]=select.value;renderPlan();document.querySelector(`[data-method="${select.dataset.method}"]`)?.focus();});
  // Removing a recipe or clearing the plan can be taken back for a few seconds, in case of a slip.
  const undo=()=>{const before={plan:S.plan.map(p=>({...p})),inventory:{...S.inventory}};return {label:'Undo',action:()=>{S.plan=before.plan;S.inventory=before.inventory;savePlan();renderPlan();}};};
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{const back=undo(),name=recipes.find(r=>r.id===b.dataset.remove).name;S.plan=S.plan.filter(p=>p.recipeId!==b.dataset.remove);renderPlan();toast(name+' removed from your plan.',back);});
  $('#clear-plan').onclick=()=>{const back=undo();S.plan=[];S.inventory={};renderPlan();toast('Crafting plan cleared.',back);};
  $('#copy-plan').onclick=async()=>{try{await navigator.clipboard.writeText(planText());$('#plan-status').textContent='Materials list copied.';}catch{$('#plan-status').textContent='Clipboard access is unavailable. You can select and copy the table manually.';}};
  $('#share-plan').onclick=async()=>{try{await navigator.clipboard.writeText(planLink());$('#plan-status').textContent='Plan link copied. Whoever opens it gets the same recipes and amounts.';}catch{$('#plan-status').textContent='Clipboard access is unavailable here.';}};
}
// A plan that arrived by link while this device already has one: show what is in it and let the visitor choose.
function sharedBanner(){
  if(!S.sharedPlan)return '';
  const list=S.sharedPlan.map(p=>fmt(p.quantity)+' '+recipes.find(r=>r.id===p.recipeId).name);
  return `<section class="shared-plan" aria-label="Shared crafting plan"><div><p class="eyebrow">SHARED WITH YOU</p><h2>A crafting plan with ${S.sharedPlan.length} ${S.sharedPlan.length===1?'recipe':'recipes'}</h2><p class="muted">${esc(list.slice(0,6).join(', '))}${list.length>6?' and '+(list.length-6)+' more':''}. You already have a plan on this device, so choose what to do with this one.</p></div><div class="shared-actions"><button id="shared-add" class="primary">Add to my plan</button><button id="shared-replace">Replace my plan</button><button id="shared-ignore" class="quiet">Ignore</button></div></section>`;
}
function bindShared(){
  if(!S.sharedPlan)return;
  const finish=message=>{S.sharedPlan=null;render();$('#main').focus({preventScroll:true});if(message)toast(message);};
  $('#shared-add').onclick=()=>{for(const entry of S.sharedPlan){const mine=S.plan.find(p=>p.recipeId===entry.recipeId);if(mine)mine.quantity=Math.min(MAX_QUANTITY,mine.quantity+entry.quantity);else S.plan.push({...entry});}finish('Shared plan added to yours.');};
  $('#shared-replace').onclick=()=>{S.plan=S.sharedPlan.map(entry=>({...entry}));finish('Your plan was replaced with the shared one.');};
  $('#shared-ignore').onclick=()=>finish();
}
