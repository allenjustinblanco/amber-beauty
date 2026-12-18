export type Service = {
  slug: string;
  name: string;
  summary: string;
  description: string;
  includes: string[];
  image: string;
  imageAlt: string;
  imagePosition?: string;
  // PLACEHOLDER — replace with real pricing before launch
  price: string;
  duration: string;
};

export const services: Service[] = [
  {
    slug: 'bridal',
    name: 'Bridal',
    summary: 'Makeup for your wedding day — trial included, built to last from first look to last dance.',
    description:
      'Your wedding-day makeup, designed around your dress, your venue and the light you will be photographed in. Every bridal booking includes a full trial so the final look is never a surprise.',
    includes: [
      'Pre-wedding consultation',
      'Full trial session',
      'Wedding-day makeup',
      'Touch-up kit for the day',
    ],
    image: '/images/service-bridal.jpg',
    imageAlt: 'Bride in an ivory silk robe getting ready by a sunlit window with luminous soft-glam makeup',
    imagePosition: 'center 25%',
    price: 'From $450', // PLACEHOLDER
    duration: '2–3 hours',
  },
  {
    slug: 'events',
    name: 'Events & Occasions',
    summary: 'Red-carpet finish for galas, engagements, proms and milestone celebrations.',
    description:
      'Evening looks engineered for photographs and long nights. Whether it is a black-tie gala or an intimate engagement dinner, the finish stays flawless from arrival to the final toast.',
    includes: [
      'Consultation on the day or prior',
      'Long-wear professional products',
      'On-location or studio service',
    ],
    image: '/images/service-events.jpg',
    imageAlt: 'Evening event makeup look with softly smoked bronze eyes and warm rose lips in a dark satin gown',
    imagePosition: 'center 22%',
    price: 'From $180', // PLACEHOLDER
    duration: '1–1.5 hours',
  },
  {
    slug: 'photoshoot',
    name: 'Photoshoot & Editorial',
    summary: 'Camera-ready makeup for editorial, brand and portrait sessions.',
    description:
      'Makeup calibrated for the camera: corrects for flash, reads correctly in print, and suits the concept of the shoot. Collaborating with photographers is welcome — happy to work from a moodboard.',
    includes: [
      'Concept-matched looks',
      'HD / camera-tested products',
      'Multiple look changes if required',
    ],
    image: '/images/service-photoshoot.jpg',
    imageAlt: 'Editorial studio beauty portrait with radiant camera-ready skin against a warm neutral backdrop',
    imagePosition: 'center 22%',
    price: 'From $250', // PLACEHOLDER
    duration: '1.5–2 hours',
  },
  {
    slug: 'lessons',
    name: 'Private Lessons',
    summary: 'One-on-one training so you can recreate your look yourself.',
    description:
      'A private session at your own vanity (or a studio near you). We work through your face shape, your routine and the products that suit you, and you leave with a written routine and a look you can recreate.',
    includes: [
      'Face and colour analysis',
      'Product selection for your skin',
      'Guided hands-on practice',
      'Written routine to take home',
    ],
    image: '/images/service-lessons.jpg',
    imageAlt: 'Curated luxury makeup vanity on warm travertine stone with gold-ferrule brushes and neutral palette',
    imagePosition: 'center',
    price: 'From $200', // PLACEHOLDER
    duration: '2 hours',
  },
];