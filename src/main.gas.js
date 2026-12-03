import { createSheetStore } from './adapters/sheet-store.gas.js';
import { createPlatform } from './adapters/platform.gas.js';
import { createCrypto } from './adapters/crypto.gas.js';
import { createIdTokenVerifier, fetchTokenInfo } from './adapters/id-token.gas.js';
import { createAuthService } from './domain/auth.js';
import { createAdminService } from './domain/admin.js';
import { createPurchaseService } from './domain/purchase.js';
import { normalizePhone } from './domain/phone.js';
import { createSkeletonService } from './domain/skeleton.js';
import { checkSchema, SHEETS } from './domain/schema.js';
import { expiredSessionRows, summarize } from './domain/maintenance.js';
import { handleRequest, parseParams, runAction } from './api/handler.gas.js';

var SCHEMA_READY_KEY = 'SCHEMA_READY';

/**
 * Apps Script web app entry points.
 *
 * doGet exists so the deployment can be inspected straight from a browser.
 * doPost receives the real actions.
 *
 * Note: the manifest uses executeAs USER_DEPLOYING, so
 * Session.getActiveUser() returns the script owner, not the visitor. Never use
 * it to identify a Member; see ADR-0001.
 */
export function doGet(e) {
  return runAction(parseParams(e), buildDependencies, 'skeleton');
}

export function doPost(e) {
  return runAction(parseParams(e), buildDependencies);
}

/**
 * Provision any missing sheets, then return ready-to-use dependencies.
 *
 * The schema check is skipped once it has succeeded. Without that, every
 * request would read row 1 of all five sheets before doing anything, and Apps
 * Script quotas are counted per day.
 */
export function buildDependencies() {
  var store = createSheetStore();
  var platform = createPlatform();
  var crypto = createCrypto();

  platform.withLock(function () {
    provisionMissingSheets(store);
  });

  return {
    store: store,
    platform: platform,
    idTokenVerifier: createIdTokenVerifier({
      clientId: PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID'),
      fetchTokenInfo: fetchTokenInfo,
    }),
    adminService: createAdminService({ store: store }),
    purchaseService: createPurchaseService({
      store: store,
      clock: platform.clock,
      newId: platform.newId,
      normalizePhone: normalizePhone,
    }),
    skeletonService: createSkeletonService({
      store: store,
      clock: platform.clock,
      newId: platform.newId,
    }),
    authService: createAuthService({
      store: store,
      clock: platform.clock,
      newId: platform.newId,
      digest: crypto.digest,
      hashToken: crypto.hashToken,
    }),
  };
}

/**
 * Create only sheets that genuinely do not exist.
 *
 * A sheet that exists with a different header is left untouched. Overwriting
 * it would orphan the data below, and the shop owner edits these sheets
 * directly (ADR-0012).
 *
 * The SCHEMA_READY marker short-circuits the check, but it is only trusted as
 * long as every sheet is still there. If someone deletes a sheet the marker
 * would otherwise keep the application convinced it is healthy forever, and
 * every write would fail with "Unknown sheet". A cheap name check costs one
 * call and makes the marker self-healing.
 */
export function provisionMissingSheets(store) {
  var properties = PropertiesService.getScriptProperties();
  var markerSet = properties.getProperty(SCHEMA_READY_KEY) === '1';

  if (markerSet && store.hasAllSheets(Object.keys(SHEETS))) {
    return [];
  }

  var headers = store.readHeaders();
  var existing = Object.keys(headers);
  var result = checkSchema(headers, existing);
  var created = [];

  Object.keys(SHEETS).forEach(function (name) {
    if (result.missing[name]) {
      if (store.createSheet(name, SHEETS[name])) created.push(name);
    }
  });

  if (Object.keys(result.drifted).length === 0) {
    properties.setProperty(SCHEMA_READY_KEY, '1');
  } else {
    properties.deleteProperty(SCHEMA_READY_KEY);
  }

  return created;
}

// ---------------------------------------------------------------------------
// Spreadsheet menu. This is the one capability that genuinely requires a bound
// script. onOpen is a simple trigger and must not require authorization.
//
// Menu labels stay in Indonesian because the shop owner reads them; only the
// function names and code are English.
// ---------------------------------------------------------------------------

export function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Tatido')
    .addItem('Periksa sheet', 'checkSheetsMenu')
    .addItem('Bersihkan sesi kedaluwarsa', 'cleanSessionsMenu')
    .addItem('Ringkasan', 'summaryMenu')
    .addSeparator()
    .addItem('Buka aplikasi', 'openAppMenu')
    .addToUi();
}

