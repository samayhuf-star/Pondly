#!/bin/bash
# Usage: ci/sim/run.sh <app-path>. Walks the app on iPhone SE, a Pro Max and a 6.5" device.
set -uo pipefail
APP="$1"; ROOT="$GITHUB_WORKSPACE"; OUTD="$ROOT/sim-out"; mkdir -p "$OUTD"
export PATH="$HOME/.maestro/bin:$PATH"
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys;r=[x for x in json.load(sys.stdin)['runtimes'] if x['platform']=='iOS' and x['isAvailable']];print(sorted(r,key=lambda x:[int(p) for p in x['version'].split('.')])[-1]['identifier'])")
echo "runtime $RT"; xcrun simctl list devicetypes | grep -i iphone > "$OUTD/devicetypes.txt"; cat "$OUTD/devicetypes.txt"
pick() { for n in "$@"; do id=$(xcrun simctl list devicetypes -j | python3 -c "import json,sys;n=sys.argv[1];t=[x['identifier'] for x in json.load(sys.stdin)['devicetypes'] if x['name']==n];print(t[0] if t else '')" "$n"); [ -n "$id" ] && { echo "$n|$id"; return; }; done; }
want() { case "$1" in
  se) pick 'iPhone SE (3rd generation)' 'iPhone SE (2nd generation)';;
  promax) pick 'iPhone 17 Pro Max' 'iPhone 16 Pro Max' 'iPhone 15 Pro Max';;
  s65) pick 'iPhone 11 Pro Max' 'iPhone Xs Max' 'iPhone 14 Plus' 'iPhone 15 Plus';;
esac; }
RC=0
for key in se promax s65; do
  IFS='|' read -r NAME TYPE <<< "$(want $key)"
  echo "=== $key -> $NAME"; [ -z "${TYPE:-}" ] && { echo "NO DEVICE TYPE for $key" | tee -a "$OUTD/errors.txt"; RC=1; continue; }
  UDID=$(xcrun simctl create "pondly-$key" "$TYPE" "$RT") || { echo "create failed $key" | tee -a "$OUTD/errors.txt"; RC=1; continue; }
  echo "$key $NAME $UDID" >> "$OUTD/devices.txt"
  xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b
  xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
  xcrun simctl install "$UDID" "$APP"
  mkdir -p "$OUTD/$key"
  # Maestro only allows takeScreenshot inside the flow's working directory (no absolute paths).
  ( cd "$OUTD/$key" && maestro --device "$UDID" test --debug-output "$OUTD/$key/debug" --flatten-debug-output "$ROOT/ci/sim/flow.yaml" ) > "$OUTD/$key/maestro.log" 2>&1 || { echo "maestro failed for $key" | tee -a "$OUTD/errors.txt"; RC=1; }
  xcrun simctl io "$UDID" screenshot "$OUTD/$key/final-simctl.png" || true
  find "$OUTD/$key" -name '*.png' -o -name '*.jpg' | sed "s|^|$key: |" >> "$OUTD/png-list.txt"
  xcrun simctl shutdown "$UDID" || true
done
for f in "$OUTD"/*/*.png; do echo "$(basename "$f") $(python3 -c "import struct,sys;d=open(sys.argv[1],'rb').read(32);print(struct.unpack('>II',d[16:24]))" "$f")"; done > "$OUTD/sizes.txt"
exit 0
