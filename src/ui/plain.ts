import { smallPrint } from '../legal';
import {
  about,
  awards,
  certs,
  education,
  experience,
  faq,
  me,
  products,
  projects,
  services,
  skills,
  stats,
  type Story,
} from '../content';
import { BADGES } from './badges';
import { logoUrl, printUrl, rosette, storyHtml, thumbUrl, tidy } from './sections';
/** The whole portfolio as an ordinary page: for clients in a hurry, search engines, screen readers and old phones. Baked into
    index.html at build time, so it reads fine with no script at all. page.ts only adds the movement. */
const e = (s: string) => tidy(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const out = (h: string) => (/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ''),
  a = (h: string, t: string, c = '') => `<a href="${h}"${c && ` class="${c}"`}${out(h)}>${t}</a>`;
const sec = (id: string, t: string, b: string, lead = '') =>
  `<section id="p-${id}" class="p-${id}"><div class="w"><h2>${t}</h2>${lead && `<p class="lead">${lead}</p>`}${b}</div></section>`;
const NAV: [string, string][] = [
  ['work', 'Work'],
  ['products', 'Products'],
  ['services', 'Services'],
  ['experience', 'Experience'],
  ['awards', 'Awards'],
  ['about', 'About'],
];
const STEPS: [string, string][] = [
  ['Tell me the idea', 'Book a free 15-minute call, or email me a short brief. Rough is fine.'],
  ['Get a plan and a quote', 'I reply with questions, then a clear scope and price you can say yes or no to.'],
  ['Watch it take shape', 'I design and build together, so what you approve is what you get.'],
  ['Go live', 'I put it online, set it up for search and hand you the keys.'],
];
/** The big ones, each with the two colours its picture is lit with, so the panel and the picture are one surface.
    Then the colour of the words, and how much to dim a picture that is too bright for white words. */
const FRONT: Record<string, [top: string, bottom: string, words?: string, light?: number]> = {
  'KEM Learning': ['#801741', '#a72158'],
  Banya: ['#a67c10', '#dba51a', '#1d1503'],
  'BS Prep': ['#17374b', '#214b63'],
  'Orange Half': ['#993e0c', '#c55417', '#fff', 0.88],
  Wanderlot: ['#0c5676', '#117199'],
  'Namma Chennai': ['#12554c', '#1b7166'],
};
/** Where each camp sits on the mountain picture, newest role at the top. */
const CAMPS: [x: number, y: number][] = [
  [45.6, 15.2],
  [54.8, 21.7],
  [44.8, 32.1],
  [55.6, 35.8],
  [43.9, 45.6],
  [56.6, 50],
  [42.8, 60],
];
const links = (p: { name: string; live?: string; code?: string; story?: Story }) => {
  const l = [
    p.story && a(p.story.full, `Full case study<span class="sr"> of ${e(p.name)}</span>`),
    p.live && a(p.live, `Visit site<span class="sr"> for ${e(p.name)}</span>`),
    p.code && a(p.code, `Source code<span class="sr"> for ${e(p.name)}</span>`),
  ].filter(Boolean);
  return l.length ? `<p class="go">${l.join('')}</p>` : '';
};
const panel = (p: (typeof projects)[0]) => {
  const [x, y, z, f] = FRONT[p.name],
    s = p.story;
  return `<li class="panel${s ? ' told' : ''}" style="--a:${x};--b:${y}${z ? `;--c:${z}` : ''}${f ? `;--f:brightness(${f})` : ''}"><div><h3>${e(p.name)}</h3><p class="meta">${e(p.cat)}</p>${s ? storyHtml(s) : `<p>${e(p.desc)}</p><p class="with">Made with ${p.stack.map(e).join(', ')}</p>`}${links(p)}</div><img src="${printUrl(p.name)}" alt="${e(p.name)} on a laptop beside its logo" width="1600" height="1280" loading="lazy" decoding="async"></li>`;
};
const row = (p: (typeof projects)[0]) =>
  `<li data-print="${printUrl(p.name)}"><img src="${thumbUrl(p.name)}" alt="" width="768" height="768" loading="lazy" decoding="async"><h4>${e(p.name)}</h4><p class="meta">${e(p.cat)}${p.soon ? `, ${e(p.soon.toLowerCase())}` : ''}</p><p>${e(p.desc)}</p>${links(p)}</li>`;
/** One prize: the rosette hangs from the lantern string, the story is under it. */
const prize = (x: (typeof awards)[0]) => {
  const p = projects.find((q) => q.name === x.project),
    small = [x.when, x.field, x.prize]
      .filter(Boolean)
      .map((s) => e(s!))
      .join('<br>');
  return `<li><i class="hang">${rosette(x)}</i><h3>${e(x.rank)}</h3><p class="ev">${e(x.event)}</p><p class="meta">${small}</p><p>${e(x.body)}</p>${p ? links(p) : ''}</li>`;
};
const logo = (l: string) => `<img src="${logoUrl(l)}" alt="" width="56" height="56" loading="lazy" decoding="async">`;
const plane = (id: string) => `<i class="plane" data-plane="${id}" aria-hidden="true"><b></b></i>`;

/** Filled in when the site is built, see vite.config.ts. */
const SITE = '%SITE%';
/** What search engines read: who this is, what is on offer, the work, and the questions with their answers. */
const facts = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': `${SITE}#person`,
      name: me.name,
      alternateName: [me.handle, 'Prodhosh'],
      url: SITE,
      image: `${SITE}pilot.webp`,
      email: `mailto:${me.email}`,
      jobTitle: 'Freelance full-stack developer and designer',
      description: about.lead,
      address: { '@type': 'PostalAddress', addressLocality: 'Chennai', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
      alumniOf: education.map((x) => ({ '@type': 'CollegeOrUniversity', name: x.school })),
      worksFor: { '@type': 'Organization', name: 'Annexra', url: 'https://annexra.in' },
      hasCredential: certs.map((c) => ({
        '@type': 'EducationalOccupationalCredential',
        name: c.title,
        recognizedBy: { '@type': 'Organization', name: tidy(c.org) },
      })),
      award: awards.map((x) => `${x.rank}, ${x.event}`),
      knowsAbout: skills,
      sameAs: me.socials.map((s) => s.href),
    },
    {
      '@type': 'ProfessionalService',
      '@id': `${SITE}#service`,
      name: `${me.name}, freelance development and design`,
      url: SITE,
      image: `${SITE}og.jpg`,
      email: me.email,
      address: { '@type': 'PostalAddress', addressLocality: 'Chennai', addressCountry: 'IN' },
      founder: { '@id': `${SITE}#person` },
      areaServed: 'Worldwide',
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Services',
        itemListElement: services.map((s) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: s.title, description: s.body },
        })),
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}#website`,
      url: SITE,
      name: me.name,
      inLanguage: 'en',
      publisher: { '@id': `${SITE}#person` },
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE}#work`,
      name: 'Selected work',
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'CreativeWork',
          name: p.name,
          description: p.desc,
          image: `${SITE}${printUrl(p.name)}`,
          ...(p.live && { url: p.live }),
          creator: { '@id': `${SITE}#person` },
        },
      })),
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE}#faq`,
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ],
});

