// Window and full screen, in the Mac and Windows apps (through their message handlers) or a browser (Fullscreen API).
const SIZES = ['1280x800', '1440x900', '1600x1000', '1920x1200'];

export function createDisplay() {
  const bridge = window.webkit?.messageHandlers?.selvage ?? window.selvageApp ?? null;
  const listeners = new Set();
  let full = false;

  const changed = (now) => {
    if (now === full) return;
    full = now;
    for (const fn of listeners) fn(full);
  };
  // The app calls this whenever its window enters or leaves full screen, however that happened.
  window.__selvageDisplay = ({ full: now }) => changed(!!now);
  document.addEventListener('fullscreenchange', () => { if (!bridge) changed(!!document.fullscreenElement); });

  return {
    native: !!bridge,
    sizes: () => SIZES.filter((s) => { const [w, h] = s.split('x').map(Number); return w <= screen.availWidth && h <= screen.availHeight; }),
    isFull: () => full,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setFull(on) {
      if (bridge) bridge.postMessage({ full: on });
      // Browsers only allow this straight after a click; a refusal at start-up is expected.
      else if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
    quit() { bridge?.postMessage({ quit: true }); },
    setSize(size) {
      const [w, h] = String(size).split('x').map(Number);
      if (bridge && w && h) bridge.postMessage({ width: w, height: h });
    },
  };
}
