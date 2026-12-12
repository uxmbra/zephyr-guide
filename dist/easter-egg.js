// Spots the guide's hidden extras. This file only listens; the effects live in easter-egg-fx.js, which is fetched the first
// time one is found, so visitors who never find one never download it. The full list is in easter-egg-list.js.
// No imports on purpose: this file is saved for offline use on its own, and nothing else on the page waits for it.
const play=(id,detail)=>import('./easter-egg-fx.js').then(fx=>fx.play(id,detail)).catch(()=>{});
const typing=target=>!!target?.closest?.('input,textarea,select,[contenteditable]');

// Seven quick clicks on the Z opens the secret page.
const logo=document.querySelector('.brand-mark');
let clicks=[];
logo?.addEventListener('click',event=>{
  // Keep the current page and crafting plan while counting logo clicks.
  event.preventDefault();
  const now=performance.now();
  clicks=clicks.filter(time=>now-time<=5000);
  clicks.push(now);
  if(clicks.length===7)location.assign('easter-egg.html');
});

// Codes typed anywhere outside a text box: the arrow-key one, and words. The same words also work in the search box, for phones.
const KONAMI='ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
const WORDS={hesoyam:'cash',turnuptheheat:'wanted',wasted:'wasted'};
let keys=[],letters='';
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.key==='Shift'||event.key==='CapsLock'||typing(event.target))return;
  const key=event.key.length===1?event.key.toLowerCase():event.key;
  keys=[...keys,key].slice(-10);
  if(keys.join(' ')===KONAMI){keys=[];play('wanted');return;}
  if(!/^[a-z]$/.test(key)){letters='';return;}
  letters=(letters+key).slice(-16);
  for(const [word,id] of Object.entries(WORDS))if(letters.endsWith(word)){letters='';play(id);}
});

// The search box: the codes above, and anyone hunting for a dupe.
const DUPE=/\b(dupe|duping|duped|dupes|dup glitch|money glitch|money dupe|item glitch|free money|infinite money|unlimited money|money cheat|money hack)\b/;
let searchTimer,lastSearch='';
document.querySelector('#search-input')?.addEventListener('input',event=>{
  clearTimeout(searchTimer);
  searchTimer=setTimeout(()=>{
    const query=event.target.value.trim().toLowerCase().replace(/\s+/g,' ');
    if(query===lastSearch)return;lastSearch=query;
    const word=WORDS[query.replace(/ /g,'')];
    if(word)play(word);else if(DUPE.test(query))play('snitch');
  },600);
});

// The calculator and plan amounts: the two numbers everyone types first.
let amountTimer;
document.addEventListener('input',event=>{
  const field=event.target;
  if(!field.matches?.('main input[type=number]'))return;
  clearTimeout(amountTimer);
  amountTimer=setTimeout(()=>{if(field.value==='69'||field.value==='420')play('nice',field.value);},700);
});

// Late at night the footer has a word. Checked once, when the guide opens.
const hour=new Date().getHours();
if(hour>=1&&hour<5){
  const line=document.querySelector('main footer>span:last-child');
  if(line){line.textContent=`It is ${new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}. The city will still be here in the morning. Go to bed.`;play('night');}
}
