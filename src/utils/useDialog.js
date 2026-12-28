import { useEffect, useRef } from 'react';

const STOPS = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]';
const openDialogs = [];

// The keyboard side of a window: focus moves in when it opens, Tab stays inside, Escape closes it, and focus goes back
// to where it came from. With one window on top of another, only the upper one listens.
export default function useDialog(open, onClose) {
  const dialog = useRef(null);
  const close = useRef(null);
  close.current = onClose;

  useEffect(() => {
    const node = dialog.current;
    if (!open || !node) return undefined;
    const cameFrom = document.activeElement;
    openDialogs.push(node);
    if (!node.contains(cameFrom)) node.focus({ preventScroll: true });

    const onKeyDown = event => {
      if (event.defaultPrevented || openDialogs[openDialogs.length - 1] !== node) return;
      if (event.key === 'Escape' && close.current) { event.preventDefault(); close.current(); }
      if (event.key !== 'Tab') return;
      const stops = [...node.querySelectorAll(STOPS)];
      if (!stops.length) return;
      const [first, last] = [stops[0], stops[stops.length - 1]];
      const { activeElement } = document;
      const outside = activeElement === node || !node.contains(activeElement);
      if (outside || activeElement === (event.shiftKey ? first : last)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openDialogs.splice(openDialogs.indexOf(node), 1);
      if (cameFrom?.isConnected) cameFrom.focus({ preventScroll: true });
    };
  }, [open]);

  return dialog;
}
