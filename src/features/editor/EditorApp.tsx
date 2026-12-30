import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';

import { DEFAULT_MERMAID_SOURCE } from '../../data/default-source';
import { copyText } from '@lib/browser/clipboard';
import {
  MAX_DOCUMENT_TITLE_LENGTH,
  MAX_DOCUMENT_SOURCE_LENGTH,
  createStandaloneEditorHostBridge,
  createDiagramDocument,
  documentToShareEnvelope,
  shareEnvelopeToDocument,
  updateDiagramDocument,
  type DiagramBackground,
  type DiagramDocumentV1,
  type DiagramRepository,
  type EditorHostBridge,
} from '@lib/documents';
import {
  createSourceDownload,
  downloadBlob,
  importDiagramFile,
  normalizeMermaidSource,
  type MermaidSourceNormalizationReport,
} from '@lib/import-export';
import { clearList, rememberTemplate } from './template-preferences';
import type { PickerItem } from './picker-index';
import type { PngScale } from '@lib/rendering/constants';
import type { SanitizedSvg } from '@lib/rendering/sanitize';
import { MAX_SHARE_URL_LENGTH } from '@lib/share/constants';
import { ShareCodecError } from '@lib/share/errors';
import { SourceError } from './source-errors';
import {
  AutosaveCoordinator,
  DeleteUndoManager,
  IndexedDbDiagramRepository,
  RevisionConflictError,
  clearRecoveryJournal,
  readRecoveryJournal,
  writeRecoveryJournal,
  type AutosaveSnapshot,
  type UndoableDeletion,
} from '@lib/storage';

import { en } from '../../i18n/en';
import { publicHref } from '../../lib/site/origins';
import type { SourceTransformation } from './CodeEditor';
import { DocumentLibrary } from './DocumentLibrary';
import { ExportDialog } from './ExportDialog';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { PreviewPane } from './PreviewPane';
import { ShareDialog } from './ShareDialog';
import { SourcePane } from './SourcePane';
import { TemplateUsagePreference } from './TemplateUsagePreference';
import { VolatileDiagramRepository } from './VolatileDiagramRepository';
import { InterfaceMode, ThemeButton, ThemeDialog } from './ThemeControls';
import { usePaneResize } from './usePaneResize';
import { parseLaunch, consumedLaunch, resolveExample, type EditorTool } from './launch';

type Picker = typeof import('./TemplateDialog').TemplatePicker;
type Guided = import('./GuidedSession').GuidedComponent;
type Session =
  | { kind: 'loading'; slug: string }
  | { kind: 'failed'; slug: string }
  | { kind: 'direct'; slug: string; title: string; source: string }
  | { kind: 'guided'; slug: string; Component: Guided; digest: string };

function recordCreation(slug: string, durable: boolean) {
  rememberTemplate(slug);
  if (durable && import.meta.env.PUBLIC_TELEMETRY_MODE === 'aggregate') {
    void import('@lib/telemetry/reporter')
      .then(({ recordTemplateApplied }) => recordTemplateApplied(slug))
      .catch(() => undefined);
  }
}

type MobilePane = 'source' | 'preview';
type StorageMode = 'indexeddb' | 'volatile';
type DialogName = 'theme' | 'templates' | 'share' | 'export' | 'clear' | 'vitals' | undefined;

interface ToastState {
  readonly id: number;
  readonly message: string;
  readonly tone?: 'default' | 'error';
}

interface ConflictState {
  readonly local: DiagramDocumentV1;
  readonly stored: DiagramDocumentV1;
}

interface EditorRepository extends DiagramRepository {
  clear(): Promise<void>;
  close?(): Promise<void>;
  subscribe?: IndexedDbDiagramRepository['subscribe'];
}

export interface EditorAppProps {
  readonly hostBridge?: EditorHostBridge;
}

const standaloneHostBridge = createStandaloneEditorHostBridge();
const TEMPLATE_RETRY_SESSION_KEY = 'open-mermaid:retry-template-catalog';
const SELECTED_DOCUMENT_KEY = 'open-mermaid:active-document';

function sameEditableContent(left: DiagramDocumentV1, right: DiagramDocumentV1): boolean {
  return (
    left.title === right.title &&
    left.source === right.source &&
    left.appearance.theme === right.appearance.theme &&
    left.appearance.background === right.appearance.background
  );
}

function errorMessage(error: unknown, fallback: string = en.editor.shell.genericError): string {
  return error instanceof Error && error.message.length > 0 ? error.message : fallback;
}

function normalizationCount(
  entries: MermaidSourceNormalizationReport['changes' | 'warnings'],
): number {
  return entries.reduce((total, entry) => total + entry.count, 0);
}

function hasMultipleMermaidBlocks(report: MermaidSourceNormalizationReport): boolean {
  return report.warnings.some(({ code }) => code === 'multiple-mermaid-blocks');
}

function cleanupSummary(
  kind: 'paste' | 'source',
  report: MermaidSourceNormalizationReport,
): string {
  const fixes = normalizationCount(report.changes);
  const warnings = normalizationCount(report.warnings);
  return kind === 'paste'
    ? en.editor.messages.pastedSourceCleaned(fixes, warnings)
    : en.editor.messages.sourceCleaned(fixes, warnings);
}

function titleWithSuffix(title: string, suffix: string): string {
  const available = Math.max(0, MAX_DOCUMENT_TITLE_LENGTH - suffix.length);
  return `${title.slice(0, available).trimEnd()}${suffix}`;
}

function diagnosticFromError(error: Error | undefined) {
  if (error === undefined) return undefined;
  return error instanceof SourceError ? error.diagnostic : { message: error.message };
}