/** The row of links on the title screen: straight to the people who only came for one of these. */
const FIRST = ['github', 'linkedin', 'x', 'email', 'resume', 'call'];
export const titleLinks = () =>
  `<ul class="t-links" aria-label="Find me elsewhere">${FIRST.map((id) => BADGES.find((b) => b.id === id)!)
    .map(
      (b) =>
        `<li><a href="${b.href}"${b.id === 'email' ? '' : ' target="_blank" rel="noopener"'} style="--c:${b.bg}"><i><svg viewBox="0 0 24 24" aria-hidden="true"${b.stroke ? '' : ' class="f"'}><path d="${b.d}"/></svg></i><span>${b.id === 'call' ? 'Book a call' : b.label}</span></a></li>`,
    )
    .join('')}</ul>`;

/** The sea, the mountain and the wave behind the first words of a page. */
const scene = () =>
  `<picture><source media="(max-aspect-ratio:4/5)" srcset="page/sea-tall.webp" width="1200" height="2200"><source media="(max-width:1100px)" srcset="page/sea-m.webp" width="1440" height="860"><img class="sea" src="page/sea.webp" alt="A snow-capped mountain across a calm blue sea, drawn like a woodblock print" width="2400" height="1433" fetchpriority="low" loading="lazy" decoding="async"></picture><img class="wave" src="page/wave.webp" alt="" width="1200" height="437" loading="lazy" decoding="async">${plane('hero')}`;
