import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

const SESSION_KEY = 'amber_beauty_studio_session_v1';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// SHA-256 hash of default demo passcode "amber2026"
// Override in production by setting PUBLIC_ADMIN_PASSWORD_HASH in your env vars.
const DEFAULT_PASSWORD_HASH =
  '649ebeb79cf5b457cb8a59e643cb7892f03a1d83ad0a5142bc7964ff21f65d28';

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getExpectedHash(): string {
  const envHash = import.meta.env.PUBLIC_ADMIN_PASSWORD_HASH;
  return typeof envHash === 'string' && envHash.trim().length === 64
    ? envHash.trim().toLowerCase()
    : DEFAULT_PASSWORD_HASH;
}

function hasValidSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { hash?: string; expiresAt?: number };
    return (
      parsed.hash === getExpectedHash() &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}

function saveSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        hash: getExpectedHash(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

type Props = {
  homeHref: string;
  logoSrc?: string;
  children: (lock: () => void) => React.ReactNode;
};

export default function AdminGate({ homeHref, logoSrc, children }: Props) {
  const [checked, setChecked] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    setUnlocked(hasValidSession());
    setChecked(true);
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  function handleLock() {
    clearAdminSession();
    setUnlocked(false);
    setPassword('');
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password.trim() || verifying) return;
    setVerifying(true);
    setError('');

    try {
      const candidateHash = await sha256Hex(password);
      // Small intentional beat so the tactile unlock animation reads smoothly
      await new Promise((r) => window.setTimeout(r, 320));
      if (candidateHash === getExpectedHash()) {
        if (remember) saveSession();
        setUnlocked(true);
      } else {
        setError('Incorrect passcode. Please try again.');
        setShakeKey((k) => k + 1);
      }
    } catch {
      setError('Unable to verify passcode in this browser.');
    } finally {
      setVerifying(false);
    }
  }

  const timeLabel = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (!checked) {
    return (
      <div className="gate-screen">
        <div className="gate-ambient" aria-hidden="true" />
      </div>
    );
  }

  if (unlocked) {
    return <div className="gate-unlocked">{children(handleLock)}</div>;
  }

  return (
    <div className="gate-screen">
      <div className="gate-ambient" aria-hidden="true">
        <span className="gate-orb gate-orb--one" />
        <span className="gate-orb gate-orb--two" />
        <span className="gate-grain" />
      </div>

      <header className="gate-topbar">
        <a href={homeHref} className="gate-back">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M19 12H5m0 0l6-6m-6 6l6 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Amber Denise Beauty and Artistry
        </a>
        <div className="gate-clock" aria-label="Current local time">
          <span>{dateLabel}</span>
          <span className="gate-clock-sep" aria-hidden="true">·</span>
          <strong>{timeLabel}</strong>
        </div>
      </header>

      <main className="gate-center">
        <div
          key={shakeKey}
          className={`gate-card${error ? ' gate-card--shake' : ''}`}
        >
          <div className="gate-monogram" aria-hidden="true">
            <span className="gate-ring" />
            {logoSrc ? (
              <img src={logoSrc} alt="" className="gate-logo" width="40" height="27" />
            ) : (
              <span className="gate-initials">AD</span>
            )}
          </div>

          <p className="gate-eyebrow">Private Studio Access</p>
          <h1 className="gate-title">Welcome back to the studio.</h1>
          <p className="gate-lede">
            Enter your artist passcode to manage bookings, client beauty profiles, and Stripe deposits.
          </p>

          <form className="gate-form" onSubmit={handleSubmit} noValidate>
            <div className="gate-input-wrap">
              <label htmlFor="admin-passcode" className="gate-label">
                Studio passcode
              </label>
              <div className="gate-input-row">
                <input
                  id="admin-passcode"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  className="gate-input"
                />
                <button
                  type="button"
                  className="gate-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                >
                  {showPassword ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a11.7 11.7 0 0 1-3.1 4.2M6.2 6.2A11.7 11.7 0 0 0 2 12c1 2.5 5 7 10 7a9.7 9.7 0 0 0 4.1-.9"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="gate-error" role="alert">
                {error}
              </p>
            )}

            <label className="gate-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Keep studio unlocked on this device for 12 hours</span>
            </label>

            <button
              type="submit"
              className="gate-submit"
              disabled={!password.trim() || verifying}
            >
              {verifying ? (
                <>
                  <span className="gate-spinner" aria-hidden="true" />
                  Unlocking…
                </>
              ) : (
                <>
                  Enter Studio
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M5 12h14m0 0l-6-6m6 6l-6 6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="gate-foot-meta">
            <span>Cal.com</span>
            <span aria-hidden="true">·</span>
            <span>Stripe</span>
            <span aria-hidden="true">·</span>
            <span>Sanity CMS</span>
          </div>
        </div>
      </main>
    </div>
  );
}
