// The city map: Corey's in-game postal map, with Cayo Perico, cut into tiles in map/tiles/ and shown with Leaflet (map/leaflet-1.9.4.js).
//
// Places are given in map pixels: the whole map is MAP_SIZE × MAP_SIZE pixels at its sharpest, with x running right and y
// down, the same as reading a position off a screenshot of map/tiles/5. A pin is "pin": [x, y] in guide.json. The easiest
// way to find one is the editor's Pick on map button, or the city map opened with ?edit, which shows the spot you click.
//
// Nothing here loads until a map scrolls into view, and only the tiles on screen are downloaded.
import {esc,MAP_SIZE,validPin,insideArea} from './core.js';
const MAX_NATIVE=5,LEAFLET='map/leaflet-1.9.4',SEA_TILE='map/sea.webp',SEA='#71a0c1';
// Which tiles exist at each zoom, one bit per tile, row by row. Tiles that would be open sea are left out and the sea tile
// is shown instead. Remade with the tiles; see MAINTAINING.md.
const TILES={0:{cols:2,bits:'Dw=='},1:{cols:3,bits:'/wE='},2:{cols:5,bits:'7jvvAQ=='},3:{cols:10,bits:'8ODDX3/88MMfPvgBBg=='},4:{cols:20,bits:'AIAA8A+A/wD8D+D/Af4f4P8h/h/g/wD/D/D/AP8P4P8D/DfAfwD8B8C/AAA8AMADADg='},5:{cols:40,bits:'AAAAAAAAAACAAAAA/oEAAAD/PwAAgP9/AACA/38AAMD/fwAA4P//AADw//8BAPj//wEA+P//AQD8//8BAPz//wEA/P//AQz8//8BDPz//wEA/P//AAD8//8AAP7//wAA/v9/AAD+/38AAP7/fwAA/v9/AAD8/38AAPj/fwAA8P9/BgDg/z8GAMD/PwAAwP8/AADg/z8AAOD/HwAA4P8PAADg/wcAAIDngQAAAADABwAAAOAHAAAA4A8AAACADwAAAIAPAAAAAAM='}};
// The land, from the top of the city to the bottom of Cayo Perico, for a first view of the whole map.
const LAND=[[300,2650],[10000,9050]];
export function hasTile(z,x,y){
  const t=TILES[z];if(!t||x<0||y<0||x>=t.cols||y>=t.cols)return false;
  t.bytes??=Uint8Array.from(atob(t.bits),c=>c.charCodeAt(0));
  const i=y*t.cols+x;return (t.bytes[i>>3]&1<<(i&7))!==0;
}
export const tileUrl=(z,x,y)=>hasTile(z,x,y)?`map/tiles/${z}/${x}/${y}.webp`:SEA_TILE;

// Areas shaded on every map, such as rob zones: [{id, title, detail, points:[[x,y], …]}] from guide.json's mapZones.
let zones=[];
export function setZones(list){zones=Array.isArray(list)?list.filter(z=>Array.isArray(z?.points)&&z.points.length>=3&&z.points.every(validPin)):[];}

// Gang turf: [{id, gang:{id, name, note, color}, points}] from gangTurf() in core.js.
let turf=[];
export function setTurf(list){turf=Array.isArray(list)?list.filter(t=>t?.gang&&/^#[0-9a-f]{6}$/i.test(t.gang.color)&&Array.isArray(t.points)&&t.points.length>=3&&t.points.every(validPin)):[];}
// Dark text on a light gang colour, white text on a dark one, so every label can be read.
const inkFor=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b>.3?'#14111c':'#ffffff';};
// The middle of an area for its label: the centre of its outline, moved onto the area if the shape bends around it.
function labelSpot(points){
  let a=0,cx=0,cy=0;for(let i=0,j=points.length-1;i<points.length;j=i++){const [x0,y0]=points[j],[x1,y1]=points[i],f=x0*y1-x1*y0;a+=f;cx+=(x0+x1)*f;cy+=(y0+y1)*f;}
  if(!a)return points[0];const c=[cx/(3*a),cy/(3*a)];
  const inside=([px,py])=>{let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)hit=!hit;}return hit;};
  if(inside(c))return c;
  let best=points[0],far=-1;for(const p of points){const m=[(p[0]+c[0])/2,(p[1]+c[1])/2];if(inside(m)){const d=Math.hypot(m[0]-c[0],m[1]-c[1]);if(far<0||d<far){far=d;best=m;}}}return best;
}

