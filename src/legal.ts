import { me } from './content';
import { GA_ID } from './ids';

/** Privacy and terms, in words people can read. They must match what the site does: see visits.ts, ui/ask.ts, play/net.ts. */
const CHANGED = '25 December 2026';
const mail = `<a href="mailto:${me.email}">${me.email}</a>`;
const out = (href: string, t: string) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
const ul = (...a: string[]) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const table = (head: string[], rows: string[][]) =>
  `<div class="scroll" tabindex="0" role="region" aria-label="${head[0]}"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
type Part = [id: string, title: string, body: string];

const privacy: Part[] = [
  [
    'who',
    'Who is responsible',
    `<p>Me: Prodhosh V S, a freelance developer and designer in Chennai, India. For anything about your data, write to ${mail}. I answer within 30 days.</p>`,
  ],
  [
    'counting',
    'If you say yes to counting',
    `<p>The only reason I may use these two is your consent. Until you give it, neither is loaded. They are separate switches, so you can allow one and not the other.</p>
${table(
  ['Service', 'What it collects', 'What I use it for', 'How long'],
  [
    [
      'Google Analytics',
      'The pages, islands and projects you open, whether you press the call, email or resume links, your kind of device and browser, the site you came from, and roughly where you are',
      'To see which work people look at',
      'Google deletes the details of a visit after 14 months at most',
    ],
    [
      'Microsoft Clarity',
      'Clicks, scrolling and pointer movements, what was on the page, your kind of device and browser, and roughly where you are. I can play it back like a film. What you type into a box is hidden from it',
      'To find what is confusing or broken',
      'Recordings for 30 days, a few of them and the heatmaps for up to 9 months',
    ],
  ],
)}
<p><strong>Microsoft also uses this data itself.</strong> Its terms allow it to improve its own products with what Clarity collects and to build profiles for purposes that include advertising. I ask Clarity not to store anything for ads, but what Microsoft does is up to Microsoft: ${out('https://privacy.microsoft.com/en-us/privacystatement', 'Microsoft Privacy Statement')}.</p>
<p>Google’s advertising features are switched off here. Google explains its side in ${out('https://policies.google.com/technologies/partner-sites', 'How Google uses information from sites or apps that use our services')}.</p>`,
  ],
  [
    'cookies',
    'Cookies and what your browser remembers',
    `${table(
      ['Name', 'Set by', 'What it is for', 'When'],
      [
        ['<code>visits</code>', 'This site', 'Remembers your answer about counting, for 180 days', 'After you answer'],
        [
          '<code>islands</code>',
          'This site',
          'Your stamps, best scores, paint, flag, settings and notes. It stays until you clear it',
          'When you play',
        ],
        [
          `<code>_ga</code>, <code>_ga_${GA_ID.slice(2)}</code>`,
          'Google Analytics',
          'Tell one visitor and one visit from another, for 180 days',
          'Only after a yes',
        ],
        [
          '<code>_clck</code>, <code>_clsk</code>',
          'Microsoft Clarity',
          'Tell visitors apart for up to a year, and join the pages of one visit for a day',
          'Only after a yes',
        ],
        [
          '<code>CLID</code>, <code>MUID</code> and similar',
          'Microsoft, on its own addresses',
          'Recognise a browser across sites that use Microsoft',
          'Only after a yes',
        ],
      ],
    )}
<p>The first two are not cookies. They sit in your browser’s own storage, do what you asked for, and are never used to follow you. If you change a yes into a no, the counting stops and the cookies on this address are deleted. As it stops, Clarity may still send what it had collected up to that moment. I cannot delete the ones Microsoft keeps on its own addresses, but your browser can.</p>
<p>If your browser sends Global Privacy Control or Do Not Track, I take that as a no and do not ask.</p>`,
  ],
  [
    'always',
    'What happens on every visit',
    `<p>The site is hosted by ${out('https://www.cloudflare.com/privacypolicy/', 'Cloudflare')}. Like any host, it needs your IP address to send you the pages, and it keeps short technical logs to stop attacks and find faults. The reason for this is my legitimate interest in a site that works and is safe.</p>
