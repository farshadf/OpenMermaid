import { isAggregateTelemetryEnabled } from './mode';
import {
  isGlobalPrivacyControlEnabled,
  isTemplateUsageSharingEnabled,
  setTemplateUsageSharingEnabled,
} from './preference';

async function clearTelemetryQueue(): Promise<boolean> {
  try {
    const { clearTemplateUsageTelemetry } = await import('./queue');
    return await clearTemplateUsageTelemetry();
  } catch {
    return false;
  }
}

function scheduleIdle(callback: () => void): void {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(callback, { timeout: 1_500 });
  } else {
    globalThis.setTimeout(callback, 0);
  }
}

export function enforceGlobalPrivacyControl(
  globalPrivacyControlEnabled = isGlobalPrivacyControlEnabled,
  disableSharing = (): boolean => setTemplateUsageSharingEnabled(false),
  clearTelemetry = clearTelemetryQueue,
): boolean {
  if (!globalPrivacyControlEnabled()) return false;
  disableSharing();
  void clearTelemetry();
  return true;
}

export function bootstrapAggregateTelemetry(): void {
  if (!isAggregateTelemetryEnabled()) return;

  if (location.pathname === '/templates/' || location.pathname === '/templates') {
    scheduleIdle(() => {
      void import('./counts')
        .then(({ dispatchTemplateUsageCounts }) => dispatchTemplateUsageCounts())
        .catch(() => undefined);
    });
  }

  if (location.pathname === '/editor/' || location.pathname === '/editor') {
    enforceGlobalPrivacyControl();
    const flush = (): void => {
      if (!isTemplateUsageSharingEnabled()) return;
      void import('./reporter')
        .then(({ flushTemplateUsageQueue }) => flushTemplateUsageQueue())
        .catch(() => undefined);
    };
    scheduleIdle(flush);
    window.addEventListener('online', flush);
  }
}
