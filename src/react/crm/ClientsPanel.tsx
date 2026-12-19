import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AppointmentRecord,
  BeautyProfile,
  ClientRecord,
  ClientTag,
  PaymentRecord,
  ServiceRecord,
} from '../../crm/types';
import { formatMoney, formatShortDate } from '../../crm/store';
import { Icon, StatusBadge } from './ui';

const ALL_TAGS: ClientTag[] = ['Bridal', 'VIP', 'Editorial', 'Repeat', 'Referral', 'New'];

type Props = {
  clients: ClientRecord[];
  appointments: AppointmentRecord[];
  payments: PaymentRecord[];
  services: ServiceRecord[];
  onAddClient: (client: Omit<ClientRecord, 'id' | 'createdAt'>) => void;
  onUpdateClient: (id: string, patch: Partial<ClientRecord>) => void;
};

export function ClientsPanel({
  clients,
  appointments,
  payments,
  services,
  onAddClient,
  onUpdateClient,
}: Props) {
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(clients[0]?.id ?? '');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newIg, setNewIg] = useState('');
  const [newTag, setNewTag] = useState<ClientTag>('New');
  const [newNotes, setNewNotes] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (tagFilter !== 'ALL' && !c.tags.includes(tagFilter as ClientTag)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.beautyProfile.foundationShade.toLowerCase().includes(q)
      );
    });
  }, [clients, query, tagFilter]);

  const activeClient =
    clients.find((c) => c.id === selectedId) ?? filtered[0] ?? clients[0] ?? null;

  const statsByClient = useMemo(() => {
    const map = new Map<string, { visits: number; spentCents: number }>();
    for (const c of clients) map.set(c.id, { visits: 0, spentCents: 0 });
    for (const a of appointments) {
      if (a.status === 'cancelled') continue;
      const entry = map.get(a.clientId);
      if (entry) entry.visits += 1;
    }
    for (const p of payments) {
      if (p.status !== 'paid') continue;
      const entry = map.get(p.clientId);
      if (entry) entry.spentCents += p.amountCents;
    }
    return map;
  }, [clients, appointments, payments]);

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    onAddClient({
      name: newName.trim(),
      email: newEmail.trim(),
      phone: newPhone.trim(),
      instagram: newIg.trim() || undefined,
      tags: [newTag],
      source: 'Manual',
      notes: newNotes.trim(),
      beautyProfile: {
        skinType: '',
        undertone: '',
        foundationShade: '',
        allergies: '',
        preferredLashes: '',
        lipCombo: '',
        lookNotes: '',
      },
    });
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewIg('');
    setNewNotes('');
    setShowAdd(false);
  }

  function updateBeauty(field: keyof BeautyProfile, value: string) {
    if (!activeClient) return;
    onUpdateClient(activeClient.id, {
      beautyProfile: { ...activeClient.beautyProfile, [field]: value },
    });
  }

  function toggleTag(tag: ClientTag) {
    if (!activeClient) return;
    const exists = activeClient.tags.includes(tag);
    const next = exists
      ? activeClient.tags.filter((t) => t !== tag)
      : [...activeClient.tags, tag];
    onUpdateClient(activeClient.id, { tags: next });
  }

  const clientAppointments = activeClient
    ? appointments
        .filter((a) => a.clientId === activeClient.id)
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const clientPayments = activeClient
    ? payments
        .filter((p) => p.clientId === activeClient.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  return (
    <div className="crm-section">
      <div className="crm-toolbar">
        <div className="crm-search-wrap">
          <input
            type="search"
            className="crm-input"
            placeholder="Search clients, email, or foundation shade…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="crm-select"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            aria-label="Filter by tag"
          >
            <option value="ALL">All tags</option>
            {ALL_TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="crm-btn crm-btn--primary"
          onClick={() => setShowAdd((v) => !v)}
        >
          <Icon name="plus" />
          Add client
        </button>
      </div>

      {showAdd && (
        <form className="crm-card crm-form-grid" onSubmit={handleCreate}>
          <div className="crm-field">
            <label>Full name *</label>
            <input
              required
              className="crm-input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Elena Park"
            />
          </div>
          <div className="crm-field">
            <label>Email *</label>
            <input
              required
              type="email"
              className="crm-input"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="elena@example.com"
            />
          </div>
          <div className="crm-field">
            <label>Phone</label>
            <input
              className="crm-input"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
            />
          </div>
          <div className="crm-field">
            <label>Instagram</label>
            <input
              className="crm-input"
              value={newIg}
              onChange={(e) => setNewIg(e.target.value)}
              placeholder="@handle"
            />
          </div>
          <div className="crm-field">
            <label>Tag</label>
            <select
              className="crm-select"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value as ClientTag)}
            >
              {ALL_TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="crm-field crm-field--full">
            <label>Notes</label>
            <input
              className="crm-input"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Skin goals, bridal date, or referral source…"
            />
          </div>
          <div className="crm-form-actions crm-field--full">
            <button type="button" className="crm-btn crm-btn--ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
            <button type="submit" className="crm-btn crm-btn--primary">
              Save client
            </button>
          </div>
        </form>
      )}

      <div className={`crm-clients-layout${mobileShowDetail ? ' is-detail-open' : ''}`}>
        <div className="crm-client-list">
          {filtered.length === 0 ? (
            <p className="crm-empty">No clients match your search.</p>
          ) : (
            filtered.map((client) => {
              const st = statsByClient.get(client.id) ?? { visits: 0, spentCents: 0 };
              const active = activeClient?.id === client.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  className={`crm-client-row${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedId(client.id);
                    setMobileShowDetail(true);
                  }}
                >
                  <div>
                    <strong className="crm-client-name">{client.name}</strong>
                    <span className="crm-client-meta">{client.email}</span>
                    <div className="crm-tag-row">
                      {client.tags.map((tag) => (
                        <span key={tag} className="crm-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="crm-client-stats">
                    <strong>{formatMoney(st.spentCents)}</strong>
                    <span>{st.visits} {st.visits === 1 ? 'visit' : 'visits'}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {activeClient && (
          <div className="crm-client-detail crm-card">
            <button
              type="button"
              className="crm-mobile-back"
              onClick={() => setMobileShowDetail(false)}
            >
              <Icon name="arrow-left" /> All clients
            </button>
            <div className="crm-detail-head">
              <div>
                <h3 className="crm-detail-name">{activeClient.name}</h3>
                <p className="crm-detail-meta">
                  {activeClient.email}
                  {activeClient.phone ? ` · ${activeClient.phone}` : ''}
                  {activeClient.instagram ? ` · ${activeClient.instagram}` : ''}
                </p>
              </div>
              <span className="crm-source-pill">via {activeClient.source}</span>
            </div>

            <div className="crm-tag-picker">
              {ALL_TAGS.map((tag) => {
                const selected = activeClient.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`crm-chip${selected ? ' is-active' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="crm-divider" />

            <div className="crm-subsection">
              <h4 className="crm-subtitle">
                <Icon name="sparkle" /> Beauty profile &amp; formula notes
              </h4>
              <div className="crm-form-grid">
                <div className="crm-field">
                  <label>Skin type</label>
                  <input
                    className="crm-input"
                    value={activeClient.beautyProfile.skinType}
                    onChange={(e) => updateBeauty('skinType', e.target.value)}
                    placeholder="e.g. Combination, dry cheeks"
                  />
                </div>
                <div className="crm-field">
                  <label>Undertone</label>
                  <input
                    className="crm-input"
                    value={activeClient.beautyProfile.undertone}
                    onChange={(e) => updateBeauty('undertone', e.target.value)}
                    placeholder="e.g. Warm golden / olive"
                  />
                </div>
                <div className="crm-field">
                  <label>Foundation shade / formula</label>
                  <input
                    className="crm-input"
                    value={activeClient.beautyProfile.foundationShade}
                    onChange={(e) => updateBeauty('foundationShade', e.target.value)}
                    placeholder="e.g. Armani Luminous Silk 4.5"
                  />
                </div>
                <div className="crm-field">
                  <label>Allergies / sensitivities</label>
                  <input
                    className="crm-input"
                    value={activeClient.beautyProfile.allergies}
                    onChange={(e) => updateBeauty('allergies', e.target.value)}
                    placeholder="e.g. Latex-free glue only"
                  />
                </div>
                <div className="crm-field">
                  <label>Preferred lashes</label>
                  <input
                    className="crm-input"
                    value={activeClient.beautyProfile.preferredLashes}
                    onChange={(e) => updateBeauty('preferredLashes', e.target.value)}
                    placeholder="e.g. Individual wisps"
                  />
                </div>
                <div className="crm-field">
                  <label>Lip combo</label>
                  <input
                    className="crm-input"
                    value={activeClient.beautyProfile.lipCombo}
                    onChange={(e) => updateBeauty('lipCombo', e.target.value)}
                    placeholder="e.g. Liner + satin gloss"
                  />
                </div>
                <div className="crm-field crm-field--full">
                  <label>Look &amp; artist notes</label>
                  <textarea
                    className="crm-textarea"
                    rows={2}
                    value={activeClient.beautyProfile.lookNotes}
                    onChange={(e) => updateBeauty('lookNotes', e.target.value)}
                    placeholder="Shade tweaks, inspo references, event lighting…"
                  />
                </div>
              </div>
            </div>

            <div className="crm-divider" />

            <div className="crm-subsection">
              <h4 className="crm-subtitle">Appointment history ({clientAppointments.length})</h4>
              {clientAppointments.length === 0 ? (
                <p className="crm-empty">No appointments yet.</p>
              ) : (
                <div className="crm-mini-list">
                  {clientAppointments.map((apt) => {
                    const svc = services.find((s) => s.id === apt.serviceId);
                    return (
                      <div key={apt.id} className="crm-mini-row">
                        <div>
                          <strong>{svc?.name ?? 'Appointment'}</strong>
                          <span>
                            {formatShortDate(apt.date)} · {apt.time} · {apt.location}
                          </span>
                        </div>
                        <div className="crm-mini-right">
                          <StatusBadge status={apt.status} />
                          <span>{formatMoney(apt.priceCents)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="crm-subsection">
              <h4 className="crm-subtitle">Payments ({clientPayments.length})</h4>
              {clientPayments.length === 0 ? (
                <p className="crm-empty">No payments recorded.</p>
              ) : (
                <div className="crm-mini-list">
                  {clientPayments.map((pay) => (
                    <div key={pay.id} className="crm-mini-row">
                      <div>
                        <strong>{pay.description}</strong>
                        <span>
                          {formatShortDate(pay.createdAt)} · {pay.method}
                        </span>
                      </div>
                      <div className="crm-mini-right">
                        <StatusBadge status={pay.status} />
                        <strong>{formatMoney(pay.amountCents)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
