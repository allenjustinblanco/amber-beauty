export const serviceSchema = {
  name: 'service',
  title: 'Service',
  type: 'document',
  fields: [
    { name: 'name', title: 'Service name', type: 'string', validation: (r: any) => r.required() },
    { name: 'slug', title: 'Slug', type: 'slug', options: { source: 'name' } },
    { name: 'summary', title: 'Short summary', type: 'text' },
    { name: 'durationMinutes', title: 'Duration (minutes)', type: 'number' },
    { name: 'durationLabel', title: 'Duration label', type: 'string' },
    { name: 'priceCents', title: 'Price (cents USD)', type: 'number' },
    { name: 'depositCents', title: 'Deposit (cents USD)', type: 'number' },
    { name: 'calEventSlug', title: 'Cal.com event slug', type: 'string' },
    { name: 'stripePaymentLink', title: 'Stripe deposit Payment Link', type: 'url' },
    { name: 'active', title: 'Active', type: 'boolean', initialValue: true },
  ],
};
