import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT_DIR = 'dist/apps-script';

// Satu daftar ekspor. Daftar ini dipakai dua kali: untuk membentuk bundel
// dan untuk menulis jembatan `var x = ...` yang membuat nama-nama itu
// terlihat sebagai fungsi global di Apps Script.
const EXPORTS = {
  './src/domain/schema.js': [
    'SHEETS',
    'SHEET_NAMES',
    'checkSchema',
    'missingSheets',
    'describeSkeleton',
  ],
  './src/domain/tatido.js': [
    'TATIDO',
    'lettersAt',
    'progressAt',
    'rewardsEarnedAt',
    'rewardBalanceAt',
    'stampedPurchases',
    'parseStampCount',
    'unreadableStampRows',
    'totalStampOf',
  ],
  './src/domain/maintenance.js': ['expiredSessionRows', 'summarize'],
  './src/domain/phone.js': ['normalizePhone'],
  './src/domain/credentials.js': ['validatePin', 'hashPin', 'verifyPin'],
  './src/domain/throttle.js': ['isLocked', 'recordFailure', 'clearFailures', 'MAX_FAILURES'],
  './src/domain/admin.js': ['createAdminService', 'ADMIN_ERRORS'],
  './src/domain/purchase.js': [
    'createPurchaseService',
    'parseStampAmount',
    'findMember',
    'PURCHASE_ERRORS',
    'MIN_STAMPS',
    'MAX_STAMPS',
  ],
  './src/domain/auth.js': ['createAuthService', 'ERRORS', 'SESSION_MINUTES'],
  './src/domain/skeleton.js': ['createSkeletonService'],
  './src/adapters/sheet-store.gas.js': ['createSheetStore'],
  './src/adapters/platform.gas.js': ['createPlatform'],
  './src/adapters/crypto.gas.js': ['createCrypto'],
  './src/adapters/id-token.gas.js': ['createIdTokenVerifier', 'fetchGoogleCerts'],
  './src/api/handler.gas.js': ['handleRequest', 'parseParams', 'runAction'],
  './src/main.gas.js': [
    'doGet',
    'doPost',
    'buildDependencies',
    'provisionMissingSheets',
    'onOpen',
    'checkSheetsMenu',
    'cleanSessionsMenu',
    'summaryMenu',
    'openAppMenu',
    'cleanExpiredSessions',
    'installCleanupTrigger',
    'setupAuthorization',
    'resetAuthorization',
  ],
};

const GLOBAL_NAME = '__tatido';

const entrySource = Object.entries(EXPORTS)
  .map(([module, names]) => `export { ${names.join(', ')} } from '${module}';`)
  .join('\n');

const allNames = Object.values(EXPORTS).flat();

await mkdir(OUT_DIR, { recursive: true });

const bundle = await build({
  stdin: {
    contents: entrySource,
    resolveDir: process.cwd(),
    sourcefile: 'gas-entry.js',
  },
  bundle: true,
  format: 'iife',
  globalName: GLOBAL_NAME,
  target: 'es2019',
  write: false,
  legalComments: 'none',
});

const glue = [
  '// Berkas hasil build. Jangan diedit langsung; sunting src/ lalu jalankan npm run build.',
  bundle.outputFiles[0].text,
  '',
  // Entry points must be function DECLARATIONS, not `var x = fn`.
  // Apps Script only lists declared functions in the editor's Run picker and
  // resolves menu items and triggers by declared name. A `var` holding a
  // function works when the platform calls it by name, but it is invisible in
  // the editor — which made setup impossible, because there was nothing to run
  // to grant the UrlFetchApp scope used for fetching Google's signing keys.
  ...allNames.map(
    (name) => `function ${name}() {\n  return ${GLOBAL_NAME}.${name}.apply(null, arguments);\n}`
  ),
  '',
].join('\n');

await writeFile(`${OUT_DIR}/Code.gs`, glue, 'utf8');

await writeFile(
  `${OUT_DIR}/appsscript.json`,
  JSON.stringify(
    {
      timeZone: 'Asia/Jakarta',
      runtimeVersion: 'V8',
      exceptionLogging: 'STACKDRIVER',
      webapp: {
        executeAs: 'USER_DEPLOYING',
        access: 'ANYONE_ANONYMOUS',
      },
      // Declared explicitly rather than inferred. Without this the editor can
      // fail with "An unknown error has occurred" the first time a function
      // calls UrlFetchApp, because the scope was never requested up front.
      // Listing it makes the authorization prompt appear on that first run.
      //
      // The spreadsheet scope is the full one, not `.currentonly`: as a web app
      // the script resolves its spreadsheet through openById, and `currentonly`
      // would only grant the container while it is open in the editor.
      oauthScopes: [
        'https://www.googleapis.com/auth/spreadsheets',
        'https://www.googleapis.com/auth/script.external_request',
      ],
    },
    null,
    2
  ),
  'utf8'
);

// clasp membaca .clasp.json dari direktori kerjanya. Berkas ini gitignored,
// jadi build yang perlu push harus menghasilkannya di sini.
//
// rootDir dihitung relatif terhadap letak .clasp.json, jadi di dalam
// dist/apps-script nilainya harus ".". String kosong membuat clasp memanggil
// scandir('') dan gagal dengan ENOENT.
const scriptId = process.env.CLASPRC_SCRIPT_ID;
if (scriptId) {
  await writeFile(
    `${OUT_DIR}/.clasp.json`,
    JSON.stringify({ scriptId, rootDir: '.' }, null, 2),
    'utf8'
  );
}

console.log(`Build selesai: ${OUT_DIR}/Code.gs`);
console.log(`clasp: set "rootDir": "${OUT_DIR}" di .clasp.json (lihat .clasp.json.example)`);