export function EditorApp({ hostBridge = standaloneHostBridge }: EditorAppProps) {
  const [documents, setDocuments] = useState<DiagramDocumentV1[]>([]);
  const [draft, setDraft] = useState<DiagramDocumentV1>();
  const [ready, setReady] = useState(false);
  const [storageMode, setStorageMode] = useState<StorageMode>('indexeddb');
  const [saveSnapshot, setSaveSnapshot] = useState<AutosaveSnapshot>({ state: 'idle' });
  const [query, setQuery] = useState('');
  const [templateCatalog, setTemplateCatalog] = useState<readonly PickerItem[]>();
  const [PickerView, setPickerView] = useState<Picker>();
  const [session, setSession] = useState<Session>();
  const [snapshotFailed, setSnapshotFailed] = useState(false);
  const dirtyForm = useRef(false);
  const choiceEpoch = useRef(0);
  const [templateCatalogError, setTemplateCatalogError] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>('source');
  const [dialog, setDialog] = useState<DialogName>();
  const [Vitals, setVitals] = useState<typeof import('./EditorVitals').EditorVitals>();
  const [shareUrl, setShareUrl] = useState<string>();
  const [shareError, setShareError] = useState<string>();
  const [sanitizedSvg, setSanitizedSvg] = useState<SanitizedSvg>();
  const [renderError, setRenderError] = useState<Error>();
  const [renderRevision, setRenderRevision] = useState(0);
  const [rendererActive, setRendererActive] = useState(false);
  const [preparingExample, setPreparingExample] = useState(false);
  const [typing, setTyping] = useState(false);
  const [composing, setComposing] = useState(false);
  const [tool, setTool] = useState<EditorTool>();
  const [ToolLauncher, setToolLauncher] = useState<typeof import('./ToolLauncher').ToolLauncher>();
  const [exampleDigest, setExampleDigest] = useState<string>();
  const [retryLaunch, setRetryLaunch] = useState(false);
  const [pngScale, setPngScale] = useState<PngScale>(2);
  const [exportBusy, setExportBusy] = useState(false);
  const [conflict, setConflict] = useState<ConflictState>();
  const [toast, setToast] = useState<ToastState>();
  const [undoDeletions, setUndoDeletions] = useState<UndoableDeletion[]>([]);

  const repositoryRef = useRef<EditorRepository>();
  const autosaveRef = useRef<AutosaveCoordinator>();
  const deleteUndoRef = useRef<DeleteUndoManager>();
  const savedRevisionsRef = useRef(new Map<string, number>());
  const activeIdRef = useRef<string>();
  const dirtyRef = useRef(false);
  const draftRef = useRef<DiagramDocumentV1>();
  const launchHash = useRef('');
  const renderRevisionRef = useRef(0);
  const toastSequenceRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const libraryButtonRef = useRef<HTMLButtonElement>(null);
  const libraryWasOpenRef = useRef(false);
  const templateCatalogPromiseRef = useRef<Promise<readonly PickerItem[]>>();
  const { sourcePercent, dragging, separatorProps } = usePaneResize();
  const settingsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: Event) => {
      const menu = settingsRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target))
        menu.open = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const menu = settingsRef.current;
      if (event.key === 'Escape' && menu?.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, []);

  const loadTemplateCatalog = useCallback((): Promise<readonly PickerItem[]> => {
    if (templateCatalogPromiseRef.current !== undefined) {
      return templateCatalogPromiseRef.current;
    }
    setTemplateCatalogError(false);
    templateCatalogPromiseRef.current = Promise.all([
      import('./picker-index'),
      import('./TemplateDialog'),
    ])
      .then(([{ pickerItems }, { TemplatePicker }]) => {
        setPickerView(() => TemplatePicker);
        setTemplateCatalog(pickerItems);
        return pickerItems;
      })
      .catch((error: unknown) => {
        templateCatalogPromiseRef.current = undefined;
        setTemplateCatalogError(true);
        throw error;
      });
    return templateCatalogPromiseRef.current;
  }, []);

  const closeSession = useCallback(() => {
    choiceEpoch.current++;
    dirtyForm.current = false;
    setSnapshotFailed(false);
    setSession(undefined);
    const url = new URL(location.href);
    if (parseLaunch(url).kind === 'customize') history.replaceState(null, '', consumedLaunch(url));
  }, []);

  const commitDraft = useCallback((document: DiagramDocumentV1) => {
    draftRef.current = document;
    if (activeIdRef.current !== document.id) {
      activeIdRef.current = document.id;
      try {
        sessionStorage.setItem(SELECTED_DOCUMENT_KEY, document.id);
      } catch {
        // In restricted browsers the latest local document remains the fallback.
      }
    }
    setDraft(document);
  }, []);

  const showToast = useCallback((message: string, options: Pick<ToastState, 'tone'> = {}) => {
    toastSequenceRef.current += 1;
    setToast({ id: toastSequenceRef.current, message, ...options });
  }, []);

  useEffect(() => {
    if (!tool) return;
    let cancelled = false;
    void import('./ToolLauncher')
      .then(({ ToolLauncher: Launcher }) => {
        if (!cancelled) setToolLauncher(() => Launcher);
      })
      .catch(() => {
        if (cancelled) return;
        setTool(undefined);
        showToast('Could not load this tool. Reopen the tool link to retry.', { tone: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [tool, showToast]);

  useEffect(() => {
    if (toast === undefined) return;
    const timer = window.setTimeout(
      () => setToast((current) => (current?.id === toast.id ? undefined : current)),
      8_000,
    );
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (libraryWasOpenRef.current && !libraryOpen) libraryButtonRef.current?.focus();
    libraryWasOpenRef.current = libraryOpen;
  }, [libraryOpen]);

  useEffect(() => {
    let retryRequested = false;
    try {
      retryRequested = sessionStorage.getItem(TEMPLATE_RETRY_SESSION_KEY) === 'true';
      sessionStorage.removeItem(TEMPLATE_RETRY_SESSION_KEY);
    } catch {
      // Optional recovery state must not block the standalone editor.
    }
    if (!retryRequested) return;
    setDialog('templates');
    void loadTemplateCatalog().catch(() => undefined);
  }, [loadTemplateCatalog]);

  const replaceDocumentInList = useCallback((document: DiagramDocumentV1) => {
    setDocuments((current) => {
      const without = current.filter(({ id }) => id !== document.id);
      return [document, ...without].sort((left, right) =>
        right.updatedAt.localeCompare(left.updatedAt),
      );
    });
  }, []);

  const invalidateRenderedOutput = useCallback((isTyping = false) => {
    setTyping(isTyping);
    if (!isTyping) setComposing(false);
    setExampleDigest(undefined);
    renderRevisionRef.current += 1;
    setRenderRevision(renderRevisionRef.current);
    setSanitizedSvg(undefined);
    setRenderError(undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let persistPendingDraft: (() => void) | undefined;
    let persistWhenHidden: (() => void) | undefined;

    const initialize = async () => {
      const initialUrl = new URL(location.href);
      const launch = parseLaunch(initialUrl);
      const requestedExample =
        launch.kind === 'template' || launch.kind === 'guide'
          ? import('./example-index')
              .then(({ exampleIndex }) => resolveExample(launch, exampleIndex))
              .catch(() => null)
          : undefined;
      if (requestedExample) setPreparingExample(true);
      let repository: EditorRepository = new IndexedDbDiagramRepository();
      let mode: StorageMode = 'indexeddb';
      let initialDocuments: DiagramDocumentV1[];

      try {
        initialDocuments = await repository.list();
        if (
          repository instanceof IndexedDbDiagramRepository &&
          repository.lastSkippedRecordCount > 0
        ) {
          showToast(en.editor.messages.unreadableRecords(repository.lastSkippedRecordCount), {
            tone: 'error',
          });
        }
      } catch {
        await repository.close?.();
        repository = new VolatileDiagramRepository();
        mode = 'volatile';
        initialDocuments = [];
      }

      const putDuringBootstrap = async (document: DiagramDocumentV1) => {
        try {
          await repository.put(document);
        } catch (error) {
          if (mode === 'volatile') throw error;
          await repository.close?.();
          repository = new VolatileDiagramRepository();
          mode = 'volatile';
          initialDocuments = [];
          await repository.put(document);
        }
      };

      const isCancelled = () => cancelled;
      if (isCancelled()) {
        await repository.close?.();
        return;
      }

      const recoveryEntry = readRecoveryJournal();
      if (recoveryEntry !== undefined) {
        const pendingRecovery = recoveryEntry.document;
        const stored = initialDocuments.find(({ id }) => id === pendingRecovery.id);
        if (stored !== undefined && sameEditableContent(stored, pendingRecovery)) {
          clearRecoveryJournal(pendingRecovery);
        } else {
          const canRestoreOriginal =
            stored === undefined || stored.revision === recoveryEntry.expectedRevision;
          const recovered = canRestoreOriginal
            ? {
                ...pendingRecovery,
                revision: stored === undefined ? 0 : stored.revision + 1,
                updatedAt: new Date().toISOString(),
              }
            : createDiagramDocument({
                title: titleWithSuffix(pendingRecovery.title, en.editor.shell.recoveredSuffix),
                source: pendingRecovery.source,
                appearance: pendingRecovery.appearance,
                createdWithMermaid: pendingRecovery.createdWithMermaid,
              });
          await putDuringBootstrap(recovered);
          initialDocuments = [
            recovered,
            ...initialDocuments.filter(({ id }) => id !== recovered.id),
          ];
          if (mode === 'indexeddb') clearRecoveryJournal(pendingRecovery);
          showToast(en.editor.messages.recoveredEdits);
        }
      }

      // Prefer the current tab's selection over modification order on failure.
      let selected: DiagramDocumentV1 | undefined;
      if (!recoveryEntry && mode === 'indexeddb') {
        try {
          const id = sessionStorage.getItem(SELECTED_DOCUMENT_KEY);
          selected = initialDocuments.find((item) => item.id === id);
        } catch {
          // Storage permissions must not prevent opening an example.
        }
      }
      const example = requestedExample ? await requestedExample : undefined;
      if (isCancelled()) {
        await repository.close?.();
        return;
      }
      // A share may supersede the example before its module becomes available.
      const url = new URL(location.href);
      launchHash.current = url.hash;
      const currentLaunch = parseLaunch(url);
      const consumeLaunch = () => {
        if (location.href !== url.href) return;
        history.replaceState(null, '', consumedLaunch(url));
        launchHash.current = location.hash;
      };
      const storeIncoming = async (document: DiagramDocumentV1) => {
        // A first write can fail even after listing an empty database succeeded.
        // Only fall back to a temporary workspace if there is no work to displace.
        if (initialDocuments.length === 0) await putDuringBootstrap(document);
        else await repository.put(document);
        initialDocuments.unshift(document);
        selected = document;
      };
      if (currentLaunch.kind === 'share') {
        try {
          const { decodeShareHash } = await import('@lib/share/codec');
          const shared = shareEnvelopeToDocument(decodeShareHash(url.hash));
          await storeIncoming(shared);
          if (mode === 'indexeddb') consumeLaunch();
          showToast(en.editor.messages.sharedSnapshotOpened);
        } catch (error) {
          showToast(errorMessage(error, en.editor.messages.shareLinkOpenFailed), {
            tone: 'error',
          });
        }
      } else if (currentLaunch.kind === 'tool') {
        setTool(currentLaunch.tool);
        consumeLaunch();
      } else if (currentLaunch.kind === 'customize') {
        setSession({ kind: 'loading', slug: currentLaunch.slug });
      } else if (currentLaunch.kind === 'invalid') {
        showToast(en.editor.messages.unknownExample, { tone: 'error' });
      } else if (requestedExample) {
        if (example === null) setRetryLaunch(true);
        else if (!example) showToast(en.editor.messages.unknownExample, { tone: 'error' });
        else {
          try {
            const draftFromExample = createDiagramDocument({
              title: example.title,
              source: example.source,
            });
            await storeIncoming(draftFromExample);
            setRendererActive(true);
            setMobilePane('preview');
            setExampleDigest(example.digest);
            if (mode === 'indexeddb') {
              consumeLaunch();
              if (example.kind === 'template') recordCreation(example.slug, true);
              showToast(
                example.kind === 'template'
                  ? en.editor.messages.createdFromTemplate(example.title)
                  : en.editor.messages.guideOpened,
              );
            }
          } catch {
            setRetryLaunch(true);
          }
        }
      }

      if (initialDocuments.length === 0) {
        const starter = createDiagramDocument({
          title: en.editor.shell.welcomeDiagram,
          source: DEFAULT_MERMAID_SOURCE,
        });
        await putDuringBootstrap(starter);
        initialDocuments = [starter];
      }

      const first = selected ?? initialDocuments[0];
      if (first === undefined) return;
      for (const document of initialDocuments)
        savedRevisionsRef.current.set(document.id, document.revision);

      repositoryRef.current = repository;
      setStorageMode(mode);
      setDocuments(initialDocuments);
      commitDraft(first);
      setReady(true);

      const autosave = new AutosaveCoordinator({
        delayMs: 550,
        onStateChange: (snapshot) => {
          setSaveSnapshot(snapshot);
          if (snapshot.state === 'idle') dirtyRef.current = false;
          if (
            snapshot.state === 'error' &&
            snapshot.error instanceof RevisionConflictError &&
            draftRef.current !== undefined
          ) {
            setConflict({ local: draftRef.current, stored: snapshot.error.storedDocument });
          }
        },
        save: async (nextDraft) => {
          const stored = await repository.get(nextDraft.id);
          const expectedRevision = savedRevisionsRef.current.get(nextDraft.id);
          if (stored === undefined && expectedRevision !== undefined) {
            throw new Error(en.editor.messages.removedInAnotherTab);
          }
          if (
            stored !== undefined &&
            expectedRevision !== undefined &&
            stored.revision !== expectedRevision
          ) {
            throw new RevisionConflictError(nextDraft, stored);
          }
          const persisted: DiagramDocumentV1 = {
            ...nextDraft,
            revision: stored === undefined ? 0 : stored.revision + 1,
            updatedAt: new Date().toISOString(),
          };
          await repository.put(persisted);
          clearRecoveryJournal(nextDraft);
          savedRevisionsRef.current.set(persisted.id, persisted.revision);
          replaceDocumentInList(persisted);
          const current = draftRef.current;
          if (current?.id === persisted.id) {
            const synchronized = sameEditableContent(current, persisted)
              ? persisted
              : { ...current, revision: persisted.revision };
            // Preact state setters may replace another update queued in the same
            // event turn. Keep the synchronous draft ref authoritative so a
            // completed older save can never roll back newer typing.
            commitDraft(synchronized);
          }
        },
      });
      autosaveRef.current = autosave;
      deleteUndoRef.current = new DeleteUndoManager(repository);

      persistPendingDraft = () => {
        void autosave.flush().catch(() => {
          // The visible save state remains the recovery path while the page is open.
        });
      };
      persistWhenHidden = () => {
        if (document.visibilityState === 'hidden') persistPendingDraft?.();
      };
      window.addEventListener('pagehide', persistPendingDraft, { capture: true });
      document.addEventListener('visibilitychange', persistWhenHidden);

      if (repository.subscribe !== undefined) {
        unsubscribe = repository.subscribe((event) => {
          if (event.origin !== 'external') return;
          void (async () => {
            const refreshed = await repository.list();
            setDocuments(refreshed);
            const eventId = event.id;
            if (event.kind === 'put' && eventId !== undefined && eventId === activeIdRef.current) {
              const stored = await repository.get(eventId);
              const local = draftRef.current;
              if (stored === undefined || local === undefined) return;
              if (dirtyRef.current) setConflict({ local, stored });
              else {
                savedRevisionsRef.current.set(stored.id, stored.revision);
                commitDraft(stored);
                invalidateRenderedOutput();
              }
            }
            const activeWasRemoved =
              (event.kind === 'delete' && event.id === activeIdRef.current) ||
              event.kind === 'clear';
            if (activeWasRemoved) {
              const local = draftRef.current;
              const preserveLocalChanges = dirtyRef.current && local !== undefined;
              await autosave.cancelAndWait();

              let replacement = refreshed[0];
              if (preserveLocalChanges) {
                replacement = createDiagramDocument({
                  title: titleWithSuffix(local.title, en.editor.shell.recoveredCopySuffix),
                  source: local.source,
                  appearance: local.appearance,
                  createdWithMermaid: local.createdWithMermaid,
                });
                await repository.put(replacement);
                clearRecoveryJournal(local);
              } else if (replacement === undefined) {
                replacement = createDiagramDocument({
                  title: en.editor.shell.welcomeDiagram,
                  source: DEFAULT_MERMAID_SOURCE,
                });
                await repository.put(replacement);
              }

              savedRevisionsRef.current.set(replacement.id, replacement.revision);
              setDocuments(await repository.list());
              commitDraft(replacement);
              dirtyRef.current = false;
              invalidateRenderedOutput();
              showToast(
                preserveLocalChanges
                  ? en.editor.messages.anotherTabRemovedDiagram
                  : en.editor.messages.anotherTabClearedData,
                { tone: 'error' },
              );
            }
          })().catch((error: unknown) => showToast(errorMessage(error), { tone: 'error' }));
        });
      }

      if (mode === 'volatile') {
        showToast(en.editor.messages.volatileStorage, { tone: 'error' });
      }
    };

    void initialize().catch((error: unknown) => {
      showToast(errorMessage(error, en.editor.messages.initializationFailed), { tone: 'error' });
      setReady(true);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
      if (persistPendingDraft !== undefined) {
        window.removeEventListener('pagehide', persistPendingDraft, { capture: true });
      }
      if (persistWhenHidden !== undefined) {
        document.removeEventListener('visibilitychange', persistWhenHidden);
      }
      const autosave = autosaveRef.current;
      const repository = repositoryRef.current;
      void (async () => {
        try {
          await autosave?.flush();
        } catch {
          // A page transition cannot present recovery UI; keep the last stored revision.
        } finally {
          autosave?.dispose();
          await repository?.close?.();
        }
      })();
      deleteUndoRef.current?.dispose();
    };
  }, [commitDraft, invalidateRenderedOutput, replaceDocumentInList, showToast]);

  const filteredDocuments = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (normalized.length === 0) return documents;
    return documents.filter((document) =>
      `${document.title}\n${document.source}`.toLocaleLowerCase().includes(normalized),
    );
  }, [documents, query]);

  const mutateDraft = useCallback(
    (patch: Parameters<typeof updateDiagramDocument>[1]) => {
      const current = draftRef.current;
      if (current === undefined) return;
      const next = updateDiagramDocument(current, patch);
      commitDraft(next);
      dirtyRef.current = true;
      replaceDocumentInList(next);
      if (repositoryRef.current instanceof IndexedDbDiagramRepository) {
        writeRecoveryJournal(next, savedRevisionsRef.current.get(next.id));
      }
      autosaveRef.current?.schedule(next);
      // PNG background is applied to the canvas, never to the rendered SVG.
      if (patch.source !== undefined || next.appearance.theme !== current.appearance.theme) {
        invalidateRenderedOutput(patch.source !== undefined);
      }
    },
    [commitDraft, invalidateRenderedOutput, replaceDocumentInList],
  );

  const flushAutosave = useCallback(async (): Promise<boolean> => {
    try {
      await autosaveRef.current?.flush();
      return true;
    } catch (error) {
      if (error instanceof RevisionConflictError && draftRef.current !== undefined) {
        setConflict({ local: draftRef.current, stored: error.storedDocument });
      }
      showToast(errorMessage(error, en.editor.messages.saveFailed), { tone: 'error' });
      return false;
    }
  }, [showToast]);

  const retryTemplateCatalog = useCallback(() => {
    void (async () => {
      if (storageMode === 'volatile') {
        showToast(en.editor.templateDialog.retryUnavailable, { tone: 'error' });
        return;
      }
      if (!(await flushAutosave())) return;
      setTemplateCatalogError(false);
      const url = new URL(location.href);
      const launch = parseLaunch(url);
      if (session?.kind === 'failed' && launch.kind === 'plain') {
        // A picker selection has no launch URL. Retry only the public template ID.
        url.searchParams.set('customize', session.slug);
        location.replace(url.href);
        return;
      }
      try {
        if (launch.kind === 'plain') sessionStorage.setItem(TEMPLATE_RETRY_SESSION_KEY, 'true');
      } catch {
        // Reload still lets the user reopen templates manually if session storage is unavailable.
      }
      location.reload();
    })();
  }, [flushAutosave, session, showToast, storageMode]);

  const createDocument = useCallback(
    async (
      options: Parameters<typeof createDiagramDocument>[0] = {},
    ): Promise<DiagramDocumentV1 | undefined> => {
      if (!(await flushAutosave())) return undefined;
      const repository = repositoryRef.current;
      if (repository === undefined) return undefined;
      try {
        const document = createDiagramDocument({ source: DEFAULT_MERMAID_SOURCE, ...options });
        await repository.put(document);
        savedRevisionsRef.current.set(document.id, document.revision);
        replaceDocumentInList(document);
        commitDraft(document);
        dirtyRef.current = false;
        setRendererActive(true);
        invalidateRenderedOutput();
        setLibraryOpen(false);
        return document;
      } catch (error) {
        showToast(errorMessage(error, en.editor.messages.createFailed), { tone: 'error' });
        return undefined;
      }
    },
    [commitDraft, flushAutosave, invalidateRenderedOutput, replaceDocumentInList, showToast],
  );

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const openSnapshot = async (url: URL) => {
      const superseded = () => cancelled || location.href !== url.href;
      try {
        const { decodeShareHash } = await import('@lib/share/codec');
        if (superseded()) return;
        const shared = shareEnvelopeToDocument(decodeShareHash(url.hash));
        if (dirtyForm.current && !window.confirm(en.editor.templateDialog.discard)) {
          url.hash = '';
          history.replaceState(null, '', url);
          launchHash.current = '';
          return;
        }
        // Keep the form mounted until the incoming snapshot has a home.
        // A failed flush or write must not discard either draft.
        const created = await createDocument(shared);
        if (superseded()) return;
        if (!created) {
          setSnapshotFailed(true);
          return;
        }
        closeSession();
        setDialog(undefined);
        setRetryLaunch(false);
        setMobilePane('source');
        if (storageMode === 'indexeddb') {
          history.replaceState(null, '', consumedLaunch(url));
          launchHash.current = location.hash;
          showToast(en.editor.messages.sharedSnapshotOpened);
        } else showToast(en.editor.messages.volatileStorage, { tone: 'error' });
      } catch (error) {
        if (!superseded()) {
          setSnapshotFailed(true);
          showToast(errorMessage(error, en.editor.messages.shareLinkOpenFailed), { tone: 'error' });
        }
      }
    };
    const onNavigation = () => {
      const url = new URL(location.href);
      if (launchHash.current === url.hash) return;
      setSnapshotFailed(false);
      launchHash.current = url.hash;
      if (parseLaunch(url).kind === 'share') void openSnapshot(url);
    };
    window.addEventListener('hashchange', onNavigation);
    onNavigation();
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', onNavigation);
    };
  }, [closeSession, createDocument, ready, showToast, storageMode]);

  const selectDocument = useCallback(
    async (id: string) => {
      if (id === draftRef.current?.id) {
        setLibraryOpen(false);
        return;
      }
      if (!(await flushAutosave())) return;
      const repository = repositoryRef.current;
      if (repository === undefined) return;
      try {
        const selected = await repository.get(id);
        if (selected === undefined) throw new Error(en.editor.messages.missingDocument);
        savedRevisionsRef.current.set(id, selected.revision);
        commitDraft(selected);
        dirtyRef.current = false;
        setRendererActive(true);
        invalidateRenderedOutput();
        setLibraryOpen(false);
      } catch (error) {
        showToast(errorMessage(error), { tone: 'error' });
      }
    },
    [commitDraft, flushAutosave, invalidateRenderedOutput, showToast],
  );

  const duplicateDocument = useCallback(
    (document: DiagramDocumentV1) => {
      void createDocument({
        title: titleWithSuffix(document.title, en.editor.shell.copySuffix),
        source: document.source,
        appearance: document.appearance,
        createdWithMermaid: document.createdWithMermaid,
      });
    },
    [createDocument],
  );

  const deleteDocument = useCallback(
    async (document: DiagramDocumentV1) => {
      if (document.id === draftRef.current?.id && !(await flushAutosave())) return;
      const manager = deleteUndoRef.current;
      const repository = repositoryRef.current;
      if (manager === undefined || repository === undefined) return;
      try {
        const deletion = await manager.delete(document.id);
        if (deletion === undefined) return;
        const remaining = await repository.list();
        setDocuments(remaining);
        if (document.id === draftRef.current?.id) {
          const next = remaining[0];
          if (next === undefined) await createDocument();
          else {
            commitDraft(next);
            dirtyRef.current = false;
            invalidateRenderedOutput();
          }
        }
        setUndoDeletions((current) => [...current, deletion]);
        showToast(en.editor.messages.deleted(deletion.title));
      } catch (error) {
        showToast(errorMessage(error, en.editor.messages.deleteFailed), { tone: 'error' });
      }
    },
    [commitDraft, createDocument, flushAutosave, invalidateRenderedOutput, showToast],
  );

  const undoDeletion = useCallback(
    async (deletion: UndoableDeletion) => {
      const manager = deleteUndoRef.current;
      const repository = repositoryRef.current;
      if (manager === undefined || repository === undefined) return;
      try {
        const restored = await manager.undo(deletion.token);
        if (!restored) return;
        setDocuments(await repository.list());
        setUndoDeletions((current) => current.filter(({ token }) => token !== deletion.token));
        showToast(en.editor.messages.restored(deletion.title));
      } catch (error) {
        showToast(errorMessage(error, en.editor.messages.restoreFailed), {
          tone: 'error',
        });
      }
    },
    [showToast],
  );

  const dismissDeletion = useCallback((deletion: UndoableDeletion) => {
    deleteUndoRef.current?.dismiss(deletion.token);
    setUndoDeletions((current) => current.filter(({ token }) => token !== deletion.token));
  }, []);

  const handleSourceChange = useCallback(
    (source: string) => {
      if (source.length > MAX_DOCUMENT_SOURCE_LENGTH) {
        showToast(en.editor.messages.sourceLimit(MAX_DOCUMENT_SOURCE_LENGTH), { tone: 'error' });
        return;
      }
      setRendererActive(true);
      mutateDraft({ source });
    },
    [mutateDraft, showToast],
  );

  const handleExternalPaste = useCallback(
    (source: string): SourceTransformation => {
      try {
        const normalized = normalizeMermaidSource(source);
        if (hasMultipleMermaidBlocks(normalized.report)) {
          showToast(en.editor.messages.pasteHasMultipleBlocks);
          return { kind: 'passthrough' };
        }
        const warnings = normalizationCount(normalized.report.warnings);
        if (normalized.report.changed) {
          return {
            kind: 'replace',
            source: normalized.source,
            announcement: cleanupSummary('paste', normalized.report),
          };
        }
        if (warnings > 0) showToast(en.editor.messages.pastedSourceNeedsReview(warnings));
        return { kind: 'passthrough' };
      } catch {
        showToast(en.editor.messages.pasteCleanupFailed, { tone: 'error' });
        return { kind: 'reject' };
      }
    },
    [showToast],
  );

  const handleNormalizeSource = useCallback(
    (source: string): SourceTransformation => {
      try {
        const normalized = normalizeMermaidSource(source);
        if (hasMultipleMermaidBlocks(normalized.report)) {
          showToast(en.editor.messages.sourceHasMultipleBlocks);
          return { kind: 'reject' };
        }
        if (!normalized.report.changed) {
          const warnings = normalizationCount(normalized.report.warnings);
          showToast(
            warnings === 0
              ? en.editor.messages.sourceAlreadyClean
              : en.editor.messages.sourceNeedsReview(warnings),
          );
          return { kind: 'reject' };
        }
        return {
          kind: 'replace',
          source: normalized.source,
          announcement: cleanupSummary('source', normalized.report),
        };
      } catch (error) {
        showToast(errorMessage(error, en.editor.messages.cleanupFailed), { tone: 'error' });
        return { kind: 'reject' };
      }
    },
    [showToast],
  );

  const handlePasteLimit = useCallback(() => {
    showToast(en.editor.messages.sourceLimit(MAX_DOCUMENT_SOURCE_LENGTH), { tone: 'error' });
  }, [showToast]);

  useEffect(() => {
    if (!ready || session?.kind !== 'loading') return;
    const { slug } = session;
    // The picker can dispatch a delayed native close after this load begins.
    // Only cancellation of this guided session invalidates its own imports.
    const load = new AbortController();
    const superseded = () => load.signal.aborted;
    void (async () => {
      const { exampleIndex } = await import('./example-index');
      const example = resolveExample({ kind: 'template', slug }, exampleIndex);
      if (superseded()) return;
      if (example?.slug !== slug) {
        closeSession();
        showToast(en.editor.messages.unknownExample, { tone: 'error' });
        return;
      }
      const { findCustomizer } = await import('./customizers');
      if (superseded()) return;
      const form = findCustomizer(slug);
      if (!form) {
        setSession({ kind: 'direct', slug, title: example.title, source: example.source });
        return;
      }
      const GuidedSession = await form.load();
      if (!superseded())
        setSession({ kind: 'guided', slug, Component: GuidedSession, digest: example.digest });
    })().catch(() => {
      if (!superseded()) setSession({ kind: 'failed', slug });
    });
    return () => {
      load.abort();
    };
  }, [ready, session, showToast, closeSession]);

  const creating = useRef(false);
  const applyTemplate = useCallback(
    async (slug: string, input: { title: string; source: string }) => {
      if (creating.current) return false;
      creating.current = true;
      try {
        const created = await createDocument(input);
        if (!created) return false;
        recordCreation(slug, repositoryRef.current instanceof IndexedDbDiagramRepository);
        setDialog(undefined);
        closeSession();
        setMobilePane('preview');
        return true;
      } finally {
        creating.current = false;
      }
    },
    [createDocument, closeSession],
  );

  const handleTemplate = useCallback(
    async (slug: string, customize: boolean) => {
      if (customize) {
        setDialog(undefined);
        setSession({ kind: 'loading', slug });
        return true;
      }
      const epoch = ++choiceEpoch.current;
      try {
        const { exampleIndex } = await import('./example-index');
        if (epoch !== choiceEpoch.current) return false;
        const item = resolveExample({ kind: 'template', slug }, exampleIndex);
        if (item) return await applyTemplate(slug, { title: item.title, source: item.source });
      } catch {
        setTemplateCatalogError(true);
      }
      return false;
    },
    [applyTemplate],
  );

  const handleImport = useCallback(
    async (input: HTMLInputElement) => {
      const file = input.files?.[0];
      input.value = '';
      if (file === undefined) return;
      try {
        const imported = await importDiagramFile(file);
        const created = await createDocument({ title: imported.title, source: imported.source });
        if (created !== undefined) {
          const fixes = normalizationCount(imported.normalization.changes);
          const warnings = normalizationCount(imported.normalization.warnings);
          showToast(
            imported.normalization.changed
              ? en.editor.messages.importedAndCleaned(file.name, fixes, warnings)
              : warnings > 0
                ? en.editor.messages.importedWithReview(file.name, warnings)
                : en.editor.messages.imported(file.name),
          );
        }
      } catch (error) {
        showToast(errorMessage(error, en.editor.messages.importFailed), { tone: 'error' });
      }
    },
    [createDocument, showToast],
  );

  const downloadSource = useCallback(() => {
    const current = draftRef.current;
    if (current === undefined) return;
    try {
      const download = createSourceDownload(current);
      downloadBlob(download.blob, download.filename);
    } catch (error) {
      showToast(errorMessage(error, en.editor.messages.sourceExportFailed), { tone: 'error' });
    }
  }, [showToast]);

  const openShareDialog = useCallback(async () => {
    const current = draftRef.current;
    if (current === undefined) return;
    try {
      const { encodeShareHash } = await import('@lib/share/codec');
      const hash = encodeShareHash(documentToShareEnvelope(current));
      const url = new URL('/editor/', location.origin);
      url.hash = hash.slice(1);
      if (url.href.length > MAX_SHARE_URL_LENGTH) {
        throw new ShareCodecError('url_too_large', en.editor.messages.shareUrlTooLarge);
      }
      setShareUrl(url.href);
      setShareError(undefined);
    } catch (error) {
      setShareUrl(undefined);
      setShareError(errorMessage(error, en.editor.messages.shareTooLarge));
    }
    setDialog('share');
  }, []);

  const clearLocalData = useCallback(async () => {
    const repository = repositoryRef.current;
    if (repository === undefined) return;
    try {
      const { clearLocalVitalsHistory } = await import('@lib/performance/repository');
      await autosaveRef.current?.cancelAndWait();
      await clearLocalVitalsHistory();
      const sharingCleared =
        import.meta.env.PUBLIC_TELEMETRY_MODE !== 'aggregate' ||
        (await import('@lib/telemetry/queue')
          .then(({ clearTemplateUsageTelemetry }) => clearTemplateUsageTelemetry())
          .catch(() => false));
      await repository.clear();
      clearList('favorites');
      clearList('recent');
      try {
        sessionStorage.removeItem(SELECTED_DOCUMENT_KEY);
      } catch {
        // No remembered selection is required to recreate the empty workspace.
      }
      deleteUndoRef.current?.dispose();
      clearRecoveryJournal();
      setUndoDeletions([]);
      savedRevisionsRef.current.clear();
      setDocuments([]);
      setDialog(undefined);
      await createDocument({
        title: en.editor.shell.welcomeDiagram,
        source: DEFAULT_MERMAID_SOURCE,
      });
      deleteUndoRef.current = new DeleteUndoManager(repository);
      if (sharingCleared) showToast(en.editor.messages.dataCleared);
      else showToast(en.editor.messages.sharingClearFailed, { tone: 'error' });
    } catch (error) {
      showToast(errorMessage(error, en.editor.messages.clearFailed), { tone: 'error' });
    }
  }, [createDocument, showToast]);

  const resolveConflictWithStored = useCallback(async () => {
    if (conflict === undefined) return;
    await autosaveRef.current?.cancelAndWait();
    clearRecoveryJournal();
    savedRevisionsRef.current.set(conflict.stored.id, conflict.stored.revision);
    commitDraft(conflict.stored);
    replaceDocumentInList(conflict.stored);
    dirtyRef.current = false;
    setConflict(undefined);
    invalidateRenderedOutput();
    showToast(en.editor.messages.loadedOtherTab);
  }, [commitDraft, conflict, invalidateRenderedOutput, replaceDocumentInList, showToast]);

  const resolveConflictWithCopy = useCallback(async () => {
    if (conflict === undefined) return;
    await autosaveRef.current?.cancelAndWait();
    const created = await createDocument({
      title: titleWithSuffix(conflict.local.title, en.editor.shell.conflictedCopySuffix),
      source: conflict.local.source,
      appearance: conflict.local.appearance,
      createdWithMermaid: conflict.local.createdWithMermaid,
    });
    if (created === undefined) return;
    clearRecoveryJournal();
    setConflict(undefined);
  }, [conflict, createDocument]);

  const handleSvgChange = useCallback((svg: SanitizedSvg | undefined, revision: number) => {
    if (revision === renderRevisionRef.current) setSanitizedSvg(svg);
  }, []);
  const handleRenderError = useCallback((error: Error | undefined, revision: number) => {
    if (revision !== renderRevisionRef.current) return;
    if (error !== undefined) setSanitizedSvg(undefined);
    setRenderError(error);
  }, []);

  const saveStatus =
    saveSnapshot.state === 'pending'
      ? { label: en.editor.unsaved, state: 'pending' }
      : saveSnapshot.state === 'saving'
        ? { label: en.editor.saving, state: 'saving' }
        : saveSnapshot.state === 'error'
          ? { label: en.editor.shell.saveFailed, state: 'error' }
          : {
              label: storageMode === 'volatile' ? en.editor.shell.temporary : en.editor.saved,
              state: 'saved',
            };

  const preview = (
    <PreviewPane
      key="preview"
      active={session?.kind !== 'guided' && (rendererActive || (preparingExample && !ready))}
      pending={!ready}
      typing={typing}
      composing={composing}
      exampleDigest={exampleDigest}
      source={draft?.source ?? ''}
      revision={renderRevision}
      theme={draft?.appearance.theme ?? 'default'}
      mobileHidden={mobilePane !== 'preview'}
      canFullscreen={hostBridge.capabilities.fullscreen}
      onSvgChange={handleSvgChange}
      onError={handleRenderError}
      onActivate={() => setRendererActive(true)}
    />
  );
  if (!ready && preparingExample) {
    // Keep the same frame mounted while the local library and reviewed example
    // load. Moving an iframe between parents would restart its navigation.
    return (
      <div class="editor-app">
        <div class="editor-loading" role="status">
          {en.editor.shell.loading}
        </div>
        <main class="app-main" key="editor-main" style={{ display: 'none' }}>
          <div class="editor-workspace" key="workspace">
            <div class="split-workspace" key="split">
              {preview}
            </div>
          </div>
        </main>
      </div>
    );
  }
  if (!ready || draft === undefined) {
    return (
      <main class="editor-loading" aria-busy={!ready}>
        <div>
          <span class="editor-loading__mark" aria-hidden="true" />
          <p>{ready ? en.editor.shell.loadingFailure : en.editor.shell.loading}</p>
        </div>
      </main>
    );
  }

  return (
    <div class="editor-app" data-tool={tool}>
      <header class="app-header">
        <button
          ref={libraryButtonRef}
          class="icon-button icon-button--quiet mobile-library-button"
          type="button"
          onClick={() => setLibraryOpen(true)}
          aria-label={en.editor.shell.openLibrary}
          aria-controls="local-library"
          aria-expanded={libraryOpen}
        >
          <Icon name="menu" />
        </button>
        {hostBridge.capabilities.externalNavigation ? (
          <a class="app-brand" href={publicHref()} aria-label={en.editor.shell.homeLabel}>
            <span class="app-brand__mark" aria-hidden="true" />
            <span class="app-brand__label">{en.appName}</span>
          </a>
        ) : (
          <span class="app-brand" aria-label={en.appName}>
            <span class="app-brand__mark" aria-hidden="true" />
            <span class="app-brand__label">{en.appName}</span>
          </span>
        )}
        <div class="document-title-wrap">
          <label class="sr-only" htmlFor="document-title">
            {en.editor.shell.diagramTitle}
          </label>
          <input
            id="document-title"
            class="document-title"
            value={draft.title}
            maxLength={200}
            onInput={(event) =>
              mutateDraft({ title: event.currentTarget.value || en.editor.shell.untitledDiagram })
            }
          />
          {saveStatus.state === 'error' ? (
            <button
              class="save-state save-state--button"
              data-state="error"
              type="button"
              title={en.editor.shell.retrySavingTitle}
              onClick={() => {
                void autosaveRef.current?.retry().catch((error: unknown) => {
                  if (error instanceof RevisionConflictError && draftRef.current !== undefined) {
                    setConflict({ local: draftRef.current, stored: error.storedDocument });
                  }
                  showToast(errorMessage(error, en.editor.messages.retrySaveFailed), {
                    tone: 'error',
                  });
                });
              }}
            >
              <Icon name="warning" size={14} />
              <span>{en.editor.shell.retrySave}</span>
            </button>
          ) : (
            <span class="save-state" data-state={saveStatus.state} title={saveStatus.label}>
              {saveStatus.state === 'saved' ? <Icon name="check" size={14} /> : null}
              <span class="save-state__label">{saveStatus.label}</span>
            </span>
          )}
        </div>
        <nav class="toolbar" aria-label={en.editor.shell.actions}>
          <div class="toolbar-group" role="group" aria-label={en.editor.shell.startDiagram}>
            <button
              class="button"
              type="button"
              aria-label={en.editor.templates}
              onClick={() => {
                setDialog('templates');
                void loadTemplateCatalog().catch(() => undefined);
              }}
            >
              <Icon name="template" size={16} />
              <span class="button__label">{en.editor.templates}</span>
            </button>
            {hostBridge.capabilities.fileUpload ? (
              <button
                class="button"
                type="button"
                aria-label={en.editor.shell.importSource}
                onClick={() => fileInputRef.current?.click()}
              >
                <Icon name="import" size={16} />
                <span class="button__label">{en.editor.import}</span>
              </button>
            ) : null}
          </div>
          <div class="toolbar-group">
            <ThemeButton theme={draft.appearance.theme} onOpen={() => setDialog('theme')} />
          </div>
          <div class="toolbar-group" role="group" aria-label={en.editor.shell.output}>
            <button
              class="button"
              type="button"
              onClick={() => void openShareDialog()}
              aria-label={en.editor.shell.shareSnapshot}
              title={en.editor.shell.shareSnapshot}
            >
              <Icon name="share" size={16} />
              <span class="button__label">{en.editor.share}</span>
            </button>
            <button
              class="button button--primary"
              type="button"
              aria-label={en.editor.shell.exportDiagram}
              onClick={() => {
                setRendererActive(true);
                setDialog('export');
              }}
            >
              <Icon name="export" size={16} />
              <span class="button__label">{en.editor.export}</span>
            </button>
          </div>
        </nav>
        <details class="header-menu" ref={settingsRef}>
          <summary
            class="icon-button icon-button--quiet"
            aria-label={en.editor.shell.settings}
            title={en.editor.shell.settings}
          >
            <Icon name="settings" />
          </summary>
          <div class="header-menu__popover">
            {import.meta.env.PUBLIC_TELEMETRY_MODE === 'aggregate' ? (
              <TemplateUsagePreference />
            ) : null}
            <InterfaceMode />
            <button
              type="button"
              onClick={() => {
                setDialog('vitals');
                void import('./EditorVitals')
                  .then(({ EditorVitals }) => setVitals(() => EditorVitals))
                  .catch(() => {
                    setDialog((current) => (current === 'vitals' ? undefined : current));
                    showToast(en.editor.vitals.failure, { tone: 'error' });
                  });
              }}
            >
              {en.editor.vitals.title}
            </button>
            {hostBridge.capabilities.externalNavigation ? (
              <>
                <a href={publicHref('/guides/')}>{en.editor.shell.guides}</a>
                <a href={publicHref('/privacy/')}>{en.editor.shell.privacy}</a>
              </>
            ) : null}
          </div>
        </details>
        <input
          ref={fileInputRef}
          class="sr-only"
          type="file"
          tabIndex={-1}
          aria-label={en.editor.shell.importFile}
          accept=".mmd,.mermaid,.txt,.md,text/plain,text/markdown"
          onChange={(event) => void handleImport(event.currentTarget)}
        />
      </header>

      <main class="app-main" key="editor-main">
        <DocumentLibrary
          documents={filteredDocuments}
          activeId={draft.id}
          query={query}
          open={libraryOpen}
          onQueryChange={setQuery}
          onSelect={(id) => void selectDocument(id)}
          onCreate={() => void createDocument()}
          onDuplicate={duplicateDocument}
          onDelete={(document) => void deleteDocument(document)}
          onClose={() => setLibraryOpen(false)}
          onClearData={() => setDialog('clear')}
        />
        <div class="editor-workspace" key="workspace">
          <div class="mobile-tabs" role="tablist" aria-label={en.editor.shell.editorView}>
            <button
              id="source-tab"
              class="mobile-tab"
              type="button"
              role="tab"
              aria-controls="source-panel"
              aria-selected={mobilePane === 'source'}
              tabIndex={mobilePane === 'source' ? 0 : -1}
              onClick={() => setMobilePane('source')}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const nextPane =
                  event.key === 'ArrowLeft' || event.key === 'Home' ? 'source' : 'preview';
                setMobilePane(nextPane);
                if (nextPane === 'preview') {
                  setRendererActive(true);
                  setTyping(false);
                }
                requestAnimationFrame(() => document.getElementById(`${nextPane}-tab`)?.focus());
              }}
            >
              {en.editor.source}
            </button>
            <button
              id="preview-tab"
              class="mobile-tab"
              type="button"
              role="tab"
              aria-controls="preview-panel"
              aria-selected={mobilePane === 'preview'}
              tabIndex={mobilePane === 'preview' ? 0 : -1}
              onClick={() => {
                setRendererActive(true);
                setTyping(false);
                setMobilePane('preview');
              }}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const nextPane =
                  event.key === 'ArrowRight' || event.key === 'End' ? 'preview' : 'source';
                setMobilePane(nextPane);
                if (nextPane === 'preview') {
                  setRendererActive(true);
                  setTyping(false);
                }
                requestAnimationFrame(() => document.getElementById(`${nextPane}-tab`)?.focus());
              }}
            >
              {en.editor.preview}
            </button>
          </div>
          <div
            key="split"
            class="split-workspace"
            style={{
              '--source-width': `${String(sourcePercent)}fr`,
              '--preview-width': `${String(100 - sourcePercent)}fr`,
            }}
          >
            <SourcePane
              documentId={draft.id}
              source={draft.source}
              diagnostic={diagnosticFromError(renderError)}
              mobileHidden={mobilePane !== 'source'}
              canImport={hostBridge.capabilities.fileUpload}
              onChange={handleSourceChange}
              onComposing={setComposing}
              onExternalPaste={handleExternalPaste}
              onNormalizeSource={handleNormalizeSource}
              onPasteLimit={handlePasteLimit}
              onTransformationApplied={showToast}
              onCopy={() =>
                void copyText(draft.source)
                  .then(() => showToast(en.editor.messages.sourceCopied))
                  .catch((error: unknown) => showToast(errorMessage(error), { tone: 'error' }))
              }
              onImport={() => fileInputRef.current?.click()}
            />
            <div
              class="pane-resizer"
              {...separatorProps}
              data-dragging={dragging ? 'true' : 'false'}
            />
            {preview}
          </div>
        </div>
      </main>

      {tool && ToolLauncher && (
        <ToolLauncher
          tool={tool}
          onClose={() => setTool(undefined)}
          onCreate={async (source) => {
            const created = await createDocument({ source });
            if (!created) return false;
            setMobilePane('preview');
            return true;
          }}
        />
      )}
      <Modal
        title={en.editor.templateDialog.title}
        open={dialog === 'templates'}
        wide
        onClose={() => {
          choiceEpoch.current++;
          setDialog((current) => (current === 'templates' ? undefined : current));
        }}
      >
        {dialog === 'templates' &&
          (templateCatalogError ? (
            <div role="alert">
              {en.editor.templateDialog.loadError}
              <button class="button" type="button" onClick={retryTemplateCatalog}>
                {en.editor.templateDialog.retry}
              </button>
            </div>
          ) : PickerView && templateCatalog ? (
            <PickerView items={templateCatalog} onSelect={handleTemplate} />
          ) : (
            <p role="status">{en.editor.templateDialog.loading}</p>
          ))}
      </Modal>
      {session?.kind === 'guided' ? (
        <session.Component
          snapshotFailed={snapshotFailed}
          volatile={storageMode === 'volatile'}
          exampleDigest={session.digest}
          onCancel={closeSession}
          onDirtyChange={(dirty) => {
            dirtyForm.current = dirty;
          }}
          onCreate={(input) => applyTemplate(session.slug, input)}
        />
      ) : (
        session && (
          <Modal open title={en.editor.templateDialog.title} onClose={closeSession}>
            {session.kind === 'direct' ? (
              <>
                <p>{en.editor.templateDialog.directOnly}</p>
                <button
                  class="button"
                  type="button"
                  onClick={() =>
                    void applyTemplate(session.slug, {
                      title: session.title,
                      source: session.source,
                    })
                  }
                >
                  {session.title}
                </button>
              </>
            ) : session.kind === 'failed' ? (
              <div role="alert">
                {en.editor.templateDialog.loadError}
                <button class="button" type="button" onClick={retryTemplateCatalog}>
                  {en.editor.templateDialog.retry}
                </button>
              </div>
            ) : (
              <p role="status">{en.editor.templateDialog.loading}</p>
            )}
          </Modal>
        )
      )}
      <ThemeDialog
        open={dialog === 'theme'}
        theme={draft.appearance.theme}
        onClose={() => setDialog(undefined)}
        onSelect={(theme) => {
          if (theme !== draft.appearance.theme) {
            mutateDraft({ appearance: { ...draft.appearance, theme } });
          }
          setRendererActive(true);
          setMobilePane('preview');
          setDialog(undefined);
        }}
      />
      <ShareDialog
        open={dialog === 'share'}
        shareUrl={shareUrl}
        error={shareError}
        onClose={() => setDialog(undefined)}
        onCopy={() => {
          if (shareUrl === undefined) return;
          void copyText(shareUrl)
            .then(() => showToast(en.editor.messages.shareLinkCopied))
            .catch((error: unknown) => showToast(errorMessage(error), { tone: 'error' }));
        }}
        onDownloadSource={downloadSource}
      />
      <ExportDialog
        open={dialog === 'export'}
        imageState={renderError ? 'error' : sanitizedSvg ? 'ready' : 'preparing'}
        pngScale={pngScale}
        background={draft.appearance.background}
        busy={exportBusy}
        onClose={() => setDialog(undefined)}
        onScaleChange={setPngScale}
        onBackgroundChange={(background: DiagramBackground) =>
          mutateDraft({ appearance: { ...draft.appearance, background } })
        }
        onDownloadSource={downloadSource}
        onDownloadSvg={() => {
          if (sanitizedSvg === undefined) return;
          void import('@lib/rendering/export')
            .then(({ downloadSanitizedSvg }) => {
              downloadSanitizedSvg(sanitizedSvg, draft.title);
              showToast(en.editor.messages.svgDownloadStarted);
            })
            .catch((error: unknown) => showToast(errorMessage(error), { tone: 'error' }));
        }}
        onCopySvg={() => {
          if (sanitizedSvg === undefined) return;
          void import('@lib/rendering/export')
            .then(({ copySanitizedSvg }) => copySanitizedSvg(sanitizedSvg))
            .then(() => showToast(en.editor.messages.svgCopied))
            .catch((error: unknown) => showToast(errorMessage(error), { tone: 'error' }));
        }}
        onDownloadPng={() => {
          if (sanitizedSvg === undefined) return;
          setExportBusy(true);
          void import('@lib/rendering/export')
            .then(({ downloadPng }) =>
              downloadPng(sanitizedSvg, draft.title, {
                scale: pngScale,
                background: draft.appearance.background,
              }),
            )
            .then(() => showToast(en.editor.messages.pngDownloadStarted))
            .catch((error: unknown) => showToast(errorMessage(error), { tone: 'error' }))
            .finally(() => setExportBusy(false));
        }}
      />
      <Modal
        title={en.editor.vitals.title}
        open={dialog === 'vitals'}
        onClose={() => setDialog(undefined)}
      >
        {dialog === 'vitals' && Vitals ? <Vitals /> : null}
      </Modal>
      <Modal
        title={en.editor.clearDialog.title}
        open={dialog === 'clear'}
        onClose={() => setDialog(undefined)}
        footer={
          <>
            <button class="button" type="button" onClick={() => setDialog(undefined)}>
              {en.editor.cancel}
            </button>
            <button
              class="button button--danger"
              type="button"
              onClick={() => void clearLocalData()}
            >
              {en.editor.clearData}
            </button>
          </>
        }
      >
        <p class="dialog-copy">{en.editor.clearDialog.description}</p>
      </Modal>
      <Modal
        title={en.editor.conflictDialog.title}
        open={conflict !== undefined}
        onClose={() => undefined}
        dismissible={false}
        footer={
          <>
            <button class="button" type="button" onClick={() => void resolveConflictWithStored()}>
              {en.editor.conflictDialog.loadSaved}
            </button>
            <button
              class="button button--primary"
              type="button"
              onClick={() => void resolveConflictWithCopy()}
            >
              {en.editor.conflictDialog.keepCopy}
            </button>
          </>
        }
      >
        <p class="dialog-copy">{en.editor.conflictDialog.description}</p>
      </Modal>

      <div class="toast-region" aria-live="polite" aria-atomic="true">
        {retryLaunch && (
          <div class="toast" data-tone="error">
            <span>{en.editor.messages.exampleUnavailable}</span>
            {storageMode === 'indexeddb' ? (
              <button
                type="button"
                class="button"
                onClick={() =>
                  void flushAutosave().then((saved) => {
                    if (saved) location.reload();
                  })
                }
              >
                {en.editor.messages.retryExample}
              </button>
            ) : (
              <span>{en.editor.messages.temporaryExampleRetry}</span>
            )}
            <button
              type="button"
              class="icon-button"
              aria-label={en.editor.shell.dismissNotification}
              onClick={() => setRetryLaunch(false)}
            >
              <Icon name="close" />
            </button>
          </div>
        )}
        {undoDeletions.map((deletion) => (
          <div class="toast" data-tone="default" key={deletion.token}>
            <span>{en.editor.messages.deletedBrief(deletion.title)}</span>
            <button
              class="button button--quiet"
              type="button"
              onClick={() => void undoDeletion(deletion)}
            >
              {en.editor.undoDelete}
            </button>
            <button
              class="icon-button icon-button--quiet"
              type="button"
              onClick={() => dismissDeletion(deletion)}
              aria-label={en.editor.messages.dismissUndoFor(deletion.title)}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
        {toast === undefined ? null : (
          <div class="toast" data-tone={toast.tone ?? 'default'}>
            <span>{toast.message}</span>
            <button
              class="icon-button icon-button--quiet"
              type="button"
              onClick={() => setToast(undefined)}
              aria-label={en.editor.shell.dismissNotification}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
