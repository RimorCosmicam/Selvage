// Starts the Windows program with its debugging port open and steers the page through it. The program itself holds no test code.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let port = 9400;

export async function launch(exe, shots, args = []) {
  fs.mkdirSync(shots, { recursive: true });
  const at = ++port, child = spawn(exe, [`--remote-debugging-port=${at}`, ...args], { stdio: 'ignore' });
  const gone = new Promise((done) => child.on('exit', (code) => done(code ?? -1)));
  let target;
  for (let i = 0; i < 120 && !target; i++) {
    await wait(500);
    target = await fetch(`http://127.0.0.1:${at}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page' && t.url.startsWith('selvage:'))).catch(() => null);
  }
  if (!target) { child.kill(); throw new Error('the game page never appeared'); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { ws.onopen = done; ws.onerror = fail; });
  let id = 0;
  const waiting = new Map(), errors = [], warnings = [];
  ws.onmessage = ({ data }) => {
    const d = JSON.parse(data), p = d.params;
    if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) (p.type === 'error' ? errors : warnings).push(p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1500));
  };
  const cdp = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (code) => {
    const { result } = await cdp('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result?.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'page error');
    return result?.result?.value;
  };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const until = async (code, seconds, what = code) => { for (let i = 0; i < seconds * 4; i++) { if (await js(`return !!(${code})`).catch(() => false)) return true; await wait(250); } throw new Error(`waited ${seconds} s for: ${what}`); };
  return {
    child, gone, cdp, js, until, errors, warnings,
    ready: () => until('window.__sceneReady', 120, 'the first scene'),
    async reload() { await js('window.__sceneReady=0;setTimeout(()=>location.reload(),50)'); await wait(600); await this.ready(); },
    async shot(name) { const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 72 }); if (r.result?.data) fs.writeFileSync(path.join(shots, `${name}.jpg`), Buffer.from(r.result.data, 'base64')); },
    async click(selector) {
      const [x, y] = await js(`const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`);
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
    },
    async enter() { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, code: 'Enter', key: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }); },
    async stop() { ws.close(); child.kill(); await Promise.race([gone, wait(8000)]); },
  };
}
