export type AnalyticsEvent =
  | 'onboarding_start'
  | 'onboarding_complete'
  | 'paywall_shown'
  | 'purchase_started'
  | 'purchase_completed'
  | 'purchase_restored';

export function initAnalytics(): void {}
export async function track(_event: AnalyticsEvent, _params: Record<string, string | number | boolean | undefined> = {}): Promise<void> {}
