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
const heard = await g.js(`const c=new AudioContext();await c.resume();const a=c.currentTime;await new Promise(r=>setTimeout(r,500));const o=[c.state,c.currentTime>a];await c.close();return o`);
check('sound runs', heard[0] === 'running' && heard[1], heard.join());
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
check('second start has no errors', !g.errors.length, g.errors[0] ?? '');
await g.stop();
fs.writeFileSync(path.join(shots, 'info.json'), JSON.stringify(info));
console.log(`${results.filter(Boolean).length} of ${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
