import {
  about,
  awards,
  certs,
  education,
  experience,
  faq,
  me,
  process,
  products,
  projects,
  services,
  skills,
  stats,
} from '../content';
import type { Award, Story } from '../content';
import type { IslandId } from '../world/islands';
import { isSeason } from './season';
import { BADGES } from './badges';

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const printUrl = (name: string) => `prints/${slug(name)}.webp`;
export const thumbUrl = (name: string) => `prints/${slug(name)}-s.webp`;
/** Plain words instead of dots and dashes. */
export const tidy = (s: string) =>
  s
    .replace(/ · /g, ', ')
    .replace(/ — Now/g, ' to now')
    .replace(/ — /g, ' to ')
    .replace(/Mini-Hack/g, 'Mini-\u2060Hack');
const esc = (s: string) => tidy(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const logoUrl = (l: string) => `logos/${/\.svg$/.test(l) ? l : l.replace(/\.\w+$/, '.webp')}`;
const ext = (href: string, label: string, cls = 'btn') =>
  `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${label}<span class="sr"> (opens in a new tab)</span></a>`;
const tags = (t: string[]) => `<ul class="tags" aria-label="Tools">${t.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const ASKS: [string, string][] = [
  ['A website', 'a website'],
  ['A web app', 'a web app'],
  ['A mobile app', 'a mobile app'],
  ['AI features', 'AI features'],
  ['A logo', 'a logo'],
  ['Something else', 'something built'],
];
export type Page = { title: string; kicker?: string; html: string; thumb?: string };
export type Section = { kind: string; pages: Page[]; all?: string };

const role = (r: (typeof experience)[0]['roles'][0]) =>
  `<li class="role"><img src="${logoUrl(r.logo)}" alt="" width="40" height="40" loading="lazy"><div><h3>${esc(r.title)}</h3><p class="meta">${esc(r.org)}, ${esc(r.when)}</p><p>${esc(r.body)}</p></div></li>`;
/** The mountain on every role card: the whole climb at a glance, and each camp is a button. */
const climb = (at: number) => {
  const R = experience[0].roles,
    n = R.length,
    X = (j: number) => 50 + (j % 2 ? 1 : -1) * (31 - j * 3.7),
    Y = (j: number) => 84 - j * 11.4;
  return `<nav class="climb" aria-label="Roles, from the first at the foot to the newest near the top"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="m" d="M0 100C22 88 34 44 44 5l3 3 3-4 3 4 3-3C66 44 78 88 100 100Z"/><path class="s" d="M44 5l3 3 3-4 3 4 3-3c2 8 4 15 6.500 22l-4-3-3 6-4-5-4 6-3-6-4 3C40 20 42 13 44 5Z"/><path class="t" d="M50 100L${R.map((_, j) => `${X(j)} ${Y(j)}`).join('L')}"/></svg>${R.map(
    (r, i) => {
      const j = n - 1 - i;
      return `<button type="button" data-page="${i}" style="left:${X(j)}%;top:${Y(j)}%"${i === at ? ' aria-current="true"' : ''} aria-label="${esc(r.title)} at ${esc(r.org)}"><img src="${logoUrl(r.logo)}" alt="" width="30" height="30"></button>`;
    },
  ).join('')}</nav>`;
};
/** The picture of Prodhosh beside the plane. It gets a hat at Christmas, like everybody else. */
export const pilotUrl = () => (isSeason() ? 'pilot-xmas.webp' : 'pilot.webp');
export const nowList = () =>
  `<dl class="bits">${about.now.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const madeFor = (name?: string) => projects.find((p) => p.name === name);
/** A rosette in the colour of the medal, with the place in the middle. */
export const rosette = (a: Award) =>
  `<svg class="rosette ${a.medal}" viewBox="0 0 96 120" aria-hidden="true"><path class="tail" d="M30 74 18 114l16-7 10 13 10-38ZM66 74l12 40-16-7-10 13-10-38Z"/><path class="edge" d="${Array.from(
    { length: 32 },
    (_, i) => {
      const r = i % 2 ? 40 : 46,
        t = (i / 32) * Math.PI * 2;
      return `${i ? 'L' : 'M'}${(48 + Math.sin(t) * r).toFixed(1)} ${(48 - Math.cos(t) * r).toFixed(1)}`;
    },
  ).join(
    '',
  )}Z"/><circle class="face" cx="48" cy="48" r="32"/><text x="48" y="${a.short.length > 3 ? 55 : 57}" font-size="${a.short.length > 3 ? 20 : 24}">${a.short}</text></svg>`;
/** The short facts of an award, only the ones there are. */
export const awardFacts = (a: Award) =>
  `<dl class="bits">${(
    [
      ['Up against', a.field],
      ['Took home', a.prize],
    ] as const
  )
    .filter((x) => x[1])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v!)}</dd></div>`)
    .join('')}</dl>`;
const screens = (s: Story) =>
  (s.screens ?? [])
    .map(
      ([f, alt]) =>
        `<img class="shot" src="screens/${f}.webp" alt="${esc(alt)}" width="960" height="600" loading="lazy" decoding="async">`,
    )
    .join('');
/** A case study in three short answers. */
export const storyHtml = (s: Story) =>
  `<dl class="story">${(
    [
      ['The problem', s.problem],
      ['What we did', s.work],
      ['The result', s.result],
    ] as const
  )
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
    .join('')}</dl>`;
export const SECTIONS: Record<IslandId, Section> = {
  about: {
    kind: 'pass',
    pages: [
      {
        title: 'Prodhosh V S',
        kicker: 'Freelance developer and designer',
        html: `<img class="art wide" src="${pilotUrl()}" alt="Clay figure of Prodhosh with curly hair and a striped shirt, waving beside a small red plane" width="1440" height="960"><p class="lead">${esc(about.lead)}</p><p>${esc(about.body)}</p><p>${esc(about.hire)}</p>${nowList()}<p>${esc(about.end)}</p><dl class="stats">${stats.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${s.value.toLocaleString('en-IN')}${s.suffix}</dd></div>`).join('')}</dl><div class="row">${ext(me.resume, 'Open my resume')}${ext(me.call, 'Book a 15-minute call', 'btn quiet')}</div>`,
      },
      {
        title: 'What I build with',
        kicker: 'Skills',
        html: `<div class="board" role="list" aria-label="Skills">${skills.map((s, i) => `<span role="listitem" class="flap" style="--i:${i}" data-t="${esc(s)}">${esc(s)}</span>`).join('')}</div>`,
      },
    ],
  },
  work: {
    kind: 'print',
    all: 'See all',
    pages: projects.map((p) => ({
      title: p.name,
      kicker: p.cat,
      thumb: thumbUrl(p.name),
      html: `<img class="art" src="${printUrl(p.name)}" alt="${esc(p.name)} on a laptop beside its logo" width="1600" height="1280">${p.story ? storyHtml(p.story) + screens(p.story) : `<p>${esc(p.desc)}</p>`}${tags(p.stack)}<div class="row">${p.live ? ext(p.live, 'Visit the site') : ''}${p.story ? ext(p.story.full, 'Full case study', p.live ? 'btn quiet' : 'btn') : ''}${p.code ? ext(p.code, 'Read the code', p.live ? 'btn quiet' : 'btn') : ''}${p.soon ? `<p class="soon">${esc(p.soon)}</p>` : ''}</div><p class="want">Want something like this? <a href="${me.call}" target="_blank" rel="noopener">Call me<span class="sr"> (opens in a new tab)</span></a></p>`,
    })),
  },
  products: {
    kind: 'stall',
    pages: products.map((p) => ({
      title: p.name,
      kicker: p.kind,
      thumb: thumbUrl(p.name),
      html: `<img class="art" src="${printUrl(p.name)}" alt="${esc(p.name)} on a laptop beside its logo" width="1600" height="1280"><p class="lead">${esc(p.line)}</p>${'cmd' in p && p.cmd ? `<button class="cmd" type="button" data-copy="${esc(p.cmd)}"><code>${esc(p.cmd)}</code><span>Copy</span></button>` : ''}<div class="row">${ext(p.href, `Get ${esc(p.name)}`)}</div>`,
    })),
  },
  services: {
    kind: 'talk',
    pages: services.map((s, i) => ({
      title: s.title,
      kicker: `Workshop ${i + 1}`,
      html: `<p class="say">${esc(s.body)}</p>${tags(s.tags)}<details><summary>How a project runs</summary><ol class="steps">${process.map((q) => `<li><h3>${esc(q.title)}</h3><p>${esc(q.body)}</p></li>`).join('')}</ol></details><div class="row">${ext(me.call, 'Book a 15-minute call')}<button class="btn quiet" type="button" data-go="contact">Fly to contact</button></div>`,
    })),
  },
  experience: {
    kind: 'camp',
    pages: [
      ...experience[0].roles.map((r, i, a) => ({
        title: r.title,
        kicker: `Camp ${a.length - i} of ${a.length}`,
        html: `<div class="org big"><img src="${logoUrl(r.logo)}" alt="" width="88" height="88"><p><b>${esc(r.org)}</b><span class="meta">${esc(r.when)}</span><span class="meta">${esc(r.where)}</span></p></div><p>${esc(r.body)}</p>${climb(i)}`,
      })),
      ...experience
        .slice(1)
        .map((g) => ({ title: g.label, kicker: 'Base village', html: `<ul class="roles">${g.roles.map(role).join('')}</ul>` })),
    ],
  },
  education: {
    kind: 'book',
    pages: education.map((e, i) => ({
      title: e.school,
      kicker: `Degree ${i + 1} of ${education.length}`,
      html: `<div class="org"><img src="${logoUrl(e.logo)}" alt="" width="64" height="64"><p><b>${esc(e.deg)}</b><br><span class="meta">${esc(e.when)}</span></p></div><p>I'm doing both degrees side by side.</p>`,
    })),
  },
  certs: {
    kind: 'ema',
    pages: certs.map((c, i) => ({
      title: c.title,
      kicker: `Gate ${i + 1} of ${certs.length}`,
      html: `<div class="org"><img src="${logoUrl(c.logo)}" alt="" width="64" height="64"><p><b>${esc(c.org)}</b><br><span class="meta">Earned ${esc(c.when)}</span></p></div>`,
    })),
  },
  awards: {
    kind: 'prize',
    pages: awards.map((a) => {
      const p = madeFor(a.project);
      return {
        title: tidy(a.event),
        kicker: `${a.rank}, ${a.when}`,
        html: `<div class="prize">${rosette(a)}${p ? `<img src="${printUrl(p.name)}" alt="${esc(p.name)} on a laptop beside its logo" width="1600" height="1280">` : `<p><b>${esc(a.rank)}</b><span>${esc(a.host)}</span></p>`}</div><p>${esc(a.body)}</p>${awardFacts(a)}${p ? `<div class="row">${p.live ? ext(p.live, `Open ${esc(p.name)}`) : ''}${p.code ? ext(p.code, 'Read the code', p.live ? 'btn quiet' : 'btn') : ''}</div>` : ''}`,
      };
    }),
  },
  faqs: {
    kind: 'talk',
    pages: faq.map((f, i) => ({
      title: f.q,
      kicker: `Question ${i + 1}`,
      html: `<p class="say">${esc(f.a)}</p><div class="row">${i === 5 ? ext(me.resume, 'Open my resume') : ext(me.call, 'Book a 15-minute call')}<a class="btn quiet" href="mailto:${me.email}">Email me</a></div>`,
    })),
  },
  contact: {
    kind: 'post',
    pages: [
      {
        title: 'Want something built?',
        kicker: "I'm freelance. Call me.",
        html: `<a class="btn call" href="${me.call}" target="_blank" rel="noopener">Book a free 15-minute call<span class="sr"> (opens in a new tab)</span></a><div class="write"><a class="mail" href="mailto:${me.email}">${me.email}</a><button class="btn quiet" type="button" data-copy="${me.email}"><span>Copy</span></button></div><h3>What do you need?</h3><p class="meta">Pick one and your email starts itself.</p><ul class="asks">${ASKS.map(([l, w]) => `<li><a href="mailto:${me.email}?subject=${encodeURIComponent(`I need ${w}`)}&amp;body=${encodeURIComponent(`Hi Prodhosh,\n\nI need ${w}.\n\nWhat it should do:\nWho it is for:\nWhen I need it:\nRough budget:\n`)}">${l}</a></li>`).join('')}</ul><h3>Or find me here</h3><ul class="badges">${BADGES.filter(
          (b) => b.id !== 'email' && b.id !== 'call',
        )
          .map(
            (b) =>
              `<li><a class="badge" href="${b.href}" target="_blank" rel="noopener" style="--c:${b.bg}"><i><svg viewBox="0 0 24 24" aria-hidden="true"${b.stroke ? '' : ' class="f"'}><path d="${b.d}"/></svg></i><span>${b.label}</span><span class="sr"> (opens in a new tab)</span></a></li>`,
          )
          .join('')}</ul>`,
      },
    ],
  },
};
