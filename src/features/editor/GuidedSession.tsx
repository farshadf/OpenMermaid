import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';

import { createTextSourceDownload, downloadBlob } from '@lib/import-export';
import type { SanitizedSvg } from '@lib/rendering/sanitize';
import { editorHref } from '@lib/site/origins';
import { generateRelease, releaseDefaults, type ReleaseFields } from '@lib/templates/release-plan';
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
  title: 'Release title',
  freeze: 'Freeze date',
  tests: 'Testing (days)',
  notes: 'Release notes (days)',
  weekdays: 'Exclude weekends',
  discard: 'Discard your changes to this release plan?',
  saveError: 'Could not create a document. Try again or download the source before closing.',
  downloadError: 'Could not start the download. Copy the generated source instead.',
};
const tabs = ['customize', 'preview'] as const;
type Tab = (typeof tabs)[number];

export function GuidedSession({
  snapshotFailed,
  onCancel,
  onCreate,
  onDirtyChange,
  volatile,
  exampleDigest,
}: GuidedSessionProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState(releaseDefaults);
  const [tab, setTab] = useState<Tab>('customize');
  const [composing, setComposing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(1);
  const [lastValid, setLastValid] = useState<number>();
  const [failed, setFailed] = useState<number>();
  const dirty =
    fields.title !== releaseDefaults.title ||
    fields.freeze !== releaseDefaults.freeze ||
    fields.tests !== releaseDefaults.tests ||
    fields.notes !== releaseDefaults.notes ||
    fields.weekdays !== releaseDefaults.weekdays;

  const result = generateRelease(fields);
  const candidate = result.kind === 'valid' && !composing ? result : undefined;
  const errors = result.kind === 'invalid' && !composing ? result.errors : {};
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

  function edit(next: ReleaseFields) {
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

  function field(name: Exclude<keyof ReleaseFields, 'weekdays'>) {
    const id = 'guided-' + name;
    const error = errors[name];
    const options =
      name === 'freeze'
        ? { type: 'date', min: '1900-01-01', max: '2099-12-31' }
        : name === 'title'
          ? { type: 'text' }
          : { type: 'number', min: 1, max: 30, step: 1 };
    return (
      <div class="guided-field">
        <label for={id}>{labels[name]}</label>
        <input
          {...options}
          class="text-input"
          id={id}
          autoComplete="off"
          spellcheck={false}
          required
          value={fields[name]}
          placeholder={releaseDefaults[name]}
          aria-invalid={!!error}
          aria-describedby={error ? id + '-error' : undefined}
          onInput={(event) => edit({ ...fields, [name]: event.currentTarget.value })}
        />
        {error && (
          <span id={id + '-error'} class="guided-error">
            {error}
          </span>
        )}
      </div>
    );
  }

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
        <h2 id="guided-heading">Plan a release</h2>
        <button class="button button--quiet" type="button" disabled={saving} onClick={cancel}>
          Cancel <Icon name="close" />
        </button>
      </header>
      <div class="mobile-tabs" role="tablist" aria-label="Release plan">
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
            <legend>Release schedule</legend>
            {field('title')}
            {field('freeze')}
            <p>Both checks start after a one-day freeze. Launch waits for the longer check.</p>
            <div class="guided-checks">
              {field('tests')}
              {field('notes')}
            </div>
            <label class="guided-calendar">
              <input
                type="checkbox"
                checked={fields.weekdays}
                onChange={(event) => edit({ ...fields, weekdays: event.currentTarget.checked })}
              />
              {labels.weekdays}
            </label>
            <button
              class="button button--quiet"
              type="button"
              disabled={!dirty}
              onClick={() => {
                if (window.confirm('Reset all fields to the example?')) edit(releaseDefaults);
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
                ? 'Correct the highlighted fields to update your plan.'
                : renderFailed
                  ? 'Preview unavailable. Retry in Preview or download the source.'
                  : 'Checking your plan…'}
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
