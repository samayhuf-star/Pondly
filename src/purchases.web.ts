// Web preview only: RevenueCat native modules are not available in the browser.
export type PlanState = { pro: boolean; payingRecurring: boolean; lifetime: boolean };

export function initPurchases(): void {}
export function onProChange(_cb: (pro: boolean) => void): () => void { return () => {}; }
export async function openCustomerCenter(): Promise<void> {}
export function setAttributes(_attrs: Record<string, string | null>): void {}
export async function isPro(): Promise<boolean> { return false; }
export async function showPaywall(): Promise<'purchased' | 'cancelled' | 'unavailable'> { return 'unavailable'; }
export async function restore(): Promise<boolean> { return false; }
export async function planState(): Promise<PlanState> { return { pro: false, payingRecurring: false, lifetime: false }; }
export async function buyLifetime(): Promise<'purchased' | 'cancelled' | 'unavailable'> { return 'unavailable'; }
