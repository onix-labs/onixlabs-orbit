#!/usr/bin/env bash
# Fails unless every disk image and zip in a folder holds one Orbit that a Mac will open without a
# warning: signed by ONIXLabs' team, intact, and notarised with the ticket stapled (so it opens
# offline), with Electron's fuses set. electron-builder skips notarisation with only a warning, so its own success says nothing.
#
#   scripts/verify-mac-release.sh [folder]     (default: release)
#
# Every command in `check` carries its own `|| return 1`: a function called on the left of `||` runs
# with `set -e` off, so without them a failure inside it would be ignored.
set -euo pipefail
shopt -s nullglob

team_id=66F8GTCBT9
folder="${1:-release}"

# Gatekeeper's own verdict only counts when it is on: a runner may switch it off, and then `spctl`
# accepts anything. The stapled ticket is the proof either way.
gatekeeper=off
if spctl --status 2>&1 | grep -q 'assessments enabled'; then gatekeeper=on; fi
echo "Gatekeeper here: $gatekeeper"

# The fuses electron-builder.yml sets, read back from the app itself. A universal app holds a set for
# each kind of Mac, and `electron-fuses read` shows only the first, so this reads them all. One digit a
# fuse, in Electron's order: run as Node, cookie encryption (not set), NODE_OPTIONS, --inspect, asar
# integrity, only load from asar, V8 snapshot (not set), file protocol privileges.
fuses_set() {
  local binary="$1/Contents/Frameworks/Electron Framework.framework/Versions/A/Electron Framework" archs
  archs="$(lipo -archs "$binary")" || return 1
  node -e '
    const [binary, ...archs] = process.argv.slice(1);
    const bytes = require("node:fs").readFileSync(binary);
    const marker = Buffer.from("dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX");
    const sets = [];
    for (let at = bytes.indexOf(marker); at >= 0; at = bytes.indexOf(marker, at + marker.length)) {
      // After the marker: a version byte, then how many fuses follow.
      const start = at + marker.length + 2;
      sets.push(bytes.toString("latin1", start, start + bytes[start - 1]));
    }
    console.log(`fuses for ${archs.join(", ")}: ${sets.join(" ")}`);
    process.exit(sets.length === archs.length && sets.every((set) => /^0.0011.0/.test(set)) ? 0 : 1);
  ' "$binary" $archs || { echo "::error::$1 does not have the fuses electron-builder.yml sets."; return 1; }
}

signed_by_onixlabs() {
  local file="$1" details
  details="$(codesign --display --verbose=2 "$file" 2>&1)" || { echo "$details"; return 1; }
  if [[ "$details" != *"TeamIdentifier=$team_id"* ]]; then
    echo "::error::$file is not signed by team $team_id."
    return 1
  fi
  if [[ "$details" != *"(runtime)"* ]]; then
    echo "::error::$file is signed without the hardened runtime."
    return 1
  fi
}

check() {
  local app="$1" helper="$1/Contents/Resources/native/orbit-location" verdict
  echo "checking $app"
  fuses_set "$app" || return 1
  codesign --verify --deep --strict --verbose=2 "$app" || return 1
  signed_by_onixlabs "$app" || return 1
  # Packaging leaves the location helper out, quietly, where Swift is missing.
  if [ ! -x "$helper" ]; then
    echo "::error::$app has no location helper."
    return 1
  fi
  signed_by_onixlabs "$helper" || return 1
  # Shipping Orbit means shipping the licences of what it is built on.
  local licences="$app/Contents/Resources/licences"
  if ! grep -q '^zod ' "$licences/THIRD-PARTY-NOTICES.txt" ||
    ! grep -q '^Package: @angular/core' "$licences/THIRD-PARTY-NOTICES.txt" ||
    [ ! -s "$licences/LICENSE.txt" ] || [ ! -s "$licences/LICENSES.chromium.html" ]; then
    echo "::error::$app lacks some of the licences it must carry."
    return 1
  fi
  xcrun stapler validate "$app" || return 1
  verdict="$(spctl --assess --type execute --verbose=2 "$app" 2>&1)" || { echo "$verdict"; return 1; }
  echo "$verdict"
  if [ "$gatekeeper" = on ] && [[ "$verdict" != *"source=Notarized Developer ID"* ]]; then
    echo "::error::Gatekeeper did not accept $app as notarised."
    return 1
  fi
}

one_app() {
  local apps=("$1"/*.app)
  if [ "${#apps[@]}" -ne 1 ]; then
    echo "::error::$2 holds ${#apps[@]} apps, not 1."
    return 1
  fi
  check "${apps[0]}"
}

dmgs=("$folder"/*.dmg)
zips=("$folder"/*.zip)
if [ "${#dmgs[@]}" -eq 0 ] || [ "${#zips[@]}" -eq 0 ]; then
  echo "::error::Expected a disk image and a zip in $folder; found ${#dmgs[@]} and ${#zips[@]}."
  exit 1
fi

status=0
for dmg in "${dmgs[@]}"; do
  hdiutil verify -quiet "$dmg"
  mount="$(mktemp -d "${TMPDIR:-/tmp}/orbit-image.XXXXXX")"
  hdiutil attach "$dmg" -readonly -nobrowse -noverify -mountpoint "$mount" >/dev/null
  one_app "$mount" "$dmg" || status=1
  # Something on the Mac, such as Spotlight, may still be reading it.
  hdiutil detach "$mount" >/dev/null || hdiutil detach "$mount" -force >/dev/null
done
for zip in "${zips[@]}"; do
  unpacked="$(mktemp -d "${TMPDIR:-/tmp}/orbit-zip.XXXXXX")"
  ditto -x -k "$zip" "$unpacked"
  one_app "$unpacked" "$zip" || status=1
  rm -rf "$unpacked"
done
exit "$status"
