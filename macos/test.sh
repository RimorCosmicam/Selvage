#!/bin/bash
# Runs a test copy of the built app twice: page loads, a run starts, frames flow, and storage survives a relaunch.
set -euo pipefail
cd "$(dirname "$0")/.."
shots=${1:-$(mktemp -d)}; tmp=$(mktemp -d); 
register=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister
trap '"$register" -u "$tmp/SelvageTest.app" 2>/dev/null || true; rm -rf "$tmp"' EXIT
app="$tmp/SelvageTest.app"; ditto "${OUT:-build/mac}/Selvage.app" "$app"
swiftc -O -swift-version 5 -D SELFTEST macos/main.swift macos/selftest.swift -o "$app/Contents/MacOS/Selvage" -framework Cocoa -framework WebKit
/usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier game.selvage.mac.test' "$app/Contents/Info.plist"
codesign --force --sign - "$app" 2>/dev/null
for run in 1 2; do SHOTS="$shots" "$app/Contents/MacOS/Selvage" 2>/dev/null; done
echo "Pictures in $shots"
