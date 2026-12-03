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
// The marker only short-circuits the header read; a cheap name check still
// runs so the marker self-heals if a sheet disappears (see the deleted-sheet
// check below).
check(
  'provisioning with the marker set reads no headers',
  headerReads <= 1
);

delete props.values.SCHEMA_READY;
context.provisionMissingSheets(store);
const readsAfterForced = headerReads;
context.provisionMissingSheets(store);
// With the marker set the second call still does one cheap getSheets to prove
// the sheets exist, but must not pay for a header range read per sheet.
check(
  'a marked-provisioned call costs one getSheets, not a range read per sheet',
  headerReads - readsAfterForced === 1
);

// --- the marker must not survive a deleted sheet -----------------------------
{
  const removalEnv = await loadGasBundle({ properties: { SPREADSHEET_ID: 'x' } });
  removalEnv.context.doGet({ parameter: {} });
  check('marker set after first request', removalEnv.props.values.SCHEMA_READY === '1');

  const index = removalEnv.spreadsheet.sheets.findIndex((s) => s.name === 'Sessions');
  removalEnv.spreadsheet.sheets.splice(index, 1);

  const after = callGas(removalEnv.context, 'doPost', {
    parameter: { action: 'signIn', phone: '081200009999', pin: '1234', name: 'Solo' },
  });
  check(
    'a deleted sheet is recreated instead of failing every write',
    after.ok === true && Boolean(removalEnv.spreadsheet.getSheetByName('Sessions'))
  );
}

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

const removedCount = context.cleanExpiredSessions();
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

context.summaryMenu();
check('summary alert shown', uiCalls.some((c) => c.includes('alert:Tatido — Ringkasan')));

context.checkSheetsMenu();
check('sheet check alert shown', uiCalls.some((c) => c.includes('alert:Tatido — Periksa sheet')));
check(
  'sheet check explains it will not auto-repair',
  env.alerts.some((args) => String(args[1]).includes('TIDAK diperbaiki otomatis'))
);

// --- trigger install --------------------------------------------------------
check('trigger installed once', context.installCleanupTrigger() === 1);
check('trigger is not duplicated', context.installCleanupTrigger() === 0);

// --- member masuk (ticket 02) ------------------------------------------------
{
  // Lingkungan bersih: sheet kosong, satu member.
  const authEnv = await loadGasBundle({ properties: { SPREADSHEET_ID: 'x' } });

  const withoutName = callGas(authEnv.context, 'doPost', {
    parameter: { action: 'signIn', phone: '081234567890', pin: '1234' },
  });
  check(
    'registering without a name is refused',
    withoutName.ok === false && withoutName.error.code === 'NAME_REQUIRED'
  );

  const register = callGas(authEnv.context, 'doPost', {
    parameter: { action: 'signIn', phone: '0812-3456-7890', pin: '1234', name: 'Budi' },
  });
  check('registering with a name succeeds', register.ok === true && register.data.token);
  check('new member starts at zero progress', register.data.profile.progress === 0);
  check('phone is normalised to +62', register.data.profile.phone === '+6281234567890');

  const memberRow = authEnv.spreadsheet.getSheetByName('Members').rows[0];
  // Memeriksa substring "1234" tidak sah: hash heksadesimal acak bisa
  // mengandung urutan itu. Yang benar-benar penting adalah isi kolomnya.
  check('PIN column is a hash, not the PIN', memberRow[3] !== '1234' && String(memberRow[3]).length >= 32);
  check('PIN is stored as a hash with a salt', Boolean(memberRow[3]) && Boolean(memberRow[4]));
  check('no column equals the raw PIN', !memberRow.includes('1234'));

  const profile = callGas(authEnv.context, 'doPost', {
    parameter: { action: 'profile', token: register.data.token },
  });
  check('profile loads with a live token', profile.ok === true && profile.data.profile.name === 'Budi');

  const wrongPin = callGas(authEnv.context, 'doPost', {
    parameter: { action: 'signIn', phone: '081234567890', pin: '9999' },
  });
  check('wrong PIN is rejected', wrongPin.ok === false && wrongPin.error.code === 'WRONG_PIN');

  const signedInAgain = callGas(authEnv.context, 'doPost', {
    parameter: { action: 'signIn', phone: '+62 812 3456 7890', pin: '1234' },
  });
  check(
    'same number in another form returns the same Member',
    signedInAgain.ok === true && signedInAgain.data.profile.memberId === register.data.profile.memberId
  );

  const fakeToken = callGas(authEnv.context, 'doPost', {
    parameter: { action: 'profile', token: 'tidak-ada' },
  });
  check(
    'unknown token is refused with a session error',
    fakeToken.ok === false && fakeToken.error.code === 'INVALID_SESSION'
  );
}

