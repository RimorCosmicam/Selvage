// Compiled only into the test copy (macos/test.sh): drives the page, then prints one JSON line and quits.
import Cocoa
import WebKit

// Runs before the page: notes how long the scene takes to appear and any long stalls while loading.
let selfTestProbe = """
window.__t = { stalls: [] }; { let l = performance.now(); const f = (n) => { const g = performance.now() - l; if (g > 100) __t.stalls.push([Math.round(l), Math.round(g)]); l = performance.now();
  if (l < 15000) requestAnimationFrame(f); }; requestAnimationFrame(f); }
"""

func runSelfTest(_ web: WKWebView, shots: String) {
    let js = """
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const before = localStorage.getItem('selftest');
    localStorage.setItem('selftest', String(Number(before ?? 0) + 1));
    const still = await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const src = document.getElementById('game'), c = document.createElement('canvas'); c.width = 1280; c.height = Math.round(1280 * src.height / src.width);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); r(c.toDataURL('image/jpeg', 0.82)); })));
    const errors = []; addEventListener('error', (e) => errors.push(e.message));
    await wait(1500);
    const begin = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Begin');
    begin?.click();
    await wait(4500);
    const key = (t, code) => dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }));
    key('keydown', 'KeyW'); await wait(700); key('keyup', 'KeyW');
    const gaps = await new Promise((r) => { const g = []; let l = performance.now();
      const f = (n) => { g.push(n - l); l = n; g.length < 120 ? requestAnimationFrame(f) : r(g.sort((a, b) => a - b)); }; requestAnimationFrame(f); });
    const audio = typeof AudioContext;
    return JSON.stringify({ origin: location.origin, savedBefore: before, began: !!begin, medianMs: +gaps[60].toFixed(1), p95Ms: +gaps[114].toFixed(1),
      visible: document.visibilityState, audio, stalls: __t.stalls, ready: window.__sceneReady ?? null, still, webgl2: !!document.createElement('canvas').getContext('webgl2'), errors });
    """
    func shot(_ name: String, _ done: @escaping () -> Void) {
        web.takeSnapshot(with: nil) { image, _ in
            if let t = image?.tiffRepresentation, let png = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) {
                try? png.write(to: URL(fileURLWithPath: "\(shots)/\(name).png"))
            }
            done()
        }
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + 6) {
        shot("mac-menu") {
            web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { result in
                switch result { case .success(let v):
                    var o = (try? JSONSerialization.jsonObject(with: Data((v as? String ?? "{}").utf8)) as? [String: Any]) ?? [:]
                    if let s = o.removeValue(forKey: "still") as? String, let d = Data(base64Encoded: String(s.split(separator: ",").last ?? "")) { try? d.write(to: URL(fileURLWithPath: "\(shots)/mac-still.jpg")) }
                    print(String(data: try! JSONSerialization.data(withJSONObject: o, options: .sortedKeys), encoding: .utf8)!); case .failure(let e): print("FAILED \(e)") }
                shot("mac-game") { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { NSApp.terminate(nil) } }
            }
        }
    }
}
