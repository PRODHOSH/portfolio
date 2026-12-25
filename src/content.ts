// All portfolio content lives here: the 3D islands, the cards and the plain page all read this one file.
// Copied from the prodhosh-portfolio repo (src/studio/data.ts).

export const me = {
  name: 'Prodhosh V S',
  handle: 'thecodeguy',
  email: 'hello@prodhosh.me',
  location: 'Chennai, India',
  call: 'https://cal.com/itzprodhosh/15min',
  resume: 'prodhosh-resume.pdf',
  socials: [
    { label: 'GitHub', href: 'https://github.com/prodhosh' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/prodhoshvs' },
    { label: 'X', href: 'https://x.com/prodhosh3' },
    { label: 'Links', href: 'https://links.prodhosh.me' },
    { label: 'Discord', href: 'https://discordapp.com/users/itzprodhoshh' },
  ],
};

export type Service = { n: string; title: string; words: [string, string]; icon: string; body: string; tags: string[] };

export const services: Service[] = [
  {
    n: '01',
    title: 'Web design & development',
    words: ['WEB', 'DESIGN'],
    icon: 'web',
    body: 'Scalable, sharp-looking websites and landing pages. Obsessed with micro-animations and perfect responsive layouts.',
    tags: ['Next.js', 'React', 'Tailwind', 'Framer Motion', 'UI/UX'],
  },
  {
    n: '02',
    title: 'Web apps & SaaS',
    words: ['WEB APPS', '& SAAS'],
    icon: 'apps',
    body: 'Complete SaaS platforms with auth, payments and dashboards, tailored to your business logic.',
    tags: ['Full-stack', 'Node.js', 'PostgreSQL', 'Supabase', 'APIs'],
  },
  {
    n: '03',
    title: 'Mobile apps',
    words: ['MOBILE', 'APPS'],
    icon: 'mobile',
    body: 'Cross-platform iOS and Android apps that feel native and ship from one codebase.',
    tags: ['React Native', 'Expo', 'iOS', 'Android'],
  },
  {
    n: '04',
    title: 'Software solutions',
    words: ['SOFTWARE', 'SOLUTIONS'],
    icon: 'software',
    body: 'Bespoke tools, desktop apps and internal software built around how your team actually works.',
    tags: ['Custom software', 'Desktop', 'Integrations'],
  },
  {
    n: '05',
    title: 'AI & data science',
    words: ['AI &', 'DATA'],
    icon: 'ai',
    body: 'LLM features, RAG pipelines and vector search wired into real products, plus data analysis that finds the signal.',
    tags: ['LLaMA', 'RAG', 'Python', 'FastAPI', 'Pandas'],
  },
  {
    n: '06',
    title: 'Logo & brand design',
    words: ['LOGO &', 'BRANDING'],
    icon: 'logo',
    body: 'Memorable identities: custom logos, typography and visual guidelines that hold up everywhere.',
    tags: ['Figma', 'Illustrator', 'Identity', 'Typography'],
  },
  {
    n: '07',
    title: 'Automations & SEO',
    words: ['AUTOMATIONS', '& SEO'],
    icon: 'auto',
    body: 'Workflow automations that remove manual work, and sites built to rank.',
    tags: ['n8n', 'Webhooks', 'SEO', 'Analytics'],
  },
  {
    n: '08',
    title: 'Cloud & DevOps',
    words: ['CLOUD &', 'DEVOPS'],
    icon: 'cloud',
    body: 'Reliable deployments, CI/CD and serverless setups on modern cloud infrastructure.',
    tags: ['AWS', 'Google Cloud', 'Docker', 'Vercel'],
  },
];

export type Project = {
  name: string;
  cat: string;
  group: 'Websites' | 'Web apps' | 'AI' | 'Open source' | 'Software' | '3D & games';
  desc: string;
  stack: string[];
  live?: string;
  code?: string;
  soon?: string; // not public yet: shown as a tag, card isn't a link
  story?: Story;
};
/** A short case study, taken from the full one on annexra.in. Only what is written there: no numbers nobody measured. */
export type Story = {
  problem: string;
  work: string;
  result: string;
  full: string;
  /** Real screens, in public/screens. */
  screens?: [file: string, alt: string][];
};

export const projects: Project[] = [
  {
    name: 'KEM Learning',
    cat: 'LMS for a hospital',
    group: 'Web apps',
    desc: "Learning platform for Kauvery Hospital's emergency medicine PGs: courses, question banks, timed mock tests, written papers and verifiable certificates.",
    stack: ['Next.js 16', 'Supabase', 'Cashfree', 'Resend'],
    live: 'https://kauveryemergencymedicine.com',
    story: {
      problem:
        'Doctors training in emergency medicine study between shifts. Lessons, practice questions and tests were scattered across drives, chats and paper.',
      work: 'One invite-only platform shaped around how the department teaches. Faculty set the order. Residents learn, practise, sit timed tests and get written papers back with feedback.',
      result: "The department's teaching lives in one place, and anyone can check a certificate online.",
      full: 'https://annexra.in/work/kem-learning/',
    },
  },
  {
    name: 'Banya',
    cat: 'E-commerce website',
    group: 'Websites',
    desc: 'Storefront website for Banya India with a bold product-first design, shop, community and newsletter.',
    stack: ['Web design', 'Frontend', 'E-commerce'],
    live: 'https://banyaindia.com',
    story: {
      problem:
        'Five very different shelves, from car shampoo to pet shampoo, had to feel like one brand and be easy to buy from.',
      work: 'A calm shop with clear paths into every shelf, product pages that explain the formula and a finder that asks two questions, then picks the bottle. Order tracking, a blog and WhatsApp help are built in.',
      result: 'One premium shop for all five, clear and easy to use from a phone.',
      full: 'https://annexra.in/work/banya/',
      screens: [
        ['banya-finder', 'Banya product finder: two questions lead to one product'],
        ['banya-shelves', 'Banya categories: auto, home, personal care, pet shampoo and tools'],
      ],
    },
  },
  {
    name: 'BS Prep',
    cat: 'Learning platform',
    group: 'Web apps',
    desc: "Learning platform for the IIT Madras BS community: auth, enrollment, payments and live sessions, with 500+ daily active users. I'm the founding engineer.",
    stack: ['Next.js', 'Supabase', 'TypeScript'],
    live: 'https://bsprep.in',
    code: 'https://github.com/PRODHOSH/bs-prep',
  },
  {
    name: 'Orange Half',
    cat: 'Repair studio website',
    group: 'Websites',
    soon: 'Launching soon',
    desc: "Site for a laptop repair and sales studio in Salem: pick what's wrong, book a bench slot, per-page share cards and a fully static build.",
    stack: ['Next.js 16', 'Motion', 'Cloudflare'],
    story: {
      problem: 'Repair shops look alike online: stock photos, crowded price lists and no reason to trust one over the next.',
      work: 'The brand came first: a mark, one typeface and a single orange. Then a full set of art-directed pictures, and a site for repairs, the shop and booking.',
      result: 'A repair studio that looks as careful as the work on its bench.',
      full: 'https://annexra.in/work/orange-half/',
      screens: [
        ['orange-half-services', 'Orange Half service list: seven things we do, all of them properly'],
        ['orange-half-shop', 'Orange Half shop: machines and parts, picked by technicians'],
      ],
    },
  },
  {
    name: 'Wanderlot',
    cat: '3D board game',
    group: '3D & games',
    desc: 'Buy the world, bankrupt your friends. A property trading game for 2 to 6 players with 22 cities, auctions and trades, in 3D or 2D, on one screen or online with a link.',
    stack: ['Three.js', 'JavaScript', 'Cloudflare Workers'],
    live: 'https://wanderlot.prodhosh3.workers.dev/',
    code: 'https://github.com/PRODHOSH/wanderlot',
  },
  {
    name: 'Namma Chennai',
    cat: '3D city experience',
    group: '3D & games',
    desc: 'Two kilometres of old Chennai in 3D, built from OpenStreetMap: walk into a temple, switch festivals, draw a kolam and send it as a postcard.',
    stack: ['Three.js', 'OpenStreetMap', 'Cloudinary'],
    live: 'https://chennai-diorama.pages.dev',
    code: 'https://github.com/PRODHOSH/chennai-diorama',
  },
  {
    name: 'Annexra',
    cat: 'Web agency',
    group: 'Websites',
    desc: 'Full company website for Annexra. UI/UX, frontend, backend integration, responsive design and SEO, owned end to end.',
    stack: ['Next.js', 'Tailwind', 'SEO'],
    live: 'https://annexra.in',
  },
  {
    name: 'Fall Line',
    cat: 'Snowboard game',
    group: '3D & games',
    desc: 'Your GitHub year is a mountain. Type a username and ride down a slope shaped by that contribution graph, land tricks, take photos and share the run.',
    stack: ['Three.js', 'GitHub data', 'Cloudflare'],
    live: 'https://fall-line-83w.pages.dev',
  },
  {
    name: 'Sunlights',
    cat: 'Branding studio website',
    group: 'Websites',
    desc: 'Website for a branding, printing and digital marketing studio in Salem, running since 2012: fifteen services, a portfolio of real work and project enquiries.',
    stack: ['Next.js', 'Web design', 'SEO'],
    live: 'https://sun-light-nine.vercel.app',
  },
  {
    name: 'WalletWise',
    cat: 'Personal finance app',
    group: 'Web apps',
    desc: 'Money app for hostel students: one safe-to-spend number each morning, budgets on your allowance cycle and entries read from bank SMS.',
    stack: ['React', 'Capacitor', 'Prisma', 'Offline-first'],
    code: 'https://github.com/PRODHOSH/WalletWise',
  },
  {
    name: 'BS Prep Ambassador',
    cat: 'Ambassador portal',
    group: 'Web apps',
    desc: 'The student ambassador portal for BS Prep, automating onboarding and tracking for campus ambassadors.',
    stack: ['Next.js', 'Supabase', 'Automation'],
    live: 'https://ambassador.bsprep.in',
  },
  {
    name: 'Red Radiance',
    cat: 'Salon website',
    group: 'Websites',
    desc: 'Website for a ladies beauty salon in Keelkattalai, Chennai: services, offers, bridal looks and one-tap booking on WhatsApp.',
    stack: ['Web design', 'Frontend', 'Cloudflare'],
    live: 'https://redradiance.prodhosh3.workers.dev',
  },
  {
    name: 'FlashFetch',
    cat: 'AI SaaS',
    group: 'AI',
    desc: 'RAG document Q&A. Upload PDFs, ask in plain language, get answers grounded with source citations.',
    stack: ['Next.js', 'FastAPI', 'FAISS', 'Groq LLaMA 3'],
    live: 'http://flashfetch.vercel.app',
    code: 'https://github.com/PRODHOSH/rag-document-qa-bot',
  },
  {
    name: "Ramanujan's Notebook",
    cat: '3D story',
    group: '3D & games',
    desc: 'The life of Srinivasa Ramanujan told by a notebook on a lamplit desk. Scroll from Kumbakonam to Cambridge, past 1,729 cubes that rearrange themselves.',
    stack: ['Three.js', 'GSAP', 'ScrollTrigger'],
    live: 'https://ramanujan-notebook.pages.dev/',
    code: 'https://github.com/PRODHOSH/ramanujan-notebook',
  },
  {
    name: 'Kivo',
    cat: 'Desktop AI assistant',
    group: 'Software',
    desc: 'Privacy-first desktop voice assistant that automates OS workflows with local LLMs and Whisper.net.',
    stack: ['Whisper.net', 'Local LLM', 'Desktop'],
    live: 'https://kivo.prodhosh.me',
    code: 'https://github.com/PRODHOSH/kivo',
  },
  {
    name: 'EcoLens',
    cat: 'AI platform',
    group: 'AI',
    desc: 'Scans a website or a GitHub repo for heavy images and video, makes them lighter with Cloudinary and reports the bandwidth and carbon it saved. Winner of the Cloudinary April–May Mini-Hack.',
    stack: ['Next.js', 'TypeScript', 'Cloudinary'],
    live: 'http://ecolens-cloudinary.vercel.app',
    code: 'https://github.com/PRODHOSH/ecolens-cloudinary',
  },
  {
    name: 'OSSfolio',
    cat: 'Open-source profile',
    group: 'Open source',
    desc: 'GitHub shows your repositories, OSSfolio shows you: a public profile of the pull requests you merged, the issues you filed and the projects you helped. I was its project admin.',
    stack: ['Next.js', 'Supabase', 'GitHub API'],
    code: 'https://github.com/PRODHOSH/ossfolio',
  },
  {
    name: 'GSSoC Tracker',
    cat: 'Contributor tool',
    group: 'Open source',
    desc: 'A fast personal tracker for GSSoC contributors and mentors: PRs, labels and scores using the official formulas. 3,000+ users and 150,000+ contribution events.',
    stack: ['Next.js 15', 'TypeScript', 'Recharts'],
    live: 'https://gssoc-tracker.vercel.app',
  },
  {
    name: 'Quarry UI',
    cat: 'Component library',
    group: 'Open source',
    desc: 'Free React components and full app templates with real motion. Copy one into your project with a single command.',
    stack: ['React', 'Next.js', 'Motion'],
    live: 'https://quarry-ui.vercel.app',
    code: 'https://github.com/PRODHOSH/quarry-ui',
  },
  {
    name: 'Rage Click',
    cat: 'Comedy game',
    group: '3D & games',
    desc: 'A Christmas card that does not want to be opened. Eight rooms where ordinary parts of the internet have gone slightly wrong, made for Hack Club VIT Chennai.',
    stack: ['Three.js', 'GSAP', 'Rapier physics'],
    live: 'https://rage-click.pages.dev',
    code: 'https://github.com/PRODHOSH/rage-click',
  },
  {
    name: 'BB84 Simulator',
    cat: 'Quantum cryptography',
    group: '3D & games',
    desc: 'Watch single photons carry a secret key, and see what an eavesdropper does to them. Built by a team of six at VIT Chennai, I did the software. Third prize at GadgetXpo, IIT Madras.',
    stack: ['React', 'Three.js', 'TypeScript'],
    live: 'https://bb84-simulation.vercel.app/',
    code: 'https://github.com/PRODHOSH/bb84_simulation',
  },
  {
    name: 'OSS Connect',
    cat: 'Open source',
    group: 'Open source',
    desc: 'Website for OSS Connect, a contributor-driven community that takes people in India from their first commit to being confident open-source contributors.',
    stack: ['Next.js', 'Supabase', 'Cloudflare'],
    live: 'https://oss-website-navy.vercel.app',
  },
  {
    name: 'Vector',
    cat: 'Task OS',
    group: 'Software',
    desc: 'Kanban-driven task operating system for students, with calendar sync and smart integrations.',
    stack: ['React', 'Kanban', 'Calendar sync'],
    live: 'https://vector.prodhosh.me',
    code: 'https://github.com/PRODHOSH/vector',
  },
  {
    name: 'Relay',
    cat: 'Productivity',
    group: 'Software',
    desc: 'Local-first document and email engine. Generate LaTeX PDFs and send bulk mail straight from your machine.',
    stack: ['LaTeX', 'Node', 'Local-first'],
    live: 'https://relay.prodhosh.me',
    code: 'https://github.com/PRODHOSH/relay',
  },
  {
    name: 'FlickMood',
    cat: 'Semantic search',
    group: 'AI',
    desc: 'Describe your mood in plain words; vector embeddings find the movie to match.',
    stack: ['Embeddings', 'Next.js', 'Vector DB'],
    live: 'https://flickmood.netlify.app',
    code: 'https://github.com/PRODHOSH/ai-movie-recommender',
  },
  {
    name: 'Nallamala House',
    cat: 'Community platform',
    group: 'Websites',
    desc: 'Community platform for Nallamala House, IIT Madras. I led the frontend.',
    stack: ['Next.js', 'Tailwind', 'Community'],
    live: 'https://nallamala.iitmbs.org',
  },
  {
    name: 'CodeCrafters',
    cat: 'Community website',
    group: 'Websites',
    desc: 'Official CodeCrafters platform for IITM BS: responsive interfaces, SEO and secure data collection workflows.',
    stack: ['Next.js', 'Tailwind', 'SEO'],
    live: 'http://codecrafters.iitmbs.org',
  },
  {
    name: 'Mathematics Club',
    cat: 'Club website',
    group: 'Websites',
    desc: 'Website for the Mathematics Club at VIT Chennai: events, tutorials, council and team.',
    stack: ['Web design', 'Frontend', 'Vercel'],
    live: 'http://mathematicsclubvitc.vercel.app',
  },
];

/* Products: things anyone can install and use today, not client work.
   Shown as a typographic index; hovering a row floats a preview next to the cursor. */
export type Product = {
  name: string;
  kind: string;
  line: string;
  href: string;
  cmd?: string; // copy-to-install command, when there is one
};

export const products: Product[] = [
  {
    name: 'EveryScreen',
    kind: 'Chrome extension',
    line: 'Your site on 100 real devices, one click.',
    href: 'https://everyscreen.pages.dev',
  },
  {
    name: 'ForkGuard',
    kind: 'CLI · GitHub Action',
    line: 'Catches malware hiding in a repo before you run it.',
    href: 'https://forkguard.pages.dev',
    cmd: 'npx forkguard',
  },
  {
    name: 'Fuji Home',
    kind: 'Android TV home screen',
    line: 'A calm, ad-free home for your TV.',
    href: 'https://github.com/PRODHOSH/fuji-home',
  },
  {
    name: 'Hatch',
    kind: 'Mac app',
    line: 'A Dynamic Island for your MacBook notch.',
    href: 'https://github.com/PRODHOSH/hatch',
  },
  {
    name: 'Explore Once',
    kind: 'Skills for Claude',
    line: 'Claude explores a site once, Python replays it.',
    href: 'https://github.com/PRODHOSH/explore-once',
    cmd: 'npx skills add PRODHOSH/explore-once',
  },
];

/* Internal systems: real engagements, client names redacted. {n} becomes a redaction bar n characters wide. */
export const systems = {
  files: [
    { tag: 'ERP', text: 'A {9} D2C brand runs orders, production, quality checks and invoices from one workspace.' },
    { tag: 'HR & contracts', text: 'An {7} agency signs contracts, sends offer letters and tracks leave without a spreadsheet.' },
    { tag: 'Internal OS', text: 'A {8} startup keeps projects, CRM, chat, email and documents behind one login.' },
  ],
  modules:
    'Orders · Inventory · Production · Invoices · Attendance · Contracts & e-sign · WhatsApp · Roles · Audit logs · Backups',
};

export type Role = { title: string; org: string; when: string; where: string; body: string; logo: string };
export type RoleGroup = { id: string; label: string; roles: Role[] };

export const experience: RoleGroup[] = [
  {
    id: 'work',
    label: 'Freelance & internships',
    roles: [
      {
        title: 'Chief Technology Officer',
        org: 'Annexra',
        when: 'Oct 2026 — Now',
        where: 'Remote',
        logo: 'annexra.png',
        body: 'Promoted to CTO in October 2026. I now own technology and engineering at Annexra: architecture, delivery and quality across the company site and every client project.',
      },
      {
        title: 'Full Stack Developer Intern',
        org: 'Midgreen',
        when: 'Sep — Nov 2026',
        where: 'Remote',
        logo: 'midgreen.png',
        body: 'Built across the full stack for Midgreen, a platform that helps businesses find the right sustainable packaging material: the public site, the admin panel and a search-and-matching engine that turns a plain sentence into ranked, explainable results.',
      },
      {
        title: 'Software Engineer',
        org: 'Annexra',
        when: 'Aug — Oct 2026',
        where: 'Remote',
        logo: 'annexra.png',
        body: 'Built production software for Annexra and its clients: the company website, a full D2C e-commerce platform with Razorpay checkout and an admin panel, and an internal client ERP workspace.',
      },
      {
        title: 'Next.js Developer Intern',
        org: 'Sindra',
        when: 'Jul — Sep 2026',
        where: 'Remote',
        logo: 'sindra.png',
        body: 'Built Sindra Internal OS: one workspace for project management, CRM, internal chat, email and documents, with Supabase auth, role-based access and automated workflows.',
      },
      {
        title: 'Developer Intern',
        org: 'EnlightEd',
        when: 'Jun — Jul 2026',
        where: 'Remote',
        logo: 'enlighted.webp',
        body: 'Engineered production features for an AI-powered adaptive learning platform across student, teacher and parent apps.',
      },
      {
        title: 'Cloudinary Creator',
        org: 'Cloudinary',
        when: 'Mar 2026 — Now',
        where: 'Remote',
        logo: 'cloudinary_logo.png',
        body: 'Built EcoLens, an award-winning media optimisation platform on Next.js, TypeScript and Cloudinary APIs, with automated workflows that analyse and speed up web assets.',
      },
      {
        title: 'Founding Engineer',
        org: 'BS Prep',
        when: 'Jan 2026 — Now',
        where: 'Remote',
        logo: 'iitm-bs.png',
        body: 'Lead the technical side of BSPrep, a student-built platform for IIT Madras BS students. Shipped four products on one stack: the learning platform, an SEO blog, the ambassador portal and an internal workspace, plus 5 corporate sponsorships.',
      },
    ],
  },
  {
    id: 'clubs',
    label: 'Clubs & societies',
    roles: [
      {
        title: 'Development Member',
        org: 'Microsoft Innovations Club',
        when: 'Aug 2026 — Now',
        where: 'VIT Chennai',
        logo: 'microsoft-club-logo.jpeg',
        body: "Contributing to the club's development initiatives and exploring Azure cloud services.",
      },
      {
        title: 'Website Committee Volunteer',
        org: 'TechnoVIT Chennai',
        when: 'Aug — Sep 2026',
        where: 'Hybrid',
        logo: 'technovit.png',
        body: "Contributed to the development and maintenance of the official TechnoVIT'26 website.",
      },
      {
        title: 'Technical Member',
        org: 'ACM Student Chapter VITC',
        when: 'Mar 2026 — Now',
        where: 'VIT Chennai',
        logo: 'acm_logo.png',
        body: 'Leading frontend for chapter events including Server Surfers, with CDN and asset-delivery optimisation.',
      },
      {
        title: 'Web Development Member',
        org: 'AWS Cloud Club VIT Chennai',
        when: 'Mar 2026 — Now',
        where: 'VIT Chennai',
        logo: 'aws_logo.png',
        body: 'Cloud workshops and projects around AWS infrastructure and highly available deployments.',
      },
      {
        title: 'Council · WebOps & Cybersec',
        org: 'Code Crafters, IITM BS',
        when: 'Dec 2025 — Oct 2026',
        where: 'Remote',
        logo: 'codecrafters_logo.jpg',
        body: 'Built and deployed the official CodeCrafters community platform with Next.js and Tailwind, SEO and secure data collection.',
      },
      {
        title: 'AI/ML Member',
        org: 'Microsoft Innovations Club',
        when: 'Oct 2025 — Now',
        where: 'VIT Chennai',
        logo: 'microsoft-club-logo.jpeg',
        body: 'Microsoft-centric AI and ML projects using Azure AI services.',
      },
    ],
  },
  {
    id: 'oss',
    label: 'Open source',
    roles: [
      {
        title: 'Project Admin',
        org: 'EduLinkUp · OSSfolio',
        when: 'May — Aug 2026',
        where: 'Remote',
        logo: 'elusoc.png',
        body: 'Ran workflows, issues and contributor mentorship for OSSfolio. Placed 2nd in the EduLinkUp Summer of Code.',
      },
      {
        title: 'Open Source Contributor',
        org: 'Nexus Spring of Code',
        when: 'May — Jul 2026',
        where: 'Remote',
        logo: 'nexus_logo.png',
        body: 'Resolved critical issues and shipped features across web and AI projects with maintainers.',
      },
      {
        title: 'Campus Ambassador',
        org: 'GirlScript Summer of Code 2026',
        when: 'Apr — Aug 2026',
        where: 'Remote',
        logo: 'gssoc_logo.png',
        body: 'Organised coding events and workshops, and mentored students into open-source contribution.',
      },
      {
        title: 'Contributor · AI/Agent track',
        org: 'GirlScript Summer of Code',
        when: 'Apr — Aug 2026',
        where: 'Remote',
        logo: 'gssoc_logo.png',
        body: 'Contributed code and docs to AI and agent-based open-source projects.',
      },
    ],
  },
  {
    id: 'vol',
    label: 'Volunteering',
    roles: [
      {
        title: 'Technical Team Lead (AI & ML)',
        org: 'V-Vortex',
        when: 'Jan 2026',
        where: 'VIT Chennai',
        logo: 'v-vortex.jpeg',
        body: 'Led AI and ML evaluation for a 300+ participant hackathon: problem statements and judging criteria.',
      },
      {
        title: 'Internshala Student Partner',
        org: 'Internshala',
        when: 'Nov 2025 — Jan 2026',
        where: 'Remote',
        logo: 'internshala-logo.jpg',
        body: 'Campus outreach for technical internships and training programs.',
      },
      {
        title: 'Student Volunteer',
        org: 'V The Volunteers',
        when: 'Feb 2024',
        where: 'VIT Chennai',
        logo: 'v-volunteers-logo.jpeg',
        body: 'Coordinated logistics and engagement for community service events.',
      },
      {
        title: 'Student House Captain',
        org: 'DAV Group of Schools',
        when: 'Jun 2023 — Apr 2024',
        where: 'Chennai',
        logo: 'dav-logo.png',
        body: 'Led inter-house activities and team coordination for a large student body.',
      },
    ],
  },
];

export const education = [
  { school: 'VIT Chennai', deg: 'B.Tech, Computer Science Engineering', when: '2025 — 2029', logo: 'vit-logo.png' },
  { school: 'IIT Madras', deg: 'B.S, Data Science', when: '2025 — 2029', logo: 'iit-madras-logo.png' },
];

export const certs = [
  { title: 'Claude Code 101', org: 'Anthropic · Claude Academy', when: 'Oct 2026', logo: 'claude.svg', tone: 'o' },
  {
    title: 'Certified Cloudinary Media Developer Master',
    org: 'Cloudinary',
    when: 'Oct 2026',
    logo: 'cloudinary_logo.png',
    tone: 'w',
  },
  { title: 'AWS Cloud Practitioner', org: 'Amazon Web Services', when: 'Aug 2026', logo: 'aws.svg', tone: 'w', wide: true },
  { title: 'Python for Data Science', org: 'NPTEL', when: 'Sep 2025', logo: 'nptel_logo.png', tone: 'w' },
  {
    title: 'Supervised Machine Learning: Regression and Classification',
    org: 'DeepLearning.AI',
    when: 'Sep 2025',
    logo: 'deeplearning_ai_logo.png',
    tone: 'w',
  },
  { title: 'AI For Everyone', org: 'DeepLearning.AI', when: 'Jul 2025', logo: 'deeplearning_ai_logo.png', tone: 'w' },
];

export type Award = {
  rank: string;
  /** The word on the monument. */
  short: string;
  medal: 'gold' | 'silver' | 'bronze' | 'blue';
  event: string;
  host: string;
  when: string;
  field?: string;
  prize?: string;
  body: string;
  project?: string;
  live?: string;
  code?: string;
};
/** One monument each on the festival island, in this order from left to right. */
export const awards: Award[] = [
  {
    rank: 'Winner',
    short: '1ST',
    medal: 'gold',
    event: 'Cloudinary April–May Mini-Hack 2026',
    host: 'Cloudinary',
    when: 'May 2026',
    prize: 'Cloudinary merchandise and AI credits',
    body: 'EcoLens reads a website or a GitHub repo, finds the images and videos that are heavier than they need to be, and shows the bandwidth and carbon you save by fixing them.',
    project: 'EcoLens',
  },
  {
    rank: '2nd place',
    short: '2ND',
    medal: 'silver',
    event: 'WebCraft 2026',
    host: 'Ssrs Group of Companies',
    when: 'Nov 2026',
    field: '125+ participants',
    body: 'An online web development competition. I entered the Environmental & Social Impact track and was recognised for web development, UI/UX design, creativity and implementation.',
  },
  {
    rank: 'Ranked 15th',
    short: '15TH',
    medal: 'blue',
    event: 'GirlScript Summer of Code 2026',
    host: 'GirlScript Foundation',
    when: 'Nov 2026',
    field: '55,000+ contributors',
    body: 'One of the Top 50 winners, for the pull requests I merged, for supporting other contributors, and for GSSoC Tracker, the leaderboard more than 3,000 of them used to follow their scores.',
    project: 'GSSoC Tracker',
  },
  {
    rank: '2nd place',
    short: '2ND',
    medal: 'silver',
    event: 'ELUSOC 2026',
    host: 'EduLinkUp',
    when: 'Aug 2026',
    field: '13,000+ contributors',
    prize: 'Certificate, merchandise, swag and a book',
    body: 'EduLinkUp Summer of Code. I was the project admin of OSSfolio, an open-source profile for developers, and it finished second.',
    project: 'OSSfolio',
  },
  {
    rank: '3rd place',
    short: '3RD',
    medal: 'bronze',
    event: 'Cloudinary November Mini-Hack 2026',
    host: 'Cloudinary',
    when: 'Dec 2026',
    prize: '$100',
    body: 'Namma Chennai is my city in 3D. Walk through its landmarks and festivals, step inside a temple, draw a kolam and send it home as a postcard.',
    project: 'Namma Chennai',
  },
  {
    rank: '3rd prize',
    short: '3RD',
    medal: 'bronze',
    event: "GadgetXpo, Paradox '26",
    host: 'IIT Madras',
    when: 'Jan 2026',
    body: 'A national-level innovation showcase, judged by the Electrical Engineering faculty. Our team explained quantum key distribution with a 3D simulation where you can watch the photons, and the eavesdropper, for yourself.',
    project: 'BB84 Simulator',
  },
];

export const skills = [
  'Next.js',
  'React',
  'TypeScript',
  'Tailwind',
  'React Native',
  'Expo',
  'Framer Motion',
  'GSAP',
  'Three.js',
  'Figma',
  'Node.js',
  'Python',
  'FastAPI',
  'PostgreSQL',
  'Supabase',
  'MySQL',
  'LLMs',
  'RAG',
  'FAISS',
  'Scikit-Learn',
  'Docker',
  'AWS',
  'Cloudflare Workers',
  'Vercel',
  'n8n',
  'SEO',
  'Illustrator',
  'DSA',
  'System Design',
];

export const process = [
  {
    n: '01',
    title: 'Brief',
    body: "We chat about what you need, who it's for and when. A free 15-minute call or a short email is enough.",
  },
  { n: '02', title: 'Plan', body: 'I send a clear scope, timeline and price, with no surprises and no jargon.' },
  { n: '03', title: 'Build', body: 'I design and build in the open, sharing progress often so you can steer early.' },
  { n: '04', title: 'Launch', body: 'I deploy, hand over everything and stay around for fixes and the next iteration.' },
];

export const faq = [
  {
    q: 'What can I hire you for?',
    a: "Websites, web apps and SaaS, mobile apps, custom software, AI features, automations, SEO and logo design. If it needs a database, a UI and a bit of taste, it's my kind of project.",
  },
  {
    q: 'How does a freelance project start?',
    a: "Book a free 15-minute call or email me a short brief. I'll reply with questions and a rough plan, then a scope and quote you can say yes or no to.",
  },
  {
    q: 'Can you work with an existing codebase or design?',
    a: "Yes. I'm happy to extend, refactor or rescue an existing Next.js, React or Node project, or build from your Figma.",
  },
  {
    q: 'Do you also design?',
    a: 'I design and build together, so what ships looks like the design. I also do logos and brand identity as a standalone service.',
  },
  {
    q: 'How much does a project cost?',
    a: "It depends on scope, so there is no one-size price. Send me a short brief and I'll come back with a clear fixed quote or an estimate, never a surprise bill.",
  },
  {
    q: 'Are you open to full-time roles?',
    a: 'Yes, to SDE roles across full-stack engineering, AI and fintech. Have a look at my resume and drop me a line.',
  },
];

export const stats = [
  { value: projects.length, suffix: '', label: 'Projects built', note: 'From AI systems to 3D games and full-stack platforms' },
  { value: 97, suffix: '', label: 'Merged pull requests', note: 'Across 20 open-source repositories' },
  { value: 5, suffix: 'K+', label: 'Visitors to BS Prep', note: 'With 500+ daily active users' },
];

export const about = {
  lead: "Hey, I'm Prodhosh. I build things people actually use: websites, apps, AI products and the odd game.",
  body: "I study computer science at VIT Chennai and data science at IIT Madras, and I'm the CTO at Annexra. I'm drawn to good design and useful ideas, and to turning them into products that just make sense.",
  hire: 'I also freelance. If your business needs a website, an ERP, a billing system, an internal workspace, workflow automation, data analytics or something with AI in it, send me a message.',
  now: [
    ['Curious about', 'Agentic AI, fintech, system design and the business side of technology'],
    [
      'When bored',
      'I design React components. They end up in my library, <a href="https://quarry-ui.vercel.app" target="_blank" rel="noopener">Quarry UI</a>',
    ],
    ['Open to', 'SDE roles in full-stack, AI and fintech, freelance projects and good collaborations'],
  ],
  end: 'Always curious, always building. Still a lot to figure out :)',
} as const;
