/* Dựng bản gọn bic-real-v1 từ thư mục BIC-prep (chạy một lần cho dữ liệu lịch sử).
   node tools/build_real.js <BIC-prep> <as_of YYYY-MM-DD> <out.json> [demo-data.json để lấy cụm]
   Không đưa dữ liệu vào repo: out.json để ngoài thư mục repo. */
const fs = require('fs'), path = require('path');
const B = require('../src/ingest.js');
const [prep, asOf, out, demo] = process.argv.slice(2);
if (!prep || !asOf || !out) { console.error('Cách dùng: node tools/build_real.js <BIC-prep> <as_of> <out.json> [demo.json]'); process.exit(1); }
function readCsv(file, cb) {
  let H = null; const text = fs.readFileSync(file, 'utf8');
  B.parseCsvText(text, row => { if (!H) { H = B.headerMap(row); H._cols = row; return; } if (row.length > 1) cb(row, H); });
}
// CTTV: mã, tên từ dim_cttv; cụm từ bản demo (cùng mã). Hội sở và phần chưa phân bổ vào cụm HS.
const cl = {};
if (demo) for (const c of JSON.parse(fs.readFileSync(demo, 'utf8')).companies) cl[c.company_id] = c.cluster_id;
const companies = [], uid2code = {};
readCsv(path.join(prep, 'dim_cttv.csv'), (r, H) => { const id = r[0], code = r[1].padStart(2, '0'), name = r[2]; uid2code[id] = code; companies.push({ id: code, name, cl: cl[code] || 'HS', uid: id }); });
companies.push({ id: B.NA_CO, name: 'Chưa phân bổ (005)', cl: 'HS' });
const ds = { schema_version: 'bic-real-v1', generated_at: new Date().toISOString().slice(0, 10), as_of: asOf, cur: asOf.slice(0, 7), companies, uid2code, cells: [], dtps: [], d005: [], log: [] };
const opt = { uid2code };
// Lịch sử + tháng hiện tại của DTPS: từ agg_daily (đã gộp, chưa lọc trùng)
const recs = []; let n = 0;
readCsv(path.join(prep, 'agg_daily.csv'), (r, H) => { n++; const x = B.normalize(r, H, opt); if (x && x.src === 'DTPS') recs.push(x); });
const months = { MOTOR: new Set(), MISC: new Set() };
recs.forEach(r => months[r.line].add(r.date.slice(0, 7)));
B.replaceDTPS(ds, recs, { MOTOR: [...months.MOTOR], MISC: [...months.MISC] });
// 005: tệp tháng hiện tại và các tháng khác (tháng khác bị loại theo quy tắc)
const r5 = [];
for (const f of ['current_month/dt005_current.csv', 'current_month/dt005_other_months.csv']) readCsv(path.join(prep, f), (r, H) => { const x = B.normalize(r, H, { ...opt, source: 'DT005' }); if (x) r5.push(x); });
const st = B.replace005(ds, r5);
ds.log.push({ at: new Date().toISOString(), by: 'build_real.js', what: 'Dựng từ BIC-prep', agg_rows: n, dtps_recs: recs.length, d005: st });
delete ds._cix;
fs.writeFileSync(out, JSON.stringify(ds));
console.log(JSON.stringify({ agg_rows: n, dtps_recs: recs.length, cells: ds.cells.length, dtps_rows: ds.dtps.length, d005_rows: ds.d005.length, st005: st, bytes: fs.statSync(out).size }));
