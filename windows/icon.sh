#!/bin/bash
# Draws windows/icon.ico from the Mac icon's drawing. Needs a Mac; run it again only when macos/icon.swift changes.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
swiftc -swift-version 5 macos/icon.swift -o "$tmp/icon" -framework Cocoa
"$tmp/icon" "$tmp/full.png"
# Mac icons keep a wide empty margin; Windows ones fill their square.
sips -c 852 852 "$tmp/full.png" --out "$tmp/tile.png" >/dev/null
sizes=(16 20 24 32 40 48 64 128 256)
for s in "${sizes[@]}"; do sips -z "$s" "$s" "$tmp/tile.png" --out "$tmp/$s.png" >/dev/null; done
node -e '
const fs = require("fs"), [dir, out, ...sizes] = process.argv.slice(1), pics = sizes.map((s) => fs.readFileSync(`${dir}/${s}.png`));
const head = Buffer.alloc(6 + 16 * pics.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(pics.length, 4);
let at = head.length;
pics.forEach((p, i) => { const o = 6 + 16 * i, s = +sizes[i] % 256; head[o] = head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(p.length, o + 8); head.writeUInt32LE(at, o + 12); at += p.length; });
fs.writeFileSync(out, Buffer.concat([head, ...pics]));' "$tmp" windows/icon.ico "${sizes[@]}"
[ -n "${ICON_PREVIEW:-}" ] && cp "$tmp/256.png" "$ICON_PREVIEW" || true
echo "Drew windows/icon.ico"
