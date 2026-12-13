// Search (SEO), answer engines (AEO) and generative engines (GEO) for every public page.
//
// vite.config.js writes all of this into each page's HTML at build time, because
// link previews (WhatsApp, LinkedIn, X) and most AI crawlers (GPTBot, ClaudeBot,
// PerplexityBot) read the raw HTML and never run JavaScript. Each page gets:
//   - its title, description, canonical, link preview and local (geo) tags;
//   - one JSON-LD graph: the person, the studio and its services, the page,
//     its breadcrumbs, and on the home page the FAQ;
//   - the page's real content as plain, semantic HTML inside #root, which the
//     app replaces when it starts (so visitors never see it twice);
// and the build also writes sitemap.xml, robots.txt, llms.txt and llms-full.txt.
// Everything comes from data.js and shared/site.json, so it can't drift from the site.
import site from '../../../shared/site.json'
import { ABOUT, EDUCATION, EXPERIENCE, FAQ, PROFILE, PROJECTS, TESTIMONIALS, TOOLKIT } from './data'

const BASE = site.siteUrl
const NAME = site.name
const COMPANY = site.company.name
const PLACE = { city: 'Vadodara', region: 'Gujarat', country: 'India' }
const WHERE = `${PLACE.city}, ${PLACE.region}, ${PLACE.country}`

const url = (path) => `${BASE}${path === '/' ? '/' : path}`
const abs = (path) => (path.startsWith('http') ? path : `${BASE}${path}`)
const personId = `${BASE}/#person`
const companyId = `${BASE}/#company`
const websiteId = `${BASE}/#website`
const founded = EXPERIENCE[0].period.slice(0, 4)
const profiles = site.socials.filter((s) => s.label !== 'WhatsApp')
const whatsapp = site.socials.find((s) => s.label === 'WhatsApp')?.href
const testimonialFor = (p) => TESTIMONIALS.find((t) => t.name === p.quote)

// One sentence that answers "who is this?" first, for snippets and AI answers.
const WHO = `${NAME} is an entrepreneur from ${WHERE}, and the founder of ${COMPANY}, a growth studio that helps businesses grow online and offline through strategy, brand and technology.`

// What the studio sells, for its OfferCatalog and the AI summaries.
const SERVICES = [
  ['Business strategy & growth', 'Positioning, go-to-market planning and a clear plan to win and keep customers.'],
  ['Brand strategy & identity', 'Names, brand voice and visual identity, from the first idea up.'],
  ['Websites, web apps & online stores', 'Sites, platforms and stores designed and built end to end, from first commit to launch.'],
  ['Digital & performance marketing', 'SEO, social and paid campaigns that compound over time.'],
  ['Marketing automation & AI tooling', 'Automations, AI agents and content that keep a business moving.'],
  ['Local & offline marketing', 'Sales on the ground through local marketing and partnerships.'],
]

// ---------- Structured data (schema.org JSON-LD) ----------

const person = {
  '@type': 'Person',
  '@id': personId,
  name: NAME,
  givenName: NAME.split(' ')[0],
  familyName: NAME.split(' ').slice(1).join(' '),
  url: url('/'),
  mainEntityOfPage: url('/'),
  image: { '@type': 'ImageObject', url: `${BASE}/profile-photo.jpg`, width: 2000, height: 2000, caption: `${NAME}, founder of ${COMPANY}` },
  jobTitle: `Founder, ${COMPANY}`,
  description: WHO,
  worksFor: { '@id': companyId },
  hasOccupation: { '@type': 'Occupation', name: 'Entrepreneur', occupationLocation: { '@type': 'City', name: PLACE.city } },
  alumniOf: { '@type': 'CollegeOrUniversity', name: EDUCATION.place },
  homeLocation: { '@type': 'Place', name: WHERE },
  address: { '@type': 'PostalAddress', addressLocality: PLACE.city, addressRegion: PLACE.region, addressCountry: 'IN' },
  email: site.email,
  telephone: site.phoneE164,
  knowsAbout: ['Entrepreneurship', 'Startups', ...TOOLKIT, 'Web Development', 'Product Development'],
  sameAs: profiles.map((s) => s.href),
}