/** What stands at an address that does not exist. */
export const lostHtml = () =>
  `<header class="hero lost">${scene()}<div class="w"><h1>Nothing here but sea</h1><p class="lead">There is no island at this address. The other ten are where they always were.</p><p class="cta">${a('/', 'Fly the islands', 'btn')}${a('/?page', 'Read the page', 'btn quiet')}</p></div></header>`;

export function plainHtml() {
  const [jobs, ...rest] = experience,
    front = Object.keys(FRONT).map((n) => projects.find((p) => p.name === n)!),
    more = projects.filter((p) => !(p.name in FRONT));
  return `<a class="skip" href="#p-work">Skip to the work</a>
<div class="bar"><div class="w"><a class="who" href="#p-top">${e(me.name)}</a><nav aria-label="Sections">${NAV.map(([i, t]) => a(`#p-${i}`, t)).join('')}</nav><details class="jump"><summary>Menu</summary><div>${NAV.map(([i, t]) => a(`#p-${i}`, t)).join('')}<button type="button" data-play>Fly the islands</button></div></details><button type="button" data-play class="btn quiet">Fly the islands</button><a class="btn" href="#p-contact">Hire me</a></div></div>
<header id="p-top" class="hero">${scene()}<div class="w"><h1>Prodhosh builds websites, apps and software</h1><p class="lead">I'm a freelance full-stack developer and designer in Chennai. Bring me the idea and I'll design it, build it and put it online.</p><p class="cta">${a(me.call, 'Book a free 15-minute call', 'btn')}${a('#p-work', 'See the work', 'btn quiet')}</p></div><svg class="foam" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V30Q40 21 80 31Q136 21 192 37Q224 16 256 24Q312 4 368 31Q400 13 432 29Q496 17 560 33Q600 13 640 25Q680 4 720 22Q768 11 816 30Q856 18 896 31Q944 7 992 24Q1040 8 1088 34Q1128 16 1168 27Q1224 18 1280 30Q1360 22 1440 31V60Z"/></svg></header>
<section class="p-intro"><div class="w"><p class="iam">${e(about.lead)}</p><dl>${stats.map((s) => `<div><dt>${e(s.label)}</dt><dd data-count="${s.value}" data-after="${s.suffix}">${s.value}${s.suffix}</dd></div>`).join('')}</dl></div></section>
<section id="p-work" class="p-work"><div class="w"><h2>Selected work</h2><p class="lead">A hospital, an online shop and a repair studio, told from problem to result. Then a platform with 500+ daily users, and two worlds built for fun.</p></div><ul class="deck">${front.map(panel).join('')}</ul><div class="w"><h3 class="sub">And ${more.length} more</h3><ul class="index">${more.map(row).join('')}</ul></div></section>
${sec('products', 'Made to be used', `<ul class="tools">${products.map((p) => `<li>${a(p.href, `<span class="pic"><img src="${thumbUrl(p.name)}" alt="" width="768" height="768" loading="lazy" decoding="async"></span><h3>${e(p.name)}</h3>`)}<p class="meta">${e(p.kind)}</p><p>${e(p.line)}</p>${p.cmd ? `<button type="button" class="cmd" data-clip="${e(p.cmd)}"><code>${e(p.cmd)}</code><span>Copy</span></button>` : ''}</li>`).join('')}</ul>`, 'Free tools anyone can install today.')}
${sec('services', 'What I can build for you', `<ul class="svc">${services.map((s) => `<li><h3>${e(s.title)}</h3><p>${e(s.body)}</p></li>`).join('')}</ul><h3 class="sub">How it goes</h3><div class="route"><svg viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true"><path class="dash" d="M-60 150C40 150 60 60 150 60S330 150 450 130 620 40 750 60 930 150 1050 110 1180 20 1290 -20"/></svg>${plane('route')}<ol>${STEPS.map(([t, b]) => `<li><h4>${t}</h4><p>${b}</p></li>`).join('')}</ol></div>`)}
<section id="p-experience" class="p-experience"><div class="w"><div class="peak"><h2>The climb so far</h2><div class="hill"><img src="page/mountain.webp" alt="" width="1400" height="718" loading="lazy" decoding="async">${jobs.roles.map((r, i) => `<a href="#job-${i}" style="left:${CAMPS[i][0]}%;top:${CAMPS[i][1]}%" aria-label="${e(r.title)} at ${e(r.org)}">${logo(r.logo)}</a>`).join('')}${plane('hill')}</div></div><ol class="jobs">${jobs.roles.map((r, i) => `<li id="job-${i}">${logo(r.logo)}<h3>${e(r.title)}</h3><p class="meta">${e(r.org)}, ${e(r.when)}</p><p>${e(r.body)}</p></li>`).join('')}</ol></div></section>
<section class="p-rest"><div class="w"><div class="side">${rest.map((g) => `<div><h3 class="sub">${e(g.label)}</h3><ul>${g.roles.map((r) => `<li>${logo(r.logo)}<div><h4>${e(r.title)}</h4><p class="meta">${e(r.org)}<br>${e(r.when)}</p></div></li>`).join('')}</ul></div>`).join('')}</div></div></section>
${sec('awards', 'Things that won', `<ul class="wins">${awards.map(prize).join('')}</ul>`, 'Hackathons and open-source programs, 2026.')}
${sec('about', 'Who you would be working with', `<div class="me"><span class="pic"><img src="pilot.webp" data-xmas="pilot-xmas.webp" alt="Clay figure of Prodhosh with curly hair and a striped shirt, waving beside a small red plane" width="1440" height="960" loading="lazy" decoding="async"></span><div><p class="lead">${e(about.body)}</p><p>${e(about.hire)}</p><p class="go">${a(me.resume, 'Read my resume')}${a(me.socials[0].href, 'See my GitHub')}</p></div></div><dl class="facts">${about.now.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="bye">${e(about.end)}</p><div class="two"><div><h3 class="sub">Studying</h3><ul>${education.map((x) => `<li>${logo(x.logo)}<div><h4>${e(x.school)}</h4><p class="meta">${e(x.deg)}<br>${e(x.when)}</p></div></li>`).join('')}</ul></div><div><h3 class="sub">Certified in</h3><ul class="cols">${certs.map((c) => `<li>${logo(c.logo)}<div><h4>${e(c.title)}</h4><p class="meta">${e(c.org)}, ${e(c.when)}</p></div></li>`).join('')}</ul></div></div>`)}
<section class="p-skills"><div class="w"><h2>What I build with</h2><ul class="flaps">${skills.map((s) => `<li>${e(s)}</li>`).join('')}</ul></div></section>
${sec('faqs', 'Good questions', `<div class="faq">${faq.map((f, i) => `<details${i ? '' : ' open'}><summary>${e(f.q)}</summary><p>${e(f.a)}</p></details>`).join('')}</div>`)}
<section id="p-contact" class="p-contact">${plane('call')}<div class="w"><h2>Want something built? Call me.</h2><p class="lead">The first 15 minutes are free. Tell me what you need and I'll tell you how I'd build it.</p><p class="cta">${a(me.call, 'Book a free 15-minute call', 'btn quiet')}${a(`mailto:${me.email}`, me.email, 'mail')}</p><ul class="reach">${BADGES.filter(
    (b) => b.id !== 'call' && b.id !== 'email',
  )
    .map(
      (b) =>
        `<li><a href="${b.href}"${out(b.href)}><svg viewBox="0 0 24 24" aria-hidden="true"${b.stroke ? '' : ' class="solid"'}><path d="${b.d}"/></svg>${b.label}</a></li>`,
    )
    .join('')}</ul></div></section>
<footer><div class="w"><p>${e(me.name)}, ${e(me.location)}</p>${smallPrint()}<button type="button" data-play class="btn quiet">Fly the islands instead</button></div></footer><script type="application/ld+json">${JSON.stringify(facts()).replace(/</g, '\\u003c')}</script>`;
}
