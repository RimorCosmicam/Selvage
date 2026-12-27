#!/bin/bash
# Builds build/mac/Selvage.app (Apple silicon and Intel) and a zip of it. Needs Node and Apple's command line tools.
set -euo pipefail
cd "$(dirname "$0")/.."
out=${OUT:-build/mac}; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
app="$tmp/Selvage.app"; version=$(node -p "require('./package.json').version")

# Independent parts build side by side; wait on each so a failure in any stops the script.
jobs=()
npx vite build --outDir "$tmp/web" --emptyOutDir --logLevel warn & jobs+=($!)
for arch in arm64 x86_64; do
  swiftc -O -swift-version 5 -target "$arch-apple-macos12.0" macos/main.swift -o "$tmp/$arch" -framework Cocoa -framework WebKit & jobs+=($!)
done
(swiftc -swift-version 5 macos/icon.swift -o "$tmp/icon" -framework Cocoa && "$tmp/icon" "$tmp/icon.png") & jobs+=($!)
for job in "${jobs[@]}"; do wait "$job"; done

mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$tmp/icon.iconset"
cp "$tmp/web/index.html" "$app/Contents/Resources/index.html"
cp -R "$tmp/web/music" "$app/Contents/Resources/music"
lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$app/Contents/MacOS/Selvage"

for s in 16 32 128 256 512; do
  sips -z $s $s "$tmp/icon.png" --out "$tmp/icon.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z $((s * 2)) $((s * 2)) "$tmp/icon.png" --out "$tmp/icon.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$tmp/icon.iconset" -o "$app/Contents/Resources/Selvage.icns"

cat > "$app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>game.selvage.mac</string>
  <key>CFBundleName</key><string>Selvage</string>
  <key>CFBundleExecutable</key><string>Selvage</string>
  <key>CFBundleIconFile</key><string>Selvage</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$version</string>
  <key>CFBundleVersion</key><string>$version</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.action-games</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$app"
codesign --verify --strict "$app"

mkdir -p "$out"
# Replacing an app while it runs leaves macOS showing it as broken.
# The program itself, by its exact path: a command that only mentions it does not count. It may take a moment to finish quitting.
bin="$(cd "$out" && pwd -P)/Selvage.app/Contents/MacOS/Selvage"
# Read the whole list first: with pipefail, a grep that stops early makes ps fail, and an open game looks closed.
running() { local all; all=$(ps -axo comm=); grep -Fxq "$bin" <<< "$all"; }
for _ in 1 2 3 4 5 6 7 8 9 10; do running || break; sleep 0.5; done
if running; then echo "Selvage is still open. Quit it (Command-Q), then build again." >&2; exit 1; fi
rm -rf "$out/Selvage.app" "$out/Selvage.zip"
ditto "$app" "$out/Selvage.app"
# Without the extra attributes: unzip tools other than Finder leave them inside the app as files, which breaks its signature.
ditto -c -k --norsrc --noextattr --noqtn --noacl --keepParent "$app" "$out/Selvage.zip"
[ -n "${ICON_PREVIEW:-}" ] && cp "$tmp/icon.png" "$ICON_PREVIEW"
echo "Built $out/Selvage.app ($version)"
