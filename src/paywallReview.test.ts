import fs from 'fs';
import path from 'path';

describe('paywall App Store review copy and loading states', () => {
  const paywallSrc = fs.readFileSync(path.join(__dirname, 'screens/Paywall.tsx'), 'utf8');
  const productsSrc = fs.readFileSync(path.join(__dirname, 'products.ts'), 'utf8');
  const catalogSrc = fs.readFileSync(path.join(__dirname, 'productCatalog.ts'), 'utf8');

  it('uses user-facing unavailable copy instead of App Store Connect developer text', () => {
    expect(paywallSrc).not.toContain('Check App Store Connect products');
    expect(paywallSrc).not.toContain('Pro is not available in this build yet');
    expect(paywallSrc).toContain('Plans are temporarily unavailable. Please try again.');
    expect(paywallSrc).toContain('Purchases are temporarily unavailable. Please try again.');
    expect(paywallSrc).toContain('Loading plans…');
    expect(paywallSrc).toContain('Retry');
  });

  it('does not keep hardcoded USD display prices in product metadata', () => {
    expect(productsSrc).not.toMatch(/\$\d+\.\d{2}/);
    expect(catalogSrc).not.toContain('price: plan.price');
    expect(catalogSrc).not.toMatch(/hard-coded USD fallbacks/);
  });
});
