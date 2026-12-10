/* ================= Số thật của BIC (bic-real-v1) =================
   Một bộ quy tắc dùng chung cho hai việc: dựng dữ liệu lần đầu (Node, tools/build_real.js) và nạp tệp hằng ngày (trình duyệt, khung Quản trị).
   Tệp lưu trên Firestore là bản gọn (ds). Khi mở trang, expand(ds) dựng lại cấu trúc bic-demo-v1 + operational mà các màn hình đang đọc.

   Quy tắc mặc định, chờ BIC xác nhận (xem RULES):
   - Doanh thu: Xe cơ giới = exchange_money ở dòng dtt = DTPS; Con người = amount ở dòng amount_type = Phí bảo hiểm gốc. Doanh thu = −số tiền.
   - Ngày: Xe theo Report_Date. Con người theo kỳ account_month (Report_Date của Con người là ngày chốt kỳ); dòng mang ngày của tháng sau được đặt vào ngày cuối kỳ.
   - Kênh: Source_filter. Thiếu kênh hoặc CTTV (005 Xe): tra từ DTPS theo số đơn, không tra được thì vào "Chưa rõ kênh" và CTTV "Chưa phân bổ".
   - 005: chỉ lấy dòng có Report_Date thuộc tháng hiện tại và không sau ngày dữ liệu; cùng quy ước dấu với DTPS; nạp lại thì thay toàn bộ, không cộng dồn.
   - DTPS tháng hiện tại: nạp lại thì thay số của tháng đó (theo từng nhóm Xe, Con người), nên không trùng do nạp nhiều lần. Chưa bỏ dòng trùng hoàn toàn.
   - Kế hoạch: tệp chưa có. Mốc tạm = bình quân 3 tháng liền trước của từng ô (CTTV × nghiệp vụ × nhóm × kênh). */
