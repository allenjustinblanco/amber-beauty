import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AppointmentRecord,
  AppointmentStatus,
  ClientRecord,
  CrmState,
  CrmTab,
  IntegrationConfig,
  PaymentRecord,
  ServiceRecord,
} from '../../crm/types';
import {
  formatMoney,
  formatShortDate,
  generateId,
  loadCrmState,
  resetCrmState,
  saveCrmState,
  todayIso,
} from '../../crm/store';
import { ClientsPanel } from './ClientsPanel';
import { IntegrationsPanel } from './IntegrationsPanel';
import AdminGate from './AdminGate';
import { Icon, KpiCard, STATUS_LABELS, STATUS_OPTIONS, StatusBadge } from './ui';

const NAV_ITEMS: ReadonlyArray<{
  id: CrmTab;
  label: string;
  shortLabel: string;
  icon: 'overview' | 'calendar' | 'clients' | 'payments' | 'services' | 'integrations';
}> = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: 'overview' },
  { id: 'appointments', label: 'Appointments', shortLabel: 'Bookings', icon: 'calendar' },
  { id: 'clients', label: 'Clients', shortLabel: 'Clients', icon: 'clients' },
  { id: 'payments', label: 'Payments', shortLabel: 'Pay', icon: 'payments' },
  { id: 'services', label: 'Services', shortLabel: 'Services', icon: 'services' },
  { id: 'integrations', label: 'Integrations', shortLabel: 'Apps', icon: 'integrations' },
];

type Props = {
  homeHref: string;
  bookingHref: string;
  logoSrc?: string;
};

export default function CrmApp({ homeHref, bookingHref, logoSrc }: Props) {
  return (
    <AdminGate homeHref={homeHref} logoSrc={logoSrc}>
      {(lockStudio) => (
        <CrmWorkspace
          homeHref={homeHref}
          bookingHref={bookingHref}
          onLock={lockStudio}
        />
      )}
    </AdminGate>
  );
}

