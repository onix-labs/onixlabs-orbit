#!/usr/bin/env bash
# Fails unless a packaged Orbit starts, opens a window and stays up. Signing can't show that: a missing
# entitlement or a wrong fuse passes every signature check and then crashes at launch. Opens the app on
# this screen, with an empty profile of its own; meant for GitHub's Macs. It sees that the window's
# process runs, not what the window shows, and only on this kind of Mac.
#
#   scripts/smoke-mac-app.sh <Orbit.app>
set -euo pipefail

app="$1"
work="$(mktemp -d "${TMPDIR:-/tmp}/orbit-smoke.XXXXXX")"
log="$work/output.log"

"$app/Contents/MacOS/Orbit" "--user-data-dir=$work/profile" >"$log" 2>&1 &
pid=$!
stop() {
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
}
trap stop EXIT

fail() {
  echo "::error::$1"
  cat "$log"
  exit 1
}

opened=no
for _ in $(seq 60); do
  kill -0 "$pid" 2>/dev/null || fail 'Orbit stopped as it started.'
  if pgrep -P "$pid" -f 'Orbit Helper \(Renderer\)' >/dev/null; then
    opened=yes
    break
  fi
  sleep 1
done
[ "$opened" = yes ] || fail 'Orbit started, but opened no window within a minute.'

# Long enough for a crash that follows the window.
sleep 10
kill -0 "$pid" 2>/dev/null || fail 'Orbit stopped soon after it started.'
pgrep -P "$pid" -f 'Orbit Helper \(Renderer\)' >/dev/null || fail "Orbit's window stopped soon after it started."
echo 'Orbit started, opened its window and stayed up.'
