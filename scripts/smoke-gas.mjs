import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const code = await readFile('dist/apps-script/Code.gs', 'utf8');

const scriptProperties = { SPREADSHEET_ID: 'fake-spreadsheet' };
const uiCalls = [];
const installedTriggers = [];

function makeSheet(name) {
  const sheet = {
    name,
    header: [],
    rows: [],
    getName: () => name,
    getLastRow: () => (sheet.header.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.header.length,
    getRange(r, c, nr, nc) {
      return {
        getValues() {
          if (r === 1) return [sheet.header.slice(c - 1, c - 1 + nc)];
          const out = [];
          for (let i = 0; i < nr; i += 1) {
            out.push(sheet.rows[r - 2 + i].slice(c - 1, c - 1 + nc));
          }
          return out;
        },
        setValues(values) {
          sheet.header = values[0].slice();
        },
      };
    },
    appendRow(values) {
      sheet.rows.push(values.slice());
    },
    deleteRow(rowNumber) {
      sheet.rows.splice(rowNumber - 2, 1);
    },
    getLastRowSafe() {
      return sheet.getLastRow();
    },
  };
  return sheet;
}

const sheets = [];

const spreadsheet = {
  getSheetByName: (name) => sheets.find((s) => s.name === name) || null,
  getSheets: () => sheets,
  insertSheet: (name) => {
    const s = makeSheet(name);
    sheets.push(s);
    return s;
  },
};

let readHeaderCalls = 0;

const ui = {
  createMenu: () => {
    const menu = {
      addItem: (label, fn) => {
        uiCalls.push(`item:${label}:${fn}`);
        return menu;
      },
      addSeparator: () => {
        uiCalls.push('separator');
        return menu;
      },
      addToUi: () => {
        uiCalls.push('addToUi');
      },
    };
    return menu;
  },
  alert: (...args) => {
    uiCalls.push(`alert:${args[0]}:${String(args[1]).replace(/\n/g, ' | ')}`);
    return true;
  },
  ButtonSet: { OK: 'OK' },
  showModalDialog: (html, title) => uiCalls.push(`modal:${title}`),
};

const context = {
  console,
  Logger: { log() {} },
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => scriptProperties[k] ?? null,
      setProperty: (k, v) => {
        scriptProperties[k] = v;
      },
      deleteProperty: (k) => {
        delete scriptProperties[k];
      },
    }),
  },
  SpreadsheetApp: {
    getActiveSpreadsheet: () => null,
    openById: () => spreadsheet,
    getUi: () => ui,
  },
  Utilities: { getUuid: () => crypto.randomUUID() },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
  ContentService: {
    MimeType: { JSON: 'application/json' },
    createTextOutput: (text) => ({
      text,
      setMimeType() {
        return this;
      },
    }),
  },
  HtmlService: {
    createHtmlOutput: (html) => ({
      html,
      setWidth() {
        return this;
      },
      setHeight() {
        return this;
      },
    }),
  },
  ScriptApp: {
    getProjectTriggers: () => installedTriggers,
    newTrigger: (handler) => ({
      timeBased: () => ({
        everyHours: () => ({
          create: () => {
            installedTriggers.push({
              getHandlerFunction: () => handler,
            });
            return {};
          },
        }),
      }),
    }),
  },
  Date,
};

// Count header reads by wrapping getSheets on the spreadsheet object.
const originalGetSheets = spreadsheet.getSheets;
spreadsheet.getSheets = () => {
  readHeaderCalls += 1;
  return originalGetSheets();
};

vm.createContext(context);
vm.runInContext(code, context);

const assertions = [];
const check = (name, passed) => assertions.push([name, passed]);

// --- provisioning on first request ------------------------------------------
const first = JSON.parse(context.doGet({ parameter: {} }).text);
check('first request reports sheets ready', first.ok && first.data.sheetsReady === true);
check('first request created five sheets', sheets.length === 5);
check('first request has no drift', first.data.driftedSheets.length === 0);

// --- schema short-circuit ---------------------------------------------------
// The skeleton endpoint reports sheet state, so it reads headers by design.
// The saving is in provisioning: it must stop verifying once the marker is set.
const readsAfterFirst = readHeaderCalls;
const store = context.createSheetStore();
const createdSecond = context.provisionMissingSheets(store);
check(
  'provisioning skips verification once SCHEMA_READY is set',
  createdSecond.length === 0 && readHeaderCalls === readsAfterFirst
);
check('SCHEMA_READY marker was set', scriptProperties.SCHEMA_READY === '1');

// A real data action must not pay for a schema read at all.
delete scriptProperties.SCHEMA_READY;
context.provisionMissingSheets(store);
const readsAfterForced = readHeaderCalls;
context.provisionMissingSheets(store);
check(
  'repeated provisioning reads headers at most once',
  readHeaderCalls === readsAfterForced
);

