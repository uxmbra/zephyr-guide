import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {THEMES,THEME_GROUPS,SYSTEM_THEME,CUSTOM_THEME,CUSTOM_PICKS,CUSTOM_DEFAULTS,resolveTheme,buildCustomTheme,contrast,colourDifference} from '../dist/core.js';
const read=file=>fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
const css=read('theme.css'),html=read('index.html');
// A token block is a rule whose selectors are only :root and [data-theme=…]; each one must sit on its own line.
const TOKEN_BLOCK=/(?:^|\n)((?::root|\[data-theme=[a-z-]+\])(?:,(?::root|\[data-theme=[a-z-]+\]))*)\{([^}]*)\}/g;
const blocks=[...css.matchAll(TOKEN_BLOCK)].map(m=>({selectors:m[1].split(','),body:m[2]}));
const BASE=['bg','bg-glow','sidebar','panel','panel-2','raised','raised-2','field','media','line','line-strong','text','muted','faint','accent','accent-strong','ink','gold','danger','shade'];
test('every theme in the picker has a complete block of colours, and every block is in the picker',()=>{
 assert.equal(new Set(THEMES.map(t=>t.id)).size,THEMES.length);
 assert.equal(THEMES[0].id,'zephyr');
 for(const theme of THEMES){
  const block=blocks.find(b=>b.selectors.includes(`[data-theme=${theme.id}]`));
  assert.ok(block,`theme.css has no [data-theme=${theme.id}] block`);
  const tokens=new Set([...block.body.matchAll(/--([a-z0-9-]+):/g)].map(m=>m[1]));
  for(const t of BASE)assert.ok(tokens.has(t),`${theme.id} is missing --${t}`);
  assert.match(block.body,new RegExp(`color-scheme:${theme.scheme}(;|$)`),`${theme.id} should set color-scheme:${theme.scheme}`);
  assert.match(block.body,new RegExp(`--sidebar:${theme.color}(;|$)`),`${theme.id}'s browser colour should match its sidebar`);
  assert.ok(theme.name&&theme.note);
  assert.ok(theme.group in THEME_GROUPS,`${theme.id} needs a group from THEME_GROUPS`);
 }
 for(const b of blocks)for(const s of b.selectors)if(s!==':root')assert.ok(THEMES.some(t=>`[data-theme=${t.id}]`===s),`${s} is styled but not in THEMES`);
});
test('the stylesheets only use colours through theme variables',()=>{
 for(const file of ['theme.css','business.css']){
  const rest=read(file).replace(TOKEN_BLOCK,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/var\(--[a-z0-9-]+,[^)]*\)/g,'');
  assert.equal(rest.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(|\b(?:white|black)\b(?!-)/gi),null,`${file} names a colour outside the theme blocks`);
 }
});
test('a saved choice resolves to a real theme',()=>{
 assert.equal(resolveTheme('nord'),'nord');
 assert.equal(resolveTheme('gone'),'zephyr');
 assert.equal(resolveTheme(null),'zephyr');
 assert.equal(resolveTheme(SYSTEM_THEME,true),'light');
 assert.equal(resolveTheme(SYSTEM_THEME,false),'zephyr');
 assert.equal(resolveTheme(SYSTEM_THEME),'zephyr');
 assert.equal(resolveTheme(CUSTOM_THEME),CUSTOM_THEME);
});
test('the page applies the saved theme before it paints and starts on the default browser colour',()=>{
 const head=html.slice(0,html.indexOf('<link rel="stylesheet"'));
 assert.match(head,/<script>[^<]*localStorage\.getItem\('zephyr-theme'\)[^<]*dataset\.theme[^<]*<\/script>/);
 assert.match(head,/prefers-color-scheme:light/);
 assert.match(head,new RegExp(`<meta name="theme-color" content="${THEMES[0].color}">`));
 assert.match(head,/<meta name="color-scheme" content="dark light">/);
 assert.match(html,/id="theme-button"/);
 assert.match(html,/<dialog id="theme-dialog">[\s\S]*id="theme-options"/);
});

