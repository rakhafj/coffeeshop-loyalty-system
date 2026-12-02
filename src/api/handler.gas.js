/**
 * Lapisan API: parsing request, dispatch aksi, dan pembentukan respons.
 *
 * Respons selalu HTTP 200 dengan field `ok`, karena Apps Script tidak
 * menanggapi preflight dan pemanggil tidak bisa mengandalkan status code.
 */
function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function ok(data) {
  return jsonResponse({ ok: true, data: data });
}

function fail(code, message, retryable) {
  var error = { code: code, message: message };
  if (retryable) error.retryable = true;
  return jsonResponse({ ok: false, error: error });
}

/**
 * Menerjemahkan kegagalan menjadi kode yang bisa diperiksa program.
 *
 * `LOCK_TIMEOUT` berarti ada penulisan lain yang sedang berjalan. Itu keadaan
 * normal di hari sibuk, bukan kerusakan, jadi pemanggil harus tahu bahwa
 * mencoba lagi adalah respons yang benar.
 */
function classify(error) {
  var message = String(error && error.message ? error.message : error);
  if (message === 'LOCK_TIMEOUT') {
    return { code: 'LOCK_TIMEOUT', message: 'Sedang ada penulisan lain, coba lagi', retryable: true };
  }
  return { code: 'INTERNAL_ERROR', message: message, retryable: false };
}

/**
 * Mengumpulkan parameter dari semua tempat Apps Script bisa menaruhnya.
 *
 * `e.parameter` hanya terisi bila body dikirim sebagai form-urlencoded. Bila
 * pemanggil mengirim JSON mentah, isinya kosong dan datanya ada di
 * `e.postData.contents`. Membaca keduanya membuat API tidak bergantung pada
 * satu bentuk body saja, dan frontend tetap memakai form-urlencoded agar
 * tidak memicu preflight.
 *
 * Yang sengaja belum didukung: `e.parameters`, yang menyimpan semua nilai
 * bila satu nama diulang (`?tag=a&tag=b`). `e.parameter` hanya mengambil
 * nilai pertama. Aksi yang ada sekarang semuanya menerima nilai tunggal, jadi
 * belum ada yang membutuhkannya; kalau nanti ada yang butuh (misalnya filter
 * banyak status), ambil dari `e.parameters` di sini, bukan di pemanggil.
 *
 * Catatan: `c` dan `sid` dicadangkan Apps Script. Memakainya sebagai nama
 * parameter dapat menghasilkan HTTP 405.
 */
export function parseParams(e) {
  var params = {};
  var source = (e && e.parameter) || {};
  Object.keys(source).forEach(function (key) {
    params[key] = source[key];
  });

  var contents = e && e.postData && e.postData.contents;
  if (contents && typeof contents === 'string') {
    try {
      var parsed = JSON.parse(contents);
      if (parsed && typeof parsed === 'object') {
        Object.keys(parsed).forEach(function (key) {
          if (params[key] === undefined) params[key] = parsed[key];
        });
      }
    } catch (error) {
      // Bukan JSON; biarkan parameter dari query string yang dipakai.
    }
  }

  return params;
}

/**
 * Membungkus seluruh penanganan request, termasuk penyusunan dependensi.
 *
 * Penyusunan dependensi ikut di dalam try karena di situlah kunci diambil.
 * Kalau hanya dispatch aksi yang dibungkus, kegagalan mendapatkan kunci akan
 * lolos sebagai exception tak tertangani, bukan sebagai respons JSON.
 */
export function runAction(params, buildDeps, defaultAction) {
  try {
    return handleRequest(params, buildDeps(), defaultAction);
  } catch (error) {
    var classified = classify(error);
    return fail(classified.code, classified.message, classified.retryable);
  }
}

export function handleRequest(params, deps, defaultAction) {
  var action = params.action || defaultAction;
  if (!action) {
    return fail('MISSING_ACTION', 'Parameter action wajib diisi');
  }

  try {
    if (action === 'skeleton') {
      return ok(deps.skeletonService.getSkeleton());
    }

    if (action === 'masuk') {
      var masuk = deps.authService.masuk({
        nomorHp: params.nomor_hp,
        pin: params.pin,
        nama: params.nama,
      });
      return masuk.ok ? ok(masuk.data) : fail(masuk.error.code, masuk.error.message);
    }

    if (action === 'profil') {
      var profil = deps.authService.profil({ token: params.token });
      return profil.ok ? ok(profil.data) : fail(profil.error.code, profil.error.message);
    }

    return fail('UNKNOWN_ACTION', 'Aksi tidak dikenal: ' + action);
  } catch (error) {
    var classified = classify(error);
    return fail(classified.code, classified.message, classified.retryable);
  }
}
