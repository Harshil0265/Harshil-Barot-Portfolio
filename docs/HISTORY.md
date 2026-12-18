# What was done, and why

Newest first. Not loaded automatically: open it only when the background matters.
For exact code changes use `git show <commit>`.

## Open items

- The dashboard's extended stats query was tested with mocked data, not the real database.
- The new contact form was walked through on desktop and phone, but no real
  brief was sent through it.
- A founder-focused résumé is still to be written. The old developer one is in
  `client/public/`, unlinked and `noindex`.
- For Harshil to do: Google Search Console, Bing Webmaster Tools (import from
  Search Console), Google Business Profile for Akshar Nirmaan, and links to the
  site from every social bio and aksharnirmaan.com. DNS is at GoDaddy.

## 2026-12-19: Search Console and Vercel Web Analytics

- The site is verified in Google Search Console with an HTML file in `client/public/`,
  and the sitemap is submitted. Bing import and links from other sites are still to do.
- Page views are counted by `@vercel/analytics`; the numbers are in the Vercel dashboard.

## 2026-12-19: Patel Foods added, first in the list

- Cover composed from the client's own logo, mandala and dish photos; gallery shots
  taken from the live site. With seven projects, the first is full width on `/work`.
- Stack lists only what the live site shows (React, GSAP, Node.js, Express).

## 2026-12-19: the hero opening, with a live signature

- Order Harshil asked for: photo, signature, then "Harshil Barot" comes into focus
  while the signature is un-written, then the paragraph line by line, "Explore the
  work", and last the header. Any scroll, tap or key skips ahead. `opened` and
  `settled` in `App.jsx` drive it.
- The signature is Herr Von Muellerhoff (SIL OFL), fitted to Harshil's own image.
  `scripts/brand/signature.py` turned it into outlines and pen strokes.
- Dropped frames came from drawing an effect for the first time (the browser
  compiles it on the graphics card), so some are rehearsed behind the loader, and
  from starting Web Audio on the first tap, now used only on iOS, which needs it.

## 2026-12-13: search, answer engines and AI search (`7cd0289`)

- Most AI crawlers don't run JavaScript and saw an almost empty page. Each page's
  content is now plain HTML inside `#root`, hidden by the `.js` class until React replaces it.
- Founder-focused titles, one JSON-LD graph per page, generated sitemap, robots,
  `llms.txt`, `llms-full.txt`, 404 and `noindex` admin page.
- No Review markup: reviews of yourself on your own site aren't eligible.
- The hero `<h1>` read as "HarshilBarot"; its spacer now holds a real space.

## 2026-12-13: founder repositioning (`9e1db55`)

- Experience shows only Founder, Akshar Nirmaan. The toolkit lists business skills.
  Résumé link removed. About copy covers all industries, online and offline.
- CTA: "You bring the vision. We'll stand with you until it grows." Full-width
  layout, theme-coloured dot instead of green.
- Contact form rebuilt as 7 animated steps (name, email, phone, company, services,
  budget, message). Validation, honeypot and API request unchanged.
- FAQ added to About; it also feeds the structured data.

## 2026-12-13: music (`5004c3d`)

- Bach, Prelude in C major, played by Kimiko Ishizaka (CC0), replaced the Chopin
  nocturne. That one was public domain too; the change was a preference.
- "Can't turn the music on" was a dev server still serving the old `sound.js`, which
  pointed at deleted files. The player now uses `<source>` fallbacks and logs load failures.

## 2026-12-13: admin "Studio HQ" (`7553c35`)

- Inbox rebuilt as a dashboard: KPIs, 14-day trend, response rate, pipeline, insights,
  J/K navigation, reply timeline, autosaved notes. Stats are grouped by day in IST.

## Before that (November 2026)

- Moved to harshilbarot.in, added per-page SEO tags and link previews, background
  music, the admin inbox and inquiry emails. Unknown paths became real 404s.
