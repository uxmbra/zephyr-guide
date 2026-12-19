export const MAX_QUANTITY=1000000;
export const SUBSTANCE_SECTIONS={meth:'Meth',cocaine:'Cocaine',weed:'Weed',lsd:'LSD'};
export const GATHERING_METHODS={'hobo-camps':'Hobo Camps','bin-diving':'Bin Diving','metal-detecting':'Metal Detecting','scrap-yard':'Scrap Yard','recycling-centre':'Recycling Centre'};
export const AMMO_METHODS={mainland:'Mainland',cayo:'Cayo'};
// Player prices come in clean and dirty money, each split into these categories (in display order).
export const PRICE_MONEY={clean:'Clean',dirty:'Dirty'};
export const PRICE_CATEGORIES={materials:'Materials',guns:'Guns',ammo:'Ammo',blueprints:'BP’s',drugs:'Drugs'};
// The price category a crafted item falls under when its entry does not name one.
const RECIPE_PRICE_CATEGORY={weapons:'guns',ammo:'ammo',substances:'drugs'};
// Chapters of every written guide (substances, gathering and heists), in display order.
export const GUIDE_SECTIONS={overview:'Overview',requirements:'Before you start',locations:'Locations',steps:'Step-by-step guide',tips:'Tips & notes'};
export const GUIDE_TEXT_FIELDS=Object.keys(GUIDE_SECTIONS);
// Looks a visitor can pick, in the order the picker shows them, under the headings in THEME_GROUPS. Each has a block of colours
// in theme.css; `color` is its sidebar colour, which the browser paints around the page.
export const THEME_GROUPS={guide:'Guide looks',palettes:'Popular palettes',fun:'Just for fun'};
export const THEMES=[
 {id:'zephyr',group:'guide',name:'Zephyr',note:'The city’s own colours: deep purple and violet.',scheme:'dark',color:'#120d1f'},
 {id:'slate',group:'guide',name:'Slate',note:'The guide’s earlier look: deep slate and teal.',scheme:'dark',color:'#0f1519'},
 {id:'light',group:'guide',name:'Light',note:'Clean and bright for daytime.',scheme:'light',color:'#ffffff'},
 {id:'midnight',group:'guide',name:'Midnight',note:'Pure black for OLED screens.',scheme:'dark',color:'#060809'},
 {id:'sepia',group:'guide',name:'Sepia',note:'Soft brown on paper, easy on tired eyes.',scheme:'light',color:'#eadcc0'},
 {id:'contrast',group:'guide',name:'High contrast',note:'Black, white and bold colours.',scheme:'dark',color:'#000000'},
 {id:'nord',group:'palettes',name:'Nord',note:'Cool arctic blues.',scheme:'dark',color:'#292e39'},
 {id:'dracula',group:'palettes',name:'Dracula',note:'Purple on charcoal.',scheme:'dark',color:'#21222c'},
 {id:'catppuccin',group:'palettes',name:'Catppuccin',note:'Soft pastels on a dark base.',scheme:'dark',color:'#181825'},
 {id:'catppuccin-latte',group:'palettes',name:'Catppuccin Latte',note:'The same pastels, light and milky.',scheme:'light',color:'#e6e9ef'},
 {id:'tokyo-night',group:'palettes',name:'Tokyo Night',note:'City-light blues after dark.',scheme:'dark',color:'#16161e'},
 {id:'one-dark',group:'palettes',name:'One Dark',note:'The classic code editor look.',scheme:'dark',color:'#21252b'},
 {id:'gruvbox',group:'palettes',name:'Gruvbox',note:'Warm retro browns and yellows.',scheme:'dark',color:'#1d2021'},
 {id:'monokai',group:'palettes',name:'Monokai',note:'Lime and orange on olive black.',scheme:'dark',color:'#1e1f1c'},
 {id:'rose-pine',group:'palettes',name:'Rosé Pine',note:'Muted rose and gold.',scheme:'dark',color:'#16141f'},
 {id:'solarized-dark',group:'palettes',name:'Solarized Dark',note:'Low-glare teal on deep blue.',scheme:'dark',color:'#00232d'},
 {id:'solarized-light',group:'palettes',name:'Solarized Light',note:'Warm paper tones.',scheme:'light',color:'#f4ecd7'},
 {id:'night-drive',group:'fun',name:'Night Drive',note:'Neon pink and cyan. Sunglasses at night recommended.',scheme:'dark',color:'#150826'},
 {id:'mainframe',group:'fun',name:'Mainframe',note:'Green on black, in a terminal font. You’re in.',scheme:'dark',color:'#010702'},
 {id:'dirty-money',group:'fun',name:'Dirty Money',note:'Greenbacks and gold. Fresh from the wash.',scheme:'dark',color:'#08140c'},
 {id:'bubblegum',group:'fun',name:'Bubblegum',note:'Pink. Extremely pink.',scheme:'light',color:'#ffd6ea'},
 {id:'crayon',group:'fun',name:'Crayon',note:'Comic Sans and crayons, for very serious crafting.',scheme:'light',color:'#fff3c4'},
 {id:'candy-cane',group:'fun',name:'Candy Cane',note:'Red, white and holly green. Festive.',scheme:'light',color:'#ffffff'},
];
export const SYSTEM_THEME='system';
// The visitor's own theme, made in the picker from five colours and saved on their device only.
export const CUSTOM_THEME='custom';
// Turns a saved choice into a theme id: `system` follows the device, and anything unknown is the default look.
export function resolveTheme(choice,prefersLight=false){if(choice===SYSTEM_THEME)return prefersLight?'light':'zephyr';if(choice===CUSTOM_THEME)return CUSTOM_THEME;return THEMES.some(t=>t.id===choice)?choice:THEMES[0].id;}
// The colours a visitor picks for their own theme, starting from the Zephyr look. Every other colour is worked out from these.
export const CUSTOM_PICKS=[{id:'bg',name:'Background'},{id:'panel',name:'Cards'},{id:'text',name:'Text'},{id:'accent',name:'Accent'},{id:'gold',name:'Highlight'}];
export const CUSTOM_DEFAULTS={bg:'#0e0a17',panel:'#181228',text:'#eee9f8',accent:'#a78bfa',gold:'#f4b860'};
export const isHexColour=value=>/^#[0-9a-f]{6}$/i.test(value);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const toHex=channels=>'#'+channels.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('');
// A colour part of the way (0 to 1) from `a` to `b`.
export const mixColour=(a,b,amount)=>{const x=rgb(a),y=rgb(b);return toHex(x.map((v,i)=>v+(y[i]-v)*amount));};
const luminance=hex=>{const [r,g,b]=rgb(hex).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
// The WCAG contrast ratio of two colours: 1 (the same) to 21 (black on white). Body text needs 4.5 or more to be easy to read.
export const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
// How different two colours look (CIE76 delta E): under about 30, two map pins are easy to mix up.
const lab=hex=>{const [r,g,b]=rgb(hex).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;const x=f((r*.4124+g*.3576+b*.1805)/.95047),y=f(r*.2126+g*.7152+b*.0722),z=f((r*.0193+g*.1192+b*.9505)/1.08883);return [116*y-16,500*(x-y),200*(y-z)];};
export const colourDifference=(a,b)=>{const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
// Moves `colour` toward `target` a little at a time until it has `ratio` against every one of `backgrounds`.
function readable(colour,backgrounds,ratio,target){for(let step=0;step<=50;step++){const c=mixColour(colour,target,step/50);if(backgrounds.every(b=>contrast(c,b)>=ratio))return c;}return target;}
// Builds a whole theme from the visitor's picks. Whatever they choose, text stays readable: a background too close to mid-grey is
// darkened or lightened, and text, links and highlights are nudged until they stand out. `adjusted` names the picks that moved.
export function buildCustomTheme(picks={}){
 const p={...CUSTOM_DEFAULTS};
 for(const {id} of CUSTOM_PICKS)if(isHexColour(picks?.[id]))p[id]=picks[id].toLowerCase();
 const dark=luminance(p.bg)<.18,far=dark?'#ffffff':'#000000',near=dark?'#000000':'#ffffff';
 const bg=readable(p.bg,[far],9,near),panel=readable(p.panel,[far],9,near);
 const sidebar=mixColour(bg,panel,.4),panel2=mixColour(panel,far,.025);
 const raised=dark?mixColour(panel,far,.08):mixColour(panel,near,.6),raised2=mixColour(panel,far,.05);
 const field=dark?mixColour(bg,near,.35):mixColour(panel,near,.7),media=dark?mixColour(bg,near,.5):mixColour(bg,far,.07);
 const surfaces=[bg,panel,panel2,raised,raised2,sidebar,field],main=[bg,panel,panel2,sidebar];
 const text=readable(p.text,surfaces,7,far);
 const muted=readable(mixColour(text,panel,.3),main,4.5,text),faint=readable(mixColour(text,panel,.5),main,3.2,text);
 const accent=readable(p.accent,[bg,panel,panel2],4.5,far),accentStrong=readable(mixColour(accent,far,.3),[bg,panel],4.5,far);
 const ink=readable(mixColour(accent,near,.85),[accent,accentStrong],7,near);
 const gold=readable(p.gold,[bg,panel,panel2],4.5,far);
 // Warnings and the substance pins on the map use `danger`: red, unless the accent or highlight is already red, then orange or pink.
 const apart=c=>Math.min(colourDifference(c,accent),colourDifference(c,gold)),dangers=(dark?['#ff9b8f','#ffb057','#ff8fd8']:['#b3261e','#a34a00','#a3177a']).map(c=>readable(c,[bg,panel],4.5,far));
 const danger=apart(dangers[0])>=30?dangers[0]:dangers.reduce((best,c)=>apart(c)>apart(best)?c:best);
 const tokens={bg,'bg-glow':mixColour(bg,accent,.22),sidebar,panel,'panel-2':panel2,raised,'raised-2':raised2,field,media,line:mixColour(panel,text,.12),'line-strong':mixColour(panel,text,.22),text,muted,faint,accent,'accent-strong':accentStrong,ink,gold,danger,shade:dark?'#000000':mixColour(text,bg,.2)};
 return {picks:p,scheme:dark?'dark':'light',tokens,adjusted:CUSTOM_PICKS.filter(({id})=>tokens[id]!==p[id]).map(({id})=>id)};
}
export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt=n=>n.toLocaleString('en-AU');
// Pages that are built from the data rather than listed as a category in guide.json.
export const EXTRA_PAGES={home:'Home',locations:'Locations & benches',map:'City map',callouts:'Callouts',materials:'Materials',prices:'Player prices',plan:'Crafting plan'};
// One line about each section, shown on its card on the home page. Every category in guide.json needs a line here (the tests check).
export const SECTION_NOTES={
 ammo:'Every calibre from 9mm to 12 Gauge, for the Mainland and Cayo benches.',
 weapons:'Pistols, SMGs, shotguns and rifles, sorted by bench tier.',
 attachments:'Suppressors, extended clips and more.',
 blackmarket:'Special-finish guns like the M4A1 Arctic White, from a hidden tunnel bench.',
 melee:'From a baseball bat to a katana.',
 heist:'Bolt cutters, thermite and electronic kits for the job.',
 generic:'Everyday items for life in the city.',
 smelting:'Turn raw ore into brass, steel, copper and gold. Start from what you have.',
 business:'Repair kits and performance parts for mechanics, worked out by quota.',
 substances:'Step-by-step guides with field and lab locations.',
 gathering:'Where to collect raw materials, what to bring and what you get.',
 'heist-guides':'Plan the job: what to bring, where to go and which items to craft.',
 locations:'Postcodes, maps and bench photos for every crafting spot.',
 map:'Every spot in the guide on the postal map, and a finder for any postal.',
 callouts:'The names everyone uses for each part of the map, so a call on comms means the same spot to all.',
 materials:'Look up any material: how to get it and every recipe that uses it.',
 prices:'What players pay each other, in clean or dirty money.',
};
// A category in guide.json with "hidden": true keeps its data but is left out of the menu, the home page, search and addresses
// (an address for it goes to the home page). Remove the line, or set it to false, to bring the section back.
export const shownCategories=guide=>guide.categories.filter(c=>!c.hidden);
export const isShown=(guide,id)=>guide.categories.some(c=>c.id===id&&!c.hidden);
// A page that is not a category (such as callouts) is hidden the same way by naming it in guide.json's "hiddenPages" list.
export const pageShown=(guide,id)=>Object.hasOwn(EXTRA_PAGES,id)&&!(guide.hiddenPages||[]).includes(id);
const HOME_GROUPS=[
 {title:'Crafting',note:'Recipes with a calculator, a bench and a postcode.',ids:['ammo','weapons','blackmarket','attachments','melee','heist','generic','smelting','business']},
 {title:'Guides',note:'Written walkthroughs for activities in the city.',ids:['substances','gathering','heist-guides']},
 {title:'Reference',note:'Look things up fast.',ids:['locations','map','callouts','materials','prices']},
];
// The sections on the home page, in groups. A category the groups do not name yet joins Crafting, so nothing is ever left off.
export function homeSections(guide){
  const exists=id=>id!=='home'&&id!=='plan'&&(pageShown(guide,id)||isShown(guide,id)),placed=new Set(HOME_GROUPS.flatMap(g=>g.ids));
  return HOME_GROUPS.map((group,index)=>({title:group.title,note:group.note,ids:[...group.ids.filter(exists),...(index?[]:shownCategories(guide).map(c=>c.id).filter(id=>!placed.has(id)))]})).filter(group=>group.ids.length);
}
// Every page has an address: #category, or #category/selection for a recipe, tier, method, guide section, heist guide, location or material.
// No address, or one the guide does not know, is the home page.
export function resolveRoute(hash,guide,recipes){
  const [id,sub='',extra='']=String(hash||'').replace(/^#/,'').split('/');
  const category=pageShown(guide,id)||isShown(guide,id)?id:'home';
  const route={category};
  if(!sub)return route;
  const recipe=recipes.find(r=>r.id===sub&&r.categoryId===category);
  if(recipe){route.recipeId=recipe.id;if(recipe.tier)route.tier=recipe.tier;if(recipe.method)route.method=recipe.method;return route;}
  if(category==='weapons'&&/^tier-[123]$/.test(sub))route.tier=Number(sub.slice(5));
  else if(category==='ammo'&&Object.hasOwn(AMMO_METHODS,sub))route.method=sub;
  else if(category==='substances'&&Object.hasOwn(SUBSTANCE_SECTIONS,sub))route.substance=sub;
  else if(category==='gathering'&&Object.hasOwn(GATHERING_METHODS,sub))route.gathering=sub;
  else if(category==='heist-guides'&&(guide.heistGuides||[]).some(g=>g.id===sub))route.heistGuide=sub;
  else if(category==='locations'&&guide.locations.some(l=>l.id===sub))route.location=sub;
  else if(category==='map'&&/^postal-\d{1,4}$/.test(sub))route.postal=String(Number(sub.slice(7)));
  else if(category==='map'&&mapPlaces(guide).some(p=>p.id===sub))route.place=sub;
  else if(category==='map'&&sub.startsWith('gang-')&&mappedGangs(guide).some(g=>g.id===sub.slice(5)))route.gang=sub.slice(5);
  else if(category==='callouts'&&/^postal-\d{1,4}$/.test(sub))route.postal=String(Number(sub.slice(7)));
  else if(category==='callouts'&&calloutAreas(guide).some(c=>c.id===sub))route.callout=sub;
  else if(category==='materials'&&guide.items.some(i=>i.id===sub))route.material=sub;
  else if(category==='prices'){
    // #prices/clean, #prices/dirty/<item>, or #prices/<item> for whichever money it has a price in (clean first).
    if(Object.hasOwn(PRICE_MONEY,sub)){route.money=sub;if(priceList(guide,recipes,sub).some(p=>p.key===extra))route.price=extra;}
    else{const money=Object.keys(PRICE_MONEY).find(m=>priceList(guide,recipes,m).some(p=>p.key===sub));if(money){route.money=money;route.price=sub;}}
  }
  else if(category==='plan'){const shared=decodePlan(sub,recipes);if(shared.length)route.shared=shared;}
  return route;
}
// A plan can be passed on as an address: #plan/ammo-9mm.600_smelting-brass.12 is each recipe ID, a dot and the amount,
// joined by underscores. Reading one back keeps only recipes the guide still has, with sensible amounts, once each.
export function encodePlan(plan){return plan.map(p=>p.recipeId+'.'+p.quantity).join('_');}
export function decodePlan(text,recipes){
  const plan=[];
  for(const part of String(text||'').split('_').slice(0,200)){
    const match=/^([a-z0-9-]+)\.([1-9]\d{0,6})$/.exec(part);
    if(!match||Number(match[2])>MAX_QUANTITY||plan.some(p=>p.recipeId===match[1])||!recipes.some(r=>r.id===match[1]))continue;
    plan.push({recipeId:match[1],quantity:Number(match[2])});
  }
  return plan;
}
// Pages worth pinning are the ones with a selection in their address: a recipe, a written guide or a material.
// Returns the tidy address with a name and a short description, or null for anything else (or anything that no longer exists).
export function pinDetails(hash,guide,recipes){
  const r=resolveRoute(hash,guide,recipes),category=guide.categories.find(c=>c.id===r.category);
  if(r.category==='business')return null;
  if(r.recipeId){const recipe=recipes.find(x=>x.id===r.recipeId);return {hash:'#'+r.category+'/'+recipe.id,label:recipe.name,detail:[category.name,recipe.tier?'Tier '+recipe.tier:'',recipe.method?AMMO_METHODS[recipe.method]:''].filter(Boolean).join(' · ')};}
  if(r.substance)return {hash:'#substances/'+r.substance,label:SUBSTANCE_SECTIONS[r.substance],detail:'Substance guide'};
  if(r.gathering)return {hash:'#gathering/'+r.gathering,label:GATHERING_METHODS[r.gathering],detail:'Gathering guide'};
  if(r.heistGuide)return {hash:'#heist-guides/'+r.heistGuide,label:guide.heistGuides.find(g=>g.id===r.heistGuide).name,detail:'Heist guide'};
  if(r.material)return {hash:'#materials/'+r.material,label:guide.items.find(i=>i.id===r.material).name,detail:'Material'};
  return null;
}
// The city map (map.js) is MAP_SIZE pixels square at its sharpest zoom. A pin is [x, y] in those pixels.
export const MAP_SIZE=10240;
export const validPin=pin=>Array.isArray(pin)&&pin.length===2&&pin.every(n=>Number.isFinite(n)&&n>=0&&n<=MAP_SIZE);
const slug=text=>String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// A location's warnings, such as "Crews only" or "Rob zone": [{title, text}] from guide.json, shown as banners in order.
export const locationWarnings=location=>Array.isArray(location?.warnings)?location.warnings:[];
// The short form for the plan's stops and map pins: the titles, joined.
export const warningTitles=location=>locationWarnings(location).map(w=>w.title).join(' · ');
// Everything with a pin, for the City map page: crafting locations, then the map spots in the written guides that are shown.
// Each has an id for its address (#map/<id>), the page it comes from (href) and a group for colouring and filtering.
export function mapPlaces(guide){
  const places=[];
  for(const l of guide.locations){if(!validPin(l.pin))continue;const benches=guide.benches.filter(b=>b.locationId===l.id);places.push({id:l.id,pin:l.pin,title:benches.length===1?benches[0].name:l.name,detail:l.notes||'',postcode:l.postcode||'',postcodeType:l.postcodeType||'',group:'crafting',kicker:'Crafting',href:'#locations/'+l.id,warning:warningTitles(l)});}
  const guides=[...Object.entries(SUBSTANCE_SECTIONS).map(([id,name])=>['substances',id,name,guide.substanceGuides?.[id]]),...Object.entries(GATHERING_METHODS).map(([id,name])=>['gathering',id,name,guide.gatheringGuides?.[id]]),...(guide.heistGuides||[]).map(g=>['heist-guides',g.id,g.name,g])];
  for(const [section,id,name,entry] of guides){
    if(!isShown(guide,section))continue;
    for(const image of entry?.images||[]){
      if(!validPin(image.pin))continue;
      const title=String(image.title||name).replace(/\s+map$/i,''),base=id+'-'+(slug(title)||'spot');
      let key=base;for(let n=2;places.some(p=>p.id===key);n++)key=base+'-'+n;
      places.push({id:key,pin:image.pin,title,detail:image.detail||'',postcode:'',group:section,kicker:name,href:'#'+section+'/'+id});
    }
  }
  return places;
}
// Gang turf for the city map: each area with its gang ({id, name, note, color, outline, kind}). outline, when set, draws the edge in a different colour from the fill.
// kind 'racing' marks a racing crew: not hostile, listed apart from the gangs. Areas whose gang is not listed are left out.
export function gangTurf(guide){
  const gangs=new Map((guide.gangs||[]).map(g=>[g.id,g]));
  return (guide.gangTurf||[]).filter(t=>gangs.has(t.gang)&&Array.isArray(t.points)&&t.points.length>=3&&t.points.every(validPin)).map(t=>({id:t.id,gang:gangs.get(t.gang),points:t.points}));
}
// The gangs that have at least one area on the map, in the order guide.json lists them.
export function mappedGangs(guide){const ids=new Set(gangTurf(guide).map(t=>t.gang.id));return (guide.gangs||[]).filter(g=>ids.has(g.id));}
// Callouts: the names players use on comms for parts of the map, each an area with its name on it ({id, name, region, aliases,
// note, points}). They have a map of their own on the Callouts page and are kept off every other map.
export function calloutAreas(guide){return (guide.callouts||[]).filter(c=>c&&typeof c.name==='string'&&Array.isArray(c.points)&&c.points.length>=3&&c.points.every(validPin));}
// The regions callouts are listed under, in the order guide.json first names them. A callout with no region is under "Other".
export function calloutRegions(guide){const regions=new Map();for(const c of calloutAreas(guide)){const name=c.region||'Other';if(!regions.has(name))regions.set(name,[]);regions.get(name).push(c);}return [...regions].map(([name,callouts])=>({name,callouts}));}
// Whether a spot on the map is inside an area (points around its edge, in order).
export function insideArea(points,[x,y]){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;}return hit;}
// The callout a spot is in (the first one listed, if areas overlap), or the nearest one within `reach` map pixels, or null.
export function calloutAt(guide,spot,reach=0){
  const areas=calloutAreas(guide),inside=areas.find(c=>insideArea(c.points,spot));
  if(inside)return {callout:inside,inside:true};
  let best=null,far=Infinity;
  for(const c of areas)for(let i=0,j=c.points.length-1;i<c.points.length;j=i++){
    const [x0,y0]=c.points[j],[x1,y1]=c.points[i],dx=x1-x0,dy=y1-y0,t=dx||dy?Math.max(0,Math.min(1,((spot[0]-x0)*dx+(spot[1]-y0)*dy)/(dx*dx+dy*dy))):0,d=Math.hypot(spot[0]-x0-t*dx,spot[1]-y0-t*dy);
    if(d<far){far=d;best=c;}
  }
  return best&&far<=reach?{callout:best,inside:false}:null;
}
// Local photos have a small copy in images/thumbs/ (always WebP) for the page; the full picture loads when it is enlarged.
export function thumbFor(src){const match=/^images\/(?!thumbs\/)(.+)\.(?:png|jpe?g|webp|gif)$/i.exec(src||'');return match?'images/thumbs/'+match[1]+'.webp':src;}
// The changelog is a list of entries, newest first, that the What's new button shows.
export function validateChangelog(rows){
  const fail=m=>{throw new Error(m);};
  if(!Array.isArray(rows))fail('The changelog must be a list.');
  const ids=new Set();let previous='9999-12-31';
  for(const row of rows){
    if(!row||typeof row!=='object'||Array.isArray(row))fail('Each change must be an object.');
    if(typeof row.id!=='string'||!/^[a-z0-9-]+$/.test(row.id)||ids.has(row.id))fail('Each change needs a unique lowercase ID.');ids.add(row.id);
    if(typeof row.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||new Date(row.date+'T00:00:00Z').toISOString().slice(0,10)!==row.date)fail('Change dates must be real dates written YYYY-MM-DD.');
    if(row.date>previous)fail('Changes must be listed newest first.');previous=row.date;
    if(typeof row.title!=='string'||!row.title.trim())fail('Each change needs a title.');
    if(row.notes!==undefined&&(!Array.isArray(row.notes)||row.notes.some(n=>typeof n!=='string'||!n.trim())))fail('Change notes must be a list of sentences.');
    for(const key of Object.keys(row))if(!['id','date','title','notes'].includes(key))fail('Unknown change field: '+key);
  }
  return true;
}
// How many changes the visitor has not opened. A visitor who has never opened the list sees the last month as new;
// after that, everything above the entry they last saw. If that entry was edited away, its date decides instead.
export function unseenChanges(changelog,seen,today=new Date()){
  if(!changelog.length)return 0;
  if(seen&&typeof seen==='object'){const index=changelog.findIndex(e=>e.id===seen.id);return index>=0?index:changelog.filter(e=>e.date>String(seen.date||'')).length;}
  const cutoff=new Date(today.getTime()-30*864e5).toISOString().slice(0,10);
  return changelog.filter(e=>e.date>=cutoff).length;
}
export function formatDate(date){return new Date(date+'T00:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});}
// Every material with the recipes that make it and the recipes that use it, sorted by name.
// Player prices: what players pay each other in clean or dirty money, from guide.playerPrices. Each entry names a material
// (itemId), a crafted item (recipeId) or its own item (id and name), with a clean price, a dirty price or both.
// priceList gives the rows for one kind of money. Each row has a `key` (its item, recipe or own ID), which is its address
// (#prices/<money>/<key>), and a `category` from PRICE_CATEGORIES. `low` and `high` are null until a price is known; a single
// price has low equal to high. A price given as buy and sell also fills `buy` and `sell` ([low, high] each, or null), and
// low/high then span both. The clean list also holds every material with a city sell price, so the two can be compared.
export function priceCategory(entry,guide,recipes){
  if(entry.category)return entry.category;
  if(entry.itemId!==undefined)return 'materials';
  const recipe=entry.recipeId!==undefined&&recipes.find(r=>r.id===entry.recipeId);
  return recipe?RECIPE_PRICE_CATEGORY[recipe.categoryId]:undefined;
}
export function priceList(guide,recipes,money='clean'){
  const rows=[];
  for(const p of guide.playerPrices||[]){
    if(p[money]===undefined)continue;
    const item=p.itemId!==undefined?guide.items.find(i=>i.id===p.itemId):undefined,recipe=p.recipeId!==undefined?recipes.find(r=>r.id===p.recipeId):undefined;
    const span=v=>v===undefined?null:Array.isArray(v)?v:[v,v],v=p[money],split=typeof v==='object'&&!Array.isArray(v);
    const buy=split?span(v.buy):null,sell=split?span(v.sell):null,all=split?[buy,sell].filter(Boolean).flat():span(v);
    const low=Math.min(...all),high=Math.max(...all);
    rows.push({key:p.itemId||p.recipeId||p.id,name:p.name||item?.name||recipe?.name||p.recipeId,category:priceCategory(p,guide,recipes)||'materials',low,high,buy,sell,unit:p.unit||'each',notes:p.notes||'',updated:p.updated||'',sellPrice:money==='clean'?item?.sellPrice:undefined,hash:item?'#materials/'+item.id:recipe?'#'+recipe.categoryId+'/'+recipe.id:''});
  }
  if(money==='clean')for(const item of guide.items)if(item.sellPrice!==undefined&&!rows.some(r=>r.key===item.id))rows.push({key:item.id,name:item.name,category:'materials',low:null,high:null,buy:null,sell:null,unit:'each',notes:'',updated:'',sellPrice:item.sellPrice,hash:'#materials/'+item.id});
  const order=Object.keys(PRICE_CATEGORIES);
  return rows.sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category)||a.name.localeCompare(b.name,'en',{numeric:true}));
}
// "$40" for one price, "$40–$60" for a range, "Buy $40 · Sell $60" for buy and sell prices, or "" while it is not known.
const formatRange=([low,high])=>'$'+fmt(low)+(high!==low?'–$'+fmt(high):'');
export const formatPrice=row=>row.low===null?'':row.buy||row.sell?[row.buy&&'Buy '+formatRange(row.buy),row.sell&&'Sell '+formatRange(row.sell)].filter(Boolean).join(' · '):formatRange([row.low,row.high]);
// The address of a recipe's page. Every link to a recipe is built with this, so the tests can check each one opens that recipe.
export const recipeHash=r=>'#'+r.categoryId+'/'+r.id;
// Only recipes in sections the site shows are listed, so every one of them can be linked to. An item's optional `gathering`
// list names the Gathering guides (GATHERING_METHODS) that say where to find it.
export function materialIndex(guide,recipes){
  const live=recipes.filter(r=>isShown(guide,r.categoryId)),gathering=isShown(guide,'gathering');
  return guide.items.map(item=>({id:item.id,name:item.name,madeBy:live.filter(r=>r.outputItemId===item.id),usedIn:live.flatMap(r=>{const i=r.ingredients.find(i=>i.itemId===item.id);return i?[{recipe:r,quantity:i.quantity}]:[];}),gatheredFrom:gathering?(item.gathering||[]).filter(id=>Object.hasOwn(GATHERING_METHODS,id)):[]})).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
}
// Every link a material's page shows, with the page each one should open: the recipes that make it or use it, and the Gathering guides for it.
export function materialLinks(guide,recipes,itemId){
  const m=materialIndex(guide,recipes).find(x=>x.id===itemId);
  if(!m)return [];
  return [...m.madeBy.map(r=>({hash:recipeHash(r),recipeId:r.id,categoryId:r.categoryId})),...m.usedIn.map(u=>({hash:recipeHash(u.recipe),recipeId:u.recipe.id,categoryId:u.recipe.categoryId})),...m.gatheredFrom.map(id=>({hash:'#gathering/'+id,gathering:id,categoryId:'gathering'}))];
}
// How many single-letter slips (a wrong, missing, extra or swapped letter) turn one word into another, up to `max`.
// Used to forgive a typo in a search, so it gives up as soon as the words are clearly different.
export function typoDistance(a,b,max=2){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let before=null,previous=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const row=[i];let least=i;
    for(let j=1;j<=b.length;j++){
      const cost=a[i-1]===b[j-1]?0:1;
      row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+cost);
      if(before&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],before[j-2]+1);
      least=Math.min(least,row[j]);
    }
    if(least>max)return max+1;
    before=previous;previous=row;
  }
  return previous[b.length];
}
// Other words people type for the pages that are not sections.
const PAGE_WORDS={locations:['locations','benches'],map:['map','postal map','postals'],callouts:['callouts','callout','comms','call out'],materials:[],prices:['prices','price list'],plan:['plan','shopping list']};
// Finds recipes, guides, locations and materials by name or postcode. Results are ranked: an exact name, then a name that starts
// with the search, then one that contains it, then several words found across a name and its detail line (so "cayo 9mm" finds
// the Cayo recipe), then a written guide that mentions it. Only when nothing at all matches are near misses offered, so a typo
// such as "vecter" still finds Vector.
export function searchGuide(query,guide,recipes,limit=8){
  const q=String(query||'').trim().toLowerCase().replace(/\s+/g,' ');
  if(!q)return [];
  const categoryName=id=>guide.categories.find(c=>c.id===id)?.name||id;
  const guideText=entry=>GUIDE_TEXT_FIELDS.map(key=>entry?.[key]||'').join(' ').toLowerCase();
  const entries=[];
  // The pages themselves, so "prices", "map" or "smelting" lead somewhere too.
  for(const c of shownCategories(guide))entries.push({label:c.name,detail:'Section',hash:'#'+c.id,keys:[c.name,c.id.replace(/-/g,' ')]});
  for(const [id,keys] of Object.entries(PAGE_WORDS))if(pageShown(guide,id))entries.push({label:EXTRA_PAGES[id],detail:'Page',hash:'#'+id,keys:[EXTRA_PAGES[id],...keys]});
  for(const g of mappedGangs(guide))entries.push({label:g.name+' turf',detail:g.kind==='racing'?'Racing crew area on the city map':'Gang area on the city map',hash:'#map/gang-'+g.id,keys:[g.name,g.name+' turf',...(g.kind==='racing'?['racing','crew','racing crew']:['gang']),'turf']});
  if(pageShown(guide,'callouts'))for(const c of calloutAreas(guide))entries.push({label:c.name,detail:'Callout'+(c.region?' · '+c.region:''),hash:'#callouts/'+c.id,keys:[c.name,...(c.aliases||[])],text:String(c.note||'').toLowerCase()});
  for(const zone of guide.mapZones||[])if(zone?.title)entries.push({label:zone.title,detail:'Warning area, shaded red',hash:'#map',keys:[zone.title,'rob zone'],text:String(zone.detail||'').toLowerCase()});
  for(const r of recipes)if(isShown(guide,r.categoryId))entries.push({label:r.name,detail:[categoryName(r.categoryId),r.tier?'Tier '+r.tier:'',r.method?AMMO_METHODS[r.method]:''].filter(Boolean).join(' · '),hash:'#'+r.categoryId+'/'+r.id,keys:[r.name,r.outputName]});
  for(const [id,name] of Object.entries(SUBSTANCE_SECTIONS))entries.push({label:name,detail:'Substance guide',hash:'#substances/'+id,keys:[name],text:guideText(guide.substanceGuides?.[id])});
  for(const [id,name] of Object.entries(GATHERING_METHODS))entries.push({label:name,detail:'Gathering guide',hash:'#gathering/'+id,keys:[name],text:guideText(guide.gatheringGuides?.[id])});
  if(isShown(guide,'heist-guides'))for(const g of guide.heistGuides||[])entries.push({label:g.name,detail:'Heist guide',hash:'#heist-guides/'+g.id,keys:[g.name],text:guideText(g)});
  for(const l of guide.locations){const benches=guide.benches.filter(b=>b.locationId===l.id);entries.push({label:benches.length===1?benches[0].name:l.name,detail:'Location'+(l.postcode?' · postcode '+l.postcode:''),hash:'#locations/'+l.id,keys:[l.name,l.postcode,...benches.map(b=>b.name)]});}
  for(const m of materialIndex(guide,recipes))entries.push({label:m.name,detail:'Material · used in '+m.usedIn.length+(m.usedIn.length===1?' recipe':' recipes'),hash:'#materials/'+m.id,keys:[m.name]});
  for(const money of Object.keys(PRICE_MONEY))for(const p of priceList(guide,recipes,money))if(p.low!==null)entries.push({label:p.name,detail:PRICE_MONEY[money]+' price · '+formatPrice(p)+' '+p.unit,hash:'#prices/'+money+'/'+p.key,keys:[p.name]});
  const words=q.split(' ');
  // Inside a guide a word has to start with what was typed: "bin" finds "bins", but "ion" does not find "location".
  const mentions=(text,word)=>{for(let at=text.indexOf(word);at>=0;at=text.indexOf(word,at+1))if(!at||!/[a-z0-9]/.test(text[at-1]))return true;return false;};
  const score=entry=>{
    const best=entry.keys.reduce((best,key)=>{const value=String(key||'').toLowerCase();return Math.max(best,!value?0:value===q?3:value.startsWith(q)?2:value.includes(q)?1:0);},0);
    if(best)return best;
    const text=[...entry.keys,entry.detail].join(' ').toLowerCase();
    if(words.length>1&&words.every(word=>text.includes(word)))return .5;
    // What a guide says inside: two letters would match almost anything, so this starts at three.
    return entry.text&&q.length>2&&words.every(word=>text.includes(word)||mentions(entry.text,word))?.25:0;
  };
  const pick=rank=>entries.map(({keys,text,...entry})=>{const value=rank({keys,text,...entry});return {...entry,detail:value===.25?entry.detail+(text.includes(q)?' · mentions “'+String(query).trim().replace(/\s+/g,' ')+'”':' · mentions these words'):entry.detail,score:value};}).filter(entry=>entry.score).sort((a,b)=>b.score-a.score).slice(0,limit).map(({score,...entry})=>entry);
  const found=pick(score);
  // A number could be any postal in the city (they run from 1 into the low 3000s), so it also offers to find it on the map.
  const postal=/^(?:postal |postcode )?(\d{1,4})$/.exec(q);
  if(postal&&Number(postal[1])>0&&Number(postal[1])<4000)return [...found.slice(0,limit-1),{label:'Postal '+Number(postal[1]),detail:'Find it on the city map',hash:'#map/postal-'+Number(postal[1])}];
  if(found.length)return found;
  // Near misses: every word typed must be in a name, or one slip away from a word in it (two slips for long words).
  // Short words and numbers are left alone, because one letter out in "9mm" or a postcode is a different thing.
  const near=(word,target)=>word.length>3&&!/\d/.test(word)&&typoDistance(word,target,word.length>7?2:1)<=(word.length>7?2:1);
  return pick(entry=>{
    const names=entry.keys.join(' ').toLowerCase(),parts=names.split(/[^a-z0-9]+/).filter(Boolean);
    let close=0;
    for(const word of words){if(names.includes(word))continue;if(!parts.some(part=>near(word,part)))return 0;close++;}
    return close?.1:0;
  });
}
// limits: other ingredients the player has, e.g. {'coal-ore':200}. The scarcest one sets the number of crafts.
export function calculateAvailable(recipe,itemId,available,limits={}){
  if(!Number.isSafeInteger(available)||available<0||available>MAX_QUANTITY)throw new Error('Enter a whole number from 0 to 1,000,000.');
  const input=recipe.ingredients.find(i=>i.itemId===itemId);
  if(!input)throw new Error('Choose an ingredient from this recipe.');
  let batches=Math.floor(available/input.quantity),limitedBy=itemId;
  for(const [id,amount] of Object.entries(limits)){
    const limit=recipe.ingredients.find(i=>i.itemId===id);
    if(!limit||id===itemId)continue;
    if(!Number.isSafeInteger(amount)||amount<0||amount>MAX_QUANTITY)throw new Error('Enter a whole number from 0 to 1,000,000.');
    if(Math.floor(amount/limit.quantity)<batches){batches=Math.floor(amount/limit.quantity);limitedBy=id;}
  }
  const output=batches*recipe.outputQuantity;
  return {batches,output,itemId,available,limitedBy,used:batches*input.quantity,leftover:available-batches*input.quantity,totalTimeSeconds:batches===0?0:recipe.craftTimeSeconds==null?null:batches*recipe.craftTimeSeconds,materials:recipe.ingredients.map(i=>({...i,quantity:i.quantity*batches}))};
}
export function smelterRuns(recipe,batches){
  if(!recipe.maxCraftsPerRun||batches<=recipe.maxCraftsPerRun)return null;
  return {runs:Math.ceil(batches/recipe.maxCraftsPerRun),perRun:recipe.maxCraftsPerRun};
}
export function calculate(recipe,quantity){
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_QUANTITY)throw new Error('Enter a whole number from 1 to 1,000,000.');
  const batches=Math.ceil(quantity/recipe.outputQuantity);
  const output=batches*recipe.outputQuantity;
  return {quantity,batches,output,totalTimeSeconds:recipe.craftTimeSeconds==null?null:batches*recipe.craftTimeSeconds,surplus:output-quantity,materials:recipe.ingredients.map(i=>({...i,quantity:i.quantity*batches}))};
}
export function combinePlan(recipes,plan,inventory={}){
  const totals={};
  for(const entry of plan){const recipe=recipes.find(r=>r.id===entry.recipeId);if(!recipe)throw new Error('A planned recipe no longer exists.');for(const i of calculate(recipe,entry.quantity).materials)totals[i.itemId]=(totals[i.itemId]||0)+i.quantity;}
  return Object.entries(totals).map(([itemId,quantity])=>({itemId,quantity,owned:inventory[itemId]||0,missing:Math.max(0,quantity-(inventory[itemId]||0))}));
}
// Breaks a plan down to raw materials. Anything a recipe in the guide can make (the smelted metals) becomes a step: the amount
// still missing after what the player already has is rounded up to full crafts, and that step's ingredients join the list.
// Steps come out in the order to read them (Steel before the Iron it needs); `methods` picks a recipe where an item has several.
// Every item that could be needed gets a row even when its amount is 0, so the list keeps its shape while "You have" is typed.
export function expandPlan(recipes,plan,inventory={},methods={}){
  const optionsFor=id=>recipes.filter(r=>r.outputItemId===id);
  const maker=id=>{const options=optionsFor(id);return options.find(r=>r.id===methods[id])||options[0];};
  const totals=new Map(combinePlan(recipes,plan).map(t=>[t.itemId,t.quantity]));
  const pending=new Set();
  const visit=id=>{const r=maker(id);if(!r||pending.has(id))return;pending.add(id);for(const i of r.ingredients)if(!totals.has(i.itemId))totals.set(i.itemId,0);for(const i of r.ingredients)visit(i.itemId);};
  [...totals.keys()].forEach(visit);
  const steps=[];
  while(pending.size){
    // An item is ready once nothing still waiting needs it as an ingredient. Recipes that feed each other in a loop are left as they are.
    const id=[...pending].find(p=>![...pending].some(q=>q!==p&&maker(q).ingredients.some(i=>i.itemId===p)));
    if(id===undefined)break;
    pending.delete(id);
    const recipe=maker(id),quantity=totals.get(id),owned=inventory[id]||0,missing=Math.max(0,quantity-owned),batches=Math.ceil(missing/recipe.outputQuantity);
    for(const i of recipe.ingredients)totals.set(i.itemId,totals.get(i.itemId)+i.quantity*batches);
    steps.push({itemId:id,recipe,options:optionsFor(id),quantity,owned,missing,batches,output:batches*recipe.outputQuantity,totalTimeSeconds:batches===0?0:recipe.craftTimeSeconds==null?null:batches*recipe.craftTimeSeconds});
  }
  const made=new Set(steps.map(s=>s.itemId));
  return {steps,materials:[...totals].filter(([id])=>!made.has(id)).map(([itemId,quantity])=>({itemId,quantity,owned:inventory[itemId]||0,missing:Math.max(0,quantity-(inventory[itemId]||0))}))};
}
// A guide picture is a photo (src) or a spot on the city map (pin), never both.
const validGuideImages=value=>Array.isArray(value)&&!value.some(image=>!image||typeof image!=='object'||(image.pin!==undefined?image.src!==undefined||!validPin(image.pin):typeof image.src!=='string'||!image.src||!safeImage(image.src))||typeof (image.title??'')!=='string'||typeof (image.alt??'')!=='string'||typeof (image.detail??'')!=='string');
// In-game inventory icons: a material, recipe or substance guide can name one as "icon": "icons/items/<name>.webp".
// scripts/add-icon.py makes the picture and sets the field.
export const safeIcon=value=>typeof value==='string'&&/^icons\/items\/[a-z0-9-]+\.webp$/.test(value);
export const itemIcon=(guide,itemId)=>guide.items.find(i=>i.id===itemId)?.icon||'';
// A recipe shows its own icon, else the icon of the material it makes (smelting), else of the blueprint it uses, which pictures the gun.
export function recipeIcon(guide,r){
  if(!r)return '';
  if(r.icon)return r.icon;
  const made=r.outputItemId?itemIcon(guide,r.outputItemId):'';
  if(made)return made;
  for(const i of r.ingredients||[])if(i.itemId.endsWith('-blueprint')&&itemIcon(guide,i.itemId))return itemIcon(guide,i.itemId);
  return '';
}
export function safeImage(value){return typeof value==='string'&&(value===''||/^https:\/\//i.test(value)||/^images\/[a-z0-9_./-]+\.(png|jpe?g|webp|gif)$/i.test(value)&&!value.includes('..'));}
// Pass {links:false} to check guide.json on its own, before the recipe files are loaded.
export function validateData(guide,recipes,{links=true}={}){
  const fail=m=>{throw new Error(m);};
  if(guide.version!==1)fail('Unsupported guide version. Expected version 1.');
  for(const [field,sections,label] of [['substanceGuides',SUBSTANCE_SECTIONS,'substance'],['gatheringGuides',GATHERING_METHODS,'gathering']]){
    if(guide[field]===undefined)continue;
    if(!guide[field]||typeof guide[field]!=='object'||Array.isArray(guide[field]))fail('The '+label+' guides must be an object.');
    for(const [id,entry] of Object.entries(guide[field])){
      if(!Object.hasOwn(sections,id)||!entry||typeof entry!=='object'||Array.isArray(entry))fail('Invalid '+label+' guide.');
      for(const [key,value] of Object.entries(entry)){if(key==='images'){if(!validGuideImages(value))fail('Guide images need an HTTPS URL or images/ path.');continue;}if(key==='icon'){if(!safeIcon(value))fail('An icon must be written icons/items/<name>.webp.');continue;}if(key==='status'||key==='notice'){if(typeof value!=='string'||(key==='status'&&value.length>40))fail('A guide status must be short plain text and a notice plain text.');continue;}if(!GUIDE_TEXT_FIELDS.includes(key)||typeof value!=='string')fail('Guide sections must contain plain text.');}
    }
  }
  if(guide.heistGuides!==undefined){
    if(!Array.isArray(guide.heistGuides))fail('Heist guides must be a list.');
    const seen=new Set();
    for(const entry of guide.heistGuides){
      if(!entry||typeof entry!=='object'||Array.isArray(entry)||typeof entry.id!=='string'||!/^[a-z0-9-]+$/.test(entry.id)||seen.has(entry.id)||typeof entry.name!=='string'||!entry.name.trim())fail('Heist guides need unique IDs and names.');seen.add(entry.id);
      for(const [key,value] of Object.entries(entry)){if(key==='id'||key==='name')continue;if(key==='images'){if(!validGuideImages(value))fail('Guide images need an HTTPS URL or images/ path.');continue;}if(key==='itemIds'){if(!Array.isArray(value)||value.some(id=>typeof id!=='string')||new Set(value).size!==value.length)fail('Heist guide items must be a list of unique recipe IDs.');continue;}if(!GUIDE_TEXT_FIELDS.includes(key)||typeof value!=='string')fail('Guide sections must contain plain text.');}
    }
  }
  for(const key of ['categories','items','locations','benches'])if(!Array.isArray(guide[key]))fail('Missing '+key+' array.');
  if(!guide.categories.length||!guide.items.length)fail('At least one category and material are required.');
  if(guide.pendingCraftTimeRecipeIds!==undefined&&(!Array.isArray(guide.pendingCraftTimeRecipeIds)||guide.pendingCraftTimeRecipeIds.some(id=>typeof id!=='string')))fail('Pending craft-time exceptions must be a list of recipe IDs.');
  const ids={};
  for(const c of guide.categories)if(c?.hidden!==undefined&&typeof c.hidden!=='boolean')fail('A category\'s "hidden" must be true or false.');
  if(guide.hiddenPages!==undefined&&(!Array.isArray(guide.hiddenPages)||!guide.hiddenPages.every(id=>Object.hasOwn(EXTRA_PAGES,id)&&id!=='home')))fail('hiddenPages must list pages by name: '+Object.keys(EXTRA_PAGES).filter(id=>id!=='home').join(', ')+'.');
  for(const key of ['categories','items','locations','benches']){ids[key]=new Set();for(const row of guide[key]){if(!row||typeof row.id!=='string'||!/^[a-z0-9-]+$/.test(row.id)||!row.name||typeof row.name!=='string'||ids[key].has(row.id))fail('Invalid or duplicate ID/name in '+key+'.');ids[key].add(row.id);}}
  for(const item of guide.items)if(item.icon!==undefined&&!safeIcon(item.icon))fail(item.name+' has an icon that is not written icons/items/<name>.webp.');
  for(const item of guide.items)if(item.sellPrice!==undefined&&(!Number.isSafeInteger(item.sellPrice)||item.sellPrice<0))fail(item.name+' needs a sell price in whole dollars.');
  for(const item of guide.items)if(item.gathering!==undefined&&(!Array.isArray(item.gathering)||item.gathering.some(id=>!Object.hasOwn(GATHERING_METHODS,id))||new Set(item.gathering).size!==item.gathering.length))fail(item.name+' has a gathering list that names an unknown Gathering guide. Use: '+Object.keys(GATHERING_METHODS).join(', ')+'.');
  if(guide.playerPrices!==undefined){
    if(!Array.isArray(guide.playerPrices))fail('Player prices must be a list.');
    const keys=new Set(),dollars=n=>Number.isSafeInteger(n)&&n>=0,single=v=>dollars(v)||Array.isArray(v)&&v.length===2&&v.every(dollars)&&v[0]<v[1];
    const price=v=>single(v)||!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length>0&&Object.keys(v).every(k=>(k==='buy'||k==='sell')&&single(v[k]));
    for(const p of guide.playerPrices){
      if(!p||typeof p!=='object'||Array.isArray(p))fail('Each player price must be an object.');
      const refs=['itemId','recipeId','id'].filter(key=>p[key]!==undefined),key=p[refs[0]];
      if(refs.length!==1)fail('Each player price needs exactly one of itemId, recipeId or id.');
      if(typeof key!=='string'||!/^[a-z0-9-]+$/.test(key)||keys.has(key))fail('Player price '+key+' is listed twice or has an invalid ID.');keys.add(key);
      if(p.itemId!==undefined&&!ids.items.has(p.itemId))fail('Player price names an unknown material: '+p.itemId+'.');
      if(p.id!==undefined&&(typeof p.name!=='string'||!p.name.trim()))fail('Player price '+p.id+' needs a name.');
      if(p.category!==undefined&&!Object.hasOwn(PRICE_CATEGORIES,p.category))fail('Player price '+key+' needs a category of '+Object.keys(PRICE_CATEGORIES).join(', ')+'.');
      if(p.id!==undefined&&p.category===undefined)fail('Player price '+key+' needs a category of '+Object.keys(PRICE_CATEGORIES).join(', ')+'.');
      if(p.clean===undefined&&p.dirty===undefined)fail('Player price '+key+' needs a clean price, a dirty price or both.');
      for(const money of Object.keys(PRICE_MONEY))if(p[money]!==undefined&&!price(p[money]))fail('Player price '+key+' needs its '+money+' price in whole dollars, a range such as [40, 60], or buy and sell prices such as {"buy": 40, "sell": 60}.');
      for(const field of ['name','unit','notes'])if(p[field]!==undefined&&(typeof p[field]!=='string'||!p[field].trim()))fail('Player price '+key+' has an empty or non-text '+field+'.');
      if(p.updated!==undefined&&(typeof p.updated!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.updated)))fail('Player price '+key+' needs its updated date written YYYY-MM-DD.');
      for(const field of Object.keys(p))if(!['itemId','recipeId','id','name','category','clean','dirty','unit','notes','updated'].includes(field))fail('Player price '+key+' has an unknown field: '+field+'.');
    }
  }
  const files=new Set();for(const c of guide.categories){if(!/^[a-z0-9-]+\.json$/.test(c.file)||c.file==='guide.json'||files.has(c.file))fail('Category files must be unique simple JSON filenames.');files.add(c.file);}
  for(const l of guide.locations){if(typeof l.postcode!=='string')fail('Location postcode must be text.');if(l.warning!==undefined||l.warningTitle!==undefined)fail('Location '+l.id+': put warnings in a warnings list of {title, text}.');if(l.warnings!==undefined&&(!Array.isArray(l.warnings)||!l.warnings.every(w=>w&&typeof w.title==='string'&&w.title.trim()&&typeof w.text==='string'&&w.text.trim())))fail('Location '+l.id+' warnings must be a list of {title, text}, both text.');if(l.mapImage!==undefined&&!safeImage(l.mapImage))fail('Use an HTTPS URL or images/ path for map photos.');if(l.pin!==undefined&&!validPin(l.pin))fail('Location '+l.id+' has a map pin that is not two numbers on the map (0 to '+MAP_SIZE+').');}
  if(guide.gangs!==undefined){if(!Array.isArray(guide.gangs))fail('gangs must be a list.');const gangIds=new Set();for(const g of guide.gangs){if(!g||typeof g.id!=='string'||!/^[a-z0-9-]+$/.test(g.id)||gangIds.has(g.id))fail('Each gang needs its own id of lowercase letters, numbers and dashes.');gangIds.add(g.id);if(typeof g.name!=='string'||!g.name.trim())fail('Gang '+g.id+' needs a name.');if(typeof g.color!=='string'||!/^#[0-9a-f]{6}$/i.test(g.color))fail('Gang '+g.id+' needs a colour written like #3498db.');if(g.note!==undefined&&typeof g.note!=='string')fail('Gang '+g.id+' has a note that is not text.');if(g.kind!==undefined&&g.kind!=='racing')fail('Gang '+g.id+' has a kind that is not "racing".');if(g.outline!==undefined&&(typeof g.outline!=='string'||!/^#[0-9a-f]{6}$/i.test(g.outline)))fail('Gang '+g.id+' has an outline colour that is not written like #000000.');}}
  if(guide.gangTurf!==undefined){if(!Array.isArray(guide.gangTurf))fail('gangTurf must be a list.');const turfIds=new Set(),gangIds=new Set((guide.gangs||[]).map(g=>g.id));for(const t of guide.gangTurf){if(!t||typeof t.id!=='string'||!/^[a-z0-9-]+$/.test(t.id)||turfIds.has(t.id))fail('Each gang area needs its own id of lowercase letters, numbers and dashes.');turfIds.add(t.id);if(!gangIds.has(t.gang))fail('Gang area '+t.id+' names a gang that is not in the gangs list.');if(!Array.isArray(t.points)||t.points.length<3||!t.points.every(validPin))fail('Gang area '+t.id+' needs at least three points, each two numbers on the map (0 to '+MAP_SIZE+').');}}
  if(guide.callouts!==undefined){if(!Array.isArray(guide.callouts))fail('callouts must be a list.');const calloutIds=new Set();for(const c of guide.callouts){if(!c||typeof c.id!=='string'||!/^[a-z0-9-]+$/.test(c.id)||calloutIds.has(c.id))fail('Each callout needs its own id of lowercase letters, numbers and dashes.');calloutIds.add(c.id);if(typeof c.name!=='string'||!c.name.trim())fail('Callout '+c.id+' needs a name.');for(const field of ['region','note'])if(c[field]!==undefined&&(typeof c[field]!=='string'||!c[field].trim()))fail('Callout '+c.id+' has an empty or non-text '+field+'.');if(c.aliases!==undefined&&(!Array.isArray(c.aliases)||!c.aliases.every(a=>typeof a==='string'&&a.trim())))fail('Callout '+c.id+' needs its aliases as a list of names.');if(!Array.isArray(c.points)||c.points.length<3||!c.points.every(validPin))fail('Callout '+c.id+' needs at least three points, each two numbers on the map (0 to '+MAP_SIZE+').');for(const field of Object.keys(c))if(!['id','name','region','aliases','note','points'].includes(field))fail('Callout '+c.id+' has an unknown field: '+field+'.');}}
  if(guide.mapZones!==undefined){if(!Array.isArray(guide.mapZones))fail('mapZones must be a list.');const zoneIds=new Set();for(const z of guide.mapZones){if(!z||typeof z.id!=='string'||!/^[a-z0-9-]+$/.test(z.id)||zoneIds.has(z.id))fail('Each map zone needs its own id of lowercase letters, numbers and dashes.');zoneIds.add(z.id);if(typeof z.title!=='string'||!z.title.trim()||(z.detail!==undefined&&typeof z.detail!=='string'))fail('Map zone '+z.id+' needs a title, and its detail must be text.');if(!Array.isArray(z.points)||z.points.length<3||!z.points.every(validPin))fail('Map zone '+z.id+' needs at least three points, each two numbers on the map (0 to '+MAP_SIZE+').');}}
  for(const b of guide.benches){if(!ids.locations.has(b.locationId))fail('Bench references an unknown location.');if(!safeImage(b.image))fail('Use an HTTPS URL or images/ path for bench photos.');}
  if(!Array.isArray(recipes))fail('Recipes must be an array.');const seen=new Set();
  for(const r of recipes)if(r?.categoryId==='weapons'&&![1,2,3].includes(r.tier))fail('Weapon recipes require tier 1, 2 or 3.');
  for(const r of recipes)if(r?.categoryId==='ammo'&&!Object.hasOwn(AMMO_METHODS,r.method))fail('Ammo recipes require a crafting method: mainland or cayo.');
  for(const r of recipes)if(r?.categoryId==='substances'&&!Object.hasOwn(SUBSTANCE_SECTIONS,r.substance))fail('Substance recipes require a section: meth, cocaine, weed or lsd.');
  for(const r of recipes){if(!r||typeof r.id!=='string'||!/^[a-z0-9-]+$/.test(r.id)||seen.has(r.id)||typeof r.name!=='string'||!r.name.trim())fail('Recipes need unique IDs and names.');seen.add(r.id);if(r.craftTimeSeconds===null){if(!guide.pendingCraftTimeRecipeIds?.includes(r.id))fail('Craft time is required for '+r.name+'.');}else if(!Number.isSafeInteger(r.craftTimeSeconds)||r.craftTimeSeconds<1||r.craftTimeSeconds>86400)fail('Craft time must be a whole number of seconds from 1 to 86,400 for '+r.name+'.');if(!ids.categories.has(r.categoryId)||(r.benchId!==null&&!ids.benches.has(r.benchId)))fail('Recipe references an unknown category or bench.');if(!Number.isSafeInteger(r.outputQuantity)||r.outputQuantity<1||r.outputQuantity>MAX_QUANTITY)fail('Recipe output must be a positive whole number up to 1,000,000.');if(!Array.isArray(r.ingredients)||!r.ingredients.length)fail('Recipes need at least one ingredient.');const ing=new Set();for(const i of r.ingredients){if(!ids.items.has(i.itemId)||ing.has(i.itemId)||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>MAX_QUANTITY)fail('Ingredient IDs must exist, appear once, and have positive whole quantities up to 1,000,000.');ing.add(i.itemId);}}
  for(const r of recipes)if(r.icon!==undefined&&!safeIcon(r.icon))fail(r.name+' has an icon that is not written icons/items/<name>.webp.');
  for(const r of recipes)if(r.outputItemId!==undefined&&!ids.items.has(r.outputItemId))fail(r.name+' produces an unknown item.');
  if(links)for(const p of guide.playerPrices||[])if(p.recipeId!==undefined){if(!recipes.some(r=>r.id===p.recipeId))fail('Player price names an unknown recipe: '+p.recipeId+'.');if(!priceCategory(p,guide,recipes))fail('Player price '+p.recipeId+' needs a category of '+Object.keys(PRICE_CATEGORIES).join(', ')+'.');}
  if(links)for(const entry of guide.heistGuides||[])for(const id of entry.itemIds||[])if(!recipes.some(r=>r.id===id&&r.categoryId==='heist'))fail('Heist guide '+entry.name+' links to '+id+', which is not a heist item recipe.');
  return true;
}

export function formatDuration(seconds){
  if(seconds==null)return 'Not supplied';
  const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),remaining=seconds%60;
  return [hours?hours+'h':'',minutes?minutes+'m':'',remaining?remaining+'s':''].filter(Boolean).join(' ')||'0s';
}
// `steps` are the smelting steps from expandPlan, when the plan is broken down to raw materials.
export function planDuration(recipes,plan,steps=[]){
  let knownSeconds=0,unknownRecipes=0;
  for(const entry of plan){const recipe=recipes.find(r=>r.id===entry.recipeId);if(!recipe)throw new Error('A planned recipe no longer exists.');const time=calculate(recipe,entry.quantity).totalTimeSeconds;if(time===null)unknownRecipes++;else knownSeconds+=time;}
  for(const step of steps){if(step.totalTimeSeconds===null)unknownRecipes++;else knownSeconds+=step.totalTimeSeconds;}
  return {knownSeconds,unknownRecipes,totalSeconds:unknownRecipes?null:knownSeconds};
}

// What the materials still needed would cost to buy from other players, from the Prices page. `rows` are [{itemId, missing}].
// A price there may be one figure, a range, or a buy and a sell price, so the answer is a range: `low` uses the lowest figure
// for each material and `high` the highest. Materials with no price per item are named in `unknown` and left out of the sum.
export function materialsCost(guide,recipes,rows,money='clean'){
  const prices=new Map(priceList(guide,recipes,money).filter(p=>p.low!==null&&p.unit==='each'&&p.hash==='#materials/'+p.key).map(p=>[p.key,p]));
  const cost={low:0,high:0,priced:[],unknown:[]};
  for(const row of rows){
    if(!(row.missing>0))continue;
    const price=prices.get(row.itemId);
    if(!price){cost.unknown.push(row.itemId);continue;}
    cost.low+=price.low*row.missing;cost.high+=price.high*row.missing;cost.priced.push(row.itemId);
  }
  return cost;
}
// Where a plan is crafted: one stop per bench, in the order the plan needs them (anything to be smelted first comes first),
// each with the recipes made there. `steps` are the make-first steps of a plan broken down to raw materials (expandPlan).
// A recipe with no bench, such as a business part, has no stop.
export function planStops(guide,recipes,plan,steps=[]){
  const stops=[];
  const add=recipe=>{
    const bench=recipe&&guide.benches.find(b=>b.id===recipe.benchId);if(!bench)return;
    let stop=stops.find(s=>s.benchId===bench.id);
    if(!stop){const location=guide.locations.find(l=>l.id===bench.locationId)||{};stops.push(stop={benchId:bench.id,name:bench.name,locationId:location.id||'',postcode:location.postcode||'',postcodeType:location.postcodeType||'',warning:warningTitles(location),onMap:validPin(location.pin),recipes:[]});}
    if(!stop.recipes.includes(recipe.name))stop.recipes.push(recipe.name);
  };
  for(const step of steps)if(step.batches)add(step.recipe);
  for(const entry of plan)add(recipes.find(r=>r.id===entry.recipeId));
  return stops;
}
// A short, steady name for a line of text, used to remember which steps of a guide have been ticked off. Rewording a step
// gives it a new name, so it shows as not done again.
export function stepKey(text){let h=5381;for(const c of String(text))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36);}
