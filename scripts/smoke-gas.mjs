import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const code = await readFile('dist/apps-script/Code.gs', 'utf8');

const stores = new Map();
const scriptProperties = { SPREADSHEET_ID: 'fake-spreadsheet' };

function makeSheet(name) {
  const sheet = {
    name,
    header: [],
    rows: [],
    getName: () => name,
    getLastRow: () => sheet.header.length ? sheet.rows.length + 1 : 0,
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

for (const name of ['Members', 'Purchases', 'Vouchers', 'Admins', 'Sessions']) {
  const s = makeSheet(name);
  sheets.push(s);
}
stores.set('fake-spreadsheet', spreadsheet);

const context = {
  console,
  Logger: { log() {} },
  PropertiesService: {
    getScriptProperties: () => ({ getProperty: (k) => scriptProperties[k] || null }),
  },
  SpreadsheetApp: { openById: () => spreadsheet },
  Utilities: { getUuid: () => crypto.randomUUID() },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
  ContentService: {
    MimeType: { JSON: 'application/json' },
    createTextOutput: (text) => ({ text, setMimeType() { return this; } }),
  },
  Date,
};

vm.createContext(context);
vm.runInContext(code, context);

const provisioned = context.provisionSheets();
console.log('provisionSheets ->', JSON.stringify(provisioned));

const response = context.doGet({ parameter: {} });
const body = JSON.parse(response.text);
console.log('doGet            ->', JSON.stringify(body, null, 2));

const noAction = JSON.parse(context.doPost({ parameter: {} }).text);
console.log('doPost no action ->', JSON.stringify(noAction));

const unknown = JSON.parse(context.doPost({ parameter: { action: 'nope' } }).text);
console.log('doPost unknown   ->', JSON.stringify(unknown));

const assertions = [
  ['sheets ready after provisioning', body.ok === true && body.data.sheetsReady === true],
  ['cycle is TATIDO', body.data.cycle === 'TATIDO'],
  ['request id is a uuid', /^[0-9a-f-]{36}$/.test(body.data.requestId)],
  ['missing action rejected', noAction.ok === false && noAction.error.code === 'MISSING_ACTION'],
  ['unknown action rejected', unknown.ok === false && unknown.error.code === 'UNKNOWN_ACTION'],
  [
    'domain functions exposed as globals',
    typeof context.stampedPurchases === 'function' &&
      typeof context.totalStampOf === 'function' &&
      typeof context.provisionSheets === 'function',
  ],
  [
    'stampedPurchases reads sheet-shaped rows',
    JSON.stringify(context.stampedPurchases([{ jumlah_stamp: '3' }])[0].letters) ===
      JSON.stringify(['T', 'A', 'T']),
  ],
  [
    'parseParams reads form-urlencoded parameters',
    context.parseParams({ parameter: { action: 'skeleton' } }).action === 'skeleton',
  ],
  [
    'parseParams reads a JSON body',
    context.parseParams({ parameter: {}, postData: { contents: '{"action":"skeleton"}' } })
      .action === 'skeleton',
  ],
  [
    'parseParams tolerates a malformed body',
    context.parseParams({ parameter: { action: 'x' }, postData: { contents: '{oops' } })
      .action === 'x',
  ],
];

let failed = 0;
for (const [name, passed] of assertions) {
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}`);
  if (!passed) failed += 1;
}
process.exit(failed ? 1 : 0);
