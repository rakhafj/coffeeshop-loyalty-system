import { readFile, writeFile } from 'node:fs/promises';

/**
 * Inject deploy-time configuration into the static pages.
 *
 * Both pages need the API URL; only the admin page needs the Google client ID.
 * These values differ per environment, so they are injected at deploy time
 * rather than committed.
 */

const apiUrl = process.env.API_URL;
const googleClientId = process.env.GOOGLE_CLIENT_ID || '';

if (!apiUrl) {
  console.error('API_URL is not set; the frontend would show "Belum dikonfigurasi".');
  process.exit(1);
}

// Worth shouting about: the admin page deploys fine without this, but its
// Google button silently never appears, which is hard to diagnose later.
if (!googleClientId) {
  console.warn(
    'GOOGLE_CLIENT_ID is not set. admin.html will deploy without the Google button. ' +
      'Set the TATIDO_GOOGLE_CLIENT_ID repository secret.'
  );
}

const pages = [
  { path: 'web/index.html', attributes: { 'data-api-url': apiUrl } },
  {
    path: 'web/admin.html',
    attributes: { 'data-api-url': apiUrl, 'data-google-client-id': googleClientId },
  },
];

function setAttribute(tag, name, value) {
  const existing = new RegExp(`${name}="[^"]*"`);
  if (existing.test(tag)) return tag.replace(existing, `${name}="${value}"`);
  return tag.replace(/>$/, ` ${name}="${value}">`);
}

for (const page of pages) {
  const html = await readFile(page.path, 'utf8');
  const bodyMatch = html.match(/<body([^>]*)>/);

  if (!bodyMatch) {
    console.error(`No <body> tag found in ${page.path}.`);
    process.exit(1);
  }

  let tag = bodyMatch[0];
  for (const [name, value] of Object.entries(page.attributes)) {
    tag = setAttribute(tag, name, value);
  }

  const updated = html.replace(bodyMatch[0], tag);
  await writeFile(page.path, updated, 'utf8');
  console.log(`${page.path}: injected ${Object.keys(page.attributes).join(', ')}`);
}
