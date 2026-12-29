import { useEffect, useRef, useState } from 'preact/hooks';

import {
  TEMPLATE_USAGE_CHANGED,
  isGlobalPrivacyControlEnabled,
  isTemplateUsageSharingEnabled,
  setTemplateUsageSharingEnabled,
} from '@lib/telemetry/preference';

export function TemplateUsagePreference() {
  const toggle = useRef<HTMLInputElement>(null);
  const [enabled, setEnabled] = useState(() => isTemplateUsageSharingEnabled());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const gpc = isGlobalPrivacyControlEnabled();

  useEffect(() => {
    const sync = () => setEnabled(isTemplateUsageSharingEnabled());
    window.addEventListener('storage', sync);
    window.addEventListener(TEMPLATE_USAGE_CHANGED, sync);
    const url = new URL(location.href);
    if (url.searchParams.get('settings') === 'telemetry') {
      const menu = toggle.current?.closest('details');
      if (menu) menu.open = true;
      toggle.current?.focus();
      url.searchParams.delete('settings');
      history.replaceState(null, '', url.href);
    }
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(TEMPLATE_USAGE_CHANGED, sync);
    };
  }, []);

  async function change(checked: boolean) {
    const accepted = setTemplateUsageSharingEnabled(checked);
    setEnabled(accepted);
    setError(checked !== accepted);
    if (!checked) {
      setPending(true);
      try {
        const { clearTemplateUsageTelemetry } = await import('@lib/telemetry/queue');
        setError(!(await clearTemplateUsageTelemetry()));
      } catch {
        setError(true);
      } finally {
        setPending(false);
      }
    }
  }

  return (
    <div>
      <label>
        <input
          ref={toggle}
          type="checkbox"
          checked={enabled}
          disabled={gpc || pending}
          onChange={(event) => void change(event.currentTarget.checked)}
        />
        Share privacy-minimized template usage
      </label>
      <small role="status" data-template-telemetry-status>
        {gpc
          ? 'Disabled by Global Privacy Control.'
          : error
            ? 'Storage unavailable. Check your browser site data.'
            : enabled
              ? 'Sharing is on for future template applications.'
              : 'Sharing is off.'}
      </small>
    </div>
  );
}
