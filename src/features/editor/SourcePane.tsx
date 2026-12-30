import type { ComponentType } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import { MAX_DOCUMENT_SOURCE_LENGTH } from '@lib/documents';

import { en } from '../../i18n/en';
import type { CodeEditorProps, EditorDiagnostic, SourceTransformation } from './CodeEditor';
import { Icon } from './Icon';
import { indentationEdit, newlineEdit } from './indentation';

interface SourcePaneProps {
  readonly documentId: string;
  readonly source: string;
  readonly diagnostic?: EditorDiagnostic | undefined;
  readonly mobileHidden: boolean;
  readonly canImport: boolean;
  readonly onChange: (source: string) => void;
  readonly onComposing: (active: boolean) => void;
  readonly onExternalPaste: (text: string) => SourceTransformation;
  readonly onNormalizeSource: (source: string) => SourceTransformation;
  readonly onPasteLimit: () => void;
  readonly onTransformationApplied: (announcement: string) => void;
  readonly onCopy: () => void;
  readonly onImport: () => void;
}

export function SourcePane({
  documentId,
  source,
  diagnostic,
  mobileHidden,
  canImport,
  onChange,
  onComposing,
  onExternalPaste,
  onNormalizeSource,
  onPasteLimit,
  onTransformationApplied,
  onCopy,
  onImport,
}: SourcePaneProps) {
  const [LoadedCodeEditor, setLoadedCodeEditor] = useState<ComponentType<CodeEditorProps>>();
  const [normalizeRequest, setNormalizeRequest] = useState(0);
  const [suggestRequest, setSuggestRequest] = useState(0);
  const [jumpRequest, setJumpRequest] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const plain = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<{ id: string; anchor: number; head: number }>();
  const loadEditorRef = useRef<Promise<void>>();
  const panel = useRef<HTMLElement>(null);
  const releaseTab = useRef(false);
  useLayoutEffect(() => {
    selection.current = undefined;
  }, [documentId]);

  // Capture native IME events from both the textarea and the deferred editor.
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    const start = () => onComposing(true);
    const end = () => onComposing(false);
    node.addEventListener('compositionstart', start, true);
    node.addEventListener('compositionend', end, true);
    return () => {
      node.removeEventListener('compositionstart', start, true);
      node.removeEventListener('compositionend', end, true);
    };
  }, [onComposing]);

  const enhanceEditor = () => {
    if (LoadedCodeEditor !== undefined || loadEditorRef.current !== undefined) return;
    setLoadFailed(false);
    loadEditorRef.current = import('./CodeEditor')
      .then(({ CodeEditor }) => {
        const field = plain.current;
        if (field) {
          const backward = field.selectionDirection === 'backward';
          selection.current = {
            id: documentId,
            anchor: backward ? field.selectionEnd : field.selectionStart,
            head: backward ? field.selectionStart : field.selectionEnd,
          };
        }
        setLoadedCodeEditor(() => CodeEditor);
      })
      .catch(() => {
        loadEditorRef.current = undefined;
        setLoadFailed(true);
      });
  };

  return (
    <section
      id="source-panel"
      role="tabpanel"
      class="editor-pane source-pane"
      data-mobile-hidden={mobileHidden ? 'true' : 'false'}
      aria-labelledby="source-tab"
      ref={panel}
      onBlurCapture={() => onComposing(false)}
    >
      <div class="pane-header">
        <h2 class="pane-heading" id="source-heading">
          {en.editor.source}
        </h2>
        <div class="pane-actions" aria-label={en.editor.sourcePane.controls}>
          {LoadedCodeEditor === undefined ? (
            <button
              class="button button--quiet source-assist"
              type="button"
              onClick={enhanceEditor}
              aria-label={en.editor.sourcePane.enableAdvanced}
              title={en.editor.sourcePane.enableAdvancedTitle}
            >
              <Icon name="edit" size={16} />
              <span>{en.editor.sourcePane.highlight}</span>
            </button>
          ) : (
            <button
              class="button button--quiet source-assist"
              type="button"
              onClick={() => setSuggestRequest((value) => value + 1)}
              aria-label={en.editor.sourcePane.suggest}
              title={en.editor.sourcePane.suggest}
            >
              <Icon name="add" size={16} />
              <span>{en.editor.sourcePane.suggestions}</span>
            </button>
          )}
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={() => {
              if (LoadedCodeEditor !== undefined) {
                setNormalizeRequest((current) => current + 1);
                return;
              }
              const transformed = onNormalizeSource(source);
              if (transformed.kind !== 'replace' || transformed.source === source) return;
              onChange(transformed.source);
              onTransformationApplied(transformed.announcement);
            }}
            aria-label={en.editor.sourcePane.normalize}
            title={en.editor.sourcePane.normalizeTitle}
          >
            <Icon name="normalize" size={16} />
          </button>
          {canImport ? (
            <button
              class="icon-button icon-button--quiet"
              type="button"
              onClick={onImport}
              aria-label={en.editor.sourcePane.importFile}
              title={en.editor.sourcePane.importFile}
            >
              <Icon name="import" size={16} />
            </button>
          ) : null}
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={onCopy}
            aria-label={en.editor.copySource}
            title={en.editor.copySource}
          >
            <Icon name="copy" size={16} />
          </button>
        </div>
      </div>
      {LoadedCodeEditor === undefined ? (
        <textarea
          ref={plain}
          class="source-textarea"
          value={source}
          maxLength={MAX_DOCUMENT_SOURCE_LENGTH}
          aria-label={en.editor.sourcePane.sourceLabel}
          aria-describedby="source-shortcuts"
          aria-multiline="true"
          spellcheck={false}
          autocapitalize="off"
          autocomplete="off"
          onBlur={() => {
            releaseTab.current = false;
          }}
          onKeyDown={(event) => {
            if (event.isComposing || event.key === 'Shift') return;
            const release = releaseTab.current;
            releaseTab.current = event.key === 'Escape';
            const newline = event.key === 'Enter' && !event.shiftKey;
            if (
              (!newline && (release || event.key !== 'Tab')) ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey
            )
              return;

            const field = event.currentTarget;
            const direction = field.selectionDirection;
            const edit = newline
              ? newlineEdit(field.value, field.selectionStart, field.selectionEnd)
              : indentationEdit(
                  field.value,
                  field.selectionStart,
                  field.selectionEnd,
                  event.shiftKey,
                );
            if (newline && edit.insert === '\n') return;
            event.preventDefault();
            if (
              field.value.length + edit.insert.length - (edit.to - edit.from) >
              MAX_DOCUMENT_SOURCE_LENGTH
            ) {
              onPasteLimit();
              return;
            }
            if (edit.insert === field.value.slice(edit.from, edit.to)) return;
            field.setSelectionRange(edit.from, edit.to);
            // setRangeText alone bypasses native undo. Prefer one undoable edit when available.
            const edited =
              'execCommand' in document &&
              // eslint-disable-next-line @typescript-eslint/no-deprecated -- no undo-preserving textarea replacement API
              document.execCommand('insertText', false, edit.insert);
            if (!edited) {
              field.setRangeText(edit.insert, edit.from, edit.to);
              onChange(field.value);
            }
            field.setSelectionRange(edit.start, edit.end, direction);
          }}
          onPaste={(event) => {
            const clipboardSource = event.clipboardData?.getData('text/plain');
            if (clipboardSource === undefined) return;
            const transformed = onExternalPaste(clipboardSource);
            if (transformed.kind === 'passthrough') return;

            event.preventDefault();
            if (transformed.kind === 'reject') return;
            const target = event.currentTarget;
            const selectionStart = target.selectionStart;
            const selectionEnd = target.selectionEnd;
            const nextSource = `${target.value.slice(0, selectionStart)}${transformed.source}${target.value.slice(selectionEnd)}`;
            if (nextSource.length > MAX_DOCUMENT_SOURCE_LENGTH) {
              onPasteLimit();
              return;
            }
            onChange(nextSource);
            onTransformationApplied(transformed.announcement);

            const nextCursor = selectionStart + transformed.source.length;
            requestAnimationFrame(() => {
              target.focus();
              target.setSelectionRange(nextCursor, nextCursor);
            });
          }}
          onInput={(event) => {
            onChange(event.currentTarget.value);
          }}
        />
      ) : (
        <LoadedCodeEditor
          key={documentId}
          value={source}
          onChange={onChange}
          onExternalPaste={onExternalPaste}
          onNormalizeSource={onNormalizeSource}
          onPasteLimit={onPasteLimit}
          onTransformationApplied={onTransformationApplied}
          normalizeRequest={normalizeRequest}
          initialSelection={selection.current?.id === documentId ? selection.current : undefined}
          suggestRequest={suggestRequest}
          jumpRequest={jumpRequest}
          diagnostic={diagnostic}
          ariaLabel={en.editor.sourcePane.sourceLabel}
          restoreFocus
        />
      )}
      <div
        class={`pane-status source-status${diagnostic === undefined ? '' : ' pane-status--error'}`}
      >
        {loadFailed && <span role="alert">{en.editor.sourcePane.loadFailed}</span>}
        <span aria-live="polite">
          {diagnostic === undefined
            ? en.editor.sourcePane.characterCount(source.length)
            : diagnostic.message}
        </span>
        {diagnostic && (
          <div class="source-error">
            {diagnostic.line !== undefined && (
              <button
                type="button"
                onClick={() => {
                  const field = plain.current;
                  if (!field) {
                    setJumpRequest((value) => value + 1);
                    return;
                  }
                  const lines = field.value.split('\n');
                  const index = Math.min(lines.length, diagnostic.line ?? 1) - 1;
                  const start = lines
                    .slice(0, index)
                    .reduce((pos, line) => pos + line.length + 1, 0);
                  const cursor =
                    start + Math.min(diagnostic.column ?? 0, lines[index]?.length ?? 0);
                  field.setSelectionRange(cursor, cursor);
                  field.focus();
                }}
              >
                {en.editor.sourcePane.jump(diagnostic.line)}
              </button>
            )}
            {diagnostic.details && (
              <details>
                <summary>{en.editor.sourcePane.details}</summary>
                <pre>{diagnostic.details}</pre>
              </details>
            )}
          </div>
        )}
        <span id="source-shortcuts">{en.editor.sourcePane.shortcuts}</span>
      </div>
    </section>
  );
}
