export const paymentSchema = {
  name: 'payment',
  title: 'Payment',
  type: 'document',
  fields: [
    { name: 'client', title: 'Client', type: 'reference', to: [{ type: 'client' }] },
    { name: 'appointment', title: 'Appointment', type: 'reference', to: [{ type: 'appointment' }] },
    { name: 'amountCents', title: 'Amount (cents USD)', type: 'number' },
    {
      name: 'kind',
      title: 'Type',
      type: 'string',
      options: { list: ['deposit', 'balance', 'full', 'refund'] },
    },
    {
      name: 'status',
      title: 'Status',
      type: 'string',
      options: { list: ['paid', 'pending', 'failed', 'refunded'] },
    },
    { name: 'method', title: 'Method', type: 'string' },
    { name: 'stripeSessionId', title: 'Stripe Session ID', type: 'string' },
    { name: 'stripePaymentIntentId', title: 'Stripe Payment Intent ID', type: 'string' },
    { name: 'description', title: 'Description', type: 'string' },
    { name: 'createdAt', title: 'Created at', type: 'string' },
  ],
};
