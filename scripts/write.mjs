// npm run docs: writes llms.txt and friends into public/, so they can be read in the repository too
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { loadEnv, runnerImport } from 'vite';

const { module } = await runnerImport('./scripts/docs.ts');
const files = module.docs(module.siteUrl({ ...process.env, ...loadEnv('production', process.cwd(), '') }));
for (const [f, text] of Object.entries(files)) {
  const to = join('public', f);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, text);
  console.log(`${to}  ${text.split('\n').length} lines`);
}
