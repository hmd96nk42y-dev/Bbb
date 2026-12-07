/* The adapter for one family of Sk's builds (the "La Cave" skeleton: a 3D room, three pickers, a table sheet, a hold
   form, tickets, a menu). Part one of two: what must be in place before the build's first script runs.
   Loaded in test and live mode only (web/engine/boot.js). In demo mode the build runs exactly as Sk wrote it.

   Nothing about a venue is written here, and no build is named: which parts of THIS build are not offered yet, and
   what they are called in its code, is read from the build's own wiring (BUBL.wiring, written into the build's page
   from its description in tests/design/builds/).

   CLAUDE.md rule 5: the page only offers what BUBL really does. A part of the design whose back end is not wired yet
   is hidden, never faked. As a part is wired, its line comes out of the build's wiring. */
(function (root) {
  'use strict';
  var B = root.BUBL || {}, W = B.wiring || {}, doc = root.document;
  if (!B.live || !B.page) return;

  /* 1. what is not offered yet is hidden before anything is drawn */
  var gates = Object.assign({}, W.not_yet || {}), page = B.page, hold = W.hold;
  /* Holding a table is offered where the venue's own profile says a table is held without a deposit and gives its
     arrival times, and only on the test site until Sk says go-live. (A hold with a deposit needs the payment
     screens, which this family of build does not have wired.) */
  if (hold && hold.gate && B.mode === 'test' && (page.rules || {}).table_hold === 'without_deposit' &&
      (page.sessions || []).some(function (s) { return (s.arrival_slots || []).length; })) delete gates[hold.gate];
  var hide = Object.keys(gates).map(function (k) { return gates[k]; }).filter(Boolean);
  /* how the page closes up around a hidden part: said by the build, part by part, and used only while that part is hidden */
  var around = W.not_yet_layout || {}, layout = Object.keys(around).filter(function (k) { return k in gates; }).map(function (k) { return around[k]; }).join('');
  if (hide.length || layout) {
    var st = doc.createElement('style'); st.id = 'not-yet-css';
    st.textContent = (hide.length ? hide.join(',') + '{display:none!important}' : '') + layout;
    doc.head.appendChild(st);
  }

  /* 2. what the 3D room says that would open a part not offered yet never reaches the page.
        This listener is the first on the page, so it is asked first. */
  var blocked = W.room_messages_not_yet || [];
  if (blocked.length) root.addEventListener('message', function (ev) {
    var d = ev.data; if (d && typeof d.type === 'string' && blocked.indexOf(d.type) > -1) ev.stopImmediatePropagation();
  }, true);

  /** The same question, for code: is this part offered here? */
  B.offered = function (k) { return !(k in gates); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
