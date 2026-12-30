import type { DiagramTheme } from '../documents/contracts';

function palette(fill: string, border: string, highlight: string, ink: string, canvas = '#fbfcff') {
  return { fill, border, highlight, ink, canvas };
}

// Shared by the small toolbar samples and the isolated renderer. The four
// original IDs still use Mermaid's own theme implementation.
export const palettes = {
  default: palette('#ececff', '#9370db', '#ffffde', '#333333'),
  neutral: palette('#eeeeee', '#666666', '#ffffff', '#222222'),
  ocean: palette('#d6ecff', '#1964ae', '#ffdfaa', '#103355'),
  forest: palette('#cde498', '#487e3a', '#cdffb2', '#19371c'),
  amber: palette('#ffedbe', '#a95011', '#ffd1b6', '#55290b'),
  rose: palette('#ffe0e7', '#b43859', '#f6e3fc', '#581936'),
  violet: palette('#e6deff', '#6b41bd', '#c9f1f2', '#352061'),
  teal: palette('#c5f6e9', '#09746c', '#e3f5bb', '#0b413e'),
  dark: palette('#1f2020', '#cccccc', '#484949', '#e0dfdf', '#303234'),
  midnight: palette('#183963', '#63ccff', '#453378', '#ecf7ff', '#08162c'),
} satisfies Record<DiagramTheme, ReturnType<typeof palette>>;