// What "readable" means for a theme, in WCAG contrast ratios. Body text gets 7 (AAA) on every surface it can sit on; secondary
// text, links, highlights (the small gold headings) and the text on accent buttons get 4.5 (AA); the faintest labels get 3.
const READABLE=[
 ['text',['bg','panel','panel-2','raised','raised-2','sidebar','field'],7],
 ['muted',['bg','panel','panel-2','sidebar'],4.5],
 ['faint',['bg','panel','panel-2','sidebar'],3],
 ['accent',['bg','panel','panel-2'],4.5],
 ['accent-strong',['bg','panel'],4.5],
 ['ink',['accent','accent-strong'],4.5],
 ['gold',['bg','panel','panel-2'],4.5],
 ['danger',['bg','panel'],4.5],
];
const hard=tokens=>READABLE.flatMap(([fg,bgs,ratio])=>bgs.filter(bg=>!(contrast(tokens[fg],tokens[bg])>=ratio)).map(bg=>`--${fg} on --${bg} is ${contrast(tokens[fg],tokens[bg]).toFixed(2)}:1, needs ${ratio}:1`));
const long=hex=>hex.length===4?'#'+[...hex.slice(1)].map(c=>c+c).join(''):hex;
const tokensOf=theme=>Object.fromEntries([...blocks.find(b=>b.selectors.includes(`[data-theme=${theme.id}]`)).body.matchAll(/--([a-z0-9-]+):(#[0-9a-f]{3,6})\b/gi)].map(m=>[m[1],long(m[2])]));
test('every theme keeps text readable',()=>{
 for(const theme of THEMES){
  assert.deepEqual(hard(tokensOf(theme)),[],`${theme.id} has hard-to-read colours`);
 }
});
// The map's pins are the accent (crafting), gold (gathering) and danger (substances) colours, so those three must look different.
const PINS=[['accent','gold'],['accent','danger'],['gold','danger']];
test('every theme keeps the map pins apart',()=>{
 for(const theme of THEMES){const t=tokensOf(theme);for(const [a,b] of PINS)assert.ok(colourDifference(t[a],t[b])>=30,`${theme.id}: --${a} and --${b} look too alike for map pins`);}
});
test('the theme maker moves warnings off red when the visitor picks a red accent or highlight',()=>{
 for(const picks of [{accent:'#e01020'},{gold:'#ff3b30'},{bg:'#ffffff',panel:'#ffffff',text:'#111111',accent:'#c8102e'},{bg:'#ffffff',panel:'#ffffff',text:'#111111',gold:'#b3261e'}]){
  const t=buildCustomTheme(picks).tokens;
  for(const [a,b] of PINS.slice(1))assert.ok(colourDifference(t[a],t[b])>=30,`${JSON.stringify(picks)}: --${a} and --${b}`);
 }
});
test('a theme made in the theme maker is readable whatever colours are picked',()=>{
 const plain=buildCustomTheme({});
 assert.deepEqual(plain.picks,CUSTOM_DEFAULTS);
 assert.deepEqual(plain.adjusted,[],'the starting colours should need no adjusting');
 assert.equal(plain.scheme,'dark');
 assert.deepEqual(Object.keys(plain.tokens).sort(),[...BASE].sort());
 // Anything that is not a colour is ignored rather than saved.
 assert.deepEqual(buildCustomTheme({bg:'red',text:'#12345',accent:'url(x)',nope:'#ffffff'}).picks,CUSTOM_DEFAULTS);
 // Thousands of random picks, including the worst cases: everything the same grey, and text the same as the background.
 let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const colour=()=>'#'+Array.from({length:3},()=>Math.floor(rand()*256).toString(16).padStart(2,'0')).join('');
 const cases=[{bg:'#777777',panel:'#777777',text:'#777777',accent:'#777777',gold:'#777777'},{bg:'#ffffff',panel:'#000000',text:'#ffffff',accent:'#ffffff',gold:'#000000'},{bg:'#000000',panel:'#ffffff',text:'#000000',accent:'#000000',gold:'#ffffff'}];
 for(let i=0;i<3000;i++)cases.push(Object.fromEntries(CUSTOM_PICKS.map(p=>[p.id,colour()])));
 for(const picks of cases){
  const theme=buildCustomTheme(picks);
  for(const [k,v] of Object.entries(theme.tokens))assert.match(v,/^#[0-9a-f]{6}$/,`${k} for ${JSON.stringify(picks)}`);
  assert.deepEqual(hard(theme.tokens),[],JSON.stringify(picks));
  for(const p of CUSTOM_PICKS)assert.equal(theme.adjusted.includes(p.id),theme.tokens[p.id]!==picks[p.id]);
 }
});
test('the guide and the secret page paint the visitor\'s own theme before they show',()=>{
 const script=page=>read(page).match(/<script>try\{[^<]*zephyr-theme[^<]*<\/script>/)?.[0];
 assert.ok(script('index.html'));
 assert.equal(script('easter-egg.html'),script('index.html'),'both pages should read the saved theme the same way');
 assert.match(script('index.html'),/localStorage\.getItem\('zephyr-custom-theme'\)[^<]*setProperty\('--'\+k/);
 assert.match(read('app/themes.js'),/CUSTOM_KEY='zephyr-custom-theme'/);
});
