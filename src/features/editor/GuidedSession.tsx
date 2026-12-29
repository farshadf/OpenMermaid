import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';

import { createTextSourceDownload, downloadBlob } from '@lib/import-export';
import type { SanitizedSvg } from '@lib/rendering/sanitize';
import { editorHref } from '@lib/site/origins';
import {
  generateGate,
  generateOrder,
  generateRetry,
  generateTriage,
  gateDefaults,
  orderDefaults,
  retryDefaults,
  triageDefaults,
} from '@lib/templates/operations';
import { generateRelease, releaseDefaults } from '@lib/templates/release-plan';
import { Icon } from './Icon';
import { PreviewPane } from './PreviewPane';
import '@styles/guided-session.css';

interface GuidedSessionProps {
  snapshotFailed: boolean;
  onCancel: () => void;
  onCreate: (args: { title: string; source: string }) => Promise<boolean>;
  onDirtyChange: (dirty: boolean) => void;
  volatile: boolean;
  exampleDigest?: string | undefined;
}

const labels = {
  discard: 'Discard your changes to this diagram?',
  saveError: 'Could not create a document. Try again or download the source before closing.',
  downloadError: 'Could not start the download. Copy the generated source instead.',
};
const tabs = ['customize', 'preview'] as const;
type Tab = (typeof tabs)[number];

type Control = { label: string; help?: string } & (
  | { kind: 'text'; maxLength: number }
  | { kind: 'date'; min: string; max: string }
  | { kind: 'number'; min: number; max: number }
  | { kind: 'select'; choices: Record<string, string> }
  | { kind: 'checkbox' }
);

interface FormSpec<T extends object> {
  heading: string;
  legend: string;
  intro: string;
  defaults: Readonly<T>;
  controls: {
    [K in keyof T]: T[K] extends boolean
      ? Extract<Control, { kind: 'checkbox' }>
      : Exclude<Control, { kind: 'checkbox' }>;
  };
  generate: (
    input: unknown,
  ) =>
    | { kind: 'invalid'; errors: Partial<Record<keyof T, string>> }
    | { kind: 'valid'; title: string; source: string; explanation: string };
}

export function defineForm<T extends object>(spec: FormSpec<T>) {
  return function Session(props: GuidedSessionProps) {
    return <GuidedForm {...props} spec={spec} />;
  };
}

export const GuidedSession = defineForm({
  heading: 'Plan a release',
  legend: 'Release schedule',
  intro: 'Both checks start after a one-day freeze. Launch waits for the longer check.',
  defaults: releaseDefaults,
  generate: generateRelease,
  controls: {
    title: { kind: 'text', label: 'Release title', maxLength: 24 },
    freeze: { kind: 'date', label: 'Freeze date', min: '1900-01-01', max: '2099-12-31' },
    tests: { kind: 'number', label: 'Testing (days)', min: 1, max: 30 },
    notes: { kind: 'number', label: 'Release notes (days)', min: 1, max: 30 },
    weekdays: { kind: 'checkbox', label: 'Exclude weekends' },
  },
});

export const GateSession = defineForm({
  heading: 'Check a release candidate',
  legend: 'Release gate',
  intro: 'Choose what the build must pass and where a blocked release goes next.',
  defaults: gateDefaults,
  generate: generateGate,
  controls: {
    gate: {
      kind: 'select',
      label: 'Release check',
      choices: { all: 'All gates', tests: 'Automated tests', review: 'Manual review' },
    },
    failure: {
      kind: 'select',
      label: 'If a check fails',
      choices: { rebuild: 'Fix and rebuild', stop: 'Stop this release' },
    },
    rollback: { kind: 'checkbox', label: 'Show rollback after release' },
  },
});

export const TriageSession = defineForm({
  heading: 'Route an incident',
  legend: 'Incident response',
  intro: 'Choose who handles each confirmed alert. Use role names rather than personal details.',
  defaults: triageDefaults,
  generate: generateTriage,
  controls: {
    severity: {
      kind: 'select',
      label: 'Severity rule',
      choices: { impact: 'User impact (High or Low)', priority: 'Priority (P1 or P2)' },
    },
    lead: {
      kind: 'text',
      label: 'Escalation owner',
      maxLength: 24,
      help: 'Handles High or P1 alerts.',
    },
    responder: {
      kind: 'text',
      label: 'First responder',
      maxLength: 24,
      help: 'Handles Low or P2 alerts.',
    },
    escalate: { kind: 'checkbox', label: 'Escalate lower severity if unresolved' },
  },
});