<p>Google Search Console shows me which searches lead here, as totals. It adds nothing to the site and does not tell me who you are.</p>`,
  ],
  [
    'notes',
    'Notes and leaderboards',
    `<p>Your notes and scores normally stay in your browser. When the shared boards are switched on, two things are sent to my server at Cloudflare:</p>
${ul(
  'A note you leave: the words, the name you typed if any, the place and the time. I read it before anybody else can see it.',
  'Your best score, when you sign a leaderboard or open one after a challenge: the score, the name you typed if any, and the time.',
)}
<p>Both carry a scrambled form of a random number from your browser, so that you appear once. To stop floods, your IP address is turned into a code that changes daily and is cleared on a later day. The address itself is not saved in that database. You choose to take part, and notes and scores stay up as long as the boards do, or until you ask me to remove yours. Please don’t put private details in them.</p>
<p>When you start writing a note, Cloudflare Turnstile loads to check that you are a person and not a robot. It looks at things like your IP address, your browser and how it behaves, and may ask for a click. My server only learns whether the check passed. The reason is my legitimate interest in keeping robots out, and Cloudflare explains its side in the ${out('https://www.cloudflare.com/turnstile-privacy-policy/', 'Turnstile Privacy Addendum')}. If you only read notes, it never loads.</p>`,
  ],
  [
    'contact',
    'If you write to me or book a call',
    `<p>I get what you send: your name, your address and your message. I use it to answer you and, if we work together, to do the work and keep the records the law asks for. I delete it when it is no longer needed for that. My mail passes through a forwarding service and a mailbox provider, and calls are booked at ${out('https://cal.com/privacy', 'Cal.com')}, which has its own policy.</p>`,
  ],
  [
    'where',
    'Where your data goes',
    `<p>To the companies named on this page, and to nobody else unless the law requires it. I don’t sell it. Google, Microsoft, Cloudflare and Cal.com may handle it outside your country, including in the United States, under the safeguards in their own policies.</p>`,
  ],
  [
    'rights',
    'Your rights',
    `<p>You can take back a yes at any time, as easily as you gave it, with the button at the top of this page. That does not undo what was counted before.</p>
<p>You can also ask me to show you what I hold about you, correct it, delete it, give you a copy, or stop using it. In India you can name somebody to use these rights for you. Write to ${mail}. For a note or score, tell me the name, the place and roughly when. Neither counting service tells me who a visitor is, so I may not be able to find your visit in them.</p>
<p>If my answer does not settle it, you can complain to the Data Protection Board of India, or to the data protection authority where you live in the EU or the UK.</p>
<p>Would you rather read this in Tamil, Hindi or another Indian language? Ask and I will send it.</p>`,
  ],
  [
    'children',
    'Children',
    `<p>This is a professional portfolio and is not aimed at children. If you are under 18, please say no to counting and don’t leave a note. If a child has sent something, write to me and I will remove it.</p>`,
  ],
  [
    'changes',
    'Changes',
    `<p>If I start doing something new with data, I change this page first, and ask you again if it needs your consent. Older versions are in the ${out('https://github.com/PRODHOSH/portfolio/commits/main/src/legal.ts', 'history on GitHub')}.</p>`,
  ],
];

const terms: Part[] = [
  [
    'agree',
    'Using the site',
    `<p>These are the rules for this website, run by Prodhosh V S in Chennai, India. By using it you agree to them. If you don’t, please don’t use it. How I treat your data is in the <a href="privacy.html">privacy notice</a>.</p>`,
  ],
  [
    'mine',
    'What belongs to whom',
    `<p>The design, the drawings, the islands, the words and the code are mine unless it says otherwise. The code is on GitHub so that people can read it and learn from it. That is not permission to publish this site, or a lightly changed copy, as your own. A screenshot or a short clip with a link back is always fine. For anything more, ask me.</p>
