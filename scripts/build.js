import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT_DIR = 'dist/apps-script';

const DOMAIN_EXPORTS = [
  'SHEETS',
  'SHEET_NAMES',
  'missingSheets',
  'describeSkeleton',
  'createSkeletonService',
  'TATIDO',
  'lettersAt',
  'progressAt',
  'rewardsEarnedAt',
  'saldoRewardAt',
  'stampedPurchases',
];

const PLATFORM_EXPORTS = [
  'createSheetStore',
  'createPlatform',
  'handleRequest',
  'doGet',
  'doPost',
  'buildDependencies',
  'provisionSheets',
];

const entrySource = `
export { SHEETS, SHEET_NAMES, missingSheets, describeSkeleton } from './src/domain/schema.js';
export { createSkeletonService } from './src/domain/skeleton.js';
export { TATIDO, lettersAt, progressAt, rewardsEarnedAt, saldoRewardAt, stampedPurchases } from './src/domain/tatido.js';
export { createSheetStore } from './src/adapters/sheet-store.gas.js';
export { createPlatform } from './src/adapters/platform.gas.js';
export { handleRequest } from './src/api/handler.gas.js';
export { doGet, doPost, buildDependencies, provisionSheets } from './src/main.gas.js';
`;

await mkdir(OUT_DIR, { recursive: true });

const bundle = await build({
  stdin: {
    contents: entrySource,
    resolveDir: process.cwd(),
    sourcefile: 'gas-entry.js',
  },
  bundle: true,
  format: 'iife',
  globalName: '__tatido',
  target: 'es2019',
  write: false,
  legalComments: 'none',
});

const bundleCode = bundle.outputFiles[0].text;

const allNames = [...DOMAIN_EXPORTS, ...PLATFORM_EXPORTS].filter(
  (name, index, list) => list.indexOf(name) === index
);

const glue = [
  '// Berkas hasil build. Jangan diedit langsung; sunting src/ lalu jalankan npm run build.',
  bundleCode,
  '',
  ...allNames.map((name) => `var ${name} = __tatido.${name};`),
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
    },
    null,
    2
  ),
  'utf8'
);

console.log(`Build selesai: ${OUT_DIR}/Code.gs`);
