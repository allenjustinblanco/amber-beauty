export const clientSchema = {
  name: 'client',
  title: 'Client',
  type: 'document',
  fields: [
    { name: 'name', title: 'Full name', type: 'string', validation: (r: any) => r.required() },
    { name: 'email', title: 'Email', type: 'string', validation: (r: any) => r.required() },
    { name: 'phone', title: 'Phone', type: 'string' },
    { name: 'instagram', title: 'Instagram', type: 'string' },
    {
      name: 'tags',
      title: 'Tags',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: ['Bridal', 'VIP', 'Editorial', 'Repeat', 'Referral', 'New'],
      },
    },
    { name: 'source', title: 'Lead source', type: 'string' },
    { name: 'notes', title: 'General notes', type: 'text' },
    {
      name: 'beautyProfile',
      title: 'Beauty profile & formula notes',
      type: 'object',
      fields: [
        { name: 'skinType', title: 'Skin type', type: 'string' },
        { name: 'undertone', title: 'Undertone', type: 'string' },
        { name: 'foundationShade', title: 'Foundation shade / formula', type: 'string' },
        { name: 'allergies', title: 'Allergies / sensitivities', type: 'string' },
        { name: 'preferredLashes', title: 'Preferred lashes', type: 'string' },
        { name: 'lipCombo', title: 'Lip combo', type: 'string' },
        { name: 'lookNotes', title: 'Look notes', type: 'text' },
      ],
    },
  ],
};
