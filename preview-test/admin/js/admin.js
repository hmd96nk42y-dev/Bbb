/* BUBL Admin: one plain page for BUBL's own people (packages/core/admin_http.ts is its back end).
   Everything on it is what the back end said a moment ago: the venues, each line of a readiness card, the import's
   findings, what the switch would answer. The page works nothing out for itself and keeps nothing.
   It is made only of pieces OPS already has (its sheet, rows, pills, buttons, input and number pad).
   Nothing about a venue is written in this file. */
(function (root) {
  'use strict';
  var B = root.BUBL || {};
  var cfg = root.BUBL_CONFIG || {};
  var page = document.getElementById('adPage');
  var who = document.getElementById('adWho');
  var out = document.getElementById('adOut');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var admin = function (door, body) { return B.call('admin', door, body || {}); };
  var OWNER = { venue: 'the venue', bubl: 'BUBL', third_party: 'a third party' };
  var MODE_PILL = { demo: 'mut', test: 'warn', live: 'ok' };
  var when = function (iso) { try { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (_) { return String(iso); } };

  /* OPS's own type, from OPS's own font file */
  (function fonts() {
    try {
      var FAM = { sg: 'Space Grotesk', mr: 'Manrope', jb: 'JetBrains Mono' };
      Object.keys(FONTS).forEach(function (k) {
        var s = atob(FONTS[k].b64), u = new Uint8Array(s.length);
        for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        var f = new FontFace(FAM[k.slice(0, 2)], u.buffer, { weight: k[2] === '5' ? '100 599' : '600 900' });
        f.load().then(function (x) { document.fonts.add(x); }).catch(function () {});
      });
    } catch (_) {}
  })();

  function toast(text) {
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + esc(text) + '</span>';
    document.getElementById('toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, 5000);
  }
  function show(html) { page.innerHTML = html; document.getElementById('view').scrollTop = 0; }
  function lockBanner(lock) {
    return lock && lock.open
      ? '<div class="banner ok" id="adLock"><span><b>The go-live lock is open.</b> A venue with nothing owed for live can be moved to live.</span></div>'
      : '<div class="banner warn" id="adLock"><span><b>Live is locked until Sk says go-live.</b> No venue and no payment account can be made live from here.</span></div>';
  }

  /* ---- sign-in: the same phone code as OPS, with OPS's sheet, input and number pad ---- */
  var gate = null;
  function frame(title, sub, body, foot) {
    if (!gate) {
      gate = document.createElement('div'); gate.id = 'adSignIn';
      gate.style.cssText = 'position:fixed;inset:0;z-index:900;background:#000;display:flex;align-items:flex-end;justify-content:center';
      document.getElementById('app').appendChild(gate);
    }
    gate.innerHTML = '<div class="sheet on" style="position:relative;width:100%;max-width:520px;max-height:100%;transform:none">'
      + '<div class="sh-hd" style="padding-top:22px"><div class="t"><h3>' + esc(title) + '</h3><p>' + esc(sub) + '</p></div></div>'
      + '<div class="sh-body" style="padding:6px 16px 16px;overflow:auto">' + body + '</div>'
      + '<div class="sh-foot" style="padding:0 16px calc(18px + env(safe-area-inset-bottom,0px))">' + (foot || '') + '</div></div>';
    return gate;
  }
  function note(text, bad) { var n = gate && gate.querySelector('#siNote'); if (n) { n.textContent = text || ''; n.style.color = bad ? 'var(--bad,#ff6b6b)' : ''; } }

  function askNumber(said) {
    frame('Sign in to BUBL Admin', 'Your mobile number, as it is on the BUBL admin list.',
      '<div class="grp"><div class="lbl">Mobile number</div><input class="inp" id="siPhone" inputmode="tel" autocomplete="tel" placeholder="With your country code" maxlength="20"></div>'
      + '<p class="note" id="siNote" role="status" style="margin-top:10px">We text you a six-digit code.</p>',
      '<button class="btn pri" id="siGo" style="width:100%">Send my code</button>');
    var input = gate.querySelector('#siPhone'), btn = gate.querySelector('#siGo');
    if (said) note(said, true);
    var go = async function () {
      var p = B.phone.parse(input.value);
      if (!p.ok) { note(p.reason || 'Enter your full mobile number, with the country code.', true); return; }
      btn.disabled = true; note('Sending…');
      var r = await B.auth.sendCode(p.e164);
      btn.disabled = false;
      if (!r.ok) { note(r.reason || 'The code could not be sent. Try again.', true); return; }
      askCode(p.e164);
    };
    btn.addEventListener('click', go);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }
  function askCode(e164) {
    var v = '';
    var paint = function () {
      var d = gate.querySelector('#siDots'); if (!d) return;
      d.innerHTML = [0, 1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i < v.length ? 'on' : '') + '"></i>'; }).join('');
    };
    frame('Enter your code', 'Sent to ' + (B.phone.pretty ? B.phone.pretty(e164) : e164) + '.',
      '<div class="pin-dots" id="siDots"></div><p class="note" id="siNote" role="status" style="text-align:center;min-height:18px"></p>'
      + '<div class="pin-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-k="' + d + '">' + d + '</button>'; }).join('')
      + '<button data-k="back" aria-label="Use another number" style="font:600 12px var(--body)">Change</button><button data-k="0">0</button><button data-k="del" aria-label="Delete">⌫</button></div>');
    paint();
    var checking = false;
    gate.querySelector('.pin-pad').addEventListener('click', async function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || checking) return;
      var k = b.dataset.k;
      if (k === 'back') { askNumber(); return; }
      if (k === 'del') v = v.slice(0, -1); else if (v.length < 6) v += k;
      paint();
      if (v.length < 6) return;
      checking = true; note('Checking…');
      var r = await B.auth.verify(e164, v);
      if (!r.ok) { checking = false; v = ''; paint(); gate.querySelector('#siDots').classList.add('err'); note(r.reason || 'That code is not right.', true); return; }
      enter();
    });
  }
  /** Signed in: is this number on the admin list? Nothing of Admin is drawn until the back end has said yes. */
  async function enter() {
    frame('BUBL Admin', 'One moment…', '<p class="note" id="siNote" role="status"></p>');
    var me = await admin('me');
    if (!me.ok) {
      if (me.code === 'not_admin') {
        frame('Not on the admin list', 'This number is not on the BUBL admin list.',
          '<p class="note">BUBL Admin is for BUBL’s own team. If you should be on the list, ask for your mobile number to be added, then sign in again.</p>',
          '<button class="btn" id="siOut" style="width:100%">Use another number</button>');
        gate.querySelector('#siOut').addEventListener('click', async function () { await B.auth.signOut(); askNumber(); });
        return;
      }
      if (me.code === 'sign_in_needed') { await B.auth.signOut(); askNumber('Please sign in again.'); return; }
      note(me.reason || 'Can’t reach BUBL just now. Trying again…', true);
      setTimeout(enter, 3000); return;
    }
    who.textContent = me.name + ' · internal use only';
    out.style.display = '';
    if (gate) { gate.remove(); gate = null; }
    route();
  }

  /* ---- the list of groups and venues ---- */
  function owedWords(v) {
    var part = function (label, ok, n) { return label + ': ' + (ok ? 'nothing owed' : n + ' owed'); };
    return [part('Demo link', v.ready.demo, v.owed.demo), part('Test night', v.ready.test, v.owed.test), part('Live', v.ready.live, v.owed.live)].join(' · ');
  }
  async function list() {
    show('<p class="note">Reading the venues…</p>');
    var r = await admin('venues');
    if (!r.ok) return problem(r);
    var html = lockBanner(r.lock);
    r.groups.forEach(function (g) {
      html += '<div class="sech"><div class="h2">' + esc(g.name) + '</div><span>group · ' + g.venues.length + (g.venues.length === 1 ? ' venue' : ' venues') + '</span></div><div class="card" style="padding-top:4px;padding-bottom:4px">';
      if (!g.venues.length) html += '<p class="note" style="padding:12px 0">No venue in this group yet.</p>';
      g.venues.forEach(function (v) {
        html += '<button class="row tap" data-venue="' + esc(v.slug) + '" style="grid-template-columns:1fr auto;text-align:left">'
          + '<span class="rt"><b>' + esc(v.name) + '</b><span>' + esc(owedWords(v)) + '</span></span>'
          + '<span class="ra"><span class="pill ' + MODE_PILL[v.mode] + '">' + esc(String(v.mode).toUpperCase()) + '</span></span></button>';
      });
      html += '</div>';
    });
    if (!r.groups.length) html += '<div class="card"><p class="note">No venue has been loaded yet.</p></div>';
    html += '<div class="sech"><div class="h2">A new venue</div><span>from its intake sheets</span></div>' + intakeCard(null);
    show(html);
    page.querySelectorAll('[data-venue]').forEach(function (b) { b.addEventListener('click', function () { location.hash = '#/venue/' + b.dataset.venue; }); });
    wireIntake(null);
  }

  /* ---- one venue ---- */
  var GROUPS = [
    ['demo', 'Holds back a demo link'], ['test', 'Holds back a test night'], ['live', 'Holds back going live'], ['none', 'Holds nothing back'],
  ];
  function stateOf(l) {
    if (l.state === 'ready') return ['ok', 'Done'];
    if (l.state === 'not_needed') return ['mut', 'Not needed'];
    if (l.blocks.length) return [l.owner === 'bubl' ? 'neu' : 'warn', 'Owed by ' + (OWNER[l.owner] || l.owner)];
    return ['mut', 'Awaiting'];
  }
  function lineRow(l) {
    var st = stateOf(l);
    var tick = '';
    if (l.check) {
      tick = '<div style="margin-top:8px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">'
        + '<button class="btn xs' + (l.ticked ? '' : ' pri') + '" data-tick="' + esc(l.key) + '" data-to="' + (l.ticked ? '0' : '1') + '">' + (l.ticked ? 'Untick' : 'Tick as done') + '</button>'
        + '<span class="note">' + (l.ticked ? 'Ticked by ' + esc(l.ticked.by) + ', ' + esc(when(l.ticked.at)) + (l.ticked.note ? ' · ' + esc(l.ticked.note) : '') : 'Not ticked') + '</span></div>';
    }
    return '<div class="row" data-line="' + esc(l.key) + '" style="grid-template-columns:1fr auto;align-items:start">'
      + '<div class="rt"><b style="white-space:normal">' + esc(l.label) + '</b><span>' + esc(l.detail) + '</span>'
      + (l.clears ? '<span style="margin-top:4px">What clears it: ' + esc(l.clears) + '</span>' : '') + tick + '</div>'
      + '<div class="ra"><span class="pill ' + st[0] + '">' + esc(st[1]) + '</span></div></div>';
  }
  function owedList(owed) {
    if (!owed.length) return '';
    return '<div class="note" style="margin-top:8px">Still owed:</div><div data-owed>' + owed.map(function (o) {
      return '<div class="row" style="grid-template-columns:1fr auto;min-height:0;padding:7px 0"><span class="rt"><span style="color:var(--t2)">' + esc(o.label) + '</span></span><span class="ra"><span class="pill mut">' + esc(OWNER[o.owner] || o.owner) + '</span></span></div>';
    }).join('') + '</div>';
  }
  function switchCard(c) {
    var s = c.switch, mode = s.mode, name = c.card.venue.name;
    var html = '<div class="card" id="adSwitch"><div class="h2">Mode</div>'
      + '<div class="seg" style="margin-top:10px" role="group" aria-label="The venue’s mode">' + ['demo', 'test', 'live'].map(function (m) {
        return '<button disabled class="' + (m === mode ? 'on' : '') + '" data-mode-shown="' + m + '">' + m.toUpperCase() + '</button>';
      }).join('') + '</div>';
    if (s.test.offered) {
      html += '<div class="hair"></div><div class="lbl">' + (mode === 'live' ? 'Back to test' : 'Demo to test') + '</div>'
        + (s.test.allowed ? '<p class="note" style="margin-top:6px">' + (mode === 'live' ? 'Takes the venue off live.' : 'Nothing a test night needs is owed.') + '</p>'
          : '<p class="note" style="margin-top:6px">A venue moves to test only when nothing a test night needs is owed.</p>' + owedList(s.test.owed))
        + '<button class="btn sm' + (s.test.allowed ? ' pri' : '') + '" id="adToTest" style="margin-top:10px"' + (s.test.allowed ? '' : ' disabled') + '>Move to test</button>';
    }
    if (s.live.offered) {
      html += '<div class="hair"></div><div class="lbl">Test to live</div>';
      if (s.live.locked) {
        html += '<div class="banner warn" id="adLiveLocked" style="margin-top:8px"><span><b>' + esc(s.live.reason) + '</b></span></div>' + owedList(s.live.owed)
          + '<button class="btn sm" id="adToLive" style="margin-top:10px" disabled aria-describedby="adLiveLocked">Go live</button>';
      } else if (!s.live.allowed) {
        html += '<p class="note" style="margin-top:6px">' + (mode === 'test' ? 'A venue goes live only when nothing on its card is owed for live.' : 'A venue goes to test first, then to live.') + '</p>' + owedList(s.live.owed)
          + '<button class="btn sm" id="adToLive" style="margin-top:10px" disabled>Go live</button>';
      } else {
        html += '<p class="note" style="margin-top:6px">Nothing is owed for live. To confirm, type the venue’s name exactly: ' + esc(name) + '</p>'
          + '<input class="inp" id="adLiveName" style="margin-top:8px" autocomplete="off" aria-label="The venue’s name">'
          + '<button class="btn sm bad" id="adToLive" style="margin-top:10px">Go live</button>';
      }
    }
    return html + '<p class="note" id="adSwitchNote" role="status" style="margin-top:10px"></p></div>';
  }
  function demoCard(d) {
    return '<div class="card" id="adDemo"><div class="h2">Demo link</div>'
      + '<p class="note" style="margin-top:8px">' + (d.ready ? 'This venue has everything a demo link needs.' : 'This venue cannot have a demo link yet.') + '</p>'
      + (d.ready ? '' : owedList(d.owed))
      + '<p class="note" style="margin-top:8px">' + esc(d.how) + '</p></div>';
  }
  function intakeCard(slug) {
    return '<div class="card" id="adIntake"><div class="h2">Intake sheets</div>'
      + '<p class="note" style="margin-top:8px">Choose every .csv file of the venue’s intake folder' + (slug ? '' : ' (and its 3D room file, if its page has one)') + '. They are checked first; nothing is saved until you load them.</p>'
      + '<input type="file" id="adFiles" multiple accept=".csv,.html,text/csv" class="inp" style="margin-top:10px;height:auto;padding:12px 14px">'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="adCheck" disabled>Check the sheets</button><button class="btn sm pri" id="adLoad" disabled>Load</button></div>'
      + '<div id="adFindings" role="status" style="margin-top:10px"></div>'
      + (slug ? '<div class="hair"></div><div class="lbl">The sheets as they stand</div><div style="margin-top:8px"><button class="btn sm" id="adExport">Show the current sheets</button></div><div id="adSheets" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"></div>' : '')
      + '</div>';
  }
  var NEED = [['demo', 'Still owed before a demo link'], ['test', 'Still owed before a test night'], ['live', 'Still owed before going live'], ['optional', 'Optional, not sent']];
  function wireIntake(slug) {
    var files = document.getElementById('adFiles'), check = document.getElementById('adCheck'), load = document.getElementById('adLoad'), box = document.getElementById('adFindings');
    var sent = null;
    async function read() {
      var sheets = {}, room = null, others = [];
      for (var i = 0; i < files.files.length; i++) {
        var f = files.files[i], n = f.name;
        if (/\.csv$/i.test(n)) sheets[n.toLowerCase()] = await f.text(); else others.push(f);
      }
      /* the 3D room file is the one the venue sheet names; any other file is left out */
      var named = /^room_file,[^\n]*?,([^,\n]+\.html)\s*$/m.exec(sheets['venue.csv'] || '');
      for (var j = 0; j < others.length; j++) if (named && others[j].name === named[1]) room = await others[j].text();
      return room == null ? { sheets: sheets } : { sheets: sheets, room: room };
    }
    files.addEventListener('change', function () { sent = null; load.disabled = true; check.disabled = !files.files.length; box.innerHTML = ''; });
    check.addEventListener('click', async function () {
      check.disabled = true; load.disabled = true; box.innerHTML = '<p class="note">Checking…</p>';
      var body = await read(), r = await admin('intake-check', body);
      check.disabled = false;
      if (!r.ok) { box.innerHTML = '<div class="banner bad"><span>' + esc(r.reason) + '</span></div>'; return; }
      if (!r.clean) {
        var by = {}; r.problems.forEach(function (p) { (by[p.sheet] = by[p.sheet] || []).push(p); });
        box.innerHTML = '<div class="banner bad" id="adProblems"><span><b>Nothing can be loaded yet.</b> ' + r.problems.length + (r.problems.length === 1 ? ' thing' : ' things') + ' to correct in the sheets.</span></div>'
          + Object.keys(by).map(function (s) { return '<div class="lbl" style="margin-top:10px">' + esc(s) + '</div>' + by[s].map(function (p) { return '<p class="note" style="margin-top:4px;color:var(--t2)">' + esc(p.sentence) + '</p>'; }).join(''); }).join('');
        return;
      }
      if (slug && r.venue.slug !== slug) {
        box.innerHTML = '<div class="banner bad"><span><b>These sheets are for another venue</b> (' + esc(r.venue.name) + '). Load them from the list of venues.</span></div>';
        return;
      }
      sent = body; load.disabled = false;
      var html = '<div class="banner ok" id="adClean"><span><b>The sheets are clean:</b> ' + esc(r.venue.name) + ', ' + r.tables + ' tables. '
        + (r.exists ? 'Loading replaces what this venue holds from its sheets; its mode stays as it is.' : 'This is a new venue: it will start in demo mode.') + '</span></div>';
      NEED.forEach(function (n) {
        var rows = r.owed.filter(function (o) { return o.neededFor === n[0]; });
        if (!rows.length) return;
        html += '<div class="lbl" style="margin-top:10px">' + n[1] + ' (' + rows.length + ')</div>' + rows.map(function (o) {
          return '<p class="note" style="margin-top:4px;color:var(--t2)">' + esc(o.label) + (o.note ? ': ' + esc(o.note) : '') + ' <span style="color:var(--t3)">· ' + esc(o.sheet) + ' · from ' + esc(OWNER[o.owner] || o.owner) + '</span></p>';
        }).join('');
      });
      box.innerHTML = html;
    });
    load.addEventListener('click', async function () {
      if (!sent) return;
      load.disabled = true; check.disabled = true;
      var r = await admin('intake-load', sent);
      check.disabled = false;
      if (!r.ok) { box.innerHTML = '<div class="banner bad"><span>' + esc(r.reason) + '</span></div>'; return; }
      toast(r.venue.name + ' is loaded, in ' + r.mode + ' mode.');
      if (location.hash === '#/venue/' + r.venue.slug) route(); else location.hash = '#/venue/' + r.venue.slug;
    });
    var exp = document.getElementById('adExport');
    if (exp) exp.addEventListener('click', async function () {
      exp.disabled = true;
      var r = await admin('intake-export', { venue: slug }), holder = document.getElementById('adSheets');
      exp.disabled = false;
      if (!r.ok) { holder.innerHTML = '<p class="note">' + esc(r.reason) + '</p>'; return; }
      holder.innerHTML = '';
      Object.keys(r.sheets).sort().forEach(function (name) {
        var b = document.createElement('button'); b.className = 'btn xs'; b.textContent = 'Download ' + name; b.dataset.sheet = name;
        b.addEventListener('click', function () {
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.sheets[name]], { type: 'text/csv' })); a.download = name;
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        });
        holder.appendChild(b);
      });
    });
  }

  async function venue(slug) {
    show('<p class="note">Reading the readiness card…</p>');
    var c = await admin('card', { venue: slug });
    if (!c.ok) return problem(c);
    var card = c.card;
    var html = '<div><button class="btn xs" id="adBack">All venues</button></div>'
      + '<div class="sech" style="margin-top:2px"><div class="h1" id="adVenueName">' + esc(card.venue.name) + '</div><span class="pill ' + MODE_PILL[card.venue.mode] + '" id="adMode">' + esc(String(card.venue.mode).toUpperCase()) + '</span></div>'
      + lockBanner(c.lock) + switchCard(c);
    html += '<div class="sech"><div class="h2">Readiness card</div><span>' + card.lines.length + ' lines</span></div>';
    GROUPS.forEach(function (g) {
      var lines = card.lines.filter(function (l) { return (l.blocks[0] || 'none') === g[0]; });
      if (!lines.length) return;
      html += '<div class="card" data-group="' + g[0] + '" style="padding-bottom:4px"><div class="sech" style="margin:0 0 4px"><div class="lbl">' + g[1] + '</div><span>' + lines.length + '</span></div>' + lines.map(lineRow).join('') + '</div>';
    });
    html += '<div class="sech"><div class="h2">Intake</div><span>the venue’s own sheets</span></div>' + intakeCard(slug)
      + '<div class="sech"><div class="h2">Demo link</div><span></span></div>' + demoCard(c.demo_link);
    var at = document.getElementById('view').scrollTop;
    show(html);
    document.getElementById('view').scrollTop = venue.keep ? at : 0; venue.keep = false;
    document.getElementById('adBack').addEventListener('click', function () { location.hash = '#/'; });
    page.querySelectorAll('[data-tick]').forEach(function (b) {
      b.addEventListener('click', async function () {
        b.disabled = true;
        var r = await admin('tick', { venue: slug, check: b.dataset.tick, ticked: b.dataset.to === '1' });
        if (!r.ok) { b.disabled = false; toast(r.reason); return; }
        venue.keep = true; venue(slug);
      });
    });
    var say = function (r) {
      var n = document.getElementById('adSwitchNote');
      n.style.color = 'var(--bad)';
      n.textContent = r.reason + (r.owed && r.owed.length ? ' Still owed: ' + r.owed.map(function (o) { return o.label; }).join('; ') + '.' : '');
    };
    var move = async function (to, typed) {
      var r = await admin('mode', typed == null ? { venue: slug, to: to } : { venue: slug, to: to, typed_name: typed });
      if (!r.ok) { say(r); return; }
      toast(card.venue.name + ' is now in ' + r.mode + ' mode.'); venue(slug);
    };
    var toTest = document.getElementById('adToTest'), toLive = document.getElementById('adToLive');
    if (toTest) toTest.addEventListener('click', function () { move('test'); });
    if (toLive) toLive.addEventListener('click', function () { var n = document.getElementById('adLiveName'); move('live', n ? n.value : ''); });
    wireIntake(slug);
  }

  function problem(r) {
    if (r.code === 'sign_in_needed' || r.code === 'not_admin') { enter(); return; }
    show('<div class="card"><p class="note">' + esc(r.reason || 'That could not be read just now.') + '</p><button class="btn sm" id="adAgain" style="margin-top:10px">Try again</button></div>');
    document.getElementById('adAgain').addEventListener('click', route);
  }
  function route() {
    var m = /^#\/venue\/([a-z0-9-]+)$/.exec(location.hash);
    if (m) venue(m[1]); else list();
  }

  out.style.display = 'none';
  out.addEventListener('click', async function () { await B.auth.signOut(); location.hash = ''; location.reload(); });
  if (!B.live) {
    /* no back end is written in config.js: Admin has no demo, so it shows nothing */
    show('<div class="card"><div class="h2">Not connected</div><p class="note" style="margin-top:8px">This copy of BUBL Admin is not connected to a back end. Admin has no demo mode: it only ever shows what a real back end holds.</p></div>');
    return;
  }
  root.addEventListener('hashchange', function () { if (!gate) route(); });
  (async function () {
    var phone = null;
    try { phone = await B.auth.phone(); } catch (_) {}
    if (phone) enter(); else askNumber();
  })();
})(typeof globalThis !== 'undefined' ? globalThis : this);
