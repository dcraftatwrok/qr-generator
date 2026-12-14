"use client";
import { useEffect, useRef, type RefObject, type KeyboardEvent, type MouseEvent, type SyntheticEvent } from "react";

let scrollLocks = 0;
let originalOverflow = "";
function lockScroll() {
  if (scrollLocks++ === 0) originalOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  return () => { if (--scrollLocks === 0) document.body.style.overflow = originalOverflow; };
}

/** Behavior only: callers retain their existing dialog markup, styling and labels. */
export function useModalDialog({ onClose, initialFocusRef, dismissible = true, closeOnMediaQuery, fallbackFocus }: {
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  dismissible?: boolean;
  closeOnMediaQuery?: string;
  fallbackFocus?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const options = useRef({ onClose, initialFocusRef, dismissible, fallbackFocus });
  options.current = { onClose, initialFocusRef, dismissible, fallbackFocus };
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    dialog.showModal();
    options.current.initialFocusRef?.current?.focus();
    const media = closeOnMediaQuery ? window.matchMedia(closeOnMediaQuery) : undefined;
    const resize = () => { if (media?.matches) dialog.close(); };
    media?.addEventListener("change", resize);
    return () => {
      media?.removeEventListener("change", resize);
      dialog.close();
      unlock();
      if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
      else if (options.current.fallbackFocus) document.querySelector<HTMLElement>(options.current.fallbackFocus)?.focus({ preventScroll: true });
    };
  }, [closeOnMediaQuery]);
  const close = () => { if (options.current.dismissible) ref.current?.close(); };
  return { ref, close, dialogProps: {
    onCancel: (event: SyntheticEvent<HTMLDialogElement>) => { if (!options.current.dismissible) event.preventDefault(); },
    onClose: () => { if (!ref.current?.open) options.current.onClose(); },
    onClick: (event: MouseEvent<HTMLDialogElement>) => { if (event.target === event.currentTarget) close(); },
    onKeyDown: (event: KeyboardEvent<HTMLDialogElement>) => {
      if (event.key !== "Tab") return;
      const elements = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])') ?? [])
        .filter(element => element.tabIndex >= 0 && element.getClientRects().length && !element.closest('[hidden],[inert]'));
      const first = elements[0], last = elements[elements.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    },
  } };
}