export function checkSheetsMenu() {
  var store = createSheetStore();
  var platform = createPlatform();
  var lines = [];

  platform.withLock(function () {
    PropertiesService.getScriptProperties().deleteProperty(SCHEMA_READY_KEY);
    var created = provisionMissingSheets(store);
    if (created.length) {
      lines.push('Sheet dibuat: ' + created.join(', '));
    }

    var result = checkSchema(store.readHeaders());
    var missing = Object.keys(result.missing);
    var drifted = Object.keys(result.drifted);

    if (missing.length) {
      lines.push('Masih belum ada: ' + missing.join(', '));
    }
    if (drifted.length) {
      lines.push('');
      lines.push('Header berbeda, TIDAK diperbaiki otomatis:');
      drifted.forEach(function (name) {
        var expected = result.drifted[name].expected.join(', ');
        var actual = result.drifted[name].actual.join(', ') || '(kosong)';
        lines.push('- ' + name);
        lines.push('    seharusnya: ' + expected);
        lines.push('    sekarang  : ' + actual);
      });
      lines.push('');
      lines.push('Perbaiki manual, atau ganti nama sheet agar dibuat ulang.');
    }
    if (!created.length && !missing.length && !drifted.length) {
      lines.push('Semua sheet sudah sesuai.');
    }
  });

  SpreadsheetApp.getUi().alert(
    'Tatido — Periksa sheet',
    lines.join('\n'),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

export function cleanExpiredSessions() {
  var store = createSheetStore();
  var platform = createPlatform();
  var removed = 0;

  platform.withLock(function () {
    var rows = store.readRows('Sessions');
    var rowNumbers = expiredSessionRows(rows, platform.clock.now());
    removed = store.deleteRows('Sessions', rowNumbers);
  });

  return removed;
}

export function cleanSessionsMenu() {
  var removed = cleanExpiredSessions();
  SpreadsheetApp.getUi().alert(
    'Tatido — Sesi',
    removed ? removed + ' baris sesi kedaluwarsa dihapus.' : 'Tidak ada sesi kedaluwarsa.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

export function summaryMenu() {
  var store = createSheetStore();
  var summary = summarize({
    memberRows: store.readRows('Members'),
    purchaseRows: store.readRows('Purchases'),
    voucherRows: store.readRows('Vouchers'),
  });

  SpreadsheetApp.getUi().alert(
    'Tatido — Ringkasan',
    [
      'Member aktif     : ' + summary.activeMembers,
      'Total stamp      : ' + summary.totalStamp,
      'Voucher terbit   : ' + summary.vouchersIssued,
      'Voucher disahkan : ' + summary.vouchersRedeemed,
    ].join('\n'),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

export function openAppMenu() {
  var url = PropertiesService.getScriptProperties().getProperty('APP_URL');
  var ui = SpreadsheetApp.getUi();
  if (!url) {
    ui.alert('Tatido', 'Isi Script Property APP_URL dengan URL deployment aplikasi.', ui.ButtonSet.OK);
    return;
  }
  var html = HtmlService.createHtmlOutput(
    '<p><a href="' + url + '" target="_blank">Buka aplikasi Tatido</a></p>'
  )
    .setWidth(320)
    .setHeight(80);
  ui.showModalDialog(html, 'Buka aplikasi');
}

/**
 * Drop every granted authorization, so the next run asks again.
 *
 * Google does not re-prompt just because the manifest gained a scope: the
 * script keeps whatever was granted the first time it was authorized. After a
 * scope is added, the only reliable way to get the consent screen is to revoke
 * and run again. This exists so that step does not need the account settings
 * page.
 *
 * Run this, then run setupAuthorization. The prompt appears on that next run.
 */
export function resetAuthorization() {
  ScriptApp.invalidateAuth();
  Logger.log('Authorization revoked. Now run setupAuthorization to grant it again.');
  return 'revoked';
}

/**
 * One-time setup: request every scope the deployment needs, then report state.
 *
 * Run this once from the Apps Script editor after deploying. It exists because
 * the web app runs as the owner, so the scopes are granted for the whole
 * script — and the one people forget is `UrlFetchApp`, which is only requested
 * the first time something actually calls it. Without running this, the first
 * admin sign-in fails with an authorization error instead of a useful message.
 */
export function setupAuthorization() {
  var lines = [];

  try {
    // A deliberately invalid token: any answer at all proves the endpoint is
    // reachable and that the external_request scope has been granted.
    fetchTokenInfo('probe');
    lines.push('Google tokeninfo reachable: yes');
  } catch (error) {
    lines.push('Could not reach Google tokeninfo: ' + error.message);
  }

  var clientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  lines.push('GOOGLE_CLIENT_ID: ' + (clientId ? 'set' : 'MISSING'));

  var hasSpreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  lines.push('SPREADSHEET_ID: ' + (hasSpreadsheetId ? 'set' : 'MISSING'));

  try {
    var store = createSheetStore();
    var created = provisionMissingSheets(store);
    lines.push(created.length ? 'Sheets created: ' + created.join(', ') : 'Sheets already present');

    var admins = store.readRows('Admins');
    var active = admins.filter(function (row) {
      var value = String(row.aktif === undefined ? '' : row.aktif).trim().toLowerCase();
      return value === '' || ['1', 'true', 'ya', 'yes', 'y'].indexOf(value) !== -1;
    });
    lines.push('Admins registered: ' + admins.length + ' (' + active.length + ' active)');
    if (!active.length) {
      lines.push('Add at least one row to the Admins sheet before signing in.');
    }
  } catch (error) {
    lines.push('Sheet check failed: ' + error.message);
  }

  var report = lines.join('\n');
  Logger.log(report);
  return report;
}

/**
 * Install the hourly session cleanup trigger. Idempotent: it will not add a
 * second trigger when one already exists.
 */
export function installCleanupTrigger() {
  var existing = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'cleanExpiredSessions';
  });
  if (existing.length) return 0;

  ScriptApp.newTrigger('cleanExpiredSessions').timeBased().everyHours(1).create();
  return 1;
}
