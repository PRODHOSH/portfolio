/**
 * The long version. What src/content.ts says in one line, this file says properly: it is only used to write
 * llms.txt, llms-full.txt and the Markdown pages. Every fact comes from the site itself or from the public repository
 * of the project it is about.
 */
export type Deep = { why?: string; does?: string[]; how?: string[]; note?: string; status?: string };

export const deep: Record<string, Deep> = {
  Annexra: {
    why: 'Annexra is a web agency. Its own site has to do the selling, so design, build and search all had to be handled by one person who cares about all three.',
    does: [
      'Presents the agency, its services and its work on a fully responsive company website',
      'Backend integration for the parts of the site that talk to a server',
      'Search engine optimisation as part of the build',
    ],
    how: [
      'Next.js for the site, Tailwind for styling',
      'UI/UX, frontend, backend integration, responsive design and SEO were owned end to end',
    ],
    note: 'Prodhosh joined Annexra as a Software Engineer in August 2026 and was promoted to Chief Technology Officer in October 2026.',
  },
  'BS Prep': {
    why: 'Most people who start the IIT Madras BS programme have no clear idea how to prepare for the Qualifier exam, and almost nothing exists for it in Tamil. BS Prep fills that gap: one account and one dashboard instead of five browser tabs.',
    does: [
      'Courses: Tamil video lectures for Qualifier and Foundation subjects, bundles, and completion certificates',
      'Live classes: weekly sessions per subject with recordings, scheduled through Google Calendar',
      'Doubts: ask in public or in private; mentors answer, and an AI assistant gives a first reply',
      'Compiler: Python, Java, C and C++ in the browser, with a multi-file editor and share links, no sign-in needed',
      'GPA tools: course grade calculator, semester GPA, and a predictor for the exam score you need',
      'Notes: community notes for Foundation, Diploma and Degree subjects, with download counts, stars and a contributor leaderboard',
      'Quiz prep: mock, quick and custom tests from past papers, plus timed mock programming exams, in a full-screen exam player',
      'Three dashboards (student, mentor, admin) on one design system with a dark theme',
      'Admin inbox for announcements and campaigns with one-click unsubscribe',
    ],
    how: [
      'Next.js 16 with the App Router, React 19 and TypeScript; pages and API routes live in one app on Vercel',
      'Tailwind CSS v4, Radix UI, shadcn/ui, Framer Motion and Recharts for the interface',
      'Supabase Auth and PostgreSQL with row level security; Google sign-in',
      'Razorpay payments: the order is created on the server and the signature is checked before anyone is enrolled, with a webhook for people who close the tab after paying',
      'Pyodide runs Python in WebAssembly in the browser; CodeMirror 6 is the editor',
      'Cloudflare Turnstile, rate limiting and security headers guard the private routes',
      'Resend for email, a Google Calendar service account for scheduling, OpenRouter for first-pass doubt replies, Zod and React Hook Form for forms',
    ],
    note: 'BS Prep is an independent student project. It is not an official IIT Madras product. Prodhosh is the founding engineer.',
  },
  'Orange Half': {
    why: 'A laptop repair and sales studio in Salem needed a site where a customer can say what is wrong and book a slot, instead of a page with only a phone number on it.',
    does: ['Pick what is wrong with the laptop and book a bench slot', 'A share card for every page', 'A fully static build'],
    how: ['Next.js 16, Motion for the animation, hosted on Cloudflare'],
    status: 'Launching soon, so there is no public link yet.',
  },
  Banya: {
    why: 'Banya India sells products online and wanted a storefront with a bold, product-first look.',
    does: ['Product-first storefront design', 'Shop, community and newsletter sections'],
    how: ['Web design and frontend for an e-commerce site'],
  },
  'KEM Learning': {
    why: "Kauvery Hospital's emergency medicine postgraduates needed one place to study, practise and be tested.",
    does: [
      'Courses for emergency medicine postgraduates',
      'Question banks and timed mock tests',
      'Written papers',
      'Certificates that can be verified',
    ],
    how: ['Next.js 16 and Supabase', 'Cashfree for payments', 'Resend for email'],
  },
  'Namma Chennai': {
    why: 'A city map tells you where things are. It does not tell you what happens on the threshold of a house at five in the morning, or what a temple gate looks like at dusk. This does.',
    does: [
      'About two kilometres of old Chennai around Chennai Central: Park Town, George Town, Periamet and Chintadripet',
      'Switch between an ordinary morning, a Margazhi dawn, Thai Pongal and a Deepavali night',
      'Walk into a Murugan temple: the flagstaff, the peacock, the pillared hall and the sanctum tower',
      'Draw a kolam and send it as a postcard',
      'Landmark stories with real Wikimedia photographs, credited with author and licence',
      'Monsoon weather with glossy roads and lightning',
      'Visitors can add their own photo, video and audio memories',
    ],
    how: [
      'Three.js draws the whole city: a custom building shader, instanced trees and traffic, bloom, tilt-shift and a screen-space rain pass, with no downloaded 3D models',
      'OpenStreetMap data: 2,449 buildings, 795 roads, railways, the Cooum river and metro tunnels, preprocessed into a JSON file of about 450 KB',
      'GSAP for camera flights, festival changes and lightning timing',
      'Cloudinary delivers every image, upload and postcard',
      'Web Audio for the city hum, temple bells, train horns, rain and thunder',
      'Plain JavaScript modules built with Vite: no framework and no backend',
    ],
    note: "Third place in the Cloudinary November Mini-Hack, 'Celebrate Where You're From'.",
  },
  Sunlights: {
    why: 'A branding, printing and digital marketing studio in Salem has been running since 2012 and needed a site that shows real work.',
    does: ['Fifteen services explained', 'A portfolio of real work', 'Project enquiries'],
    how: ['Next.js, web design and SEO, hosted on Vercel'],
  },
  WalletWise: {
    why: 'Hostel students live on a fixed allowance. The money does not vanish in big purchases, it goes in small daily spends nobody writes down. Most finance apps are built for salaried adults and start their month on the 1st, even though an allowance rarely does.',
    does: [
      'One number each morning: what is safe to spend today, which is the budget left divided by the days until the next allowance',
      'A budget cycle that starts on the day the allowance lands',
      'Logging in about ten seconds, with categories made for hostel life: mess, canteen, laundry, recharge, printouts, travel home',
      'On Android, entries that log themselves by reading bank SMS on the phone',
      'A review list for anything unclear or possibly duplicated: nothing is saved on a guess and nothing is silently dropped',
      'Alerts at 50, 80 and 100 percent of a category limit, and savings goals with a daily amount',
      'Works offline and syncs afterwards; installs as an app; CSV export',
    ],
    how: [
      'React, with a Capacitor Android app and a small Kotlin plugin for SMS',
      'Raw SMS text never leaves the phone: only the amount, merchant, last four digits and reference are sent, and the API has no field for a message body',
      'Every record gets its id on the device, so sending twice can never create a second copy; offline changes wait in IndexedDB',
      'Prisma for the database, Docker Compose on AWS Lightsail, and a worker for budget alerts',
    ],
    note: 'Built by Team G of the Microsoft Innovations Club, VIT Chennai.',
  },
  'BS Prep Ambassador': {
    why: 'BS Prep has campus ambassadors, and running that in spreadsheets does not last.',
    does: ['Automates onboarding of student ambassadors', 'Tracks what each ambassador has done'],
    how: ['Next.js and Supabase, sharing the stack of the main BS Prep platform'],
  },
  'Red Radiance': {
    why: 'A ladies beauty salon in Keelkattalai, Chennai needed its services and offers online, with a booking step its customers already know how to use.',
    does: ['Services, offers and bridal looks', 'One-tap booking on WhatsApp'],
    how: ['Web design and frontend, hosted on Cloudflare Workers'],
  },
  FlashFetch: {
    why: 'Reading a long document to find one answer is slow, and a chatbot that makes the answer up is worse. FlashFetch only answers from your own documents and shows where it looked.',
    does: [
      'Upload PDF, TXT or Markdown files and ask questions in plain language',
      'Every answer shows the exact file name, page, chunk and quoted passage',
      'A High, Medium or Low confidence rating based on cosine similarity (High from 0.75, Medium from 0.45)',
      'Ask in Tamil, Hindi, Telugu, French or Arabic: the language is detected and answered in kind',
      'Voice input through the Web Speech API',
      'One-click public read-only links to a session',
      'Full-text search across past sessions',
      'A Chrome extension that chats with Google Drive PDFs',
      'An admin dashboard with queries, users, confidence breakdown and top documents',
    ],
    how: [
      'Documents are split into chunks of about 500 tokens and embedded with sentence-transformers',
      'FAISS finds the most similar chunks and Groq LLaMA 3 writes the answer from them',
      'Next.js in front, FastAPI behind',
    ],
    note: 'Built for the hackathon Synthetix 4.0 at VIT Chennai.',
  },
  Kivo: {
    why: 'Tell your computer simply. Kivo automates the boring parts of using a computer by voice, without sending your voice to anybody.',
    does: [
      'Speak, and Kivo works out what you want done on the computer',
      'Understands natural language and drives the operating system directly',
      'An overlay that only appears when it is needed',
      'Runs entirely on your own machine: recordings never leave it',
    ],
    how: [
      'C# and .NET WPF for the desktop client',
      'Whisper.net for transcription and a local GGUF language model for intent',
      'Next.js and React for the landing page',
    ],
  },
  Vector: {
    why: 'Task apps for students tend to be either too expensive or an empty canvas that needs an evening of setup. Vector is a free Kanban board that is simple to use, with the useful automations included.',
    does: [
      'Drag and drop tasks between To do, In progress and Done, with priorities and deadlines',
      'Google Calendar sync',
      'Email reminders for tasks due within 24 hours or overdue, and weekly reports',
      'A command menu on Cmd or Ctrl + K',
      'Guided tours for new users, dark mode, and an admin dashboard with charts and broadcast email',
      'Published API documentation',
    ],
    how: [
      'React with shadcn/ui, Framer Motion and Recharts',
      'Supabase for auth and data, with Google sign-in',
      'driver.js for the product tours',
    ],
  },
  Relay: {
    why: 'Certificates, invoices and bulk mail usually mean uploading private lists to a cloud service. Relay does it from your own machine: CSV data and SMTP credentials never leave the drive.',
    does: [
      'Puts CSV data into LaTeX templates to make certificates, invoices and contracts as PDF',
      'Sends bulk mail through your own AWS SES, Resend or local mail server',
      'Audience lists from CSV with variables detected automatically',
      'A template studio for HTML, Markdown and LaTeX with a Monaco editor',
      '256-bit AES encryption for generated PDFs',
      'A background worker, so the dashboard keeps working during a large send',
    ],
    how: [
      'Next.js 15 with React 19 and Tailwind CSS',
      'PostgreSQL with Prisma',
      'Express with pdflatex in Docker as a separate PDF service',
      'A Node.js worker for sending, NextAuth.js for sessions',
    ],
  },
  'OSS Connect': {
    why: 'Starting in open source is mostly hard because nobody shows you the first step. OSS Connect is a contributor-driven community that does.',
    does: [
      'Explains the community and how to join it',
      'Takes people in India from a first commit to being confident contributors',
    ],
    how: ['Next.js, Supabase and Cloudflare'],
  },
  'GSSoC Tracker': {
    why: 'The official GirlScript Summer of Code leaderboard has to process tens of thousands of contributors. One contributor just wants a fast view of their own pull requests and why they scored what they scored.',
    does: [
      'Enter a GitHub username, as a contributor or as a mentor, and see every relevant merged pull request with its labels',
      'Scores follow the official formula: 50 plus difficulty times a quality multiplier, plus a bonus for the type of work',
      'Only officially registered GSSoC projects are counted, so the number agrees with the official one',
      'A pull request checker: paste a link and see whether it counts, and if not, why',
      'A mentor view for reviewed and approved pull requests',
    ],
    how: ['Next.js 15 with the App Router, server components and edge caching', 'TypeScript, with Recharts for the charts'],
    note: 'Used by more than 3,000 people, with more than 150,000 contribution events. Not affiliated with GirlScript Summer of Code or the GirlScript Foundation.',
  },
  EcoLens: {
    why: 'Plenty of beautiful websites are weighed down by images nobody optimised. It costs visitors time and it costs energy. EcoLens makes the fix effortless.',
    does: [
      'Finds every image and video on a public URL or in a GitHub repository',
      'Compares each original with its optimised version',
      'Estimates the CO2 saved by lighter media',
      'Four ways to apply the fix: a script tag, a pull request opened for you, prompts for AI coding tools, or a command line tool',
      'The command line tool scans HTML, JSX, TSX, JS and TS files and rewrites image links (npm package: ecolens)',
      'PDF eco reports',
    ],
    how: ['Next.js with the App Router and TypeScript', 'Cloudinary for the media', 'Supabase for sign-in, pdf-lib for reports'],
    note: 'Winner of the Cloudinary April–May Mini-Hack 2026.',
  },
  'Nallamala House': {
    why: 'Nallamala is one of the student houses of the IIT Madras BS degree. Its members are spread everywhere, so the website is where the house meets.',
    does: ['Community platform for the house', 'Serves a community of more than 4,500 members'],
    how: ['Next.js and Tailwind. Prodhosh led the frontend and is the website manager.'],
  },
  CodeCrafters: {
    why: 'CodeCrafters is a coding community of the IIT Madras BS degree and needed an official home online.',
    does: ['Official community platform with responsive interfaces', 'Secure data collection for sign-ups and events'],
    how: ['Next.js and Tailwind, with SEO'],
    note: 'Built while Prodhosh was a council member for WebOps and cybersecurity.',
  },
  'Mathematics Club': {
    why: 'The Mathematics Club at VIT Chennai runs events and tutorials and needed somewhere to put them.',
    does: ['Events and tutorials', 'Council and team pages'],
    how: ['Web design and frontend, hosted on Vercel'],
    note: 'Independently maintained by the Mathematics Club team.',
  },
  FlickMood: {
    why: 'You rarely know which film you want. You do know how you feel.',
    does: [
      'Describe a mood in plain words and get films to match',
      'More than 15,000 films from TMDB',
      'Favourites and search history',
      'Sign in with email or Google',
    ],
    how: ['Gemini reads the mood, embeddings find the match', 'Supabase for sign-in and data'],
  },
  'Quarry UI': {
    why: 'Component libraries often stop at the button. Quarry has whole sections and whole apps, with real motion, and once you copy one it is your code.',
    does: [
      'Sections and elements: footers, pricing, testimonials, navbars, galleries, video, forms and more',
      'Templates for whole apps: AI chat, file manager, learning platform and Abyss',
      'Live canvas backgrounds: starfield, square grid, topographic lines, dot globe and two ASCII scenes',
      'Loaders, and DESIGN.md briefs for 78 well known brands to hand to an AI tool',
      'Install with one shadcn command, or copy a prompt for an AI coding tool',
    ],
    how: [
      'React, Next.js and Motion on shadcn tokens, so components take on your colours and dark mode',
      'One file per component, readable from top to bottom',
    ],
  },
  EveryScreen: {
    why: 'You finish a page on a laptop, it looks great, and then someone sends a screenshot from their phone with the button cut in half. Device mode in the browser shows one viewport at a time and does not look like the device.',
    does: [
      'Click it on any page, localhost included, and the page opens inside real-size devices',
      '100 devices in six families: iPhone, Android, tablets, laptops, desktops, and TV, watch and home',
      'Up to four devices side by side, with links and scrolling kept in step',
      'You stay signed in, because the preview is part of the page you are on',
      'Real CSS sizes, pixel ratios, user agents and system bars',
      'Foldables that fold, with a cover screen',
      'Screenshots as PNG, JPEG or WebP, and screen recording as MP4, WebM or GIF',
      'Custom devices with import and export, and keyboard shortcuts for everything',
      'Private: no account, no analytics and no server',
    ],
    how: [
      'A Chrome extension that draws its interface in a shadow root, so the site cannot restyle it',
      'Each device is a frame at the exact viewport of that device, scaled with a CSS transform',
      'A session rule limited to that one tab makes sites that refuse to be framed work inside the preview only',
    ],
    status: 'Open source and installable from source. The Chrome Web Store listing is described as in review.',
  },
  ForkGuard: {
    why: 'A malware campaign called PolinRider hides in config files, fake fonts and editor tasks, and pushes itself into the repositories of people it infects. Prodhosh found it in his own old repositories and built the tool to find and remove it.',
    does: [
      '`npx forkguard scan` checks the computer, the projects on it, GitHub repositories on every branch, suspicious force-pushes, and installed AI agent skills',
      'It changes nothing until you say yes',
      'Restores original files from git history where possible',
      'Opens a pull request for each infected GitHub repository',
      'Prints the recovery steps, because a stolen token keeps working until it is revoked',
      'Checks a stranger’s repository before you clone it: `forkguard owner/repo`',
      'Also runs as a GitHub Action, and prints JSON for scripts',
    ],
    how: [
      'A Node.js command line tool for Node 18 or newer with nothing else to install',
      'Looks for known traces, and for what code does (decode, fetch, run) whatever it is called',
    ],
  },
  'Fuji Home': {
    why: 'Most Android TV home screens are a billboard. Fuji Home replaces the ads, trailers and recommendations with one quiet screen: a photo, a big clock and the apps you use. It started because Prodhosh loves Mount Fuji and wanted the family TV to calm down.',
    does: [
      'The mountain stands in front of the clock, like a phone lock screen',
      'A dock with your apps and a Keep watching row',
      'Weather for your city, notifications, inputs, Wi-Fi and settings',
      '33 wallpapers: Mount Fuji, Kyoto temples, Tokyo at night and the Swiss Alps',
      'A night mode, and a screensaver that drifts to a new wallpaper every ten minutes',
      'Optional add-ons such as NBA',
      'A full backup and a restore script before anything on the TV changes',
    ],
    how: [
      'An ordinary Android app used as the home screen: nothing is rooted or flashed',
      'The depth cut-out is prepared once on a computer, so it stays fast on TVs with 2 GB of memory',
    ],
  },
  'Explore Once': {
    why: 'When Claude drives a browser it re-reads the page on every click. Do the same task five times and you pay five times.',
    does: [
      'Claude works a task out once, saves the path as a short Python script, and the script runs from then on',
      'Claude is called back only when a website changes and a step breaks',
      'Five skills: browser-script-compiler, web-image-generation, gallery-harvest, form-filler and ui-regression-suite',
      'Anything that sends, submits or posts stops for approval first',
      'Passwords, card details and CAPTCHAs are always left to the person',
    ],
    how: [
      'Python with Playwright and Pillow',
      'Installs with the skills.sh command line tool or as a Claude Code plugin',
      '53 automated tests against local test pages',
    ],
  },
  Hatch: {
    why: 'The notch of a MacBook is a black gap that does nothing. Hatch turns it into a small live display.',
    does: [
      'Music with album art and a draggable bar, for two players at once',
      'Volume and brightness beside the notch, and earbud battery',
      'Calendar, reminders and the state of the Mac',
      'One-click screenshots and recordings',
      'A pill that shows when a Claude Code session is working, waiting or done',
    ],
    note: 'Free and open source. Made to be easy on the battery.',
  },
  Wanderlot: {
    why: 'Board games need everybody in one room. This one needs a link.',
    does: [
      'Two to six players buy cities around the world, build hotels, bid in auctions and trade',
      'Play in 3D or 2D, on one screen or in online rooms joined with a link',
      'Ten odd characters, and bots for the empty seats',
    ],
    how: [
      'Three.js in plain JavaScript, with the online rooms on Cloudflare Workers',
      'The dice are a real physics simulation while the server picks the numbers',
    ],
  },
  'Fall Line': {
    why: 'A contribution graph is a row of green squares. Here it is a mountain you can ride down.',
    does: [
      'Type a GitHub username and get a slope shaped by that year of contributions',
      'Land tricks, take photos and share the run',
    ],
    how: ['Three.js with GitHub data, hosted on Cloudflare'],
    note: 'The site is public. The source code is private.',
  },
  'Rage Click': {
    why: 'Made for a Hack Club VIT Chennai challenge to build the most irritating Christmas greeting possible.',
    does: [
      'One button, and eight rooms where ordinary parts of the internet have gone slightly wrong',
      'An ending, for those who get there',
    ],
    how: ['Three.js, GSAP and Rapier physics, with live Web Audio sound'],
  },
  "Ramanujan's Notebook": {
    why: 'It takes the place of a slide deck at a mathematics event.',
    does: [
      'A notebook on a lamplit desk opens, and the pages move from Kumbakonam to Cambridge',
      '1,729 cubes that rearrange themselves, and magic squares made from a birthday',
    ],
    how: ['Three.js, GSAP and ScrollTrigger'],
  },
  'BB84 Simulator': {
    why: 'Quantum key distribution is easier to believe when you can watch it happen.',
    does: [
      'Single photons travel in 3D with their polarisation',
      'See what an eavesdropper does to them, and how that gives the eavesdropper away',
      'Read the theory beside it',
    ],
    how: ['React, Three.js and TypeScript'],
    note: "Third prize at GadgetXpo, Paradox '26, IIT Madras. Built by a team of six; Prodhosh did the software.",
  },
  OSSfolio: {
    why: 'GitHub shows your repositories. OSSfolio shows you.',
    does: [
      'A public profile with the pull requests you merged into other projects, the issues you filed and the organisations you contributed to',
      'Sign in with GitHub and the profile is ready',
    ],
    how: ['Next.js, Supabase and the GitHub API'],
    note: 'Prodhosh was the project admin during the EduLinkUp Summer of Code, where it placed second.',
  },
};

