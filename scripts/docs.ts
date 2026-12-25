import {
  about,
  awards,
  certs,
  education,
  experience,
  faq,
  me,
  process as steps,
  products,
  projects,
  services,
  skills,
  stats,
  systems,
} from '../src/content';
import { PAINTS } from '../src/play/paint';
import { SECRETS } from '../src/play/sightings';
import { TRIALS, show } from '../src/play/trials';
import { BODIES } from '../src/space/data';
import { ISLANDS } from '../src/world/islands';
import { build, controls, deep, islands, more, person, questions, type Deep } from './notes';

/** Writes the site out as Markdown, following https://llmstxt.org, plus the sitemap and robots.txt. */
export function docs(site: string): Record<string, string> {
  const abs = (p: string) => new URL(p, site).href,
    // the dashes and dots used on screen read better as words
    say = (s: string) => s.replace(/ — /g, ' to ').replace(/ · /g, ', '),
    ul = (a: readonly string[]) => a.map((s) => `- ${s}`).join('\n'),
    table = (head: string[], rows: readonly (readonly string[])[]) =>
      [head, head.map(() => '---'), ...rows].map((r) => `| ${r.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`).join('\n'),
    join = (...a: (string | false | undefined)[]) => a.filter(Boolean).join('\n\n'),
    jobs = experience.find((g) => g.id === 'work')!.roles,
    slug = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9 -]/g, '')
        .trim()
        .replace(/ +/g, '-');

  const depth = (d: Deep | undefined, h: string) =>
    d &&
    join(
      d.why && `${h} Why it exists\n\n${d.why}`,
      d.does && `${h} What it does\n\n${ul(d.does)}`,
      d.how && `${h} How it is built\n\n${ul(d.how)}`,
      d.note && `${h} Good to know\n\n${d.note}`,
      d.status && `${h} Status\n\n${d.status}`,
    );
  const project = (p: (typeof projects)[number], h: string) =>
    join(
      `${h} ${p.name}`,
      p.desc,
      table(
        ['', ''],
        [
          ['Kind', p.cat],
          ['Group', p.group],
          ['Stack', p.stack.join(', ')],
          ['Live', p.live ?? p.soon ?? 'Not public'],
          ['Source code', p.code ?? 'Private or belongs to the client'],
          ...(p.story ? [['Case study', p.story.full]] : []),
        ],
      ),
      depth(deep[p.name], `${h}#`),
    );
  const product = (p: (typeof products)[number], h: string) =>
    join(
      `${h} ${p.name}`,
      p.line,
      table(
        ['', ''],
        [['Kind', say(p.kind)], ['Link', p.href], ...(p.cmd ? [['Install or run', `\`${p.cmd}\``]] : []), ['Price', 'Free']],
      ),
      depth(deep[p.name], `${h}#`),
    );
  const role = (r: (typeof jobs)[number], h: string) =>
    join(
      `${h} ${say(r.title)}, ${say(r.org)}`,
      table(
        ['', ''],
        [
          ['When', say(r.when)],
          ['Where', r.where],
        ],
      ),
      r.body,
    );
  /** Projects that go with a service, by what they are and what they are made with. */
  const proof: Record<string, string[]> = {
    '01': ['Annexra', 'Banya', 'Sunlights', 'Red Radiance', 'Orange Half', 'Namma Chennai', 'Fall Line', "Ramanujan's Notebook"],
    '02': ['BS Prep', 'KEM Learning', 'BS Prep Ambassador', 'Wanderlot', 'Vector'],
    '03': ['WalletWise'],
    '04': ['Kivo', 'Relay'],
    '05': ['FlashFetch', 'FlickMood', 'EcoLens', 'Kivo'],
    '07': ['Relay', 'BS Prep Ambassador', 'Annexra', 'CodeCrafters'],
    '08': ['WalletWise', 'Red Radiance', 'Orange Half'],
  };

  const S = {
    contact: (h: string) =>
      join(
        'The quickest way is a free 15-minute call. Email works just as well.',
        table(
          ['Where', 'Link'],
          [
            ['Book a free 15-minute call', me.call],
            ['Email', me.email],
            ...me.socials.map((s) => [s.label, s.href]),
            ['Resume (PDF)', abs(me.resume)],
            ['Studio website', 'https://prodhosh.me'],
          ],
        ),
        `${h} What to put in a first message\n\n${ul(['What you want made, in a sentence or two', 'Who it is for', 'When you need it', 'Links to anything you like, or to what exists already'])}`,
      ),
    about: (h: string) =>
      join(
        about.lead,
        about.body,
        about.hire,
        ul(about.now.map(([k, v]) => `${k}: ${v.replace(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g, '[$2]($1)')}`)),
        table(
          ['Fact', 'Value'],
          [
            ['Name', me.name],
            ['Work', 'Freelance full-stack developer and designer'],
            ['Current roles', 'Chief Technology Officer at Annexra; founding engineer at BS Prep; Cloudinary Creator'],
            ['Location', me.location],
            ['Studying', education.map((e) => `${e.deg} at ${e.school}`).join('; ')],
            ['Handle', me.handle],
          ],
        ),
        `${h} In numbers\n\n${ul(stats.map((s) => `${s.value}${s.suffix} ${s.label[0].toLowerCase() + s.label.slice(1)}. ${s.note}.`))}`,
        `${h} Awards\n\n${table(
          ['Award', 'Event', 'When', 'For', 'Prize'],
          awards.map((a) => [a.rank, a.event, a.when, a.project ?? 'Competition entry', a.prize ?? '']),
        )}`,
        `${h} The person\n\n${ul(person)}`,
        `${h} Skills\n\n${skills.join(', ')}.`,
      ),
    projects: (h: string) =>
      join(
        `${projects.length} projects for clients, communities and fun.`,
        table(
          ['Project', 'What it is', 'Group', 'Live'],
          projects.map((p) => [p.name, p.cat, p.group, p.live ?? p.soon ?? 'Not public']),
        ),
        ...projects.map((p) => project(p, h)),
        `${h} Internal systems for clients`,
        'Some work is private. These are real engagements with the client names left out.',
        ul(
          systems.files.map(
            (f) => `${f.tag}: ${f.text.replace(/^An? \{\d+\} (.)/, (_, c: string) => `${/[aeiou]/i.test(c) ? 'An' : 'A'} ${c}`)}`,
          ),
        ),
        `Modules built across them: ${systems.modules.split(' · ').join(', ')}.`,
      ),
    more: (h: string) =>
      join(
        'Public repositories that are not on an island.',
        ...more.map((m) =>
          join(`${h} ${m.name}`, `${m.line}.`, m.body, ul([`Code: ${m.href}`, ...(m.live ? [`Live: ${m.live}`] : [])])),
        ),
      ),
    products: (h: string) => join('Five free, open-source products anyone can use today.', ...products.map((p) => product(p, h))),
    services: (h: string) =>
      join(
        'Eight services, one person. Design and code are done together, so what ships looks like the design.',
        ...services.map((s) =>
          join(
            `${h} ${s.title}`,
            s.body,
            `Tools: ${s.tags.join(', ')}.`,
            proof[s.n] && `Work that shows it: ${proof[s.n].join(', ')}.`,
          ),
        ),
        `${h} How a project goes`,
        steps.map((s, i) => `${i + 1}. ${s.title}. ${s.body}`).join('\n'),
      ),
    experience: (h: string) =>
      join(
        ...experience.map((g) =>
          join(
            `${h} ${g.label}`,
            table(
              ['Role', 'Organisation', 'When'],
              g.roles.map((r) => [say(r.title), say(r.org), say(r.when)]),
            ),
            ...g.roles.map((r) => role(r, `${h}#`)),
          ),
        ),
      ),
    education: (h: string) =>
      join(
        ...education.map((e) => join(`${h} ${e.school}`, `${e.deg}, ${say(e.when)}.`)),
        `${h} Certificates\n\n${table(
          ['Certificate', 'From', 'When'],
          certs.map((c) => [c.title, say(c.org), c.when]),
        )}`,
      ),
    faq: (h: string) => join(...faq.map((f) => join(`${h} ${f.q}`, f.a)), ...questions.map(([q, a]) => join(`${h} ${q}`, a))),
    website: (h: string) =>
      join(
        'This portfolio is a small game. You get a plane and ten islands, and each island holds one part of the portfolio. Keep climbing and you leave Earth: the whole solar system is up there, with fourteen challenges in it. Everything in the portfolio is also on an ordinary page for people who would rather read.',
        'It was made with Claude Opus 5.6, the new Claude model, working in Claude Code with Prodhosh directing.',
        `${h} The two ways in\n\n${ul([`Start flying: ${abs('./')}`, `Read it as a page: ${abs('./?page')}`])}`,
        `${h} The islands`,
        ...ISLANDS.map((i, n) => join(`${h}# ${n + 1}. ${i.place}: ${i.title}`, `On the map: "${i.hint}".`, islands[i.id])),
        `${h} Controls\n\n${table(['Keyboard', 'What it does'], controls.keyboard)}`,
        table(['Touch', 'What it does'], controls.touch),
        'A gamepad works too.',
        `${h} Things that live out there`,
        ul([
          'An octopus that sleeps low in the water, wakes when you come close and swats at low flyers',
          'A sea dragon that leaps out of the water by the volcano',
          'A whale that comes up when you skim the open sea',
          'Cranes that keep the plane company',
          'A great wave you can fly through, and a volcano you can look into',
          'Bottles with notes in them, floating between the islands. They open when you fly near',
          'Showers, thunder, snow, and hours that pass by themselves until you pick one',
          'From 20 December to 1 January it is Christmas: snow, lights, a tree, and a sleigh high over the islands',
        ]),
        `${h} The stamp book\n\nEvery island gives you a stamp when you visit it. There are also ${SECRETS.length} sightings, and the book only gives you a riddle for each.`,
        ul(SECRETS.map((s) => s[1])),
        `${h} Space`,
        ul(build.space),
        table(
          ['World', 'What the card says'],
          BODIES.map((b) => [b.name, b.fact]),
        ),
        `${h} The fourteen challenges\n\nEach one has a gold, silver and bronze mark.`,
        table(
          ['Challenge', 'Where', 'You drive', 'What to do', 'Gold', 'Silver', 'Bronze'],
          TRIALS.map((t) => [
            t.name,
            t.world,
            { ship: 'Spaceship', rover: 'Rover', hover: 'Hovercraft', sub: 'Submarine' }[t.vehicle],
            t.goal,
            ...t.par.map((v) => show(t, v)),
          ]),
        ),
        `${h} Paint, flags and notes\n\nTwelve paint jobs, eleven of them earned by playing. They go on the plane, the ship and everything else you drive.`,
        table(
          ['Paint', 'How to get it'],
          PAINTS.map((p) => [p.name, p.need]),
        ),
        'You can design a flag with your own words, colours and mark, and plant it on every world you land on. You can also leave a note at each place.',
        `${h} How it is made`,
        table(
          ['Part', 'Tool'],
          [
            ['3D', 'Three.js, with custom shaders'],
            ['Motion', 'GSAP with ScrollTrigger and SplitText'],
            ['Language', 'TypeScript, with no framework'],
            ['Build', 'Vite'],
            ['Sound', 'Web Audio API, no audio files'],
            ['Type', 'Dela Gothic One, Zen Maru Gothic and Bungee'],
            ['Made with', 'Claude Opus 5.6 in Claude Code'],
          ],
        ),
        `${h}# The woodblock look\n\n${ul(build.drawing)}`,
        `${h}# Flying that needs no practice\n\n${ul(build.flying)}`,
        `${h}# Sound\n\n${ul(build.sound)}`,
        `${h}# Speed\n\n${ul(build.speed)}`,
        `${h}# Care\n\n${ul(build.care)}`,
        `${h}# Where things are in the code\n\n${table(
          ['Place', 'What it does'],
          build.files.map(([a, b]) => [`\`${a}\``, b]),
        )}`,
        `${h}# The server\n\nThe site is static and complete without a server. Best scores and notes stay in the visitor's own browser. Shared leaderboards and notes run on a separate Cloudflare Worker with a D1 database (https://github.com/PRODHOSH/portfolio-worker). The site uses it when it is connected.`,
      ),
  };

  // which tool was used where, worked out from the content
  const used = new Map<string, string[]>();
  for (const p of projects)
    for (const t of p.stack) {
      const k = t.replace(/^Next\.js \d+$/, 'Next.js');
      used.set(k, [...(used.get(k) ?? []), p.name]);
    }
  const tools = table(
    ['Tool or discipline', 'Projects'],
    [...used].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([t, n]) => [t, n.join(', ')]),
  );
  const links = table(
    ['Name', 'Link'],
    [
      ...projects.flatMap((p) => [
        ...(p.live ? [[p.name, p.live]] : []),
        ...(p.code ? [[`${p.name}, source code`, p.code]] : []),
      ]),
      ...products.map((p) => [p.name, p.href]),
      ...more.flatMap((m) => [[m.name, m.href], ...(m.live ? [[`${m.name}, live`, m.live]] : [])]),
    ],
  );

  const pages: [file: string, title: string, note: string, body: (h: string) => string][] = [
    ['about', 'About', 'who Prodhosh is, numbers, awards, skills', S.about],
    ['projects', 'Projects', `all ${projects.length} projects, with why, what, how and links`, S.projects],
    ['products', 'Products', 'five free tools anyone can install', S.products],
    ['services', 'Services', 'what you can hire Prodhosh for and how a project goes', S.services],
    ['experience', 'Experience', 'every role, club, open-source programme and volunteering', S.experience],
    ['education', 'Education and certificates', 'two degrees and six certificates', S.education],
    ['faq', 'Questions and answers', 'price, process, availability, technology', S.faq],
    ['contact', 'Contact', 'call, email, social links, resume', S.contact],
    ['more-work', 'More public work', 'games, experiments and open source that is not on an island', S.more],
    ['website', 'About this website', 'the game, the islands, space, challenges, and how it is built', S.website],
  ];
  const lead = `${me.name} is a freelance full-stack developer and designer in ${me.location}, who builds websites, web apps, mobile apps, AI features, automations and brand identities. Chief Technology Officer at Annexra and founding engineer of BS Prep.`;
  const file = (n: string) => abs(`md/${n}.md`),
    item = (n: string) => {
      const p = pages.find((x) => x[0] === n)!;
      return `- [${p[1]}](${file(n)}): ${p[2]}`;
    };

  const short = join(
    `# ${me.name}`,
    `> ${lead}`,
    `Base URL: ${site}`,
    ul([
      'To hire or contact Prodhosh, the best routes are a free 15-minute call or email.',
      'Prices depend on scope. There is no price list.',
      'Work for some clients is private. Their names are left out on purpose.',
      'The website is a 3D flying game, and the same content is available as an ordinary page and as Markdown.',
    ]),
    `## Start here\n\n${['about', 'projects', 'services', 'contact'].map(item).join('\n')}`,
    `## More detail\n\n${['experience', 'products', 'education', 'faq', 'more-work', 'website'].map(item).join('\n')}\n- [Everything in one file](${abs('llms-full.txt')}): all of the above, for reading in one go`,
    `## Contact\n\n- [Book a free 15-minute call](${me.call}): the quickest start\n- [Email](mailto:${me.email}): ${me.email}\n${me.socials.map((s) => `- [${s.label}](${s.href})`).join('\n')}`,
    `## Selected work\n\n${projects
      .filter((p) => p.live)
      .map((p) => `- [${p.name}](${p.live}): ${p.desc}`)
      .join('\n')}`,
    `## Optional\n\n- [Resume](${abs(me.resume)}): PDF\n- [The website](${site}): the game\n- [The ordinary page](${abs('./?page')}): the same content without the game`,
  );
  const full = join(
    `# ${me.name}: everything`,
    `> ${lead}`,
    `This is the long version of [llms.txt](${abs('llms.txt')}). It holds the whole portfolio in one file.`,
    `## Contents\n\n${[...pages.map((p) => p[1]), 'Index of tools', 'Index of links'].map((t) => `- [${t}](#${slug(t)})`).join('\n')}`,
    ...pages.map((p) => `## ${p[1]}\n\n${p[3]('###')}`),
    `## Index of tools\n\n${tools}`,
    `## Index of links\n\n${links}`,
  );
  const index = join(
    `# ${me.name}`,
    `> ${lead}`,
    about.lead,
    about.body,
    ul(stats.map((s) => `${s.value}${s.suffix} ${s.label[0].toLowerCase() + s.label.slice(1)}`)),
    `## Pages\n\n${pages.map((p) => item(p[0])).join('\n')}`,
    `## Projects\n\n${projects.map((p) => `- ${p.live ? `[${p.name}](${p.live})` : p.name}: ${p.desc}`).join('\n')}`,
    `## Services\n\n${services.map((s) => `- ${s.title}: ${s.body}`).join('\n')}`,
    `## Experience\n\n${jobs.map((r) => `- ${r.title}, ${r.org}, ${say(r.when)}`).join('\n')}`,
    `## Contact\n\n${S.contact('###')}`,
  );
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const urls = [
    site,
    ...['privacy', 'terms', 'llms.txt', 'llms-full.txt', 'index.md', ...pages.map((p) => `md/${p[0]}.md`), me.resume].map(abs),
  ];
  const out: Record<string, string> = {
    'llms.txt': short,
    'llms-full.txt': full,
    'index.md': index,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((x) => `  <url><loc>${esc(x)}</loc></url>`).join('\n')}\n</urlset>`,
    'robots.txt': `# Everybody is welcome, people and machines.\nUser-agent: *\nAllow: /\n\n# The site as Markdown: ${abs('llms.txt')}\nSitemap: ${abs('sitemap.xml')}`,
  };
  for (const p of pages)
    out[`md/${p[0]}.md`] = join(`# ${p[1]}`, `> ${me.name}: ${p[2]}.`, p[3]('##'), `[All pages](${abs('llms.txt')})`);
  for (const k in out) out[k] = out[k].trim() + '\n';
  return out;
}

/** Where the site lives: said out loud, or worked out from the host that is building it. */
export function siteUrl(env: Record<string, string | undefined>) {
  const pages = env.CF_PAGES_URL?.replace(/^https:\/\/[0-9a-f]{8}\./, 'https://'),
    [owner, repo] = (env.GITHUB_REPOSITORY ?? '').split('/'),
    gh =
      repo &&
      (repo.toLowerCase() === `${owner}.github.io`.toLowerCase()
        ? `https://${repo}`
        : `https://${owner.toLowerCase()}.github.io/${repo}`),
    u = env.SITE_URL || pages || gh || 'https://prodhosh.me';
  return u.replace(/\/*$/, '/');
}
