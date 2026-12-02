import { readFile, writeFile } from 'node:fs/promises';

const apiUrl = process.env.API_URL;
const path = 'web/index.html';

if (!apiUrl) {
  console.error('API_URL belum diisi. Frontend akan tampil "Belum dikonfigurasi".');
  process.exit(1);
}

const html = await readFile(path, 'utf8');
const updated = html.replace(/<body([^>]*)>/, `<body$1 data-api-url="${apiUrl}">`);

if (updated === html) {
  const alreadyHas = /<body[^>]*data-api-url="[^"]*"/.test(html);
  if (alreadyHas) {
    await writeFile(path, html.replace(/data-api-url="[^"]*"/, `data-api-url="${apiUrl}"`), 'utf8');
    console.log(`data-api-url diperbarui: ${apiUrl}`);
    process.exit(0);
  }
  console.error('Tidak menemukan tag <body> untuk disisipi data-api-url.');
  process.exit(1);
}

await writeFile(path, updated, 'utf8');
console.log(`data-api-url disisipkan: ${apiUrl}`);