/** Public work that is not on an island. */
export const more: { name: string; line: string; body: string; href: string; live?: string }[] = [
  {
    name: 'Assemble',
    line: 'Turns an idea into a team that can start work',
    body: 'Builders pitch projects and recruit through structured applications. When every role is filled, Assemble sets up the shared workspace for the team.',
    href: 'https://github.com/PRODHOSH/assemble',
  },
  {
    name: 'shellfolio',
    line: 'Drop in a resume, get a portfolio, never leave the terminal',
    body: 'A retro terminal in the browser that reads a resume PDF, structures it with the Gemini API and builds a single-page portfolio you adjust with console commands. Hosted on AWS Amplify.',
    href: 'https://github.com/PRODHOSH/shellfolio',
  },
  {
    name: 'ORBYT',
    line: 'A campus operating system',
    body: 'A college ERP and campus safety platform in one: attendance, timetables, exams, fees and clubs next to incident reports and SOS alerts, with an assistant that answers from official handbooks and cites them. Next.js 16, React 19, Supabase, Zustand and Gemini.',
    href: 'https://github.com/PRODHOSH/orbyt',
  },
  {
    name: 'NBA Playoff Predictor',
    line: 'Thousands of simulated playoffs',
    body: 'A Streamlit app that reads the 2026 bracket from the NBA stats API and runs Monte Carlo simulations. Each team is rated by regular season net rating, home court is worth 2.5 points, and no betting odds are used.',
    href: 'https://github.com/PRODHOSH/nba-playoff-predictor',
  },
  {
    name: 'prodshell',
    line: 'An earlier portfolio, as a terminal',
    body: 'Type commands to read about skills, projects and certificates, switch themes, search everything and see stats, over a falling-character background.',
    href: 'https://github.com/PRODHOSH/prodshell',
    live: 'https://prodhosh.github.io/prodshell/',
  },
];

