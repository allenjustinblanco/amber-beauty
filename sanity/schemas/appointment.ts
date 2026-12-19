export const appointmentSchema = {
  name: 'appointment',
  title: 'Appointment',
  type: 'document',
  fields: [
    { name: 'client', title: 'Client', type: 'reference', to: [{ type: 'client' }] },
    { name: 'service', title: 'Service', type: 'reference', to: [{ type: 'service' }] },
    { name: 'date', title: 'Date (YYYY-MM-DD)', type: 'string' },
    { name: 'time', title: 'Time', type: 'string' },
    { name: 'durationMinutes', title: 'Duration (minutes)', type: 'number' },
    { name: 'location', title: 'Location', type: 'string' },
    {
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: ['inquiry', 'confirmed', 'deposit_paid', 'completed', 'cancelled', 'no_show'],
      },
    },
    { name: 'priceCents', title: 'Price (cents)', type: 'number' },
    { name: 'depositCents', title: 'Deposit required (cents)', type: 'number' },
    { name: 'depositPaidCents', title: 'Deposit paid (cents)', type: 'number' },
    { name: 'balancePaidCents', title: 'Balance paid (cents)', type: 'number' },
    { name: 'calcomBookingId', title: 'Cal.com booking UID', type: 'string' },
    { name: 'notes', title: 'Notes', type: 'text' },
  ],
};
