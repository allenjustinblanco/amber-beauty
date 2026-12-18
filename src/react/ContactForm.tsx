import { useState } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

type Props = {
  email?: string;
};

export default function ContactForm({ email }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    // Honeypot: humans never fill this; bots do.
    if ((data.get('website') as string)?.trim()) {
      return;
    }

    const nextErrors: Record<string, string> = {};
    const name = (data.get('name') as string)?.trim() ?? '';
    const email = (data.get('email') as string)?.trim() ?? '';
    const message = (data.get('message') as string)?.trim() ?? '';

    if (!name) nextErrors.name = 'Please enter your name.';
    if (!email) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!message) nextErrors.message = 'Please tell us a little about what you need.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus('error');
      const firstKey = Object.keys(nextErrors)[0];
      form.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus();
      return;
    }

    setStatus('submitting');

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data as unknown as Record<string, string>).toString(),
      });
      if (!response.ok) throw new Error(`Submit failed: ${response.status}`);
      setStatus('success');
      form.reset();
    } catch {
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="form-status form-status--success" role="status">
        <p>
          <strong>Thank you — your message has been sent.</strong>
        </p>
        <p style={{ marginTop: '0.5em' }}>
          You should hear back within one business day.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className={errors.name ? 'field field--error' : 'field'}>
        <label htmlFor="cf-name">
          Name <span className="field-required" aria-hidden="true">*</span>
        </label>
        <input
          id="cf-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          aria-invalid={errors.name ? 'true' : undefined}
          aria-describedby={errors.name ? 'cf-name-error' : undefined}
        />
        {errors.name && (
          <p id="cf-name-error" className="error-text">
            {errors.name}
          </p>
        )}
      </div>

      <div className={errors.email ? 'field field--error' : 'field'}>
        <label htmlFor="cf-email">
          Email <span className="field-required" aria-hidden="true">*</span>
        </label>
        <input
          id="cf-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={errors.email ? 'true' : undefined}
          aria-describedby={errors.email ? 'cf-email-error' : undefined}
        />
        {errors.email && (
          <p id="cf-email-error" className="error-text">
            {errors.email}
          </p>
        )}
      </div>

      <div className={errors.message ? 'field field--error' : 'field'}>
        <label htmlFor="cf-message">
          Message <span className="field-required" aria-hidden="true">*</span>
        </label>
        <textarea
          id="cf-message"
          name="message"
          rows={6}
          required
          aria-invalid={errors.message ? 'true' : undefined}
          aria-describedby={errors.message ? 'cf-message-error' : undefined}
        />
        {errors.message && (
          <p id="cf-message-error" className="error-text">
            {errors.message}
          </p>
        )}
      </div>

      {/* Honeypot field — hidden from users */}
      <div className="honeypot" aria-hidden="true">
        <label htmlFor="cf-website">Website (leave blank)</label>
        <input id="cf-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <input type="hidden" name="form-name" value="contact" />

      {status === 'error' && Object.keys(errors).length > 0 && (
        <div className="form-status form-status--error" role="alert">
          <p>Please fix the highlighted fields and try again.</p>
        </div>
      )}

      {status === 'error' && Object.keys(errors).length === 0 && (
        <div className="form-status form-status--error" role="alert">
          <p>
            Something went wrong sending your message. Please try again
            {email ? (
              <>
                {' '}or email{' '}
                <a href={`mailto:${email}`} className="text-link">
                  {email}
                </a>
                .
              </>
            ) : (
              '.'
            )}
          </p>
        </div>
      )}

      <button type="submit" className="btn btn--primary" data-magnet disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}