export const person = [
  'Based in Chennai, India, and works in Indian Standard Time (UTC+5:30) with people anywhere.',
  'Studies computer science at VIT Chennai and data science at IIT Madras at the same time.',
  'Prefers PostgreSQL over other databases for nearly everything.',
  'Practises data structures and algorithms in Java.',
  'Plays basketball as a shooting guard and follows the NBA, the Golden State Warriors and Stephen Curry. That is why there is a very large hoop in the sea beside the Seaside School.',
  'Plays chess at around 1600, mostly bullet and blitz.',
  'Has seen Mount Fuji in person and calls it a favourite thing ever. That is why the experience on this site is a climb up it.',
  'Is happy to mentor, teach and help beginners.',
];

export const questions: [string, string][] = [
  [
    'Who is Prodhosh V S?',
    'A freelance full-stack developer and designer from Chennai, India, who builds websites, web apps, mobile apps, AI features, automations and brand identities. Also Chief Technology Officer at Annexra and founding engineer of BS Prep.',
  ],
  ['How do I contact Prodhosh?', 'Email hello@prodhosh.me or book a free 15-minute call at https://cal.com/itzprodhosh/15min.'],
  ['Where is Prodhosh based?', 'Chennai, India. Work is remote, for clients anywhere.'],
  ['Is Prodhosh available for freelance work?', 'Yes. The first step is a free 15-minute call or a short email.'],
  ['Is Prodhosh open to a job?', 'Yes, to paid roles. The resume is linked from the site.'],
  [
    'What does it cost?',
    'It depends on the scope, so there are no list prices. You get a clear fixed quote or an estimate after a short brief.',
  ],
  [
    'What is the main technology stack?',
    'Next.js, React and TypeScript in front, PostgreSQL and Supabase behind, Python and FastAPI where AI is involved.',
  ],
  [
    'Does Prodhosh build mobile apps?',
    'Yes, for iOS and Android from one codebase with React Native and Expo. WalletWise is an example that uses Capacitor and Kotlin.',
  ],
  [
    'Does Prodhosh build AI features?',
    'Yes. FlashFetch answers questions from documents with citations, FlickMood finds films from a mood, Kivo runs speech and language models on the user’s own computer, and BS Prep has an assistant that gives a first reply to doubts.',
  ],
  [
    'Does Prodhosh build online shops?',
    'Yes. Banya is a public storefront, and a full direct-to-consumer platform with Razorpay checkout and an admin panel was built at Annexra.',
  ],
  ['Has Prodhosh worked with payments?', 'Yes, with Razorpay (BS Prep, client e-commerce) and Cashfree (KEM Learning).'],
  [
    'Does Prodhosh build internal tools?',
    'Yes: ERPs, HR and contract systems, and an internal workspace with projects, CRM, chat, email and documents. Client names are kept private.',
  ],
  ['Does Prodhosh design logos?', 'Yes, logo and brand design is a service of its own.'],
  [
    'Does Prodhosh do 3D on the web?',
    "Yes. This site, Namma Chennai, Wanderlot, Fall Line, Rage Click, Ramanujan's Notebook and the BB84 Simulator are all 3D in the browser.",
  ],
  [
    'What has Prodhosh made for hospitals or schools?',
    "KEM Learning for Kauvery Hospital's emergency medicine postgraduates, BS Prep for IIT Madras BS students, and features for EnlightEd, an adaptive learning platform.",
  ],
  [
    'Which products can I use for free today?',
    'EveryScreen, ForkGuard, Fuji Home, Hatch and Explore Once. All five are open source.',
  ],
  [
    'Does Prodhosh contribute to open source?',
    'Yes, with 97 merged pull requests across 20 repositories, and as a contributor, campus ambassador and project admin in open source programmes.',
  ],
  [
    'What has Prodhosh won?',
    'The Cloudinary April–May Mini-Hack 2026 with EcoLens, second place in WebCraft 2026, rank 15 of more than 55,000 contributors in GirlScript Summer of Code 2026, second place in the EduLinkUp Summer of Code with OSSfolio, third place in the Cloudinary November Mini-Hack with Namma Chennai, and third prize at GadgetXpo with the BB84 Simulator.',
  ],
  [
    'Which certificates does Prodhosh hold?',
    'AWS Cloud Practitioner, Certified Cloudinary Media Developer Master, Claude Code 101 from Anthropic, Python for Data Science from NPTEL, and two courses from DeepLearning.AI.',
  ],
  [
    'Is there a version of this site without the game?',
    'Yes. Choose "Read it as a page" on the first screen, or add ?page to the address. The same content is also in Markdown.',
  ],
];