// --- header drift is reported, never repaired --------------------------------
const members = sheets.find((s) => s.name === 'Members');
members.header.push('catatan');
members.rows.push(['m1', '+62811', 'Budi', 'h', 's', '0', '', 'aktif', 'x', '', 'VIP']);

delete scriptProperties.SCHEMA_READY;
const drifted = JSON.parse(context.doGet({ parameter: {} }).text);
check('drift detected', drifted.data.driftedSheets.includes('Members'));
check('drifted sheet still reports ready=false', drifted.data.sheetsReady === false);
check('drifted header was NOT rewritten', members.header.includes('catatan'));
check('row data survived drift', members.rows[0].length === members.header.length);

// --- session cleanup --------------------------------------------------------
const sessions = sheets.find((s) => s.name === 'Sessions');
sessions.rows.push(['dead1', 'm1', '2020-01-01T00:00:00.000Z', 'x']);
sessions.rows.push(['live1', 'm1', '2099-01-01T00:00:00.000Z', 'x']);
sessions.rows.push(['dead2', 'm1', '2020-01-01T00:00:00.000Z', 'x']);

const removedCount = context.bersihkanSesiKedaluwarsa();
check('cleanup removed both expired rows', removedCount === 2);
check('cleanup kept the live session', sessions.rows.length === 1);
check('cleanup kept the right row', sessions.rows[0][0] === 'live1');

// --- menu -------------------------------------------------------------------
context.onOpen();
check('menu registered', uiCalls.includes('addToUi'));
check('menu has the check item', uiCalls.some((c) => c.startsWith('item:Periksa sheet:')));

context.menuRingkasan();
check('summary alert shown', uiCalls.some((c) => c.includes('Ringkasan')));

context.menuPeriksaSheet();
check(
  'sheet check explains drift instead of silently fixing it',
  uiCalls.some((c) => c.includes('TIDAK diperbaiki otomatis'))
);

// --- trigger install --------------------------------------------------------
check('trigger installed once', context.pasangTriggerPembersihan() === 1);
check('trigger is not duplicated', context.pasangTriggerPembersihan() === 0);

// --- a sheet that exists but is blank must not be pinned as ready -------------
{
  const blankCtx = { ...context };
  const blankProps = { SPREADSHEET_ID: 'fake-spreadsheet' };
  const blankSheets = [];
  const mkBlank = (name) => {
    const s = {
      name,
      header: [],
      rows: [],
      getName: () => name,
      getLastRow: () => (s.header.length ? s.rows.length + 1 : 0),
      getLastColumn: () => s.header.length,
      getRange: () => ({
        getValues: () => [[], []],
        setValues: (v) => {
          s.header = v[0].slice();
        },
      }),
      appendRow: () => {},
      deleteRow: () => {},
    };
    return s;
  };
  const blankSpreadsheet = {
    getSheetByName: (n) => blankSheets.find((s) => s.name === n) || null,
    getSheets: () => blankSheets,
    insertSheet: (n) => {
      const s = mkBlank(n);
      blankSheets.push(s);
      return s;
    },
  };
  blankSheets.push(mkBlank('Members'));

  blankCtx.PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (k) => blankProps[k] ?? null,
      setProperty: (k, v) => {
        blankProps[k] = v;
      },
      deleteProperty: (k) => {
        delete blankProps[k];
      },
    }),
  };
  blankCtx.SpreadsheetApp = {
    getActiveSpreadsheet: () => null,
    openById: () => blankSpreadsheet,
    getUi: () => ui,
  };

  vm.createContext(blankCtx);
  vm.runInContext(code, blankCtx);

  const body = JSON.parse(blankCtx.doGet({ parameter: {} }).text);
  check(
    'blank existing sheet is reported as drifted, not missing',
    body.data.driftedSheets.includes('Members') && !body.data.missingSheets.includes('Members')
  );
  check(
    'a blank sheet does not pin SCHEMA_READY',
    blankProps.SCHEMA_READY === undefined
  );
}

// --- error mapping ----------------------------------------------------------
const noAction = JSON.parse(context.doPost({ parameter: {} }).text);
check('missing action rejected', noAction.ok === false && noAction.error.code === 'MISSING_ACTION');

// A lock failure happens while dependencies are built, before dispatch, so it
// must still come back as a JSON response rather than an uncaught exception.
{
  const lockedContext = { ...context };
  lockedContext.LockService = {
    getScriptLock: () => ({ tryLock: () => false, releaseLock() {} }),
  };
  vm.createContext(lockedContext);
  vm.runInContext(code, lockedContext);
  const body = JSON.parse(lockedContext.doGet({ parameter: {} }).text);
  check(
    'lock contention returns retryable LOCK_TIMEOUT, not an exception',
    body.ok === false && body.error.code === 'LOCK_TIMEOUT' && body.error.retryable === true
  );
}

// --- globals exposed --------------------------------------------------------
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
process.exit(failed ? 1 : 0);
