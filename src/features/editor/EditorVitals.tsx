import { useEffect, useState } from 'preact/hooks';
import {
  LOCAL_VITAL_SAVED_EVENT,
  LOCAL_VITAL_STORAGE_ERROR_EVENT,
  LocalVitalsRepository,
  aggregateLocalVitals,
  clearLocalVitalsHistory,
  isLocalVitalsHistoryEnabled,
  setLocalVitalsHistoryEnabled,
  startLocalVitalsMeasurement,
  type LocalVitalAggregate,
} from '@lib/performance';
import { en } from '../../i18n/en';

const copy = en.editor.vitals;

export function EditorVitals() {
  const [enabled, setEnabled] = useState(() => isLocalVitalsHistoryEnabled());
  const [summary, setSummary] = useState<LocalVitalAggregate[]>([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const preference = () => setEnabled(isLocalVitalsHistoryEnabled());
    window.addEventListener('storage', preference);
    return () => window.removeEventListener('storage', preference);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const repository = new LocalVitalsRepository();
    let active = true;
    const failed = () => {
      if (active) setStatus(copy.failure);
    };
    const refresh = () => {
      void repository
        .list()
        .then((rows) => {
          if (active)
            setSummary(
              aggregateLocalVitals(rows.filter((row) => row.pageKind === 'editor')).filter(
                (row) => row.count,
              ),
            );
        })
        .catch(failed);
    };
    window.addEventListener(LOCAL_VITAL_SAVED_EVENT, refresh);
    window.addEventListener(LOCAL_VITAL_STORAGE_ERROR_EVENT, failed);
    refresh();
    void startLocalVitalsMeasurement('editor').catch(failed);
    return () => {
      active = false;
      window.removeEventListener(LOCAL_VITAL_SAVED_EVENT, refresh);
      window.removeEventListener(LOCAL_VITAL_STORAGE_ERROR_EVENT, failed);
      void repository.close().catch(() => undefined);
    };
  }, [enabled]);

  async function clear() {
    setBusy(true);
    try {
      await clearLocalVitalsHistory();
      setSummary([]);
      setStatus(isLocalVitalsHistoryEnabled() ? copy.failure : copy.cleared);
    } catch {
      setStatus(copy.failure);
    } finally {
      setEnabled(isLocalVitalsHistoryEnabled());
      setBusy(false);
    }
  }

  return (
    <>
      <p class="dialog-copy">{copy.scope}</p>
      <label>
        <input
          type="checkbox"
          disabled={busy}
          checked={enabled}
          onChange={(event) => {
            const next = event.currentTarget.checked;
            if (!setLocalVitalsHistoryEnabled(next)) {
              event.currentTarget.checked = enabled;
              setStatus(copy.failure);
              return;
            }
            setEnabled(next);
            setSummary([]);
            setStatus('');
          }}
        />{' '}
        {copy.toggle}
      </label>
      {enabled &&
        (summary.length ? (
          <>
            <p class="dialog-copy">{copy.hint}</p>
            <ul>
              {summary.map(({ name, count, p75 }) => (
                <li key={name}>
                  {name}:{' '}
                  {p75 === undefined
                    ? '—'
                    : name === 'CLS'
                      ? p75.toFixed(3)
                      : `${p75.toFixed(0)} ms`}{' '}
                  (n={count})
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>{copy.empty}</p>
        ))}
      <p role="status">{status}</p>
      <button disabled={busy} class="button" type="button" onClick={() => void clear()}>
        {copy.clear}
      </button>
    </>
  );
}
