// Draws the app icon: a storybook lying open, one page by night and one at sundown, and a house standing up out of it
// with its door lit. Usage: icon <out.png>
import Cocoa

let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 1024, pixelsHigh: 1024, bitsPerSample: 8, samplesPerPixel: 4,
                           hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let c = NSGraphicsContext.current!.cgContext
func rgb(_ h: Int, _ a: CGFloat = 1) -> NSColor {
    NSColor(red: CGFloat(h >> 16 & 255) / 255, green: CGFloat(h >> 8 & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: a)
}
func at(_ x: CGFloat, _ y: CGFloat) -> NSPoint { NSPoint(x: x, y: y) }
func shadow(_ blur: CGFloat, _ y: CGFloat, _ a: CGFloat) { c.setShadow(offset: CGSize(width: 0, height: y), blur: blur, color: rgb(0x1a0f2c, a).cgColor) }
func disc(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> NSBezierPath { NSBezierPath(ovalIn: NSRect(x: x - r, y: y - r, width: r * 2, height: r * 2)) }
func poly(_ p: [NSPoint]) -> NSBezierPath { let b = NSBezierPath(); b.move(to: p[0]); p.dropFirst().forEach { b.line(to: $0) }; b.close(); return b }
func within(_ p: NSBezierPath, _ draw: () -> Void) { c.saveGState(); p.addClip(); draw(); c.restoreGState() }
func lifted(_ p: NSBezierPath, _ h: Int, _ blur: CGFloat = 20, _ y: CGFloat = -10, _ a: CGFloat = 0.5) { c.saveGState(); shadow(blur, y, a); rgb(h).setFill(); p.fill(); c.restoreGState() }
func glow(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ h: Int, _ a: CGFloat) {
    NSGradient(colors: [rgb(h, a), rgb(h, a * 0.35), rgb(h, 0)], atLocations: [0, 0.45, 1], colorSpace: .deviceRGB)!.draw(fromCenter: at(x, y), radius: 0, toCenter: at(x, y), radius: r, options: [])
}

let tile = NSBezierPath(roundedRect: NSRect(x: 100, y: 100, width: 824, height: 824), xRadius: 186, yRadius: 186)
lifted(tile, 0x2b2a5c, 28, -12, 0.45)
tile.addClip()

// The sky
NSGradient(colors: [rgb(0x2a1c4c), rgb(0x5c2f68), rgb(0xf08a68), rgb(0xe4708a), rgb(0x744a9c), rgb(0x2c3478), rgb(0x1c2358)], atLocations: [0, 0.12, 0.3, 0.4, 0.56, 0.8, 1], colorSpace: .deviceRGB)!
    .draw(in: NSRect(x: 100, y: 100, width: 824, height: 824), angle: 90)
for (x, y, r) in [(212, 742, 9), (300, 838, 6), (178, 600, 6), (806, 790, 10), (716, 862, 6), (858, 646, 6)] as [(CGFloat, CGFloat, CGFloat)] {
    glow(x, y, r * 4, 0xfff0c8, 0.5)
    let s = NSBezierPath()
    for i in 0..<8 { let a = CGFloat(i) * .pi / 4, k = i % 2 == 0 ? r * 1.9 : r * 0.7; let p = at(x + sin(a) * k, y + cos(a) * k); i == 0 ? s.move(to: p) : s.line(to: p) }
    s.close(); rgb(0xfff4d8).setFill(); s.fill()
}

// The moon
glow(512, 610, 420, 0xffe6b0, 0.75)
NSGradient(colors: [rgb(0xfff9e4), rgb(0xffe3a0)])!.draw(in: disc(512, 610, 238), angle: -70)
rgb(0xeec684, 0.45).setFill()
for (x, y, r) in [(366, 660, 30), (404, 736, 18), (650, 712, 34), (690, 610, 18), (344, 574, 16)] as [(CGFloat, CGFloat, CGFloat)] { disc(x, y, r).fill() }

// The book. `side` is -1 for the left page and 1 for the right.
func page(_ side: CGFloat, _ drop: CGFloat, _ wide: CGFloat) -> NSBezierPath {
    func q(_ x: CGFloat, _ y: CGFloat) -> NSPoint { at(512 + side * x, y - drop) }
    let b = NSBezierPath(); b.move(to: q(0, 384))
    b.curve(to: q(292 + wide, 398), controlPoint1: q(70, 436), controlPoint2: q(190, 424))
    b.line(to: q(352 + wide, 238))
    b.curve(to: q(0, 204), controlPoint1: q(236, 282), controlPoint2: q(84, 286)); b.close(); return b
}
let cover = NSBezierPath(); cover.append(page(-1, 50, 16)); cover.append(page(1, 50, 16)); lifted(cover, 0x7c2440, 40, -16, 0.65)
let edge = NSBezierPath(); edge.append(page(-1, 38, 15)); edge.append(page(1, 38, 15)); rgb(0xb83a52).setFill(); edge.fill()
for (i, h) in [0xc9a878, 0xf3e2bd, 0xd6b888, 0xfff3d6].enumerated() { for side in [-1, 1] as [CGFloat] { rgb(h).setFill(); page(side, 24 - CGFloat(i) * 8, 0).fill() } }
let night = page(-1, 0, 0), dusk = page(1, 0, 0)
NSGradient(colors: [rgb(0x24447c), rgb(0x3f74a4)])!.draw(in: night, angle: 90)
NSGradient(colors: [rgb(0xe59a34), rgb(0xffd06a)])!.draw(in: dusk, angle: 90)
for (p, h) in [(night, 0x8cc4e0), (dusk, 0xfff0b0)] { within(p) { p.lineWidth = 14; rgb(h, 0.55).setStroke(); p.stroke() } }
for (p, side) in [(night, -1), (dusk, 1)] as [(NSBezierPath, CGFloat)] { // the fold
    within(p) { NSGradient(starting: rgb(0x2a1238, 0.6), ending: rgb(0x2a1238, 0))!.draw(from: at(512, 300), to: at(512 + side * 80, 300), options: []) }
}

// The path from the door to whoever is reading
let path = NSBezierPath(); path.move(to: at(474, 372)); path.line(to: at(550, 372))
path.curve(to: at(640, 190), controlPoint1: at(560, 320), controlPoint2: at(640, 300))
path.line(to: at(452, 190)); path.curve(to: at(474, 372), controlPoint1: at(500, 290), controlPoint2: at(478, 320)); path.close()
let both = NSBezierPath(); both.append(night); both.append(dusk)
within(both) { glow(512, 340, 210, 0xffe08a, 0.75); rgb(0xfff2c4).setFill(); path.fill() }

// Trees cut from card
func pine(_ x: CGFloat, _ y: CGFloat, _ s: CGFloat, _ dark: Int, _ light: Int) {
    lifted(NSBezierPath(rect: NSRect(x: x - 9 * s, y: y, width: 18 * s, height: 40 * s)), 0x5a3440, 8, -4)
    for (i, w) in [78, 62, 44].enumerated() as EnumeratedSequence<[CGFloat]> {
        let b = y + (30 + CGFloat(i) * 46) * s, t = poly([at(x - w * s, b), at(x + w * s, b), at(x, b + 92 * s)])
        lifted(t, dark, 10, -5, 0.4); within(t) { rgb(light).setFill(); poly([at(x, b), at(x - w * s, b), at(x, b + 92 * s)]).fill() }
    }
}
pine(262, 372, 1.0, 0x1e4a5c, 0x2f6c78); pine(762, 372, 1.0, 0x3f7a4c, 0x68a85a)

// The house
lifted(NSBezierPath(rect: NSRect(x: 596, y: 640, width: 52, height: 124)), 0x6e3350, 12, -6)
let wall = poly([at(376, 368), at(648, 368), at(648, 590), at(512, 726), at(376, 590)])
lifted(wall, 0x8a4660, 30, -8, 0.6)
NSGradient(colors: [rgb(0xa85468), rgb(0x6a3560)])!.draw(in: wall, angle: 90)
let roof = NSBezierPath(); roof.move(to: at(340, 566)); roof.line(to: at(512, 738)); roof.line(to: at(684, 566))
roof.lineWidth = 54; roof.lineCapStyle = .round; roof.lineJoinStyle = .round
c.saveGState(); shadow(18, -12, 0.55); rgb(0x3a2456).setStroke(); roof.stroke(); c.restoreGState()
let rim = NSBezierPath(); rim.move(to: at(338, 582)); rim.line(to: at(512, 756)); rim.line(to: at(686, 582))
rim.lineWidth = 12; rim.lineCapStyle = .round; rim.lineJoinStyle = .round; rgb(0x7a5a9c).setStroke(); rim.stroke()

func lit(_ p: NSBezierPath, _ frame: CGFloat) { p.lineWidth = frame; rgb(0x3a2040).setStroke(); p.stroke(); NSGradient(colors: [rgb(0xffb43c), rgb(0xfff6c0)])!.draw(in: p, angle: 90) }
glow(512, 612, 110, 0xffd46a, 0.6); glow(512, 440, 200, 0xffd46a, 0.65)
lit(disc(512, 618, 36), 20)
let door = NSBezierPath(); door.move(to: at(456, 368)); door.line(to: at(456, 478))
door.appendArc(withCenter: at(512, 478), radius: 56, startAngle: 180, endAngle: 0, clockwise: true); door.line(to: at(568, 368)); door.close()
lit(door, 22)
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
