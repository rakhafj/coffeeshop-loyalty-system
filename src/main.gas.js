import { createSheetStore } from './adapters/sheet-store.gas.js';
import { createPlatform } from './adapters/platform.gas.js';
import { createSkeletonService } from './domain/skeleton.js';
import { SHEETS, missingSheets } from './domain/schema.js';
import { handleRequest } from './api/handler.gas.js';

/**
 * Titik masuk web app Apps Script.
 *
 * doGet dipakai agar walking skeleton bisa diperiksa langsung dari browser
 * dengan membuka URL deployment. doPost menerima aksi sebenarnya.
 */
export function doGet(e) {
  var params = (e && e.parameter) || {};
  return handleRequest(params, buildDependencies(), 'skeleton');
}

export function doPost(e) {
  var params = (e && e.parameter) || {};
  return handleRequest(params, buildDependencies());
}

/**
 * Memasang sheet yang belum ada, lalu mengembalikan dependensi siap pakai.
 *
 * Dijalankan pada setiap request, di dalam kunci. Tanpa ini, pemasangan
 * sheet bergantung pada seseorang menjalankan fungsi manual dari editor,
 * dan aplikasi dianggap belum siap sampai langkah manual itu dilakukan.
 */
export function buildDependencies() {
  var store = createSheetStore();
  var platform = createPlatform();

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
  };
}

function provisionMissingSheets(store) {
  var missing = missingSheets(store.readHeaders());
  Object.keys(SHEETS).forEach(function (name) {
    if (missing[name]) {
      store.ensureSheet(name, SHEETS[name]);
    }
  });
}

/**
 * Tetap disediakan agar pemilik kedai bisa memasang sheet lebih dulu
 * lewat editor, misalnya saat menyiapkan spreadsheet baru.
 */
export function provisionSheets() {
  var platform = createPlatform();
  var store = createSheetStore();
  var created = [];

  platform.withLock(function () {
    var missing = missingSheets(store.readHeaders());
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
