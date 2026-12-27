// Keyboard, mouse, gamepad and touch input merged into one sim input object.
const DIRECTION = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DEFAULT_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', throw: 'KeyF', pull: 'KeyE', dash: 'Space', pause: 'KeyP' };
// Always available unless the player has given the key another job.
const SPARE = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ShiftLeft: 'dash', ShiftRight: 'dash', Escape: 'pause' };

export function createInput(canvas, { onPause, isPlaying, aimFrom }) {
  const held = new Set();
  let actions = {};
  const setKeys = (keys) => {
    actions = { ...SPARE };
    for (const [action, code] of Object.entries({ ...DEFAULT_KEYS, ...keys })) if (action in DEFAULT_KEYS && code) actions[code] = action;
    actions.Escape = 'pause';
    held.clear();
  };
  setKeys({});
  const out = { mx: 0, mz: 0, ax: 0, az: 0, ad: 0, throw: false, pull: false, hold: false, dash: false }; // hold: the second button is still down
  let dashQueued = false, pullQueued = false, padPull = false, throwHeld = false, throwKey = false, touchThrow = false, pullHeld = false, pullKey = false, touchPull = false;
  let mouseX = null, mouseY = 0, padDash = false, padPause = false;
  let touchId = null, ox = 0, oy = 0, tx = 0, ty = 0;

  addEventListener('keydown', (e) => {
    if (document.body.dataset.capture) return; // settings are listening for a new key
    const action = actions[e.code];
    if (action === 'pause') { if (!e.repeat) onPause(); return; }
    if (!action || e.metaKey || e.ctrlKey || e.altKey) return;
    if (DIRECTION[action]) held.add(e.code);
    if (!isPlaying()) return;
    if (action === 'dash' && !e.repeat) dashQueued = true;
    if (action === 'pull') { pullKey = true; if (!e.repeat) pullQueued = true; }
    if (action === 'throw') throwKey = true;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => { held.delete(e.code); if (actions[e.code] === 'throw') throwKey = false; if (actions[e.code] === 'pull') pullKey = false; });
  addEventListener('blur', () => { held.clear(); throwHeld = throwKey = touchThrow = pullHeld = pullKey = touchPull = false; endTouch(); });

  const layer = document.getElementById('touch');
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const dashBtn = document.getElementById('dash');
  const touchDevice = matchMedia('(pointer: coarse)').matches;
  const endTouch = () => { touchId = null; tx = ty = 0; stick.style.display = 'none'; };

  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouseX = e.clientX; mouseY = e.clientY; } });
  addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && e.button === 0) throwHeld = false; });
  // mousedown rather than pointerdown: chorded buttons only raise one pointerdown.
  canvas.addEventListener('mousedown', (e) => {
    if (touchDevice && mouseX === null) return;
    if (!isPlaying()) return;
    if (e.button === 0) throwHeld = true;
    if (e.button === 2) pullQueued = pullHeld = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) throwHeld = false; if (e.button === 2) pullHeld = false; });
  addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || touchId !== null || !isPlaying()) return;
    touchId = e.pointerId; ox = e.clientX; oy = e.clientY; tx = ty = 0;
    canvas.setPointerCapture(e.pointerId);
    stick.style.cssText = `display:block;left:${ox}px;top:${oy}px`;
    knob.style.transform = '';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== touchId) return;
    const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy);
    const k = d > 50 ? 50 / d : 1;
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    tx = d > 10 ? dx / d : 0; ty = d > 10 ? dy / d : 0;
  });
  for (const t of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(t, (e) => { if (e.pointerId === touchId) endTouch(); });
  }
  dashBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (isPlaying()) dashQueued = true; });

  const pullBtn = document.getElementById('pull');
  pullBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (isPlaying()) pullQueued = touchPull = true; });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) pullBtn.addEventListener(t, () => { touchPull = false; });
  const throwBtn = document.getElementById('throw');
  throwBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); touchThrow = true; });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) throwBtn.addEventListener(t, () => { touchThrow = false; });

  return {
    setKeys,
    poll() {
      let padThrow = false, ax = 0, az = 0, ad = 0; // ad: how far away the cursor is, 0 when there is none
      if (mouseX !== null) { const a = aimFrom(mouseX, mouseY); ax = a.x; az = a.z; ad = a.d; }
      if (touchThrow) ax = az = ad = 0;
      let mx = tx, mz = ty;
      for (const c of held) { const d = DIRECTION[actions[c]]; if (d) { mx += d[0]; mz += d[1]; } }
      for (const pad of navigator.getGamepads?.() ?? []) {
        if (!pad?.connected) continue;
        const [lx = 0, ly = 0, rx = 0, ry = 0] = pad.axes;
        if (Math.hypot(lx, ly) > 0.25) { mx += lx; mz += ly; }
        if (Math.hypot(rx, ry) > 0.3) { ax = rx; az = ry; ad = Math.min(1, Math.hypot(rx, ry)) * 9; }
        padThrow = !!pad.buttons[7]?.pressed;
        if (padThrow && Math.hypot(rx, ry) <= 0.3) ax = az = ad = 0;
        const pl = !!(pad.buttons[6]?.pressed || pad.buttons[2]?.pressed);
        if (pl && !padPull && isPlaying()) pullQueued = true;
        padPull = pl;
        const d = !!(pad.buttons[0]?.pressed || pad.buttons[5]?.pressed);
        if (d && !padDash && isPlaying()) dashQueued = true;
        padDash = d;
        const p = !!pad.buttons[9]?.pressed;
        if (p && !padPause) onPause();
        padPause = p;
        break;
      }
      out.mx = Math.max(-1, Math.min(1, mx));
      out.mz = Math.max(-1, Math.min(1, mz));
      out.ax = ax; out.az = az; out.ad = ad;
      out.throw = throwHeld || throwKey || touchThrow || padThrow;
      out.pull = pullQueued;
      out.hold = pullHeld || pullKey || touchPull || padPull;
      out.dash = dashQueued;
      return out;
    },
    consumeEdges() { dashQueued = pullQueued = false; out.dash = out.pull = false; },
    showTouch(on) {
      const show = on && touchDevice;
      layer.style.display = show ? 'block' : 'none';
      if (!on) { endTouch(); dashQueued = pullQueued = throwHeld = throwKey = touchThrow = pullHeld = pullKey = touchPull = false; }
    },
  };
}
