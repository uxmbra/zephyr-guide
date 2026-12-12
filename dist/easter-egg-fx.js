// What happens when a hidden extra is found. Fetched by easter-egg.js the first time one is triggered, never before.
// Everything here is for show: nothing is saved but the list of secrets found, and nothing the visitor was doing is touched.
import {toast} from './app/ui.js';
import {EGGS,foundEggs,recordEgg} from './easter-egg-list.js';

const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>new Promise(done=>setTimeout(done,ms));
// The styles come with the script, so there is no extra file to fetch. Colours are the theme's own, so every theme suits.
const CSS=`
.egg-hud{position:fixed;top:18px;right:18px;z-index:60;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;font-weight:800;letter-spacing:.02em}
.egg-stars{display:flex;gap:4px;font-size:1.9rem;line-height:1;color:var(--gold);text-shadow:0 2px 0 var(--shade),0 0 12px var(--gold-pulse)}
.egg-stars span{opacity:0;transform:scale(.4);transition:opacity .25s,transform .25s}.egg-stars span.on{opacity:1;transform:none}
.egg-stars.lost span{opacity:.15;transform:none}
.egg-cash{padding:8px 14px;border-radius:12px;background:var(--glass-strong);border:1px solid var(--line-strong);box-shadow:0 10px 30px -10px var(--shade);text-align:right}
.egg-cash b{display:block;font-size:1.7rem;color:var(--gold);font-variant-numeric:tabular-nums}.egg-cash small{display:block;max-width:230px;color:var(--muted);font-size:.72rem;font-weight:600;line-height:1.4}
.egg-cash.seized b{text-decoration:line-through;text-decoration-color:var(--danger);text-decoration-thickness:3px;color:var(--danger)}
.egg-sirens{position:fixed;inset:0;z-index:59;pointer-events:none;box-shadow:inset 70px 0 70px -60px var(--egg-red),inset -70px 0 70px -60px var(--egg-blue);--egg-red:color-mix(in srgb,var(--zone) 75%,transparent);--egg-blue:color-mix(in srgb,#2f6bff 75%,transparent);transition:opacity .6s}
.egg-wasted{position:fixed;inset:0;z-index:61;display:grid;place-items:center;background:color-mix(in srgb,var(--shade) 30%,transparent);-webkit-backdrop-filter:grayscale(1) brightness(.8);backdrop-filter:grayscale(1) brightness(.8);cursor:pointer;transition:opacity .8s}
.egg-wasted strong{font-size:clamp(3.5rem,13vw,9rem);font-weight:800;font-style:italic;letter-spacing:-.02em;color:var(--zone);text-shadow:0 4px 0 var(--shade),0 0 40px var(--shade);padding:0 .2em;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--shade) 70%,transparent) 15% 85%,transparent);width:100%;text-align:center}
.egg-wasted small{position:absolute;bottom:18%;color:var(--text);font-size:.8rem;letter-spacing:.2em;text-shadow:0 1px 4px var(--shade)}
.egg-fade{opacity:0}
@media(prefers-reduced-motion:no-preference){.egg-sirens{animation:egg-siren 1s steps(1) infinite}.egg-wasted strong{animation:egg-slam .5s cubic-bezier(.2,1.6,.4,1) both}.egg-cash{animation:egg-pop .35s ease-out both}}
@keyframes egg-siren{50%{box-shadow:inset 70px 0 70px -60px var(--egg-blue),inset -70px 0 70px -60px var(--egg-red)}}
@keyframes egg-slam{from{transform:scale(1.8);opacity:0}}
@keyframes egg-pop{from{transform:translateY(-8px);opacity:0}}
@media(max-width:600px){.egg-hud{top:10px;right:10px}.egg-stars{font-size:1.4rem}.egg-cash b{font-size:1.3rem}}`;
let styled=false;
function layer(className,html){
  if(!styled){const style=document.createElement('style');style.textContent=CSS;document.head.append(style);styled=true;}
  const el=document.createElement('div');el.className=className;el.innerHTML=html;el.setAttribute('aria-hidden','true');document.body.append(el);return el;
}
async function remove(el,ms=600){el.classList.add('egg-fade');await wait(still()?0:ms);el.remove();}
// One on-screen effect of each kind at a time; a code typed again while it plays is ignored. Messages alone never wait.
const playing=new Set(),BIG=['wanted','cash','wasted'];

const EFFECTS={
  async wanted(say){
    const hud=layer('egg-hud','<div class="egg-stars">'+'<span>★</span>'.repeat(5)+'</div>'),stars=[...hud.querySelectorAll('span')];
    const sirens=still()?null:layer('egg-sirens','');
    say('Wanted level: five stars. Charge: reading a crafting guide with intent.');
    for(const star of stars){star.classList.add('on');await wait(still()?0:220);}
    await wait(6000);
    hud.querySelector('.egg-stars').classList.add('lost');
    if(sirens)remove(sirens);
    say('You lost the cops. Criminal mastermind behaviour.');
    await wait(1800);await remove(hud);
  },
  async cash(say){
    const hud=layer('egg-hud','<div class="egg-cash"><b>+$0</b><small>Health, armour and a little something.</small></div>'),total=hud.querySelector('b'),note=hud.querySelector('small');
    const count=async(from,to,ms)=>{if(still()){total.textContent=(to<0?'−':'+')+'$'+Math.abs(to).toLocaleString('en-AU');return;}const start=performance.now();for(let t=0;t<1;){t=Math.min((performance.now()-start)/ms,1);const value=Math.round(from+(to-from)*t);total.textContent=(value<0?'−':'+')+'$'+Math.abs(value).toLocaleString('en-AU');await wait(16);}};
    say('HESOYAM. Health, armour and $250,000.');
    await count(0,250000,1100);
    await wait(1600);
    hud.firstChild.classList.add('seized');note.textContent='Seized as unexplained income. Should have laundered it.';
    say('The state has seized your $250,000. Should have laundered it.');
    await wait(4200);await remove(hud);
  },
  async wasted(say){
    const screen=layer('egg-wasted','<strong>WASTED</strong><small>RESPAWNING AT PILLBOX</small>');
    let done;const finished=new Promise(resolve=>{done=resolve;});
    screen.addEventListener('click',()=>done(),{once:true});
    const escape=event=>{if(event.key==='Escape')done();};document.addEventListener('keydown',escape);
    await Promise.race([wait(3500),finished]);
    document.removeEventListener('keydown',escape);
    say('Respawned at Pillbox. The doctors found a crafting guide where your heart should be.');
    await remove(screen,800);
  },
  snitch(say){say(`🚨 Dupe search logged. Ticket #${Math.floor(10000+Math.random()*89999)} sent to staff. (Kidding. Probably.)`);},
  nice(say,amount){say(amount==='420'?'420. Respectfully, this is a crafting guide.':'Nice.');},
  night(){},
};

export async function play(id,detail){
  const effect=EFFECTS[id];
  if(!effect||playing.has(id))return;
  if(BIG.includes(id))playing.add(id);
  const isNew=recordEgg(id),tally=isNew?` (Secret ${foundEggs().length} of ${EGGS.length} found.)`:'';
  // The first message of a newly found secret carries the tally; later ones are plain.
  let first=true;const say=message=>{toast(first?message+tally:message);first=false;};
  try{await effect(say,detail);}finally{playing.delete(id);}
}
