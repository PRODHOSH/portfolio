# Projects

> Prodhosh V S: all 28 projects, with why, what, how and links.

28 projects for clients, communities and fun.

| Project | What it is | Group | Live |
| --- | --- | --- | --- |
| KEM Learning | LMS for a hospital | Web apps | https://kauveryemergencymedicine.com |
| Banya | E-commerce website | Websites | https://banyaindia.com |
| BS Prep | Learning platform | Web apps | https://bsprep.in |
| Orange Half | Repair studio website | Websites | Launching soon |
| Wanderlot | 3D board game | 3D & games | https://wanderlot.prodhosh3.workers.dev/ |
| Namma Chennai | 3D city experience | 3D & games | https://chennai-diorama.pages.dev |
| Annexra | Web agency | Websites | https://annexra.in |
| Fall Line | Snowboard game | 3D & games | https://fall-line-83w.pages.dev |
| Sunlights | Branding studio website | Websites | https://sun-light-nine.vercel.app |
| WalletWise | Personal finance app | Web apps | Not public |
| BS Prep Ambassador | Ambassador portal | Web apps | https://ambassador.bsprep.in |
| Red Radiance | Salon website | Websites | https://redradiance.prodhosh3.workers.dev |
| FlashFetch | AI SaaS | AI | http://flashfetch.vercel.app |
| Ramanujan's Notebook | 3D story | 3D & games | https://ramanujan-notebook.pages.dev/ |
| Kivo | Desktop AI assistant | Software | https://kivo.prodhosh.me |
| EcoLens | AI platform | AI | http://ecolens-cloudinary.vercel.app |
| OSSfolio | Open-source profile | Open source | Not public |
| GSSoC Tracker | Contributor tool | Open source | https://gssoc-tracker.vercel.app |
| Quarry UI | Component library | Open source | https://quarry-ui.vercel.app |
| Rage Click | Comedy game | 3D & games | https://rage-click.pages.dev |
| BB84 Simulator | Quantum cryptography | 3D & games | https://bb84-simulation.vercel.app/ |
| OSS Connect | Open source | Open source | https://oss-website-navy.vercel.app |
| Vector | Task OS | Software | https://vector.prodhosh.me |
| Relay | Productivity | Software | https://relay.prodhosh.me |
| FlickMood | Semantic search | AI | https://flickmood.netlify.app |
| Nallamala House | Community platform | Websites | https://nallamala.iitmbs.org |
| CodeCrafters | Community website | Websites | http://codecrafters.iitmbs.org |
| Mathematics Club | Club website | Websites | http://mathematicsclubvitc.vercel.app |

## KEM Learning

Learning platform for Kauvery Hospital's emergency medicine PGs: courses, question banks, timed mock tests, written papers and verifiable certificates.

|  |  |
| --- | --- |
| Kind | LMS for a hospital |
| Group | Web apps |
| Stack | Next.js 16, Supabase, Cashfree, Resend |
| Live | https://kauveryemergencymedicine.com |
| Source code | Private or belongs to the client |
| Case study | https://annexra.in/work/kem-learning/ |

### Why it exists

Kauvery Hospital's emergency medicine postgraduates needed one place to study, practise and be tested.

### What it does

- Courses for emergency medicine postgraduates
- Question banks and timed mock tests
- Written papers
- Certificates that can be verified

### How it is built

- Next.js 16 and Supabase
- Cashfree for payments
- Resend for email

## Banya

Storefront website for Banya India with a bold product-first design, shop, community and newsletter.

|  |  |
| --- | --- |
| Kind | E-commerce website |
| Group | Websites |
| Stack | Web design, Frontend, E-commerce |
| Live | https://banyaindia.com |
| Source code | Private or belongs to the client |
| Case study | https://annexra.in/work/banya/ |

### Why it exists

Banya India sells products online and wanted a storefront with a bold, product-first look.

### What it does

- Product-first storefront design
- Shop, community and newsletter sections

### How it is built

- Web design and frontend for an e-commerce site

## BS Prep

Learning platform for the IIT Madras BS community: auth, enrollment, payments and live sessions, with 500+ daily active users. I'm the founding engineer.

|  |  |
| --- | --- |
| Kind | Learning platform |
| Group | Web apps |
| Stack | Next.js, Supabase, TypeScript |
| Live | https://bsprep.in |
| Source code | https://github.com/PRODHOSH/bs-prep |

