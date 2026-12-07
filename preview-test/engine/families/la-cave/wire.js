/* The adapter for one family of Sk's builds (the "La Cave" skeleton). Part two of two: the data door.
   Runs once, in test and live mode only, after every script of the build has been read and just before the one that
   draws the page for the first time. It swaps the lists written in the build (its kinds of table, tables, prices,
   offers, nights, arrival times, tickets, menu, socials, map point, and the facts typed into the page) for the
   venue's own, as BUBL's back end sent them (BUBL.page), and asks the back end which tables are really taken.

   The design is not touched: every screen is still drawn by the build's own code. Where a list on the page has to be
   made again from real data (the nights, the arrival times, the tickets), the build's own element is copied and
   filled, so its look stays Sk's.

   Nothing about a venue is written here, and no build is named. What THIS build calls its lists and functions, and
   where on its page a fact is typed, is read from the build's wiring (BUBL.wiring). Amounts are whole minor units
   from the back end to the screen; nothing is ever rounded, and a figure with no source is never shown. */
(function (root) {
  'use strict';
  var B = root.BUBL || {}, P = B.page, W = B.wiring || {}, N = W.names || {}, doc = root.document;
  if (!B.live || !P) return;

  /* ---- the build's own names, looked up from its wiring ---- */
  var plain = function (n) { return typeof n === 'string' && /^[A-Za-z_$][\w$]*$/.test(n); };
  /** What the build calls this thing, or nothing if the build has no such thing. */
  function G(k) { var n = N[k]; if (!plain(n)) return undefined; try { return Function('return typeof ' + n + '==="undefined"?undefined:' + n)(); } catch (_) { return undefined; } }
  /** Sets it (a door the split opened, or one of the build's functions). False if the build will not let it be set. */
  function put(k, v) { var n = N[k]; if (!plain(n)) return false; try { Function('v', n + '=v')(v); return true; } catch (_) { return false; } }
  /** Puts a function of ours around one of the build's. */
  function wrap(k, make) { var was = G(k); if (typeof was === 'function') put(k, make(was)); }
  var call = function (k) { var f = G(k); return typeof f === 'function' ? f.apply(null, [].slice.call(arguments, 1)) : undefined; };
  var q = function (sel, r) { try { return sel ? (r || doc).querySelector(sel) : null; } catch (_) { return null; } };
  var qa = function (sel, r) { try { return sel ? [].slice.call((r || doc).querySelectorAll(sel)) : []; } catch (_) { return []; } };
  var gone = function (el) { if (el) el.style.setProperty('display', 'none', 'important'); };
  /* the venue's words go into markup the build writes itself: they can never be read as markup */
  var words = function (s) { return s == null ? '' : String(s).replace(/[<>]/g, ''); };
  var clock = function (s) { return typeof s === 'string' && /^\d{2}:\d{2}$/.test(s) ? s : null; };
  var AWAITING = 'Awaiting data';
  /* what a build calls one fact of an entry in one of its lists (a field of its own objects), as its wiring says */
  var field = function (n) { return typeof n === 'string' && /^[A-Za-z_$][\w$]*$/.test(n) && n !== '__proto__' && n !== 'constructor' && n !== 'prototype'; };
  var set = function (o, f, v) { if (field(f)) o[f] = v; };
  var empty = function (o) { Object.keys(o).forEach(function (k) { delete o[k]; }); };
  /** One entry of a build's list, made from one thing the back end sent. The build's wiring says, field by field,
      what the build calls it and which fact it is: "name" (that fact as sent), or { from, or_from, or, as, pairs }.
      as "ms": a moment, as the number a clock counts; as "bool": yes or no; pairs: a list of things as short lists. */
  function shape(spec, src) {
    var o = {};
    Object.keys(spec || {}).forEach(function (f) {
      var s = typeof spec[f] === 'string' ? { from: spec[f] } : spec[f];
      if (!field(f) || !s || !field(s.from)) return;
      var v = src[s.from];
      if ((v == null || v === '') && field(s.or_from)) v = src[s.or_from];
      if (Array.isArray(s.pairs)) v = (Array.isArray(v) ? v : []).map(function (x) { return s.pairs.map(function (k) { return x && typeof x[k] === 'string' ? words(x[k]) : ''; }); });
      else if (s.as === 'ms') v = typeof v === 'string' && isFinite(Date.parse(v)) ? Date.parse(v) : null;
      else if (s.as === 'bool') v = !!v;
      else if (v == null) v = 'or' in s ? s.or : null;
      else if (typeof v === 'string') v = words(v);
      o[f] = v;
    });
    return o;
  }

  var S = G('state') || {}, venue = P.venue || {}, rules = P.rules || {}, currency = venue.currency;
  /* the night this family of build books: the venue's session that has arrival times, or its first */
  var sessions = P.sessions || [];
  var ses = sessions.filter(function (s) { return (s.arrival_slots || []).length; })[0] || sessions[0] || {};
  var nights = (ses.nights || []).slice(), slots = (ses.arrival_slots || []).filter(clock);

  /* ---- money: whole minor units, written out exactly ---- */
  put('money', function (n) { return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? B.money.fmt(n, currency) : '–'; });
  var money = function (n) { return call('money', n); };

  /* ---- kinds of table, tables, offers ---- */
  var maxOver = Number.isInteger(rules.extra_guests_max_over_cap) && rules.extra_guests_max_over_cap > 0 ? rules.extra_guests_max_over_cap : 0;
  put('extra_max', maxOver);
  var kinds = G('tiers') || {}, all = G('tables') || [], deals = G('offers') || {}, NAMES = G('table_names') || {};
  var lookOf = (W.tier || {}).look || [], lookDefault = (W.tier || {}).default_look || {}, built = {};
  /* what THIS build calls a kind of table's facts. A build that says nothing uses the names below; one that calls a
     fact something else, or has a place for one more (where the kind sits; "on request"), says so in its wiring. */
  var TF = Object.assign({ label: 'label', min: 'min', cap: 'cap', each: 'each', extra: 'extra', where: null, on_request: null }, (W.tier || {}).fields || {});
  Object.keys(kinds).forEach(function (k) { built[k] = kinds[k]; delete kinds[k]; });
  empty(deals);
  (P.tiers || []).forEach(function (t) {
    var priced = !t.request_only && Number.isSafeInteger(t.minimum_minor);
    /* a kind of table with no listed price (on request): a build with a way to say "on request" is told so; a build
       with none leaves the kind out. It is never priced. A priced kind that seats nobody is not offered either. */
    if (priced ? !(t.cap > 0) : !field(TF.on_request)) return;
    var each = Number.isSafeInteger(t.extra_per_guest_minor) && t.extra_per_guest_minor > 0 ? t.extra_per_guest_minor : 0;
    var o = {};
    set(o, TF.label, words(t.label || t.key));
    if (priced) set(o, TF.min, t.minimum_minor); else set(o, TF.on_request, 1);
    set(o, TF.cap, t.cap > 0 ? t.cap : 0); set(o, TF.each, each); set(o, TF.extra, each > 0 && maxOver > 0); set(o, TF.where, words(t.where));
    /* how a kind of table is coloured is the build's; what it costs and seats is the venue's */
    lookOf.forEach(function (f) { o[f] = built[t.key] && f in built[t.key] ? built[t.key][f] : lookDefault[f]; });
    kinds[t.key] = o;
    deals[t.key] = (t.offers || []).map(function (x) { return { t: words(x.title), d: words(x.detail) }; });
  });
  var notOffered = [];
  /* what THIS build needs of a table beyond its name and kind, as its wiring says: more facts the back end sent
     (fields: where it stands on the floor plan, for a build whose room is placed from the page); facts without which
     the build cannot draw it (needs); the venue's own marks that keep it off the list (leave_out); and facts the
     build works out for itself from those (derive: by one of the build's own functions, or by which side of a line
     the table stands on). */
  var TB = W.table || {}, more = TB.fields || {}, needs = TB.needs || [], leaveOut = TB.leave_out || [], derive = TB.derive || [];
  all.length = 0;
  (P.tables || []).forEach(function (a) {
    var tier = kinds[a.tier];
    if (!tier || (a.request_only && !field(TF.on_request))) { notOffered.push(a.key); return; }
    if (needs.some(function (f) { return a[f] == null; }) || leaveOut.some(function (f) { return !!a[f]; })) { notOffered.push(a.key); return; }
    var t = { id: a.key, name: words(a.name || a.key), tier: a.tier };
    if (TB.where !== false) t.where = words(a.where || a.name || a.key);
    Object.keys(more).forEach(function (f) { if (field(f) && field(more[f])) t[f] = a[more[f]]; });
    Object.assign(t, tier);
    if (a.cap > 0) set(t, TF.cap, a.cap);
    if (a.request_only) { set(t, TF.on_request, 1); if (field(TF.min)) delete t[TF.min]; }
    else if (Number.isSafeInteger(a.minimum_minor) && field(TF.min) && TF.min in t) t[TF.min] = a.minimum_minor;
    derive.forEach(function (d) {
      if (!d || !field(d.field)) return;
      if (d.call) { var v = call(d.call, t); if (v !== undefined) t[d.field] = v; }
      else if (field(d.when) && typeof t[d.when] === 'number' && typeof d.over === 'number') t[d.field] = t[d.when] > d.over ? d.then : d.else;
    });
    all.push(t);
  });
  empty(NAMES);
  all.forEach(function (t) { NAMES[t.id] = t.name; });
  /* a build that also keeps its tables by their key has that list made again too */
  var byKey = G('tables_by_key'); if (byKey && typeof byKey === 'object') { empty(byKey); all.forEach(function (t) { byKey[t.id] = t; }); }
  var tableOf = function (id) { return all.filter(function (t) { return t.id === id; })[0]; };

  /* a party fits when it is no larger than the table and the extra guests the venue allows there */
  var partyMin = Number.isInteger(W.party_min) ? W.party_min : 1;
  put('fits', function (t, p) { return !!p && p >= partyMin && p <= t[TF.cap] + (t[TF.extra] ? maxOver : 0); });
  /* each kind of table has its own price for an extra guest */
  put('minimum_for', function (t, p) { return t[TF.min] + (call('extras_for', t, p) || 0) * (t[TF.each] || 0); });

  /* ---- a build that books dated nights (one event, one date): its own list of nights, made from the venue's ----
     How a night looks (its colours, its art) is the build's, kept by the night's key; what it is called, when its
     doors open, who plays and what its tickets cost is the venue's. A night that is over is not listed. */
  var EV = W.events || null, nightsMade = null;
  (function () {
    var list = EV ? G('events') : null; if (!Array.isArray(list)) { EV = null; return; }
    var looks = G('event_look') || {}, lookElse = G('event_look_default') || {}, byDate = G('events_by_date'), sold = P.tickets || {};
    nightsMade = (P.events || []).filter(function (e) { return e && !e.over; }).map(function (e) {
      var o = Object.assign(shape(EV.fields, e), looks[e.key] || lookElse), mine = Array.isArray(sold[e.key]) ? sold[e.key] : [];
      /* the tickets of that night as the back end sent them, and the lowest price on sale now (nothing, if none is) */
      set(o, EV.tickets, mine);
      if (field(EV.from_price)) {
        var on = mine.filter(function (t) { return t && t.on_sale && Number.isSafeInteger(t.price_minor); }).map(function (t) { return t.price_minor; });
        o[EV.from_price] = on.length ? Math.min.apply(null, on) : null;
      }
      return o;
    });
    list.length = 0; nightsMade.forEach(function (o) { list.push(o); });
    if (byDate && typeof byDate === 'object' && field(EV.date)) { empty(byDate); nightsMade.forEach(function (o) { byDate[o[EV.date]] = o; }); }
  })();

  /* ---- which tables are taken: the back end's answer for the chosen night, kept up to date ---- */
  var taken = new Set(), known = false, watched = null, stop = null;
  var ready = function () { return !!(S.date && S.time && S.party); };
  /* a table the guest had picked and that has just been taken is let go of, unless its sheet is open in front of them
     (only where the build's wiring says how it asks "is this table open" and which sheet is the table's) */
  function unpick() {
    var t = S.pick && tableOf(S.pick), sheet = q(W.table_sheet); if (!t) return;
    if (call('table_open', t) === false && !(sheet && G('open_sheet') === sheet)) S.pick = null;
  }
  /** Asks the back end which tables are taken for one service (and, for a night that repeats, which night), and
      keeps the answer up to date. A build that keeps its own list of taken tables is handed each answer. */
  function watchFor(service, night) {
    var mark = service ? service + '|' + (night || '') : null; if (!mark || mark === watched) return;
    watched = mark; known = false; taken = new Set(); put('taken', taken); if (stop) stop();
    stop = B.watchTables(service, night || null, function (set) { if (watched !== mark) return; taken = set; known = true; put('taken', set); unpick(); call('sync_room'); });
  }
  function watch() { if (S.date && ses.key) watchFor(ses.key, S.date); }
  /* a build that books dated nights says itself when the night on screen changes: that night is then the one asked about */
  if (EV && field(EV.id)) put('watch_night', function (ev) { if (ev) watchFor(ev[EV.id], null); });
  put('is_free', function (id) { return known && !taken.has(id); });
  /* until the back end has answered, a table is neither open nor taken: the page says so */
  wrap('table_state', function (was) { return function (t) {
    if (ready() && !known && !S.boothId) return { ok: false, msg: AWAITING, cta: AWAITING, warn: false };
    return was(t);
  }; });
  wrap('update_strip', function (was) { return function () {
    var r = was.apply(this, arguments), n = q(W.open_count);
    if (n && ready() && !known && !S.boothId && !S.pick) n.textContent = '–';
    return r;
  }; });
  /* the room draws every table it has: one the venue does not offer here is shown as taken, and a tap on it does nothing */
  wrap('to_room', function (was) { return function (msg) {
    if (msg && msg.cmd === 'statuses' && Array.isArray(msg.list) && notOffered.length) msg = Object.assign({}, msg, { list: msg.list.concat(notOffered.map(function (id) { return { id: id, status: 'occupied' }; })) });
    return was(msg);
  }; });
  wrap('pick_table', function (was) { return function (id) { if (!tableOf(id)) { call('to_room', { cmd: 'clear' }); return; } return was(id); }; });
  /* what is not offered yet inside the 3D room is hidden there the same way, each time the room is (re)made */
  wrap('render_room', function (was) { return function () {
    var r = was.apply(this, arguments), f = G('room_frame');
    if (f && !f.__notYet && W.room_not_yet) { f.__notYet = true; f.addEventListener('load', function () {
      try { var st = f.contentDocument.createElement('style'); st.textContent = W.room_not_yet + '{display:none!important}'; f.contentDocument.head.appendChild(st); } catch (_) {}
    }); }
    return r;
  }; });

  /* ---- the table's sheet: the price of an extra guest is that table's own; words about parts not offered are taken out ---- */
  function strip() { (W.strip || []).forEach(function (s) { var re; try { re = new RegExp(s.remove); } catch (_) { return; } qa(s.at).forEach(function (el) { if (re.test(el.innerHTML)) el.innerHTML = el.innerHTML.replace(re, ''); }); }); }
  wrap('open_table', function (was) { return function (id) {
    var t = tableOf(id); if (!t) return;
    put('extra_each', t.each || 0);
    var r = was(id); strip(); return r;
  }; });

  /* ---- the nights and the arrival times: the build's own cards, copied and filled from the venue's ---- */
  var pick = W.pick || {}, SEL = pick.selected || 'sel';
  var dayKey = function (d) { return call('day_key', d); }, dayOf = function (k) { return call('day_of', k); };
  function choose(row, card) { [].slice.call(row.children).forEach(function (x) { x.classList.remove(SEL); }); card.classList.add(SEL); }
  wrap('build_dates', function (was) { return function () {
    was();
    var D = pick.date || {}, row = q(D.row); if (!row || !row.firstElementChild) return;
    var model = row.firstElementChild.cloneNode(true), room = row.children.length, today = dayKey(new Date()), days = G('days') || [];
    row.innerHTML = '';
    nights.slice(0, room).forEach(function (k) {
      var d = dayOf(k), c = model.cloneNode(true), set = function (sel, v, html) { var el = q(sel, c); if (el) { if (html) el.innerHTML = v; else el.textContent = v; } };
      c.classList.remove(SEL); c.dataset.k = k;
      set(D.dow, days[d.getDay()]); set(D.dom, String(d.getDate())); set(D.tag, k === today && pick.tonight ? words(pick.tonight) : '&nbsp;', true);
      c.addEventListener('click', function () { S.date = k; choose(row, c); call('set_label', D.label, call('day_words', d)); call('after_pick'); call('next_picker'); });
      row.appendChild(c);
    });
  }; });
  wrap('build_times', function (was) { return function () {
    was();
    var T = pick.time || {}, row = q(T.row); if (!row || !row.firstElementChild) return;
    var model = row.firstElementChild.cloneNode(true);
    row.innerHTML = '';
    slots.forEach(function (t) {
      var c = model.cloneNode(true); c.classList.remove(SEL); c.disabled = false; c.textContent = t;
      c.addEventListener('click', function () { S.time = t; choose(row, c); call('set_label', T.label, t); call('after_pick'); call('next_picker'); });
      row.appendChild(c);
    });
  }; });
  var roomTimes = G('room_times'); if (Array.isArray(roomTimes) && slots.length) { roomTimes.length = 0; slots.forEach(function (t) { roomTimes.push(t); }); }

  /* ---- facts typed into the page become the venue's own ---- */
  var DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  /** "Wednesday to Saturday", from the weekly rule the venue gave. Nothing if the rule names no days. */
  function openDays(rrule) {
    var m = /(?:^|;)BYDAY=([A-Z,]+)/.exec(String(rrule || '')); if (!m) return null;
    var on = DAYS.map(function (d) { return m[1].split(',').indexOf(d) > -1; }), n = on.filter(Boolean).length; if (!n) return null;
    var name = function (i) { return new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))); };  /* 1 Jan 2024 was a Monday */
    if (n === 7) return 'every day';
    /* one unbroken run, which may pass through Sunday into Monday */
    for (var s = 0; s < 7; s++) { if (on[s] && !on[(s + 6) % 7]) { var e = s; while (on[(e + 1) % 7]) e = (e + 1) % 7; if (((e - s + 7) % 7) + 1 === n && n > 2) return name(s) + ' to ' + name(e); } }
    var list = DAYS.map(function (_, i) { return on[i] ? name(i) : null; }).filter(Boolean);
    return list.length === 1 ? list[0] : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }
  var address = words(venue.address) || null;
  var facts = {
    doors: clock(ses.from), last_entry: clock(ses.last_entry), session_title: words(ses.title) || null, open_days: openDays(ses.rrule),
    entry_note: words(ses.entry_note) || null, min_age: Number.isInteger(venue.min_age) ? String(venue.min_age) : null,
    venue_name: words(venue.name) || null, address: address, place: address ? address.split(',')[0].trim() : null,
  };
  function fill() {
    (W.slots || []).forEach(function (s) {
      var v = facts[s.from];
      qa(s.at).forEach(function (el) {
        /* a fact the venue has not given is not left as the build typed it: its line is not shown */
        if (v == null || v === '') { gone(el); return; }
        if (s.whole) { if (el.textContent !== v) el.textContent = v; return; }
        var text = (s.write || '{}').replace('{}', v), walk = doc.createTreeWalker(el, 4), n;
        while ((n = walk.nextNode())) { if (n.nodeValue.indexOf(s.typed) > -1) n.nodeValue = n.nodeValue.replace(s.typed, text); }
      });
    });
  }
  wrap('after_pick', function (was) { return function () { watch(); var r = was.apply(this, arguments); fill(); return r; }; });

  /* ---- the map: the venue's own point and address, on the build's own map card ---- */
  (function () {
    var M = W.map; if (!M) return; var box = q(M.root); if (!box) return;
    var pt = venue.map_point; if (!pt || typeof pt.lat !== 'number' || typeof pt.lon !== 'number') { gone(box); return; }
    var frame = q(M.frame, box);
    try {
      var u = new URL(frame.getAttribute('src')), b = (u.searchParams.get('bbox') || '').split(',').map(Number);
      if (b.length === 4 && b.every(isFinite)) {
        var dx = (b[2] - b[0]) / 2, dy = (b[3] - b[1]) / 2, to = [pt.lon - dx, pt.lat - dy, pt.lon + dx, pt.lat + dy].map(function (x) { return x.toFixed(4); }).join(',');
        if (to !== b.map(function (x) { return x.toFixed(4); }).join(',')) { u.searchParams.set('bbox', to); frame.setAttribute('src', u.toString()); }
      }
    } catch (_) {}
    var link = function (sel, change) { qa(sel, box).forEach(function (a) { try { var u = new URL(a.href); change(u.searchParams); a.href = u.toString(); } catch (_) {} }); };
    var find = address || facts.venue_name;
    link(M.apple, function (p) { p.set('ll', pt.lat + ',' + pt.lon); if (find) p.set('q', find); });
    link(M.google, function (p) { if (find) p.set('query', find); });
    var say = function (sel, v) { qa(sel, box).forEach(function (el) { if (v) el.textContent = v; else gone(el); }); };
    say(M.name, facts.venue_name); say(M.address, address); say(M.place, facts.place);
  })();

  /* ---- the venue's WhatsApp line: its real number, or not shown ---- */
  (function () {
    var A = W.whatsapp; if (!A) return;
    var n = typeof venue.whatsapp_number === 'string' ? venue.whatsapp_number : null;
    if (n && put('whatsapp', n)) { var el = q(A.number); if (el) el.textContent = n; } else gone(q(A.box));
  })();

  /* ---- socials: the venue's accounts; a number of followers is never shown ---- */
  (function () {
    var A = W.socials || {}, accounts = G('socials'); if (!Array.isArray(accounts)) return;
    var built = accounts.slice(), mine = P.socials || [];
    accounts.length = 0;
    mine.forEach(function (a, i) {
      /* an account the build already draws keeps the look and the letter Sk gave it; a new one borrows a look in turn */
      var same = built.filter(function (x) { return x.handle === a.handle; })[0], like = same || built[i % (built.length || 1)] || {}, o = {};
      (A.look || []).forEach(function (f) { o[f] = like[f]; });
      o.name = words(a.name || a.handle); o.handle = words(a.handle); o.init = (same && same.init) || o.name.replace(/^@/, '').charAt(0).toUpperCase();
      if (a.role) o.role = words(a.role);
      accounts.push(o);
    });
    if (!accounts.length) gone(q(A.section));
    wrap('build_socials', function (was) { return function () {
      var r = was.apply(this, arguments);
      qa(A.card).forEach(function (c, i) { if (accounts[i] && !accounts[i].role) qa(A.count, c).forEach(function (el) { el.remove(); }); });
      return r;
    }; });
    /* a card only said it was "opening" the account: until it really does, a tap does nothing */
    var list = q(A.list); if (list) list.addEventListener('click', function (e) { e.stopPropagation(); }, true);
  })();

  /* ---- the menu: the venue's own, at its own prices ---- */
  (function () {
    var menu = G('menu'); if (!Array.isArray(menu)) return;
    menu.length = 0;
    (P.menu || []).forEach(function (m) {
      if (!Number.isSafeInteger(m.price_minor)) return;   /* a line with no exact price is not shown with a guessed one */
      var cat = words(m.category) || ' ', c = menu.filter(function (x) { return x.cat === cat; })[0];
      if (!c) { c = { cat: cat, d: [] }; menu.push(c); }
      var pre = Number.isSafeInteger(m.preorder_price_minor) ? m.preorder_price_minor : null;
      /* a line with a pre-order price is one of the build's "package" cards: its table price, and the lower pre-order price */
      if (pre != null) c.pk = 1;
      c.d.push({ nm: words(m.name), ds: words(m.detail), pr: pre != null ? pre : m.price_minor, at: m.price_minor, tier: words(m.note) });
    });
    if (!menu.length) { qa((W.menu || {}).buttons).forEach(gone); return; }
    /* the build opens the menu at a category it names: where the venue has none by that name, at the venue's first */
    wrap('open_menu', function (was) { return function (cat) { return was(menu.some(function (c) { return c.cat === cat; }) ? cat : menu[0].cat); }; });
  })();

  /* ---- tickets: the venue's own door prices and conditions, on the build's own ticket cards ---- */
  (function () {
    var A = W.tickets; if (!A) return;
    var types = P.ticket_types || [];
    if (!types.length) { gone(q(A.row)); return; }
    wrap('render_tickets', function (was) { return function () {
      /* the build draws its cards once a night, an arrival and a party are chosen. They are lent to it while it draws,
         then given back: what the venue's tickets cost does not depend on them here. */
      var keep = { date: S.date, time: S.time, party: S.party }, tx = G('tickets_state') || {};
      tx.edit = null; tx.done = null;
      S.date = S.date || nights[0] || dayKey(new Date()); S.time = S.time || slots[0] || '00:00'; S.party = S.party || partyMin;
      try { was(); } finally { S.date = keep.date; S.time = keep.time; S.party = keep.party; }
      qa(A.when).forEach(function (el) { el.remove(); });
      var body = q(A.body), cards = qa(A.card, body); if (!body || !cards.length) return;
      var models = cards.map(function (c) { return c.cloneNode(true); }), at = doc.createComment('tickets');
      body.insertBefore(at, cards[0]); cards.forEach(function (c) { c.remove(); });
      types.forEach(function (t) {
        var label = words(t.label || t.key);
        /* a ticket wears the look of the build's card of the same name; one the build has no card for wears the first */
        var c = (models.filter(function (m) { var n = q(A.name, m); return n && n.textContent.trim() === label; })[0] || models[0]).cloneNode(true);
        var set = function (sel, v) { var el = q(sel, c); if (el) el.textContent = v; };
        set(A.name, label); set(A.price, t.price_minor === 0 && A.free ? A.free : money(t.price_minor)); set(A.sub, words(t.sub));
        qa(A.drop, c).forEach(function (el) { el.remove(); });
        var lists = qa(A.list, c), first = lists.shift(); lists.forEach(function (el) { el.remove(); });
        if (first) {
          var line = q(A.line, first), model = line ? line.cloneNode(true) : null; first.innerHTML = '';
          if (model && (t.conditions || []).length) (t.conditions || []).forEach(function (text) {
            var li = model.cloneNode(true), s = q(A.line_text, li) || li; if (A.line_off) li.classList.remove(A.line_off); s.textContent = words(text); first.appendChild(li);
          }); else first.remove();
        }
        body.insertBefore(c, at);
      });
      at.remove();
    }; });
  })();

  /* ---- what the build keeps for parts not offered yet is emptied ---- */
  Object.keys(W.reset || {}).forEach(function (k) { if (plain(k)) root[k] = W.reset[k]; });

  fill(); strip();
  B.family = { session: ses.key || null, tablesKnown: function () { return known; },
    /* what this adapter filled, for a proof to read: how many of each */
    filled: { tiers: Object.keys(kinds).length, tables: all.length, nights: nightsMade ? nightsMade.length : nights.length } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
