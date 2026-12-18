# Harshil Barot portfolio: working notes

Live at https://harshilbarot.in. React 18 + Vite (`client/`), Express + MongoDB
API (`server/`), both on Vercel. Plain JS and CSS: no TypeScript, no Tailwind.

**Save tokens:** use this file as the map. Open only the file you need, grep big
files for the name and read that part, and don't re-read what is listed here.
Read `docs/HISTORY.md` only when you need to know why or when something was done,
and `README.md` only for setup, inquiry flow or environment variables.

## Where things are

| To change | Open |
| --- | --- |
| Any copy: About, toolkit, FAQ, projects, testimonials | `client/src/site/data.js` |
| Name, email, phone, socials, contact form choices and limits | `shared/site.json` (site, API and emails all read it) |
| About / Selected / project panels, closing CTA | `client/src/site/components/Box.jsx` (377 lines: `AboutView`, `SelectedView`, `ProjectView`, `StudioCta`) |
| Contact form (one question at a time) | `client/src/site/components/ContactForm.jsx` (520) |
| Home page phases, hash routes (`#about`, `#contact`) | `client/src/App.jsx` |
| Hero opening: order and skipping; name, copy, button | `client/src/App.jsx` (`opened`, `settled`); `client/src/site/components/Hero.jsx` |
| Signature drawn behind the portrait | `client/src/site/Signature.js` (timings at the top); `signaturePaths.js` is generated, don't read or edit it |
| Portrait and 3D fly-through | `client/src/site/Scene.js` (847, WebGL), `components/SceneCanvas.jsx` |
| `/work` and case studies | `client/src/site/Work.jsx`, `CaseStudy.jsx`, `case.css` |
| Public styles | `client/src/site/site.css` (1087; grep `/* ------` for sections, tokens in `:root`) |
| Music | `client/src/site/sound.js` (`TRACK`, `SOURCES`), files in `client/public/audio/` |
| SEO, JSON-LD, static HTML, sitemap, robots, llms.txt | `client/src/site/seo.js` (589), written out by `client/vite.config.js` |
| Admin dashboard | `client/src/admin/Inbox.jsx` (976: `Hero`, `Kpis`, `Trend`, `Pipeline`, `Bars`, `Detail`), `admin.css` |
| Inquiries API and dashboard stats | `server/src/controllers/inquiryController.js` |
| Redirects, rewrites, headers | `vercel.json` |
| Visitor counts (Vercel Web Analytics, `/admin` left out) | `client/src/main.jsx` |

## Rules

- **Positioning:** Harshil is a founder and business person (Founder, Akshar
  Nirmaan), not a developer for hire. Copy covers every industry, and growth both
  online and offline. Don't bring back internships, the tech-stack toolkit or
  the old résumé.
- **Look:** dark and monochrome, Playfair Display + Inter Tight, theme tokens only
  (no green dots or stray accent colours), smooth motion, no empty gaps. Check
  phone and desktop.
- **Secrets** live only in git-ignored `server/.env` and Vercel env vars. Never put
  them, or a private email address, in code, docs, commits or replies: this repo is public.
- **Facts:** FAQ answers are also Google structured data, so keep them true.
- **Music** must be verified public domain or CC0.

## Gotchas

- **Pushing `main` deploys to production** (Vercel is connected to GitHub).
  Commit or push only when asked.
- GitHub blocks pushes that expose a private email. This clone's local
  `user.email` is already the GitHub no-reply address; a fresh clone needs it set.
- `robots.txt`, `sitemap.xml`, `llms.txt`, `404.html` and `admin.html` are generated
  by the build. Don't add them to `client/public/`.
- `client/public/google*.html` proves to Google Search Console that Harshil owns the
  site. Keep it: deleting it ends the verification.
- New project: add it to `data.js`, its images to `client/public/work/` and `og/`, and
  its slug to **both** `/work/:slug(...)` lists in `vercel.json` and to `work_atlas.py`
  (run that and `og_cards.cjs`; see `client/scripts/brand/README.md`). "Seven live
  projects" in `Box.jsx` and the client list in the FAQ are typed by hand.
- The form rules exist twice and must match: `ContactForm.jsx` and
  `server/src/lib/validateInquiry.js`.
- `seo.js` runs in Node (vite config) as well as the browser: no `window` at the
  top level. Restart the dev server after changing what it generates.
- An ancestor with a leftover `transform` traps `position: fixed` children (it broke
  the admin phone sheet): use `animation-fill-mode: backwards`, not `both`.

## Commands

`npm run dev` (site :5173, API :5000) · `npm run build` · `npm run setup-admin --prefix server`
(resets a forgotten admin password; it can't be recovered, only reset).

There are no tests or lint config: check a change with `npm run build`, then look
at the affected page. Another project sometimes uses port 5173, so confirm the page title first.

## Keeping this useful

After a meaningful change, add two or three lines to the top of `docs/HISTORY.md`.
Edit this file only when the map, a rule or a gotcha changes, and keep it under 100 lines.