### Why it exists

Most people who start the IIT Madras BS programme have no clear idea how to prepare for the Qualifier exam, and almost nothing exists for it in Tamil. BS Prep fills that gap: one account and one dashboard instead of five browser tabs.

### What it does

- Courses: Tamil video lectures for Qualifier and Foundation subjects, bundles, and completion certificates
- Live classes: weekly sessions per subject with recordings, scheduled through Google Calendar
- Doubts: ask in public or in private; mentors answer, and an AI assistant gives a first reply
- Compiler: Python, Java, C and C++ in the browser, with a multi-file editor and share links, no sign-in needed
- GPA tools: course grade calculator, semester GPA, and a predictor for the exam score you need
- Notes: community notes for Foundation, Diploma and Degree subjects, with download counts, stars and a contributor leaderboard
- Quiz prep: mock, quick and custom tests from past papers, plus timed mock programming exams, in a full-screen exam player
- Three dashboards (student, mentor, admin) on one design system with a dark theme
- Admin inbox for announcements and campaigns with one-click unsubscribe

### How it is built

- Next.js 16 with the App Router, React 19 and TypeScript; pages and API routes live in one app on Vercel
- Tailwind CSS v4, Radix UI, shadcn/ui, Framer Motion and Recharts for the interface
- Supabase Auth and PostgreSQL with row level security; Google sign-in
- Razorpay payments: the order is created on the server and the signature is checked before anyone is enrolled, with a webhook for people who close the tab after paying
- Pyodide runs Python in WebAssembly in the browser; CodeMirror 6 is the editor
- Cloudflare Turnstile, rate limiting and security headers guard the private routes
- Resend for email, a Google Calendar service account for scheduling, OpenRouter for first-pass doubt replies, Zod and React Hook Form for forms

### Good to know

BS Prep is an independent student project. It is not an official IIT Madras product. Prodhosh is the founding engineer.

## Orange Half

Site for a laptop repair and sales studio in Salem: pick what's wrong, book a bench slot, per-page share cards and a fully static build.

|  |  |
| --- | --- |
| Kind | Repair studio website |
| Group | Websites |
| Stack | Next.js 16, Motion, Cloudflare |
| Live | Launching soon |
| Source code | Private or belongs to the client |
| Case study | https://annexra.in/work/orange-half/ |

### Why it exists

A laptop repair and sales studio in Salem needed a site where a customer can say what is wrong and book a slot, instead of a page with only a phone number on it.

### What it does

- Pick what is wrong with the laptop and book a bench slot
- A share card for every page
- A fully static build

### How it is built

- Next.js 16, Motion for the animation, hosted on Cloudflare

### Status

Launching soon, so there is no public link yet.

## Wanderlot

Buy the world, bankrupt your friends. A property trading game for 2 to 6 players with 22 cities, auctions and trades, in 3D or 2D, on one screen or online with a link.

|  |  |
| --- | --- |
| Kind | 3D board game |
| Group | 3D & games |
| Stack | Three.js, JavaScript, Cloudflare Workers |
| Live | https://wanderlot.prodhosh3.workers.dev/ |
| Source code | https://github.com/PRODHOSH/wanderlot |

### Why it exists

Board games need everybody in one room. This one needs a link.

### What it does

- Two to six players buy cities around the world, build hotels, bid in auctions and trade
- Play in 3D or 2D, on one screen or in online rooms joined with a link
- Ten odd characters, and bots for the empty seats

### How it is built

- Three.js in plain JavaScript, with the online rooms on Cloudflare Workers
- The dice are a real physics simulation while the server picks the numbers

## Namma Chennai

Two kilometres of old Chennai in 3D, built from OpenStreetMap: walk into a temple, switch festivals, draw a kolam and send it as a postcard.

|  |  |
| --- | --- |
| Kind | 3D city experience |
| Group | 3D & games |
| Stack | Three.js, OpenStreetMap, Cloudinary |
| Live | https://chennai-diorama.pages.dev |
| Source code | https://github.com/PRODHOSH/chennai-diorama |

### Why it exists

A city map tells you where things are. It does not tell you what happens on the threshold of a house at five in the morning, or what a temple gate looks like at dusk. This does.

