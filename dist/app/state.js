// What is loaded and what the visitor has chosen, shared by every other file, plus the small lookups they all use.
// Nothing here draws anything.
import {calculate,GUIDE_TEXT_FIELDS} from '../core.js';
export const $=s=>document.querySelector(s);
// The guide is opened with ?edit by a maintainer to show the data editor.
export const EDITING=new URLSearchParams(location.search).has('edit');
const PLAN_KEY='zephyr-plan';
export const PINS_KEY='zephyr-pins';
export const RECENT_KEY='zephyr-recent',RECENT_LIMIT=6;
// The loaded guide. Every file may read these; they are only ever replaced whole, by setData, when the guide loads and
// when a maintainer previews an edit.
export let guide,recipes=[];
export function setData(g,r){guide=g;recipes=r;}
// Everything the visitor has chosen. One object, so any file can read or change a value and every other file sees it.
export const S={
  category:'home',
  // The recipe in the calculator and how many of it are wanted.
  selectedId:undefined,quantity:60,
  // The crafting plan: its recipes, what the visitor already owns, whether it is broken down to raw materials, and which
  // recipe to use for a material that has more than one.
  plan:[],inventory:{},rawMode:false,methods:{},
  // A plan opened from someone's link, waiting for the visitor to choose what to do with it.
  sharedPlan:null,
  // Smelting: "What I have" or "What I need", and the amounts typed into "What I have".
  smeltMode:(()=>{try{return localStorage.getItem('smeltMode')==='target'?'target':'available';}catch{return 'available';}})(),
  availableAmount:null,availableItemId:'',availableCoal:null,
  // Which tier, method or guide a section is showing.
  weaponTier:3,ammoMethod:'mainland',substanceSection:'meth',heistGuideId:undefined,gatheringMethod:'hobo-camps',
  materialId:undefined,
  priceKey:undefined,priceMoney:'clean',
  // What the City map is showing: a place's id, postal-<number>, or nothing for the whole city.
  mapSub:'',
  // What the Callouts map is showing: a callout's id, postal-<number>, or nothing for every callout.
  calloutSub:'',
  // The address of a materials-list link just followed, see revealRecipe in router.js.
  revealHash:null,
  // Pages kept at the top of the menu.
  pins:(()=>{try{const saved=JSON.parse(localStorage.getItem(PINS_KEY));return Array.isArray(saved)?[...new Set(saved.filter(hash=>typeof hash==='string'))].slice(0,60):[];}catch{return [];}})(),
  // The recipes, guides and materials opened lately, newest first, for the home page.
  recent:(()=>{try{const saved=JSON.parse(localStorage.getItem(RECENT_KEY));return Array.isArray(saved)?[...new Set(saved.filter(hash=>typeof hash==='string'))].slice(0,RECENT_LIMIT):[];}catch{return [];}})(),
  // The list of changes, once it has loaded.
  changelog:[],
};
export const hasGuideText=entry=>GUIDE_TEXT_FIELDS.some(key=>entry?.[key]?.trim());
export const heistGuides=()=>guide.heistGuides||[];
export const recipe=()=>recipes.find(r=>r.id===S.selectedId);
export const itemName=id=>guide.items.find(i=>i.id===id)?.name||id;
// The crafting plan lives on this device, so it survives a refresh or a trip back into the game.
export function savePlan(){try{if(S.plan.length||Object.keys(S.inventory).length||S.rawMode)localStorage.setItem(PLAN_KEY,JSON.stringify({plan:S.plan,inventory:S.inventory,raw:S.rawMode,methods:S.methods}));else localStorage.removeItem(PLAN_KEY);}catch{}}
export function restorePlan(){
  let saved={};try{saved=JSON.parse(localStorage.getItem(PLAN_KEY))||{};}catch{}
  S.plan=[];S.inventory={};S.rawMode=saved.raw===true;S.methods={};
  for(const entry of Array.isArray(saved.plan)?saved.plan:[]){const r=recipes.find(r=>r.id===entry?.recipeId);try{if(r&&!S.plan.some(p=>p.recipeId===r.id)){calculate(r,entry.quantity);S.plan.push({recipeId:r.id,quantity:entry.quantity});}}catch{}}
  for(const [itemId,owned] of Object.entries(saved.inventory&&typeof saved.inventory==='object'?saved.inventory:{}))if(guide.items.some(i=>i.id===itemId)&&Number.isSafeInteger(owned)&&owned>=0&&owned<=1e12)S.inventory[itemId]=owned;
  for(const [itemId,recipeId] of Object.entries(saved.methods&&typeof saved.methods==='object'?saved.methods:{}))if(recipes.some(r=>r.id===recipeId&&r.outputItemId===itemId))S.methods[itemId]=recipeId;
}
export function productName(r){return r.name.split(' (')[0].replace(/ Ingot$/,'');}
