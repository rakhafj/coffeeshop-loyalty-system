import { callGas, createFakeSpreadsheet, loadGasBundle } from './gas-env.mjs';

const assertions = [];
const check = (name, passed) => assertions.push([name, passed]);

const env = await loadGasBundle({ properties: { SPREADSHEET_ID: 'fake-spreadsheet' } });
const { context, spreadsheet, props, uiCalls } = env;

// --- provisioning on first request ------------------------------------------
const first = callGas(context, 'doGet', { parameter: {} });
check('first request reports sheets ready', first.ok && first.data.sheetsReady === true);
check('first request created five sheets', spreadsheet.sheets.length === 5);
check('first request has no drift', first.data.driftedSheets.length === 0);

// --- schema short-circuit ---------------------------------------------------
// Hitung pembacaan header dengan membungkus getSheets, seperti di produksi
// setiap panggilan itu berarti satu pembacaan range per sheet.
let headerReads = 0;
const originalGetSheets = spreadsheet.getSheets.bind(spreadsheet);
spreadsheet.getSheets = () => {
  headerReads += 1;
  return originalGetSheets();
};

const store = context.createSheetStore();
const createdSecond = context.provisionMissingSheets(store);
check(
  'provisioning creates nothing the second time',
  createdSecond.length === 0 && spreadsheet.sheets.length === 5
);
check('SCHEMA_READY marker was set', props.values.SCHEMA_READY === '1');
check('provisioning skipped verification while marker is set', headerReads === 0);

delete props.values.SCHEMA_READY;
context.provisionMissingSheets(store);
const readsAfterForced = headerReads;
context.provisionMissingSheets(store);
check('repeated provisioning reads headers at most once', headerReads === readsAfterForced);

// --- header drift is reported, never repaired --------------------------------
const members = spreadsheet.getSheetByName('Members');
members.header.push('catatan');
members.rows.push(['m1', '+62811', 'Budi', 'h', 's', '0', '', 'aktif', 'x', '', 'VIP']);

delete props.values.SCHEMA_READY;
const drifted = callGas(context, 'doGet', { parameter: {} });
check('drift detected', drifted.data.driftedSheets.includes('Members'));
check('drifted sheet reports ready=false', drifted.data.sheetsReady === false);
check('drifted header was NOT rewritten', members.header.includes('catatan'));
check('row data survived drift', members.rows[0].length === members.header.length);

// --- a sheet that exists but is blank must not be pinned as ready ------------
{
  const blankSpreadsheet = createFakeSpreadsheet();
  blankSpreadsheet.addSheet('Members');

  const blankEnv = await loadGasBundle({
    properties: { SPREADSHEET_ID: 'x' },
    spreadsheet: blankSpreadsheet,
  });
  const body = callGas(blankEnv.context, 'doGet', { parameter: {} });

  check(
    'blank existing sheet is reported as drifted, not missing',
    body.data.driftedSheets.includes('Members') &&
      !body.data.missingSheets.includes('Members')
  );
  check('a blank sheet does not pin SCHEMA_READY', blankEnv.props.values.SCHEMA_READY === undefined);
}

// --- session cleanup --------------------------------------------------------
const sessions = spreadsheet.getSheetByName('Sessions');
sessions.rows.push(['dead1', 'm1', '2020-01-01T00:00:00.000Z', 'x']);
sessions.rows.push(['live1', 'm1', '2099-01-01T00:00:00.000Z', 'x']);
sessions.rows.push(['dead2', 'm1', '2020-01-01T00:00:00.000Z', 'x']);

const removedCount = context.bersihkanSesiKedaluwarsa();
check('cleanup removed both expired rows', removedCount === 2);
check('cleanup kept the live session', sessions.rows.length === 1);
check('cleanup kept the right row', sessions.rows[0][0] === 'live1');

check(
  'cleanup on a missing sheet throws instead of reporting zero',
  (() => {
    try {
      store.deleteRows('TidakAda', [2]);
      return false;
    } catch {
      return true;
    }
  })()
);

// --- menu -------------------------------------------------------------------
context.onOpen();
check('menu registered', uiCalls.includes('addToUi'));
check('menu has the check item', uiCalls.some((c) => c.startsWith('item:Periksa sheet:')));

context.menuRingkasan();
check('summary alert shown', uiCalls.some((c) => c.includes('alert:Tatido — Ringkasan')));

context.menuPeriksaSheet();
check('sheet check alert shown', uiCalls.some((c) => c.includes('alert:Tatido — Periksa sheet')));
check(
  'sheet check explains it will not auto-repair',
  env.alerts.some((args) => String(args[1]).includes('TIDAK diperbaiki otomatis'))
);

// --- trigger install --------------------------------------------------------
check('trigger installed once', context.pasangTriggerPembersihan() === 1);
check('trigger is not duplicated', context.pasangTriggerPembersihan() === 0);

// --- error mapping ----------------------------------------------------------
const noAction = callGas(context, 'doPost', { parameter: {} });
check('missing action rejected', noAction.ok === false && noAction.error.code === 'MISSING_ACTION');

const unknown = callGas(context, 'doPost', { parameter: { action: 'nope' } });
check('unknown action rejected', unknown.ok === false && unknown.error.code === 'UNKNOWN_ACTION');

// A lock failure happens while dependencies are built, before dispatch, so it
// must still come back as a JSON response rather than an uncaught exception.
{
  const lockedEnv = await loadGasBundle({
    properties: { SPREADSHEET_ID: 'x' },
    lockFails: true,
  });
  const body = callGas(lockedEnv.context, 'doGet', { parameter: {} });
  check(
    'lock contention returns retryable LOCK_TIMEOUT, not an exception',
    body.ok === false && body.error.code === 'LOCK_TIMEOUT' && body.error.retryable === true
  );
}

// --- parseParams ------------------------------------------------------------
check(
  'parseParams reads form-urlencoded parameters',
  context.parseParams({ parameter: { action: 'skeleton' } }).action === 'skeleton'
);
check(
  'parseParams reads a JSON body',
  context.parseParams({ parameter: {}, postData: { contents: '{"action":"skeleton"}' } })
    .action === 'skeleton'
);
check(
  'parseParams tolerates a malformed body',
  context.parseParams({ parameter: { action: 'x' }, postData: { contents: '{oops' } })
    .action === 'x'
);

// --- domain helpers reachable as globals ------------------------------------
check(
  'stampedPurchases reads sheet-shaped rows',
  JSON.stringify(context.stampedPurchases([{ jumlah_stamp: '3' }])[0].letters) ===
    JSON.stringify(['T', 'A', 'T'])
);

for (const name of [
  'doGet',
  'doPost',
  'onOpen',
  'menuPeriksaSheet',
  'menuBersihkanSesi',
  'menuRingkasan',
  'menuBukaAplikasi',
  'bersihkanSesiKedaluwarsa',
  'pasangTriggerPembersihan',
  'parseParams',
  'expiredSessionRows',
  'summarize',
  'checkSchema',
]) {
  check(`global ${name} exposed`, typeof context[name] === 'function');
}

let failed = 0;
for (const [name, passed] of assertions) {
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}`);
  if (!passed) failed += 1;
}
console.log(`\n${assertions.length - failed}/${assertions.length} lulus`);
process.exit(failed ? 1 : 0);
