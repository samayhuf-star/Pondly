#!/usr/bin/env bash
# Pondly sim-qa (test-only): screenshot every onboarding screen, the paywall if it appears,
# then the main tabs. Used by AI-Samay/sim-qa-runner. No EAS, signing, or ASC writes.
set -uo pipefail
: "${UDID:?}" "${BUNDLE_ID:?}" "${DERIVED_DATA:?}" "${OUT:?}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
mkdir -p "$OUT/maestro"
RES="$OUT/results.txt"; : > "$RES"; touch "$OUT/.start"
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b

APP="$(find "$DERIVED_DATA/Build/Products" -maxdepth 3 -path '*iphonesimulator/*.app' ! -name '*-Runner.app' ! -name '*Tests*.app' | head -n1)"
[ -n "$APP" ] || { echo "FAIL no .app" | tee -a "$RES"; exit 1; }
echo "app: $APP" | tee -a "$RES"
xcrun simctl install "$UDID" "$APP"

if ! command -v maestro >/dev/null 2>&1; then
  curl -Ls "https://get.maestro.mobile.dev" | bash
  export PATH="$HOME/.maestro/bin:$PATH"
fi

shot() { xcrun simctl io "$UDID" screenshot "$OUT/$1.png" >/dev/null && echo "screenshot $1" | tee -a "$RES"; }

step() {
  local name="$1" f="$OUT/maestro/$1.yaml"
  { echo "appId: $BUNDLE_ID"; echo "---"; cat; } > "$f"
  if maestro test --debug-output "$OUT/maestro/$name" "$f" > "$OUT/maestro/$name.log" 2>&1; then
    echo "PASS $name" | tee -a "$RES"
  else
    echo "FAIL $name" | tee -a "$RES"; tail -n 20 "$OUT/maestro/$name.log" || true
  fi
  sleep 1
}

step 00_launch <<'Y'
- launchApp:
    clearState: true
- extendedWaitUntil:
    visible: "Meet Pip"
    timeout: 90000
Y
sleep 1; shot 01-onboarding-1

step 01_sip <<'Y'
- tapOn: "Sip 250 ml"
- extendedWaitUntil:
    visible: "Nice. Pip says thanks."
    timeout: 15000
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "Most of us drink too little"
    timeout: 15000
Y
sleep 1; shot 02-onboarding-2

step 02_continue <<'Y'
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "What would you like from water?"
    timeout: 15000
Y
sleep 1; shot 03-onboarding-3

step 03_reasons <<'Y'
- tapOn: "More energy"
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "Your weight"
    timeout: 15000
Y
sleep 1; shot 04-onboarding-4

step 04_weight <<'Y'
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "How active are you?"
    timeout: 15000
Y
sleep 1; shot 05-onboarding-5

step 05_activity <<'Y'
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "Your day"
    timeout: 15000
Y
sleep 1; shot 06-onboarding-6

step 06_day <<'Y'
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "Hot day"
    timeout: 15000
Y
sleep 1; shot 07-onboarding-7

step 07_forecast <<'Y'
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "Collect Pips"
    timeout: 15000
Y
sleep 1; shot 08-onboarding-8

step 08_pips <<'Y'
- tapOn: "Continue"
- extendedWaitUntil:
    visible: "Your plan is ready"
    timeout: 15000
Y
sleep 1; shot 09-onboarding-9

# "Not now" avoids the iOS notification permission sheet.
step 09_plan <<'Y'
- tapOn: "Not now"
- extendedWaitUntil:
    visible: "Try Pondly Pro free"
    timeout: 20000
Y
sleep 1; shot 10-onboarding-10

# RevenueCat paywall only appears when EXPO_PUBLIC_RC_IOS_KEY was present at bundle time.
# If the key is missing, "See Pro options" just finishes onboarding and lands on Today.
step 10_paywall <<'Y'
- tapOn: "See Pro options"
- waitForAnimationToEnd
Y
sleep 4
shot paywall
if [ -f "$OUT/paywall.png" ]; then
  echo "INFO paywall screenshot written (may be Today if RevenueCat was not configured in this build)" | tee -a "$RES"
fi

# Main screens (if still on paywall, try to close it first).
step 11_leave_paywall <<'Y'
- runFlow:
    when:
      visible: "Maybe later"
    commands:
      - tapOn: "Maybe later"
- runFlow:
    when:
      visible: "Close"
    commands:
      - tapOn: "Close"
- runFlow:
    when:
      visible: "Restore"
    commands:
      - tapOn:
          text: "Close"
          optional: true
- extendedWaitUntil:
    visible: "Today"
    timeout: 20000
Y
sleep 1; shot main-home

step 12_forecast <<'Y'
- tapOn: "Forecast"
- waitForAnimationToEnd
Y
sleep 1; shot main-forecast

step 13_circles <<'Y'
- tapOn: "Circles"
- waitForAnimationToEnd
Y
sleep 1; shot main-circles

step 14_pips <<'Y'
- tapOn: "Pips"
- waitForAnimationToEnd
Y
sleep 1; shot main-pips

step 15_settings <<'Y'
- tapOn: "Today"
- waitForAnimationToEnd
- tapOn: "Settings"
- waitForAnimationToEnd
Y
sleep 1; shot main-settings

{ echo "## Pondly sim-qa"; echo; echo '```'; cat "$RES"; echo '```'; } > "$OUT/summary.md"
# Launch failure is the only hard stop; later steps still leave screenshots.
grep -q "^FAIL 00_launch" "$RES" && exit 1
exit 0
