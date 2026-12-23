import { useEffect, useMemo, useRef, useState } from 'react';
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

type FormStep = 'service' | 'schedule' | 'details';
type BookingStep = FormStep | 'confirmed';

const STEPS: ReadonlyArray<{ id: FormStep; number: string; label: string }> = [
  { id: 'service', number: '01', label: 'Service' },
  { id: 'schedule', number: '02', label: 'Date & time' },
  { id: 'details', number: '03', label: 'Your details' },
];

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

function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function parseSlotTime(slot: string): { hours: number; minutes: number } {
  const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hours: 11, minutes: 0 };
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return { hours, minutes };
}

function formatIcsLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}00`
  );
}

function downloadCalendarInvite(
  service: BookingServiceOption | undefined,
  date: Date,
  slot: string
) {
  const { hours, minutes } = parseSlotTime(slot);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
  const end = new Date(start.getTime() + 90 * 60 * 1000);
  const summary = `Amber Denise Beauty and Artistry — ${service?.name ?? 'Makeup Appointment'}`;
  const description = [
    service ? `Service: ${service.name} (${service.duration}, ${service.price})` : '',
    'Appointment request with Amber Denise Beauty and Artistry.',
  ]
    .filter(Boolean)
    .join('\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Amber Denise Beauty and Artistry//Booking//EN',
    'BEGIN:VEVENT',
    `DTSTART:${formatIcsLocal(start)}`,
    `DTEND:${formatIcsLocal(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `amber-denise-beauty-${service?.slug ?? 'appointment'}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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

  const hasPresetService = Boolean(
    defaultServiceSlug && services.some((s) => s.slug === defaultServiceSlug)
  );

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
    hasPresetService && defaultServiceSlug ? defaultServiceSlug : ''
  );
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [step, setStep] = useState<BookingStep>(hasPresetService ? 'schedule' : 'service');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [showOptional, setShowOptional] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const timesRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const selectedService =
    services.find((s) => s.slug === selectedSlug) ?? services[0];

  const activeStepIndex = STEPS.findIndex((s) => s.id === step);
  const progressPercent =
    activeStepIndex >= 0 ? ((activeStepIndex + 1) / STEPS.length) * 100 : 100;

  // Auto-focus name field on Step 3 for desktop users so they can type immediately
  useEffect(() => {
    if (step !== 'details') return;
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [step]);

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

  const isViewingInitialMonth =
    viewMonth.getFullYear() === initialDate.getFullYear() &&
    viewMonth.getMonth() === initialDate.getMonth();

  function changeMonth(delta: number) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function jumpToEarliest() {
    setViewMonth(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
    setSelectedDate(initialDate);
  }

  function goToStep(next: FormStep) {
    setSubmitError('');
    setStep(next);
  }

  function handleSelectService(slug: string) {
    setSelectedSlug(slug);
    goToStep('schedule');
  }

  function handleSelectDate(date: Date) {
    setSelectedDate(date);
    // On narrow/stacked layouts, gently reveal the time slots right after picking a date
    if (typeof window !== 'undefined' && window.innerWidth < 704) {
      timesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function handleSelectTime(slot: string) {
    setSelectedTime(slot);
    goToStep('details');
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = clientName.trim();
    const trimmedEmail = clientEmail.trim();
    if (!trimmedName) {
      setSubmitError('Please enter your name.');
      nameInputRef.current?.focus();
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setSubmitError('Please enter a valid email address for your confirmation.');
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    setSubmitError('');

    const payload = new URLSearchParams({
      'form-name': 'booking',
      service: selectedService?.name ?? '',
      date: formatDateLong(selectedDate),
      time: selectedTime,
      name: trimmedName,
      email: trimmedEmail,
      phone: clientPhone.trim(),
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
    setStep('service');
    setSelectedTime('');
    setClientNotes('');
    setSubmitError('');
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
          title="Book an appointment with Amber Denise Beauty and Artistry"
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
        <div className="booking-confirmed booking-step-panel" role="status" aria-live="polite">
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
            Thank you, {clientName.trim()}. Your {selectedService?.name.toLowerCase()} appointment
            request is pencilled in for <strong>{formatDateLong(selectedDate)}</strong> at{' '}
            <strong>{selectedTime}</strong>.
          </p>
          <dl className="booking-summary-list">
            <div>
              <dt>Service</dt>
              <dd>{selectedService?.name}</dd>
            </div>
            <div>
              <dt>Date &amp; time</dt>
              <dd>
                {formatDateShort(selectedDate)} · {selectedTime}
              </dd>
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
              <dd>{clientEmail.trim()}</dd>
            </div>
            {clientPhone.trim() && (
              <div>
                <dt>Phone</dt>
                <dd>{clientPhone.trim()}</dd>
              </div>
            )}
          </dl>
          <div className="booking-confirmed-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => downloadCalendarInvite(selectedService, selectedDate, selectedTime)}
            >
              Add to calendar
            </button>
            <button type="button" className="btn btn--ghost" onClick={resetBooking}>
              Book another time
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="booking-stepper">
            <ol className="booking-stepper-list" aria-label="Booking progress">
              {STEPS.map((item, idx) => {
                const isCurrent = item.id === step;
                const isComplete = idx < activeStepIndex;
                return (
                  <li
                    key={item.id}
                    className={`booking-stepper-item${isCurrent ? ' is-current' : ''}${isComplete ? ' is-complete' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    {isComplete ? (
                      <button
                        type="button"
                        className="booking-stepper-btn"
                        onClick={() => goToStep(item.id)}
                      >
                        <span className="booking-stepper-index" aria-hidden="true">
                          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M3.25 8.5L6.5 11.75L12.75 4.75"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                        <span className="booking-stepper-label">{item.label}</span>
                      </button>
                    ) : (
                      <div className="booking-stepper-btn booking-stepper-btn--static">
                        <span className="booking-stepper-index" aria-hidden="true">
                          {item.number}
                        </span>
                        <span className="booking-stepper-label">{item.label}</span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="booking-stepper-track" aria-hidden="true">
              <div
                className="booking-stepper-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {step === 'service' && (
            <div key="service" className="booking-step-panel">
              <div className="booking-step-head">
                <h3 className="booking-step-title">Choose your service</h3>
                <p className="booking-step-lede">
                  Select a service to see available dates and times.
                </p>
              </div>

              <div className="booking-service-grid" role="group" aria-label="Choose a service">
                {services.map((service) => {
                  const active = service.slug === selectedSlug;
                  return (
                    <button
                      key={service.slug}
                      type="button"
                      aria-pressed={active}
                      className={`booking-service-card${active ? ' is-selected' : ''}`}
                      onClick={() => handleSelectService(service.slug)}
                    >
                      <div className="booking-service-card-top">
                        <div>
                          <span className="booking-service-name">{service.name}</span>
                          <span className="booking-service-meta">
                            {service.duration} · {service.price}
                          </span>
                        </div>
                        <span className="booking-service-arrow" aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M3.5 8h9m0 0L8.75 4.25M12.5 8l-3.75 3.75"
                              stroke="currentColor"
                              strokeWidth="1.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </div>
                      <p className="booking-service-summary">{service.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 'schedule' && (
            <div key="schedule" className="booking-step-panel">
              <div className="booking-step-head booking-step-head--row">
                <div>
                  <h3 className="booking-step-title">Select a date &amp; time</h3>
                  <p className="booking-step-lede">
                    {selectedService?.name} · {selectedService?.duration} · {selectedService?.price}
                  </p>
                </div>
                <button
                  type="button"
                  className="booking-change-btn"
                  onClick={() => goToStep('service')}
                >
                  Change service
                </button>
              </div>

              <div className="booking-embed-grid">
                <div className="booking-calendar">
                  <div className="booking-calendar-head">
                    <span className="booking-calendar-month">{monthLabel}</span>
                    <div className="booking-calendar-nav">
                      {!isViewingInitialMonth && (
                        <button
                          type="button"
                          className="booking-earliest-btn"
                          onClick={jumpToEarliest}
                        >
                          Earliest
                        </button>
                      )}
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
                          onClick={() => handleSelectDate(date)}
                        >
                          {date.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="booking-times" ref={timesRef}>
                  <div className="booking-times-head">
                    <p className="booking-times-label">{formatDateLong(selectedDate)}</p>
                    <p className="booking-times-hint">Tap a time to continue</p>
                  </div>
                  <div className="booking-slots" role="group" aria-label="Available times">
                    {TIME_SLOTS.map((slot) => {
                      const active = slot === selectedTime;
                      return (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={active}
                          className={`booking-slot${active ? ' is-selected' : ''}`}
                          onClick={() => handleSelectTime(slot)}
                        >
                          <span>{slot}</span>
                          <svg
                            className="booking-slot-arrow"
                            width="13"
                            height="13"
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M3.5 8h9m0 0L8.75 4.25M12.5 8l-3.75 3.75"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 'details' && (
            <form
              key="details"
              className="booking-details-form booking-step-panel"
              onSubmit={handleConfirm}
              noValidate
            >
              <div className="booking-step-head">
                <h3 className="booking-step-title">Almost done</h3>
                <p className="booking-step-lede">
                  Where should we send your confirmation?
                </p>
              </div>

              <div className="booking-details-bar">
                <div>
                  <strong>{selectedService?.name}</strong>
                  <span>
                    {formatDateShort(selectedDate)} at {selectedTime} · {selectedService?.duration} ·{' '}
                    {selectedService?.price}
                  </span>
                </div>
                <div className="booking-details-bar-links">
                  <button
                    type="button"
                    className="booking-change-btn"
                    onClick={() => goToStep('service')}
                  >
                    Service
                  </button>
                  <button
                    type="button"
                    className="booking-change-btn"
                    onClick={() => goToStep('schedule')}
                  >
                    Date &amp; time
                  </button>
                </div>
              </div>

              <div className="booking-details-fields">
                <div className="field">
                  <label htmlFor="booking-name">
                    Full name <span className="field-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="booking-name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    placeholder="Your name"
                    value={clientName}
                    onChange={(e) => {
                      setClientName(e.target.value);
                      if (submitError) setSubmitError('');
                    }}
                  />
                </div>
                <div className="field">
                  <label htmlFor="booking-email">
                    Email <span className="field-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    inputMode="email"
                    required
                    autoComplete="email"
                    enterKeyHint={showOptional ? 'next' : 'done'}
                    placeholder="you@example.com"
                    value={clientEmail}
                    onChange={(e) => {
                      setClientEmail(e.target.value);
                      if (submitError) setSubmitError('');
                    }}
                  />
                </div>

                {!showOptional && !clientPhone && !clientNotes ? (
                  <div className="booking-field-full">
                    <button
                      type="button"
                      className="booking-optional-toggle"
                      onClick={() => setShowOptional(true)}
                    >
                      <span aria-hidden="true">+</span> Add phone number or notes (optional)
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="field booking-field-full">
                      <label htmlFor="booking-phone">Phone (optional)</label>
                      <input
                        id="booking-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="For day-of updates or quick questions"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                      />
                    </div>
                    <div className="field booking-field-full">
                      <label htmlFor="booking-notes">Occasion &amp; notes (optional)</label>
                      <textarea
                        id="booking-notes"
                        rows={3}
                        placeholder="Venue, look inspiration, number of people, or questions…"
                        value={clientNotes}
                        onChange={(e) => setClientNotes(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>

              {submitError && (
                <div className="form-status form-status--error" role="alert" style={{ marginTop: '1rem' }}>
                  <p>{submitError}</p>
                </div>
              )}

              <div className="booking-step-footer">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => goToStep('schedule')}
                  disabled={submitting}
                >
                  Back
                </button>
                <div className="booking-step-actions">
                  <button type="submit" className="btn btn--primary" disabled={submitting}>
                    {submitting ? 'Confirming…' : 'Confirm appointment'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
