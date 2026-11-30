/* OPS's line to BUBL's back end: the `ops` function (packages/core/ops_http.ts).
   The page says which venue it is and what it wants; who is asking is read from their staff sign-in by the back end.
   Built on the same client as the guest app (web/engine/api.js): one sign-in, one way of calling. */
(function (root) {
  'use strict';
  var B = root.BUBL = root.BUBL || {};
  var cfg = root.BUBL_CONFIG || {};
  /** POST …/ops/<door>. Always answers { ok:true, … } or { ok:false, code, reason }. Never throws. */
  B.ops = function (door, body) { return B.call('ops', door, Object.assign({ venue: cfg.venue }, body || {})); };
  /** The night as this person's role may see it. */
  B.opsNight = function (serviceId) { return B.ops('night', serviceId ? { service: serviceId } : {}); };
  // A night picked by hand is remembered for this tab, so that a reload stays on it. It is forgotten after twelve
  // hours: by then another night may be the live one, and the page goes back to choosing as the back end does.
  var PICK = 'bubl.ops.night';
  B.opsPickNight = function (serviceId) { try { sessionStorage.setItem(PICK, JSON.stringify({ id: serviceId, at: Date.now() })); } catch (_) {} };
  B.opsPickedNight = function () {
    try { var p = JSON.parse(sessionStorage.getItem(PICK) || 'null'); if (p && p.id && Date.now() - p.at < 12 * 3600 * 1000) return p.id; sessionStorage.removeItem(PICK); } catch (_) {}
    return null;
  };
  B.opsForgetNight = function () { try { sessionStorage.removeItem(PICK); } catch (_) {} };
})(typeof globalThis !== 'undefined' ? globalThis : this);
