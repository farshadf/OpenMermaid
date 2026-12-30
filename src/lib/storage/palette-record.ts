import {
  DIAGRAM_THEMES,
  isRecord,
  migrateDiagramDocument,
  validateDiagramDocument,
  type DiagramDocumentV1,
  type DiagramTheme,
} from '../documents';

// The previous editor strictly checks V1 keys and knows only four themes.
// Its legacy reader accepts named document fields and ignores storage metadata.
// Keep the optional palette and the readable source in ONE atomic record.
function fallback(theme: DiagramTheme) {
  switch (theme) {
    case 'default':
    case 'neutral':
    case 'forest':
    case 'dark':
      return theme;
    case 'midnight':
      return 'dark';
    default:
      return 'default';
  }
}

export function splitPalette(document: DiagramDocumentV1) {
  const palette = document.appearance.theme;
  const theme = fallback(palette);
  if (theme === palette) return { document };
  return {
    document: { ...document, appearance: { ...document.appearance, theme } },
    palette,
  };
}

export function restorePalette(document: DiagramDocumentV1, palette: unknown): DiagramDocumentV1 {
  const theme = DIAGRAM_THEMES.find((id) => id === palette);
  // Lost or damaged optional metadata must not make a valid draft unreadable.
  if (!theme || fallback(theme) !== document.appearance.theme) return document;
  return { ...document, appearance: { ...document.appearance, theme } };
}

export function toStoredRecord(document: DiagramDocumentV1) {
  const stored = splitPalette(document);
  if (!stored.palette) return document;
  const { schemaVersion, ...fields } = stored.document;
  return { ...fields, storageVersion: schemaVersion, palette: stored.palette };
}

export function fromStoredRecord(record: unknown, fallbackMermaidVersion: string) {
  if (!isRecord(record) || !('storageVersion' in record) || 'schemaVersion' in record) {
    return migrateDiagramDocument(record, { fallbackMermaidVersion });
  }
  const { storageVersion, palette, ...fields } = record;
  const document = validateDiagramDocument({ ...fields, schemaVersion: storageVersion });
  return restorePalette(document, palette);
}
