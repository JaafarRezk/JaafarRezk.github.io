// All text on the site lives here, in one place. Edit this file to update the portfolio.
export const links = {
  email: 'jaafarrezk98@gmail.com',
  github: 'https://github.com/JaafarRezk',
  linkedin: 'https://www.linkedin.com/in/jaafar-rezk-software-engineer-full-stack-developer',
};
const gh = (r) => `${links.github}/${r}`;

export const ui = {
  en: {
    name: 'Jaafar Rezk', role: 'Full-stack engineer, Damascus',
    introTitle: 'You are the request',
    intro: 'Drive the van through systems I have built and drop a parcel at each one. Seven stops, about two minutes.',
    start: 'Start driving', read: 'Read as a page', drive: 'Drive the city',
    reset: 'Reset', horn: 'Horn', hop: 'Hop', boost: 'Boost', day: 'Day', night: 'Night', tryNote: 'A small working model that runs in your browser. It is not the production system.', mailMe: 'Email me',
    soundOn: 'Sound on', soundOff: 'Sound off', open: 'Look inside', close: 'Close', delivered: 'delivered',
    keys: 'Arrows or WASD to drive, Shift to go faster, Space to hop, H for the horn, N for night, R to reset',
    touch: 'Press and hold where you want the van to go. Hold Boost with your other thumb to go faster',
    ok: '200 OK', stops: 'Stops', copy: 'Copy email', copied: 'Copied', cv: 'Download CV (PDF)', stack: 'Built with',
    allDone: 'All seven delivered', allDoneText: (t) => `Round trip: ${t}. Your request reached the right person, so here is where to send the next one.`,
    bowling: 'Bug alley', bugs: (n) => n === 10 ? 'All ten bugs fixed' : `${n} of 10 bugs fixed`,
    noGl: 'The driving version needs WebGL, which this browser has turned off. Everything is on this page instead.',
    summary: 'I build financial, medical and hospitality systems end to end: NestJS and Laravel on the back, React and Next.js on the front, with 3+ years of shipping behind me. Right now that means a hospital ERP in Damascus.',
    skillsTitle: 'What I work with', eduTitle: 'Education and certificates',
    edu: ['Bachelor of Information Technology Engineering, Software Engineering. Damascus University, 2018 to 2024', 'Agile Scrum Master, Simplilearn', 'Business Analysis Basics, Simplilearn', 'Arabic (native), English (professional)'],
  },
};

export const skills = [
  [{ en: 'Back end' }, 'NestJS, Node.js, Laravel, PHP 8, TypeScript, REST, OpenAPI, GraphQL, WebSockets, OAuth2, JWT'],
  [{ en: 'Front end' }, 'React 19, Next.js, React Native, TanStack Query, Zustand, Redux, Tailwind CSS, GSAP, Three.js'],
  [{ en: 'Data and messaging' }, 'PostgreSQL, MySQL, SQL Server, MongoDB, Redis, Kafka, BullMQ'],
  [{ en: 'Architecture' }, 'Microservices, modular monolith, event-driven design, transactional outbox, DDD, SOLID'],
  [{ en: 'Testing and delivery' }, 'Jest, Vitest, PHPUnit, Playwright, PHPStan, Docker, Nginx, Traefik, GitHub Actions, Jenkins, Trivy'],
];

