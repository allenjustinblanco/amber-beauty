import type { CrmState } from './types';
import { createSeedState } from './seed';

const STORAGE_KEY = 'amber_beauty_crm_v1';

export function loadCrmState(): CrmState {
  if (typeof window === 'undefined') return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<CrmState>;
    const seed = createSeedState();
    return {
      clients: Array.isArray(parsed.clients) ? parsed.clients : seed.clients,
      services: Array.isArray(parsed.services) ? parsed.services : seed.services,
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : seed.appointments,
      payments: Array.isArray(parsed.payments) ? parsed.payments : seed.payments,
      integrations: { ...seed.integrations, ...(parsed.integrations ?? {}) },
      activity: Array.isArray(parsed.activity) ? parsed.activity : seed.activity,
    };
  } catch {
    return createSeedState();
  }
}

export function saveCrmState(state: CrmState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing modes
  }
}

export function resetCrmState(): CrmState {
  const seed = createSeedState();
  saveCrmState(seed);
  return seed;
}

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