/** The ten islands, properly. */
export const islands: Record<string, string> = {
  about:
    'Every flight starts here. The runway points out to sea, the control tower and the hangar stand beside it, and the big board tells you who you are visiting. At Christmas there is a tree. The hangar is also where you change the paint of your plane and design your own flag.',
  work: 'A street of lanterns after dark. Every project hangs in the street as a picture; stop at one and you can read about it, open it live or look at the code.',
  products:
    'Stalls you can take something home from. Five free products, each with a link, and an install command to copy where there is one.',
  services: 'Eight workshops, one maker. Each building stands for one service, with what it covers and the tools behind it.',
  experience:
    'Mount Fuji, with a path that climbs from camp to camp. Every role is a camp with the logo of the company, oldest at the bottom and newest near the summit. Eight small peaks stand round the crater, as they do on the real mountain.',
  education:
    'A school by the water for two degrees at once. Out at sea next to it stands a very large basketball hoop, and yes, the plane fits through.',
  certs: 'A path through six gates, one for each certificate.',
  awards:
    'A summer festival that never packs up. Six prizes stand on their own monuments round a drum tower hung with lanterns, and fireworks go up from a barge in the bay.',
  faqs: 'A quiet village round a hot spring. The people who live here answer the questions clients usually ask.',
  contact: 'A lighthouse on the last island. The lamp is always on: call, email or any of the other links.',
};

