// Contact details, socials and the contact form's choices live in
// shared/site.json, which the API and its emails read too.
import site from '../../../shared/site.json'

export const PROFILE = {
  name: site.name,
  company: site.company,
  location: 'Vadodara, India',
  timeZone: 'Asia/Kolkata',
  email: site.email,
  phone: site.phone,
  phoneHref: `tel:${site.phoneE164}`,
  // The hero line; it runs on into "Akshar Nirmaan. Scroll to fly through the work."
  intro:
    'A young entrepreneur helping startups and growing businesses launch faster and grow online, with websites, products and brands that win customers. Founder of',
}

// The JSON-LD `sameAs` list and twitter:creator in index.html mirror these.
export const SOCIALS = site.socials

// Home page targets: Selected, About and Contact open the box; Work flies into
// the projects (the pixel fly-through).
export const NAV = [
  { label: 'Selected', href: '#selected' },
  { label: 'Work', href: '#flight' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
]

// `shots`: how many desktop (d1..) and mobile (m1..) captures live in
// public/work/<slug>/ for the project panel and the case study gallery.
export const PROJECTS = [
  {
    slug: 'patel-foods',
    title: 'Patel Foods',
    tagline: 'famous in Vadodara',
    type: 'Street-Food Brand',
    industry: 'Food & Beverage',
    year: '2026',
    url: 'https://patel-foods.vercel.app/',
    stack: ['React', 'GSAP', 'Node.js', 'Express'],
    services: ['Web design', 'Frontend', 'Motion & interaction', 'Backend & API', 'Admin dashboard', 'Local SEO'],
    summary:
      'A Vadodara street-food favourite brought online: a thal you can spin, the full menu, catering and franchise enquiries, and a dashboard for the kitchen.',
    intro: [
      'Patel Foods serves Vadodara’s street-food classics, from vada pav and dabeli to dhokla and papdi no lot, at two counters in Samta and Alkapuri. The website had to make people hungry before they read a word, so it opens on a steel thal that turns from dish to dish, the whole page changing colour with the plate.',
      'Behind the appetite is a working business tool. Catering, bulk-order and franchise enquiries come in through one guided slip, and a private dashboard keeps enquiries, newsletter sign-ups and the menu in one place. I designed and built all of it with my studio, Akshar Nirmaan, from the opening animation to the API.',
    ],
    features: [
      ['A thal that turns', 'Six signature plates on a steel thal you can drag, each with its own colour and story.'],
      ['One enquiry slip', 'Catering, bulk orders, franchise and feedback, each asked only what it needs.'],
      ['Kitchen dashboard', 'Enquiries, subscribers, prices and availability, all managed from one place.'],
      ['Found in the city', 'Both counters and every dish marked up for Google, maps and AI search.'],
    ],
    shots: [5, 3],
  },
  {
    slug: 'an-uniforms',
    title: 'AN Uniforms',
    tagline: 'dressed for business',
    type: 'B2B Platform',
    industry: 'Apparel, B2B',
    year: '2025',
    url: 'https://an-uniforms.vercel.app/',
    stack: ['Next.js', 'MongoDB', 'Node.js', 'Express'],
    services: ['Product design', 'Frontend', 'Backend & API', 'Database design', 'Admin dashboard', 'Deployment'],
    summary:
      'A B2B uniform management platform with automated quotation generation, multi-industry inquiry handling, real-time order tracking and an operations dashboard.',
    intro: [
      'AN Uniforms makes branded uniforms for teams in catering, hospitality, schools, hospitals, offices and industry. The site turns a vague brief into a precise one: pick the garment, choose how the logo goes on, upload the artwork and split the sizes, and the team receives a specification it can quote from accurately.',
      'Behind the storefront is the operations side: inquiries from every industry land in one dashboard, quotations are generated from the specification, and orders are tracked from artwork approval to dispatch. I designed and built the whole product, from the uniform builder to the API, the data model and the admin.',
    ],
    features: [
      ['Uniform builder', 'Garment, branding method, logo placement and size split, specified step by step.'],
      ['Inquiries by industry', 'Catering, hospitality, schools, hospitals and more, each with what it needs.'],
      ['Quotations from the spec', 'Every request becomes a clear, itemised quotation the team can send.'],
      ['Orders & dashboard', 'Orders followed from approval to delivery, all run from one admin.'],
    ],
    shots: [4, 3],
  },
  {
    slug: 'ripper',
    title: 'Ripper',
    tagline: 'any link, any format',
    type: 'Media Tool',
    industry: 'Media, Utilities',
    year: '2025',
    url: 'https://ripperfm.vercel.app/',
    stack: ['Next.js', 'MongoDB', 'Node.js', 'FFmpeg'],
    services: ['Product design', 'Frontend', 'Media pipeline', 'Backend & API', 'Deployment'],
    summary:
      'A high-performance media downloader for YouTube, Instagram and TikTok, with FFmpeg-powered MP3/MP4 conversion and quality optimisation.',
    intro: [
      'Ripper is a free media downloader with no login and no limits: paste a YouTube, Instagram or TikTok link, pick MP3 or MP4 and a quality, and hit download. The platform is detected from the link, so there is only ever one box to use.',
      'Under the hood, an FFmpeg pipeline converts on the server, up to 320kbps audio and 4K video, and streams the file straight to the device without keeping it. I built the whole thing: the loud, Y2K-flavoured interface, the API and the media processing.',
    ],
    features: [
      ['Three platforms, one box', 'YouTube videos and shorts, Instagram reels and TikTok clips, detected from one link.'],
      ['320kbps MP3, 4K MP4', 'FFmpeg converts on the server, from lo-fi audio to crisp 2160p video.'],
      ['Zero tracking', 'No accounts and no snooping cookies; files stream to the device and self-delete.'],
      ['Fast by design', 'Server-side ripping with a streamed response, so downloads land in seconds.'],
    ],
    shots: [4, 3],
  },
  {
    slug: 'pax-immigration',
    title: 'Pax Immigration',
    tagline: 'every case in one place',
    type: 'Immigration Services',
    industry: 'Immigration, Legal services',
    year: '2025 — 2026',
    url: 'https://www.paximmigration.in',
    stack: ['Next.js', 'MongoDB', 'Node.js', 'Express'],
    services: ['Product design', 'Frontend', 'Backend & API', 'Client portal', 'Payments', 'Deployment'],
    summary:
      'Built from scratch: secure client portals, document management, case tracking, appointment scheduling and payments for immigration consultants.',
    intro: [
      'Pax Immigration guides students, workers and families through visas for more than fifteen countries. The public site lays out every service, from student and work visas to PR, passports and SOP writing, and turns visitors into free consultations.',
      'Behind it is the platform I built from scratch, end to end, on the MERN stack during my internship with Pax: a secure client portal with document management, case tracking, appointment scheduling and online payments.',
    ],
    features: [
      ['Secure client portal', 'Each client signs in to a private space for their own case.'],
      ['Document management', 'Uploads, checklists and files kept together and organised per case.'],
      ['Case tracking', 'Every step of an application visible to the client and the team.'],
      ['Appointments & payments', 'Consultations booked and paid for online.'],
    ],
    quote: 'Aatish Parekh',
    shots: [5, 3],
  },
  {
    slug: 'chaibugs',
    title: 'ChaiBugs Cafe',
    tagline: 'the whole cafe, online',
    type: 'Cafe Platform',
    industry: 'Food & Beverage',
    year: '2025',
    url: 'https://chai-bugs.vercel.app',
    stack: ['Next.js', 'MongoDB', 'Node.js', 'Stripe'],
    services: ['Web design', 'Frontend', 'Ordering & checkout', 'Stripe payments', 'Admin dashboard'],
    summary:
      'Online ordering, live table reservations, dynamic menus, order tracking and Stripe payments, with an admin dashboard for the whole cafe.',
    intro: [
      'ChaiBugs pours slow-simmered chai in kulhads across its outlets in Gujarat, and the website had to taste like it: warm, playful and quick to order from. Guests browse a live menu, pick an outlet, order and pay online, reserve a table and follow their order.',
      'For the team there is an admin dashboard that runs the whole cafe: menu changes, incoming orders, reservations and payments. I designed and built the site and the dashboard, including the Stripe checkout.',
    ],
    features: [
      ['Online ordering', 'A menu that updates live, with a smooth cart and checkout.'],
      ['Table reservations', 'Guests book a table in real time.'],
      ['Stripe payments', 'Secure card payments built into the checkout.'],
      ['Cafe dashboard', 'Menu, orders and reservations managed in one place.'],
    ],
    quote: 'Priya Shah',
    shots: [3, 3],
  },
  {
    slug: 'shabdsetu',
    title: 'ShabdSetu',
    tagline: 'a bridge made of words',
    type: 'EdTech / LMS',
    industry: 'Education',
    year: '2025',
    url: 'https://shabdsetu-mocha.vercel.app',
    stack: ['Next.js', 'MongoDB', 'Node.js', 'WebRTC'],
    services: ['Product design', 'Frontend', 'Live video (WebRTC)', 'Backend & API', 'Analytics'],
    summary:
      'A learning platform with WebRTC live classes, course management, student progress tracking, interactive assessments and analytics for educators.',
    intro: [
      'ShabdSetu means "a bridge of words", and it is one between coaching institutes, students and parents. Built Gujarati-first, it keeps batches, attendance, homework, tests and marks, exam schedules, timetables and fees in one place.',
      'Parents stay in the loop through WhatsApp and SMS alerts and auto-generated daily and weekly reports. I designed and built the product end to end, from the marketing site and its founding-partner offer to the dashboards institutes use every day.',
    ],
    features: [
      ['Batches & attendance', 'Classes organised into batches, with attendance taken in a tap.'],
      ['Homework, tests & marks', 'Assignments, exam scheduling and results kept together per student.'],
      ['Fees & timetables', 'Fee reminders and receipts, plus teacher timetables everyone can see.'],
      ['Alerts & reports', 'WhatsApp and SMS updates, and daily and weekly reports for parents.'],
    ],
    quote: 'Rahul Mehta',
    shots: [5, 3],
  },
  {
    slug: 'akshar-nirmaan',
    title: 'Akshar Nirmaan',
    tagline: 'building brands, letter by letter',
    type: 'Digital Growth Studio',
    industry: 'Marketing, AI',
    year: '2026',
    url: 'https://aksharnirmaan.com',
    stack: ['Next.js', 'MongoDB', 'Node.js', 'AI/ML'],
    services: ['Brand identity', 'Web design', 'Frontend', 'Marketing automation', 'SEO', 'AI tooling'],
    summary:
      'My own studio: AI-assisted branding, marketing automation, SEO, social scheduling and analytics that help businesses grow their digital presence.',
    intro: [
      'Akshar Nirmaan, “creation through letters and craft”, is my own studio. It builds products, brands and growth engines for founders who move fast: technology, branding and growth under one roof, from one small, obsessed team.',
      'The website is the studio’s front door and its proof of work. Its loud, kinetic type spells NIRMAAN out letter by letter as you scroll. I designed the brand and built the site and the tools behind it.',
    ],
    features: [
      ['Products & engineering', 'Web apps and platforms built end to end, from first commit to launch.'],
      ['Brand & identity', 'Brands with a voice, from the name up, with AI in the loop.'],
      ['Growth engines', 'Marketing automation, SEO and social that compound over time.'],
      ['AI agents & video', 'Automations and content that keep a business moving.'],
    ],
    shots: [5, 3],
  },
].map((p) => ({
  ...p,
  image: `/work/${p.slug}.webp`,
  thumb: `/work/${p.slug}-sm.webp`,
  desktop: Array.from({ length: p.shots[0] }, (_, i) => `/work/${p.slug}/d${i + 1}.webp`),
  mobile: Array.from({ length: p.shots[1] }, (_, i) => `/work/${p.slug}/m${i + 1}.webp`),
}))

export const projectBySlug = (slug) => PROJECTS.find((p) => p.slug === slug)

export const EXPERIENCE = [
  {
    period: '2026 — Now',
    role: 'Founder',
    company: 'Akshar Nirmaan',
    place: 'Vadodara',
    note: 'Web development, branding and marketing automation for growing businesses.',
  },
]

export const TOOLKIT = [
  'Business strategy',
  'Brand strategy & identity',
  'Go-to-market planning',
  'Sales & business development',
  'Strategic partnerships',
  'Local & offline marketing',
  'Digital marketing',
  'SEO & performance marketing',
  'Marketing automation',
  'AI-driven growth',
  'Client relationships',
  'Team leadership',
]

export const EDUCATION = { title: 'B.Tech, Computer Science & Engineering', place: 'GSFC University', period: '2022 — 2026' }

// The About copy. `studio` follows the company name, which the page links.
export const ABOUT = {
  title: 'I help founders turn ambitious ideas into businesses that grow.',
  studio:
    ', a growth studio that brings strategy, brand and technology under one roof. I work with founders from the first idea through launch and scale, and help their businesses grow both online and offline: sharpening the positioning, building the brand, driving sales on the ground through local marketing and partnerships, and building the digital presence that wins customers and keeps them.',
  clients:
    'I partner with businesses of every size and in every industry, from early-stage startups finding their first customers to established companies ready for their next stage of growth. Every engagement starts with the business goal and is judged by the growth it delivers.',
}

// Questions people (and answer engines) ask. Shown in About, and marked up as
// FAQPage in the home page's structured data: keep every answer true to the site.
export const FAQ = [
  {
    q: 'Who is Harshil Barot?',
    a: `Harshil Barot is an entrepreneur from Vadodara, Gujarat, India, and the founder of ${site.company.name}, a growth studio that brings strategy, brand and technology under one roof, working with founders from the first idea through launch and scale.`,
  },
  {
    q: `What is ${site.company.name}?`,
    a: `${site.company.name} is the growth studio Harshil Barot founded in 2026. It helps businesses grow online and offline, with business strategy, brand identity, websites and platforms, digital marketing, SEO, marketing automation and AI tooling.`,
  },
  {
    q: 'What services does Harshil Barot offer?',
    a: 'Business strategy, brand strategy and identity, go-to-market planning, sales and business development, local and offline marketing, digital and performance marketing, SEO, marketing automation, and websites, web apps and online stores built end to end.',
  },
  {
    q: 'Which industries does Harshil Barot work with?',
    a: 'Businesses of every size and industry, from early-stage startups to established companies. Clients include Patel Foods (street food), AN Uniforms (B2B apparel), Pax Immigration (immigration services), ChaiBugs Cafe (food and beverage), ShabdSetu (education) and Ripper (media tools).',
  },
  {
    q: `Does ${site.company.name} help businesses grow offline as well as online?`,
    a: 'Yes. Alongside the brand and the digital presence, Harshil Barot and the studio help businesses drive sales on the ground through local marketing, partnerships and business development.',
  },
  {
    q: 'How do I start a project with Harshil Barot?',
    a: `Send a brief through the “Start a project” form on ${site.siteUrl.replace('https://', '')}, which takes about a minute, or email ${site.email}. Harshil reads every brief personally and replies within a day.`,
  },
]

export const TESTIMONIALS = [
  {
    quote:
      'Harshil built our complete immigration platform from scratch. His full-stack expertise and attention to detail resulted in a robust, user-friendly system that exceeded our expectations.',
    name: 'Aatish Parekh',
    role: 'Founder, Pax Immigration',
  },
  {
    quote:
      'Harshil developed our educational platform with impressive technical skill. The live class integration and course management system work flawlessly.',
    name: 'Rahul Mehta',
    role: 'CEO, ShabdSetu',
  },
  {
    quote:
      'Our cafe platform is exactly what we needed. Harshil created a beautiful ordering system with smooth checkout and payments. Highly recommended.',
    name: 'Priya Shah',
    role: 'Owner, ChaiBugs Cafe',
  },
]

// Choices and limits for the contact form (the API checks the same ones).
export const CONTACT_NEEDS = site.inquiry.services
export const CONTACT_BUDGETS = site.inquiry.budgets
export const CONTACT_LIMITS = site.inquiry.limits
