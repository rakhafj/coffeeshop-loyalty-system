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
