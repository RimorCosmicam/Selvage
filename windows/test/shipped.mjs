// Uses the finished program the way a player would. Usage: node shipped.mjs <Selvage.exe> <folder for pictures>
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launch, wait } from './drive.mjs';

const [exe, shots] = process.argv.slice(2).map((p) => path.resolve(p));
const results = [];
const check = (what, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : `  (${detail})`}`); };
const ps = (script) => execFileSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8' }).trim();
// Real key presses from Windows itself, not from the page.
const press = async (keys, after = 1800) => { ps(`$w = New-Object -ComObject WScript.Shell; [void]$w.AppActivate('Selvage'); Start-Sleep -Milliseconds 400; $w.SendKeys('${keys}')`); await wait(after); };
const desktop = (name) => ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size); $i.Save('${path.join(shots, name)}.png')`);
const size = (g) => g.js('return [innerWidth,innerHeight,screen.width,screen.height].join()');
const full = async (g) => { const [w, h, sw, sh] = (await size(g)).split(',').map(Number); return w === sw && h === sh; };

let g = await launch(exe, shots);
await g.ready();
const info = await g.js(`const gl=document.createElement('canvas').getContext('webgl2'),x=gl?.getExtension('WEBGL_debug_renderer_info');return {origin:location.origin,took:window.__sceneReady,title:document.title,native:!!window.selvageApp,dev:typeof window.__game,gpu:gl&&x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'none',dpr:devicePixelRatio}`);
console.log(JSON.stringify(info));
check('the game loads from its own address', info.origin === 'selvage://game' && info.native && info.dev === 'undefined');
check('it opens at 1280 x 800 of game', (await size(g)).startsWith('1280,800,'), await size(g));
await g.shot('menu'); desktop('desktop');

// One press each, never a second try; only the wait is generous, as this machine draws without a graphics card.
const windowed = async () => (await size(g)).startsWith('1280,800,');
const turns = async (keys, there) => {
  const from = Date.now();
  await press(keys, 300);
  while (Date.now() - from < 12000) { if (await (there ? full(g) : windowed())) return `${Date.now() - from} ms`; await wait(150); }
  return '';
};
const times = [];
for (let i = 0; i < 5; i++) {
  times.push(await turns('{F11}', true));
  if (!i) { desktop('fullscreen'); await press('{ESC}'); check('Escape does not leave full screen', await full(g)); }
  times.push(await turns('{F11}', false));
}
check('F11 fills the screen and goes back, five times', times.every(Boolean), times.map((x) => x || 'never').join(', '));
await g.js('window.__same=1'); await press('^r'); await press('{F5}'); await press('^w'); await press('%'); await press('a'); check('browser shortcuts do nothing', await g.js('return window.__same===1'));

await g.js('selvageApp.postMessage({full:true})'); await wait(1500); check('the full screen setting works', await full(g));
await g.js('selvageApp.postMessage({full:false})'); await wait(1500); check('the window setting works', !(await full(g)));
await g.js('selvageApp.postMessage({width:1440,height:900})'); await wait(1200); check('the window size setting works', (await size(g)).startsWith('1440,900,'), await size(g));
await g.js(`location.href='https://example.com/'`); await wait(1500); check('the game never leaves its page', (await g.js('return location.origin')) === 'selvage://game');

const from = Date.now(), second = spawn(exe, [], { stdio: 'ignore' });
const left = await Promise.race([new Promise((done) => second.on('exit', () => done(true))), wait(60000).then(() => false)]);
const windows = Number(ps(`@(Get-Process Selvage | Where-Object MainWindowHandle -ne 0).Count`));
check('opening it twice keeps one game', left && windows === 1, `${left ? `the second left after ${Date.now() - from} ms` : 'the second stayed'}, ${windows} window`); if (!left) second.kill();

