import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

/**
 * Lingkungan Apps Script tiruan untuk menjalankan dist/apps-script/Code.gs
 * di Node. Dipakai bersama oleh smoke test dan dev server, supaya keduanya
 * tidak perlahan-lahan menyimpang.
 *
 * Ini bukan pengganti spreadsheet sungguhan: yang diuji di sini adalah
 * logika kita sendiri, bukan perilaku SpreadsheetApp.
 */

export function createFakeSpreadsheet() {
  const sheets = [];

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
              const row = sheet.rows[r - 2 + i];
              if (!row) continue;
              out.push(row.slice(c - 1, c - 1 + nc));
            }
            return out;
          },
          // Write at the requested position, like the real API. Writing every
          // value into the header made cell updates corrupt the sheet while
          // still looking like they worked.
          setValues(values) {
            values.forEach((rowValues, rowOffset) => {
              const sheetRow = r + rowOffset;
              if (sheetRow === 1) {
                sheet.header = rowValues.slice();
                return;
              }
              const target = sheet.rows[sheetRow - 2];
              if (!target) {
                sheet.rows[sheetRow - 2] = [];
              }
              rowValues.forEach((value, colOffset) => {
                sheet.rows[sheetRow - 2][c - 1 + colOffset] = value;
              });
            });
          },
        };
      },
      appendRow(values) {
        sheet.rows.push(values.slice());
      },
      deleteRow(rowNumber) {
        sheet.rows.splice(rowNumber - 2, 1);
      },
    };
    return sheet;
  }

  return {
    sheets,
    getSheetByName: (name) => sheets.find((s) => s.name === name) || null,
    getSheets: () => sheets,
    insertSheet: (name) => {
      const s = makeSheet(name);
      sheets.push(s);
      return s;
    },
    addSheet: (name) => {
      const existing = sheets.find((s) => s.name === name);
      if (existing) return existing;
      const s = makeSheet(name);
      sheets.push(s);
      return s;
    },
  };
}

export function createFakeProperties(initial = {}) {
  const values = { ...initial };
  return {
    values,
    api: {
      getProperty: (key) => values[key] ?? null,
      setProperty: (key, value) => {
        values[key] = value;
      },
      deleteProperty: (key) => {
        delete values[key];
      },
    },
  };
}

/**
 * Memuat Code.gs hasil build ke dalam konteks baru dengan global Apps Script
 * tiruan.
 *
 * Opsi `lockFails` memaksa tryLock gagal, untuk menguji kontensi.
 */
export async function loadGasBundle(options = {}) {
  const {
    source,
    properties = {},
    spreadsheet: providedSpreadsheet,
    lockFails = false,
    activeSpreadsheet = null,
  } = options;

  const code = source ?? (await readFile('dist/apps-script/Code.gs', 'utf8'));
  const spreadsheet = providedSpreadsheet ?? createFakeSpreadsheet();
  const props = createFakeProperties(properties);
  const uiCalls = [];
  const installedTriggers = [];
  let revokedAuth = 0;
  const alerts = [];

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
      alerts.push(args);
      uiCalls.push(`alert:${args[0]}`);
      return true;
    },
    ButtonSet: { OK: 'OK' },
    showModalDialog: (html, title) => uiCalls.push(`modal:${title}`),
  };

  const context = {
    console,
    Logger: { log() {} },
    PropertiesService: { getScriptProperties: () => props.api },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => activeSpreadsheet,
      openById: () => spreadsheet,
      getUi: () => ui,
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      // Utilities.computeDigest mengembalikan array byte bertanda; tiru
      // bentuk itu agar adaptor kripto menguji jalur yang sama.
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest: (_algo, text) => {
        const hash = createHash('sha256').update(String(text), 'utf8').digest();
        return Array.from(hash, (b) => (b > 127 ? b - 256 : b));
      },
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => !lockFails,
        releaseLock() {},
      }),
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
      invalidateAuth: () => {
        revokedAuth += 1;
        return undefined;
      },
      newTrigger: (handler) => ({
        timeBased: () => ({
          everyHours: () => ({
            create: () => {
              installedTriggers.push({ getHandlerFunction: () => handler });
              return {};
            },
          }),
        }),
      }),
    },
    Date,
  };

  vm.createContext(context);
  vm.runInContext(code, context);

  return {
    context,
    spreadsheet,
    props,
    uiCalls,
    alerts,
    installedTriggers,
    code,
    authRevokedTimes: () => revokedAuth,
  };
}

/** Menjalankan handler dan membawa hasilnya sebagai objek, bukan teks. */
export function callGas(context, fnName, event) {
  const response = context[fnName](event);
  return JSON.parse(response.text);
}