### What it does

- About two kilometres of old Chennai around Chennai Central: Park Town, George Town, Periamet and Chintadripet
- Switch between an ordinary morning, a Margazhi dawn, Thai Pongal and a Deepavali night
- Walk into a Murugan temple: the flagstaff, the peacock, the pillared hall and the sanctum tower
- Draw a kolam and send it as a postcard
- Landmark stories with real Wikimedia photographs, credited with author and licence
- Monsoon weather with glossy roads and lightning
- Visitors can add their own photo, video and audio memories

### How it is built

- Three.js draws the whole city: a custom building shader, instanced trees and traffic, bloom, tilt-shift and a screen-space rain pass, with no downloaded 3D models
- OpenStreetMap data: 2,449 buildings, 795 roads, railways, the Cooum river and metro tunnels, preprocessed into a JSON file of about 450 KB
- GSAP for camera flights, festival changes and lightning timing
- Cloudinary delivers every image, upload and postcard
- Web Audio for the city hum, temple bells, train horns, rain and thunder
- Plain JavaScript modules built with Vite: no framework and no backend

### Good to know

Third place in the Cloudinary November Mini-Hack, 'Celebrate Where You're From'.

## Annexra

Full company website for Annexra. UI/UX, frontend, backend integration, responsive design and SEO, owned end to end.

|  |  |
| --- | --- |
| Kind | Web agency |
| Group | Websites |
| Stack | Next.js, Tailwind, SEO |
| Live | https://annexra.in |
| Source code | Private or belongs to the client |

### Why it exists

Annexra is a web agency. Its own site has to do the selling, so design, build and search all had to be handled by one person who cares about all three.

### What it does

- Presents the agency, its services and its work on a fully responsive company website
- Backend integration for the parts of the site that talk to a server
- Search engine optimisation as part of the build

### How it is built

- Next.js for the site, Tailwind for styling
- UI/UX, frontend, backend integration, responsive design and SEO were owned end to end

### Good to know

Prodhosh joined Annexra as a Software Engineer in August 2026 and was promoted to Chief Technology Officer in October 2026.

## Fall Line

Your GitHub year is a mountain. Type a username and ride down a slope shaped by that contribution graph, land tricks, take photos and share the run.

|  |  |
| --- | --- |
| Kind | Snowboard game |
| Group | 3D & games |
| Stack | Three.js, GitHub data, Cloudflare |
| Live | https://fall-line-83w.pages.dev |
| Source code | Private or belongs to the client |

### Why it exists

A contribution graph is a row of green squares. Here it is a mountain you can ride down.

### What it does

- Type a GitHub username and get a slope shaped by that year of contributions
- Land tricks, take photos and share the run

### How it is built

- Three.js with GitHub data, hosted on Cloudflare

### Good to know

The site is public. The source code is private.

## Sunlights

Website for a branding, printing and digital marketing studio in Salem, running since 2012: fifteen services, a portfolio of real work and project enquiries.

|  |  |
| --- | --- |
| Kind | Branding studio website |
| Group | Websites |
| Stack | Next.js, Web design, SEO |
| Live | https://sun-light-nine.vercel.app |
| Source code | Private or belongs to the client |

### Why it exists

A branding, printing and digital marketing studio in Salem has been running since 2012 and needed a site that shows real work.

### What it does

- Fifteen services explained
- A portfolio of real work
- Project enquiries

### How it is built

- Next.js, web design and SEO, hosted on Vercel

## WalletWise

Money app for hostel students: one safe-to-spend number each morning, budgets on your allowance cycle and entries read from bank SMS.

|  |  |
| --- | --- |
| Kind | Personal finance app |
| Group | Web apps |
| Stack | React, Capacitor, Prisma, Offline-first |
| Live | Not public |
| Source code | https://github.com/PRODHOSH/WalletWise |

### Why it exists

Hostel students live on a fixed allowance. The money does not vanish in big purchases, it goes in small daily spends nobody writes down. Most finance apps are built for salaried adults and start their month on the 1st, even though an allowance rarely does.

### What it does

