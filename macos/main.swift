// Native macOS shell: serves the bundled game and its music to a WKWebView from a private
// URL scheme, which gives it a stable origin so saved progress persists.
import Cocoa
import WebKit

let scheme = "selvage"

final class GameFiles: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        // The page itself, or one of the recordings beside it.
        guard let url = task.request.url, let root = Bundle.main.resourceURL else { return }
        let name = url.path == "/" ? "index.html" : String(url.path.dropFirst())
        let isMusic = name.hasPrefix("music/") && name.hasSuffix(".mp3") && !name.contains("..")
        guard name == "index.html" || isMusic, let data = try? Data(contentsOf: root.appendingPathComponent(name)) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let headers = ["Content-Type": isMusic ? "audio/mpeg" : "text/html; charset=utf-8", "Content-Length": String(data.count)]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

// Keys the page leaves unhandled would otherwise beep, and Escape would leave full screen instead of pausing.
final class GameWindow: NSWindow {
    override func noResponder(for eventSelector: Selector) {}
    override func cancelOperation(_ sender: Any?) {}
}

final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: GameWindow!
    var web: WKWebView!

    func applicationDidFinishLaunching(_ note: Notification) {
        buildMenu()
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(GameFiles(), forURLScheme: scheme)
        config.userContentController.add(self, name: "selvage")
        config.mediaTypesRequiringUserActionForPlayback = []

        #if SELFTEST
        config.userContentController.addUserScript(WKUserScript(source: selfTestProbe, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #endif

        window = GameWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 800),
                            styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Selvage"
        window.minSize = NSSize(width: 900, height: 600)
        window.backgroundColor = NSColor(red: 0.165, green: 0.125, blue: 0.188, alpha: 1)
        window.titlebarAppearsTransparent = true
        window.appearance = NSAppearance(named: .darkAqua)
        window.collectionBehavior = [.fullScreenPrimary]
        window.center()
        window.delegate = self
        window.setFrameAutosaveName("Selvage")

        web = WKWebView(frame: window.contentView!.bounds, configuration: config)
        web.autoresizingMask = [.width, .height]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.underPageBackgroundColor = window.backgroundColor
        window.contentView!.addSubview(web)
        web.load(URLRequest(url: URL(string: "\(scheme)://game/")!))
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        NSApp.activate(ignoringOtherApps: true)
        #if SELFTEST
        runSelfTest(web, shots: ProcessInfo.processInfo.environment["SHOTS"] ?? NSTemporaryDirectory())
        #endif
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    // From the game: { quit: true }, { full: Bool }, or { width, height } in points of game area.
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        if body["quit"] as? Bool == true { NSApp.terminate(nil); return }
        let isFull = window.styleMask.contains(.fullScreen)
        if let full = body["full"] as? Bool {
            if full != isFull { window.toggleFullScreen(nil) }
        } else if let w = body["width"] as? Double, let h = body["height"] as? Double, !isFull, let area = (window.screen ?? NSScreen.main)?.visibleFrame {
            var frame = window.frameRect(forContentRect: NSRect(x: 0, y: 0, width: w, height: h))
            frame.size.width = min(frame.width, area.width)
            frame.size.height = min(frame.height, area.height)
            frame.origin = NSPoint(x: area.midX - frame.width / 2, y: area.midY - frame.height / 2)
            window.setFrame(frame, display: true, animate: true)
        }
    }
    func tellPage(full: Bool) { web.evaluateJavaScript("window.__selvageDisplay?.({ full: \(full) })", completionHandler: nil) }
    func windowDidEnterFullScreen(_ note: Notification) { tellPage(full: true) }
    func windowDidExitFullScreen(_ note: Notification) { tellPage(full: false) }

    // The game never leaves its own page.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.scheme == scheme ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    func buildMenu() {
        let bar = NSMenu()
        func add(_ title: String, _ items: [NSMenuItem]) {
            let item = NSMenuItem(), menu = NSMenu(title: title)
            items.forEach(menu.addItem)
            item.submenu = menu
            bar.addItem(item)
        }
        let full = NSMenuItem(title: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        full.keyEquivalentModifierMask = [.command, .control]
        add("Selvage", [
            NSMenuItem(title: "About Selvage", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: ""),
            .separator(),
            NSMenuItem(title: "Hide Selvage", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h"),
            NSMenuItem(title: "Quit Selvage", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"),
        ])
        add("Window", [
            full,
            NSMenuItem(title: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m"),
            NSMenuItem(title: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w"),
        ])
        NSApp.mainMenu = bar
    }
}

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
#if SELFTEST
app.setActivationPolicy(.accessory) // no Dock icon for a copy that is about to be deleted
#else
app.setActivationPolicy(.regular)
#endif
app.run()