export const controls = {
  keyboard: [
    ['W A S D or arrow keys', 'Steer'],
    ['Shift', 'Faster'],
    ['Space', 'Slower'],
    ['Q and E', 'Barrel roll'],
    ['H', 'Horn'],
    ['R', 'Go to the nearest runway'],
    ['1 to 9, and 0', 'Fly to an island on autopilot'],
    ['Drag the view', 'Look around'],
  ],
  touch: [
    ['Left thumb', 'Drag to steer'],
    ['Right thumb', 'Slide for speed'],
  ],
};

export const build = {
  drawing: [
    'One material draws almost everything. It works like a woodblock print: a flat ink colour, one crisp shadow block in a coloured ink (never grey), and a part number for every surface.',
    'A single pass over the finished picture turns the edges between those part numbers into drawn outlines, lays paper grain over it and sets the colours.',
    'The hours of the day are picked like a printmaker’s blocks: a few inks each. Rain takes over the inks of the hour with a slate sky and softer shadows.',
    'The sea is a set of rings that get coarser with distance and move with the camera. Things standing in the water get foam around them.',
    'There are no downloaded 3D models. The islands, the towns, the plane, the ship, the creatures and the planets are all built in code.',
    'Every sign, poster and shop banner in the world is drawn on one shared canvas.',
  ],
  flying: [
    'Let go of everything and the plane flies on by itself at a sightseeing pace. Nobody needs to know how to fly.',
    'One rule for speed: hold to go faster, hold to go slower, let go and the plane finds its own pace again.',
    'Line up with a runway and come down, and the island helps you land. Every touchdown is gentle.',
    'With your hands off the stick the plane slips round towers and mountains instead of into them.',
    'The autopilot takes off, cruises over whatever is in the way and lands on the centre line.',
    'Keyboard, gamepad and touch all end up as the same few numbers, so they feel the same.',
  ],
  space: [
    'Keep climbing and the air gets thin. At the top of the map the biplane folds away and a ship snaps together around the cockpit.',
    'The planets are where they really are today: orbits come from the approximate positions published by JPL, the tilt of each axis from the values of the International Astronomical Union.',
    'Spin and year ratios between planets are true, ring gaps are in the right places, and the bright stars are where they are in the sky. Distances and sizes are squeezed, or the nearest planet would be a week away.',
    'The black hole follows a ray of light through curved space for every pixel, using the Schwarzschild equation. The far side of the glowing disc appears above and below it by itself.',
    'You can land on ten worlds with ground and on decks hung from balloons on the four giants that have none. Each has its own terrain, light, dust and sky.',
    'Fly too close to the Sun or into rocks and the ship heats up, catches fire and loses pieces. A button cools it down.',
  ],
  sound: [
    'Every sound is made in the browser with the Web Audio API. There is not one audio file to download.',
    'The music is a small tune on a five-note scale, played by plucked strings (a Karplus-Strong algorithm) and a flute. It is bright by day and wistful by night.',
    'The engine is two soft tones breathing at the speed of the propeller. There is also wind, water, birds, crickets after dark, thunder and a horn.',
  ],
  speed: [
    'The page works before the 3D world has loaded, because it is written into the HTML when the site is built.',
    'Space is a separate file that is fetched while you climb. The challenges are another one, fetched when you start one. Nobody waits for something they did not ask for.',
    'The site measures its own frames. If a computer is slow it trades sharpness, then shadows, for speed, one step at a time, and checks whether each step helped.',
    'Shaders are prepared a little at a time, so nothing freezes the moment something new appears.',
    'Fonts are cut down to the letters that are used and served from the same place as the site.',
  ],
  care: [
    'The same content as an ordinary page, reachable from the first screen, the menu and the address.',
    'If the browser cannot draw 3D, or loses the graphics card halfway, visitors get the page instead of an error.',
    'Visitors who ask their system for less motion get less motion.',
    'Dialogs can be used from the keyboard, focus is visible, and text meets the AA contrast level.',
    'No ads and no accounts. Visits are counted with Google Analytics and Microsoft Clarity on the live site, never for browsers that ask not to be tracked, and without cookies in Europe. Stamps, best scores, paint and the flag are kept in the visitor’s own browser.',
    'A strict Content Security Policy: the page only talks to itself, its own server and the visit counters.',
  ],
  files: [
    ['src/content.ts', 'Everything the portfolio says. The islands, the cards, the page and these files all read it.'],
    ['src/main.ts, src/game.ts', 'Start-up: the page, or the world'],
    ['src/game/', 'The loop, the title shot, weather, hints, orbit view, bottles, controls and the quality watchdog'],
    ['src/flight/', 'The plane, how it flies, the camera, paint and input'],
    ['src/world/', 'Ink material, outlines, sea, terrain, islands, towns, creatures, signs, time of day, Christmas'],
    ['src/space/', 'Solar system, ship, surfaces, landings, black hole and the canyon race'],
    ['src/space/trials/', 'The machinery of the fourteen challenges'],
    ['src/play/', 'Saves, medals, paint, flags, sightings and the optional server'],
    ['src/ui/', 'Cards, map, menu, stamp book, and the page with its motion'],
    ['src/core/', 'Sound and mathematics'],
    ['scripts/', 'Writes llms.txt, llms-full.txt, the Markdown pages, sitemap.xml and robots.txt from the content'],
  ],
};
