// Themes: a script in the page head applies the saved choice before the first paint, so there is no flash. Here the picker is
// drawn, a pick is saved and applied at once, and the browser's own colour (theme-color) is kept in step.
// The theme maker builds the visitor's own theme from five colours (buildCustomTheme in core.js keeps it readable). It is saved
// on this device only, as the picks and the finished colours, so the head script can paint it without loading core.js.
import {esc,THEMES,THEME_GROUPS,SYSTEM_THEME,CUSTOM_THEME,CUSTOM_PICKS,CUSTOM_DEFAULTS,isHexColour,mixColour,resolveTheme,buildCustomTheme} from '../core.js';
import {$} from './state.js';
const THEME_KEY='zephyr-theme',CUSTOM_KEY='zephyr-custom-theme';
const root=document.documentElement,lightScheme=matchMedia('(prefers-color-scheme:light)');
const store={get(key){try{return localStorage.getItem(key);}catch{return null;}},set(key,value){try{localStorage.setItem(key,value);}catch{}},remove(key){try{localStorage.removeItem(key);}catch{}}};
// The saved theme of the visitor's own, rebuilt from its picks so it always follows the current rules. Null when there is none.
function savedCustom(){try{const saved=JSON.parse(store.get(CUSTOM_KEY));return saved?.picks?buildCustomTheme(saved.picks):null;}catch{return null;}}
function saveCustom(theme){store.set(CUSTOM_KEY,JSON.stringify({picks:theme.picks,scheme:theme.scheme,tokens:theme.tokens}));}
function themeChoice(){const c=store.get(THEME_KEY);if(c===CUSTOM_THEME)return savedCustom()?c:THEMES[0].id;return c===SYSTEM_THEME||THEMES.some(t=>t.id===c)?c:THEMES[0].id;}
const tokenStyle=tokens=>Object.entries(tokens).map(([k,v])=>`--${k}:${v}`).join(';');
function clearCustom(){for(const name of [...root.style])if(name.startsWith('--'))root.style.removeProperty(name);root.style.colorScheme='';}
function applyTheme(choice){
  const custom=resolveTheme(choice,lightScheme.matches)===CUSTOM_THEME?savedCustom():null;
  const id=custom?CUSTOM_THEME:resolveTheme(choice===CUSTOM_THEME?null:choice,lightScheme.matches);
  clearCustom();root.dataset.theme=id;
  if(custom){for(const [k,v] of Object.entries(custom.tokens))root.style.setProperty('--'+k,v);root.style.colorScheme=custom.scheme;}
  $('meta[name=theme-color]').content=custom?custom.tokens.sidebar:THEMES.find(t=>t.id===id).color;
  document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===(custom?CUSTOM_THEME:choice))));
  showMaker(custom);
}
function pick(choice){store.set(THEME_KEY,choice);applyTheme(choice);}
function swatch(id,style=''){return `<span class="swatch"${id?` data-theme="${id}"`:''}${style?` style="${style}"`:''} aria-hidden="true"><i><b></b><b></b><b></b></i><i><b class="sw-text"></b><b class="sw-muted"></b><b class="sw-accent"></b><b class="sw-gold"></b></i></span>`;}
const option=(id,name,note,art)=>`<button type="button" class="theme-option" data-pick="${id}">${art}<div><strong>${esc(name)}</strong><small>${esc(note)}</small></div></button>`;
function renderThemes(){
  const groups=Object.entries(THEME_GROUPS).map(([group,title])=>{
    const options=THEMES.filter(t=>t.group===group).map(t=>option(t.id,t.name,t.note,swatch(t.id)));
    if(group==='guide')options.push(option(SYSTEM_THEME,'Match my device','Zephyr when your device is set to dark, Light when it is set to light.',`<span class="swatch split" aria-hidden="true">${swatch('zephyr')}${swatch('light')}</span>`));
    return `<h3 class="theme-group" id="theme-group-${group}">${esc(title)}</h3><div class="theme-grid" role="group" aria-labelledby="theme-group-${group}">${options.join('')}</div>`;
  });
  const colours=CUSTOM_PICKS.map(p=>`<label class="maker-colour"><input type="color" data-colour="${p.id}" value="${CUSTOM_DEFAULTS[p.id]}"><span>${esc(p.name)}</span></label>`).join('');
  $('#theme-options').innerHTML=groups.join('')+`<h3 class="theme-group" id="theme-group-custom">Make your own</h3>
    <div class="theme-maker" role="group" aria-labelledby="theme-group-custom"><div id="maker-mine">${option(CUSTOM_THEME,'Your theme','Saved on this device only.',swatch(''))}</div>
    <div><p class="fine">Pick your own colours. You start from the theme you are using, and the guide changes as you go. If a colour would make text hard to read, the guide adjusts it a little.</p>
    <div class="maker-colours">${colours}</div><p id="maker-note" class="fine" role="status"></p>
    <div class="maker-actions"><button type="button" id="maker-random">Surprise me</button><button type="button" id="maker-reset" class="quiet">Reset to Zephyr</button></div></div></div>`;
  document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pick(b.dataset.pick));
  document.querySelectorAll('[data-colour]').forEach(input=>input.oninput=()=>makeTheme(Object.fromEntries([...document.querySelectorAll('[data-colour]')].map(i=>[i.dataset.colour,i.value]))));
  $('#maker-random').onclick=()=>makeTheme(randomPicks());
  $('#maker-reset').onclick=()=>{store.remove(CUSTOM_KEY);pick(THEMES[0].id);$('#maker-note').textContent='Your own theme is cleared and the guide is back to Zephyr.';};
  applyTheme(themeChoice());
}
function makeTheme(picks){
  const theme=buildCustomTheme(picks);saveCustom(theme);pick(CUSTOM_THEME);
  const names=theme.adjusted.map(id=>CUSTOM_PICKS.find(p=>p.id===id).name.toLowerCase());
  $('#maker-note').textContent=names.length?`Adjusted so it stays readable: ${names.join(', ')}.`:'Saved on this device.';
}
// Shows the colours of the theme in use in the maker, so a visitor starts from what they see, and the saved theme in its option.
function showMaker(custom){
  const mine=$('#maker-mine');if(!mine)return;
  const saved=custom||savedCustom();mine.hidden=!saved;
  if(saved)mine.querySelector('.swatch').setAttribute('style',tokenStyle(saved.tokens));
  const style=getComputedStyle(root);
  document.querySelectorAll('[data-colour]').forEach(input=>{const id=input.dataset.colour,value=custom?custom.picks[id]:style.getPropertyValue('--'+id).trim().toLowerCase();input.value=isHexColour(value)?value:CUSTOM_DEFAULTS[id];});
}
// Random but tidy: one hue for the surfaces, a different one for the accent, and a third for the highlight. About one in three is light.
function randomPicks(){
  const hsl=(h,s,l)=>{const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return '#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');};
  const hue=Math.random()*360,accentHue=(hue+90+Math.random()*180)%360,light=Math.random()<.35;
  const bg=light?hsl(hue,.5,.93):hsl(hue,.35,.07),panel=light?mixColour(bg,'#ffffff',.6):hsl(hue,.3,.11);
  return {bg,panel,text:light?hsl(hue,.4,.15):hsl(hue,.3,.93),accent:hsl(accentHue,.8,light?.38:.68),gold:hsl((accentHue+60+Math.random()*120)%360,.85,light?.32:.65)};
}
renderThemes();
$('#theme-button').onclick=()=>$('#theme-dialog').showModal();
lightScheme.addEventListener('change',()=>{if(themeChoice()===SYSTEM_THEME)applyTheme(SYSTEM_THEME);});