- One number each morning: what is safe to spend today, which is the budget left divided by the days until the next allowance
- A budget cycle that starts on the day the allowance lands
- Logging in about ten seconds, with categories made for hostel life: mess, canteen, laundry, recharge, printouts, travel home
- On Android, entries that log themselves by reading bank SMS on the phone
- A review list for anything unclear or possibly duplicated: nothing is saved on a guess and nothing is silently dropped
- Alerts at 50, 80 and 100 percent of a category limit, and savings goals with a daily amount
- Works offline and syncs afterwards; installs as an app; CSV export

### How it is built

- React, with a Capacitor Android app and a small Kotlin plugin for SMS
- Raw SMS text never leaves the phone: only the amount, merchant, last four digits and reference are sent, and the API has no field for a message body
- Every record gets its id on the device, so sending twice can never create a second copy; offline changes wait in IndexedDB
- Prisma for the database, Docker Compose on AWS Lightsail, and a worker for budget alerts

### Good to know

Built by Team G of the Microsoft Innovations Club, VIT Chennai.

## BS Prep Ambassador

The student ambassador portal for BS Prep, automating onboarding and tracking for campus ambassadors.

|  |  |
| --- | --- |
| Kind | Ambassador portal |
| Group | Web apps |
| Stack | Next.js, Supabase, Automation |
| Live | https://ambassador.bsprep.in |
| Source code | Private or belongs to the client |

### Why it exists

BS Prep has campus ambassadors, and running that in spreadsheets does not last.

### What it does

- Automates onboarding of student ambassadors
- Tracks what each ambassador has done

### How it is built

- Next.js and Supabase, sharing the stack of the main BS Prep platform

## Red Radiance

Website for a ladies beauty salon in Keelkattalai, Chennai: services, offers, bridal looks and one-tap booking on WhatsApp.

|  |  |
| --- | --- |
| Kind | Salon website |
| Group | Websites |
| Stack | Web design, Frontend, Cloudflare |
| Live | https://redradiance.prodhosh3.workers.dev |
| Source code | Private or belongs to the client |

### Why it exists

A ladies beauty salon in Keelkattalai, Chennai needed its services and offers online, with a booking step its customers already know how to use.

### What it does

- Services, offers and bridal looks
- One-tap booking on WhatsApp

### How it is built

- Web design and frontend, hosted on Cloudflare Workers

## FlashFetch

RAG document Q&A. Upload PDFs, ask in plain language, get answers grounded with source citations.

|  |  |
| --- | --- |
| Kind | AI SaaS |
| Group | AI |
| Stack | Next.js, FastAPI, FAISS, Groq LLaMA 3 |
| Live | http://flashfetch.vercel.app |
| Source code | https://github.com/PRODHOSH/rag-document-qa-bot |

### Why it exists

Reading a long document to find one answer is slow, and a chatbot that makes the answer up is worse. FlashFetch only answers from your own documents and shows where it looked.

### What it does

- Upload PDF, TXT or Markdown files and ask questions in plain language
- Every answer shows the exact file name, page, chunk and quoted passage
- A High, Medium or Low confidence rating based on cosine similarity (High from 0.75, Medium from 0.45)
- Ask in Tamil, Hindi, Telugu, French or Arabic: the language is detected and answered in kind
- Voice input through the Web Speech API
- One-click public read-only links to a session
- Full-text search across past sessions
- A Chrome extension that chats with Google Drive PDFs
- An admin dashboard with queries, users, confidence breakdown and top documents

### How it is built

- Documents are split into chunks of about 500 tokens and embedded with sentence-transformers
- FAISS finds the most similar chunks and Groq LLaMA 3 writes the answer from them
- Next.js in front, FastAPI behind

### Good to know

Built for the hackathon Synthetix 4.0 at VIT Chennai.

## Ramanujan's Notebook

The life of Srinivasa Ramanujan told by a notebook on a lamplit desk. Scroll from Kumbakonam to Cambridge, past 1,729 cubes that rearrange themselves.

|  |  |
| --- | --- |
| Kind | 3D story |
| Group | 3D & games |
| Stack | Three.js, GSAP, ScrollTrigger |
| Live | https://ramanujan-notebook.pages.dev/ |
| Source code | https://github.com/PRODHOSH/ramanujan-notebook |

### Why it exists

It takes the place of a slide deck at a mathematics event.

### What it does

- A notebook on a lamplit desk opens, and the pages move from Kumbakonam to Cambridge
- 1,729 cubes that rearrange themselves, and magic squares made from a birthday