function CrmWorkspace({
  homeHref,
  bookingHref,
  onLock,
}: Props & { onLock: () => void }) {
  const [state, setState] = useState<CrmState | null>(null);
  const [tab, setTab] = useState<CrmTab>('overview');
  const [toast, setToast] = useState<string>('');
  const [aptFilter, setAptFilter] = useState<string>('ALL');
  const [showNewApt, setShowNewApt] = useState(false);

  // New appointment form state
  const [aptClientId, setAptClientId] = useState('');
  const [aptServiceId, setAptServiceId] = useState('');
  const [aptDate, setAptDate] = useState(() => todayIso());
  const [aptTime, setAptTime] = useState('11:00 AM');
  const [aptLocation, setAptLocation] = useState('Studio — Suite 4');
  const [aptNotes, setAptNotes] = useState('');

  useEffect(() => {
    const loaded = loadCrmState();
    setState(loaded);
    setAptClientId(loaded.clients[0]?.id ?? '');
    setAptServiceId(loaded.services[0]?.id ?? '');
  }, []);

  useEffect(() => {
    if (state) saveCrmState(state);
  }, [state]);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 2600);
  }

  function pushActivity(
    prev: CrmState,
    type: CrmState['activity'][number]['type'],
    message: string
  ) {
    return [
      { id: generateId('act'), type, message, createdAt: todayIso() },
      ...prev.activity,
    ].slice(0, 12);
  }

  const today = todayIso();

  const metrics = useMemo(() => {
    if (!state) {
      return {
        todayCount: 0,
        upcomingCount: 0,
        collectedCents: 0,
        pendingDepositsCents: 0,
        outstandingBalanceCents: 0,
      };
    }
    const activeApts = state.appointments.filter((a) => a.status !== 'cancelled');
    const todayCount = activeApts.filter((a) => a.date === today).length;
    const upcomingCount = activeApts.filter((a) => a.date >= today && a.status !== 'completed').length;
    const collectedCents = state.payments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.amountCents, 0);
    const pendingDepositsCents = state.payments
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + p.amountCents, 0);
    const outstandingBalanceCents = activeApts
      .filter((a) => a.status !== 'completed')
      .reduce(
        (sum, a) => sum + Math.max(0, a.priceCents - a.depositPaidCents - a.balancePaidCents),
        0
      );
    return {
      todayCount,
      upcomingCount,
      collectedCents,
      pendingDepositsCents,
      outstandingBalanceCents,
    };
  }, [state, today]);

  if (!state) {
    return (
      <div className="crm-loading">
        <span>Loading Amber Denise Beauty and Artistry…</span>
      </div>
    );
  }

  const clientMap = new Map(state.clients.map((c) => [c.id, c]));
  const serviceMap = new Map(state.services.map((s) => [s.id, s]));

  function copyLink(url: string, label: string) {
    navigator.clipboard?.writeText(url).catch(() => {});
    notify(`${label} copied`);
  }

  function handleAddClient(client: Omit<ClientRecord, 'id' | 'createdAt'>) {
    const record: ClientRecord = {
      ...client,
      id: generateId('cli'),
      createdAt: todayIso(),
    };
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clients: [record, ...prev.clients],
        activity: pushActivity(prev, 'client', `Added new client: ${record.name}`),
      };
    });
    notify(`Added ${record.name}`);
  }

  function handleUpdateClient(id: string, patch: Partial<ClientRecord>) {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      };
    });
  }

  function handleCreateAppointment(e: FormEvent) {
    e.preventDefault();
    if (!state) return;
    const client = clientMap.get(aptClientId) ?? state.clients[0];
    const svc = serviceMap.get(aptServiceId) ?? state.services[0];
    if (!client || !svc) return;

    const record: AppointmentRecord = {
      id: generateId('apt'),
      clientId: client.id,
      serviceId: svc.id,
      date: aptDate,
      time: aptTime,
      durationMinutes: svc.durationMinutes,
      location: aptLocation.trim() || 'Studio — Suite 4',
      status: 'confirmed',
      priceCents: svc.priceCents,
      depositCents: svc.depositCents,
      depositPaidCents: 0,
      balancePaidCents: 0,
      notes: aptNotes.trim(),
      createdAt: todayIso(),
    };
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        appointments: [record, ...prev.appointments],
        activity: pushActivity(
          prev,
          'appointment',
          `Scheduled ${svc.name} for ${client.name} on ${formatShortDate(record.date)}`
        ),
      };
    });
    setAptNotes('');
    setShowNewApt(false);
    notify('Appointment added');
  }

  function handleUpdateAptStatus(id: string, status: AppointmentStatus) {
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.appointments.find((a) => a.id === id);
      const clientName = target ? clientMap.get(target.clientId)?.name ?? 'Client' : 'Client';
      return {
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
        activity: pushActivity(
          prev,
          'appointment',
          `${clientName} marked as ${STATUS_LABELS[status]}`
        ),
      };
    });
    notify(`Updated to ${STATUS_LABELS[status]}`);
  }

  function handleRecordDeposit(apt: AppointmentRecord) {
    const client = clientMap.get(apt.clientId);
    const svc = serviceMap.get(apt.serviceId);
    const remainingDeposit = Math.max(0, apt.depositCents - apt.depositPaidCents);
    if (remainingDeposit <= 0) {
      notify('Deposit already recorded');
      return;
    }
    const payment: PaymentRecord = {
      id: generateId('pay'),
      appointmentId: apt.id,
      clientId: apt.clientId,
      amountCents: remainingDeposit,
      kind: 'deposit',
      status: 'paid',
      method: 'Stripe Link',
      stripeSessionId: `cs_manual_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: todayIso(),
      description: `${svc?.name ?? 'Service'} deposit — ${client?.name ?? 'Client'}`,
    };
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === apt.id
            ? {
                ...a,
                depositPaidCents: a.depositCents,
                status: a.status === 'inquiry' || a.status === 'confirmed' ? 'deposit_paid' : a.status,
              }
            : a
        ),
        payments: [payment, ...prev.payments],
        activity: pushActivity(
          prev,
          'stripe',
          `Deposit recorded (${formatMoney(remainingDeposit)}) for ${client?.name ?? 'Client'}`
        ),
      };
    });
    notify('Deposit marked paid');
  }

  function handleMarkPaymentPaid(payId: string) {
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.payments.find((p) => p.id === payId);
      if (!target) return prev;
      return {
        ...prev,
        payments: prev.payments.map((p) => (p.id === payId ? { ...p, status: 'paid' } : p)),
        appointments: target.appointmentId
          ? prev.appointments.map((a) =>
              a.id === target.appointmentId
                ? {
                    ...a,
                    depositPaidCents:
                      target.kind === 'deposit' ? a.depositCents : a.depositPaidCents,
                    status: target.kind === 'deposit' ? 'deposit_paid' : a.status,
                  }
                : a
            )
          : prev.appointments,
        activity: pushActivity(prev, 'stripe', `Marked paid: ${target.description}`),
      };
    });
    notify('Payment marked paid');
  }

  function handleUpdateService(id: string, patch: Partial<ServiceRecord>) {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      };
    });
  }

  function handleUpdateIntegrations(patch: Partial<IntegrationConfig>) {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        integrations: { ...prev.integrations, ...patch },
      };
    });
  }

  function handleSimulateCalcomBooking() {
    const newClient: ClientRecord = {
      id: generateId('cli'),
      name: 'Maya Lin',
      email: 'maya.lin@example.com',
      phone: '+1 (555) 740-1129',
      tags: ['New', 'Bridal'],
      source: 'Cal.com',
      createdAt: todayIso(),
      notes: 'Synced automatically from simulated Cal.com BOOKING_CREATED webhook.',
      beautyProfile: {
        skinType: '',
        undertone: '',
        foundationShade: '',
        allergies: '',
        preferredLashes: '',
        lipCombo: '',
        lookNotes: 'Bridal inquiry — wants soft satin skin.',
      },
    };
    const svc = state.services[0];
    const apt: AppointmentRecord = {
      id: generateId('apt'),
      clientId: newClient.id,
      serviceId: svc.id,
      date: todayIso(),
      time: '4:30 PM',
      durationMinutes: svc.durationMinutes,
      location: 'Studio — Suite 4',
      status: 'inquiry',
      priceCents: svc.priceCents,
      depositCents: svc.depositCents,
      depositPaidCents: 0,
      balancePaidCents: 0,
      notes: 'Auto-created from Cal.com webhook',
      calcomBookingId: `cal_sim_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: todayIso(),
    };
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clients: [newClient, ...prev.clients],
        appointments: [apt, ...prev.appointments],
        activity: pushActivity(
          prev,
          'calcom',
          `Cal.com webhook: New booking from Maya Lin (${svc.name})`
        ),
      };
    });
    notify('Simulated Cal.com booking received');
  }

  function handleSimulateStripeDeposit() {
    const pendingApt =
      state.appointments.find((a) => a.depositPaidCents < a.depositCents && a.status !== 'cancelled') ??
      state.appointments[0];
    if (!pendingApt) return;
    handleRecordDeposit(pendingApt);
  }

  function handleResetDemo() {
    const fresh = resetCrmState();
    setState(fresh);
    notify('Demo data restored');
  }

  const todaySchedule = state.appointments
    .filter((a) => a.date === today && a.status !== 'cancelled')
    .sort((a, b) => a.time.localeCompare(b.time));

  const filteredAppointments = state.appointments
    .filter((a) => {
      if (aptFilter === 'ALL') return true;
      if (aptFilter === 'UPCOMING') return a.date >= today && a.status !== 'cancelled' && a.status !== 'completed';
      return a.status === aptFilter;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  return (
    <div className="crm-shell">
      <aside className="crm-sidebar">
        <div className="crm-brand-row">
          <div className="crm-brand">
            <span className="crm-brand-mark">
              Amber Denise
              <span className="crm-brand-mark-sub">Beauty and Artistry</span>
            </span>
            <span className="crm-brand-sub">Studio CRM</span>
          </div>
          <div className="crm-mobile-top-actions">
            <a href={homeHref} className="crm-icon-pill" aria-label="Back to website">
              <Icon name="arrow-left" />
            </a>
            <button
              type="button"
              className="crm-icon-pill crm-icon-pill--gold"
              onClick={onLock}
              aria-label="Lock studio"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <nav className="crm-nav" aria-label="CRM sections">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`crm-nav-btn${tab === item.id ? ' is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon name={item.icon} />
              <span className="crm-nav-label-desktop">{item.label}</span>
              <span className="crm-nav-label-mobile">{item.shortLabel}</span>
            </button>
          ))}
        </nav>

        <div className="crm-sidebar-foot">
          <a href={bookingHref} className="crm-side-link">
            Open public booking
          </a>
          <a href={homeHref} className="crm-side-link">
            <Icon name="arrow-left" /> Back to website
          </a>
          <button
            type="button"
            className="crm-side-link crm-lock-btn"
            onClick={onLock}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Lock studio
          </button>
        </div>
      </aside>

      <main className="crm-main">
        <header className="crm-header">
          <div>
            <p className="crm-eyebrow">Studio workspace</p>
            <h1 className="crm-title">
              {NAV_ITEMS.find((n) => n.id === tab)?.label ?? 'Overview'}
            </h1>
          </div>
          <div className="crm-header-actions">
            <button
              type="button"
              className="crm-btn crm-btn--ghost"
              onClick={() => copyLink(state.integrations.calcomBookingUrl, 'Booking link')}
            >
              <Icon name="copy" /> Booking link
            </button>
            <button
              type="button"
              className="crm-btn crm-btn--primary"
              onClick={() => {
                setTab('appointments');
                setShowNewApt(true);
              }}
            >
              <Icon name="plus" /> New booking
            </button>
          </div>
        </header>

        {tab === 'overview' && (
          <div className="crm-section">
            <div className="crm-kpi-grid">
              <KpiCard
                label="Today's bookings"
                value={String(metrics.todayCount)}
                sub={`${metrics.upcomingCount} upcoming total`}
              />
              <KpiCard
                label="Collected revenue"
                value={formatMoney(metrics.collectedCents)}
                sub="Paid via Stripe & manual"
              />
              <KpiCard
                label="Pending deposits"
                value={formatMoney(metrics.pendingDepositsCents)}
                sub="Awaiting Stripe checkout"
              />
              <KpiCard
                label="Remaining balances"
                value={formatMoney(metrics.outstandingBalanceCents)}
                sub="Due on appointment day"
              />
            </div>

            <div className="crm-overview-grid">
              <div className="crm-card">
                <div className="crm-card-head">
                  <h2 className="crm-card-title">Today&apos;s schedule</h2>
                  <button
                    type="button"
                    className="crm-text-btn"
                    onClick={() => setTab('appointments')}
                  >
                    View all
                  </button>
                </div>
                {todaySchedule.length === 0 ? (
                  <p className="crm-empty">No appointments scheduled for today.</p>
                ) : (
                  <div className="crm-list">
                    {todaySchedule.map((apt) => {
                      const client = clientMap.get(apt.clientId);
                      const svc = serviceMap.get(apt.serviceId);
                      const depositOwed = Math.max(0, apt.depositCents - apt.depositPaidCents);
                      return (
                        <div key={apt.id} className="crm-schedule-row">
                          <div className="crm-schedule-time">{apt.time}</div>
                          <div className="crm-schedule-info">
                            <strong>{client?.name ?? 'Client'}</strong>
                            <span>
                              {svc?.name ?? 'Service'} · {apt.location}
                            </span>
                            {apt.notes && <small>{apt.notes}</small>}
                          </div>
                          <div className="crm-schedule-actions">
                            <StatusBadge status={apt.status} />
                            {depositOwed > 0 && (
                              <button
                                type="button"
                                className="crm-btn crm-btn--soft crm-btn--sm"
                                onClick={() => handleRecordDeposit(apt)}
                              >
                                Mark deposit paid
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="crm-card">
                <div className="crm-card-head">
                  <h2 className="crm-card-title">Integration feed</h2>
                  <button
                    type="button"
                    className="crm-text-btn"
                    onClick={() => setTab('integrations')}
                  >
                    Configure
                  </button>
                </div>
                <div className="crm-activity">
                  {state.activity.slice(0, 6).map((item) => (
                    <div key={item.id} className="crm-activity-row">
                      <span className={`crm-activity-pill crm-activity-pill--${item.type}`}>
                        {item.type}
                      </span>
                      <div>
                        <p>{item.message}</p>
                        <small>{formatShortDate(item.createdAt)}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'appointments' && (
          <div className="crm-section">
            <div className="crm-toolbar">
              <div className="crm-filter-row">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'UPCOMING', label: 'Upcoming' },
                  { id: 'inquiry', label: 'Inquiry' },
                  { id: 'deposit_paid', label: 'Deposit paid' },
                  { id: 'completed', label: 'Completed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`crm-chip${aptFilter === f.id ? ' is-active' : ''}`}
                    onClick={() => setAptFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="crm-btn crm-btn--primary"
                onClick={() => setShowNewApt((v) => !v)}
              >
                <Icon name="plus" /> New appointment
              </button>
            </div>

            {showNewApt && (
              <form className="crm-card crm-form-grid" onSubmit={handleCreateAppointment}>
                <div className="crm-field">
                  <label>Client</label>
                  <select
                    className="crm-select"
                    value={aptClientId}
                    onChange={(e) => setAptClientId(e.target.value)}
                  >
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="crm-field">
                  <label>Service</label>
                  <select
                    className="crm-select"
                    value={aptServiceId}
                    onChange={(e) => setAptServiceId(e.target.value)}
                  >
                    {state.services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatMoney(s.priceCents)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="crm-field">
                  <label>Date</label>
                  <input
                    type="date"
                    className="crm-input"
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                  />
                </div>
                <div className="crm-field">
                  <label>Time</label>
                  <input
                    className="crm-input"
                    value={aptTime}
                    onChange={(e) => setAptTime(e.target.value)}
                    placeholder="10:00 AM"
                  />
                </div>
                <div className="crm-field">
                  <label>Location</label>
                  <input
                    className="crm-input"
                    value={aptLocation}
                    onChange={(e) => setAptLocation(e.target.value)}
                  />
                </div>
                <div className="crm-field">
                  <label>Notes</label>
                  <input
                    className="crm-input"
                    value={aptNotes}
                    onChange={(e) => setAptNotes(e.target.value)}
                    placeholder="Trial details, dress color, venue…"
                  />
                </div>
                <div className="crm-form-actions crm-field--full">
                  <button
                    type="button"
                    className="crm-btn crm-btn--ghost"
                    onClick={() => setShowNewApt(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="crm-btn crm-btn--primary">
                    Save appointment
                  </button>
                </div>
              </form>
            )}

            <div className="crm-card crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Deposit</th>
                    <th>Total</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((apt) => {
                    const client = clientMap.get(apt.clientId);
                    const svc = serviceMap.get(apt.serviceId);
                    const owed = Math.max(0, apt.depositCents - apt.depositPaidCents);
                    return (
                      <tr key={apt.id}>
                        <td data-label="Date">
                          <strong>{formatShortDate(apt.date)}</strong>
                          <span className="crm-cell-sub">{apt.time}</span>
                        </td>
                        <td data-label="Client">
                          <strong>{client?.name ?? 'Client'}</strong>
                          <span className="crm-cell-sub">{apt.location}</span>
                        </td>
                        <td data-label="Service">
                          {svc?.name ?? 'Service'}
                          {apt.calcomBookingId && (
                            <span className="crm-cell-sub crm-mono">{apt.calcomBookingId}</span>
                          )}
                        </td>
                        <td data-label="Status">
                          <select
                            className="crm-status-select"
                            value={apt.status}
                            onChange={(e) =>
                              handleUpdateAptStatus(apt.id, e.target.value as AppointmentStatus)
                            }
                            aria-label={`Status for ${client?.name ?? 'appointment'}`}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {STATUS_LABELS[opt]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td data-label="Deposit">
                          {owed === 0 ? (
                            <span className="crm-paid-text">
                              {formatMoney(apt.depositPaidCents)} paid
                            </span>
                          ) : (
                            <span className="crm-due-text">{formatMoney(owed)} due</span>
                          )}
                        </td>
                        <td data-label="Total">{formatMoney(apt.priceCents)}</td>
                        <td className="crm-td-actions">
                          <div className="crm-row-actions">
                            {owed > 0 && (
                              <button
                                type="button"
                                className="crm-btn crm-btn--soft crm-btn--sm"
                                onClick={() => handleRecordDeposit(apt)}
                              >
                                Record deposit
                              </button>
                            )}
                            {svc && (
                              <button
                                type="button"
                                className="crm-btn crm-btn--ghost crm-btn--sm"
                                onClick={() =>
                                  copyLink(svc.stripePaymentLink, `${svc.name} Stripe link`)
                                }
                              >
                                Copy link
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'clients' && (
          <ClientsPanel
            clients={state.clients}
            appointments={state.appointments}
            payments={state.payments}
            services={state.services}
            onAddClient={handleAddClient}
            onUpdateClient={handleUpdateClient}
          />
        )}

        {tab === 'payments' && (
          <div className="crm-section">
            <div className="crm-kpi-grid">
              <KpiCard label="Total collected" value={formatMoney(metrics.collectedCents)} />
              <KpiCard label="Pending deposits" value={formatMoney(metrics.pendingDepositsCents)} />
              <KpiCard
                label="Remaining balances"
                value={formatMoney(metrics.outstandingBalanceCents)}
              />
            </div>

            <div className="crm-card">
              <h2 className="crm-card-title">Stripe deposit links</h2>
              <p className="crm-card-sub">
                Create free Payment Links in your Stripe Dashboard and paste them in Services.
              </p>
              <div className="crm-link-grid">
                {state.services.map((svc) => (
                  <div key={svc.id} className="crm-link-card">
                    <div>
                      <strong>{svc.name}</strong>
                      <span>{formatMoney(svc.depositCents)} deposit</span>
                    </div>
                    <button
                      type="button"
                      className="crm-btn crm-btn--ghost crm-btn--sm"
                      onClick={() => copyLink(svc.stripePaymentLink, `${svc.name} deposit link`)}
                    >
                      <Icon name="copy" /> Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="crm-card crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {state.payments.map((pay) => (
                    <tr key={pay.id}>
                      <td data-label="Date">{formatShortDate(pay.createdAt)}</td>
                      <td data-label="Description">
                        <strong>{pay.description}</strong>
                        {pay.stripeSessionId && (
                          <span className="crm-cell-sub crm-mono">{pay.stripeSessionId}</span>
                        )}
                      </td>
                      <td data-label="Method">{pay.method}</td>
                      <td data-label="Status">
                        <StatusBadge status={pay.status} />
                      </td>
                      <td data-label="Amount">
                        <strong>{formatMoney(pay.amountCents)}</strong>
                      </td>
                      <td className="crm-td-actions">
                        {pay.status === 'pending' && (
                          <button
                            type="button"
                            className="crm-btn crm-btn--soft crm-btn--sm"
                            onClick={() => handleMarkPaymentPaid(pay.id)}
                          >
                            Mark paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'services' && (
          <div className="crm-section">
            <p className="crm-card-sub">
              Edit pricing, deposit amounts, Cal.com event slugs, and Stripe Payment Links. Mirrors
              the Sanity CMS schema in <code>sanity/schemas/service.ts</code>.
            </p>
            <div className="crm-services-grid">
              {state.services.map((svc) => (
                <div key={svc.id} className="crm-card crm-service-card">
                  <div className="crm-int-head">
                    <h3 className="crm-card-title">{svc.name}</h3>
                    <span className="crm-tag">{svc.durationLabel}</span>
                  </div>
                  <p className="crm-card-sub">{svc.summary}</p>
                  <div className="crm-form-grid">
                    <div className="crm-field">
                      <label>Price (USD)</label>
                      <input
                        type="number"
                        className="crm-input"
                        value={svc.priceCents / 100}
                        onChange={(e) =>
                          handleUpdateService(svc.id, {
                            priceCents: Math.max(0, Math.round(Number(e.target.value) * 100)),
                          })
                        }
                      />
                    </div>
                    <div className="crm-field">
                      <label>Deposit (USD)</label>
                      <input
                        type="number"
                        className="crm-input"
                        value={svc.depositCents / 100}
                        onChange={(e) =>
                          handleUpdateService(svc.id, {
                            depositCents: Math.max(0, Math.round(Number(e.target.value) * 100)),
                          })
                        }
                      />
                    </div>
                    <div className="crm-field crm-field--full">
                      <label>Cal.com event slug</label>
                      <input
                        className="crm-input crm-mono"
                        value={svc.calEventSlug}
                        onChange={(e) =>
                          handleUpdateService(svc.id, { calEventSlug: e.target.value })
                        }
                      />
                    </div>
                    <div className="crm-field crm-field--full">
                      <label>Stripe deposit Payment Link</label>
                      <input
                        className="crm-input crm-mono"
                        value={svc.stripePaymentLink}
                        onChange={(e) =>
                          handleUpdateService(svc.id, { stripePaymentLink: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'integrations' && (
          <IntegrationsPanel
            integrations={state.integrations}
            onUpdate={handleUpdateIntegrations}
            onSimulateCalcomBooking={handleSimulateCalcomBooking}
            onSimulateStripeDeposit={handleSimulateStripeDeposit}
            onResetDemo={handleResetDemo}
            onNotify={notify}
          />
        )}
      </main>

      {toast && (
        <div className="crm-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
