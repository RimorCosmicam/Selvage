// Plays every hero, or every place, guardian and the ending, of one story through DirectX, on a build made with `build.mjs --test`,
// and fails on any page or shader error. Usage: node tour.mjs <Selvage.exe> <folder for pictures> <night|home|inward|shift|tide> <heroes|places>
// Both can be shared out between machines: places 0/3, 1/3, 2/3.
import path from 'node:path';
import { launch, wait } from './drive.mjs';

const [exe, shots] = process.argv.slice(2, 4).map((p) => path.resolve(p)), [story, part, share = '0/1'] = process.argv.slice(4), [mine, of] = share.split('/').map(Number);
// The build machine has no graphics card, so DirectX runs in software: slow, but it compiles the same shaders.
const g = await launch(exe, shots, ['--use-angle=d3d11-warp']);
await g.ready();
const { dolls, places } = await g.js(`const D=await import('/sim/defs.js'),acts=D.actsOf('${story}');return {
  dolls:Object.values(D.DOLLS).filter(d=>d.story==='${story}').map(d=>[d.id,d.kit,d.subs]),
  places:Object.values(D.DREAMS).filter(d=>d.story==='${story}'&&!d.lesson).map(d=>({id:d.id,chapter:acts.indexOf(d.act),last:!!d.last})).sort((a,b)=>a.last-b.last)}`);
console.log(await g.js(`const gl=document.createElement('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)`));
console.log(dolls.map((d) => d[0]).join(' | '), '-', places.map((p) => `${p.id}@${p.chapter}`).join(' '));

let told = 0, bad = false;
const say = (what) => { const fresh = [...new Set(g.errors.slice(told))]; told = g.errors.length; if (fresh.length) bad = true; console.log(`${fresh.length ? 'FAIL' : 'ok  '} ${what}${fresh.map((e) => `\n     ${e.slice(0, 1200)}`).join('')}`); };

async function begin(doll, learned) {
  await g.js(`localStorage.setItem('selvage.meta',JSON.stringify({v:1,runs:30,wins:10,taught:${learned},learned:${JSON.stringify(learned ? dolls.map((d) => d[1]) : [])},unlocked:${JSON.stringify(dolls.map((d) => d[0]))},memories:[]}));
    localStorage.setItem('selvage.setup',JSON.stringify({doll:'${doll}',story:'${story}',dolls:{'${story}':'${doll}'},difficulty:'normal'}))`);
  await g.reload();
  await g.js(`document.querySelector('.sv-wake')?.click()`); await wait(700);
  await g.js(`document.querySelector('.sv-item').click()`); await wait(1200); await g.enter(); await wait(1200); await g.enter();
  await g.until(`__game.mode==='game'`, 60, `${doll} to begin`); await wait(2500);
  // Title cards would hide the pictures. A new seed for every visit, so the stage is built afresh.
  await g.js(`document.head.insertAdjacentHTML('beforeend','<style>.sv-title-card,.sv-toast{display:none!important}</style>');const B=await import('/bot.js');window.J=await import('/sim/journey.js');
    window.play=(s=__game.state)=>{const bot=window.bot=B.createBot('good',s.seed);window.__drive=(q)=>{if(q!==s||s.phase==='won'||s.phase==='lost')return null;if(s.phase!=='playing'){bot.choose(s);return null}s.player.hp=s.player.maxHp;return bot.act(s)}};
    window.go=(until,max=90000)=>{const s=__game.state;let n=0;while(n++<max&&!until(s)&&s.phase!=='won'&&s.phase!=='lost'){if(s.phase!=='playing')bot.choose(s);else{__game.step(s,bot.act(s),1/60);s.player.hp=s.player.maxHp}if(s.events.length>60)s.events.splice(0,20)}return s.phase};play()`);
}

