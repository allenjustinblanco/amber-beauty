import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';

export type BookingServiceOption = {
  slug: string;
  name: string;
  price: string;
  duration: string;
  summary: string;
};

type Props = {
  bookingUrl: string;
  services: BookingServiceOption[];
  defaultServiceSlug?: string;
  compact?: boolean;
};

const TIME_SLOTS = ['9:30 AM', '11:00 AM', '1:00 PM', '2:30 PM', '4:00 PM', '5:30 PM'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isPlaceholderUrl(url: string): boolean {
  return !url || /your-username|placeholder/i.test(url);
}

function buildEmbedUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('cal.com')) {
      if (!parsed.searchParams.has('embed')) parsed.searchParams.set('embed', 'true');
      if (!parsed.searchParams.has('layout')) parsed.searchParams.set('layout', 'month_view');
      if (!parsed.searchParams.has('theme')) parsed.searchParams.set('theme', 'light');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function formatDateLong(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function BookingEmbed({
  bookingUrl,
  services,
  defaultServiceSlug,
  compact = false,
}: Props) {
  const live = !isPlaceholderUrl(bookingUrl);
  const embedSrc = useMemo(() => (live ? buildEmbedUrl(bookingUrl) : ''), [live, bookingUrl]);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  // Interactive native embed state (used seamlessly while bookingUrl is still a placeholder)
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const initialDate = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 2);
    return d;
  }, [today]);

  const [selectedSlug, setSelectedSlug] = useState(
    defaultServiceSlug && services.some((s) => s.slug === defaultServiceSlug)
      ? defaultServiceSlug
      : services[0]?.slug ?? ''
  );
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [selectedTime, setSelectedTime] = useState<string>(TIME_SLOTS[1]);
  const [step, setStep] = useState<'schedule' | 'details' | 'confirmed'>('schedule');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const selectedService =
    services.find((s) => s.slug === selectedSlug) ?? services[0];

  const monthDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<Date | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(year, month, day));
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = viewMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const canGoPrevMonth =
    viewMonth.getFullYear() > today.getFullYear() ||
    (viewMonth.getFullYear() === today.getFullYear() && viewMonth.getMonth() > today.getMonth());

  function changeMonth(delta: number) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clientName.trim() || !clientEmail.trim() || submitting) return;
    setSubmitting(true);
    setSubmitError('');

    const payload = new URLSearchParams({
      'form-name': 'booking',
      service: selectedService?.name ?? '',
      date: formatDateLong(selectedDate),
      time: selectedTime,
      name: clientName.trim(),
      email: clientEmail.trim(),
      notes: clientNotes.trim(),
    });

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString(),
      });
      if (response.status >= 500) {
        throw new Error(`Submit failed: ${response.status}`);
      }
      setStep('confirmed');
    } catch {
      setSubmitError('Could not send your booking request right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetBooking() {
    setStep('schedule');
    setClientNotes('');
  }

  if (live) {
    return (
      <div className={`booking-embed booking-embed--iframe${compact ? ' booking-embed--compact' : ''}`}>
        {!iframeLoaded && (
          <div className="booking-embed-loading" aria-live="polite">
            <span className="booking-embed-spinner" aria-hidden="true" />
            <span>Loading available times…</span>
          </div>
        )}
        <iframe
          src={embedSrc}
          title="Book an appointment with Amber Beauty"
          className={`booking-embed-frame${iframeLoaded ? ' is-loaded' : ''}`}
          loading="lazy"
          onLoad={() => setIframeLoaded(true)}
        />
      </div>
    );
  }

  return (
    <div className={`booking-embed${compact ? ' booking-embed--compact' : ''}`}>
      {step === 'confirmed' ? (
        <div className="booking-confirmed" role="status" aria-live="polite">
          <div className="booking-confirmed-mark" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h3>Request received</h3>
          <p className="booking-confirmed-lede">
            Thank you, {clientName}. Your {selectedService?.name.toLowerCase()} appointment request is
            pencilled in for <strong>{formatDateLong(selectedDate)}</strong> at{' '}
            <strong>{selectedTime}</strong>.
          </p>
          <dl className="booking-summary-list">
            <div>
              <dt>Service</dt>
              <dd>{selectedService?.name}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{selectedService?.duration}</dd>
            </div>
            <div>
              <dt>Estimate</dt>
              <dd>{selectedService?.price}</dd>
            </div>
            <div>
              <dt>Confirmation sent to</dt>
              <dd>{clientEmail}</dd>
            </div>
          </dl>
          <button type="button" className="btn btn--ghost" onClick={resetBooking}>
            Book another time
          </button>
        </div>
      ) : (
        <>
          <div className="booking-embed-services" role="group" aria-label="Choose a service">
            {services.map((service) => {
              const active = service.slug === selectedSlug;
              return (
                <button
                  key={service.slug}
                  type="button"
                  aria-pressed={active}
                  className={`booking-service-pill${active ? ' is-selected' : ''}`}
                  onClick={() => setSelectedSlug(service.slug)}
                >
                  <span className="booking-service-name">{service.name}</span>
                  <span className="booking-service-meta">
                    {service.duration} · {service.price}
                  </span>
                </button>
              );
            })}
          </div>

          {step === 'schedule' ? (
            <div className="booking-embed-grid">
              <div className="booking-calendar">
                <div className="booking-calendar-head">
                  <span className="booking-calendar-month">{monthLabel}</span>
                  <div className="booking-calendar-nav">
                    <button
                      type="button"
                      className="booking-nav-btn"
                      onClick={() => changeMonth(-1)}
                      disabled={!canGoPrevMonth}
                      aria-label="Previous month"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path
                          d="M10 3.5L5.5 8 10 12.5"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="booking-nav-btn"
                      onClick={() => changeMonth(1)}
                      aria-label="Next month"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path
                          d="M6 3.5L10.5 8 6 12.5"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="booking-weekdays" aria-hidden="true">
                  {WEEKDAYS.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                <div className="booking-days">
                  {monthDays.map((date, idx) => {
                    if (!date) return <span key={`empty-${idx}`} className="booking-day-empty" />;
                    const isPast = date < today;
                    const isSelected = isSameDay(date, selectedDate);
                    const isToday = isSameDay(date, today);
                    return (
                      <button
                        key={date.toISOString()}
                        type="button"
                        disabled={isPast}
                        className={`booking-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                        aria-pressed={isSelected}
                        aria-label={formatDateLong(date)}
                        onClick={() => setSelectedDate(date)}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="booking-times">
                <p className="booking-times-label">{formatDateLong(selectedDate)}</p>
                <div className="booking-slots" role="group" aria-label="Available times">
                  {TIME_SLOTS.map((slot) => {
                    const active = slot === selectedTime;
                    return (
                      <button
                        key={slot}
                        type="button"
                        aria-pressed={active}
                        className={`booking-slot${active ? ' is-selected' : ''}`}
                        onClick={() => setSelectedTime(slot)}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                <div className="booking-times-footer">
                  <div className="booking-selection-note">
                    <strong>{selectedService?.name}</strong>
                    <span>
                      {selectedService?.duration} · {selectedService?.price}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary booking-continue"
                    onClick={() => setStep('details')}
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form className="booking-details-form" onSubmit={handleConfirm}>
              <div className="booking-details-bar">
                <div>
                  <strong>{selectedService?.name}</strong>
                  <span>
                    {formatDateLong(selectedDate)} at {selectedTime}
                  </span>
                </div>
                <button
                  type="button"
                  className="booking-change-btn"
                  onClick={() => setStep('schedule')}
                >
                  Change time
                </button>
              </div>

              <div className="booking-details-fields">
                <div className="field">
                  <label htmlFor="booking-name">
                    Full name <span className="field-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="booking-email">
                    Email <span className="field-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                  />
                </div>
                <div className="field booking-field-full">
                  <label htmlFor="booking-notes">Occasion & notes (optional)</label>
                  <textarea
                    id="booking-notes"
                    rows={3}
                    placeholder="Venue, look inspiration, number of people, or questions…"
                    value={clientNotes}
                    onChange={(e) => setClientNotes(e.target.value)}
                  />
                </div>
              </div>

              {submitError && (
                <div className="form-status form-status--error" role="alert" style={{ marginTop: '1rem' }}>
                  <p>{submitError}</p>
                </div>
              )}

              <div className="booking-details-actions">
                <button type="submit" className="btn btn--primary" disabled={submitting}>
                  {submitting ? 'Confirming…' : 'Confirm appointment'}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