let leaflet=null;
function loadLeaflet(){
  return leaflet??=new Promise((resolve,reject)=>{
    if(window.L)return resolve(window.L);
    const css=document.createElement('link');css.rel='stylesheet';css.href=LEAFLET+'.css';
    // The guide's own map styles in theme.css must win over Leaflet's, so Leaflet's go first.
    document.head.prepend(css);
    const script=document.createElement('script');script.src=LEAFLET+'.js';
    script.onload=()=>window.L?resolve(window.L):reject(new Error('The map could not load.'));
    script.onerror=()=>{leaflet=null;script.remove();reject(new Error('The map could not load.'));};
    document.head.append(script);
  });
}
let postals=null;
// Every postal number printed on the map, read off the map itself: {"216":[x,y], …}, at the middle of the number.
export function postalIndex(){return postals??=fetch('map/postals.json').then(r=>{if(!r.ok)throw new Error('Postals could not load.');return r.json();}).catch(error=>{postals=null;throw error;});}
// The postal asked for, or the known postals either side of it when that number was not found on the map.
export function findPostal(index,code){
  const n=Number(code);if(!/^\d{1,4}$/.test(String(code).trim()))return {error:'Type a postal number, such as 216.'};
  if(index[n])return {code:String(n),at:index[n]};
  const known=Object.keys(index).map(Number).sort((a,b)=>a-b),below=known.filter(k=>k<n).at(-1),above=known.find(k=>k>n);
  return {missing:String(n),near:[below,above].filter(k=>k!==undefined&&Math.abs(k-n)<=10).map(String)};
}

const live=new Set();
// Maps whose page has been redrawn are taken down, so nothing keeps running in the background.
function sweep(){for(const map of live)if(!map.getContainer().isConnected){map.remove();live.delete(map);}}
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=()=>matchMedia('(pointer: coarse)').matches;
const PIN='<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M15 38.5S27.5 25.6 27.5 15a12.5 12.5 0 0 0-25 0c0 10.6 12.5 23.5 12.5 23.5Z"/><circle cx="15" cy="15" r="5"/></svg>';
const EXPAND='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const RESET='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';

