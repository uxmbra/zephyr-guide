import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=name=>fs.readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const html=read('index.html'),css=read('theme.css'),app=read('app.js');
// The notice across the top of every page. These checks only apply while it is in index.html.
const shown=html.includes('id="maintainer-note"');
test('the maintainer notice sits above every page and its Discord button opens the contact window',{skip:!shown&&'no notice up'},()=>{
 assert.ok(html.indexOf('id="maintainer-note"')<html.indexOf('<aside class="sidebar">'),'the notice comes before the menu and pages');
 assert.match(html,/id="maintainer-note"[^>]*role="note"/);
 assert.match(html,/<button id="maintainer-contact" type="button">contact via Discord<\/button>/);
 assert.match(app,/\$\('#maintainer-contact'\)\.onclick=\(\)=>\$\('#feedback-dialog'\)\.showModal\(\)/);
});
test('on narrow screens every layout of the page keeps a row for the notice at the top',{skip:!shown&&'no notice up'},()=>{
 // A body grid-template-areas without it drops the notice into a stray column and widens the page past the screen.
 const layouts=[...css.matchAll(/body\{[^}]*grid-template-areas:([^;}]*)/g)].map(m=>m[1].trim());
 assert.ok(layouts.length>=2);
 for(const areas of layouts)assert.match(areas,/^"note note" "brand feedback"/,areas);
});
