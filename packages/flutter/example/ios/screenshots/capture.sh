#!/usr/bin/env bash
# Runs the gallery on the newest iPhone simulator and saves its screens. Usage, from example/: ios/screenshots/capture.sh <dir>
set -euo pipefail

mkdir -p "$1"
dir=$(cd "$1" && pwd)
rm -f "$dir"/*.ready "$dir"/*.png
bundle_id=org.islamicons.example

flutter build ios --simulator --debug --target ios/screenshots/gallery.dart --dart-define "SCREENSHOTS_DIR=$dir"

phone=$(xcrun simctl list devices available --json | jq -er '
  [.devices | to_entries[]
    | (.key | capture("SimRuntime\\.iOS-(?<major>[0-9]+)-(?<minor>[0-9]+)")) as $os
    | .value[] | select(.name | startswith("iPhone"))
    | {udid, name, os: [($os.major | tonumber), ($os.minor | tonumber)]}]
  | max_by(.os) // empty | "\(.udid) \(.name), iOS \(.os | join("."))"') || {
  echo "No iPhone simulator is installed here" >&2
  exit 1
}
udid=${phone%% *}
echo "Simulator: ${phone#* }"

xcrun simctl bootstatus "$udid" -b
xcrun simctl install "$udid" build/ios/iphonesimulator/Runner.app
xcrun simctl launch "$udid" "$bundle_id"

for screen in stroke-1.5 stroke-1 stroke-2.5 dark sizes sizes-end; do
  waited=0
  until [ -e "$dir/$screen.ready" ]; do
    if [ "$waited" -ge 180 ]; then
      echo "The gallery did not reach the screen '$screen'" >&2
      xcrun simctl spawn "$udid" log show --last 5m --style compact --predicate 'process == "Runner"' | tail -n 80 >&2 || true
      exit 1
    fi
    sleep 1
    waited=$((waited + 1))
  done
  # The frame reaches the display shortly after Flutter has settled.
  sleep 1
  xcrun simctl io "$udid" screenshot --type=png "$dir/$screen.tmp"
  mv "$dir/$screen.tmp" "$dir/$screen.png"
done