// A brand new player: wake the menu, take the first story and hero, and land in the lesson.
await g.click('.sv-wake').catch(() => {}); await wait(1200);
await g.shot('menu-open');
await g.click('.sv-item'); await wait(1500); await g.shot('stories');
await g.enter(); await wait(1500); await g.shot('heroes');
await g.enter(); await wait(9000); await g.shot('lesson');
check('a new player reaches the lesson', (await g.js(`return document.body.innerText.length>0&&document.getElementById('game').width>0&&!document.querySelector('.sv-wake')?.offsetParent`)));
const heard = await g.js(`const c=new AudioContext();await c.resume();const a=c.currentTime,from=performance.now();while(c.currentTime<=a&&performance.now()-from<6000)await new Promise(r=>setTimeout(r,50));const o=[c.state,c.currentTime>a,Math.round(performance.now()-from)+' ms'];await c.close();return o`);
check('sound runs', heard[0] === 'running' && heard[1], heard.join());
const band = await g.js(`const c=new AudioContext(),b=await c.decodeAudioData(await (await fetch('music/piano.mp3')).arrayBuffer()),d=b.getChannelData(0);let i=0;while(i<b.sampleRate&&Math.abs(d[i])<0.35)i++;await c.close();return [b.duration>60,Math.abs(i/b.sampleRate-0.1)<0.08,Math.round(i/b.sampleRate*1000)]`);
check('the recordings are there and can be played', band[0] && band[1], `opening click at ${band[2]} ms`);
await g.js(`localStorage.setItem('test.keep','yes')`); await wait(800);
check('nothing went wrong on the page', !g.errors.length, [...new Set(g.errors)].slice(0, 5).join(' || '));
if (g.warnings.length) console.log('warnings:', [...new Set(g.warnings)].slice(0, 5).join(' || '));

await g.js('setTimeout(()=>selvageApp.postMessage({quit:true}),50)');
check('Quit closes it', await Promise.race([g.gone.then(() => true), wait(15000).then(() => false)]));
await wait(1500);
check('nothing is left running', !ps(`(Get-Process Selvage -ErrorAction SilentlyContinue | Measure-Object).Count`).replace('0', ''));

g = await launch(exe, shots);
await g.ready();
check('progress is still there next time', (await g.js(`return localStorage.getItem('test.keep')`)) === 'yes');
check('the window comes back the size it was', (await size(g)).startsWith('1440,900,'), await size(g));
// The music player: a record starts, the buttons hop to its sound, and its slider is the one in Settings.
const deck = () => g.js(`const a=(s)=>document.querySelector(s);return {now:a('.sv-playing b').textContent,cast:a('.sv-playing small').textContent,at:a('.sv-time').textContent,hop:Math.max(...[...document.querySelectorAll('.sv-hops i')].map((i)=>Math.abs(parseFloat(i.style.transform.slice(11))||0))),loud:a('.sv-loud input').value}`);
const hops = async (tries) => { let top = 0; for (let i = 0; i < tries; i++) { top = Math.max(top, (await deck()).hop); await wait(120); } return top; };
await g.click('.sv-wake').catch(() => {}); await wait(1500);
await g.js(`[...document.querySelectorAll('.sv-item')].find((b)=>b.textContent.startsWith('Music')).click()`); await wait(1500);
await g.click('.sv-sleeve.front'); const pressed = Date.now(); while ((await deck()).at === '0:00' && Date.now() - pressed < 15000) await wait(200);
const began = Date.now() - pressed, on = await deck(), high = await hops(25); await g.shot('player');
check('the player plays a record on real instruments', on.at !== '0:00' && / and /.test(on.cast) && high > 1, `${on.now}, ${on.at}, ${on.cast}, hop ${high.toFixed(1)}, a second in after ${began} ms`);
await g.js(`const i=document.querySelector('.sv-loud input');i.value=30;i.dispatchEvent(new Event('input',{bubbles:true}))`); await wait(400);
const kept = await g.js(`return JSON.parse(localStorage.getItem('selvage.settings')).music`);
await g.click('.speaker'); await wait(2500); const off = await deck(), low = await hops(10); await g.shot('player-muted');
await g.click('.speaker'); await wait(500); const back = await deck();
check('its volume slider works, mutes and comes back', Math.round(kept <= 1 ? kept * 100 : kept) === 30 && off.loud === '0' && low < 1 && back.loud === '30', `saved ${kept}, muted ${off.loud}, hop ${low.toFixed(1)}, back ${back.loud}`);
await g.js(`[...document.querySelectorAll('.sv-music .sv-pair button')].find((b)=>b.textContent==='Classic').click()`); await wait(3500);
const old = await deck(); await g.shot('player-classic');
check('Classic plays too', old.at !== '0:00' && old.cast && old.cast !== on.cast, `${old.at}, ${old.cast}`);
const past = await g.js(`return [...document.querySelectorAll('.sv-music > footer *')].filter((e)=>e.offsetParent&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().bottom>innerHeight+1)).length`);
check('the player fits the window', past === 0, `${past} parts outside`);
check('second start has no errors', !g.errors.length, g.errors[0] ?? '');
await g.stop();
fs.writeFileSync(path.join(shots, 'info.json'), JSON.stringify(info));
console.log(`${results.filter(Boolean).length} of ${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
