/**
 * Renders Pondly on Expo web and writes App Store screenshot sets.
 * Usage: node scripts/capture-store-screenshots.mjs http://127.0.0.1:8081
 */
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const BASE = process.argv[2] || 'http://127.0.0.1:8081';
const OUT_67 = path.resolve('store/screenshots/ios/6.7');
const OUT_65 = path.resolve('store/screenshots/ios/6.5');
const W67 = 1290, H67 = 2796;
const W65 = 1284, H65 = 2778;

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function demoState(onboarded = true) {
  const key = todayKey();
  const log = {};
  // Seed a happy pond for Today marketing shots.
  log[key] = [
    { t: Date.now() - 3 * 3600_000, ml: 350 },
    { t: Date.now() - 2 * 3600_000, ml: 400 },
    { t: Date.now() - 1 * 3600_000, ml: 500 },
    { t: Date.now() - 20 * 60_000, ml: 450 },
  ];
  for (let i = 1; i <= 6; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    log[k] = [{ t: d.getTime(), ml: 1800 + i * 50 }];
  }
  return {
    onboarded,
    profile: { weightKg: 68, activity: 'moderate', wakeHour: 7, sleepHour: 23 },
    log,
    goals: Object.fromEntries(Object.keys(log).map((k) => [k, 2200])),
    activePip: 'pip',
    bestStreak: 6,
    remindersOn: true,
    circleCode: '',
    circleToken: '',
    displayName: '',
    petName: 'Pip',
    chestsClaimed: [],
    ownedGear: [],
    equippedGear: [],
    bonusXp: 40,
    answers: { climate: 'mild' },
  };
}

const FRAMES = [
  { file: '01-meet-pip', shot: 'onboarding-0', onboarded: false, caption: 'Meet Pip, your hydration buddy' },
  { file: '02-goal', shot: 'onboarding-7', onboarded: false, caption: 'A daily goal sized to you' },
  { file: '03-reminders', shot: 'onboarding-8', onboarded: false, caption: 'Gentle sip reminders' },
  { file: '04-paywall', shot: 'onboarding-paywall', onboarded: false, caption: 'Unlock Pondly Pro' },
  { file: '05-today', shot: 'today', onboarded: true, caption: 'Fill the pond with every sip' },
  { file: '06-history', shot: 'history', onboarded: true, caption: 'See your streak grow' },
  { file: '07-pips', shot: 'pips', onboarded: true, caption: 'Dress up Pip as you go' },
];

async function waitForServer(url, ms = 120_000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await fetch(url);
      if (r.ok || r.status === 404) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server not ready: ${url}`);
}

function resizeWithFfmpeg(src, dest, w, h) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-y', '-i', src, '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`, dest], { stdio: 'ignore' });
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg failed'))));
  });
}

async function main() {
  fs.mkdirSync(OUT_67, { recursive: true });
  fs.mkdirSync(OUT_65, { recursive: true });
  await waitForServer(BASE);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: Math.round(W67 / 3), height: Math.round(H67 / 3) },
    deviceScaleFactor: 3,
  });
  const page = await context.newPage();

  for (const frame of FRAMES) {
    await context.clearCookies();
    await page.addInitScript(({ state }) => {
      window.localStorage.setItem('pondly.state.v1', JSON.stringify(state));
    }, { state: demoState(frame.onboarded) });

    const url = `${BASE}/?shot=${encodeURIComponent(frame.shot)}`;
    await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 }).catch(() => {});
    await page.waitForTimeout(2500);

    // Bold benefit caption strip at the top (marketing overlay).
    await page.evaluate((caption) => {
      const existing = document.getElementById('pondly-aso-caption');
      if (existing) existing.remove();
      const bar = document.createElement('div');
      bar.id = 'pondly-aso-caption';
      bar.textContent = caption;
      Object.assign(bar.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        right: '0',
        zIndex: '99999',
        padding: '54px 28px 22px',
        fontFamily: 'Nunito, system-ui, sans-serif',
        fontWeight: '800',
        fontSize: '28px',
        lineHeight: '1.15',
        letterSpacing: '-0.02em',
        color: '#1B2430',
        textAlign: 'center',
        background: 'linear-gradient(180deg, #FFEAF2 0%, rgba(255,234,242,0.92) 70%, rgba(255,234,242,0) 100%)',
        pointerEvents: 'none',
      });
      document.body.appendChild(bar);
    }, frame.caption);

    await page.waitForTimeout(400);
    const dest67 = path.join(OUT_67, `${frame.file}.png`);
    await page.screenshot({ path: dest67, type: 'png' });
    const dest65 = path.join(OUT_65, `${frame.file}.png`);
    try {
      await resizeWithFfmpeg(dest67, dest65, W65, H65);
    } catch {
      fs.copyFileSync(dest67, dest65);
    }
    console.log('wrote', frame.file);
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
