import { createSheetStore } from './adapters/sheet-store.gas.js';
import { createPlatform } from './adapters/platform.gas.js';
import { createSkeletonService } from './domain/skeleton.js';
import { SHEETS, missingSheets } from './domain/schema.js';
import { handleRequest } from './api/handler.gas.js';

/**
 * Titik masuk web app Apps Script.
 *
 * doGet dipakai agar walking skeleton bisa diperiksa lewat browser.
 * doPost menerima semua aksi sebenarnya, dengan body form-encoded.
 */
export function doGet(e) {
  var params = (e && e.parameter) || {};
  return handleRequest(params, buildDependencies(), 'skeleton');
}

export function doPost(e) {
  var params = (e && e.parameter) || {};
  return handleRequest(params, buildDependencies());
}

export function buildDependencies() {
  var store = createSheetStore();
  var platform = createPlatform();

  return {
    store: store,
    platform: platform,
    skeletonService: createSkeletonService({
      store: store,
      clock: platform.clock,
      newId: platform.newId,
    }),
  };
}

/**
 * Memasang kelima sheet. Idempoten: aman dijalankan berulang kali.
 * Dipanggil dari editor Apps Script setelah SPREADSHEET_ID diisi.
 */
export function provisionSheets() {
  var platform = createPlatform();
  var store = createSheetStore();
  var missing = missingSheets(store.readHeaders());
  var created = [];

  platform.withLock(function () {
    Object.keys(SHEETS).forEach(function (name) {
      if (missing[name]) {
        store.ensureSheet(name, SHEETS[name]);
        created.push(name);
      }
    });
  });

  Logger.log(created.length ? 'Sheet dibuat: ' + created.join(', ') : 'Semua sheet sudah ada');
  return created;
}
