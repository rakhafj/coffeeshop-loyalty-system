/**
 * API layer: request parsing, action dispatch, response shaping.
 *
 * Responses are always HTTP 200 with an `ok` field, because Apps Script does
 * not answer preflight requests and callers cannot rely on status codes.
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
 * Translate a failure into a code a program can check.
 *
 * `LOCK_TIMEOUT` means another write is in progress. That is a normal state on
 * a busy day, not a fault, so the caller must know that retrying is the right
 * response.
 */
function classify(error) {
  var message = String(error && error.message ? error.message : error);
  if (message === 'LOCK_TIMEOUT') {
    return { code: 'LOCK_TIMEOUT', message: 'Another write is in progress, retry', retryable: true };
  }
  return { code: 'INTERNAL_ERROR', message: message, retryable: false };
}

/**
 * Collect parameters from every place Apps Script may put them.
 *
 * `e.parameter` is only populated when the body is form-urlencoded. If the
 * caller sends raw JSON, it stays empty and the data is in
 * `e.postData.contents`. Reading both keeps the API independent of one body
 * shape, while the frontend keeps using form-urlencoded so it does not trigger
 * a preflight.
 *
 * Deliberately unsupported: `e.parameters`, which keeps every value when a
 * name is repeated (`?tag=a&tag=b`). `e.parameter` only keeps the first. Every
 * action today takes single values, so nothing needs it yet; when something
 * does (a multi-status filter, say), read `e.parameters` here rather than in
 * the caller.
 *
 * Note: `c` and `sid` are reserved by Apps Script. Using them as parameter
 * names can produce an HTTP 405.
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
      // Not JSON; fall back to the query-string parameters.
    }
  }

  return params;
}

/**
 * Wrap the whole request, including building dependencies.
 *
 * Building dependencies is inside the try because that is where the lock is
 * taken. If only action dispatch were wrapped, failing to acquire the lock
 * would escape as an unhandled exception instead of a JSON response.
 *
 * The action itself also runs inside the lock. Provisioning was previously the
 * only thing locked, which left the read-then-write in signIn unprotected: two
 * concurrent registrations of one phone number both saw "no Member" and both
 * inserted, producing duplicates. Apps Script has no transactions, so the lock
 * has to span the whole read-modify-write, not just the write.
 */
export function runAction(params, buildDeps, defaultAction) {
  try {
    var deps = buildDeps();
    return deps.platform.withLock(function () {
      return handleRequest(params, deps, defaultAction);
    });
  } catch (error) {
    var classified = classify(error);
    return fail(classified.code, classified.message, classified.retryable);
  }
}

/**
 * Resolve the Admin for a request from its own ID token.
 *
 * Every admin request carries a token; there is no admin session to expire or
 * to leak (ADR-0002). Returns either `{ ok: true, admin }` or a failure
 * envelope ready to return to the caller.
 */
function requireAdmin(deps, params) {
  if (!deps.idTokenVerifier || !deps.adminService) {
    return {
      ok: false,
      response: fail('ADMIN_NOT_CONFIGURED', 'Admin sign-in is not configured'),
    };
  }

  var verified = deps.idTokenVerifier.verify(params.id_token);
  if (!verified.ok) {
    return { ok: false, response: fail(verified.code, verified.message) };
  }

  var authorised = deps.adminService.verify({ email: verified.email });
  if (!authorised.ok) {
    return {
      ok: false,
      response: fail(authorised.error.code, authorised.error.message),
    };
  }

  return { ok: true, admin: authorised.data.admin };
}

export function handleRequest(params, deps, defaultAction) {
  var action = params.action || defaultAction;
  if (!action) {
    return fail('MISSING_ACTION', 'The action parameter is required');
  }

  try {
    if (action === 'skeleton') {
      return ok(deps.skeletonService.getSkeleton());
    }

    if (action === 'signIn') {
      var result = deps.authService.signIn({
        phone: params.phone,
        pin: params.pin,
        name: params.name,
      });
      return result.ok ? ok(result.data) : fail(result.error.code, result.error.message);
    }

    if (action === 'profile') {
      var profile = deps.authService.profile({ token: params.token });
      return profile.ok ? ok(profile.data) : fail(profile.error.code, profile.error.message);
    }

    // --- admin actions: each carries its own Google ID token -----------------

    if (action === 'adminMe') {
      var who = requireAdmin(deps, params);
      return who.ok ? ok({ admin: who.admin }) : who.response;
    }

    if (action === 'findMember') {
      var finder = requireAdmin(deps, params);
      if (!finder.ok) return finder.response;

      var found = deps.purchaseService.findMemberByPhone({ phone: params.phone });
      return found.ok ? ok(found.data) : fail(found.error.code, found.error.message);
    }

    if (action === 'recordPurchase') {
      var recorder = requireAdmin(deps, params);
      if (!recorder.ok) return recorder.response;

      var recorded = deps.purchaseService.record({
        memberId: params.member_id,
        amount: params.amount,
        recordedBy: recorder.admin.email,
      });
      return recorded.ok ? ok(recorded.data) : fail(recorded.error.code, recorded.error.message);
    }

    return fail('UNKNOWN_ACTION', 'Unknown action: ' + action);
  } catch (error) {
    var classified = classify(error);
    return fail(classified.code, classified.message, classified.retryable);
  }
}
