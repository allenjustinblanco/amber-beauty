// TODO(client): Replace every placeholder below with real business details
// before launch. Anything marked PLACEHOLDER is not real content.

export const site = {
  name: 'Amber Beauty',
  tagline: 'Luxury makeup artistry',
  description:
    'Bridal, editorial and event makeup artistry. Timeless, modern looks tailored to every client.',

  // PLACEHOLDER — replace with the real Cal.com booking link
  bookingUrl: 'https://cal.com/your-username/appointment',

  // PLACEHOLDER — replace with the real Stripe deposit link
  depositUrl: 'https://buy.stripe.com/placeholder_deposit',

  // PLACEHOLDER — replace with real contact details
  email: 'hello@amberbeauty.example',
  phone: '', // PLACEHOLDER — e.g. '+1 (555) 000-0000'
  instagram: '', // PLACEHOLDER — e.g. 'https://instagram.com/amberbeauty'
  location: '', // PLACEHOLDER — city / service area

  // PLACEHOLDER — replace with real client count, review score and a verbatim client quote before launch
  heroProof: {
    rating: '5.0',
    stat: '140+ bridal & event bookings',
    quote: 'Twelve hours of tears, flash and dancing — and my skin still looked like skin.',
    attribution: 'Claire M., autumn bride',
  },
} as const;

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBase(path: string): string {
  if (!path.startsWith('/')) return path;
  return `${base}${path}`;
}

export const nav = [
  { label: 'Home', href: withBase('/') },
  { label: 'Services', href: withBase('/services/') },
  { label: 'Portfolio', href: withBase('/portfolio/') },
  { label: 'About', href: withBase('/about/') },
  { label: 'Contact', href: withBase('/contact/') },
] as const;