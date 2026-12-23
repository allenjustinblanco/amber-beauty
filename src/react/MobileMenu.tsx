import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';

type NavItem = { label: string; href: string };

type Props = {
  nav: NavItem[];
  currentPath?: string;
  bookingUrl: string;
  email?: string;
};

const CLOSE_DURATION_MS = 340;

const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const withBase = (path: string) => (path.startsWith('/') ? `${base}${path}` : path);

const serviceLinks = [
  { label: 'Bridal', href: withBase('/services/#bridal') },
  { label: 'Events', href: withBase('/services/#events') },
  { label: 'Editorial', href: withBase('/services/#photoshoot') },
  { label: 'Lessons', href: withBase('/services/#lessons') },
];

function normalizePath(p: string) {
  return p.replace(/\/index\.html$/, '').replace(/\/$/, '') || '/';
}

export default function MobileMenu({ nav, currentPath: initialPath = '/', email }: Props) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [currentPath, setCurrentPath] = useState(initialPath);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const syncPath = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    syncPath();
    document.addEventListener('astro:page-load', syncPath);
    return () => {
      document.removeEventListener('astro:page-load', syncPath);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const openMenu = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setRendered(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setVisible(true);
      });
    });
  }, []);

  const closeMenu = useCallback((returnFocus = false) => {
    setVisible(false);
    if (returnFocus) {
      buttonRef.current?.focus();
    }
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimerRef.current = window.setTimeout(
      () => {
        setRendered(false);
        closeTimerRef.current = null;
      },
      reduced ? 0 : CLOSE_DURATION_MS
    );
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (visible) {
      root.classList.add('no-scroll');
      firstLinkRef.current?.focus();
    } else {
      root.classList.remove('no-scroll');
    }
    return () => root.classList.remove('no-scroll');
  }, [visible]);

  useEffect(() => {
    if (!visible) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeMenu(true);
        return;
      }
      if (event.key !== 'Tab') return;

      const overlay = overlayRef.current;
      if (!overlay) return;
      const focusables = overlay.querySelectorAll<HTMLElement>('a[href], button');
      if (focusables.length === 0) return;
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
  }, [visible, closeMenu]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="menu-button"
        aria-expanded={visible}
        aria-controls="mobile-menu-overlay"
        aria-label={visible ? 'Close menu' : 'Open menu'}
        onClick={() => (visible ? closeMenu(false) : openMenu())}
      >
        <span className="menu-button-text">Menu</span>
        <svg viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth={1.35} aria-hidden="true">
          <line x1="0" y1="3.5" x2="20" y2="3.5" />
          <line x1="5" y1="10.5" x2="20" y2="10.5" />
        </svg>
      </button>

      {rendered &&
        createPortal(
          <div
            id="mobile-menu-overlay"
            ref={overlayRef}
            className="menu-overlay on-dark"
            data-open={visible ? 'true' : 'false'}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div className="container menu-overlay-top">
              <a
                href={withBase('/')}
                className="wordmark"
                style={{ color: 'var(--text-on-dark)' }}
                onClick={() => closeMenu(false)}
              >
                <img
                  src={withBase('/images/logo-ad-gold.png')}
                  alt=""
                  className="wordmark-logo"
                  width="40"
                  height="27"
                />
                <span className="wordmark-text">
                  <span className="wordmark-name">Amber Denise</span>{' '}
                  <span className="wordmark-sub">Beauty and Artistry</span>
                </span>
              </a>
              <button
                type="button"
                className="menu-button"
                aria-label="Close menu"
                onClick={() => closeMenu(true)}
              >
                <span className="menu-button-text">Close</span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.35} aria-hidden="true">
                  <path d="M2.5 2.5l11 11M13.5 2.5l-11 11" />
                </svg>
              </button>
            </div>

            <div className="container menu-overlay-body">
              <nav className="menu-overlay-links" aria-label="Mobile">
                {nav.map((item, i) => {
                  const itemPath = item.href.replace(/\/$/, '') || '/';
                  const isActive = itemPath === currentPath;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      ref={i === 0 ? firstLinkRef : undefined}
                      style={{ '--item-index': i } as CSSProperties}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => closeMenu(false)}
                    >
                      <span className="menu-link-label">{item.label}</span>
                    </a>
                  );
                })}
              </nav>

              <div className="menu-overlay-footer">
                <ul className="menu-services" aria-label="Services">
                  {serviceLinks.map((s) => (
                    <li key={s.href}>
                      <a href={s.href} onClick={() => closeMenu(false)}>
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>

                <div className="menu-overlay-actions">
                  <a
                    href={withBase('/booking/#calendar')}
                    className="btn btn--primary menu-overlay-cta"
                    data-booking-trigger
                    onClick={() => closeMenu(false)}
                  >
                    Book an appointment
                  </a>
                  {email && (
                    <a href={`mailto:${email}`} className="menu-overlay-email">
                      {email}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
