export const TEMPLATE_USAGE_PREFERENCE_KEY = 'open-mermaid:aggregate-template-usage:v1';
export const TEMPLATE_USAGE_CHANGED = 'open-mermaid:template-preference-changed';
const ENABLED_VALUE = 'enabled';

interface NavigatorPrivacyPreference {
  readonly globalPrivacyControl?: unknown;
}

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function browserNavigator(): NavigatorPrivacyPreference | undefined {
  try {
    return window.navigator as NavigatorPrivacyPreference;
  } catch {
    return undefined;
  }
}

export function isGlobalPrivacyControlEnabled(
  navigatorValue: NavigatorPrivacyPreference | undefined = browserNavigator(),
): boolean {
  return navigatorValue?.globalPrivacyControl === true;
}

export function isTemplateUsageSharingEnabled(
  storage: Storage | undefined = browserStorage(),
  navigatorValue: NavigatorPrivacyPreference | undefined = browserNavigator(),
): boolean {
  if (storage === undefined || isGlobalPrivacyControlEnabled(navigatorValue)) return false;
  try {
    return storage.getItem(TEMPLATE_USAGE_PREFERENCE_KEY) === ENABLED_VALUE;
  } catch {
    return false;
  }
}

export function setTemplateUsageSharingEnabled(
  enabled: boolean,
  storage: Storage | undefined = browserStorage(),
  navigatorValue: NavigatorPrivacyPreference | undefined = browserNavigator(),
): boolean {
  if (storage === undefined) return false;
  try {
    if (enabled && !isGlobalPrivacyControlEnabled(navigatorValue)) {
      storage.setItem(TEMPLATE_USAGE_PREFERENCE_KEY, ENABLED_VALUE);
    } else {
      storage.removeItem(TEMPLATE_USAGE_PREFERENCE_KEY);
    }
    // The native storage event only reaches other tabs, not the tab clearing local data.
    if (typeof window !== 'undefined' && storage === browserStorage()) {
      window.dispatchEvent(new Event(TEMPLATE_USAGE_CHANGED));
    }
  } catch {
    // A denied write can leave the old choice in place. Read it back below.
  }
  return isTemplateUsageSharingEnabled(storage, navigatorValue);
}