<p>Names, logos and screenshots of clients, employers, events and tools belong to their owners. They are here to show what I worked on, not to suggest that the owners endorse this site. If something of yours should not be here, write to me and I will sort it out. Fonts, libraries and stickers have their own licences, and so do the free products I link to.</p>`,
  ],
  [
    'play',
    'Notes, names and scores',
    `<p>Whatever you write stays yours. By leaving it you let me show it on this site until you ask me to remove it. Keep it kind and legal, and leave out links, adverts and private details, your own or anybody else’s. I read notes first and may refuse or remove any note, name or score.</p>`,
  ],
  [
    'fair',
    'Please don’t',
    ul(
      'Break in, overload the site or get around its limits',
      'Send fake scores or automated messages',
      'Use it for anything illegal, or pretend to be me',
    ),
  ],
  [
    'motion',
    'Fast movement',
    `<p>The islands have fast movement, fireworks and some flashing light. If that can make you unwell, read the ordinary page instead. There is also a Calm camera switch in the menu, and the site follows your system’s reduced motion setting.</p>`,
  ],
  [
    'work',
    'Working with me',
    `<p>Nothing here is a binding offer. If I build something for you, we agree on the scope, price and terms in writing first, and that agreement applies to the work.</p>`,
  ],
  [
    'promises',
    'No guarantees',
    `<p>The site is free and comes as it is. I try to keep it correct and online, but I can’t promise that it always will be. Links lead to sites I don’t control.</p>
<p>As far as the law allows, I am not responsible for losses that come from using this site or not being able to. Nothing here takes away rights that the law says you cannot give up, or limits responsibility that the law does not let me limit.</p>`,
  ],
  [
    'law',
    'Law',
    `<p>The law of India applies, and the courts in Chennai decide. If you are a consumer somewhere else, you keep the protection and the courts that your own law gives you.</p>`,
  ],
  [
    'end',
    'Changes and contact',
    `<p>I may change these terms. The date at the top shows when I last did, and the new ones apply from then. Questions go to ${mail}.</p>`,
  ],
];

const page = (h1: string, lead: string, parts: Part[], extra = '') =>
  `<div class="bar"><div class="w"><a class="who" href="./?page">${me.name}</a><nav aria-label="Legal"><a href="privacy.html"${h1 === 'Privacy' ? ' aria-current="page"' : ''}>Privacy</a><a href="terms.html"${h1 === 'Terms' ? ' aria-current="page"' : ''}>Terms</a></nav><a class="btn quiet" href="./">Fly the islands</a></div></div>
<article class="w legal"><header><h1>${h1}</h1><p class="lead">${lead}</p><p class="meta">Last changed ${CHANGED}</p>${extra}</header>
<nav class="toc" aria-label="On this page"><ol>${parts.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></nav>
<div class="parts">${parts.map(([id, t, b]) => `<section id="${id}"><h2>${t}</h2>${b}</section>`).join('')}</div></article>
<footer><div class="w"><p>${me.name}, ${me.location}</p>${smallPrint()}</div></footer>`;

export const smallPrint = (blank = false) => {
  const t = blank ? ' target="_blank" rel="noopener"' : '';
  return `<p class="small-print"><a href="privacy.html"${t}>Privacy</a><a href="terms.html"${t}>Terms</a><button type="button" data-choices>Privacy choices</button></p>`;
};
export const privacyHtml = () =>
  page(
    'Privacy',
    'You can see everything here without being counted. If you say yes, Google Analytics and Microsoft Clarity show me how the site is used. There are no accounts and no ads, and you can change your mind whenever you like.',
    privacy,
    '<div class="now"><p id="now" role="status">Nothing is counted unless you say yes.</p><button type="button" class="btn" data-choices>Change my choices</button></div>',
  );
export const termsHtml = () =>
  page('Terms', 'Look around, fly around, and please don’t break anything. The rest is the careful version of that.', terms);
