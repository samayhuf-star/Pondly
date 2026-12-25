import fs from 'fs';
import path from 'path';

describe('startup resilience for native purchases and push modules', () => {
  it('does not import expo-iap or OneSignal at module top level', () => {
    const purchases = fs.readFileSync(path.join(__dirname, 'purchases.ts'), 'utf8');
    const push = fs.readFileSync(path.join(__dirname, 'push.ts'), 'utf8');
    const app = fs.readFileSync(path.join(__dirname, '../App.tsx'), 'utf8');

    expect(purchases).toMatch(/import type \{ Purchase \} from 'expo-iap'/);
    expect(purchases).not.toMatch(/^import \{[^}]*\} from 'expo-iap';/m);
    expect(purchases).toContain("require('expo-iap')");
    expect(push).not.toMatch(/from 'react-native-onesignal'/);
    expect(push).toContain("require('react-native-onesignal')");
    expect(app).toContain('try { initPurchases(); }');
    expect(app).toContain('try { initPush(); }');
  });
});