// pad = where the van delivers. bars: [label, before, after, unit]
export const stops = [
  { id: 'hospital', pad: [-36, -11],
    stack: 'NestJS, TypeScript, PostgreSQL 16, Kafka, Redis, Docker, Next.js 16, React 19, Zod, Playwright',
    en: { sign: 'Hospital ERP', title: 'A hospital that balances its books', org: 'Al-Fayhaa Hospital, Damascus', when: 'Oct 2026 to now',
      lead: 'The financial system and clinical core of a working hospital: a NestJS modular monolith across 16 PostgreSQL schemas, from general ledger and payroll to clinical records.',
      points: ['Posting engine that turns business events into journal entries through configurable account keys. Posted documents cannot be changed, even in the database; corrections are reversing entries.',
        'Maker-checker approvals with delegation, and an audit trail written in the same transaction as the action it records.',
        'Modules talk through a transactional outbox and Kafka, with idempotent consumers and gapless document numbers.',
        'Arabic-first screens for cash, billing, payroll, stock and clinical work.',
        'Also built Medora, the bilingual marketing site for the hospital ERP product, with Next.js, GSAP and Three.js.'],
      facts: [['2,000+', 'automated test specs'], ['16', 'PostgreSQL schemas'], ['~700', 'commits in two months']] }, },
  { id: 'cache', pad: [0, -50],
    stack: 'NestJS, Redis, BullMQ, MongoDB, Next.js 14, TypeScript',
    en: { sign: 'Cache gates', title: 'Three gates before the AI', org: 'MITEMAVERICK, Damascus', when: '2025 to now',
      lead: 'Bilingual medical search with AI transliteration from English to Arabic. The road through the arches is its request path: memory, then Redis, and the AI service only when both miss.',
      points: ['Most requests never reach the third gate, so the slow and expensive call stays rare.',
        'Misses go through a BullMQ pipeline (10 at a time, 50 jobs a second at most) with a graceful fallback, so traffic spikes never hit the AI directly.',
        'An event-driven warm-up fills the cache on boot, which removed cold starts.',
        'Next.js front end with server rendering for search engines, and largest contentful paint under 2.5 s.'],
      facts: [['70%+', 'of requests answered from cache in under 5 ms'], ['60%', 'less synchronous AI-call overhead']] }, },
  { id: 'queue', pad: [36, -11],
    stack: 'Laravel, Redis queues, React, MySQL, GitHub Actions, JMeter',
    en: { sign: 'Queue yard', title: 'A yard that clears its queue', org: 'CODIFY, remote', when: '2025 to now',
      lead: 'High-load analytics modules serving 8,000 to 12,000 requests a day, with admin dashboards in React.',
      points: ['Service and repository layers on Laravel, with response time measured in JMeter before and after.', 'Background workers on Redis queues, which also cut queue latency by 55%.', 'CI/CD with GitHub Actions, with 30% fewer deployment issues.'],
      bars: [['API response', 480, 290, 'ms'], ['Jobs per minute', 150, 420, ''], ['Deployment', 18, 6, 'min']] }, },
  { id: 'ember', pad: [-38, 28],
    stack: 'Laravel 13, PHP 8.3, PostgreSQL, Sanctum, PHPStan, Next.js 15, React 19, Zustand, Tailwind CSS',
    en: { sign: 'EMBER café', title: 'One system from menu to kitchen', org: 'EMBER Hospitality OS', when: 'Nov 2026 to now',
      lead: 'A platform for restaurants, cafés and lounges with several branches. The Laravel 13 back end keeps its business rules free of the framework.',
      points: ['Done so far: identity and access, branches, configuration, catalogue, inventory and tax.', 'Staff sign-in with two-factor codes, and permissions that are denied by default and scoped to a branch.', 'A clickable Arabic and English prototype: floor plan, QR guest menu, point of sale, kitchen display and reports.', 'Checkout with modifiers, split bills, several payment methods and printed receipts.'] }, },
  { id: 'souq', pad: [38, 28],
    stack: 'Java, PHP, TypeScript, Vue, React Native',
    en: { sign: 'Code souq', title: 'Open stalls on GitHub', org: 'github.com/JaafarRezk', when: 'Public code',
      lead: 'Pick something up and read it. These are the repositories I would show you first.', points: [],
      repos: [['Banking system', 'Java core built around behavioural and structural design patterns', gh('advanced-banking-system')], ['Online education', 'Java microservices, split into independent services', gh('online-education-microservices')], ['YallaMotor', 'Laravel back end for a car marketplace: fast browsing, facets and leads', gh('YallaMotor')], ['CRM', 'PHP back end with a separate Vue front end', gh('crm-backend')], ['React Native starter', 'Expo, authentication, Zustand and React Query', gh('react-native-starter')]] }, },
  { id: 'road', pad: [0, 28], stack: '',
    en: { sign: 'The road here', title: 'The road here', org: 'Seven teams', when: '2023 to now', lead: 'Each milestone beside the road is a job.', points: [],
      jobs: [['Oct 2026 to now', 'Al-Fayhaa Hospital', 'Hospital ERP and clinical core'], ['2025 to now', 'MITEMAVERICK', 'NestJS microservices, AI search and its cache'], ['2025 to now', 'CODIFY', 'Analytics back end and React dashboards'], ['Jul to Oct 2024', 'AJWAA Tourism & Travel', 'Booking platform: response 620 to 480 ms, conversion up 11%'], ['Mar to Jun 2024', 'Ather Company', 'Laravel APIs with real-time features'], ['2023 to 2025', 'SOFORX', 'System analysis and ERP modules, from discovery to delivery'], ['Feb 2023 to Jan 2024', 'Maizny Company', 'Laravel APIs, 25% faster responses']] }, },
  { id: 'post', pad: [30, 48], stack: '', contact: true,
    en: { sign: 'Post office', title: 'Send me something real', org: 'Damascus, on-site or remote', when: 'Open to new work', lead: 'A role, a project, or a system that is slower than it should be. Email reaches me directly.', points: [] }, },
];
