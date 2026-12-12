// Gives every script and stylesheet a version stamp, so a visitor never runs an old copy of one file with a new copy of another.
//
// The files in dist/ name each other plainly ("./state.js", "theme.css"). When the guide is published, this script adds the
// same stamp to every one of those names ("./state.js?v=3f9a1c2b7e"). The stamp is worked out from the contents of all the
// scripts and stylesheets together, so it changes whenever any of them changes and stays the same when none has. The
// offline copy (dist/sw.js) keeps a stamped file for good, which is only safe because a changed file always gets a new name.
//
// Nobody runs this by hand or edits a version number: the publish workflow (.github/workflows/pages.yml) runs
//   node scripts/stamp.mjs dist
// on its own copy of the files, after the tests and before they go live. The repository itself stays unstamped.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

// A local script or stylesheet named by a page: href="theme.css", src="app.js", with or without an old stamp.
const IN_PAGE=/\b(href|src)="((?![a-z][a-z0-9+.-]*:|\/\/)[^"?#]+\.(?:js|css))(?:\?v=[\w-]*)?"/gi;
// A script named by another script: from './x.js', import './x.js' and import('./x.js').
const IN_SCRIPT=/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"?#]+\.js)(?:\?v=[\w-]*)?\2/g;
// Never stamped: the offline worker must keep one address, and the map library is saved under its own version in its name.
const LEFT_ALONE=file=>file==='sw.js'||file.startsWith('map/');

function listFiles(dir,under=''){
  return fs.readdirSync(path.join(dir,under),{withFileTypes:true}).flatMap(entry=>{
    const name=under?under+'/'+entry.name:entry.name;
    return entry.isDirectory()?listFiles(dir,name):[name];
  }).sort();
}
// The stamp for a folder: the same for the same scripts and stylesheets, whatever stamps they already carry.
export function stampFor(dir){
  const hash=crypto.createHash('sha256');
  for(const file of listFiles(dir).filter(f=>/\.(?:js|css)$/.test(f)&&!LEFT_ALONE(f))){
    hash.update(file+'\n');
    hash.update(fs.readFileSync(path.join(dir,file),'utf8').replace(IN_SCRIPT,'$1$2$3$2'));
    hash.update('\n');
  }
  return hash.digest('hex').slice(0,10);
}
// The same page or script with every name in it stamped. `keep` is asked about each name and may throw for one that is missing;
// when it answers false that name is left as it is.
export const stampPage=(html,version,keep=()=>true)=>html.replace(IN_PAGE,(whole,attribute,target)=>keep(target)===false?whole:`${attribute}="${target}?v=${version}"`);
export const stampScript=(script,version,keep=()=>true)=>script.replace(IN_SCRIPT,(whole,lead,quote,target)=>keep(target)===false?whole:`${lead}${quote}${target}?v=${version}${quote}`);
// Stamps the folder in place and returns what it did. Stops with an error if a file names a script that is not there.
export function stamp(dir){
  const version=stampFor(dir),files=listFiles(dir),changed=[];
  for(const file of files){
    const page=file.endsWith('.html'),script=file.endsWith('.js')&&!LEFT_ALONE(file);
    if(!page&&!script)continue;
    const keep=target=>{
      const named=path.posix.normalize(path.posix.join(path.posix.dirname(file),target));
      if(!files.includes(named))throw new Error(`${file} names ${target}, which is not in ${dir}`);
      return !LEFT_ALONE(named);
    };
    const before=fs.readFileSync(path.join(dir,file),'utf8'),after=page?stampPage(before,version,keep):stampScript(before,version,keep);
    if(after!==before){fs.writeFileSync(path.join(dir,file),after);changed.push(file);}
  }
  return {version,changed};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=process.argv[2];
  if(!dir||!fs.existsSync(path.join(dir,'index.html'))){console.error('Usage: node scripts/stamp.mjs <folder that holds index.html>');process.exit(1);}
  const {version,changed}=stamp(dir);
  console.log(`Stamped ${changed.length} files in ${dir} with ?v=${version}`);
}
