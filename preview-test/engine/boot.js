/* Starts a venue's page.
   In demo mode the page starts at once, on the simulated data written in its skin, exactly as Sk's build did.
   In test and live mode the venue's own facts are asked for first (its nights, tiers, tables and rules, as they stand
   in BUBL's database right now), and the page starts once they are here: BUBL.page holds them.
   Nothing about a venue is written in this file. */
(function (root) {
  'use strict';
  var B = root.BUBL = root.BUBL || {};

  /** Loads the skin's scripts together and runs them in the order given, as if they were written in the page. */
  function run(list) {
    list.forEach(function (src) { var s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s); });
  }

  /** In test and live mode a build that names its family is run with that family's adapter (families/<family>/):
      early.js before the skin's first script, wire.js just before the script the build's wiring names (the one that
      draws the page for the first time). The adapter fills the build's own lists from B.page. In demo mode it is
      never loaded. Which family, and where, is said by the build's page; no venue is named here or there. */
  function withFamily(opts) {
    var family = opts.family, skin = opts.skin.slice();
    if (!family || !/^[a-z0-9-]+$/.test(family)) return skin;
    var at = skin.indexOf((opts.wiring || {}).before);
    skin.splice(at < 0 ? skin.length : at, 0, '../engine/families/' + family + '/wire.js', '../engine/families/' + family + '/hold.js');
    skin.unshift('../engine/families/' + family + '/early.js');
    return skin;
  }

  /** The adapter switch. A build whose own page names no family still runs on its older wiring, exactly as before.
      Such a page can be handed a family and its wiring by the page's settings instead (config.js: adapter: { family,
      wiring }), so the family's adapter can be tried on that build beside its older wiring. Only the local stage's
      proof ever writes that setting (tests/stage/): a published page's settings never carry it, so the switch is off
      there. A page that names its own family is never switched. */
  function switched(opts) {
    var sw = (root.BUBL_CONFIG || {}).adapter;
    if (opts.family || !sw || typeof sw !== 'object' || typeof sw.family !== 'string' || !sw.wiring || typeof sw.wiring !== 'object') return opts;
    return { skin: opts.skin, family: sw.family, wiring: sw.wiring };
  }

  /** opts.skin: the skin's scripts, in order. opts.family, opts.wiring: see withFamily. */
  B.start = function (opts) {
    if (!B.live) { run(opts.skin); return; }
    opts = switched(opts);
    var wait = 1500, note = null;
    function say(text) {
      if (!note) {
        note = document.createElement('p'); note.setAttribute('role', 'status');
        note.style.cssText = 'position:fixed;left:0;right:0;top:46%;margin:0;padding:0 28px;text-align:center;z-index:9999;color:rgba(255,255,255,.72);font:500 15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif';
        document.body.appendChild(note);
      }
      note.textContent = text;
    }
    (async function ask() {
      var r = await B.venue();
      if (r.ok && !(r.events || []).some(function (e) { return !e.over; }) && !(r.sessions || []).length) { say('No nights are on sale yet. Check back soon.'); return; }
      if (r.ok) { if (note) note.remove(); B.page = r; B.wiring = opts.wiring || null; run(withFamily(opts)); return; }
      /* no answer: say so quietly, and keep trying. The page never starts on made-up data. */
      say(r.code === 'not_found' ? 'This venue is not open on BUBL yet.' : 'Can’t reach BUBL just now. Trying again…');
      if (r.code === 'not_found') return;
      setTimeout(ask, wait); wait = Math.min(wait * 2, 12000);
    })();
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
