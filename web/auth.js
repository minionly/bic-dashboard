/* Cổng đăng nhập Firebase cho bản web của dashboard.
   - Đăng nhập: Google hoặc link gửi qua email (Firebase gửi, không cần mật khẩu).
   - Quyền xem: ai đăng nhập (email đã xác thực) cũng xem được; quản trị viên là owner, admins trong config.json và admins/{email} trên Firestore.
   - Dữ liệu: data/current + chunks/{ver}_{i}, nén gzip, chỉ tải sau khi đăng nhập.
   - Nhật ký: visits (vào được) và denied (bị từ chối).
   Trang dashboard chờ window.KN_WEB.data rồi mới dựng. */
(function () {
  'use strict';
  var C = window.KN_CONFIG || {};
  var FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var CHUNK = 900000;
  function low(s) { return String(s || '').trim().toLowerCase(); }
  var OWNER = low(C.owner);
  var ADMINS = (C.admins || []).map(low).filter(Boolean);
  if (OWNER && ADMINS.indexOf(OWNER) < 0) ADMINS.push(OWNER);
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

  var resolveReady, resolveData;
  var KN = window.KN_WEB = {
    ready: new Promise(function (r) { resolveReady = r; }),
    data: new Promise(function (r) { resolveData = r; })
  };

  var F = null, user = null, me = null, view = '', lastErr = '', curRaw = null;

  /* ---------- DOM ---------- */
  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'on') for (var ev in v) n.addEventListener(ev, v[ev]);
      else if (k === 'html') n.innerHTML = v; // chỉ dùng cho SVG tĩnh viết trong file này
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return n;
  }
  var G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  var gate = el('div', { id: 'kn-gate', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'kn-h' });
  document.body.appendChild(gate);

  function card() {
    var c = el('div', { 'class': 'kn-card' },
      el('div', { 'class': 'kn-mark' }, el('b', { text: 'BIC' }), el('span', { text: 'Điều hành bán lẻ · bản demo' })));
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) c.appendChild(arguments[i]);
    gate.replaceChildren(c);
    gate.hidden = false;
    var f = c.querySelector('input,button.pri');
    if (f) setTimeout(function () { try { f.focus(); } catch (e) {} }, 30);
  }
  function errBox() { return lastErr ? el('div', { 'class': 'kn-err', role: 'alert', text: lastErr }) : null; }
  function busy(text, pct) {
    var bar = pct == null ? null : el('div', { 'class': 'kn-bar' }, el('i', { style: 'width:' + Math.round(pct) + '%' }));
    card(el('h1', { id: 'kn-h', text: text }), el('div', { style: 'display:flex;align-items:center;gap:10px' }, el('span', { 'class': 'kn-spin' }), el('p', { style: 'margin:0', text: 'Vui lòng chờ trong giây lát.' })), bar);
  }

  /* ---------- Các màn hình ---------- */
  function show(v, extra) {
    view = v;
    if (v === 'config') return card(el('h1', { id: 'kn-h', text: 'Trang chưa được cấu hình' }),
      el('p', { text: 'Chủ trang cần điền firebaseConfig vào config.json rồi dựng lại.' }));
    if (v === 'boot') return busy('Đang kiểm tra đăng nhập');
    if (v === 'signin') {
      var inp = el('input', { 'class': 'kn-in', id: 'kn-em', type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'ten@congty.vn', required: true });
      var send = el('button', { 'class': 'kn-btn pri', type: 'submit', text: 'Gửi link đăng nhập' });
      var form = el('form', { on: { submit: function (e) { e.preventDefault(); sendLink(inp.value, send); } } },
        el('label', { 'class': 'kn-lab', 'for': 'kn-em', text: 'Email' }), inp, send);
      var g = el('button', { 'class': 'kn-btn', type: 'button', html: G_ICON + '<span>Tiếp tục với Google</span>', on: { click: function () { google(g); } } });
      return card(el('h1', { id: 'kn-h', text: 'Đăng nhập để xem' }),
        g, el('div', { 'class': 'kn-or', text: 'hoặc nhận link qua email' }), form, errBox());
    }
    if (v === 'sent') return card(el('h1', { id: 'kn-h', text: 'Kiểm tra hộp thư' }),
      el('p', null, 'Link đăng nhập đã gửi tới ', el('b', { text: extra }), '. Mở email trên chính thiết bị này và bấm link. Nếu không thấy, xem thư mục Spam hoặc Quảng cáo.'),
      el('div', { 'class': 'kn-row' },
        el('button', { 'class': 'kn-link', type: 'button', text: 'Dùng email khác', on: { click: function () { lastErr = ''; show('signin'); } } })));
    if (v === 'confirm') {
      var ci = el('input', { 'class': 'kn-in', id: 'kn-em2', type: 'email', autocomplete: 'email', placeholder: 'ten@congty.vn', required: true });
      var cb = el('button', { 'class': 'kn-btn pri', type: 'submit', text: 'Xác nhận và vào trang' });
      return card(el('h1', { id: 'kn-h', text: 'Xác nhận email' }),
        el('p', { text: 'Link được mở trên một thiết bị khác với nơi yêu cầu. Nhập lại email đã nhận link.' }),
        el('form', { on: { submit: function (e) { e.preventDefault(); finishLink(ci.value, cb); } } },
          el('label', { 'class': 'kn-lab', 'for': 'kn-em2', text: 'Email' }), ci, cb), errBox());
    }
    if (v === 'denied') return card(el('h1', { id: 'kn-h', text: 'Email này chưa được cấp quyền' }),
      el('p', null, 'Bạn đã đăng nhập bằng ', el('b', { text: extra || '' }), ', nhưng email này chưa có trong danh sách được xem. Hãy liên hệ người gửi link để được thêm, rồi tải lại trang.'),
      el('div', { 'class': 'kn-row' },
        el('button', { 'class': 'kn-btn', type: 'button', style: 'width:auto;padding:0 16px', text: 'Đăng nhập bằng email khác', on: { click: signOut } }),
        el('button', { 'class': 'kn-link', type: 'button', text: 'Tải lại', on: { click: function () { location.reload(); } } })));
    if (v === 'unverified') return card(el('h1', { id: 'kn-h', text: 'Email chưa được xác thực' }),
      el('p', { text: 'Tài khoản này chưa xác thực email. Hãy đăng nhập bằng Google hoặc bằng link gửi qua email.' }),
      el('button', { 'class': 'kn-btn', type: 'button', text: 'Đăng nhập lại', on: { click: signOut } }));
    if (v === 'empty') return card(el('h1', { id: 'kn-h', text: 'Chưa có dữ liệu' }),
      el('p', { text: me && me.owner ? 'Đăng nhập thành công. Nạp tệp dữ liệu JSON lần đầu để mở dashboard.' : 'Chủ trang chưa nạp dữ liệu. Vui lòng quay lại sau.' }),
      me && me.owner ? el('button', { 'class': 'kn-btn pri', type: 'button', text: 'Mở Quản trị để nạp dữ liệu', on: { click: function () { openAdmin('data'); } } }) : null,
      el('div', { 'class': 'kn-row' }, el('button', { 'class': 'kn-link', type: 'button', text: 'Đăng xuất', on: { click: signOut } })));
    if (v === 'error') return card(el('h1', { id: 'kn-h', text: 'Không mở được trang' }),
      el('p', { text: extra || 'Đã có lỗi khi kết nối.' }),
      el('button', { 'class': 'kn-btn pri', type: 'button', text: 'Thử lại', on: { click: function () { location.reload(); } } }),
      el('div', { 'class': 'kn-row' }, el('button', { 'class': 'kn-link', type: 'button', text: 'Đăng xuất', on: { click: signOut } })));
  }

  function msg(e) {
    var c = (e && e.code) || '';
    var m = {
      'auth/invalid-email': 'Email không hợp lệ.',
      'auth/invalid-action-code': 'Link đã hết hạn hoặc đã được dùng. Hãy gửi link mới.',
      'auth/expired-action-code': 'Link đã hết hạn. Hãy gửi link mới.',
      'auth/unauthorized-continue-uri': 'Tên miền của trang chưa được thêm vào Firebase (Authentication → Settings → Authorized domains).',
      'auth/unauthorized-domain': 'Tên miền của trang chưa được thêm vào Firebase (Authentication → Settings → Authorized domains).',
      'auth/operation-not-allowed': 'Cách đăng nhập này chưa được bật trong Firebase.',
      'auth/quota-exceeded': 'Đã vượt giới hạn gửi email trong ngày. Hãy thử lại sau hoặc đăng nhập bằng Google.',
      'auth/too-many-requests': 'Thử quá nhiều lần. Hãy đợi vài phút.',
      'auth/network-request-failed': 'Mất kết nối mạng. Hãy thử lại.',
      'auth/popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập Google. Hãy cho phép cửa sổ bật lên rồi thử lại.',
      'unavailable': 'Không kết nối được máy chủ dữ liệu. Hãy kiểm tra mạng rồi thử lại.'
    }[c];
    return m || ((e && e.message) ? e.message.replace(/^Firebase:\s*/, '') : 'Đã có lỗi.');
  }

  /* ---------- Đăng nhập ---------- */
  function cleanUrl() {
    try { history.replaceState(null, '', location.origin + location.pathname + location.hash); } catch (e) {}
  }
  function sendLink(v, btn) {
    var em = low(v);
    if (!EMAIL_RE.test(em)) { lastErr = 'Email không hợp lệ.'; return show('signin'); }
    btn.disabled = true; btn.textContent = 'Đang gửi…';
    F.sendSignInLinkToEmail(F.auth, em, { url: location.origin + location.pathname, handleCodeInApp: true }).then(function () {
      try { localStorage.setItem('kn_email', em); } catch (e) {}
      lastErr = ''; show('sent', em);
    }, function (e) { lastErr = msg(e); show('signin'); });
  }
  function finishLink(v, btn) {
    var em = low(v);
    if (!EMAIL_RE.test(em)) { lastErr = 'Email không hợp lệ.'; return show('confirm'); }
    if (btn) { btn.disabled = true; btn.textContent = 'Đang xác nhận…'; } else busy('Đang xác nhận link');
    return F.signInWithEmailLink(F.auth, em, location.href).then(function () {
      try { localStorage.removeItem('kn_email'); } catch (e) {}
      cleanUrl(); lastErr = '';
    }, function (e) {
      cleanUrl(); lastErr = msg(e);
      show(e && e.code === 'auth/invalid-email' ? 'confirm' : 'signin');
    });
  }
  function google(btn) {
    var p = new F.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    btn.disabled = true;
    F.signInWithPopup(F.auth, p).catch(function (e) {
      btn.disabled = false;
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
      if (e && e.code === 'auth/popup-blocked') return F.signInWithRedirect(F.auth, p);
      lastErr = msg(e); show('signin');
    });
  }
  function signOut() {
    try { localStorage.removeItem('kn_email'); } catch (e) {}
    (F ? F.signOut(F.auth) : Promise.resolve()).then(function () { location.replace(location.origin + location.pathname); });
  }

  /* ---------- Nhật ký ---------- */
  function shortUA() {
    var u = navigator.userAgent || '';
    var b = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /CocCoc/.test(u) ? 'Cốc Cốc' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Khác';
    var o = /iPhone|iPad/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'Khác';
    return b + ' · ' + o;
  }
  function logEntry(col, kind) {
    if (!user) return Promise.resolve();
    var via = (user.providerData || []).map(function (p) { return p.providerId; }).join(',');
    return F.addDoc(F.collection(F.db, col), {
      email: low(user.email), at: F.serverTimestamp(), kind: kind,
      via: via.indexOf('google') >= 0 ? 'google' : 'email-link',
      ua: shortUA(), name: String(user.displayName || '').slice(0, 120)
    }).catch(function (e) { console.warn('[KN] Không ghi được nhật ký:', e && e.code); });
  }

  /* ---------- Dữ liệu ---------- */
  function gunzip(bytes) {
    var ds = new DecompressionStream('gzip');
    return new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  }
  function gzip(text) {
    var cs = new CompressionStream('gzip');
    return new Response(new Blob([text]).stream().pipeThrough(cs)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function loadData(meta) {
    var n = meta.n, done = 0, parts = new Array(n);
    busy('Đang tải dữ liệu', 0);
    var jobs = [];
    for (var i = 0; i < n; i++) (function (i) {
      jobs.push(F.getDoc(F.doc(F.db, 'chunks', meta.ver + '_' + i)).then(function (s) {
        if (!s.exists()) throw new Error('Thiếu mảnh dữ liệu số ' + (i + 1) + '. Hãy nạp lại dữ liệu.');
        parts[i] = s.data().b.toUint8Array();
        done++; busy('Đang tải dữ liệu', done / n * 90);
      }));
    })(i);
    return Promise.all(jobs).then(function () {
      var len = parts.reduce(function (a, p) { return a + p.length; }, 0), all = new Uint8Array(len), o = 0;
      parts.forEach(function (p) { all.set(p, o); o += p.length; });
      return meta.gz ? gunzip(all) : all.buffer;
    }).then(function (buf) {
      busy('Đang dựng bảng điều hành', 95);
      return JSON.parse(new TextDecoder('utf-8').decode(buf));
    });
  }

  function onSignedIn(u) {
    user = u;
    var em = low(u.email);
    if (!u.emailVerified) return show('unverified');
    me = { email: em, owner: !!OWNER && em === OWNER, admin: ADMINS.indexOf(em) >= 0, name: u.displayName || '' };
    resolveReady(me);
    busy('Đang kiểm tra quyền xem');
    (me.admin ? Promise.resolve() : F.getDoc(F.doc(F.db, 'admins', em)).then(function (a) { if (a.exists()) me.admin = true; }, function () {}))
    .then(function () { return F.getDoc(F.doc(F.db, 'data', 'current')); }).then(function (s) {
      if (!s.exists()) { chip(); return show('empty'); }
      return loadData(s.data()).then(function (raw) {
        curRaw = raw;
        resolveData(raw);
        logEntry('visits', 'open');
        // Chờ React dựng xong rồi mới gỡ cổng
        var t0 = Date.now();
        (function wait() {
          var root = document.getElementById('root');
          if ((root && root.childElementCount) || Date.now() - t0 > 15000) { gate.hidden = true; gate.replaceChildren(); chip(); }
          else setTimeout(wait, 60);
        })();
      });
    }).catch(function (e) {
      if (e && e.code === 'permission-denied') { logEntry('denied', 'denied'); return show('denied', em); }
      console.error(e);
      show('error', msg(e));
    });
  }

  /* ---------- Dải phiên ---------- */
  function chip() {
    if (document.getElementById('kn-chip')) return;
    var c = el('div', { id: 'kn-chip' }, el('span', { 'class': 'e', title: me.email, text: me.email }),
      me.admin ? el('button', { type: 'button', text: 'Quản trị', on: { click: function () { openAdmin('log'); } } }) : null,
      el('button', { type: 'button', text: 'Đăng xuất', on: { click: signOut } }));
    document.body.appendChild(c);
  }

  /* ---------- Quản trị ---------- */
  var adm = null;
  function fill(n) {
    var kids = Array.prototype.slice.call(arguments, 1).filter(function (x) { return x != null && x !== false; });
    n.replaceChildren.apply(n, kids);
  }
  function fmtTime(ts) {
    var d = ts && ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : null);
    if (!d) return '…';
    return d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  function fmtBytes(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(n / 1024) + ' KB'; }
  function openAdmin(tab) {
    if (!me || !me.admin) return;
    if (!adm) {
      adm = el('div', { id: 'kn-adm', on: { click: function (e) { if (e.target === adm) adm.hidden = true; } } });
      document.body.appendChild(adm);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && adm && !adm.hidden) adm.hidden = true; });
    }
    var tabs = [['log', 'Nhật ký'], ['allow', 'Quản trị viên'], ['data', 'Dữ liệu']].concat(curRaw && curRaw.schema_version === 'bic-real-v1' ? [['plan', 'Kế hoạch']] : []);
    var body = el('div', { 'class': 'kn-body' });
    var tabBar = el('div', { 'class': 'kn-tabs', role: 'tablist' }, tabs.map(function (t) {
      return el('button', { type: 'button', role: 'tab', 'aria-selected': t[0] === tab ? 'true' : 'false', text: t[1], on: { click: function () { openAdmin(t[0]); } } });
    }));
    adm.replaceChildren(el('div', { 'class': 'kn-sheet' + (tab === 'plan' ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Quản trị' },
      el('div', { 'class': 'kn-sh' }, el('h2', { text: 'Quản trị' }), el('button', { 'class': 'kn-x', type: 'button', 'aria-label': 'Đóng', text: '×', on: { click: function () { adm.hidden = true; } } })),
      tabBar, body));
    adm.hidden = false;
    body.appendChild(el('p', { text: 'Đang tải…' }));
    ({ log: admLog, allow: admAllow, data: admData, plan: admPlan })[tab](body);
  }

  function admLog(body) {
    var q1 = F.getDocs(F.query(F.collection(F.db, 'visits'), F.orderBy('at', 'desc'), F.limit(500)));
    Promise.all([q1]).then(function (r) {
      var vis = r[0].docs.map(function (d) { return d.data(); }), den = [];
      var people = {};
      vis.forEach(function (v) { if (!people[v.email]) people[v.email] = { n: 0, last: v.at }; people[v.email].n++; });
      var since = new Date(Date.now() - 7 * 864e5);
      var week = vis.filter(function (v) { return v.at && v.at.toDate && v.at.toDate() > since; }).length;
      function table(rows) {
        return el('div', { 'class': 'kn-scroll' }, el('table', { 'class': 'kn-tbl' },
          el('thead', null, el('tr', null, el('th', { text: 'Thời điểm' }), el('th', { text: 'Email' }), el('th', { text: 'Cách vào' }), el('th', { text: 'Thiết bị' }))),
          el('tbody', null, rows.map(function (v) {
            return el('tr', null, el('td', { text: fmtTime(v.at) }), el('td', { 'class': 'e', text: v.email + (v.name ? ' (' + v.name + ')' : '') }),
              el('td', { text: v.via === 'google' ? 'Google' : 'Link email' }), el('td', { text: v.ua || '' }));
          }))));
      }
      var csv = el('button', { 'class': 'kn-btn', type: 'button', style: 'width:auto;padding:0 14px;height:36px;font-size:13px', text: 'Tải CSV', on: { click: function () {
        var lines = [['loai', 'thoi_diem', 'email', 'ten', 'cach_vao', 'thiet_bi']].concat(
          vis.map(function (v) { return ['vao', fmtTime(v.at), v.email, v.name || '', v.via, v.ua]; }),
          den.map(function (v) { return ['tu_choi', fmtTime(v.at), v.email, v.name || '', v.via, v.ua]; }));
        var text = '﻿' + lines.map(function (l) { return l.map(function (x) { return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
        var a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: 'nhat-ky-truy-cap.csv' });
        document.body.appendChild(a); a.click(); a.remove();
      } } });
      fill(body, 
        el('div', { 'class': 'kn-sum' },
          el('div', null, el('b', { text: String(Object.keys(people).length) }), 'người đã vào'),
          el('div', null, el('b', { text: String(week) }), 'lượt trong 7 ngày')),
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:12px' },
          el('h3', { style: 'margin:0', text: 'Lượt vào gần nhất' }), csv),
        el('p', { style: 'margin-top:6px', text: 'Mỗi lần mở trang sau khi đăng nhập được ghi một dòng. Giờ Việt Nam.' }),
        vis.length ? table(vis) : el('p', { text: 'Chưa có lượt vào nào.' }));
    }).catch(function (e) { fill(body, el('div', { 'class': 'kn-err', text: msg(e) })); });
  }

  function admAllow(body) {
    (me.owner ? F.getDocs(F.collection(F.db, 'admins')) : Promise.resolve({ docs: [] })).then(function (r) {
      var extra = r.docs.map(function (d) { return { id: d.id, d: d.data() }; });
      var inp = el('input', { 'class': 'kn-in', type: 'email', placeholder: 'ten@congty.vn', 'aria-label': 'Email quản trị mới' });
      var note = el('div');
      var add = el('button', { 'class': 'kn-btn pri', type: 'submit', text: 'Thêm' });
      function rm(id) {
        return el('button', { 'class': 'kn-link', type: 'button', text: 'Gỡ', on: { click: function () {
          F.deleteDoc(F.doc(F.db, 'admins', id)).then(function () { openAdmin('allow'); }, function (e) { note.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) })); });
        } } });
      }
      fill(body,
        el('p', { text: 'Ai đăng nhập bằng Google hoặc link email cũng xem được dashboard. Quản trị viên xem thêm được nhật ký truy cập.' }),
        me.owner ? el('form', { 'class': 'kn-add', on: { submit: function (e) {
          e.preventDefault();
          var v = low(inp.value);
          if (!EMAIL_RE.test(v)) return note.replaceChildren(el('div', { 'class': 'kn-err', text: 'Nhập email đầy đủ.' }));
          add.disabled = true;
          F.setDoc(F.doc(F.db, 'admins', v), { by: me.email, at: F.serverTimestamp() }).then(function () { openAdmin('allow'); },
            function (e) { add.disabled = false; note.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) })); });
        } } }, inp, add) : null,
        note,
        el('ul', { 'class': 'kn-list' }, ADMINS.map(function (a) {
          return el('li', null, el('span', null, a, el('span', { 'class': 'kn-tag', text: a === OWNER ? 'Chủ trang' : 'Quản trị' })));
        }).concat(extra.map(function (x) {
          return el('li', null, el('span', null, x.id, el('span', { 'class': 'kn-tag', text: 'Quản trị' })), rm(x.id));
        }))),
        !me.owner ? el('p', { style: 'margin-top:8px', text: 'Chỉ chủ trang thêm hoặc gỡ quản trị viên.' }) : null);
    }).catch(function (e) { fill(body, el('div', { 'class': 'kn-err', text: msg(e) })); });
  }

  function admData(body) {
    F.getDoc(F.doc(F.db, 'data', 'current')).then(function (s) {
      var m = s.exists() ? s.data() : null;
      var stat = el('div');
      var file = el('input', { type: 'file', accept: '.json,.gz,application/json,application/gzip', 'class': 'kn-in', style: 'padding:9px 12px;height:auto' });
      var go = el('button', { 'class': 'kn-btn pri', type: 'button', text: 'Nạp dữ liệu', style: 'width:auto;padding:0 18px', on: { click: function () {
        var f = file.files && file.files[0];
        if (!f) return stat.replaceChildren(el('div', { 'class': 'kn-err', text: 'Chọn tệp JSON trước.' }));
        upload(f, m, go, stat);
      } } });
      fill(body, 
        el('h3', { text: 'Dữ liệu đang dùng' }),
        m ? el('div', { 'class': 'kn-sum' },
          el('div', null, el('b', { text: fmtTime(m.at) }), 'nạp lúc'),
          el('div', null, el('b', { text: fmtBytes(m.raw || 0) }), 'dung lượng gốc'),
          el('div', null, el('b', { text: String(m.n) }), 'mảnh trên Firestore')) : el('p', { text: 'Chưa có dữ liệu.' }),
        m ? el('p', { text: 'Tệp: ' + (m.name || '') + ' · người nạp: ' + (m.by || '') }) : null,
        curRaw ? el('div', null,
          el('button', { 'class': 'kn-btn', type: 'button', style: 'width:auto;padding:0 14px;height:36px;font-size:13px', text: 'Tải về dữ liệu đang dùng (.json.gz)', on: { click: function (e) {
            /* 15/12 · Để đối chiếu với số BIC: tải đúng tệp trang đang dùng, bỏ các trường tạm bắt đầu bằng "_" */
            var b = e.currentTarget; b.disabled = true;
            gzip(JSON.stringify(curRaw, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })).then(function (bytes) {
              var a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type: 'application/gzip' })), download: 'bic-du-lieu-web-' + new Date().toISOString().slice(0, 10) + '.json.gz' });
              document.body.appendChild(a); a.click(); a.remove(); b.disabled = false;
            }).catch(function (er) { b.disabled = false; b.textContent = 'Chưa tải được: ' + msg(er); });
          } } }),
          el('p', { 'class': 'kn-mut', text: 'Tệp nén gồm đúng dữ liệu trang đang dùng (DTPS, 005, kế hoạch). Dùng để gửi đối chiếu số.' })) : null,
        curRaw && curRaw.schema_version === 'bic-real-v1' ? daily(m) : null,
        el('h3', { text: me.owner && curRaw && curRaw.schema_version === 'bic-real-v1' ? 'Thay toàn bộ dữ liệu' : 'Nạp tệp mới' }),
        me.owner ? el('div', null,
          el('p', { text: 'Chọn tệp JSON dữ liệu (cùng định dạng tệp đang dùng), hoặc bản nén .json.gz. Tệp được nén rồi lưu trên Firestore; chỉ người được cấp quyền tải được. Dữ liệu cũ bị thay ngay khi nạp xong.' }),
          file, go, stat)
          : el('p', { text: 'Chỉ chủ trang (' + OWNER + ') nạp được dữ liệu.' }));
    }).catch(function (e) { fill(body, el('div', { 'class': 'kn-err', text: msg(e) })); });
  }

  /* ---------- Kế hoạch: phân giao theo CTTV × tháng, sửa trực tiếp hoặc nạp từ Excel ---------- */
  function admPlan(body) {
    var ds = curRaw, B = window.BICIngest;
    if (!ds || ds.schema_version !== 'bic-real-v1') return fill(body, el('p', { text: 'Dữ liệu hiện tại chưa phải số BIC.' }));
    F.getDoc(F.doc(F.db, 'data', 'current')).then(function (snap) {
      var meta = snap.exists() ? snap.data() : null;
      var cos = ds.companies.filter(function (c) { return c.id !== B.NA_CO; }).slice().sort(function (a, b) { return a.id === '01' ? 1 : b.id === '01' ? -1 : a.name.localeCompare(b.name, 'vi'); });
      var years = Object.keys(ds.plans || {}).sort();
      var curY = ds.cur.slice(0, 4);
      var work = JSON.parse(JSON.stringify(ds.plans || {}));
      var year = work[curY] ? curY : (years[years.length - 1] || curY);
      var holder = el('div'), stat = el('div');
      function tr(v) { return Math.round(v / 1e4) / 100; }   // VND -> triệu, 2 số lẻ
      function fmtT(v) { return (v / 1e9).toFixed(2).replace('.', ',') + ' tỷ'; }
      function render() {
        var P = work[year] || {}, inputs = [];
        var tot = new Array(12).fill(0);
        cos.forEach(function (c) { (P[c.id] || []).forEach(function (v, i) { tot[i] += +v || 0; }); });
        var all = tot.reduce(function (a, b) { return a + b; }, 0);
        var ysel = el('select', { 'class': 'kn-in', style: 'width:auto;height:36px', on: { change: function (e) { if (e.target.value === '+') { var y = String(+(years[years.length - 1] || curY) + 1); if (!work[y]) { work[y] = {}; years.push(y); } year = y; } else year = e.target.value; render(); } } },
          years.concat(work[year] && years.indexOf(year) < 0 ? [year] : []).map(function (y) { var o = el('option', { value: y, text: 'Năm ' + y }); if (y === year) o.selected = true; return o; }).concat([el('option', { value: '+', text: 'Thêm năm ' + (+(years[years.length - 1] || curY) + 1) })]));
        var head = el('tr', null, [el('th', { text: 'CTTV' })].concat(Array.from({ length: 12 }, function (_, i) { return el('th', { 'class': 'n', text: 'T' + (i + 1) }); })).concat([el('th', { 'class': 'n', text: 'Cả năm' })]));
        var rows = cos.map(function (c) {
          var arr = P[c.id] || new Array(12).fill(0), sum = arr.reduce(function (a, b) { return a + (+b || 0); }, 0);
          return el('tr', null, [el('td', { 'class': 'e', text: c.name })].concat(arr.map(function (v, i) {
            var inp = el('input', { type: 'number', step: '0.01', min: '0', 'class': 'kn-pin', value: v ? String(tr(v)) : '', 'aria-label': c.name + ' tháng ' + (i + 1) + ' (triệu đồng)',
              on: { change: function (e) { var x = parseFloat(String(e.target.value).replace(',', '.')); if (!work[year]) work[year] = {}; if (!work[year][c.id]) work[year][c.id] = new Array(12).fill(0); work[year][c.id][i] = isFinite(x) ? Math.round(x * 1e6) : 0; render(); } } });
            return el('td', null, inp);
          })).concat([el('td', { 'class': 'n', text: sum ? tr(sum).toLocaleString('vi-VN') : '' })]));
        });
        var foot = el('tr', { 'class': 'kn-tot' }, [el('td', { text: 'Tổng (tỷ)' })].concat(tot.map(function (v) { return el('td', { 'class': 'n', text: v ? (v / 1e9).toFixed(2).replace('.', ',') : '' }); })).concat([el('td', { 'class': 'n', text: all ? (all / 1e9).toFixed(2).replace('.', ',') : '' })]));
        var xin = el('input', { type: 'file', accept: '.xlsx,.xls,.csv', style: 'display:none', on: { change: function (e) { var f = e.target.files[0]; if (f) importXlsx(f); e.target.value = ''; } } });
        holder.replaceChildren(
          el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:4px 0 10px' }, ysel,
            el('button', { 'class': 'kn-btn', type: 'button', text: 'Tải mẫu Excel', style: 'width:auto;padding:0 14px', on: { click: exportXlsx } }),
            el('button', { 'class': 'kn-btn', type: 'button', text: 'Nạp từ Excel', style: 'width:auto;padding:0 14px', on: { click: function () { xin.click(); } } }), xin,
            el('button', { 'class': 'kn-btn pri', type: 'button', text: 'Lưu kế hoạch', style: 'width:auto;padding:0 18px', on: { click: save } })),
          el('p', { 'class': 'kn-mut', text: 'Đơn vị: triệu đồng. Kế hoạch giao tổng cho CTTV (gồm Xe cơ giới và Con người), chưa chia theo nghiệp vụ hay kênh. Tháng có kế hoạch thì dashboard dùng kế hoạch; tháng chưa có thì dùng mốc tạm (bình quân 3 tháng trước).' }),
          el('div', { 'class': 'kn-scroll' }, el('table', { 'class': 'kn-tbl kn-plan' }, el('thead', null, head), el('tbody', null, rows.concat([foot])))),
          stat);
      }
      function exportXlsx() {
        loadXlsx().then(function (X) {
          var P = work[year] || {}, aoa = [['Mã CTTV', 'Đơn vị'].concat(Array.from({ length: 12 }, function (_, i) { return 'T' + (i + 1); }))];
          cos.forEach(function (c) { aoa.push([c.id, c.name].concat((P[c.id] || new Array(12).fill(0)).map(function (v) { return tr(+v || 0); }))); });
          var wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 8 }, { wch: 22 }];
          X.utils.book_append_sheet(wb, ws, 'Kế hoạch ' + year);
          X.writeFile(wb, 'Ke hoach ' + year + ' (trieu dong).xlsx');
        }).catch(function (e) { stat.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) })); });
      }
      function importXlsx(f) {
        loadXlsx().then(function (X) { return f.arrayBuffer().then(function (b) {
          var wb = X.read(new Uint8Array(b), { type: 'array' }), aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
          var byId = {}, byName = {}; cos.forEach(function (c) { byId[c.id] = c.id; byName[c.name.toLowerCase().replace(/\s+/g, ' ').trim()] = c.id; });
          var got = 0, miss = [], P = {};
          aoa.forEach(function (r) {
            var a = String(r[0] == null ? '' : r[0]).trim(), b = String(r[1] == null ? '' : r[1]).trim();
            var id = byId[a.length === 1 ? '0' + a : a] || byName[b.toLowerCase().replace(/\s+/g, ' ')] || byName[a.toLowerCase().replace(/\s+/g, ' ')];
            var vals = r.slice(2, 14).map(function (v) { var x = typeof v === 'number' ? v : parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return isFinite(x) ? Math.round(x * 1e6) : NaN; });
            if (!id) { if (b && vals.some(function (v) { return v > 0; })) miss.push(b || a); return; }
            if (vals.filter(function (v) { return !isNaN(v); }).length < 12) return;
            P[id] = vals; got++;
          });
          if (!got) throw new Error('Không đọc được dòng nào. Dùng đúng mẫu: cột A mã CTTV, cột B tên, cột C đến N là tháng 1 đến 12, đơn vị triệu đồng.');
          work[year] = P; render();
          stat.replaceChildren(el('p', { text: 'Đã đọc ' + got + ' CTTV cho năm ' + year + '. Kiểm tra bảng rồi bấm Lưu kế hoạch.' + (miss.length ? ' Không khớp tên: ' + miss.join(', ') + '.' : '') }));
        }); }).catch(function (e) { stat.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) })); });
      }
      function save(e) {
        var btn = e.currentTarget;
        var nd = JSON.parse(JSON.stringify(ds)); delete nd._cix;
        Object.keys(work).forEach(function (y) { if (!Object.keys(work[y]).length) delete work[y]; });
        nd.plans = work;
        nd.log = (nd.log || []).concat([{ at: new Date().toISOString(), by: me.email, what: 'Sửa kế hoạch năm ' + year }]).slice(-60);
        btn.disabled = true;
        putData(nd, 'Sửa kế hoạch ' + year, meta, btn, stat).then(function () { curRaw = nd; }).catch(function (er) { btn.disabled = false; stat.replaceChildren(el('div', { 'class': 'kn-err', text: msg(er) })); });
      }
      fill(body, el('h3', { text: 'Phân giao kế hoạch' }), holder);
      render();
    }).catch(function (e) { fill(body, el('div', { 'class': 'kn-err', text: msg(e) })); });
  }

  function stepper(stat) { return function (t, pct) { stat.replaceChildren(el('p', { style: 'margin-top:12px', text: t }), el('div', { 'class': 'kn-bar' }, el('i', { style: 'width:' + pct + '%' }))); }; }
  function upload(f, old, btn, stat) {
    btn.disabled = true;
    var step = stepper(stat);
    step('Đang đọc tệp…', 5);
    var read = /\.gz$/i.test(f.name)
      ? f.arrayBuffer().then(function (b) { return gunzip(new Uint8Array(b)); }).then(function (b) { return new TextDecoder('utf-8').decode(b); })
      : f.text();
    read.then(function (txt) {
      var raw;
      try { raw = JSON.parse(txt); } catch (e) { throw new Error('Tệp không phải JSON hợp lệ.'); }
      if (!raw || typeof raw !== 'object' || (!raw.operational && !raw.facts && !raw.companies && !raw.meta && raw.schema_version !== 'bic-real-v1'))
        throw new Error('Tệp không giống dữ liệu dashboard BIC (thiếu operational/companies).');
      return putData(raw, f.name, old, btn, stat);
    }).catch(function (e) {
      btn.disabled = false;
      stat.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) }));
    });
  }
  function putData(raw, name, old, btn, stat) {
    var step = stepper(stat);
    return Promise.resolve().then(function () {
      var min = JSON.stringify(raw);
      step('Đang nén…', 15);
      return gzip(min).then(function (gz) { return { gz: gz, rawLen: new TextEncoder().encode(min).length }; });
    }).then(function (r) {
      var ver = Date.now().toString(36), n = Math.ceil(r.gz.length / CHUNK), i = 0;
      function next() {
        if (i >= n) return Promise.resolve();
        var part = r.gz.subarray(i * CHUNK, (i + 1) * CHUNK);
        return F.setDoc(F.doc(F.db, 'chunks', ver + '_' + i), { ver: ver, i: i, b: F.Bytes.fromUint8Array(part) }).then(function () {
          i++; step('Đang tải lên mảnh ' + i + '/' + n + '…', 20 + 70 * i / n); return next();
        });
      }
      return next().then(function () {
        return F.setDoc(F.doc(F.db, 'data', 'current'), { ver: ver, n: n, gz: true, bytes: r.gz.length, raw: r.rawLen, name: name, by: me.email, at: F.serverTimestamp() });
      }).then(function () {
        if (!old || !old.ver) return;
        var dels = [];
        for (var k = 0; k < old.n; k++) dels.push(F.deleteDoc(F.doc(F.db, 'chunks', old.ver + '_' + k)).catch(function () {}));
        return Promise.all(dels);
      }).then(function () {
        stat.replaceChildren(el('p', { 'class': 'kn-ok', text: 'Đã nạp ' + fmtBytes(r.rawLen) + ' (nén còn ' + fmtBytes(r.gz.length) + '). ' }),
          el('button', { 'class': 'kn-btn pri', type: 'button', style: 'width:auto;padding:0 18px;margin-top:8px', text: 'Tải lại trang để xem dữ liệu mới', on: { click: function () { location.reload(); } } }));
      });
    });
  }

  /* ---------- Nạp số hằng ngày (bic-real-v1): đọc tệp ngay trên máy, chỉ gửi bảng tổng lên ---------- */
  var XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = XLSX_URL;
      sc.onload = function () { ok(window.XLSX); }; sc.onerror = function () { no(new Error('Không tải được thư viện đọc Excel. Kiểm tra mạng rồi thử lại.')); };
      document.head.appendChild(sc);
    });
  }
  function vnd(v) { return (v / 1e9).toFixed(2).replace('.', ',') + ' tỷ'; }
  function readFile(f, source, opt, onPct) {
    var B = window.BICIngest, out = [], H = null, rows = 0;
    var o = { uid2code: opt.uid2code, polMap: opt.polMap, source: source };
    function onRow(r) { if (!H) { H = B.headerMap(r); return; } if (r.length < 2) return; rows++; var x = B.normalize(r, H, o); if (x) out.push(x); }
    function check() { if (!H || (H.date == null) || (H.money == null && H.amount == null)) throw new Error(f.name + ': không thấy cột reporting_date hoặc cột tiền. Đây có phải tệp DTPS/005 của BIC không?'); return { recs: out, rows: rows }; }
    if (/\.xlsx?$/i.test(f.name)) {
      return loadXlsx().then(function (X) { return f.arrayBuffer().then(function (b) {
        var wb = X.read(new Uint8Array(b), { type: 'array', dense: true });
        var aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
        aoa.forEach(function (r) { onRow(r.map(function (v) { return v; })); }); onPct(100); return check();
      }); });
    }
    var p = new B.CsvParser(onRow), done = 0, total = f.size || 1;
    var reader = f.stream().getReader(), dec = new TextDecoder('utf-8'), first = true;
    function pump() {
      return reader.read().then(function (r) {
        if (r.done) { var t = dec.decode(); if (t) p.push(t); p.end(); onPct(100); return check(); }
        done += r.value.length; var s = dec.decode(r.value, { stream: true });
        if (first) { first = false; if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1); }
        p.push(s); onPct(done / total * 100); return pump();
      });
    }
    return pump();
  }
  function daily(meta) {
    var B = window.BICIngest, ds = curRaw;
    var box = el('div', { 'class': 'kn-daily' });
    var file = el('input', { type: 'file', multiple: 'multiple', accept: '.csv,.xlsx,.xls', 'class': 'kn-in', style: 'padding:9px 12px;height:auto' });
    var stat = el('div');
    var go = el('button', { 'class': 'kn-btn pri', type: 'button', text: 'Đọc tệp', style: 'width:auto;padding:0 18px', on: { click: function () {
      var fs = Array.prototype.slice.call(file.files || []);
      if (!fs.length) return stat.replaceChildren(el('div', { 'class': 'kn-err', text: 'Chọn tệp DTPS tháng hiện tại và/hoặc tệp 005.' }));
      go.disabled = true;
      var is005 = function (f) { return /005/.test(f.name); };
      var order = fs.filter(function (f) { return !is005(f); }).concat(fs.filter(is005));   // đọc DTPS trước để tra CTTV, kênh cho 005
      var opt = { uid2code: ds.uid2code || {}, polMap: new Map() }, all = [], info = [], i = 0;
      var step = stepper(stat);
      function next() {
        if (i >= order.length) return Promise.resolve();
        var f = order[i], src = is005(f) ? 'DT005' : 'DTPS';
        return readFile(f, src, opt, function (pc) { step('Đang đọc ' + f.name + ' (' + (i + 1) + '/' + order.length + ')…', (i + pc / 100) / order.length * 100); }).then(function (r) {
          if (src === 'DTPS') B.policyMap(r.recs, opt.polMap);
          r.recs.forEach(function (x) { all.push(x); });
          info.push({ name: f.name, src: src, rows: r.rows, rev: r.recs.length }); i++; return next();
        });
      }
      next().then(function () { go.disabled = false; preview(all, info); }).catch(function (e) { go.disabled = false; stat.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) })); });
    } } });
    function have(line, month) {
      var t = 0; ds.dtps.forEach(function (r) { if (r[0].slice(0, 7) === month && B.lineOf(ds.cells[r[1]][1]) === line) t += r[2] + r[3] + r[4]; }); return t;
    }
    function preview(all, info) {
      var S = B.summarize(all), checks = [];
      var asOfDef = S.maxDd || [S.maxRd.MOTOR, S.maxRd.MISC].sort().pop() || ds.as_of;
      var asOf = el('input', { type: 'date', 'class': 'kn-in', value: asOfDef, style: 'width:auto;height:36px;padding:0 10px' });
      var rows = S.list.filter(function (o) { return o.src === 'DTPS'; }).map(function (o) {
        var cb = el('input', { type: 'checkbox' }); cb.checked = !!o.def; checks.push({ cb: cb, o: o });
        return el('tr', null, el('td', null, cb), el('td', { text: o.line === 'MOTOR' ? 'Xe cơ giới' : 'Con người, TN-HH' }), el('td', { text: o.month }),
          el('td', { 'class': 'n', text: String(o.n) }), el('td', { 'class': 'n', text: vnd(o.v) }), el('td', { 'class': 'n', text: vnd(have(o.line, o.month)) }));
      });
      var n5 = all.filter(function (r) { return r.src === 'DT005'; }), has5 = info.some(function (x) { return x.src === 'DT005'; });
      var apply = el('button', { 'class': 'kn-btn pri', type: 'button', text: 'Cập nhật dashboard', style: 'width:auto;padding:0 18px;margin-top:12px', on: { click: function () {
        var a = asOf.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(a)) return note.replaceChildren(el('div', { 'class': 'kn-err', text: 'Chọn ngày dữ liệu.' }));
        var months = { MOTOR: [], MISC: [] };
        checks.forEach(function (c) { if (c.cb.checked) months[c.o.line].push(c.o.month); });
        if (!months.MOTOR.length && !months.MISC.length && !has5) return note.replaceChildren(el('div', { 'class': 'kn-err', text: 'Chưa chọn tháng nào để thay.' }));
        var nd = JSON.parse(JSON.stringify(ds)); delete nd._cix;
        nd.as_of = a; nd.cur = a.slice(0, 7);
        var nT = B.replaceDTPS(nd, all, months), st5 = has5 ? B.replace005(nd, all) : null;
        if (!has5 && nd.cur !== ds.cur) nd.d005 = [];
        delete nd._cix;
        nd.log = (nd.log || []).concat([{ at: new Date().toISOString(), by: me.email, files: info, months: months, as_of: a, d005: st5 }]).slice(-60);
        apply.disabled = true;
        putData(nd, 'Nạp hằng ngày ' + a + ' · ' + info.map(function (x) { return x.name; }).join(', '), meta, apply, note).then(function () { curRaw = nd; }).catch(function (e) { apply.disabled = false; note.replaceChildren(el('div', { 'class': 'kn-err', text: msg(e) })); });
      } } });
      var note = el('div');
      stat.replaceChildren(
        el('p', { text: info.map(function (x) { return x.name + ': ' + x.rows + ' dòng, ' + x.rev + ' dòng doanh thu'; }).join(' · ') }),
        rows.length ? el('table', { 'class': 'kn-tbl' }, el('thead', null, el('tr', null, ['Thay', 'Nhóm', 'Tháng', 'Dòng', 'Doanh thu trong tệp', 'Đang có'].map(function (t) { return el('th', { text: t }); }))), el('tbody', null, rows)) : null,
        rows.length ? el('p', { 'class': 'kn-mut', text: 'Tháng được đánh dấu sẽ thay toàn bộ số DTPS cũ của nhóm đó. Mặc định: Xe = tháng mới nhất; Con người = các kỳ có bút toán ghi trong tháng mới nhất.' }) : null,
        has5 ? el('p', { text: 'Tệp 005: ' + n5.length + ' dòng doanh thu. Chỉ giữ dòng thuộc tháng của ngày dữ liệu và không sau ngày đó; thay toàn bộ 005 cũ.' }) : null,
        el('label', { style: 'display:flex;gap:10px;align-items:center;margin-top:10px' }, el('span', { text: 'Ngày dữ liệu' }), asOf),
        apply, note);
    }
    box.append(el('h3', { text: 'Nạp số hằng ngày' }),
      el('p', { text: 'Chọn tệp DTPS tháng hiện tại (CSV) và tệp 005 (Excel hoặc CSV), có thể chọn nhiều tệp một lúc. Trình duyệt đọc tệp ngay trên máy này; chỉ bảng tổng theo ngày × CTTV × nghiệp vụ × kênh được gửi lên, không gửi số đơn hay thông tin khách hàng.' }),
      el('p', { 'class': 'kn-mut', text: 'Dữ liệu hiện tại đến ' + ds.as_of + '. Tên tệp có "005" được hiểu là tệp 005.' }),
      file, go, stat);
    return box;
  }

  /* ---------- Khởi động ---------- */
  function main() {
    if (!C.firebase || !C.firebase.apiKey) return show('config');
    if (typeof DecompressionStream === 'undefined') return show('error', 'Trình duyệt này quá cũ. Hãy mở bằng Chrome, Edge, Safari 16.4 hoặc Firefox 113 trở lên.');
    show('boot');
    Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]).then(function (m) {
      F = Object.assign({}, m[1], m[2]);
      var app = m[0].initializeApp(C.firebase);
      F.auth = m[1].getAuth(app);
      F.auth.languageCode = 'vi';
      F.db = m[2].getFirestore(app);
      var pending = null;
      if (F.isSignInWithEmailLink(F.auth, location.href)) {
        var em = null;
        try { em = localStorage.getItem('kn_email'); } catch (e) {}
        if (em) pending = finishLink(em); else { show('confirm'); pending = 'confirm'; }
      }
      F.onAuthStateChanged(F.auth, function (u) {
        if (u) { if (!user || user.uid !== u.uid) onSignedIn(u); return; }
        if (user) return location.reload();
        if (pending === 'confirm' && view === 'confirm') return;
        if (pending && pending.then) return pending.then(function () { if (!F.auth.currentUser && view !== 'signin' && view !== 'confirm') show('signin'); });
        show('signin');
      });
    }).catch(function (e) { console.error(e); show('error', 'Không tải được thư viện đăng nhập. Hãy kiểm tra mạng rồi thử lại.'); });
  }
  main();
})();
