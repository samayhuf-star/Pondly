#!/bin/bash
# Usage: ci/repro/run.sh <app-path>. Taps the three quick-add buttons from 0 ml on a Release simulator build and
# keeps screenshots, a video, the simulator log for Pondly and any crash reports.
set -uo pipefail
APP="$1"; ROOT="$GITHUB_WORKSPACE"; OUTD="$ROOT/repro-out"; mkdir -p "$OUTD"
export PATH="$HOME/.maestro/bin:$PATH"
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys;r=[x for x in json.load(sys.stdin)['runtimes'] if x['platform']=='iOS' and x['isAvailable']];print(sorted(r,key=lambda x:[int(p) for p in x['version'].split('.')])[-1]['identifier'])")
echo "runtime $RT" | tee "$OUTD/runtime.txt"
pick() { for n in "$@"; do id=$(xcrun simctl list devicetypes -j | python3 -c "import json,sys;n=sys.argv[1];t=[x['identifier'] for x in json.load(sys.stdin)['devicetypes'] if x['name']==n];print(t[0] if t else '')" "$n"); [ -n "$id" ] && { echo "$n|$id"; return; }; done; }
want() { case "$1" in
  se) pick 'iPhone SE (3rd generation)' 'iPhone SE (2nd generation)';;
  promax) pick 'iPhone 17 Pro Max' 'iPhone 16 Pro Max' 'iPhone 15 Pro Max';;
esac; }
RC=0
for key in promax se; do
  IFS='|' read -r NAME TYPE <<< "$(want $key)"
  echo "=== $key -> $NAME"; [ -z "${TYPE:-}" ] && { echo "NO DEVICE TYPE for $key" | tee -a "$OUTD/errors.txt"; RC=1; continue; }
  UDID=$(xcrun simctl create "pondly-$key" "$TYPE" "$RT") || { echo "create failed $key" | tee -a "$OUTD/errors.txt"; RC=1; continue; }
  mkdir -p "$OUTD/$key"; echo "$key $NAME $UDID" >> "$OUTD/devices.txt"
  xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b
  xcrun simctl install "$UDID" "$APP"
  xcrun simctl spawn "$UDID" log stream --level debug --predicate 'process == "Pondly" OR eventMessage CONTAINS "Pondly"' > "$OUTD/$key/pondly-device.log" 2>&1 &
  LOGPID=$!
  for flow in flow flow-fresh-per-button; do
    ( cd "$OUTD/$key" && maestro --device "$UDID" test --debug-output "$OUTD/$key/debug-$flow" --flatten-debug-output "$ROOT/ci/repro/$flow.yaml" ) > "$OUTD/$key/maestro-$flow.log" 2>&1 \
      && echo "$key $flow PASS" | tee -a "$OUTD/result.txt" || { echo "$key $flow FAIL" | tee -a "$OUTD/result.txt"; RC=1; }
  done
  xcrun simctl io "$UDID" screenshot "$OUTD/$key/final-simctl.png" || true
  kill $LOGPID 2>/dev/null || true
  # Crash reports the simulator wrote on the Mac
  mkdir -p "$OUTD/$key/crash-reports"; cp ~/Library/Logs/DiagnosticReports/Pondly* "$OUTD/$key/crash-reports/" 2>/dev/null || true
  ls "$OUTD/$key/crash-reports" | sed "s|^|$key crash report: |" | tee -a "$OUTD/result.txt"
  xcrun simctl shutdown "$UDID" || true
done
exit 0
