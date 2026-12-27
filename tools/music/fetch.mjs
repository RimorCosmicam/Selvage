// Downloads the recordings chosen in picks.mjs (about 1.1 GB, all CC0) into tools/music/raw. Then: node prep.mjs, node pack.mjs. Needs ffmpeg.
import fs from 'node:fs'; import path from 'node:path';
process.chdir(import.meta.dirname);
const { PICKS, files } = await import('./picks.mjs');
fs.mkdirSync('lists', { recursive: true });
for (const repo of new Set(Object.values(PICKS).flat().map(([r]) => r))) {
  const list = `lists/${repo.split('/')[1]}.txt`;
  if (fs.existsSync(list)) continue;
  const { tree } = await (await fetch(`https://api.github.com/repos/${repo}/git/trees/HEAD?recursive=1`)).json();
  fs.writeFileSync(list, tree.filter((x) => x.type === 'blob').map((x) => `${x.size}\t${x.path}`).join('\n'));
}
const q=files().filter(f=>{const o=out(f);return !(fs.existsSync(o)&&fs.statSync(o).size===f.size)});
function out(f){return path.join('raw',f.repo.split('/')[1],f.path)}
let done=0,bad=[];
async function one(f){for(let t=0;t<4;t++){try{const r=await fetch(`https://raw.githubusercontent.com/${f.repo}/HEAD/${f.path.split('/').map(encodeURIComponent).join('/')}`);if(!r.ok)throw Error(r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length!==f.size)throw Error('size '+b.length);fs.mkdirSync(path.dirname(out(f)),{recursive:true});fs.writeFileSync(out(f),b);done++;return}catch(e){if(t===3)bad.push(f.path+' '+e.message);else await new Promise(r=>setTimeout(r,1500*(t+1)))}}}
await Promise.all(Array.from({length:10},async()=>{while(q.length)await one(q.shift())}));
console.log('downloaded',done,'failed',bad.length,bad.slice(0,10));