### How it is built

- Three.js, GSAP and ScrollTrigger

## Kivo

Privacy-first desktop voice assistant that automates OS workflows with local LLMs and Whisper.net.

|  |  |
| --- | --- |
| Kind | Desktop AI assistant |
| Group | Software |
| Stack | Whisper.net, Local LLM, Desktop |
| Live | https://kivo.prodhosh.me |
| Source code | https://github.com/PRODHOSH/kivo |

### Why it exists

Tell your computer simply. Kivo automates the boring parts of using a computer by voice, without sending your voice to anybody.

### What it does

- Speak, and Kivo works out what you want done on the computer
- Understands natural language and drives the operating system directly
- An overlay that only appears when it is needed
- Runs entirely on your own machine: recordings never leave it

### How it is built

- C# and .NET WPF for the desktop client
- Whisper.net for transcription and a local GGUF language model for intent
- Next.js and React for the landing page

## EcoLens

Scans a website or a GitHub repo for heavy images and video, makes them lighter with Cloudinary and reports the bandwidth and carbon it saved. Winner of the Cloudinary April–May Mini-Hack.

|  |  |
| --- | --- |
| Kind | AI platform |
| Group | AI |
| Stack | Next.js, TypeScript, Cloudinary |
| Live | http://ecolens-cloudinary.vercel.app |
| Source code | https://github.com/PRODHOSH/ecolens-cloudinary |

### Why it exists

Plenty of beautiful websites are weighed down by images nobody optimised. It costs visitors time and it costs energy. EcoLens makes the fix effortless.

### What it does

- Finds every image and video on a public URL or in a GitHub repository
- Compares each original with its optimised version
- Estimates the CO2 saved by lighter media
- Four ways to apply the fix: a script tag, a pull request opened for you, prompts for AI coding tools, or a command line tool
- The command line tool scans HTML, JSX, TSX, JS and TS files and rewrites image links (npm package: ecolens)
- PDF eco reports

### How it is built

- Next.js with the App Router and TypeScript
- Cloudinary for the media
- Supabase for sign-in, pdf-lib for reports

### Good to know

Winner of the Cloudinary April–May Mini-Hack 2026.

## OSSfolio

GitHub shows your repositories, OSSfolio shows you: a public profile of the pull requests you merged, the issues you filed and the projects you helped. I was its project admin.

|  |  |
| --- | --- |
| Kind | Open-source profile |
| Group | Open source |
| Stack | Next.js, Supabase, GitHub API |
| Live | Not public |
| Source code | https://github.com/PRODHOSH/ossfolio |

### Why it exists

GitHub shows your repositories. OSSfolio shows you.

### What it does

- A public profile with the pull requests you merged into other projects, the issues you filed and the organisations you contributed to
- Sign in with GitHub and the profile is ready

### How it is built

- Next.js, Supabase and the GitHub API

### Good to know

Prodhosh was the project admin during the EduLinkUp Summer of Code, where it placed second.

## GSSoC Tracker

A fast personal tracker for GSSoC contributors and mentors: PRs, labels and scores using the official formulas. 3,000+ users and 150,000+ contribution events.

|  |  |
| --- | --- |
| Kind | Contributor tool |
| Group | Open source |
| Stack | Next.js 15, TypeScript, Recharts |
| Live | https://gssoc-tracker.vercel.app |
| Source code | Private or belongs to the client |

### Why it exists

The official GirlScript Summer of Code leaderboard has to process tens of thousands of contributors. One contributor just wants a fast view of their own pull requests and why they scored what they scored.

### What it does

- Enter a GitHub username, as a contributor or as a mentor, and see every relevant merged pull request with its labels
- Scores follow the official formula: 50 plus difficulty times a quality multiplier, plus a bonus for the type of work
- Only officially registered GSSoC projects are counted, so the number agrees with the official one
- A pull request checker: paste a link and see whether it counts, and if not, why
- A mentor view for reviewed and approved pull requests

### How it is built

- Next.js 15 with the App Router, server components and edge caching
- TypeScript, with Recharts for the charts

### Good to know

Used by more than 3,000 people, with more than 150,000 contribution events. Not affiliated with GirlScript Summer of Code or the GirlScript Foundation.