const company = {
  '@type': 'Organization',
  '@id': companyId,
  name: COMPANY,
  url: site.company.url,
  description: `${COMPANY} is a growth studio founded by ${NAME} in ${PLACE.city}. It brings business strategy, brand and technology under one roof, helping businesses grow online and offline.`,
  image: `${BASE}/og/akshar-nirmaan.jpg`,
  founder: { '@id': personId },
  foundingDate: founded,
  address: { '@type': 'PostalAddress', addressLocality: PLACE.city, addressRegion: PLACE.region, addressCountry: 'IN' },
  email: site.email,
  telephone: site.phoneE164,
  knowsAbout: TOOLKIT,
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: `${COMPANY} services`,
    itemListElement: SERVICES.map(([name, description]) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name, description, provider: { '@id': companyId } },
    })),
  },
}

const website = {
  '@type': 'WebSite',
  '@id': websiteId,
  url: url('/'),
  name: NAME,
  alternateName: [`${NAME}, founder of ${COMPANY}`, site.siteUrl.replace('https://', '')],
  description: WHO,
  inLanguage: 'en-IN',
  publisher: { '@id': personId },
  about: { '@id': personId },
}

const breadcrumbs = (...crumbs) => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(path) })),
})

const projectList = {
  '@type': 'ItemList',
  name: `Work by ${NAME}`,
  numberOfItems: PROJECTS.length,
  itemListElement: PROJECTS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: url(`/work/${p.slug}`) })),
}

const faqPage = {
  '@type': 'FAQPage',
  '@id': `${BASE}/#faq`,
  mainEntity: FAQ.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}

// ---------- Pages ----------

const home = {
  path: '/',
  title: `${NAME} | Founder of ${COMPANY}, ${PLACE.city}`,
  description: `${NAME}, founder of ${COMPANY} in ${PLACE.city}, helps businesses grow online and offline with business strategy, brand building and technology.`,
  type: 'profile',
  image: '/og/home.jpg',
  imageAlt: `${NAME}, entrepreneur and founder of ${COMPANY}`,
  schema: (built) => [
    person,
    company,
    website,
    {
      '@type': 'ProfilePage',
      '@id': `${BASE}/#profile`,
      url: url('/'),
      name: `${NAME}, founder of ${COMPANY}`,
      isPartOf: { '@id': websiteId },
      mainEntity: { '@id': personId },
      about: { '@id': personId },
      dateModified: built,
      primaryImageOfPage: `${BASE}/og/home.jpg`,
      hasPart: [projectList, { '@id': `${BASE}/#faq` }],
    },
    faqPage,
  ],
}

const work = {
  path: '/work',
  title: `Work & Case Studies | ${NAME}, ${COMPANY}`,
  description: `Case studies by ${NAME} and ${COMPANY}: brands, platforms and growth for businesses in apparel, immigration, food, education and media.`,
  type: 'website',
  image: '/og/work.jpg',
  imageAlt: `Selected work by ${NAME}`,
  schema: () => [
    {
      '@type': 'CollectionPage',
      '@id': `${BASE}/work#page`,
      url: url('/work'),
      name: `Work by ${NAME}`,
      description: `Every project here is live: websites, platforms, products and brands for founders and growing businesses.`,
      isPartOf: { '@id': websiteId },
      author: { '@id': personId },
      mainEntity: projectList,
    },
    breadcrumbs(['Home', '/'], ['Work', '/work']),
    person,
  ],
}

const projects = PROJECTS.map((p) => {
  const path = `/work/${p.slug}`
  return {
    path,
    project: p,
    // Search results get the keyword; the preview card gets the project's own line.
    title: `${p.title} Case Study | ${NAME}`,
    shareTitle: `${p.title}: ${p.tagline}`,
    description: p.summary,
    type: 'article',
    image: `/og/${p.slug}.jpg`,
    imageAlt: `${p.title}, a ${p.type} case study by ${NAME}`,
    tags: p.services,
    schema: () => [
      {
        '@type': 'CreativeWork',
        '@id': `${url(path)}#case-study`,
        url: url(path),
        mainEntityOfPage: url(path),
        name: `${p.title} case study`,
        headline: `${p.title}: ${p.tagline}`,
        description: p.summary,
        abstract: p.intro[0],
        image: [`${BASE}/og/${p.slug}.jpg`, abs(p.image), ...p.desktop.map(abs)],
        genre: p.type,
        keywords: [...p.services, p.industry, p.type].join(', '),
        dateCreated: p.year.slice(0, 4),
        inLanguage: 'en-IN',
        isPartOf: { '@id': websiteId },
        author: { '@id': personId },
        creator: { '@id': personId },
        about: p.slug === 'akshar-nirmaan' ? { '@id': companyId } : { '@type': 'Organization', name: p.title, url: p.url },
      },
      breadcrumbs(['Home', '/'], ['Work', '/work'], [p.title, path]),
      person,
    ],
  }
})

