// TODO(client): Replace every placeholder below with real business details
// before launch. Anything marked PLACEHOLDER is not real content.

export const site = {
  name: 'Amber Denise Beauty and Artistry',
  tagline: 'Luxury makeup artistry',
  description:
    'Bridal, editorial and event makeup artistry. Timeless, modern looks tailored to every client.',

  // PLACEHOLDER — replace with the real Cal.com booking link
  bookingUrl: 'https://cal.com/your-username/appointment',

  // PLACEHOLDER — replace with the real Stripe deposit link
  depositUrl: 'https://buy.stripe.com/placeholder_deposit',

  // PLACEHOLDER — replace with real contact details
  email: 'hello@amberdenisebeauty.example',
  phone: '', // PLACEHOLDER — e.g. '+1 (555) 000-0000'
  instagram: '', // PLACEHOLDER — e.g. 'https://instagram.com/amberdenisebeauty'
  location: '', // PLACEHOLDER — city / service area

  // PLACEHOLDER — replace with real client count, review score and verbatim client quotes before launch
  heroProof: {
    rating: '5.0',
    stat: '140+ bridal & event bookings',
    reviews: [
      {
        quote: 'Twelve hours of tears, flash and dancing — and my skin still looked like skin.',
        attribution: 'Claire M.',
        context: 'October bride',
      },
      {
        quote: 'I rarely wear makeup and was nervous about feeling overdone. She nailed it on the very first trial.',
        attribution: 'Hannah R.',
        context: 'Bridal trial & wedding day',
      },
      {
        quote: 'Held up under hot studio strobes for six hours straight with zero flashback and barely a touch-up.',
        attribution: 'Priya K.',
        context: 'Editorial campaign shoot',
      },
      {
        quote: 'Three people asked what skincare I was using before they even realized it was makeup.',
        attribution: 'Natalie T.',
        context: 'Black-tie gala',
      },
    ],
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