// --- admin auth and purchase recording (tickets 04 and 05) -------------------
{
  const staffEnv = await loadGasBundle({ properties: { SPREADSHEET_ID: 'x' } });
  staffEnv.context.doGet({ parameter: {} });
  staffEnv.spreadsheet.getSheetByName('Admins').rows.push(['owner@tatido.test', 'Owner', 'ya']);

  const deps = staffEnv.context.buildDependencies();
  let email = 'owner@tatido.test';
  let valid = true;
  // Swap the network call, not the verifier: the real verify() logic (aud,
  // iss, exp, email) must still run against these claims.
  deps.idTokenVerifier = staffEnv.context.createIdTokenVerifier({
    clientId: 'test-client-id',
    fetchTokenInfo: () => {
      if (!valid) return { error: 'invalid_token' };
      return {
        aud: 'test-client-id',
        iss: 'https://accounts.google.com',
        exp: String(Math.floor(Date.now() / 1000) + 3600),
        email,
        email_verified: 'true',
      };
    },
    now: () => Date.now(),
  });
  const staffCall = (params) =>
    JSON.parse(staffEnv.context.handleRequest(params, deps).text);

  check('registered admin is accepted', staffCall({ action: 'adminMe', id_token: 'x' }).ok === true);

  email = 'orang@luar.test';
  check(
    'unregistered email is refused',
    staffCall({ action: 'adminMe', id_token: 'x' }).error.code === 'ADMIN_NOT_REGISTERED'
  );

  email = 'owner@tatido.test';
  valid = false;
  check(
    'invalid id token is refused',
    staffCall({ action: 'adminMe', id_token: 'x' }).error.code === 'INVALID_TOKEN'
  );
  valid = true;

  const member = staffCall({ action: 'signIn', phone: '081234567890', pin: '1234', name: 'Budi' });
  check(
    'a member token cannot call an admin action',
    staffCall({ action: 'findMember', phone: '081234567890', token: member.data.token }).error
      .code === 'INVALID_TOKEN'
  );

  const found = staffCall({ action: 'findMember', phone: '0812-3456-7890', id_token: 'x' });
  check('admin can find a member by phone', found.ok === true && found.data.member.name === 'Budi');

  const id = found.data.member.memberId;
  const first = staffCall({ action: 'recordPurchase', member_id: id, amount: '4', id_token: 'x' });
  check(
    'four stamps produce T A T I',
    JSON.stringify(first.data.letters) === JSON.stringify(['T', 'A', 'T', 'I'])
  );

  const second = staffCall({ action: 'recordPurchase', member_id: id, amount: '3', id_token: 'x' });
  check(
    'one purchase can cross the cycle boundary',
    JSON.stringify(second.data.letters) === JSON.stringify(['D', 'O', 'T'])
  );
  check('stamps are summed, not counted', second.data.totalStamp === 7 && second.data.progress === 1);

  check(
    'zero stamps is refused',
    staffCall({ action: 'recordPurchase', member_id: id, amount: '0', id_token: 'x' }).error.code ===
      'INVALID_AMOUNT'
  );
  check(
    'eleven stamps is refused',
    staffCall({ action: 'recordPurchase', member_id: id, amount: '11', id_token: 'x' }).error.code ===
      'INVALID_AMOUNT'
  );

  const seen = staffCall({ action: 'profile', token: member.data.token });
  check(
    'the member sees the new progress',
    seen.data.profile.totalStamp === 7 && seen.data.profile.progress === 1
  );
}

// --- PIN lockout (ticket 03) -------------------------------------------------
{
  const lockEnv = await loadGasBundle({ properties: { SPREADSHEET_ID: 'x' } });
  lockEnv.context.doGet({ parameter: {} });
  const lockCall = (params) => callGas(lockEnv.context, 'doPost', { parameter: params });

  lockCall({ action: 'signIn', phone: '081234567890', pin: '1234', name: 'Budi' });
  for (let i = 0; i < 5; i += 1) lockCall({ action: 'signIn', phone: '081234567890', pin: '0000' });

  check(
    'five failures lock the number',
    lockCall({ action: 'signIn', phone: '081234567890', pin: '1234' }).error.code ===
      'ACCOUNT_LOCKED'
  );

  const row = lockEnv.spreadsheet.getSheetByName('Members').rows[0];
  check('the failure counter is stored in the Member row', Number(row[5]) === 5);
  check('the lock timestamp is stored in the Member row', Boolean(row[6]));
  check('the phone number was not disturbed by the update', row[1] === '+6281234567890');

  row[6] = '2020-01-01T00:00:00.000Z';
  const unlocked = lockCall({ action: 'signIn', phone: '081234567890', pin: '1234' });
  check('sign-in works again after the lock expires', unlocked.ok === true);
  check(
    'the counter is cleared after a successful sign-in',
    Number(lockEnv.spreadsheet.getSheetByName('Members').rows[0][5]) === 0
  );
}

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
  'checkSheetsMenu',
  'cleanSessionsMenu',
  'summaryMenu',
  'openAppMenu',
  'cleanExpiredSessions',
  'installCleanupTrigger',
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