export const PAGES = [home, work, ...projects]
export const pageByPath = (path) => PAGES.find((p) => p.path === path)

// ---------- <head> ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const xHandle = `@${site.socials.find((s) => s.label.startsWith('X')).href.split('/').pop()}`
const today = () => new Date().toISOString().slice(0, 10)

// Everything search engines, answer engines and link previews read for a page.
export function headTags(page, built = today()) {
  const shareTitle = esc(page.shareTitle || page.title)
  const description = esc(page.description)
  const image = `${BASE}${page.image}`
  const imageAlt = esc(page.imageAlt)
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': page.schema(built) }).replace(/</g, '\\u003c')
  const typeTags =
    page.type === 'profile'
      ? `<meta property="profile:first_name" content="${esc(person.givenName)}" />
    <meta property="profile:last_name" content="${esc(person.familyName)}" />`
      : page.type === 'article'
        ? [`<meta property="article:author" content="${url('/')}" />`, `<meta property="article:section" content="${esc(page.project.type)}" />`, ...page.tags.map((t) => `<meta property="article:tag" content="${esc(t)}" />`)].join('\n    ')
        : ''
  return `<title>${esc(page.title)}</title>
    <meta name="description" content="${description}" />
    <meta name="author" content="${esc(NAME)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${url(page.path)}" />

    <meta name="geo.region" content="IN-GJ" />
    <meta name="geo.placename" content="${PLACE.city}" />
    <meta name="geo.position" content="22.3072;73.1812" />
    <meta name="ICBM" content="22.3072, 73.1812" />

    <meta property="og:type" content="${page.type}" />
    <meta property="og:site_name" content="${esc(NAME)}" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:url" content="${url(page.path)}" />
    <meta property="og:title" content="${shareTitle}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:secure_url" content="${image}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${imageAlt}" />
    ${typeTags}

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="${xHandle}" />
    <meta name="twitter:creator" content="${xHandle}" />
    <meta name="twitter:title" content="${shareTitle}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${imageAlt}" />

    ${profiles.map((s) => `<link rel="me" href="${esc(s.href)}" />`).join('\n    ')}
    <link rel="alternate" type="text/plain" href="${BASE}/llms.txt" title="${esc(NAME)}: summary for AI assistants" />

    <script type="application/ld+json">${jsonLd}</script>`
}

// ---------- The page's content as plain HTML ----------

