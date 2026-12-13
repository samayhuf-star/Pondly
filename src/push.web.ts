// Web preview only: OneSignal is native-only.
export function initPush(): void {}
export async function requestPushPermission(): Promise<boolean> { return false; }
export function setPushTags(_tags: Record<string, string>): void {}
