// The guide's hidden extras, as the secret page lists them. easter-egg.js spots them; easter-egg-fx.js plays them.
// Which ones a visitor has found is kept on their own device, under the same key easter-egg.js writes.
export const EGGS=[
 {id:'logo',icon:'✦',name:'The Chosen Clicker',hint:'Be very insistent with the Z.',found:'Clicked the logo seven times. Ended up here.'},
 {id:'wanted',icon:'★',name:'Most Wanted',hint:'An old cheat code, typed on the keyboard. Starts with ↑. Or search for a way to turn up the heat.',found:'Got five stars for reading a crafting guide.'},
 {id:'cash',icon:'$',name:'Unexplained Income',hint:'A classic money cheat, typed anywhere or searched for.',found:'Made $250,000 and lost it in the same breath.'},
 {id:'wasted',icon:'✝',name:'Wasted',hint:'Type what happens when it all goes wrong.',found:'Died on a guide page. Respawned at the hospital.'},
 {id:'snitch',icon:'🚨',name:'Snitched On Yourself',hint:'Search the guide for something staff would ban you for.',found:'Searched for a dupe. Staff have been notified.'},
 {id:'nice',icon:'69',name:'Nice.',hint:'Ask the calculator for a very specific number.',found:'Typed the funny number. Felt nothing.'},
 {id:'night',icon:'☾',name:'Night Shift',hint:'Open the guide when you should be asleep.',found:'Crafting at an hour nobody should be crafting.'},
];
const KEY='zephyr-eggs';
export function foundEggs(){try{const list=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(list)?list.filter(id=>EGGS.some(e=>e.id===id)):[];}catch{return [];}}
// Marks one found and says whether it is new to this device.
export function recordEgg(id){const list=foundEggs();if(list.includes(id))return false;list.push(id);try{localStorage.setItem(KEY,JSON.stringify(list));}catch{}return true;}
