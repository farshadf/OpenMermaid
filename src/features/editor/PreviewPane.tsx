import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

import { RendererFrameClient, RendererOperationError } from '@lib/rendering/client';
import type { SanitizedSvg } from '@lib/rendering/sanitize';

import { en } from '../../i18n/en';
import { Icon } from './Icon';

interface PreviewPaneProps {
  readonly idPrefix?: string;
  readonly active: boolean;
  readonly pending: boolean;
  readonly typing: boolean;
  readonly composing: boolean;
  readonly exampleDigest: string | undefined;
  readonly source: string;
  readonly revision: number;
  readonly theme: 'default' | 'neutral' | 'dark' | 'forest';
  readonly mobileHidden: boolean;
  readonly canFullscreen: boolean;
  readonly onSvgChange: (svg: SanitizedSvg | undefined, revision: number) => void;
  readonly onError: (error: Error | undefined, revision: number) => void;
  readonly onActivate: () => void;
}

type RenderStatus = 'waiting' | 'rendering' | 'ready' | 'error';

function explainFailure(source: string, error: Error) {
  const labels = en.editor.previewPane;
  if (/^\s*(?:```|~~~)/mu.test(source)) return labels.wrappedSource;
  if (/no diagram type|unknown diagram/iu.test(error.message)) return labels.unknownType;
  if (/parse error on line/iu.test(error.message)) return labels.checkSyntax;
  return labels.renderFailure;
}

export function PreviewPane({
  idPrefix = '',
  active,
  pending,
  typing,
  composing,
  exampleDigest,
  source,
  revision,
  theme,
  mobileHidden,
  canFullscreen,
  onSvgChange,
  onError,
  onActivate,
}: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const clientRef = useRef<RendererFrameClient>();
  const [attempt, setAttempt] = useState(0);
  const completedRevision = useRef(-1);
  const slowRender = useRef(false);
  const [status, setStatus] = useState<RenderStatus>('waiting');
  const [statusMessage, setStatusMessage] = useState<string>(en.editor.previewPane.startsOnDemand);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe === null) return;
    if (active && status === 'ready') iframe.removeAttribute('tabindex');
    else iframe.tabIndex = -1;
  }, [active, status]);

  useLayoutEffect(() => {
    if (!active) return;
    const iframe = iframeRef.current;
    if (iframe === null) return;

    const client = new RendererFrameClient({
      iframe,
      rendererUrl: '/renderer/',
      onReset: () => {
        setStatus('waiting');
        setStatusMessage(en.editor.previewPane.recovered);
      },
    });
    clientRef.current = client;

    return () => {
      client.dispose();
      completedRevision.current = -1;
      clientRef.current = undefined;
    };
  }, [active, attempt]);

  useLayoutEffect(() => {
    if (!active || pending) return;
    const client = clientRef.current;
    if (client === undefined) return;
    if (completedRevision.current === revision) return;
    client.invalidate(revision);

    // Keep the last valid diagram visible in the isolated frame, but revoke the
    // parent's export capability until this exact revision renders successfully.
    onSvgChange(undefined, revision);
    onError(undefined, revision);

    setStatus('rendering');
    setStatusMessage(
      composing
        ? en.editor.previewPane.composing
        : exampleDigest
          ? en.editor.previewPane.example
          : en.editor.previewPane.rendering,
    );
    if (composing) return;
    let cancelled = false;
    const render = () => {
      const started = performance.now();
      void client
        .render({ source, theme, revision })
        .then((result) => {
          if (cancelled || result.revision !== revision) return;
          // Exclude the first download from the slow-render heuristic.
          slowRender.current = completedRevision.current >= 0 && performance.now() - started > 250;
          completedRevision.current = revision;
          onSvgChange(result.svg, result.revision);
          onError(undefined, result.revision);
          setStatus('ready');
          setStatusMessage(
            result.diagramType === undefined
              ? en.editor.previewPane.ready
              : en.editor.previewPane.diagramReady(result.diagramType),
          );
        })
        .catch((reason: unknown) => {
          if (cancelled || (reason instanceof RendererOperationError && reason.code === 'stale'))
            return;
          const cause =
            reason instanceof Error ? reason : new Error(en.editor.previewPane.renderFailure);
          const error =
            cause instanceof RendererOperationError
              ? new Error(explainFailure(source, cause) + ' ' + cause.message)
              : cause;
          onSvgChange(undefined, revision);
          onError(error, revision);
          setStatus('error');
          setStatusMessage(error.message);
        });
    };
    let timer: number | undefined;
    if (!typing) render();
    else timer = window.setTimeout(render, source.length > 10000 || slowRender.current ? 280 : 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    active,
    pending,
    attempt,
    composing,
    typing,
    exampleDigest,
    onError,
    onSvgChange,
    revision,
    source,
    theme,
  ]);

  const runViewportCommand = (command: 'zoomIn' | 'zoomOut' | 'fit' | 'reset') => {
    const client = clientRef.current;
    if (client === undefined) return;
    let operation: ReturnType<RendererFrameClient['fit']>;
    switch (command) {
      case 'zoomIn':
        operation = client.zoomBy(1.2);
        break;
      case 'zoomOut':
        operation = client.zoomBy(1 / 1.2);
        break;
      case 'fit':
        operation = client.fit();
        break;
      case 'reset':
        operation = client.resetViewport();
        break;
    }
    void operation.catch(() => setStatusMessage(en.editor.previewPane.controlUnavailable));
  };

  const requestFullscreen = async () => {
    if (!canFullscreen) return;
    const client = clientRef.current;
    if (client === undefined) return;
    try {
      await client.requestFullscreen();
    } catch {
      setStatusMessage(en.editor.previewPane.fullscreenUnavailable);
    }
  };

  return (
    <section
      id={idPrefix + 'preview-panel'}
      role="tabpanel"
      class="editor-pane preview-pane"
      data-mobile-hidden={mobileHidden ? 'true' : 'false'}
      aria-labelledby={idPrefix + 'preview-tab'}
    >
      <div class="pane-header">
        <h2 class="pane-heading" id={idPrefix + 'preview-heading'}>
          {en.editor.preview}
        </h2>
        <div class="pane-actions" aria-label={en.editor.previewPane.controls}>
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={() => runViewportCommand('zoomOut')}
            aria-label={en.editor.zoomOut}
            title={en.editor.zoomOut}
            disabled={!active || status !== 'ready'}
          >
            <Icon name="minus" size={16} />
          </button>
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={() => runViewportCommand('zoomIn')}
            aria-label={en.editor.zoomIn}
            title={en.editor.zoomIn}
            disabled={!active || status !== 'ready'}
          >
            <Icon name="plus" size={16} />
          </button>
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={() => runViewportCommand('fit')}
            aria-label={en.editor.previewPane.fitDiagram}
            title={en.editor.previewPane.fitDiagram}
            disabled={!active || status !== 'ready'}
          >
            <Icon name="fit" size={16} />
          </button>
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={() => runViewportCommand('reset')}
            aria-label={en.editor.previewPane.resetView}
            title={en.editor.previewPane.resetView}
            disabled={!active || status !== 'ready'}
          >
            <Icon name="reset" size={16} />
          </button>
          <button
            class="icon-button icon-button--quiet"
            type="button"
            onClick={() => void requestFullscreen()}
            aria-label={en.editor.fullscreen}
            title={en.editor.fullscreen}
            disabled={!canFullscreen || !active || status !== 'ready'}
          >
            <Icon name="fullscreen" size={16} />
          </button>
        </div>
      </div>
      <div class="preview-stage">
        <iframe
          ref={iframeRef}
          class="preview-frame"
          src="about:blank"
          sandbox="allow-scripts"
          allow={canFullscreen ? 'fullscreen' : undefined}
          referrerPolicy="no-referrer"
          aria-hidden={active && status === 'ready' ? undefined : 'true'}
          title={en.editor.previewPane.frameTitle}
        />
        {exampleDigest && status !== 'ready' && status !== 'error' ? (
          <img
            key={exampleDigest}
            class="example-preview"
            alt={en.editor.previewPane.example}
            src={`/editor-examples/${exampleDigest}.svg`}
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        ) : null}
        {!active ? (
          <button class="preview-start-button" type="button" onClick={onActivate}>
            <Icon name="fit" size={18} />
            {en.editor.previewPane.render}
          </button>
        ) : null}
        <div class="render-state" data-state={status} role="status" aria-live="polite">
          {statusMessage}
          {status === 'error' && (
            <button
              class="button"
              type="button"
              onClick={() => setAttempt((current) => current + 1)}
            >
              {en.editor.previewPane.retry}
            </button>
          )}
        </div>
      </div>
      <div class={`pane-status${status === 'error' ? ' pane-status--error' : ''}`}>
        {status === 'error'
          ? en.editor.previewPane.invalidHint
          : en.editor.previewPane.interactionHint}
      </div>
    </section>
  );
}