// Draws a map into el. Options:
//   places   [{id, pin:[x,y], title, group, label}]  pins to show
//   focus    id of the place to centre on (and mark as the one this map is about)
//   mode     'preview' (a small map in a page: scroll and one-finger drag are left to the page), or 'full'
//   popup    place => HTML shown when a pin is opened (full mode)
//   onPick   (x, y) => …  makes a click on the map choose a spot
//   onFocus  place => …  called when a pin is opened
//   callouts [{id, name, region, aliases, note, points}]  makes this the Callouts map: those areas with their names on them,
//            and no rob zones or gang turf, so the callouts stay apart from every other map
//   onCallout callout => …  called when a callout's details are opened
export async function createMap(el,{places=[],focus=null,mode='preview',popup=null,onPick=null,onFocus=null,zoom=null,callouts=null,onCallout=null}={}){
  let L;
  try{L=await loadLeaflet();}
  catch{el.classList.add('map-failed');el.dataset.message=navigator.onLine===false?'The map needs a connection the first time it opens.':'The map could not load. Refresh to try again.';return null;}
  if(!el.isConnected||el._map)return el._map||null;
  sweep();
  const preview=mode==='preview',touch=coarse();
  const crs=L.extend({},L.CRS.Simple,{transformation:new L.Transformation(1/32,0,1/32,0)});
  const ll=([x,y])=>L.latLng(y,x),bounds=L.latLngBounds([0,0],[MAP_SIZE,MAP_SIZE]);
  const map=L.map(el,{crs,minZoom:-.5,maxZoom:7,zoomSnap:.25,zoomDelta:.5,wheelPxPerZoomLevel:110,attributionControl:false,
    maxBounds:bounds.pad(.1),maxBoundsViscosity:.85,dragging:!(preview&&touch),scrollWheelZoom:!preview,tapHold:false,zoomControl:false});
  el._map=map;live.add(map);
  el.style.background=SEA;
  // Phones and other sharp screens get the next zoom's tiles at half size, so the postal numbers stay crisp.
  const retina=(window.devicePixelRatio||1)>=1.5;
  // Each tile is drawn one pixel larger than its slot, so no hairline gaps show between tiles at in-between zooms.
  const Tiles=L.TileLayer.extend({getTileUrl(c){return tileUrl(this._getZoomForUrl(),c.x,c.y);},_initTile(tile){L.TileLayer.prototype._initTile.call(this,tile);const size=this.getTileSize();tile.style.width=size.x+1+'px';tile.style.height=size.y+1+'px';}});
  new Tiles('',{tileSize:retina?128:256,zoomOffset:retina?1:0,maxNativeZoom:retina?MAX_NATIVE-1:MAX_NATIVE,minNativeZoom:0,minZoom:-.5,maxZoom:7,bounds,keepBuffer:preview?1:3,updateWhenIdle:touch,className:'map-tiles'}).addTo(map);
  // Rob zones and other areas, shaded red under the pins. Hover shows what the area is; in a full map a click explains it.
  for(const zone of callouts?[]:zones){
    const shape=L.polygon(zone.points.map(ll),{className:'map-zone',interactive:!onPick,bubblingMouseEvents:true}).addTo(map);
    if(!onPick){shape.bindTooltip('⚠ '+esc(zone.title),{sticky:true,direction:'top',className:'map-label map-zone-label'});
      if(!preview&&zone.detail)shape.bindPopup(`<p class="eyebrow">Warning</p><strong class="map-popup-title">⚠ ${esc(zone.title)}</strong><p class="map-popup-detail">${esc(zone.detail)}</p>`,{className:'map-popup',maxWidth:280});}
  }
  // Gang turf, each in its gang's colour with the gang's name on it. Names hide when the map is zoomed far out.
  // Racing crews are not hostile, so their areas have a dashed edge and sit on their own layer, which turns on and off apart from gang turf.
  const turfLayers={gang:L.layerGroup().addTo(map),racing:L.layerGroup().addTo(map)},turfShapes=new Map(),kindOf=gang=>gang.kind==='racing'?'racing':'gang';
  for(const area of callouts?[]:turf){
    const {gang}=area,racing=kindOf(gang)==='racing',turfLayer=turfLayers[kindOf(gang)],ink=inkFor(gang.color),edge=/^#[0-9a-f]{6}$/i.test(gang.outline||'')?gang.outline:gang.color;
    const shape=L.polygon(area.points.map(ll),{className:'map-turf',color:edge,fillColor:gang.color,fillOpacity:.3,weight:2.5,opacity:.95,dashArray:racing?'9 6':null,interactive:!onPick,bubblingMouseEvents:true}).addTo(turfLayer);
    const spot=ll(labelSpot(area.points));shape.labelSpot=spot;
    L.marker(spot,{interactive:false,keyboard:false,icon:L.divIcon({className:'map-gang-label',html:`<span style="background:${gang.color};color:${ink}${edge!==gang.color?';border-color:'+edge:''}">${esc(gang.name)}</span>`,iconSize:null})}).addTo(turfLayer);
    if(!onPick&&!preview)shape.bindPopup(`<p class="eyebrow">${racing?'Racing crew':'Gang turf'}</p><strong class="map-popup-title">${esc(gang.name)}</strong>${gang.note?`<p class="map-popup-detail">${esc(gang.note)}</p>`:''}<p class="map-popup-detail">${racing?`This area belongs to ${esc(gang.name)}, a racing crew. They are not hostile.`:`This area belongs to ${esc(gang.name)}.`}</p>`,{className:'map-popup',maxWidth:280});
    if(!turfShapes.has(gang.id))turfShapes.set(gang.id,Object.assign([],{kind:kindOf(gang)}));
    turfShapes.get(gang.id).push(shape);
  }
  // Callouts, each outlined with its name in the middle. Clicking one says what it is called, and any other name for it.
  const calloutShapes=new Map(),calloutLayer=L.layerGroup().addTo(map),calloutLabels=[];let chosenCallout=null;
  for(const c of callouts||[]){
    if(!Array.isArray(c.points)||c.points.length<3||!c.points.every(validPin))continue;
    const shape=L.polygon(c.points.map(ll),{className:'map-callout',interactive:!onPick,bubblingMouseEvents:true}).addTo(calloutLayer);
    const spot=ll(labelSpot(c.points));shape.labelSpot=spot;
    const label=L.marker(spot,{interactive:false,keyboard:false,icon:L.divIcon({className:'map-callout-label',html:`<span>${esc(c.name)}</span>`,iconSize:null})}).addTo(calloutLayer);
    calloutLabels.push({id:c.id,label,points:c.points,size:Math.abs(c.points.reduce((sum,[x0,y0],i)=>{const [x1,y1]=c.points[(i+1)%c.points.length];return sum+x0*y1-x1*y0;},0))});
    shape.on('mouseover',()=>label.getElement()?.classList.add('is-hover'));shape.on('mouseout',()=>label.getElement()?.classList.remove('is-hover'));
    if(!onPick&&!preview){shape.bindPopup(`<p class="eyebrow">Callout${c.region?' · '+esc(c.region):''}</p><strong class="map-popup-title">${esc(c.name)}</strong>${c.aliases?.length?`<p class="map-popup-detail">Also called ${c.aliases.map(esc).join(', ')}.</p>`:''}${c.note?`<p class="map-popup-detail">${esc(c.note)}</p>`:''}`,{className:'map-popup',maxWidth:280});
      shape.on('popupopen',()=>{shape.getElement()?.classList.add('is-focus');chosenCallout=c.id;onCallout?.(c);});shape.on('popupclose',()=>shape.getElement()?.classList.remove('is-focus'));}
    calloutShapes.set(c.id,shape);
  }
  // Where callout names would overlap, a name is moved a little within its own area to make room. Only when there is no room
  // anywhere nearby is it hidden until the area is hovered or the map is zoomed in. The callout last opened, then the
  // smallest areas (which have the fewest places to go), are placed first.
  const declutter=()=>{
    const kept=[],frame=el.getBoundingClientRect(),clash=r=>kept.some(k=>r.left<k.right+2&&r.right>k.left-2&&r.top<k.bottom+1&&r.bottom>k.top-1);
    const inArea=(points,x,y)=>{const at=map.containerPointToLatLng([x-frame.left,y-frame.top]);return insideArea(points,[at.lng,at.lat]);};
    for(const {id,label,points} of [...calloutLabels].sort((a,b)=>(b.id===chosenCallout)-(a.id===chosenCallout)||a.size-b.size)){
      const box=label.getElement(),name=box?.firstElementChild;if(!name)continue;box.classList.remove('is-crowded');name.style.transform='';
      const r=name.getBoundingClientRect();if(!r.width)continue;
      const {width:w,height:h}=r,steps=[[0,0],[0,-h*.6],[0,h*.6],[-w*.35,0],[w*.35,0],[0,-h*1.2],[0,h*1.2],[-w*.35,-h*.6],[w*.35,-h*.6],[-w*.35,h*.6],[w*.35,h*.6],[0,-h*1.8],[0,h*1.8],[-w*.7,0],[w*.7,0]];
      const fit=steps.find(([dx,dy])=>{const m={left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy};return !clash(m)&&(!dx&&!dy||inArea(points,(m.left+m.right)/2,(m.top+m.bottom)/2));});
      if(!fit){box.classList.add('is-crowded');continue;}
      const [dx,dy]=fit;if(dx||dy)name.style.transform=`translate(${Math.round(dx)}px,${Math.round(dy)}px)`;
      kept.push({left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy});
    }
  };
  const far=()=>{const z=map.getZoom();el.classList.toggle('map-far',z<2.5);el.classList.toggle('map-mid',z<4.5);if(calloutLabels.length)requestAnimationFrame(declutter);};
  map.on('zoomend',far);
  L.control.zoom({position:'topleft',zoomInTitle:'Zoom in',zoomOutTitle:'Zoom out'}).addTo(map);
  // A small map only zooms with the mouse wheel after it has been clicked, so scrolling the page never gets caught on it.
  if(preview){map.on('focus click',()=>map.scrollWheelZoom.enable());map.getContainer().addEventListener('mouseleave',()=>{map.scrollWheelZoom.disable();});}
  const markers=new Map();
  for(const place of places){
    const active=place.id===focus;
    const icon=L.divIcon({className:'map-pin'+(place.group?' map-pin-'+place.group:'')+(active?' is-focus':''),html:PIN,iconSize:[30,40],iconAnchor:[15,39],tooltipAnchor:[0,-34],popupAnchor:[0,-36]});
    const marker=L.marker(ll(place.pin),{icon,title:place.title,alt:place.title,riseOnHover:true,zIndexOffset:active?1000:0,keyboard:!preview}).addTo(map);
    if(place.label&&!preview)marker.bindTooltip(esc(place.label),{permanent:active,direction:'top',className:'map-label'});
    if(popup&&!preview)marker.bindPopup(()=>popup(place),{className:'map-popup',maxWidth:280,autoPanPadding:[24,24]});
    if(onFocus)marker.on('popupopen',()=>onFocus(place));
    markers.set(place.id,marker);
  }
  const focusPlace=focus&&places.find(p=>p.id===focus);
  if(focusPlace)map.setView(ll(focusPlace.pin),zoom??(preview?4:4.5),{animate:false});
  else if(calloutShapes.size){map.fitBounds([...calloutShapes.values()].reduce((b,s)=>b.extend(s.getBounds()),L.latLngBounds([...calloutShapes.values()][0].getBounds())),{padding:[16,16],animate:false});}
  else if(places.length&&!preview){map.fitBounds(L.latLngBounds(places.map(p=>ll(p.pin))).extend(L.latLngBounds(LAND)),{padding:[16,16],animate:false});}
  else map.fitBounds(LAND,{animate:false});
  const home={center:map.getCenter(),zoom:map.getZoom()};
  far();
  // Back to where this map started.
  const Reset=L.Control.extend({onAdd(){const b=L.DomUtil.create('button','map-control');b.type='button';b.title=b.ariaLabel=focusPlace?'Back to the pin':calloutShapes.size?'Show every callout':'Show the whole city';b.innerHTML=RESET;L.DomEvent.disableClickPropagation(b);b.onclick=()=>map.flyTo(home.center,home.zoom,{animate:!reduceMotion(),duration:.6});return b;}});
  new Reset({position:'topleft'}).addTo(map);
  if(preview){
    const Expand=L.Control.extend({onAdd(){const b=L.DomUtil.create('button','map-control map-expand');b.type='button';b.title=b.ariaLabel='Open a bigger map';b.innerHTML=EXPAND+'<span>Expand</span>';L.DomEvent.disableClickPropagation(b);b.onclick=()=>openMapDialog({places,focus,title:focusPlace?.title||'City map',popup});return b;}});
    new Expand({position:'topright'}).addTo(map);
    if(touch){const hint=L.DomUtil.create('p','map-hint',el);hint.textContent='Pinch to zoom · Expand to move around';}
  }
  let picked=null;
  if(onPick){
    el.classList.add('map-picking');
    map.on('click',e=>{const x=Math.round(e.latlng.lng),y=Math.round(e.latlng.lat);if(x<0||y<0||x>MAP_SIZE||y>MAP_SIZE)return;
      const icon=L.divIcon({className:'map-pin map-pin-picked',html:PIN,iconSize:[30,40],iconAnchor:[15,39]});
      if(picked)picked.setLatLng(e.latlng);else picked=L.marker(e.latlng,{icon,keyboard:false,interactive:false}).addTo(map);
      onPick(x,y);});
  }
  el.classList.add('is-ready');
  let ring=null;
  return {map,
    // Centres on a place and opens its details.
    focus(id){const place=places.find(p=>p.id===id),marker=markers.get(id);if(!place)return false;map.flyTo(ll(place.pin),Math.max(map.getZoom(),4.25),{animate:!reduceMotion(),duration:.8});if(marker.getPopup())setTimeout(()=>marker.openPopup(),reduceMotion()?0:820);return true;},
    // Rings a postal's number on the map.
    showPostal(code,at){ring?.remove();ring=L.layerGroup([L.circle(ll(at),{radius:54,className:'map-postal-ring',interactive:false}),L.tooltip({permanent:true,direction:'top',className:'map-label map-postal-label',offset:[0,-40]}).setLatLng(ll(at)).setContent('Postal '+esc(code))]).addTo(map);map.flyTo(ll(at),Math.max(map.getZoom(),4.5),{animate:!reduceMotion(),duration:.8});},
    // Shows only the places that pass the test.
    filter(show){for(const place of places){const marker=markers.get(place.id);if(show(place))marker.addTo(map);else marker.remove();}},
    // Shows or hides every gang area, or with kind 'racing' every racing crew area.
    showTurf(show,kind='gang'){const layer=turfLayers[kind];if(!layer)return;if(show)layer.addTo(map);else layer.remove();},
    // Fits a gang's areas on screen and opens the details of the first.
    focusGang(id){const shapes=turfShapes.get(id);if(!shapes)return false;turfLayers[shapes.kind].addTo(map);const area=shapes.reduce((b,s)=>b.extend(s.getBounds()),L.latLngBounds(shapes[0].getBounds()));map.flyToBounds(area,{padding:[40,40],maxZoom:4.5,animate:!reduceMotion(),duration:.8});if(shapes[0].getPopup())setTimeout(()=>shapes[0].openPopup(shapes[0].labelSpot),reduceMotion()?0:820);return true;},
    // Fits a callout on screen and opens its details.
    focusCallout(id){const shape=calloutShapes.get(id);if(!shape)return false;map.flyToBounds(shape.getBounds(),{padding:[60,60],maxZoom:4.75,animate:!reduceMotion(),duration:.8});chosenCallout=id;if(shape.getPopup())setTimeout(()=>shape.openPopup(shape.labelSpot),reduceMotion()?0:820);return true;},
    resize(){map.invalidateSize();}};
}

