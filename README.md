# Domenica Yoga — Astro v1.0

Compact mobile-first redesign aligned to the current Domenica Yoga brand system.

## Brand system applied

- Manrope 800 for display typography
- Manrope 400/600 for body and UI
- Caveat 500 only for short handwritten accents
- Ink Navy `#242B38`
- Raincoat Yellow `#F2B500`
- Warm Chalk `#F4F1EA`
- Atlantic Blue `#607C91`
- Soft Concrete `#B9B5AF`
- Coral Pink `#E58C7C` kept as a reserve accent
- parallel equal-weight navy/white wave motif
- yellow inverted `A` in the DOMENICA wordmark treatment

## UX changes

- homepage reduced substantially in vertical length
- sticky compact navigation with a real mobile menu
- training formats moved directly after the hero
- horizontal swipe cards on mobile for services and resources
- duplicated landing-page sections removed from the homepage
- tighter spacing across product, article, legal and utility pages
- compact footer
- preserved multilingual routes, SEO structure, sitemap support and legal pages
- preserved UAH payment clarification and the updated Upward Facing Dog article image

## Deploy

```bash
npm install
SITE_URL=https://domenicayoga.com npm run build
npx wrangler deploy
```
