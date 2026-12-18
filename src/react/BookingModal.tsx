import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import BookingEmbed from './BookingEmbed';
import type { BookingServiceOption } from './BookingEmbed';

type Props = {
  bookingUrl: string;
  services: BookingServiceOption[];
};

const CLOSE_MS = 300;

export default function BookingModal({ bookingUrl, services }: Props) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [serviceSlug, setServiceSlug] = useState<string | undefined>(undefined);
  const [sessionKey, setSessionKey] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const openModal = useCallback((slug?: string, triggerEl?: HTMLElement | null) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    lastTriggerRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
    setServiceSlug(slug);
    setSessionKey((k) => k + 1);
    setRendered(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
  }, []);

  const closeModal = useCallback((returnFocus = true) => {
    setVisible(false);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimerRef.current = window.setTimeout(() => {
      setRendered(false);
      closeTimerRef.current = null;
      if (returnFocus) lastTriggerRef.current?.focus();
    }, reduced ? 0 : CLOSE_MS);
  }, []);

  // Intercept any click on [data-booking-trigger] across the site so booking never navigates away
  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>('[data-booking-trigger]');
      if (!trigger) return;

      // On the dedicated /booking page, if a trigger points to #calendar, smooth-scroll to the inline embed
      if (trigger.getAttribute('href') === '#calendar') {
        const inlineTarget = document.getElementById('calendar');
        if (inlineTarget) {
          event.preventDefault();
          inlineTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }

      event.preventDefault();
      const slug = trigger.getAttribute('data-booking-service') || undefined;
      openModal(slug, trigger);
    }

    function onBeforeSwap() {
      setVisible(false);
      setRendered(false);
      document.documentElement.classList.remove('no-scroll');
    }

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('astro:before-swap', onBeforeSwap);
    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('astro:before-swap', onBeforeSwap);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, [openModal]);

  useEffect(() => {
    const root = document.documentElement;
    if (visible) {
      root.classList.add('no-scroll');
      closeBtnRef.current?.focus();
    } else {
      root.classList.remove('no-scroll');
    }
    return () => root.classList.remove('no-scroll');
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeModal(true);
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visible, closeModal]);

  if (!rendered) return null;

  return createPortal(
    <div
      className="booking-modal-backdrop"
      data-open={visible ? 'true' : 'false'}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal(true);
      }}
    >
      <div
        ref={dialogRef}
        className="booking-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <div className="booking-modal-header">
          <h2 id="booking-modal-title" className="booking-modal-title">
            Book an appointment
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="booking-modal-close"
            aria-label="Close booking"
            onClick={() => closeModal(true)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="booking-modal-body">
          <BookingEmbed
            key={sessionKey}
            bookingUrl={bookingUrl}
            services={services}
            defaultServiceSlug={serviceSlug}
            compact
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
