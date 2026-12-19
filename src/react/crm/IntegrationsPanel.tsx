import { useState } from 'react';
import type { IntegrationConfig } from '../../crm/types';
import { Icon } from './ui';

type Props = {
  integrations: IntegrationConfig;
  onUpdate: (patch: Partial<IntegrationConfig>) => void;
  onSimulateCalcomBooking: () => void;
  onSimulateStripeDeposit: () => void;
  onResetDemo: () => void;
  onNotify: (msg: string) => void;
};

export function IntegrationsPanel({
  integrations,
  onUpdate,
  onSimulateCalcomBooking,
  onSimulateStripeDeposit,
  onResetDemo,
  onNotify,
}: Props) {
  const [copiedKey, setCopiedKey] = useState<string>('');

  const baseUrl = integrations.webhookBaseUrl.replace(/\/$/, '') || 'https://your-site.netlify.app';
  const calcomWebhookUrl = `${baseUrl}/api/webhooks/calcom`;
  const stripeWebhookUrl = `${baseUrl}/api/webhooks/stripe`;

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onNotify('Copied to clipboard');
    window.setTimeout(() => setCopiedKey(''), 1800);
  }

  const calcomLive =
    integrations.calcomBookingUrl &&
    !/your-username|placeholder/i.test(integrations.calcomBookingUrl);
  const stripeLive = Boolean(integrations.stripePublishableKey.trim());
  const sanityLive = Boolean(integrations.sanityProjectId.trim());

  return (
    <div className="crm-section">
      <div className="crm-integrations-grid">
        {/* Cal.com */}
        <div className="crm-card crm-int-card">
          <div className="crm-int-head">
            <div>
              <h3 className="crm-card-title">Cal.com</h3>
              <p className="crm-card-sub">Free scheduling + booking webhooks</p>
            </div>
            <span className={`crm-status-dot${calcomLive ? ' is-live' : ''}`}>
              {calcomLive ? 'Connected' : 'Demo mode'}
            </span>
          </div>
          <div className="crm-field">
            <label>Cal.com booking URL</label>
            <input
              className="crm-input"
              value={integrations.calcomBookingUrl}
              onChange={(e) => onUpdate({ calcomBookingUrl: e.target.value })}
              placeholder="https://cal.com/your-name/bridal"
            />
          </div>
          <div className="crm-field">
            <label>Webhook endpoint (paste in Cal.com Settings → Webhooks)</label>
            <div className="crm-copy-row">
              <input className="crm-input crm-mono" readOnly value={calcomWebhookUrl} />
              <button
                type="button"
                className="crm-btn crm-btn--ghost"
                onClick={() => copyText('cal', calcomWebhookUrl)}
              >
                <Icon name={copiedKey === 'cal' ? 'check' : 'copy'} />
              </button>
            </div>
            <small className="crm-hint">
              Events: <code>BOOKING_CREATED</code>, <code>BOOKING_RESCHEDULED</code>,{' '}
              <code>BOOKING_CANCELLED</code>
            </small>
          </div>
          <button
            type="button"
            className="crm-btn crm-btn--soft"
            onClick={onSimulateCalcomBooking}
          >
            Simulate Cal.com booking webhook
          </button>
        </div>

        {/* Stripe */}
        <div className="crm-card crm-int-card">
          <div className="crm-int-head">
            <div>
              <h3 className="crm-card-title">Stripe</h3>
              <p className="crm-card-sub">Deposits, balances &amp; Payment Links (no monthly fee)</p>
            </div>
            <span className={`crm-status-dot${stripeLive ? ' is-live' : ''}`}>
              {stripeLive ? 'Connected' : 'Demo mode'}
            </span>
          </div>
          <div className="crm-field">
            <label>Deposit flow</label>
            <select
              className="crm-select"
              value={integrations.stripeDepositMode}
              onChange={(e) =>
                onUpdate({
                  stripeDepositMode: e.target.value as IntegrationConfig['stripeDepositMode'],
                })
              }
            >
              <option value="payment_links">Stripe Payment Links (easiest, zero backend)</option>
              <option value="checkout_api">Stripe Checkout Sessions (dynamic API)</option>
            </select>
          </div>
          <div className="crm-field">
            <label>Publishable key (pk_live_... or pk_test_...)</label>
            <input
              className="crm-input crm-mono"
              value={integrations.stripePublishableKey}
              onChange={(e) => onUpdate({ stripePublishableKey: e.target.value })}
              placeholder="pk_test_..."
            />
          </div>
          <div className="crm-field">
            <label>Webhook endpoint (Stripe Dashboard → Webhooks)</label>
            <div className="crm-copy-row">
              <input className="crm-input crm-mono" readOnly value={stripeWebhookUrl} />
              <button
                type="button"
                className="crm-btn crm-btn--ghost"
                onClick={() => copyText('stripe', stripeWebhookUrl)}
              >
                <Icon name={copiedKey === 'stripe' ? 'check' : 'copy'} />
              </button>
            </div>
            <small className="crm-hint">
              Events: <code>checkout.session.completed</code>, <code>payment_intent.succeeded</code>,{' '}
              <code>charge.refunded</code>
            </small>
          </div>
          <button
            type="button"
            className="crm-btn crm-btn--soft"
            onClick={onSimulateStripeDeposit}
          >
            Simulate Stripe deposit webhook
          </button>
        </div>

        {/* Sanity CMS */}
        <div className="crm-card crm-int-card">
          <div className="crm-int-head">
            <div>
              <h3 className="crm-card-title">Sanity CMS</h3>
              <p className="crm-card-sub">Free tier database for clients, services &amp; portfolio</p>
            </div>
            <span className={`crm-status-dot${sanityLive ? ' is-live' : ''}`}>
              {sanityLive ? 'Configured' : 'Local store'}
            </span>
          </div>
          <div className="crm-field">
            <label>Sanity Project ID</label>
            <input
              className="crm-input crm-mono"
              value={integrations.sanityProjectId}
              onChange={(e) => onUpdate({ sanityProjectId: e.target.value })}
              placeholder="abc123xy"
            />
          </div>
          <div className="crm-field">
            <label>Dataset</label>
            <input
              className="crm-input crm-mono"
              value={integrations.sanityDataset}
              onChange={(e) => onUpdate({ sanityDataset: e.target.value })}
              placeholder="production"
            />
          </div>
          <div className="crm-field">
            <label>Webhook host URL</label>
            <input
              className="crm-input crm-mono"
              value={integrations.webhookBaseUrl}
              onChange={(e) => onUpdate({ webhookBaseUrl: e.target.value })}
              placeholder="https://your-site.netlify.app"
            />
            <small className="crm-hint">
              Schemas are ready in <code>sanity/schemas/</code>. Store write tokens only in server
              env vars — never in browser code.
            </small>
          </div>
        </div>
      </div>

      <div className="crm-card crm-reset-bar">
        <div>
          <strong>Demo workspace storage</strong>
          <p className="crm-card-sub">
            Changes save automatically in your browser until you connect Sanity CMS. See{' '}
            <code>CRM_SETUP.md</code> for the free-tier launch checklist.
          </p>
        </div>
        <button type="button" className="crm-btn crm-btn--ghost" onClick={onResetDemo}>
          Reset demo data
        </button>
      </div>
    </div>
  );
}
