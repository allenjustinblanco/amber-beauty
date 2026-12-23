REQUIRED PHOTO SLOTS — Amber Denise Beauty and Artistry
========================================

Place real photographs here using these exact filenames. Until a file exists,
the site renders a styled labelled placeholder block in its place (Photo.astro).

  hero.jpg                 Home hero (desktop/tablet, >= 48rem) — full-bleed
                           dark editorial photo, 16:9 landscape, subject on
                           right rule-of-thirds, calm dark left shadow field.
  hero-mobile.jpg          Home hero (phones, < 48rem) — vertical 9:16 portrait
                           crop from the same shoot, subject in upper half with
                           deep dark lower shadow for headline and CTA.
  about-portrait.jpg       About page portrait, portrait orientation (3:4).
  portfolio-1.jpg           Portfolio grid, portrait orientation (4:5)
  portfolio-2.jpg           Portfolio grid, portrait orientation (4:5)
  portfolio-3.jpg           Portfolio grid, portrait orientation (4:5)
  portfolio-4.jpg           Portfolio grid, portrait orientation (4:5)
  portfolio-5.jpg           Portfolio grid, portrait orientation (4:5)
  portfolio-6.jpg           Portfolio grid, portrait orientation (4:5)

Export notes
-----------
- WebP or AVIF preferred for web delivery; if you supply JPG, convert on
  deploy or keep files under ~250 KB each.
- Strip metadata. Describe each image with meaningful alt text in the page
  source — placeholders already carry descriptive alt labels.

PLACEHOLDERS MARKED IN CODE (not images)
-----------------------------------------
- src/config/site.ts: Cal.com booking URL, Stripe deposit URL, email, phone,
  Instagram, location/service area — all must be replaced before launch.
- src/data/services.ts: all prices are starting-point placeholders.