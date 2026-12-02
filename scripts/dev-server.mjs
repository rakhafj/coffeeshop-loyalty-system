import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

import { createFakeSpreadsheet, loadGasBundle } from './gas-env.mjs';

/**
 * Server pengembangan lokal.
 *
 * Menjalankan handler Apps Script yang asli — parseParams, runAction, dan
 * pemetaan error — dengan spreadsheet tiruan, sekaligus menyajikan web/.
 *
 * Yang TIDAK dibuktikan di sini: perilaku SpreadsheetApp sungguhan, kuota,
 * dan kunci antar-eksekusi. Untuk itu pakai deployment /dev (lihat README).
 */

const PORT = Number(process.env.PORT || 8787);
const WEB_DIR = 'web';
const API_PATH = '/api';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

let env;

async function boot() {
  // Spreadsheet yang sama dipakai ulang antar request, supaya keadaan
  // (sheet yang sudah dipasang, sesi, dsb.) bertahan seperti di produksi.
  const spreadsheet = createFakeSpreadsheet();

  env = await loadGasBundle({
    properties: { SPREADSHEET_ID: 'lokal' },
    spreadsheet,
  });

  const skeleton = JSON.parse(env.context.doGet({ parameter: {} }).text);
  console.log('Sheet siap:', skeleton.data.sheetsReady ? 'ya' : 'belum');
  if (skeleton.data.driftedSheets.length) {
    console.log('Drift:', skeleton.data.driftedSheets.join(', '));
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/** Meniru event `e` yang dikirim Apps Script ke doGet/doPost. */
function toEvent(url, body, contentType) {
  const params = Object.fromEntries(url.searchParams.entries());
  const event = { parameter: params };

  if (body) {
    if (contentType.includes('application/json')) {
      event.postData = { contents: body, type: contentType };
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      Object.assign(event.parameter, Object.fromEntries(new URLSearchParams(body).entries()));
      event.postData = { contents: body, type: contentType };
    }
  }

  return event;
}

async function handleApi(req, res, url) {
  const body = await readBody(req);
  const contentType = req.headers['content-type'] || '';
  const event = toEvent(url, body, contentType);
  const handler = req.method === 'POST' ? 'doPost' : 'doGet';

  let response;
  try {
    response = env.context[handler](event);
  } catch (error) {
    // Handler asli seharusnya tidak pernah melempar; kalau iya, itu bug dan
    // kita tampilkan apa adanya alih-alih menyamarkannya menjadi 200.
    console.error(`[${handler}] uncaught:`, error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: { code: 'UNCAUGHT', message: String(error) } }));
    return;
  }

  const payload = JSON.parse(response.text);

  // Apps Script selalu membalas 200; tiru itu agar frontend menguji jalur
  // yang sama seperti di produksi.
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function handleStatic(res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const target = normalize(join(WEB_DIR, relative));

  if (!target.startsWith(join(WEB_DIR, '')) && target !== join(WEB_DIR, 'index.html')) {
    res.writeHead(403).end('forbidden');
    return;
  }

  try {
    let file = await readFile(target, 'utf8').catch(async (error) => {
      // Aset biner tidak bisa dibaca sebagai utf8; baca ulang apa adanya.
      if (error.code === 'EISDIR') throw error;
      return readFile(target);
    });

    // Frontend finds the API from data-api-url on <body>. In production that
    // attribute is injected at deploy time; locally we point it at /api on this
    // server, so no tracked file has to be edited.
    if (typeof file === 'string' && (relative === 'index.html' || relative === 'admin.html')) {
      const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
      file = file.replace(
        /<body([^>]*)>/,
        `<body$1 data-api-url="/api" data-google-client-id="${googleClientId}">`
      );
    }

    res.writeHead(200, { 'Content-Type': MIME[extname(target)] || 'application/octet-stream' });
    res.end(file);
  } catch {
    res.writeHead(404).end('not found');
  }
}

await boot();

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === API_PATH) {
    try {
      await handleApi(req, res, url);
    } catch (error) {
      console.error('API error:', error);
      if (!res.headersSent) res.writeHead(500).end('internal error');
    }
    return;
  }

  await handleStatic(res, url.pathname);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} sudah dipakai.`);
    console.error(`Hentikan proses lain, atau jalankan dengan port lain:`);
    console.error(`  PORT=8788 npm run dev`);
    process.exit(1);
  }
  throw error;
});

server.listen(PORT, () => {
  console.log(`Aplikasi lokal: http://localhost:${PORT}`);
  console.log(`API lokal    : http://localhost:${PORT}${API_PATH}`);
});
