import { useCallback, useRef, useState } from 'preact/hooks';

import { en } from '../../i18n/en';

interface Grab {
  id: number;
  offset: number;
}

export interface PaneResizeController {
  readonly sourcePercent: number;
  readonly dragging: boolean;
  readonly separatorProps: {
    readonly ref: (divider: HTMLDivElement | null) => void;
    readonly onPointerMove: (event: PointerEvent) => void;
    readonly onLostPointerCapture: (event: PointerEvent) => void;
    readonly role: 'separator';
    readonly tabIndex: 0;
    readonly 'aria-label': string;
    readonly 'aria-orientation': 'vertical';
    readonly 'aria-valuemin': number;
    readonly 'aria-valuemax': number;
    readonly 'aria-valuenow': number;
    readonly onPointerDown: (event: PointerEvent) => void;
    readonly onKeyDown: (event: KeyboardEvent) => void;
  };
}

export function usePaneResize(): PaneResizeController {
  const [preferred, setPreferred] = useState(50);
  const [minimum, setMinimum] = useState(0);
  const [dragging, setDragging] = useState(false);
  const activePointer = useRef<Grab>();
  const observer = useRef<ResizeObserver>();

  // Keep the user's preferred split when a smaller window temporarily constrains it.
  const clampPercent = (value: number) => Math.min(100 - minimum, Math.max(minimum, value));
  const sourcePercent = clampPercent(preferred);

  const observeDivider = useCallback((divider: HTMLDivElement | null) => {
    observer.current?.disconnect();
    const container = divider?.parentElement;
    const source = divider?.previousElementSibling;
    if (!divider || !container || !source) return;
    const measure = () => {
      const handle = divider.getBoundingClientRect().width;
      const available = container.getBoundingClientRect().width - handle;
      if (!handle || available <= 0) return;
      const minWidth = Number.parseFloat(getComputedStyle(source).minInlineSize);
      setMinimum(Math.min(50, (minWidth / available) * 100));
    };
    observer.current = new ResizeObserver(measure);
    observer.current.observe(container);
    observer.current.observe(divider);
    measure();
  }, []);

  const onPointerDown = (event: PointerEvent) => {
    const divider = event.currentTarget;
    if (!(divider instanceof HTMLElement) || event.button !== 0 || activePointer.current) return;
    const bounds = divider.getBoundingClientRect();
    const offset =
      document.dir === 'rtl' ? bounds.right - event.clientX : event.clientX - bounds.left;
    divider.setPointerCapture(event.pointerId);
    activePointer.current = { id: event.pointerId, offset };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent) => {
    const grab = activePointer.current;
    const divider = event.currentTarget;
    if (grab?.id !== event.pointerId || !(divider instanceof HTMLElement)) return;
    const bounds = divider.parentElement?.getBoundingClientRect();
    if (!bounds) return;
    const available = bounds.width - divider.getBoundingClientRect().width;
    if (available <= 0) return;
    const logicalX =
      document.dir === 'rtl' ? bounds.right - event.clientX : event.clientX - bounds.left;
    setPreferred(clampPercent(((logicalX - grab.offset) / available) * 100));
  };

  const onLostPointerCapture = (event: PointerEvent) => {
    if (activePointer.current?.id !== event.pointerId) return;
    activePointer.current = undefined;
    setDragging(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = document.dir === 'rtl' ? -1 : 1;
    let next: number | undefined;
    switch (event.key) {
      case 'ArrowLeft':
        next = sourcePercent - 2 * direction;
        break;
      case 'ArrowRight':
        next = sourcePercent + 2 * direction;
        break;
      case 'Home':
        next = 25;
        break;
      case 'End':
        next = 75;
        break;
      default:
        return;
    }
    event.preventDefault();
    setPreferred(clampPercent(next));
  };

  return {
    sourcePercent,
    dragging,
    separatorProps: {
      ref: observeDivider,
      onPointerMove,
      onLostPointerCapture,
      role: 'separator',
      tabIndex: 0,
      'aria-label': en.editor.shell.resizePanes,
      'aria-orientation': 'vertical',
      'aria-valuemin': Math.round(minimum),
      'aria-valuemax': Math.round(100 - minimum),
      'aria-valuenow': Math.round(sourcePercent),
      onPointerDown,
      onKeyDown,
    },
  };
}
