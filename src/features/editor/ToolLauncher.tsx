import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import { MAX_DOCUMENT_SOURCE_LENGTH } from '@lib/documents';
import { normalizeMermaidSource, type NormalizedMermaidSource } from '@lib/import-export';
import { tools, type Tool } from '../../data/tools';
import { Modal } from './Modal';

interface ToolLauncherProps {
  readonly tool: Tool['id'];
  readonly onCreate: (source: string) => Promise<boolean>;
  readonly onClose: () => void;
}

export function ToolLauncher({ tool, onCreate, onClose }: ToolLauncherProps) {
  const [source, setSource] = useState('');
  const [proposed, setProposed] = useState<NormalizedMermaidSource>();
  const [original, setOriginal] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const proposalField = useRef<HTMLTextAreaElement>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const restoring = useRef(false);
  // Each cleanup decision replaces its triggering button. Keep keyboard focus
  // within the next step without focusing an editable mobile field.
  useLayoutEffect(() => {
    if (proposed?.report.changed) proposalField.current?.focus();
    else if (original !== undefined || proposed) openButton.current?.focus();
    else if (restoring.current) reviewButton.current?.focus();
    restoring.current = false;
  }, [proposed, original]);
  const info = tools.find(({ id }) => id === tool);
  if (!info) return null;
  const clean = tool === 'clean';
  const limit = source.length > MAX_DOCUMENT_SOURCE_LENGTH;
  const reviewed = proposed !== undefined && !proposed.report.changed;
  const canOpen =
    source.trim().length > 0 && !limit && (!clean || reviewed || original !== undefined);
  const replace = (text: string) => {
    setSource(text);
    setProposed(undefined);
    setOriginal(undefined);
    setError('');
  };

  function review() {
    try {
      const result = normalizeMermaidSource(source);
      if (result.report.warnings.some(({ code }) => code === 'multiple-mermaid-blocks')) {
        setError('Select just one Mermaid block and try again. No changes were made.');
        return;
      }
      setProposed(result);
    } catch {
      setError('This paste is too large to clean. Select a smaller block and try again.');
    }
  }

  async function openDraft() {
    if (!canOpen || busy) return;
    setBusy(true);
    try {
      if (await onCreate(source)) {
        onClose();
        return;
      }
      setError('Could not create a document. Copy your source before closing.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={info.title} open onClose={onClose} dismissible={!busy}>
      <p class="dialog-copy">{info.steps}</p>
      <label class="dialog-field">
        {clean ? 'Pasted source' : 'Mermaid input'}
        <textarea
          class="text-input"
          rows={7}
          spellcheck={false}
          value={source}
          disabled={busy}
          onInput={(event) => replace(event.currentTarget.value)}
        />
      </label>
      {clean && proposed && (
        <div role="status">
          {proposed.report.changed ? (
            <>
              <label class="dialog-field">
                Proposed source
                <textarea
                  ref={proposalField}
                  class="text-input"
                  rows={6}
                  value={proposed.source}
                  readOnly
                />
              </label>
              <p class="dialog-copy">
                Changes:{' '}
                {proposed.report.changes
                  .map(({ code, count }) => `${code.replaceAll('-', ' ')} (${String(count)})`)
                  .join(', ')}
                .
              </p>
            </>
          ) : (
            <p>No cleanup needed.</p>
          )}
          {proposed.report.warnings.map(({ code }) => (
            <p key={code}>Check: {code.replaceAll('-', ' ')}.</p>
          ))}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {limit && (
        <p role="alert">
          A draft can contain up to 50,000 characters. Shorten the source before opening it.
        </p>
      )}
      {clean && !proposed && original === undefined && (
        <button
          ref={reviewButton}
          class="button button--primary"
          disabled={!source.trim()}
          onClick={review}
        >
          Preview changes
        </button>
      )}
      {proposed?.report.changed && (
        <button
          class="button button--primary"
          onClick={() => {
            setOriginal(source);
            setSource(proposed.source);
            setProposed(undefined);
          }}
        >
          Apply cleanup
        </button>
      )}
      {original !== undefined && (
        <button
          class="button"
          disabled={busy}
          onClick={() => {
            restoring.current = true;
            replace(original);
          }}
        >
          Undo cleanup
        </button>
      )}
      {(!clean || reviewed || original !== undefined) && (
        <button
          class="button button--primary"
          ref={openButton}
          disabled={!canOpen || busy}
          onClick={() => void openDraft()}
        >
          Open new draft and validate
        </button>
      )}
      <button class="button" disabled={busy} onClick={onClose}>
        Back to editor
      </button>
    </Modal>
  );
}
