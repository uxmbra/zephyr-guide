// What's new: the changelog loads on its own, so a problem with it never stops the guide, and the badge counts
// the entries this visitor has not opened. Opening the list marks everything as seen.
import {esc,validateChangelog,unseenChanges,formatDate} from '../core.js';
import {$,S} from './state.js';
const CHANGELOG_KEY='zephyr-changelog-seen';
// The latest changes arrive separately from the guide data, so this part is filled in whenever both are ready.
export function renderHomeNews(){
  const host=$('#home-news');if(!host)return;
  host.hidden=!S.changelog.length;
  host.innerHTML=S.changelog.length?`<p class="eyebrow">WHAT’S NEW</p><h2 id="home-news-title">Latest changes</h2><ul>${S.changelog.slice(0,3).map(entry=>`<li><time datetime="${esc(entry.date)}">${esc(formatDate(entry.date))}</time><span>${esc(entry.title)}</span></li>`).join('')}</ul><button type="button" data-home="news">See all changes</button>`:'';
}
async function loadChangelog(){try{const r=await fetch('data/changelog.json',{cache:'no-cache'});if(!r.ok)return;const rows=await r.json();validateChangelog(rows);S.changelog=rows;renderChangelogBadge();renderHomeNews();}catch(e){console.warn('What’s new is unavailable: '+e.message);}}
function seenChangelog(){try{return JSON.parse(localStorage.getItem(CHANGELOG_KEY));}catch{return null;}}
function renderChangelogBadge(){const n=unseenChanges(S.changelog,seenChangelog()),badge=$('#whats-new-badge');badge.hidden=!n;badge.textContent=n>9?'9+':n;$('#whats-new').setAttribute('aria-label',n?`What’s new, ${n} unread change${n===1?'':'s'}`:'What’s new');}
export function openChangelog(){
  const unseen=unseenChanges(S.changelog,seenChangelog());
  $('#changelog').innerHTML=S.changelog.length?S.changelog.map((e,i)=>`<article class="change${i<unseen?' unread':''}"><div class="change-meta"><time datetime="${esc(e.date)}">${esc(formatDate(e.date))}</time>${i<unseen?'<span class="tag">NEW</span>':''}</div><h3>${esc(e.title)}</h3>${e.notes?.length?`<ul>${e.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}</article>`).join(''):'<p class="muted">No changes have been written up yet.</p>';
  $('#changelog-dialog').showModal();
  if(S.changelog.length){try{localStorage.setItem(CHANGELOG_KEY,JSON.stringify({id:S.changelog[0].id,date:S.changelog[0].date}));}catch{}}
  renderChangelogBadge();
}
$('#whats-new').onclick=openChangelog;
loadChangelog();