if (part === 'heroes') {
  await begin(dolls[0][0], false); await wait(4000); await g.shot('lesson'); say('lesson');
  for (const [doll, , subs] of dolls.filter((_, i) => i % of === mine)) { await begin(doll, true);
    await g.until(`__game.state.phase==='playing'&&__game.state.fighting&&__game.state.enemies.length`, 40, `${doll} to meet somebody`);
    for (const n of [1, 2]) { await wait(9000); await g.shot(`hero-${doll}-${n}`); }
    const hit = await g.js(`return __game.state.stats?.kills??-1`); say(`${doll} fights (${hit} beaten)`);
    // Everything the newer charms can put on the floor and in the air, held still for a while.
    await g.js(`const s=__game.state,p=s.player;let u=9000;const L=[],add=(o)=>L.push({uid:++u,kind:'patch',look:'',x:p.x,y:0,z:p.z,r:1.8,t:.3,col:0xa8e8ff,armed:true,facing:.5,vx:0,vz:0,_d:0,_age:1,_life:1e9,_in:1e9,_w:9,_n:0,_met:{},...o});
      ['glow','fire','ice','liquid','smoke','thorns','foam'].forEach((look,i)=>add({look,x:p.x-7+(i%4)*4.4,z:p.z+(i>3?3:-2)}));
      ['splinter','spark','flake','feather','ball','heart','drip','bubble','coin','fish'].forEach((look,i)=>add({kind:'seek',look,y:.9,x:p.x-7+i*1.6,z:p.z-5}));
      ['thimble','frog','hairball','radish','cactus','seamine','barnacle','bun'].forEach((look,i)=>add({kind:'mine',look,x:p.x-6+i*1.8,z:p.z+.6}));
      add({kind:'drop',x:p.x+6,y:4});add({kind:'suck',x:p.x-5,r:3});add({kind:'orb',x:p.x+2,y:.9});
      const own=s.extras;Object.defineProperty(s,'extras',{configurable:true,get:()=>L.map(o=>({...o,_met:{}}))});window.__ownExtras=()=>Object.defineProperty(s,'extras',{configurable:true,writable:true,value:own});
      s.events.push({type:'xWave',x:p.x,z:p.z,radius:4,col:0xffe0a0},{type:'xMark',x:p.x,z:p.z,radius:4,col:0xffe0a0,count:1},{type:'xZap',x:p.x,z:p.z,pts:[{x:p.x,z:p.z},{x:p.x+4,z:p.z}],col:0xa8e8ff,count:1},{type:'lucky',x:p.x,z:p.z});`);
    await wait(4000); await g.shot(`charms-${doll}`); await g.js(`window.__ownExtras()`); say(`${doll} with the newer charms`);
    // Every second weapon, new and fully grown, carried through at least a second of play and five drawn frames.
    for (const id of subs) {
      const drawn = await g.js(`const K=await import('/sim/keepsakes.js'),out=[];for(const L of [1,5]){const s=__game.state;s.keepsakes.length=0;for(let i=0;i<L;i++)K.giveKeepsake(s,'${id}');
        const from=s.time,end=Date.now()+20000;let n=0;while(Date.now()<end&&(n<5||__game.state.time-from<1)){await new Promise(requestAnimationFrame);n++}out.push(n>=5&&__game.state.time-from>=1&&__game.state.keepsakes.some((k)=>k.id==='${id}'))}return out`);
      await g.shot(`weapon-${id}`); if (!drawn.every(Boolean)) { bad = true; console.log(`FAIL ${id} was not carried: ${drawn}`); }
      say(`${doll} with ${id}`);
    } }
} else await begin(dolls[0][0], true);
for (const { id, chapter, last } of part === 'places' ? places.filter((_, i) => i % of === mine) : []) {
  await g.js(`const s=__game.state;s.phase='playing';s.seed++;J.loadChapter(s,${chapter},'${id}');play()`);
  await wait(8000); await g.shot(`place-${id}`); say(`${id}`);
  const boss = await g.js(`const s=__game.state;s.phase='playing';s.seed++;J.loadChapter(s,${chapter},'${id}');for(let i=0;i<3;i++)s.layout.arenas[i].cleared=true;for(const b of s.layout.bridges)b.open=1;s.arena=2;J.enterAt(s,3);go(q=>q.boss&&q.enemies.some(e=>e._def?.boss&&e.spawnT<=0),1500);return s.boss?.type??'none'`);
  await wait(8000); await g.shot(`boss-${id}`); if (boss === 'none') bad = true; say(`${id} guardian: ${boss}`);
  if (!last) continue;
  const end = await g.js(`return go(q=>q.phase==='won')`);
  for (let i = 0; i < 4; i++) { await wait(3500); await g.shot(`end-${i}`); }
  await g.until(`__game.mode==='ended'`, 90, 'the last page').catch((e) => { bad = true; console.log('FAIL', e.message); });
  await wait(2500); await g.shot('end-page'); if (end !== 'won') bad = true; say(`ending: ${end}`);
}
if (g.warnings.length) console.log('warnings:', [...new Set(g.warnings)].slice(0, 12).map((w) => w.slice(0, 500)).join('\n  '));
await g.stop();
process.exit(bad ? 1 : 0);