## Quarry UI

Free React components and full app templates with real motion. Copy one into your project with a single command.

|  |  |
| --- | --- |
| Kind | Component library |
| Group | Open source |
| Stack | React, Next.js, Motion |
| Live | https://quarry-ui.vercel.app |
| Source code | https://github.com/PRODHOSH/quarry-ui |

### Why it exists

Component libraries often stop at the button. Quarry has whole sections and whole apps, with real motion, and once you copy one it is your code.

### What it does

- Sections and elements: footers, pricing, testimonials, navbars, galleries, video, forms and more
- Templates for whole apps: AI chat, file manager, learning platform and Abyss
- Live canvas backgrounds: starfield, square grid, topographic lines, dot globe and two ASCII scenes
- Loaders, and DESIGN.md briefs for 78 well known brands to hand to an AI tool
- Install with one shadcn command, or copy a prompt for an AI coding tool

### How it is built

- React, Next.js and Motion on shadcn tokens, so components take on your colours and dark mode
- One file per component, readable from top to bottom

## Rage Click

A Christmas card that does not want to be opened. Eight rooms where ordinary parts of the internet have gone slightly wrong, made for Hack Club VIT Chennai.

|  |  |
| --- | --- |
| Kind | Comedy game |
| Group | 3D & games |
| Stack | Three.js, GSAP, Rapier physics |
| Live | https://rage-click.pages.dev |
| Source code | https://github.com/PRODHOSH/rage-click |

### Why it exists

Made for a Hack Club VIT Chennai challenge to build the most irritating Christmas greeting possible.

### What it does

- One button, and eight rooms where ordinary parts of the internet have gone slightly wrong
- An ending, for those who get there

### How it is built

- Three.js, GSAP and Rapier physics, with live Web Audio sound

## BB84 Simulator

Watch single photons carry a secret key, and see what an eavesdropper does to them. Built by a team of six at VIT Chennai, I did the software. Third prize at GadgetXpo, IIT Madras.

|  |  |
| --- | --- |
| Kind | Quantum cryptography |
| Group | 3D & games |
| Stack | React, Three.js, TypeScript |
| Live | https://bb84-simulation.vercel.app/ |
| Source code | https://github.com/PRODHOSH/bb84_simulation |

### Why it exists

Quantum key distribution is easier to believe when you can watch it happen.

### What it does

- Single photons travel in 3D with their polarisation
- See what an eavesdropper does to them, and how that gives the eavesdropper away
- Read the theory beside it

### How it is built

- React, Three.js and TypeScript

### Good to know

Third prize at GadgetXpo, Paradox '26, IIT Madras. Built by a team of six; Prodhosh did the software.

## OSS Connect

Website for OSS Connect, a contributor-driven community that takes people in India from their first commit to being confident open-source contributors.

|  |  |
| --- | --- |
| Kind | Open source |
| Group | Open source |
| Stack | Next.js, Supabase, Cloudflare |
| Live | https://oss-website-navy.vercel.app |
| Source code | Private or belongs to the client |

### Why it exists

Starting in open source is mostly hard because nobody shows you the first step. OSS Connect is a contributor-driven community that does.

### What it does

- Explains the community and how to join it
- Takes people in India from a first commit to being confident contributors

### How it is built

- Next.js, Supabase and Cloudflare

## Vector

Kanban-driven task operating system for students, with calendar sync and smart integrations.

|  |  |
| --- | --- |
| Kind | Task OS |
| Group | Software |
| Stack | React, Kanban, Calendar sync |
| Live | https://vector.prodhosh.me |
| Source code | https://github.com/PRODHOSH/vector |

### Why it exists

Task apps for students tend to be either too expensive or an empty canvas that needs an evening of setup. Vector is a free Kanban board that is simple to use, with the useful automations included.

### What it does

- Drag and drop tasks between To do, In progress and Done, with priorities and deadlines
- Google Calendar sync
- Email reminders for tasks due within 24 hours or overdue, and weekly reports
- A command menu on Cmd or Ctrl + K
- Guided tours for new users, dark mode, and an admin dashboard with charts and broadcast email
- Published API documentation

### How it is built

- React with shadcn/ui, Framer Motion and Recharts
- Supabase for auth and data, with Google sign-in
- driver.js for the product tours

