import { createSheetStore } from './adapters/sheet-store.gas.js';
import { createPlatform } from './adapters/platform.gas.js';
import { createCrypto } from './adapters/crypto.gas.js';
import { createAuthService } from './domain/auth.js';
import { createSkeletonService } from './domain/skeleton.js';
import { checkSchema, SHEETS } from './domain/schema.js';
import { expiredSessionRows, summarize } from './domain/maintenance.js';
import { handleRequest, parseParams, runAction } from './api/handler.gas.js';

var SCHEMA_READY_KEY = 'SCHEMA_READY';

/**
 * Titik masuk web app Apps Script.
 *
 * doGet dipakai agar walking skeleton bisa diperiksa langsung dari browser
 * dengan membuka URL deployment. doPost menerima aksi sebenarnya.
 *
 * Catatan: manifest memakai executeAs USER_DEPLOYING, sehingga
 * Session.getActiveUser() akan mengembalikan pemilik skrip, bukan pengunjung.
 * Jangan pernah memakainya untuk mengidentifikasi Member; lihat ADR-0001.
 */
export function doGet(e) {
  return runAction(parseParams(e), buildDependencies, 'skeleton');
}

export function doPost(e) {
  return runAction(parseParams(e), buildDependencies);
}

/**
 * Memasang sheet yang belum ada, lalu mengembalikan dependensi siap pakai.
 *
 * Pemeriksaan skema di-skip setelah sekali berhasil. Tanpa skip ini setiap
 * request membaca baris pertama dari kelima sheet sebelum melakukan apa pun,
 * dan kuota Apps Script dihitung per hari.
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
 * Hanya membuat sheet yang benar-benar belum ada.
 *
 * Sheet yang ada tetapi headernya berbeda tidak disentuh. Menimpanya akan
 * membuat data di bawahnya kehilangan kolom, dan pemilik kedai mengedit
 * sheet ini langsung.
 */
export function provisionMissingSheets(store) {
  var properties = PropertiesService.getScriptProperties();
  if (properties.getProperty(SCHEMA_READY_KEY) === '1') return [];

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
  }

  return created;
}

// ---------------------------------------------------------------------------
// Menu spreadsheet. Ini satu-satunya kemampuan yang benar-benar hanya bisa
// dilakukan skrip terikat pada spreadsheet. onOpen adalah simple trigger dan
// tidak boleh meminta otorisasi.
// ---------------------------------------------------------------------------

export function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Tatido')
    .addItem('Periksa sheet', 'menuPeriksaSheet')
    .addItem('Bersihkan sesi kedaluwarsa', 'menuBersihkanSesi')
    .addItem('Ringkasan', 'menuRingkasan')
    .addSeparator()
    .addItem('Buka aplikasi', 'menuBukaAplikasi')
    .addToUi();
}

export function menuPeriksaSheet() {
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

  SpreadsheetApp.getUi().alert('Tatido — Periksa sheet', lines.join('\n'), SpreadsheetApp.getUi().ButtonSet.OK);
}

export function bersihkanSesiKedaluwarsa() {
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

export function menuBersihkanSesi() {
  var removed = bersihkanSesiKedaluwarsa();
  SpreadsheetApp.getUi().alert(
    'Tatido — Sesi',
    removed
      ? removed + ' baris sesi kedaluwarsa dihapus.'
      : 'Tidak ada sesi kedaluwarsa.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

export function menuRingkasan() {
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
      'Voucher disahkan : ' + summary.vouchersDisahkan,
    ].join('\n'),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

export function menuBukaAplikasi() {
  var url = PropertiesService.getScriptProperties().getProperty('APP_URL');
  var ui = SpreadsheetApp.getUi();
  if (!url) {
    ui.alert(
      'Tatido',
      'Isi Script Property APP_URL dengan URL deployment aplikasi.',
      ui.ButtonSet.OK
    );
    return;
  }
  var html = HtmlService.createHtmlOutput(
    '<p><a href="' + url + '" target="_blank">Buka aplikasi Tatido</a></p>'
  ).setWidth(320).setHeight(80);
  ui.showModalDialog(html, 'Buka aplikasi');
}

/**
 * Memasang trigger pembersihan sesi tiap jam. Idempoten: tidak menambah
 * trigger kedua bila sudah ada.
 */
export function pasangTriggerPembersihan() {
  var existing = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'bersihkanSesiKedaluwarsa';
  });
  if (existing.length) return 0;

  ScriptApp.newTrigger('bersihkanSesiKedaluwarsa').timeBased().everyHours(1).create();
  return 1;
}
