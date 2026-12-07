/* The adapter for one family of Sk's builds. Part three: holding a table for real, at a venue whose own profile says
   a table is held WITHOUT a deposit (the venue's setting "table_hold"). Runs in test mode only, and only when the
   build's wiring describes its hold form.

   Sk's form is unchanged: full name, mobile number, the terms tick, his button. What happens behind the button is real:
     1. a first look at the name (a first and a family name) and the number, checked for its own country;
     2. the phone is proven with a code sent by text. The six boxes are drawn with the build's OWN code-screen styles
        (the ones its invitation already carries), inside the same card, with the words BUBL uses everywhere today;
     3. BUBL's server checks the name and saves the guest, once. No email is asked where the venue does not ask for one;
     4. the table is held in the database, with no payment. The minimum and the arrive-by time come back from there.
   Then the build's own "your table" code runs, so every screen after it is still Sk's. "Change" gives the table back
   for real before the build lets go of it on the page.

   Nothing about a venue is written here and no build is named: the form's places, and what the build calls its
   functions, come from the build's wiring. Nothing here decides a price or a time. */
(function (root) {
  'use strict';
  var B = root.BUBL || {}, P = B.page, W = B.wiring || {}, N = W.names || {}, H = W.hold, F = B.family, doc = root.document;
  if (!B.live || !P || !H || !F || !B.offered || !B.offered(H.gate)) return;
  var form = H.form || {}, C = H.code || {};

  var plain = function (n) { return typeof n === 'string' && /^[A-Za-z_$][\w$]*$/.test(n); };
  function G(k) { var n = N[k]; if (!plain(n)) return undefined; try { return Function('return typeof ' + n + '==="undefined"?undefined:' + n)(); } catch (_) { return undefined; } }
  function put(k, v) { var n = N[k]; if (!plain(n)) return false; try { Function('v', n + '=v')(v); return true; } catch (_) { return false; } }
  var call = function (k) { var f = G(k); return typeof f === 'function' ? f.apply(null, [].slice.call(arguments, 1)) : undefined; };
  var q = function (sel, r) { try { return sel ? (r || doc).querySelector(sel) : null; } catch (_) { return null; } };
  var qa = function (sel, r) { try { return sel ? [].slice.call((r || doc).querySelectorAll(sel)) : []; } catch (_) { return []; } };
  var cls = function (k) { return typeof C[k] === 'string' && /^[\w-]+$/.test(C[k]) ? C[k] : 'x-' + k; };
  var noop = function () {};
  var S = G('state') || {};

  /* parts shown after a hold that are not offered yet do not start their simulation */
  (H.after || []).forEach(function (a) { if (a && !B.offered(a.gate)) put(a.name, noop); });

  var modal = q(form.modal), card = q(form.card), cta = q(form.cta), err = q(form.error), nameIn = q(form.name), phoneIn = q(form.phone), terms = q(form.terms);
  if (!modal || !card || !cta || !err || !nameIn || !phoneIn || !terms) return;
  var SHOWN = form.shown || 'show', BAD = form.bad || 'err', missingText = err.textContent, label = cta.textContent;
  var open = function () { return modal.classList.contains(SHOWN); };

  /* ---- words: the ones BUBL's pages use today ---- */
  var NAME_TWO = 'Add your full name, as on your ID: first and family name.';
  var SAYS = { taken: 'That table was just taken. Pick another one.', table_limit: 'This number already has a table on this night.', not_on_sale: 'This night is not on sale.', ended: 'This night is over.' };
  function nameTwo(n) {
    var w = String(n || '').normalize('NFKC').trim().split(/\s+/).filter(function (x) { return /\p{L}/u.test(x); });
    return w.length >= 2 || (w.length === 1 && /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]{2,}$/u.test(w[0]));
  }
  function say(msg, el) { err.textContent = msg; err.classList.add(SHOWN); if (el) el.classList.add(BAD); }
  function quiet() { err.classList.remove(SHOWN); err.textContent = missingText; }

  /* ---- the code step, inside the same card ---- */
  var st = { busy: false, code: false, cancel: null };
  function codeMode(on) {
    st.code = on;
    qa(form.fields, card).forEach(function (e) { e.style.display = on ? 'none' : ''; });
    var box = q('[data-code-step]', card);
    if (!box) { box = doc.createElement('div'); box.className = cls('step'); box.setAttribute('data-code-step', ''); box.style.marginTop = '14px'; err.insertAdjacentElement('beforebegin', box); }
    box.style.display = on ? '' : 'none'; if (!on) box.innerHTML = '';
    quiet(); return box;
  }
  /** Draws the six boxes and waits. onDone(true) once the code is right; onDone(false) for "Use a different number". */
  function codeStep(box, phone, onDone) {
    var mk = function (tag, k, text) { var e = doc.createElement(tag); if (k) e.className = k; if (text != null) e.textContent = text; return e; };
    box.innerHTML = '';
    var sent = mk('p', cls('sent')), to = mk('b', cls('to'), B.phone.pretty(phone));
    sent.appendChild(doc.createTextNode('Enter the code we texted to ')); sent.appendChild(to); sent.appendChild(doc.createTextNode('.'));
    var chg = mk('button', cls('link'), 'Use a different number'); chg.type = 'button';
    var otp = mk('div', cls('otp')), boxes = [];
    for (var i = 0; i < 6; i++) { var b = mk('input'); b.setAttribute('inputmode', 'numeric'); b.maxLength = i ? 1 : 6; if (!i) b.setAttribute('autocomplete', 'one-time-code'); b.setAttribute('aria-label', 'Digit ' + (i + 1)); otp.appendChild(b); boxes.push(b); }
    var e2 = mk('p', cls('err')); e2.setAttribute('role', 'alert');
    var again = mk('p', cls('resend'));
    [sent, chg, otp, e2, again].forEach(function (e) { box.appendChild(e); });
    var left = 0, timer = null, busy = false, gone = false;
    var val = function () { return boxes.map(function (x) { return x.value; }).join(''); };
    var sync = function () { cta.disabled = busy || val().length !== 6; };
    var setOtp = function (s) { s = s.replace(/\D/g, '').slice(0, 6); boxes.forEach(function (x, j) { x.value = s[j] || ''; }); sync(); };
    var clear = function () { boxes.forEach(function (x) { x.value = ''; }); otp.classList.remove(cls('bad')); e2.textContent = ''; sync(); };
    var bad = function (msg) { otp.classList.remove(cls('shake')); void otp.offsetWidth; otp.classList.add(cls('bad'), cls('shake')); e2.textContent = msg; };
    function tick() {
      if (gone) { clearInterval(timer); return; }
      if (left > 0) { again.textContent = 'You can request a new code in 0:' + String(left).padStart(2, '0'); left--; return; }
      clearInterval(timer); again.innerHTML = '';
      var nb = mk('button', cls('link'), 'Text me a new code'); nb.type = 'button'; nb.onclick = function () { clear(); send(); }; again.appendChild(nb);
    }
    function count() { left = 30; clearInterval(timer); tick(); timer = setInterval(tick, 1000); }
    async function send() { count(); var r = await B.auth.sendCode(phone); if (!r.ok && !gone) e2.textContent = r.reason; }
    async function verify() {
      var v = val(); if (v.length !== 6 || busy) return; busy = true; sync(); cta.textContent = 'Confirming';
      var r = await B.auth.verify(phone, v); busy = false; if (gone) return; cta.textContent = label; sync();
      if (!r.ok) { bad(r.reason); return; }
      stop(); onDone(true);
    }
    function stop() { gone = true; clearInterval(timer); st.verify = null; }
    chg.addEventListener('click', function () { stop(); onDone(false); });
    boxes.forEach(function (x, j) {
      x.addEventListener('input', function () {
        var v = x.value.replace(/\D/g, ''); otp.classList.remove(cls('bad')); e2.textContent = '';
        if (v.length > 1) { setOtp(v); boxes[Math.min(5, v.length - 1)].focus(); if (v.length >= 6) cta.focus(); return; }
        x.value = v; if (v && j < 5) boxes[j + 1].focus(); sync(); if (val().length === 6) cta.focus();
      });
      x.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !x.value && j > 0) { boxes[j - 1].focus(); boxes[j - 1].value = ''; sync(); e.preventDefault(); }
        if (e.key === 'Enter') { e.preventDefault(); verify(); }
      });
      x.addEventListener('paste', function (e) { var t = (e.clipboardData || root.clipboardData).getData('text'); if (t) { e.preventDefault(); setOtp(t); } });
      x.addEventListener('focus', function () { x.select(); });
    });
    st.verify = verify; st.cancel = function () { stop(); onDone(false); };
    sync(); count(); setTimeout(function () { if (!gone) boxes[0].focus({ preventScroll: true }); }, 60);
  }
  /** Proves the phone, then makes sure it has a guest record. null if the guest went back. */
  async function prove(name, phone) {
    if ((await B.auth.phone()) !== phone) {
      var sent = await B.auth.sendCode(phone);
      if (!sent.ok) return Object.assign({ field: 'phone' }, sent);
      var ok = await new Promise(function (res) { var box = codeMode(true); cta.textContent = label; cta.disabled = true; codeStep(box, phone, res); });
      st.cancel = null; codeMode(false); cta.textContent = 'One moment'; cta.disabled = true;
      if (!ok) return null;
    }
    return B.signUp({ full_name: name, venue: B.venueSlug });
  }
  function idle() { st.busy = false; cta.disabled = false; cta.textContent = label; }
  function shut() { if (st.cancel) st.cancel(); codeMode(false); idle(); modal.classList.remove(SHOWN); put('pending', null); }

  /* ---- the table that is this guest's, as the database holds it ---- */
  var mine = null;
  /** Runs the build's own "your table" code. Its toast keeps Sk's words, less the part about what is not offered. */
  function show(t, fresh) {
    var tell = G('toast'), fl = G('flash'), cut = null; try { cut = H.toast_remove ? new RegExp(H.toast_remove) : null; } catch (_) {}
    put('toast', fresh ? function (m) { return tell(cut ? String(m).replace(cut, '') : m); } : noop);
    if (!fresh) put('flash', noop);
    try { call('book', t); } finally { put('toast', tell); put('flash', fl); }
  }

  async function press() {
    if (st.busy) return; var t = G('pending'); if (!t) return;
    var n = nameIn.value.trim().replace(/\s+/g, ' '), p = phoneIn.value.trim(), tc = terms.checked, ph = B.phone.parse(p), blocked = n && B.checks.nameCheck(n) === 'blocked';
    quiet(); nameIn.classList.toggle(BAD, !n || blocked || !nameTwo(n)); phoneIn.classList.toggle(BAD, !p || !ph.ok);
    if (blocked) return say(B.checks.NAME_BLOCKED);
    if (n && !nameTwo(n)) return say(NAME_TWO);
    if (!n || !p || !tc) return say(missingText);
    if (!ph.ok) return say(ph.reason);
    st.busy = true; cta.disabled = true; cta.textContent = 'One moment';
    var who = await prove(n, ph.e164);
    if (!open() || G('pending') !== t) { idle(); return; }   /* the guest closed the card meanwhile */
    if (who === null) return idle();                       /* "Use a different number" */
    if (!who.ok) { idle(); return say(who.reason, who.field === 'phone' ? phoneIn : who.field === 'full_name' ? nameIn : null); }
    S.guestName = who.guest.full_name; S.guestPhone = who.guest.phone_e164;
    var r = await B.hold({ table: t.id, service: F.session, night: S.date, party_size: S.party, arrival: S.time });
    if (!r.ok) { idle(); return say(SAYS[r.code] || r.reason); }
    mine = { id: r.booking_id, table: t.id };
    shut(); show(t, true);
  }

  /* our listeners are asked before the build's own: the build's simulated hold never runs here */
  doc.addEventListener('click', function (e) {
    var at = e.target && e.target.closest ? e.target : null; if (!at) return;
    if (at.closest(form.cta)) { e.preventDefault(); e.stopImmediatePropagation(); if (st.code) { if (st.verify) st.verify(); } else press(); return; }
    if (at === modal && open()) { if (st.cancel) st.cancel(); codeMode(false); idle(); return; }   /* a tap outside the card: the build closes it */
    var chg = H.change && at.closest(H.change);
    if (chg && mine) {
      e.preventDefault(); e.stopImmediatePropagation();
      var b = mine; if (b.leaving) return; b.leaving = true;
      B.call('guest', 'let-go', { booking_id: b.id }).then(function (r) {
        b.leaving = false;
        if (!r.ok) { call('toast', r.reason); return; }
        mine = null; chg.click();                          /* now the build lets go of it on the page */
      });
    }
  }, true);

  /* ---- coming back to the page: a table this guest already holds is shown as theirs ---- */
  (async function () {
    if (!(await B.auth.phone())) return;
    var r = await B.me(); if (!r.ok) return;
    var b = (r.bookings || []).filter(function (x) { return x.no_deposit && x.role === 'host' && x.state === 'confirmed' && x.service === F.session; })[0]; if (!b) return;
    var pick = W.pick || {}, SEL = pick.selected || 'sel', tries = 0;
    (function when() {
      var row = q((pick.date || {}).row), t = (G('tables') || []).filter(function (x) { return x.id === b.table.key; })[0];
      if (!row || !row.children.length || !t) { if (++tries < 40) setTimeout(when, 150); return; }
      if (mine || S.boothId) return;
      S.date = b.night; S.time = b.arrival; S.party = b.party_size;
      var mark = function (rowSel, is) { qa(rowSel + '>*').forEach(function (c) { c.classList.toggle(SEL, is(c)); }); };
      mark(pick.date.row, function (c) { return c.dataset.k === b.night; });
      if (pick.time) mark(pick.time.row, function (c) { return c.textContent === b.arrival; });
      if (pick.party) mark(pick.party.row, function (c) { return c.textContent === String(b.party_size); });
      call('set_label', pick.date.label, call('day_words', call('day_of', b.night)));
      if (pick.time) call('set_label', pick.time.label, b.arrival);
      if (pick.party) call('set_label', pick.party.label, String(b.party_size));
      call('after_pick');
      mine = { id: b.booking_id, table: t.id };
      show(t, false);
    })();
  })();

  F.holding = function () { return mine ? mine.id : null; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
