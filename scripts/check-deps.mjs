import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Menjaga batas arsitektur: inti domain harus murni.
 *
 * Kalau ini gagal, berarti ada API Google yang bocor ke src/domain. Dampaknya
 * bukan sekadar gaya: domain yang menyentuh SpreadsheetApp tidak bisa diuji
 * di Node, dan seam pengujian yang disepakati hilang.
 */

const DOMAIN_DIR = 'src/domain';

const FORBIDDEN_IN_DOMAIN = [
  'SpreadsheetApp',
  'Utilities',
  'LockService',
  'ContentService',
  'PropertiesService',
  'UrlFetchApp',
  'Logger',
  'HtmlService',
  'GmailApp',
  'MailApp',
];

async function jsFilesIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await jsFilesIn(path)));
    } else if (entry.name.endsWith('.js')) {
      files.push(path);
    }
  }
  return files;
}

const problems = [];

for (const file of await jsFilesIn(DOMAIN_DIR)) {
  const source = await readFile(file, 'utf8');

  for (const symbol of FORBIDDEN_IN_DOMAIN) {
    if (new RegExp(`\\b${symbol}\\b`).test(source)) {
      problems.push(`${file} menyentuh ${symbol}, yang tidak boleh ada di inti domain`);
    }
  }

  if (/\bfrom\s+['"]\.\.\/adapters/.test(source)) {
    problems.push(`${file} mengimpor dari adapters; domain tidak boleh bergantung pada platform`);
  }
}

if (problems.length) {
  console.error('Batas arsitektur dilanggar:');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

console.log('Batas arsitektur aman: inti domain tidak menyentuh API Google.');