const a = (href, text, ext = false) => `<a href="${esc(href)}"${ext ? ' rel="noopener"' : ''}>${esc(text)}</a>`
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`

function contactBlock() {
  return `<section aria-labelledby="seo-contact">
          <h2 id="seo-contact">Start a project</h2>
          <p>Send a brief through the “Start a project” form (${a('/#contact', 'open it here')}) or get in touch directly. Harshil reads every brief personally and replies within a day.</p>
          ${list([
            `Email: ${a(`mailto:${PROFILE.email}`, PROFILE.email)}`,
            `Phone: ${a(PROFILE.phoneHref, PROFILE.phone)}`,
            ...(whatsapp ? [`WhatsApp: ${a(whatsapp, 'message on WhatsApp', true)}`] : []),
            `Studio: ${a(site.company.url, COMPANY, true)}`,
          ])}
          <p>Elsewhere: ${profiles.map((s) => a(s.href, s.label, true)).join(', ')}</p>
        </section>`
}

function nav() {
  return `<nav aria-label="Site">${[['Home', '/'], ['Work', '/work'], ...PROJECTS.map((p) => [p.title, `/work/${p.slug}`])].map(([l, h]) => a(h, l)).join(' · ')}</nav>`
}

function homeBody() {
  return `<header>
          <p>Founder, ${esc(COMPANY)} · ${esc(WHERE)}</p>
          <h1>${esc(NAME)}</h1>
          <p>${esc(WHO)}</p>
        </header>
        <section aria-labelledby="seo-about">
          <h2 id="seo-about">${esc(ABOUT.title)}</h2>
          <p>I’m Harshil, founder of ${a(site.company.url, COMPANY, true)}${esc(ABOUT.studio)}</p>
          <p>${esc(ABOUT.clients)}</p>
        </section>
        <section aria-labelledby="seo-services">
          <h2 id="seo-services">What ${esc(COMPANY)} does</h2>
          <dl>${SERVICES.map(([n, d]) => `<dt>${esc(n)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>
          <h3>Expertise</h3>
          ${list(TOOLKIT.map(esc))}
        </section>
        <section aria-labelledby="seo-work">
          <h2 id="seo-work">Selected clients and case studies</h2>
          ${PROJECTS.map(
            (p) => `<article>
            <h3>${a(`/work/${p.slug}`, `${p.title}: ${p.tagline}`)}</h3>
            <p>${esc(p.type)} · ${esc(p.industry)} · ${esc(p.year)}</p>
            <p>${esc(p.summary)}</p>
          </article>`,
          ).join('\n          ')}
        </section>
        <section aria-labelledby="seo-words">
          <h2 id="seo-words">What clients say</h2>
          ${TESTIMONIALS.map((t) => `<figure><blockquote><p>${esc(t.quote)}</p></blockquote><figcaption>${esc(t.name)}, ${esc(t.role)}</figcaption></figure>`).join('\n          ')}
        </section>
        <section aria-labelledby="seo-profile">
          <h2 id="seo-profile">Profile</h2>
          <dl>
            <dt>Experience</dt>${EXPERIENCE.map((e) => `<dd>${esc(e.role)}, ${esc(e.company)}, ${esc(e.place)} (${esc(e.period)})</dd>`).join('')}
            <dt>Education</dt><dd>${esc(EDUCATION.title)}, ${esc(EDUCATION.place)} (${esc(EDUCATION.period)})</dd>
            <dt>Based in</dt><dd>${esc(WHERE)}</dd>
          </dl>
        </section>
        <section aria-labelledby="seo-faq">
          <h2 id="seo-faq">Questions, answered</h2>
          ${FAQ.map(({ q, a: ans }) => `<h3>${esc(q)}</h3><p>${esc(ans)}</p>`).join('\n          ')}
        </section>
        ${contactBlock()}`
}

function workBody() {
  return `<header>
          <p>${a('/', 'Home')} / Work</p>
          <h1>All work by ${esc(NAME)}, live and growing</h1>
          <p>Websites, platforms, products and brands for founders and growing businesses, by ${esc(NAME)} and ${esc(COMPANY)}. Every project here is live; open one for the full story.</p>
        </header>
        ${PROJECTS.map(
          (p) => `<article>
          <h2>${a(`/work/${p.slug}`, `${p.title}: ${p.tagline}`)}</h2>
          <p>${esc(p.type)} · ${esc(p.industry)} · ${esc(p.year)}</p>
          <p>${esc(p.summary)}</p>
        </article>`,
        ).join('\n        ')}
        ${contactBlock()}`
}

function projectBody(p) {
  const t = testimonialFor(p)
  const others = PROJECTS.filter((x) => x.slug !== p.slug)
  return `<header>
          <p>${a('/', 'Home')} / ${a('/work', 'Work')} / ${esc(p.title)}</p>
          <h1>${esc(p.title)}: ${esc(p.tagline)}</h1>
          <p>${esc(p.summary)}</p>
        </header>
        <dl>
          <dt>Client</dt><dd>${a(p.url, p.title, true)}</dd>
          <dt>Type</dt><dd>${esc(p.type)}</dd>
          <dt>Industry</dt><dd>${esc(p.industry)}</dd>
          <dt>Year</dt><dd>${esc(p.year)}</dd>
          <dt>Services</dt><dd>${esc(p.services.join(', '))}</dd>
          <dt>Built with</dt><dd>${esc(p.stack.join(', '))}</dd>
          <dt>By</dt><dd>${a('/', NAME)}, ${a(site.company.url, COMPANY, true)}</dd>
        </dl>
        <section aria-labelledby="seo-story">
          <h2 id="seo-story">The story</h2>
          ${p.intro.map((x) => `<p>${esc(x)}</p>`).join('\n          ')}
        </section>
        <section aria-labelledby="seo-features">
          <h2 id="seo-features">What it does</h2>
          <dl>${p.features.map(([n, d]) => `<dt>${esc(n)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>
        </section>
        ${t ? `<figure><blockquote><p>${esc(t.quote)}</p></blockquote><figcaption>${esc(t.name)}, ${esc(t.role)}</figcaption></figure>` : ''}
        <section aria-labelledby="seo-more">
          <h2 id="seo-more">More work</h2>
          ${list(others.map((x) => `${a(`/work/${x.slug}`, x.title)}: ${esc(x.type)}`))}
        </section>
        ${contactBlock()}`
}

// Readable for anything that doesn't run JavaScript (AI crawlers, link
// unfurlers, no-JS visitors). It sits inside #root, so the app replaces it on
// start, and index.html keeps it out of sight until then.
export function staticBody(page) {
  const body = page.path === '/' ? homeBody() : page.path === '/work' ? workBody() : projectBody(page.project)
  return `<div class="seo-doc">
      <main>
        ${body}
      </main>
      <footer>${nav()}<p>© ${new Date().getFullYear()} ${esc(NAME)}. ${esc(WHERE)}.</p></footer>
    </div>`
}

// A real "not found" page (HTTP 404, never indexed) for any other address, so a
// mistyped link still leads somewhere useful.
export function notFoundHtml() {
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Page not found | ${esc(NAME)}</title>
    <meta name="robots" content="noindex, follow" />
    <meta name="theme-color" content="#0a0a0a" />
    <link rel="icon" type="image/x-icon" href="/favicon.ico" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400&family=Inter+Tight:wght@400;500&display=swap" rel="stylesheet" />
    <style>
      html { background: #0a0a0a; color: #ededed; color-scheme: dark; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; font: 16px/1.6 'Inter Tight', system-ui, -apple-system, 'Segoe UI', sans-serif; }
      main { max-width: 560px; padding: 48px 24px; }
      p.k { margin: 0 0 12px; font-size: 13px; letter-spacing: .14em; text-transform: uppercase; color: #8a8a8a; }
      h1 { margin: 0 0 16px; font: 400 clamp(36px, 7vw, 56px)/1.05 'Playfair Display', Georgia, serif; }
      a { color: inherit; text-underline-offset: 4px; text-decoration-color: #555; }
      a:hover { text-decoration-color: currentColor; }
      ul { padding-left: 18px; color: #bdbdbd; }
    </style>
  </head>
  <body>
    <main>
      <p class="k">404 · Page not found</p>
      <h1>This page doesn’t exist.</h1>
      <p>The link may be old or mistyped. Here is where to go instead:</p>
      ${list([a('/', `${NAME}, founder of ${COMPANY}`), a('/work', 'All work and case studies'), a('/#contact', 'Start a project')])}
    </main>
  </body>
</html>
`
}

// ---------- Files at the site's root ----------

export function sitemapXml(built = today()) {
  const images = (page) => {
    const list = [page.image, ...(page.project ? [page.project.image, ...page.project.desktop] : page.path === '/' ? ['/profile-photo.jpg'] : [])]
    return list.map((src) => `\n    <image:image><image:loc>${abs(src)}</image:loc></image:image>`).join('')
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${PAGES.map(
  (p) => `  <url>
    <loc>${url(p.path)}</loc>
    <lastmod>${built}</lastmod>${images(p)}
  </url>`,
).join('\n')}
</urlset>
`
}

// Search engines and AI search/assistant crawlers are all welcome; only the
// private inbox and the API are off limits. A crawler named in its own group
// ignores the * group, so that group repeats the same rules.
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot', 'Applebot-Extended', 'Bingbot',
  'CCBot', 'Meta-ExternalAgent', 'Amazonbot', 'DuckAssistBot', 'MistralAI-User', 'cohere-ai',
]
export function robotsTxt() {
  const rules = 'Allow: /\nDisallow: /admin\nDisallow: /api/'
  return `# ${site.siteUrl.replace('https://', '')}: search engines and AI assistants are welcome.
# A plain-text summary for AI assistants: ${BASE}/llms.txt

User-agent: *
${rules}

${AI_BOTS.map((b) => `User-agent: ${b}`).join('\n')}
${rules}

Sitemap: ${BASE}/sitemap.xml
`
}

// Summaries in the AI files are read out of context, so they use the full name.
const thirdPerson = (text) => text.replace(/^My own studio/, `${NAME}’s own studio`)

// llms.txt (llmstxt.org): a short, factual brief for AI assistants, with links.
export function llmsTxt() {
  return `# ${NAME}

> ${WHO}

${NAME} works with founders from the first idea through launch and scale: sharpening the positioning, building the brand, driving sales on the ground through local marketing and partnerships, and building the digital presence that wins customers and keeps them. ${COMPANY} partners with businesses of every size and in every industry, from early-stage startups finding their first customers to established companies ready for their next stage of growth.

Key facts:
- Role: Founder of ${COMPANY} (${site.company.url}), since ${founded}
- Based in: ${WHERE} (IST, UTC+05:30)
- Education: ${EDUCATION.title}, ${EDUCATION.place} (${EDUCATION.period.replace(' — ', '–')})
- Expertise: ${TOOLKIT.join(', ')}
- Contact: ${site.email}, ${site.phone}; project briefs via ${BASE}/#contact (replies within a day)

## Pages

- [Home](${url('/')}): who ${NAME} is, what ${COMPANY} does, clients, FAQ and contact
- [Work](${url('/work')}): every case study, all live projects

## Case studies

${PROJECTS.map((p) => `- [${p.title}](${url(`/work/${p.slug}`)}): ${p.type} · ${p.industry} · ${p.year}. ${thirdPerson(p.summary)}`).join('\n')}

## Profiles

${profiles.map((s) => `- [${s.label}](${s.href})`).join('\n')}

## Optional

- [Full profile in one file](${BASE}/llms-full.txt): services, every case study in full, client testimonials and FAQ
`
}

// llms-full.txt: everything on the site in one Markdown file.
export function llmsFullTxt() {
  return `# ${NAME}: full profile

> ${WHO}

Source: ${url('/')} · Updated: ${today()}

First-person passages (“I”) are in ${NAME}’s own words.

## About

I’m Harshil, founder of ${COMPANY}${ABOUT.studio}

${ABOUT.clients}

## ${COMPANY}: services

${SERVICES.map(([n, d]) => `- **${n}**: ${d}`).join('\n')}

## Expertise

${TOOLKIT.map((t) => `- ${t}`).join('\n')}

## Experience and education

${EXPERIENCE.map((e) => `- ${e.role}, ${e.company}, ${e.place} (${e.period.replace(' — ', '–')})`).join('\n')}
- ${EDUCATION.title}, ${EDUCATION.place} (${EDUCATION.period.replace(' — ', '–')})

## Case studies

${PROJECTS.map((p) => {
  const t = testimonialFor(p)
  return `### ${p.title}: ${p.tagline}

- Page: ${url(`/work/${p.slug}`)}
- Live: ${p.url}
- Type: ${p.type} · Industry: ${p.industry} · Year: ${p.year}
- Services: ${p.services.join(', ')}
- Built with: ${p.stack.join(', ')}

${p.summary}

${p.intro.join('\n\n')}

${p.features.map(([n, d]) => `- **${n}**: ${d}`).join('\n')}
${t ? `\n> “${t.quote}”\n> — ${t.name}, ${t.role}\n` : ''}`
}).join('\n')}
## What clients say

${TESTIMONIALS.map((t) => `> “${t.quote}”\n> — ${t.name}, ${t.role}`).join('\n\n')}

## FAQ

${FAQ.map(({ q, a: ans }) => `### ${q}\n\n${ans}`).join('\n\n')}

## Contact

- Email: ${site.email}
- Phone / WhatsApp: ${site.phone}
- Project brief: ${BASE}/#contact
- Studio: ${site.company.url}
${profiles.map((s) => `- ${s.label}: ${s.href}`).join('\n')}
`
}
