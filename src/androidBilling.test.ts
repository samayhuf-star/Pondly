import { entitledFrom, needsAcknowledge, pickOfferToken, storeText } from './androidBilling';
import { hasProEntitlement } from './entitlement';

const IDS = ['pondly_pro_weekly', 'pondly_pro_monthly', 'pondly_pro_annual', 'pondly_pro_lifetime'];

describe('android billing helpers', () => {
  it('prefers a trial offer token, then the base plan offer', () => {
    expect(pickOfferToken([{ id: 'x', offerTokenAndroid: 'trial', paymentMode: 'free-trial' }, { id: null, offerTokenAndroid: 'base' }])).toBe('trial');
    expect(pickOfferToken([{ id: null, offerTokenAndroid: 'base' }])).toBe('base');
    expect(pickOfferToken([])).toBeNull();
    expect(pickOfferToken(null)).toBeNull();
  });

  it('any of the 4 Pro plans entitles the user (ads off)', () => {
    for (const id of IDS) expect(entitledFrom([{ productId: id, purchaseState: 'purchased' }], IDS)).toBe(true);
    for (const id of IDS) expect(hasProEntitlement([{ productId: id, purchaseState: 'purchased' }])).toBe(true);
  });

  it('pending / suspended / unknown purchases do not remove ads', () => {
    expect(entitledFrom([{ productId: IDS[0], purchaseState: 'pending' }], IDS)).toBe(false);
    expect(entitledFrom([{ productId: IDS[1], purchaseState: 'purchased', isSuspendedAndroid: true }], IDS)).toBe(false);
    expect(hasProEntitlement([{ productId: IDS[1], purchaseState: 'purchased', isSuspendedAndroid: true }])).toBe(false);
    expect(hasProEntitlement([{ productId: 'other_sku', purchaseState: 'purchased' }])).toBe(false);
    expect(hasProEntitlement([])).toBe(false);
  });

  it('flags unacknowledged purchases and rewrites store wording on Android', () => {
    expect(needsAcknowledge({ productId: IDS[3], purchaseState: 'purchased', isAcknowledgedAndroid: false }, IDS)).toBe(true);
    expect(needsAcknowledge({ productId: IDS[3], purchaseState: 'purchased', isAcknowledgedAndroid: true }, IDS)).toBe(false);
    expect(storeText('your Apple ID', 'android')).toBe('your Google account');
    expect(storeText('your Apple ID', 'ios')).toBe('your Apple ID');
  });
});
