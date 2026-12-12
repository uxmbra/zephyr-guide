// Themes: a script in the page head applies the saved choice before the first paint, so there is no flash. Here the picker is
// drawn, a pick is saved and applied at once, and the browser's own colour (theme-color) is kept in step.
import {esc,THEMES,SYSTEM_THEME,resolveTheme} from '../core.js';
import {$} from './state.js';
const THEME_KEY='zephyr-theme';
const lightScheme=matchMedia('(prefers-color-scheme:light)');
function themeChoice(){try{const c=localStorage.getItem(THEME_KEY);return c===SYSTEM_THEME||THEMES.some(t=>t.id===c)?c:THEMES[0].id;}catch{return THEMES[0].id;}}
function applyTheme(choice){const id=resolveTheme(choice,lightScheme.matches);document.documentElement.dataset.theme=id;$('meta[name=theme-color]').content=THEMES.find(t=>t.id===id).color;document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===choice)));}
function swatch(id){return `<span class="swatch" data-theme="${id}" aria-hidden="true"><i><b></b><b></b><b></b></i><i><b class="sw-text"></b><b class="sw-muted"></b><b class="sw-accent"></b><b class="sw-gold"></b></i></span>`;}
function renderThemes(){
  $('#theme-options').innerHTML=[...THEMES.map(t=>`<button type="button" class="theme-option" data-pick="${t.id}">${swatch(t.id)}<div><strong>${esc(t.name)}</strong><small>${esc(t.note)}</small></div></button>`),`<button type="button" class="theme-option" data-pick="${SYSTEM_THEME}"><span class="swatch split" aria-hidden="true">${swatch('zephyr')}${swatch('light')}</span><div><strong>Match my device</strong><small>Zephyr when your device is set to dark, Light when it is set to light.</small></div></button>`].join('');
  document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{try{localStorage.setItem(THEME_KEY,b.dataset.pick);}catch{}applyTheme(b.dataset.pick);});
  applyTheme(themeChoice());
}
renderThemes();
$('#theme-button').onclick=()=>$('#theme-dialog').showModal();
lightScheme.addEventListener('change',()=>{if(themeChoice()===SYSTEM_THEME)applyTheme(SYSTEM_THEME);});
