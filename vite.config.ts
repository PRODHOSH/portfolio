import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { docs, siteUrl } from './scripts/docs';
import { CLARITY_ID } from './src/ids';
import { privacyHtml, smallPrint, termsHtml } from './src/legal';
import { lostHtml, plainHtml, titleLinks } from './src/ui/plain';

/**
 * The page may only talk to itself and to the visit counters. That rule lives in public/_headers, but GitHub Pages does not read that file, so it
 * is copied into the page as well. When there is an API, its address is added first.
 */
const security = (api: string, clarity: string): Plugin => ({
  name: 'security',
  apply: 'build',
  writeBundle(o) {
    const at = (f: string) => join(o.dir!, f);
    let rules = readFileSync(at('_headers'), 'utf8');
    // Turnstile guards the notes, and there are only shared notes with an API
    if (api)
      rules = rules
        .replace("connect-src 'self'", `connect-src 'self' ${new URL(api).origin}`)
        .replace("script-src 'self'", "script-src 'self' https://challenges.cloudflare.com")
        .replace("; object-src 'none'", "; frame-src https://challenges.cloudflare.com; object-src 'none'");
    if (clarity)
      for (const d of ['script-src', 'connect-src', 'img-src'])
        rules = rules.replace(`${d} 'self'`, `${d} 'self' https://*.clarity.ms https://c.bing.com`);
    writeFileSync(at('_headers'), rules);
    // prodhosh.me/admin leads to the admin page of the worker
    if (api) writeFileSync(at('_redirects'), `/admin ${new URL('/admin', api).href} 302\n`);
    const policy = rules.match(/Content-Security-Policy: (.*)/)![1].replace(/; frame-ancestors [^;]*/, ''); // only works as a header
    for (const f of ['index.html', 'privacy.html', 'terms.html', '404.html'])
      writeFileSync(
        at(f),
        readFileSync(at(f), 'utf8').replace(
          '<meta charset="utf-8">',
          `$&\n<meta http-equiv="Content-Security-Policy" content="${policy}">`,
        ),
      );
  },
});
/**
 * Cloudflare rewrites pages on their way out, and two of its habits hurt here. It hides e-mail addresses behind a script,
 * which breaks them for anybody without scripts, and it adds a visitor counter nobody agreed to, just before </body>.
 * Its own comment switches the first one off. For the second there is nothing to hook on to: HTML lets a page leave out
 * its closing body and html tags. The rules above would block the counter anyway; this way it is not even asked for.
 */
const untouched = (): Plugin => ({
  name: 'untouched',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (h) =>
      h.replace(/<body[^>]*>/, '$&\n<!--email_off-->').replace(/\s*<\/body>\s*<\/html>\s*$/, '\n<!--/email_off-->\n'),
  },
});
/** llms.txt, the Markdown pages, sitemap and robots, with the address the site is being built for. */
const paperwork = (site: string): Plugin => ({
  name: 'paperwork',
  apply: 'build',
  writeBundle(o) {
    for (const [f, text] of Object.entries(docs(site))) {
      mkdirSync(dirname(join(o.dir!, f)), { recursive: true });
      writeFileSync(join(o.dir!, f), text);
    }
  },
});
export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') },
    site = siteUrl(env),
    clarity = env.VITE_CLARITY_ID ?? CLARITY_ID;
  return {
    base: './', // works at the root of a domain and in a folder, such as a GitHub Pages project
    // the ordinary page is written into the HTML at build time, so it needs no script
    plugins: [
      {
        name: 'plain-page',
        transformIndexHtml: (h) =>
          h
            .replace('<!--plain-->', () => plainHtml())
            .replace('<!--links-->', () => titleLinks())
            .replace('<!--small-print-->', () => smallPrint(true))
            .replace('<!--privacy-->', () => privacyHtml())
            .replace('<!--terms-->', () => termsHtml())
            .replace('<!--lost-->', () => lostHtml())
            .replaceAll('%SITE%', site),
      },
      untouched(),
      security(env.VITE_API_URL ?? '', clarity),
      paperwork(site),
    ],
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 900,
      rolldownOptions: {
        input: ['index.html', 'privacy.html', 'terms.html', '404.html'],
        output: {
          // libraries change rarely: in files of their own they stay in the visitor's cache when the site is updated,
          // and somebody who only reads the page never downloads the 3D one
          codeSplitting: {
            groups: [
              { name: 'three', test: /node_modules\/three/ },
              { name: 'gsap', test: /node_modules\/gsap/ },
            ],
          },
        },
      },
    },
  };
});
