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

function fail(code, message) {
  return jsonResponse({ ok: false, error: { code: code, message: message } });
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

export function handleRequest(params, deps, defaultAction) {
  var action = params.action || defaultAction;
  if (!action) {
    return fail('MISSING_ACTION', 'Parameter action wajib diisi');
  }

  try {
    if (action === 'skeleton') {
      return ok(deps.skeletonService.getSkeleton());
    }
    return fail('UNKNOWN_ACTION', 'Aksi tidak dikenal: ' + action);
  } catch (error) {
    return fail('INTERNAL_ERROR', String(error && error.message ? error.message : error));
  }
}
