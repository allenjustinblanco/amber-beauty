import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type LightboxItem = {
  src: string;
  alt: string;
  category: string;
  caption: string;
};

type Props = {
  items: LightboxItem[];
};

const CLOSE_MS = 260;

export default function PortfolioLightbox({ items }: Props) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const openAt = useCallback((idx: number, triggerEl?: HTMLElement | null) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    lastTriggerRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
    setIndex(idx);
    setRendered(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
  }, []);

  const close = useCallback(() => {
    setVisible(false);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimerRef.current = window.setTimeout(() => {
      setRendered(false);
      closeTimerRef.current = null;
      lastTriggerRef.current?.focus();
    }, reduced ? 0 : CLOSE_MS);
  }, []);

  const step = useCallback(
    (delta: number) => {
      setIndex((prev) => (prev + delta + items.length) % items.length);
    },
    [items.length]
  );

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>('[data-lightbox-index]');
      if (!trigger) return;
      const raw = trigger.getAttribute('data-lightbox-index');
      const idx = raw ? Number.parseInt(raw, 10) : NaN;
      if (Number.isNaN(idx) || idx < 0 || idx >= items.length) return;
      event.preventDefault();
      openAt(idx, trigger);
    }

    function onBeforeSwap() {
      setVisible(false);
      setRendered(false);
      document.documentElement.classList.remove('no-scroll');
    }

    document.addEventListener('click', onClick);
    document.addEventListener('astro:before-swap', onBeforeSwap);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('astro:before-swap', onBeforeSwap);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, [items.length, openAt]);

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
        close();
      } else if (event.key === 'ArrowRight') {
        step(1);
      } else if (event.key === 'ArrowLeft') {
        step(-1);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visible, close, step]);

  if (!rendered) return null;

  const current = items[index];
  const counter = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;

  return createPortal(
    <div
      className="lightbox-backdrop"
      data-open={visible ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-label={`${current.category}: ${current.caption}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="lightbox-top">
        <span className="lightbox-counter">{counter}</span>
        <button
          ref={closeBtnRef}
          type="button"
          className="lightbox-btn"
          aria-label="Close gallery view"
          onClick={close}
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

      <div className="lightbox-stage">
        <button
          type="button"
          className="lightbox-btn lightbox-nav lightbox-nav--prev"
          aria-label="Previous photograph"
          onClick={() => step(-1)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M12.5 4.5L7 10l5.5 5.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <figure className="lightbox-figure">
          <img key={current.src} src={current.src} alt={current.alt} className="lightbox-img" />
          <figcaption className="lightbox-caption">
            <span className="lightbox-category">{current.category}</span>
            <span className="lightbox-text">{current.caption}</span>
          </figcaption>
        </figure>

        <button
          type="button"
          className="lightbox-btn lightbox-nav lightbox-nav--next"
          aria-label="Next photograph"
          onClick={() => step(1)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M7.5 4.5L13 10l-5.5 5.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>,
    document.body
  );
}