(function (G) {
  'use strict';
  var REV = { MOTOR: 'DTPS', MISC: 'Phí bảo hiểm gốc' };
  var TNHH = { 'Trách nhiệm - Hỗn hợp': 1, 'Bảo lãnh': 1, 'Cyber': 1 };
  var NA_CO = '00', NA_CH = 'Chưa có thông tin', NA_NAME = 'Chưa có thông tin';
  /* Phạm vi bán lẻ: Con người không tính kênh Bancas (BIDV) và Bảo hiểm số. Chờ BIC xác nhận; đổi được trong ds.scope. */
  var DEFAULT_SCOPE = { exclude: { MISC: ['BIDV', 'Bảo hiểm số'] } };
  var PRODUCTS = [{ product_id: 'XCG', product_name: 'Xe cơ giới' }, { product_id: 'CN', product_name: 'Con người' }, { product_id: 'TN_HH', product_name: 'Trách nhiệm – Hỗn hợp' }];
  var RULES = [
    'Doanh thu Xe cơ giới: exchange_money ở dòng dtt = DTPS. Con người: amount ở dòng Phí bảo hiểm gốc (không tính bồi thường, phí được hưởng). Tệp ghi doanh thu là số âm, nên dashboard đổi dấu.',
    'Con người không tính kênh BIDV (Bancas) và Bảo hiểm số, chờ BIC xác nhận phạm vi.',
    'Tháng của Xe theo Report_Date. Tháng của Con người tạm theo kỳ account_month, vì Report_Date của Con người là ngày chốt kỳ; chờ BIC bổ sung cột ngày.',
    'Tháng hiện tại = DTPS + 005. 005 lấy mọi dòng có Report_Date thuộc tháng hiện tại; dòng mang ngày sau ngày dữ liệu được tính vào ngày dữ liệu. 005 Con người giữ dấu, 005 Xe đổi dấu.',
    'Giữ nguyên tệp thô, không lọc trùng. Nạp lại tệp DTPS hay 005 thì thay số cũ của tháng đó, không cộng dồn.',
    'Kế hoạch giao theo CTTV và tháng. Khi xem theo nghiệp vụ hoặc kênh, kế hoạch được chia theo cơ cấu phí 3 tháng liền trước của CTTV (ước tính). Tháng chưa có kế hoạch dùng mốc tạm = bình quân 3 tháng liền trước.'
  ];
  var AL = {
    line: ['line'], source: ['source'],
    date: ['report_date', 'reporting_date'], am: ['account_month'], policy: ['policy_code'],
    uid: ['cttv_id', 'unit_id'], code: ['cttv_code', 'unit_code'], sf: ['source_filter'],
    rt: ['record_type', 'dtt', 'amount_type'], pg: ['product_group', 'business_group_name'],
    money: ['sum_exchange_money', 'exchange_money'], amount: ['sum_amount', 'amount'],
    issue: ['issue_type', 'policy_issued_form'], dd: ['datadate'],
    uid2: ['cttv_id_from_dtps'], sf2: ['source_filter_from_dtps']
  };

  /* ---------- Đọc giá trị ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function lastDay(ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7); return iso(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()); }
  function parseDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && isFinite(v)) { var t = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
    if (v instanceof Date) return iso(v.getFullYear(), v.getMonth() + 1, v.getDate());
    var s = String(v).trim(), m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(s);
    if (m) return iso(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
    if (m) return iso(+m[3], +m[2], +m[1]);
    return null;
  }
  function num(v) {
    if (typeof v === 'number') return v;
    if (v == null) return NaN;
    var s = String(v).trim().replace(/,/g, '');
    return s === '' ? NaN : Number(s);
  }
  function str(v) { return v == null ? '' : String(v).trim(); }

  /* ---------- CSV: tách dòng có nháy kép, đọc theo luồng ---------- */
  function CsvParser(onRow) {
    var row = [], field = '', q = false, pq = false;
    function endField() { row.push(field.charCodeAt(field.length - 1) === 13 ? field.slice(0, -1) : field); field = ''; }
    this.push = function (s) {
      var i = 0, n = s.length, st = 0;
      while (i < n) {
        if (pq) { pq = false; if (s.charCodeAt(i) === 34) { field += '"'; i++; st = i; continue; } q = false; st = i; }
        if (q) { var j = s.indexOf('"', i); if (j < 0) { field += s.slice(i); i = st = n; break; } field += s.slice(i, j); pq = true; i = st = j + 1; continue; }
        var c = s.charCodeAt(i);
        if (c === 34) { field += s.slice(st, i); q = true; i++; st = i; }
        else if (c === 44) { field += s.slice(st, i); endField(); i++; st = i; }
        else if (c === 10) { field += s.slice(st, i); endField(); onRow(row); row = []; i++; st = i; }
        else i++;
      }
      if (!q && st < n) field += s.slice(st, n);
    };
    this.end = function () { if (field !== '' || row.length) { endField(); onRow(row); } row = []; field = ''; q = pq = false; };
  }
  function parseCsvText(text, onRow) { var p = new CsvParser(onRow); p.push(text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text); p.end(); }

  /* ---------- Chuẩn hoá một dòng ---------- */
  function headerMap(cols) {
    var h = {}, low = cols.map(function (c) { return str(c).replace(/^﻿/, '').toLowerCase(); });
    Object.keys(AL).forEach(function (k) { for (var i = 0; i < AL[k].length; i++) { var j = low.indexOf(AL[k][i]); if (j >= 0) { h[k] = j; break; } } });
    return h;
  }
  /* Trả về null nếu dòng không phải doanh thu. opt: {source:'DTPS'|'DT005', uid2code, polMap} */
  function normalize(row, H, opt) {
    var g = function (k) { return H[k] == null ? '' : row[H[k]]; };
    var line = str(g('line')).toUpperCase();
    if (!line) line = H.money != null ? 'MOTOR' : 'MISC';
    var src = str(g('source')).toUpperCase() || opt.source || 'DTPS';
    if (src !== 'DTPS') src = 'DT005';
    var rt = str(g('rt'));
    if (rt && rt !== REV[line]) return null;
    var raw = num(line === 'MOTOR' ? g('money') : g('amount'));
    if (!isFinite(raw)) return null;
    var rd = parseDate(g('date'));
    if (!rd) return null;
    var date = rd, am = str(g('am'));
    if (line === 'MISC' && src === 'DTPS' && /^\d{6}$/.test(am)) {
      var amM = am.slice(0, 4) + '-' + am.slice(4, 6);
      if (rd.slice(0, 7) > amM) date = lastDay(amM);
    }
    var pol = str(g('policy'));
    var code = str(g('code'));
    if (code && code.length < 2) code = '0' + code;
    if (!code) { var u = str(g('uid')) || str(g('uid2')); if (u && opt.uid2code) code = opt.uid2code[u] || ''; }
    var ch = str(g('sf')) || str(g('sf2'));
    if ((!code || !ch) && pol && opt.polMap && opt.polMap.has(pol)) { var pm = opt.polMap.get(pol); if (!code) code = pm.co; if (!ch) ch = pm.ch; }
    var p = 'XCG', sg = '';
    if (line === 'MISC') { sg = str(g('pg')) || 'Khác'; p = TNHH[sg] ? 'TN_HH' : 'CN'; }
    var iss = str(g('issue'));
    return { src: src, line: line, rd: rd, date: date, co: code || NA_CO, p: p, sg: sg, ch: ch || NA_CH, k: iss === 'Cấp mới' ? 0 : iss === 'Tái tục' ? 1 : 2, v: line === 'MISC' && src === 'DT005' ? raw : -raw, pol: pol, dd: parseDate(g('dd')) };
  }

  /* ---------- Bản gọn ---------- */
  function lineOf(p) { return p === 'XCG' ? 'MOTOR' : 'MISC'; }
  function cellIndex(ds) {
    if (!ds._cix) { ds._cix = new Map(); ds.cells.forEach(function (c, i) { ds._cix.set(c.join('|'), i); }); }
    return ds._cix;
  }
  function cellOf(ds, r) {
    var ix = cellIndex(ds), key = [r.co, r.p, r.sg, r.ch].join('|'), i = ix.get(key);
    if (i == null) { i = ds.cells.length; ds.cells.push([r.co, r.p, r.sg, r.ch]); ix.set(key, i); }
    if (!ds.companies.some(function (c) { return c.id === r.co; })) ds.companies.push({ id: r.co, name: r.co === NA_CO ? NA_NAME : 'CTTV ' + r.co, cl: '' });
    return i;
  }
  function aggDTPS(ds, recs) {
    var m = new Map();
    recs.forEach(function (r) {
      var c = cellOf(ds, r), key = r.date + '|' + c, o = m.get(key);
      if (!o) { o = [r.date, c, 0, 0, 0]; m.set(key, o); }
      o[2 + (r.p === 'XCG' ? r.k : 2)] += r.v;
    });
    return Array.from(m.values()).map(function (o) { return [o[0], o[1], Math.round(o[2]), Math.round(o[3]), Math.round(o[4])]; });
  }
  function agg005(ds, recs) {
    var m = new Map();
    recs.forEach(function (r) { var c = cellOf(ds, r), key = r.date + '|' + c; m.set(key, (m.get(key) || 0) + r.v); });
    return Array.from(m.entries()).map(function (e) { var k = e[0].split('|'); return [k[0], +k[1], Math.round(e[1])]; });
  }
  /* Thay số DTPS của các tháng được chọn. months = {MOTOR:[...], MISC:[...]} theo tháng ghi sổ (date). */
  function replaceDTPS(ds, recs, months) {
    var sel = { MOTOR: new Set(months.MOTOR || []), MISC: new Set(months.MISC || []) };
    var keep = ds.dtps.filter(function (r) { var c = ds.cells[r[1]]; return !sel[lineOf(c[1])].has(r[0].slice(0, 7)); });
    var take = recs.filter(function (r) { return r.src === 'DTPS' && sel[r.line].has(r.date.slice(0, 7)); });
    ds.dtps = keep.concat(aggDTPS(ds, take));
    return take.length;
  }
  /* Thay toàn bộ 005. Chỉ giữ dòng thuộc tháng hiện tại và không sau ngày dữ liệu. */
  function replace005(ds, recs) {
    var cur = ds.cur, asOf = ds.as_of, st = { kept: 0, other: 0, future: 0, futureV: 0 };
    var take = recs.filter(function (r) {
      if (r.src !== 'DT005') return false;
      if (r.date.slice(0, 7) !== cur) { st.other++; return false; }
      if (r.date > asOf) { st.future++; st.futureV += r.v; r.date = asOf; }
      st.kept++; return true;
    });
    ds.d005 = agg005(ds, take);
    ds.note005 = st;
    return st;
  }
  /* Tóm tắt một tệp để xem trước: theo nhóm × tháng ghi sổ. */
  function summarize(recs) {
    var m = new Map(), maxRd = { MOTOR: '', MISC: '' }, maxDd = '';
    recs.forEach(function (r) {
      var key = r.src + '|' + r.line + '|' + r.date.slice(0, 7), o = m.get(key);
      if (!o) { o = { src: r.src, line: r.line, month: r.date.slice(0, 7), n: 0, v: 0, rdMax: '' }; m.set(key, o); }
      o.n++; o.v += r.v; if (r.rd > o.rdMax) o.rdMax = r.rd;
      if (r.src === 'DTPS' && r.rd > maxRd[r.line]) maxRd[r.line] = r.rd;
      if (r.dd && r.dd > maxDd) maxDd = r.dd;
    });
    var list = Array.from(m.values()).sort(function (a, b) { return a.src.localeCompare(b.src) || a.line.localeCompare(b.line) || a.month.localeCompare(b.month); });
    // Mặc định thay: Xe = tháng mới nhất; Con người = các kỳ có bút toán ghi trong tháng mới nhất (kỳ trước chốt + kỳ hiện tại).
    list.forEach(function (o) {
      if (o.src !== 'DTPS') return;
      var mx = maxRd[o.line].slice(0, 7);
      o.def = o.line === 'MOTOR' ? o.month === mx : o.rdMax.slice(0, 7) === mx;
    });
    return { list: list, maxDd: maxDd, maxRd: maxRd };
  }
  function policyMap(recs, base) {
    var m = base || new Map();
    recs.forEach(function (r) { if (r.src === 'DTPS' && r.pol && r.co !== NA_CO) m.set(r.pol, { co: r.co, ch: r.ch }); });
    return m;
  }

  /* ---------- Lịch ---------- */
  var HOL = {
    '2024-01-01': 'Tết Dương lịch', '2024-02-08': 'Tết', '2024-02-09': 'Tết', '2024-02-12': 'Tết', '2024-02-13': 'Tết', '2024-02-14': 'Tết',
    '2024-04-18': 'Giỗ Tổ', '2024-04-29': 'Nghỉ bù 30/4', '2024-04-30': '30/4', '2024-05-01': '1/5', '2024-09-02': 'Quốc khánh', '2024-09-03': 'Quốc khánh',
    '2025-01-01': 'Tết Dương lịch', '2025-01-27': 'Tết', '2025-01-28': 'Tết', '2025-01-29': 'Tết', '2025-01-30': 'Tết', '2025-01-31': 'Tết',
    '2025-04-07': 'Giỗ Tổ', '2025-04-30': '30/4', '2025-05-01': '1/5', '2025-05-02': 'Nghỉ bù', '2025-09-01': 'Quốc khánh', '2025-09-02': 'Quốc khánh',
    '2026-01-01': 'Tết Dương lịch', '2026-02-16': 'Tết', '2026-02-17': 'Tết', '2026-02-18': 'Tết', '2026-02-19': 'Tết', '2026-02-20': 'Tết',
    '2026-04-27': 'Giỗ Tổ (nghỉ bù)', '2026-04-30': '30/4', '2026-05-01': '1/5', '2026-09-01': 'Quốc khánh', '2026-09-02': 'Quốc khánh',
    '2027-01-01': 'Tết Dương lịch', '2027-02-04': 'Tết (dự kiến)', '2027-02-05': 'Tết (dự kiến)', '2027-02-08': 'Tết (dự kiến)', '2027-02-09': 'Tết (dự kiến)', '2027-02-10': 'Tết (dự kiến)',
    '2027-04-16': 'Giỗ Tổ', '2027-04-30': '30/4', '2027-05-03': 'Nghỉ bù 1/5', '2027-09-02': 'Quốc khánh', '2027-09-03': 'Quốc khánh'
  };
  function isoWeek(t) { var d = new Date(t); var day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day + 3); var y = d.getUTCFullYear(), f = new Date(Date.UTC(y, 0, 4)); return [y, 1 + Math.round(((d - f) / 864e5 - 3 + ((f.getUTCDay() + 6) % 7)) / 7)]; }
  function calendar(y0, y1) {
    var rows = [];
    for (var t = Date.UTC(y0, 0, 1); t <= Date.UTC(y1, 11, 31); t += 864e5) {
      var d = new Date(t), ds = iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), wd = d.getUTCDay(), w = isoWeek(t), h = HOL[ds] || '';
      // Tuần trong năm (Thứ Hai đầu tuần, tuần 1 bắt đầu từ 1/1), tối đa 52 tuần: vài ngày cuối năm gộp vào tuần 52
      var y = d.getUTCFullYear(), j1 = new Date(Date.UTC(y, 0, 1)), doy = Math.round((t - j1.getTime()) / 864e5), tw = Math.min(52, Math.floor((doy + (j1.getUTCDay() + 6) % 7) / 7) + 1);
      rows.push([ds, ds.slice(0, 7), w[0] + '-W' + pad(w[1]), y + '-T' + pad(tw), wd === 0 || wd === 6 || h ? 0 : 1, h]);
    }
    return { columns: ['date', 'month', 'week_iso', 'week_445', 'is_business_day', 'holiday_label'], rows: rows };
  }

  /* ---------- Dựng cấu trúc cho các màn hình ---------- */
  function inScope(ds) {
    var ex = (ds.scope || DEFAULT_SCOPE).exclude || {}, m = { MOTOR: new Set(ex.MOTOR || []), MISC: new Set(ex.MISC || []) };
    return ds.cells.map(function (c) { return !m[lineOf(c[1])].has(c[3]); });
  }
  /* Kế hoạch BIC theo CTTV × tháng: ds.plans = { '2026': { '02': [12 số VND], ... } } */
  function planOf(ds, ym) { var y = ds.plans && ds.plans[ym.slice(0, 4)]; if (!y) return null; var i = +ym.slice(5, 7) - 1, out = new Map(); Object.keys(y).forEach(function (co) { var v = +y[co][i] || 0; if (v) out.set(co, v); }); return out; }
  function expand(ds) {
    var cur = ds.cur, asOf = ds.as_of, cells = ds.cells, ok = inScope(ds);
    var first = ds.dtps.reduce(function (a, r) { return r[0] < a ? r[0] : a; }, cur + '-01');
    var y0 = +first.slice(0, 4), y1 = +cur.slice(0, 4);
    var cal = calendar(y0, y1), dayId = new Map(cal.rows.map(function (r, i) { return [r[0], i]; }));
    var months = [], mIx = new Map();
    cal.rows.forEach(function (r) { if (!mIx.has(r[1])) { mIx.set(r[1], months.length); months.push(r[1]); } });
    var nM = months.length, nC = cells.length;
    var net = new Float64Array(nC * nM), nw = new Float64Array(nC * nM), rn = new Float64Array(nC * nM), un = new Float64Array(nC * nM), t5 = new Float64Array(nC * nM), has = new Uint8Array(nC * nM);
    var posts = [];
    ds.dtps.forEach(function (r) {
      if (!ok[r[1]]) return;
      var id = dayId.get(r[0]); if (id == null) return;
      var m = mIx.get(r[0].slice(0, 7)), k = r[1] * nM + m, t = r[2] + r[3] + r[4];
      net[k] += t; nw[k] += r[2]; rn[k] += r[3]; un[k] += r[4]; has[k] = 1;
      posts.push([id, id, r[1], r[2], r[3], r[4], 'GHI_NHAN']);
    });
    (ds.d005 || []).forEach(function (r) {
      if (!ok[r[1]]) return;
      var id = dayId.get(r[0]); if (id == null || r[0].slice(0, 7) !== cur) return;
      var k = r[1] * nM + mIx.get(cur);
      net[k] += r[2]; un[k] += r[2]; t5[k] += r[2]; has[k] = 1;
      posts.push([id, id, r[1], 0, 0, r[2], 'TAM_TINH_005']);
    });
    posts.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; });
    var curIx = mIx.get(cur), monthEnd = [], plan = [], coPlan = new Map(), sysPlan = new Map(), basis = {};
    for (var c = 0; c < nC; c++) for (var m = 0; m <= curIx; m++) {
      var k = c * nM + m;
      if (has[k]) monthEnd.push([months[m], c, Math.round(net[k]), Math.round(nw[k]), Math.round(rn[k]), Math.round(un[k]), null, m === curIx ? 'BIC_DTPS_005' : 'BIC_DTPS', 'BIC_DTPS', Math.round(t5[k])]);
    }
    // Kế hoạch từng tháng: có kế hoạch BIC thì chia xuống ô theo cơ cấu 3 tháng trước của CTTV; không có thì mốc tạm từng ô.
    var coCells = new Map(); cells.forEach(function (cc, i) { if (!ok[i]) return; var a = coCells.get(cc[0]); if (!a) coCells.set(cc[0], a = []); a.push(i); });
    var mix = function (i, m) { var t = 0; for (var j = 1; j <= 3; j++) if (m - j >= 0) t += net[i * nM + m - j]; return Math.max(0, t); };
    for (var m2 = 0; m2 < nM && m2 <= curIx + 12; m2++) {
      var ym = months[m2], bp = planOf(ds, ym);
      if (bp) {
        basis[ym] = 'BIC_PLAN';
        bp.forEach(function (P, co) {
          coPlan.set(ym + '|' + co, P); sysPlan.set(ym, (sysPlan.get(ym) || 0) + P);
          var list = coCells.get(co) || [], w = list.map(function (i) { return mix(i, m2); }), W = w.reduce(function (a, b) { return a + b; }, 0);
          list.forEach(function (i, j) { var v = W > 0 ? P * w[j] / W : 0; if (v > 0) plan.push([ym, i, Math.round(v), 'BIC_PLAN_CHIA']); });
        });
      } else if (m2 >= 3 && m2 <= curIx) {
        basis[ym] = 'MOC_TAM_3T';
        for (var i = 0; i < nC; i++) {
          if (!ok[i]) continue;
          var kk = i * nM + m2, p = (net[kk - 1] + net[kk - 2] + net[kk - 3]) / 3;
          if (p > 0) {
            p = Math.round(p); plan.push([ym, i, p, 'MOC_TAM_3T']);
            var ck = ym + '|' + cells[i][0]; coPlan.set(ck, (coPlan.get(ck) || 0) + p); sysPlan.set(ym, (sysPlan.get(ym) || 0) + p);
          }
        }
      }
    }
    var op = {
      schema_version: 'bic-operational-real-v1', currency: 'VND', date_timezone: 'Asia/Ho_Chi_Minh',
      snapshot_generated_on: ds.generated_at, effective_demo_as_of: asOf, historical_period_start: months[0], historical_period_end: cur, plan_period_end: cur,
      data_basis_status: 'SO_BIC_CHUA_CHOT_QUY_TAC',
      provenance: { BIC_DTPS: 'Tệp DTPS của BIC.', BIC_DTPS_005: 'DTPS cộng doanh thu tạm 005 của tháng hiện tại.', BIC_PLAN: 'Kế hoạch BIC giao theo CTTV và tháng.', MOC_TAM_3T: 'Mốc tạm, bình quân 3 tháng liền trước. Chưa phải kế hoạch BIC.' },
      metadata: { real: true, rules: RULES, plan_basis: basis[cur] || 'NONE', plan_basis_by_month: basis, scope: ds.scope || DEFAULT_SCOPE, default_showcase_period: cur, default_showcase_as_of: asOf, hold_forecast_minimum_workdays: 5, primary_week_mode: 'week_445', hidden_channels: [], note005: ds.note005 || null, uploads: ds.log || [] },
      dimensions: { columns: ['company_id', 'product_id', 'subgroup', 'channel'], rows: cells },
      calendar: cal,
      month_end: { columns: ['month', 'cell_id', 'net_vnd', 'new_vnd', 'renew_vnd', 'unclassified_vnd', 'source_rows', 'net_origin', 'split_origin', 'dt005_vnd'], rows: monthEnd },
      daily_postings: { columns: ['posted_day_id', 'available_day_id', 'cell_id', 'new_vnd', 'renew_vnd', 'unclassified_vnd', 'posting_type'], rows: posts },
      detailed_plan: { columns: ['month', 'cell_id', 'target_vnd', 'origin'], rows: plan },
      company_plan: { columns: ['month', 'company_id', 'target_vnd', 'origin'], rows: Array.from(coPlan.entries()).map(function (e) { var k = e[0].split('|'); return [k[0], k[1], e[1], basis[k[0]]]; }) },
      system_plan: { columns: ['month', 'target_vnd', 'origin'], rows: Array.from(sysPlan.entries()).map(function (e) { return [e[0], e[1], basis[e[0]]]; }) }
    };
    // Tuần của tháng hiện tại (Thứ Hai đến Chủ Nhật) và facts cho các màn hình theo tuần
    var y = +cur.slice(0, 4), mo = +cur.slice(5, 7), nD = new Date(Date.UTC(y, mo, 0)).getUTCDate(), weeks = [], wOf = [0], w = 0;
    for (var d = 1; d <= nD; d++) {
      var dow = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
      if (d === 1 || dow === 1) { w++; weeks.push({ week_id: w, start_date: iso(y, mo, d), end_date: iso(y, mo, d), days_in_month: 0, is_partial: false }); }
      var Wk = weeks[w - 1]; Wk.end_date = iso(y, mo, d); Wk.days_in_month++; wOf[d] = w;
    }
    weeks.forEach(function (Wk) { Wk.is_partial = Wk.days_in_month < 7; });
    var fm = new Map();
    posts.forEach(function (r) {
      var dt = cal.rows[r[0]][0]; if (dt.slice(0, 7) !== cur) return;
      var key = wOf[+dt.slice(8, 10)] + '|' + r[2]; fm.set(key, (fm.get(key) || 0) + r[3] + r[4] + r[5]);
    });
    var facts = Array.from(fm.entries()).map(function (e) { var k = e[0].split('|'), cc = cells[+k[1]]; return [+k[0], cc[0], cc[1], cc[2], cc[3], Math.round(e[1]), 1]; });
    return {
      schema_version: 'bic-demo-v1', period: cur, currency: 'VND', amount_scale: 1, measurement_status: 'bic', real: true,
      companies: ds.companies.map(function (c) { return { company_id: c.id, company_name: c.name, cluster_id: c.cl || '' }; }),
      products: PRODUCTS, weeks: weeks,
      facts_columns: ['week_id', 'company_id', 'product_id', 'subgroup', 'channel', 'amount_minor', 'source_row_count'], facts: facts,
      plan_reference_2026: {}, operational: op
    };
  }

  var API = { RULES: RULES, NA_CO: NA_CO, NA_CH: NA_CH, DEFAULT_SCOPE: DEFAULT_SCOPE, planOf: planOf, CsvParser: CsvParser, parseCsvText: parseCsvText, headerMap: headerMap, normalize: normalize, parseDate: parseDate,
    replaceDTPS: replaceDTPS, replace005: replace005, summarize: summarize, policyMap: policyMap, expand: expand, lineOf: lineOf, lastDay: lastDay };
  G.BICIngest = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
