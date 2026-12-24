export type AnalyticsEvent =
  | 'onboarding_start'
  | 'onboarding_complete'
  | 'onboarding_step_1'
  | 'onboarding_step_2'
  | 'onboarding_step_3'
  | 'onboarding_step_4'
  | 'onboarding_step_5'
  | 'onboarding_step_6'
  | 'onboarding_step_7'
  | 'onboarding_step_8'
  | 'onboarding_step_9'
  | 'onboarding_step_10'
  | 'paywall_shown'
  | 'purchase_started'
  | 'purchase_completed'
  | 'purchase_restored'
  | 'drink_logged'
  | 'drink_type_selected'
  | 'weekly_insights_viewed';

export function initAnalytics(): void {}
export function onboardingStepEvent(stepIndex0: number): AnalyticsEvent {
  const n = Math.min(10, Math.max(1, stepIndex0 + 1));
  return `onboarding_step_${n}` as AnalyticsEvent;
}
export async function track(_event: AnalyticsEvent, _params: Record<string, string | number | boolean | undefined> = {}): Promise<void> {}