export const RetrySession = defineForm({
  heading: 'Plan API retries',
  legend: 'Retry policy',
  intro: 'Count the first request as one attempt. A success ends the sequence immediately.',
  defaults: retryDefaults,
  generate: generateRetry,
  controls: {
    attempts: {
      kind: 'number',
      label: 'Maximum attempts',
      min: 1,
      max: 5,
      help: 'Choose 1 for no retries or up to 5 attempts.',
    },
    delay: {
      kind: 'number',
      label: 'Initial delay (seconds)',
      min: 1,
      max: 60,
      help: 'Start with 1 to 60 seconds. Each later wait doubles.',
    },
    fallback: {
      kind: 'select',
      label: 'After last failure',
      choices: { error: 'Show error', queue: 'Queue for review' },
    },
  },
});

export const OrderSession = defineForm({
  heading: 'Model order items',
  legend: 'Order rules',
  intro:
    'Try an empty basket, then an order with two separate lines for the same product. Watch the line keys and relationship ends change.',
  defaults: orderDefaults,
  generate: generateOrder,
  controls: {
    drafts: { kind: 'checkbox', label: 'Allow empty draft orders' },
    repeated: { kind: 'checkbox', label: 'Allow repeated products on separate lines' },
  },
});

function GuidedForm<T extends object>({
  spec,
  snapshotFailed,
  onCancel,
  onCreate,
  onDirtyChange,
  volatile,
  exampleDigest,
}: GuidedSessionProps & { spec: FormSpec<T> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState(spec.defaults);
  const [tab, setTab] = useState<Tab>('customize');
  const [composing, setComposing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(1);
  const [lastValid, setLastValid] = useState<number>();
  const [failed, setFailed] = useState<number>();
  let dirty = false;
  for (const key in spec.defaults) {
    if (fields[key] !== spec.defaults[key]) dirty = true;
  }
  const result = spec.generate(fields);
  const candidate = result.kind === 'valid' && !composing ? result : undefined;
  const errors: Partial<Record<keyof T, string>> =
    result.kind === 'invalid' && !composing ? result.errors : {};
  const ready = revision === lastValid ? candidate : undefined;
  const renderFailed = failed === revision;

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    const start = () => setComposing(true);
    const end = () => setComposing(false);
    element.addEventListener('compositionstart', start, true);
    element.addEventListener('compositionend', end, true);
    return () => {
      element.removeEventListener('compositionstart', start, true);
      element.removeEventListener('compositionend', end, true);
      element.close();
    };
  }, []);

  useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  // Keep these callbacks stable. PreviewPane cancels a pending render if they change.
  const handleSvg = useCallback((svg: SanitizedSvg | undefined, rendered: number) => {
    if (svg) setLastValid(rendered);
  }, []);
  const handleError = useCallback((error: Error | undefined, rendered: number) => {
    setFailed(error ? rendered : undefined);
  }, []);

  function edit(next: Readonly<T>) {
    setFields(next);
    setNotice('');
    setRevision((previous) => previous + 1);
  }

  function cancel() {
    if (!saving && (!dirty || window.confirm(labels.discard))) onCancel();
  }

  function download() {
    if (!candidate) return;
    try {
      const { blob, filename } = createTextSourceDownload(candidate.source, candidate.title);
      downloadBlob(blob, filename);
    } catch {
      setNotice(labels.downloadError);
    }
  }

  async function create() {
    if (!ready || saving) return;
    setSaving(true);
    setNotice('');
    try {
      if (await onCreate({ title: ready.title, source: ready.source })) return;
    } catch {
      // The form remains available even when the repository rejects the write.
    }
    setNotice(labels.saveError);
    setSaving(false);
  }

  function field(name: Extract<keyof T, string>) {
    const control: Control = spec.controls[name];
    const id = 'guided-' + name;
    const error = errors[name];
    const value = fields[name];
    const initial = spec.defaults[name];
    const props = {
      id,
      'aria-invalid': !!error,
      'aria-describedby': error ? id + '-error' : control.help ? id + '-help' : undefined,
    };
    const change = (value: string | boolean) => edit({ ...fields, [name]: value });
    return (
      <div key={id} class="guided-field">
        {control.kind === 'checkbox' ? (
          <label class="guided-calendar">
            <input
              {...props}
              type="checkbox"
              checked={value === true}
              onChange={(event) => change(event.currentTarget.checked)}
            />
            {control.label}
          </label>
        ) : (
          <>
            <label for={id}>{control.label}</label>
            {control.kind === 'select' ? (
              <select
                {...props}
                class="text-input"
                value={String(value)}
                onChange={(event) => change(event.currentTarget.value)}
              >
                {Object.entries(control.choices).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                {...props}
                type={control.kind}
                class="text-input"
                autoComplete="off"
                spellcheck={false}
                required
                {...(control.kind === 'text'
                  ? { maxLength: control.maxLength }
                  : { min: control.min, max: control.max, step: 1 })}
                value={String(value)}
                placeholder={String(initial)}
                onInput={(event) => change(event.currentTarget.value)}
              />
            )}
          </>
        )}
        {control.help && <small id={id + '-help'}>{control.help}</small>}
        {error && (
          <span id={id + '-error'} class="guided-error">
            {error}
          </span>
        )}
      </div>
    );
  }

  const controls = [];
  for (const key in spec.controls) controls.push(field(key));
  return (
    <dialog
      class="guided"
      ref={dialog}
      aria-labelledby="guided-heading"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
    >
      <header class="guided-header">
        <span class="app-brand__mark" aria-hidden="true" />
        <h2 id="guided-heading">{spec.heading}</h2>
        <button class="button button--quiet" type="button" disabled={saving} onClick={cancel}>
          Cancel <Icon name="close" />
        </button>
      </header>
      <div class="mobile-tabs" role="tablist" aria-label={spec.legend}>
        {tabs.map((view) => (
          <button
            type="button"
            key={view}
            class="mobile-tab"
            role="tab"
            id={'guided-' + view + '-tab'}
            aria-controls={'guided-' + view + '-panel'}
            aria-selected={tab === view}
            tabIndex={tab === view ? 0 : -1}
            onClick={() => setTab(view)}
            onKeyDown={(event) => {
              if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
              event.preventDefault();
              const next =
                event.key === 'Home'
                  ? 'customize'
                  : event.key === 'End'
                    ? 'preview'
                    : view === 'preview'
                      ? 'customize'
                      : 'preview';
              setTab(next);
              document.getElementById('guided-' + next + '-tab')?.focus();
            }}
          >
            {view === 'customize' ? 'Customize' : 'Preview'}
          </button>
        ))}
      </div>
      <div class="guided-workspace">
        <section
          id="guided-customize-panel"
          role="tabpanel"
          class="guided-form"
          data-mobile-hidden={tab !== 'customize'}
          aria-labelledby="guided-customize-tab"
        >
          <fieldset disabled={saving} onBlurCapture={() => setComposing(false)}>
            <legend>{spec.legend}</legend>
            <p>{spec.intro}</p>
            {controls}
            <button
              class="button button--quiet"
              type="button"
              disabled={!dirty}
              onClick={() => {
                if (window.confirm('Reset all fields to the example?')) edit(spec.defaults);
              }}
            >
              <Icon name="reset" size={16} /> Reset to example
            </button>
          </fieldset>
          <details>
            <summary>Generated source</summary>
            {candidate ? (
              <textarea
                rows={12}
                class="text-input"
                readOnly
                spellcheck={false}
                aria-label="Generated Mermaid source"
                value={candidate.source}
              />
            ) : (
              <p>Finish the fields above to see the source.</p>
            )}
          </details>
        </section>
        {/* Invalidate the frame on every edit, even when a field is incomplete.
            A pending frame would skip invalidation and could publish an older render. */}
        <PreviewPane
          idPrefix="guided-"
          active
          pending={false}
          typing={revision > 1}
          composing={composing || result.kind === 'invalid'}
          exampleDigest={!dirty && candidate ? exampleDigest : undefined}
          source={candidate?.source ?? ''}
          revision={revision}
          theme="default"
          mobileHidden={tab !== 'preview'}
          canFullscreen
          onActivate={() => undefined}
          onSvgChange={handleSvg}
          onError={handleError}
        />
      </div>
      <div class="guided-result" role="status">
        {ready ? (
          ready.explanation
        ) : (
          <>
            {lastValid !== undefined && 'Showing the last valid preview. '}
            {composing
              ? 'Waiting for input…'
              : result.kind === 'invalid'
                ? 'Correct the highlighted fields to update your diagram.'
                : renderFailed
                  ? 'Preview unavailable. Retry in Preview or download the source.'
                  : 'Checking your diagram…'}
          </>
        )}
        {renderFailed && (
          <a href={editorHref()} target="_blank" rel="noopener noreferrer">
            Open editor in a new tab
          </a>
        )}
      </div>
      <footer class="guided-footer">
        {snapshotFailed && (
          <span role="alert" class="guided-error">
            Could not open the shared diagram. Your changes are still here. Download a copy before
            retrying the link.
          </span>
        )}
        <span>
          {volatile
            ? 'Temporary storage only. Download a copy to keep your work.'
            : 'Temporary until you open a new document.'}
        </span>
        {notice && (
          <span role="alert" class="guided-error">
            {notice}
          </span>
        )}
        <button class="button" type="button" disabled={!candidate || saving} onClick={download}>
          <Icon name="download" size={16} /> Download .mmd
        </button>
        <button
          class="button button--primary"
          type="button"
          disabled={!ready || saving}
          onClick={() => void create()}
        >
          {saving ? 'Opening…' : 'Open in full editor'}
        </button>
      </footer>
    </dialog>
  );
}
