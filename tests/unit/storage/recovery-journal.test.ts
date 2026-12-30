import { createDiagramDocument, updateDiagramDocument } from '@lib/documents';
import {
  RECOVERY_JOURNAL_KEY,
  clearRecoveryJournal,
  readRecoveryJournal,
  writeRecoveryJournal,
} from '@lib/storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('pending draft recovery journal', () => {
  beforeEach(() => localStorage.clear());

  it('handles a denied localStorage getter before any storage method can run', () => {
    const pending = createDiagramDocument({ id: 'denied-storage' });
    const blocked = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    try {
      expect(writeRecoveryJournal(pending, 0)).toBe(false);
      expect(readRecoveryJournal()).toBeUndefined();
      expect(() => clearRecoveryJournal()).not.toThrow();
      expect(() => clearRecoveryJournal(pending)).not.toThrow();
    } finally {
      blocked.mockRestore();
    }
  });

  it('round-trips a validated pending draft and clears only the matching save', () => {
    const pending = createDiagramDocument({ id: 'pending-draft' });
    expect(writeRecoveryJournal(pending, 0)).toBe(true);
    expect(readRecoveryJournal()).toEqual({ document: pending, expectedRevision: 0 });

    const older = updateDiagramDocument(pending, { source: 'flowchart LR\n  Older --> Value' });
    clearRecoveryJournal(older);
    expect(readRecoveryJournal()).toEqual({ document: pending, expectedRevision: 0 });

    clearRecoveryJournal(pending);
    expect(readRecoveryJournal()).toBeUndefined();
  });

  it('discards malformed journal data without throwing', () => {
    localStorage.setItem(RECOVERY_JOURNAL_KEY, '{not json');
    expect(readRecoveryJournal()).toBeUndefined();
    expect(localStorage.getItem(RECOVERY_JOURNAL_KEY)).toBeNull();
  });

  it('keeps a readable V1 draft alongside the extended recovery palette', () => {
    const pending = createDiagramDocument({
      source: 'graph LR\n Journal --> Reopen',
      appearance: { theme: 'midnight', background: 'transparent' },
    });
    expect(writeRecoveryJournal(pending, 2)).toBe(true);
    const legacy = { ...pending, appearance: { ...pending.appearance, theme: 'dark' } };
    expect(JSON.parse(localStorage.getItem(RECOVERY_JOURNAL_KEY) ?? 'null')).toEqual({
      document: legacy,
      palette: 'midnight',
      expectedRevision: 2,
    });
    expect(readRecoveryJournal()?.document).toEqual(pending);
    for (const palette of ['ocean', '<script>', null]) {
      localStorage.setItem(RECOVERY_JOURNAL_KEY, JSON.stringify({ document: legacy, palette }));
      expect(readRecoveryJournal()?.document).toEqual(legacy);
    }
  });
});