// Small maps in a page start when they come near the screen. Each element carries its options as JSON in data-map, and
// popup is shared by all of them.
let observer=null;const pending=new WeakMap();
export function bindMaps(root=document,popup=null){
  sweep();
  observer??=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);const options=pending.get(entry.target);if(options)createMap(entry.target,options);}},{rootMargin:'400px 0px'});
  for(const el of root.querySelectorAll('.live-map[data-map]')){
    if(pending.has(el))continue;
    let options;try{options=JSON.parse(el.dataset.map);}catch{continue;}
    pending.set(el,{...options,popup,mode:'preview'});observer.observe(el);
  }
}

// A bigger map over the page, for a closer look at one place on a phone or a small screen.
let dialog=null;
export async function openMapDialog({places,focus,title,popup}){
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='map-dialog';dialog.className='map-dialog';
    dialog.innerHTML='<div class="dialog-heading"><div><p class="eyebrow">MAP</p><h2></h2></div><button class="close" type="button">Close</button></div><div class="live-map map-dialog-canvas" role="region" aria-label="Map"></div>';
    dialog.querySelector('.close').onclick=()=>dialog.close();
    // A click outside the window, or on a link in a pin's details, closes it.
    dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('a[href^="#"]'))dialog.close();});
    dialog.addEventListener('close',()=>{const old=dialog.querySelector('.live-map');const fresh=old.cloneNode(false);fresh.className='live-map map-dialog-canvas';fresh.removeAttribute('style');delete fresh._map;old.replaceWith(fresh);sweep();});
    document.body.append(dialog);
  }
  dialog.querySelector('h2').textContent=title;
  dialog.showModal();
  return createMap(dialog.querySelector('.live-map'),{places,focus,mode:'full',popup,zoom:4.5});
}
// Lets a maintainer choose a spot. Resolves to [x, y], or null if the window is closed without choosing.
export function pickOnMap({pin=null,title='Choose the spot'}={}){
  return new Promise(resolve=>{
    let chosen=null;
    const holder=document.createElement('dialog');holder.className='map-dialog';
    holder.innerHTML=`<div class="dialog-heading"><div><p class="eyebrow">PLACE A PIN</p><h2>${esc(title)}</h2></div><button class="close" type="button">Cancel</button></div><p class="muted map-pick-help">Zoom in and click exactly where the pin should go. <span id="map-pick-value"></span></p><div class="live-map map-dialog-canvas" role="region" aria-label="Map to place the pin on"></div><p class="map-pick-actions"><button class="primary" type="button" disabled>Use this spot</button></p>`;
    const use=holder.querySelector('.primary'),value=holder.querySelector('#map-pick-value');
    holder.querySelector('.close').onclick=()=>holder.close();
    use.onclick=()=>{holder.returnValue='use';holder.close();};
    holder.addEventListener('close',()=>{holder.remove();sweep();resolve(holder.returnValue==='use'?chosen:null);});
    document.body.append(holder);holder.showModal();
    const places=validPin(pin)?[{id:'current',pin,title:'Current pin',label:'Current pin'}]:[];
    createMap(holder.querySelector('.live-map'),{places,focus:places.length?'current':null,mode:'full',zoom:4.5,onPick:(x,y)=>{chosen=[x,y];use.disabled=false;value.textContent=`Chosen: [${x}, ${y}]`;}});
  });
}
