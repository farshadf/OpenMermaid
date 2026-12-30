import { DIAGRAM_THEMES, type DiagramTheme } from '@lib/documents/contracts';
import { palettes } from '../../lib/rendering/palettes';
import { en } from '../../i18n/en';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useState } from 'preact/hooks';

export function InterfaceMode() {
  const [preference, setPreference] = useState(() =>
    typeof document === 'undefined' ? 'light' : document.documentElement.dataset.mode,
  );
  const labels = en.editor.shell;
  return (
    <fieldset class="mode-picker">
      <legend>{labels.interfaceTheme}</legend>
      {(['light', 'dark', 'system'] as const).map((mode) => (
        <label key={mode} title={labels[`${mode}Theme`]}>
          <input
            type="radio"
            class="sr-only"
            name="interface-mode"
            value={mode}
            checked={mode === preference}
            onChange={() => setPreference(mode)}
          />
          <Icon name={mode} size={17} />
          {labels[`${mode}Theme`]}
        </label>
      ))}
    </fieldset>
  );
}

export function ThemeButton({ theme, onOpen }: { theme: DiagramTheme; onOpen: () => void }) {
  const { fill, highlight, border } = palettes[theme];
  const name = en.editor.palettes[theme][0];
  return (
    <button
      type="button"
      class="button theme-trigger"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={en.editor.theme}
      title={en.editor.theme + ': ' + name}
    >
      <svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true">
        {[fill, border, highlight].map((color, index) => (
          <circle
            key={index}
            cx={6 + index * 7}
            cy="9"
            r="5.5"
            fill={color}
            stroke="currentColor"
            stroke-width=".8"
          />
        ))}
      </svg>
      <span>{en.editor.themeButton}</span>
    </button>
  );
}

interface ThemeDialogProps {
  theme: DiagramTheme;
  open: boolean;
  onClose: () => void;
  onSelect: (theme: DiagramTheme) => void;
}

export function ThemeDialog({ theme, open, onClose, onSelect }: ThemeDialogProps) {
  return (
    <Modal open={open} title={en.editor.theme} onClose={onClose}>
      {open && (
        <>
          <p class="dialog-copy">{en.editor.themeHelp}</p>
          <div class="palette-grid">
            {DIAGRAM_THEMES.map((id) => {
              const [name, hint] = en.editor.palettes[id];
              const { fill, highlight, ink, border, canvas } = palettes[id];
              return (
                <button
                  key={id}
                  class="palette"
                  type="button"
                  aria-pressed={theme === id}
                  onClick={() => onSelect(id)}
                >
                  <svg aria-hidden="true" viewBox="0 0 82 46" width="82" height="46">
                    <rect width="82" height="46" rx="6" fill={canvas} />
                    <path
                      d="M26 23h13V12h15M39 23v11h15"
                      fill="none"
                      stroke={ink}
                      stroke-width="1.6"
                    />
                    <g stroke={border} stroke-width="1.6">
                      <rect x="6" y="15" width="22" height="16" rx="4" fill={fill} />
                      <rect x="53" y="5" width="22" height="14" rx="4" fill={highlight} />
                      <rect x="53" y="27" width="22" height="14" rx="4" fill={fill} />
                    </g>
                  </svg>
                  <span>
                    {name}
                    <small>{hint}</small>
                  </span>
                  {theme === id && <Icon name="check" size={18} />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </Modal>
  );
}