## Relay

Local-first document and email engine. Generate LaTeX PDFs and send bulk mail straight from your machine.

|  |  |
| --- | --- |
| Kind | Productivity |
| Group | Software |
| Stack | LaTeX, Node, Local-first |
| Live | https://relay.prodhosh.me |
| Source code | https://github.com/PRODHOSH/relay |

### Why it exists

Certificates, invoices and bulk mail usually mean uploading private lists to a cloud service. Relay does it from your own machine: CSV data and SMTP credentials never leave the drive.

### What it does

- Puts CSV data into LaTeX templates to make certificates, invoices and contracts as PDF
- Sends bulk mail through your own AWS SES, Resend or local mail server
- Audience lists from CSV with variables detected automatically
- A template studio for HTML, Markdown and LaTeX with a Monaco editor
- 256-bit AES encryption for generated PDFs
- A background worker, so the dashboard keeps working during a large send

### How it is built

- Next.js 15 with React 19 and Tailwind CSS
- PostgreSQL with Prisma
- Express with pdflatex in Docker as a separate PDF service
- A Node.js worker for sending, NextAuth.js for sessions

## FlickMood

Describe your mood in plain words; vector embeddings find the movie to match.

|  |  |
| --- | --- |
| Kind | Semantic search |
| Group | AI |
| Stack | Embeddings, Next.js, Vector DB |
| Live | https://flickmood.netlify.app |
| Source code | https://github.com/PRODHOSH/ai-movie-recommender |

### Why it exists

You rarely know which film you want. You do know how you feel.

### What it does

- Describe a mood in plain words and get films to match
- More than 15,000 films from TMDB
- Favourites and search history
- Sign in with email or Google

### How it is built

- Gemini reads the mood, embeddings find the match
- Supabase for sign-in and data

## Nallamala House

Community platform for Nallamala House, IIT Madras. I led the frontend.

|  |  |
| --- | --- |
| Kind | Community platform |
| Group | Websites |
| Stack | Next.js, Tailwind, Community |
| Live | https://nallamala.iitmbs.org |
| Source code | Private or belongs to the client |

### Why it exists

Nallamala is one of the student houses of the IIT Madras BS degree. Its members are spread everywhere, so the website is where the house meets.

### What it does

- Community platform for the house
- Serves a community of more than 4,500 members

### How it is built

- Next.js and Tailwind. Prodhosh led the frontend and is the website manager.

## CodeCrafters

Official CodeCrafters platform for IITM BS: responsive interfaces, SEO and secure data collection workflows.

|  |  |
| --- | --- |
| Kind | Community website |
| Group | Websites |
| Stack | Next.js, Tailwind, SEO |
| Live | http://codecrafters.iitmbs.org |
| Source code | Private or belongs to the client |

### Why it exists

CodeCrafters is a coding community of the IIT Madras BS degree and needed an official home online.

### What it does

- Official community platform with responsive interfaces
- Secure data collection for sign-ups and events

### How it is built

- Next.js and Tailwind, with SEO

### Good to know

Built while Prodhosh was a council member for WebOps and cybersecurity.

## Mathematics Club

Website for the Mathematics Club at VIT Chennai: events, tutorials, council and team.

|  |  |
| --- | --- |
| Kind | Club website |
| Group | Websites |
| Stack | Web design, Frontend, Vercel |
| Live | http://mathematicsclubvitc.vercel.app |
| Source code | Private or belongs to the client |

### Why it exists

The Mathematics Club at VIT Chennai runs events and tutorials and needed somewhere to put them.

### What it does

- Events and tutorials
- Council and team pages

### How it is built

- Web design and frontend, hosted on Vercel

### Good to know

Independently maintained by the Mathematics Club team.

## Internal systems for clients

Some work is private. These are real engagements with the client names left out.

- ERP: A D2C brand runs orders, production, quality checks and invoices from one workspace.
- HR & contracts: An agency signs contracts, sends offer letters and tracks leave without a spreadsheet.
- Internal OS: A startup keeps projects, CRM, chat, email and documents behind one login.

Modules built across them: Orders, Inventory, Production, Invoices, Attendance, Contracts & e-sign, WhatsApp, Roles, Audit logs, Backups.

[All pages](https://prodhosh.me/llms.txt)
