/* =====================================================================
   PHÂN TÍCH BỔ SUNG THEO MÔ TẢ DASHBOARD CỦA BIC (01/12/2026)
   Bản đồ nhiệt theo tiêu chí, đơn lớn (bigcase), truy vết đơn vị tốt trong cụm,
   danh mục dữ liệu cần nạp, báo cáo tuần. Mọi số do code tính từ dữ liệu đang mở.
   ===================================================================== */

/* ---------- Danh mục loại dữ liệu: nguồn cho ghi chú "chưa có dữ liệu" và cho tính năng nạp dữ liệu sau này ---------- */
const DATA_TYPES=[
  {id:'premium',short:'doanh thu theo tuần',name:'Doanh thu (phí) theo công ty × sản phẩm × kênh × tuần',from:'Anh Vũ',
    cols:[['week_id','Mã tuần trong kỳ'],['company_id','Mã CTTV'],['product_id','XCG, CN, TN_HH'],['subgroup','Phân nhóm hoặc sản phẩm con'],['channel','Kênh khai thác'],['amount_minor','Phí, số nguyên (đồng × amount_scale)'],['source_row_count','Số dòng nguồn cộng vào']],
    uses:['Tổng quan','% so với kế hoạch theo cụm và CTTV','Ưu tiên','Báo cáo tuần']},
  {id:'plan_year',short:'kế hoạch năm',name:'Kế hoạch năm theo công ty',from:'Anh Vũ',
    cols:[['year','Năm kế hoạch'],['company_id','Mã CTTV'],['annual_target_vnd','Kế hoạch được giao cả năm, đồng']],
    uses:['% hoàn thành KH năm','Kế hoạch phân khai = KH năm × tỷ lệ tiến độ']},
  {id:'plan_split',short:'tỷ lệ tiến độ phân khai',name:'Tỷ lệ tiến độ phân khai theo kỳ, theo công ty',from:'Anh Vũ',
    cols:[['year','Năm'],['period','Tháng hoặc tuần (2026-10, 2026-W43)'],['company_id','Mã CTTV'],['progress_ratio','Tỷ lệ tiến độ lũy kế được giao, 0–1']],
    uses:['KH phân khai','KH tháng = KH phân khai − doanh thu các tháng trước','KH tuần theo công thức BIC','Bản đồ nhiệt % phân khai']},
  {id:'history',short:'doanh thu 3 năm theo ngày',name:'Doanh thu 3 năm liên tiếp (2024, 2025, 2026) theo ngày ghi nhận',from:'Anh Vũ',
    cols:[['date','Ngày ghi nhận thật (yyyy-mm-dd)'],['company_id','Mã CTTV'],['product_id','Nhóm sản phẩm'],['subgroup','Sản phẩm con'],['channel','Kênh'],['amount_vnd','Phí, đồng']],
    uses:['So cùng kỳ','Xu hướng D1, W1, M1','Mùa vụ','Doanh thu lũy kế từ 1/1 cho % KH năm, % phân khai']},
  {id:'claims',short:'bồi thường',name:'Bồi thường theo công ty × sản phẩm × kỳ',from:'Ban PHH',
    cols:[['period','Kỳ'],['company_id','Mã CTTV'],['product_id','Nhóm sản phẩm'],['subgroup','Sản phẩm con'],['claims_vnd','Bồi thường, đồng'],['premium_basis_vnd','Phí làm mẫu số (ghi rõ cơ sở: phí gốc hay phí được hưởng)'],['basis','Cơ sở tính tỷ lệ']],
    uses:['Bồi thường phát sinh và tỷ lệ phát sinh theo CTTV × nghiệp vụ']},
  {id:'policy',short:'dữ liệu từng đơn',name:'Dữ liệu từng hợp đồng',from:'Anh Vũ',
    cols:[['policy_id','Số hợp đồng'],['issue_date','Ngày cấp'],['company_id','Mã CTTV'],['product_id','Nhóm sản phẩm'],['sub_product','Sản phẩm con'],['channel','Kênh'],['premium_vnd','Phí, đồng'],['customer_id','Mã khách hàng'],['new_or_renewal','Mới hoặc tái tục']],
    uses:['Chưa dùng trong bản này: phân tích theo từng hợp đồng đã đưa ra khỏi phạm vi']},
  {id:'renewal',short:'khai thác mới / tái tục',name:'Nhãn khai thác mới, tái tục và hợp đồng đến hạn tái tục trong kỳ',from:'Anh Vũ',
    cols:[['policy_id','Số hợp đồng'],['company_id','Mã CTTV'],['product_id','Nhóm sản phẩm'],['expiry_date','Ngày hết hạn'],['renewal_premium_vnd','Phí tái tục dự kiến, đồng'],['status','Đã tái tục, chưa tái tục, mất']],
    uses:['Cơ cấu cấp mới, tái tục','Tỷ lệ tái tục đúng hạn theo đoàn hệ đến hạn']},
  {id:'customer',short:'nguồn khách hàng trong cụm',name:'Nguồn khách hàng có cơ sở kinh doanh trong khu vực cụm',from:'Anh Vũ',
    cols:[['customer_id','Mã khách hàng'],['customer_type','Cá nhân, doanh nghiệp, đối tác'],['province','Tỉnh, thành của cơ sở kinh doanh'],['cluster_id','Cụm'],['company_id','CTTV phục vụ'],['industry','Ngành nghề']],
    uses:['Chưa dùng trong bản này: phân tích nguồn khách đã đưa ra khỏi phạm vi']},
  {id:'subproduct',short:'sản phẩm con XCG, TNHH',name:'Danh mục sản phẩm con của Xe cơ giới và Trách nhiệm – Hỗn hợp',from:'Anh Vũ',
    cols:[['product_id','Nhóm sản phẩm'],['sub_product_code','Mã sản phẩm con'],['sub_product_name','Tên sản phẩm con']],
    uses:['Xem sản phẩm con trong nhóm']},
  {id:'report_tpl',short:'mẫu báo cáo tuần',name:'Mẫu báo cáo tuần của BIC (Excel, PDF)',from:'Thành',
    cols:[['(tệp mẫu)','Gửi tệp Excel và PDF đang dùng; trang sẽ xuất đúng cột và thứ tự']],
    uses:['Xuất báo cáo tuần đúng mẫu BIC']},
  {id:'news',short:'chính sách, chiến dịch',name:'Chính sách hiệu lực và chiến dịch bán hàng đang triển khai',from:'Thành',
    cols:[['title','Tên'],['effective_from','Hiệu lực từ'],['effective_to','Hiệu lực đến'],['product_id','Sản phẩm áp dụng'],['summary','Tóm tắt'],['source','Văn bản nguồn']],
    uses:['Bản tin D1, W1, M1']},
];
const DT=Object.fromEntries(DATA_TYPES.map(d=>[d.id,d]));
function dataState(M,id){
  const d=M.raw||{};
  if(id==='premium')return M.facts.length?{s:'partial',t:'Có '+periodLabel(M.period).toLowerCase()+': phí tạm tính theo quy ước demo, ngày theo tuần là giả lập.'}:{s:'missing',t:'Chưa có.'};
  if(id==='plan_year')return M.target.size?{s:'have',t:'Có cho '+[...M.target.keys()].filter(id=>(M.coById.get(id)||{}).cl).length+'/'+M.cttv.length+' công ty (bảng mục tiêu PHH 2026).'}:{s:'missing',t:'Chưa có.'};
  if(id==='plan_split')return {s:'partial',t:'Có lịch phân khai theo tháng cho toàn hệ thống, chưa có theo công ty. Trang tạm lấy kế hoạch tháng = 10% kế hoạch năm.'};
  if(id==='subproduct')return {s:'partial',t:'Con người đã có phân nhóm (Học sinh, Sức khỏe, Tai nạn, Du lịch). Xe cơ giới, Trách nhiệm – Hỗn hợp chưa có sản phẩm con.'};
  if(id==='report_tpl')return {s:'missing',t:'Chưa nhận mẫu. Trang đang xuất theo mẫu tạm.'};
  if(id==='customer'||id==='policy')return {s:'missing',t:'Chưa có. Phân tích theo khách hàng và từng hợp đồng đã đưa ra khỏi phạm vi bản này.'};
  if(M.ops&&id==='renewal')return {s:'synth',t:'Xe cơ giới '+periodLabel(M.period).toLowerCase()+' tách cấp mới/tái tục theo tệp BIC. Các nghiệp vụ, các tháng khác và đoàn hệ đến hạn là dữ liệu mô phỏng.'};
  if(M.ops&&id==='claims')return {s:'synth',t:'Dữ liệu mô phỏng, chờ đối soát. Chưa có KPI bồi thường được BIC duyệt; trang chỉ hiện bảng minh họa, không xếp hạng đơn vị.'};
  if(M.ops&&id==='history')return {s:'synth',t:'Dữ liệu vận hành mô phỏng từ '+perLabel(M.ops.months[0])+' đến '+perLabel(M.ops.dataMonths[M.ops.dataMonths.length-1])+'. Tổng tháng kỳ chốt khớp tệp BIC; ngày ghi sổ và các tháng khác là mô phỏng.'};
  if(M.syn&&['history','claims','renewal'].includes(id))return {s:'synth',t:'Đang dùng dữ liệu mô phỏng để demo trọn tính năng. Nạp tệp thật theo các cột bên dưới để thay.'};
  return {s:'missing',t:'Chưa có.'};
}
const DS_LABEL={have:'Đã có',partial:'Một phần',synth:'Mô phỏng',missing:'Chưa có'};
const openData=id=>{try{window.dispatchEvent(new CustomEvent('bic-open-data',{detail:id||''}));}catch(e){}};
function Missing({ids,children,style}){
  const list=(ids||[]).filter(id=>DT[id]);
  return html`<div class="missing" style=${style}>${I.info}<div><b>Chưa có dữ liệu.</b> ${children}${list.length?html` <button type="button" class="linkish" onClick=${()=>openData(list[0])}>Cần nạp: ${list.map(id=>DT[id].short).join(', ')}</button>`:null}</div></div>`;
}

/* ---------- Đơn lớn: phí ≥ 3 lần mức trung bình của từng sản phẩm ----------
   Tệp hiện tại là dòng tổng hợp, chưa có từng hợp đồng. Đơn vị tạm là "dòng nguồn" (source_row_count).
   Trung bình của sản phẩm = tổng phí ÷ tổng dòng nguồn trên toàn hệ thống trong kỳ (chỉ các nhóm phí dương).
   Nhóm có 1 dòng nguồn: là một dòng lớn xác định. Nhóm nhiều dòng có trung bình ≥ 3 lần: chắc chắn chứa ít nhất một dòng ≥ 3 lần
   (dòng lớn nhất không nhỏ hơn trung bình của nhóm). */
const BIG_X=3;
const bigKey=f=>f.p==='CN'&&f.sg?'CN|'+f.sg:f.p;
function bigKeyLabel(M,k){const [p,sg]=k.split('|');return (M.prodName[p]||p)+(sg?' · '+sg:'');}
function bigcaseModel(M){
  if(M._big)return M._big;
  const agg=new Map();
  for(const f of M.facts){if(!(f.m>0&&f.n>0))continue;const k=bigKey(f);const a=agg.get(k)||{m:0,n:0};a.m+=f.m;a.n+=f.n;agg.set(k,a);}
  const avg=new Map([...agg].map(([k,a])=>[k,{v:a.m/a.n/M.scale,m:a.m/M.scale,n:a.n}]));
  const list=[];
  for(const f of M.facts){if(!(f.m>0&&f.n>0))continue;const k=bigKey(f);const A=avg.get(k);const per=f.m/f.n/M.scale;const x=per/A.v;
    if(x>=BIG_X)list.push({f,k,label:bigKeyLabel(M,k),v:f.m/M.scale,n:f.n,per,avg:A.v,x,exact:f.n===1});}
  list.sort((a,b)=>b.v-a.v);
  return (M._big={avg,list});
}
function bigcasesIn(M,scope){
  const B=bigcaseModel(M);
  return B.list.filter(b=>{const c=M.coById.get(b.f.co);return (!scope.cluster||c.cl===scope.cluster)&&(!scope.company||b.f.co===scope.company)&&(!scope.product||b.f.p===scope.product)&&(!scope.channel||b.f.ch===scope.channel)&&(!scope.week||b.f.w===scope.week);});
}
const weekLabel=(M,w)=>{const x=M.weeks.find(y=>y.week_id===w);return x?dateVN(x.start_date)+'–'+dateVN(x.end_date):'Tuần '+w;};

function BigcasePanel({M,scope,onOpen,title}){
  const [all,setAll]=useState(false);
  const B=bigcaseModel(M);
  const list=bigcasesIn(M,scope);
  const exact=list.filter(b=>b.exact).length;
  const tot=list.reduce((a,b)=>a+b.v,0);
  const byK=new Map();for(const b of list){const o=byK.get(b.label)||{n:0,v:0};o.n++;o.v+=b.v;byK.set(b.label,o);}
  const shown=all?list:list.slice(0,8);
  const avgRows=[...B.avg.entries()].sort((a,b)=>b[1].m-a[1].m);
  return html`<section class="panel" style=${{marginTop:'var(--gap)'}} aria-labelledby="h-big">
    <div class="panel-head" style=${{marginBottom:'10px'}}><div><h2 id="h-big">${title||'Đơn lớn khai thác tốt'} <span class="count-chip" style=${{verticalAlign:'middle',marginLeft:'6px'}}>${list.length}</span></h2>
      <p class="lede">Phí từ ${BIG_X} lần mức trung bình của chính sản phẩm đó trở lên. Mức trung bình = tổng phí ÷ tổng dòng nguồn của sản phẩm trên toàn hệ thống trong ${periodLabel(M.period).toLowerCase()}.</p></div></div>
    ${list.length?html`<p class="say" style=${{fontSize:'16px'}}><b>${list.length}</b> nhóm dòng đạt ngưỡng, cộng <b>${money(tot)}</b>. <b>${exact}</b> nhóm chỉ có 1 dòng nguồn, là dòng lớn xác định. ${[...byK.entries()].sort((a,b)=>b[1].v-a[1].v).slice(0,3).map(([k,o],i)=>html`${i?'; ':'Nhiều nhất ở '}${k} (${o.n} nhóm, ${moneyShort(o.v)})`)}.</p>
      <div class="tablewrap" style=${{maxHeight:all?'520px':'none',marginTop:'12px'}} tabIndex="0" aria-label="Bảng đơn lớn">
      <table style=${{minWidth:'820px'}}><thead><tr><th>Công ty</th><th>Sản phẩm</th><th>Kênh</th><th>Tuần<span class="sr"> (ngày giả lập)</span></th><th class="n">Phí</th><th class="n">Dòng nguồn</th><th class="n">Bình quân 1 dòng</th><th class="n">So mức sản phẩm</th><th>Loại</th></tr></thead>
      <tbody>${shown.map((b,i)=>{const c=M.coById.get(b.f.co);return html`<tr key=${i} class="go" onClick=${()=>onOpen&&onOpen(c.id)}>
        <td><span class="nm">${c.name}</span><span class="vnd">${clusterLabel(c.cl)}</span></td><td>${b.label}</td><td>${b.f.ch}</td><td>${weekLabel(M,b.f.w)}</td>
        <td class="n"><b>${money(b.v)}</b></td><td class="n">${b.n.toLocaleString('vi-VN')}</td>
        <td class="n">${money(b.per)}<span class="vnd">mức SP ${money(b.avg)}</span></td><td class="n"><b>${nf(1,1).format(b.x)} lần</b></td>
        <td>${b.exact?html`<span class="lvl ok" style=${{whiteSpace:'nowrap'}}>1 dòng lớn</span>`:html`<span class="lvl none" title="Bình quân của nhóm từ ${BIG_X} lần trở lên, nên có ít nhất một dòng đạt ngưỡng">Có ít nhất 1 dòng lớn</span>`}</td></tr>`;})}</tbody></table></div>
      ${list.length>8?html`<button type="button" class="btn" style=${{marginTop:'10px'}} onClick=${()=>setAll(!all)}>${all?'Thu gọn':'Xem đủ '+list.length+' nhóm'}</button>`:null}`
      :html`<p class="say" style=${{fontSize:'16px'}}>Phạm vi đang xem không có nhóm dòng nào từ ${BIG_X} lần mức trung bình của sản phẩm.</p>`}
    <details class="more"><summary>Mức trung bình 1 dòng nguồn theo sản phẩm</summary><div class="inner"><table class="mini"><thead><tr><th>Sản phẩm</th><th class="n">Tổng phí (nhóm dương)</th><th class="n">Dòng nguồn</th><th class="n">Bình quân 1 dòng</th><th class="n">Ngưỡng ${BIG_X} lần</th></tr></thead>
      <tbody>${avgRows.map(([k,a])=>html`<tr key=${k}><td>${bigKeyLabel(M,k)}</td><td class="n">${money(a.m)}</td><td class="n">${a.n.toLocaleString('vi-VN')}</td><td class="n">${money(a.v)}</td><td class="n">${money(a.v*BIG_X)}</td></tr>`)}</tbody></table></div></details>
    <${Missing} ids=${['policy','subproduct']} style=${{marginTop:'12px'}}>Tệp mới có dòng tổng hợp, nên đơn vị tạm là dòng nguồn, chưa phải hợp đồng. Khi có dữ liệu từng đơn, bảng này liệt kê đúng từng hợp đồng và sản phẩm con.<//>
  </section>`;
}

/* ---------- Truy vết đơn vị làm tốt trong cụm ----------
   Mỗi phần (nhóm sản phẩm, phân nhóm Con người, kênh) tính bằng điểm % kế hoạch: phí phần đó ÷ kế hoạch tháng của công ty × 100.
   Cộng các phần của một cách chia = % đạt kế hoạch. So bằng điểm % nên không phụ thuộc quy mô công ty. */
function partsOf(M,id){
  const t=M.target.get(id);const prod=new Map(),ch=new Map();
  if(!(t>0))return null;
  for(const f of M.facts){if(f.co!==id)continue;const pk=f.p==='CN'&&f.sg?'CN|'+f.sg:f.p;prod.set(pk,(prod.get(pk)||0)+f.m);ch.set(f.ch,(ch.get(f.ch)||0)+f.m);}
  const conv=m=>new Map([...m].map(([k,v])=>[k,{v:v/M.scale,pts:v/M.scale/t*100}]));
  return {t,prod:conv(prod),ch:conv(ch)};
}
function clusterTrace(M,cl){
  const key='_tr_'+cl;if(M[key])return M[key];
  const ct=companyTotals(M,{product:'',channel:''});
  const cos=M.companies.filter(c=>c.cl===cl&&ct.has(c.id)&&M.target.get(c.id)>0).map(c=>({c,p:rateOf(M,ct,c.id),v:ct.get(c.id).v,t:M.target.get(c.id),parts:partsOf(M,c.id)})).sort((a,b)=>b.p-a.p);
  if(!cos.length)return (M[key]={cl,cos:[],leader:null});
  const sumT=cos.reduce((a,x)=>a+x.t,0);
  const clPts=dim=>{const m=new Map();for(const x of cos)for(const [k,o] of x.parts[dim])m.set(k,(m.get(k)||0)+o.v);return new Map([...m].map(([k,v])=>[k,v/sumT*100]));};
  const base={prod:clPts('prod'),ch:clPts('ch')};
  const lab=(dim,k)=>dim==='prod'?bigKeyLabel(M,k):'Kênh '+k;
  const leader=cos[0];
  const strengths=['prod','ch'].flatMap(dim=>[...leader.parts[dim]].map(([k,o])=>({dim,k,label:lab(dim,k),pts:o.pts,base:base[dim].get(k)||0,v:o.v,share:o.v/leader.v*100}))).map(s=>({...s,d:s.pts-s.base})).filter(s=>s.d>0).sort((a,b)=>b.d-a.d).slice(0,4);
  const others=cos.slice(1).map(x=>{
    const gaps=['prod','ch'].flatMap(dim=>{const keys=new Set([...leader.parts[dim].keys(),...x.parts[dim].keys()]);return [...keys].map(k=>{const lp=leader.parts[dim].has(k)?leader.parts[dim].get(k).pts:0;const xp=x.parts[dim].has(k)?x.parts[dim].get(k).pts:0;return {dim,k,label:lab(dim,k),lp,xp,d:lp-xp,money:(lp-xp)*x.t/100};});});
    const topP=gaps.filter(g=>g.dim==='prod'&&g.d>0).sort((a,b)=>b.d-a.d)[0]||null;
    const topC=gaps.filter(g=>g.dim==='ch'&&g.d>0).sort((a,b)=>b.d-a.d)[0]||null;
    return {...x,gapLeader:leader.p-x.p,topP,topC};
  });
  return (M[key]={cl,cos,leader,strengths,others,base,cr:rateAgg(M,ct,cos.map(x=>x.c.id))});
}
function TracePanel({M,cl,onOpen,setCluster}){
  if(!cl){
    const rows=M.clusterIds.map(id=>clusterTrace(M,id)).filter(r=>r.leader);
    return html`<section class="panel" style=${{marginTop:'var(--gap)'}} aria-labelledby="h-trace">
      <div class="panel-head" style=${{marginBottom:'10px'}}><div><h2 id="h-trace">Đơn vị làm tốt trong từng cụm</h2><p class="lede">Đơn vị có % đạt kế hoạch tháng cao nhất cụm, và phần đóng góp vượt mức của cụm nhiều nhất. Chọn một cụm để xem các đơn vị khác nên tham khảo phần nào.</p></div></div>
      <div class="tablewrap" style=${{maxHeight:'none'}} tabIndex="0" aria-label="Đơn vị dẫn đầu từng cụm"><table style=${{minWidth:'760px'}}><thead><tr><th>Cụm</th><th>Đơn vị dẫn đầu</th><th class="n">% đạt KH tháng</th><th class="n">Cả cụm (% KH tháng)</th><th>Thế mạnh lớn nhất so với cụm</th><th><span class="sr">Mở</span></th></tr></thead>
      <tbody>${rows.map(r=>{const s=r.strengths[0];return html`<tr key=${r.cl} class="go" onClick=${()=>setCluster(r.cl)}><td><b>${clusterLabel(r.cl)}</b></td><td><span class="nm">${r.leader.c.name}</span></td><td class="n"><b>${pct(r.leader.p)}</b></td><td class="n">${pct(r.cr.p)}</td>
        <td>${s?html`${s.label}: <b>${nf(1,1).format(s.pts)} điểm %</b> KH<span class="vnd">cụm ${nf(1,1).format(s.base)} điểm %, hơn ${nf(1,1).format(s.d)} điểm</span>`:'—'}</td>
        <td class="n"><button type="button" class="btn sm" onClick=${e=>{e.stopPropagation();setCluster(r.cl);}}>Xem cụm${I.chev}</button></td></tr>`;})}</tbody></table></div>
      <${SplitRows} M=${M} style=${{marginTop:'14px'}} rows=${[{label:'Toàn hệ thống',ids:M.companies.map(c=>c.id)},...rows.slice(0,4).map(r=>({label:r.leader.c.name.replace(/^BIC /,'')+' ('+clusterLabel(r.cl)+')',ids:[r.leader.c.id]}))]} />
    </section>`;
  }
  const T=clusterTrace(M,cl);
  if(!T.leader)return null;
  const L=T.leader;
  return html`<section class="panel" style=${{marginTop:'var(--gap)'}} aria-labelledby="h-trace">
    <div class="panel-head" style=${{marginBottom:'10px'}}><div><h2 id="h-trace">Truy vết đơn vị làm tốt · ${clusterLabel(cl)}</h2><p class="lede">So bằng điểm % kế hoạch: phí của một phần ÷ kế hoạch tháng của chính công ty. Cộng các phần bằng % đạt kế hoạch, nên công ty lớn và nhỏ so được với nhau.</p></div></div>
    <div class="trace-lead">
      <div><p class="lab">Dẫn đầu cụm</p><p class="big">${L.c.name}</p><p class="exact">Đạt <b>${pct(L.p)}</b> kế hoạch tháng · cả cụm ${pct(T.cr.p)}</p>
        <button type="button" class="btn sm" style=${{marginTop:'8px'}} onClick=${()=>onOpen(L.c.id)}>Xem chi tiết${I.chev}</button></div>
      <div><p class="lab">Doanh thu đến từ đâu</p>
        <ul class="evl2">${T.strengths.map((s,i)=>html`<li key=${i}><b>${s.label}</b>: góp ${nf(1,1).format(s.pts)} điểm % KH (${pct(s.share)} phí của đơn vị), cụm ${nf(1,1).format(s.base)} điểm %, hơn <b>${nf(1,1).format(s.d)} điểm</b></li>`)}</ul>
        <p class="fine">Khai thác mới hay tái tục, nguồn khách hàng trong cụm: chưa có dữ liệu.</p></div>
    </div>
    ${T.others.length?html`<h3 class="h3s">Các đơn vị khác nên tham khảo phần nào</h3>
    <div class="tablewrap" tabIndex="0" aria-label="Đơn vị cần tham khảo"><table style=${{minWidth:'820px'}}><thead><tr><th>Công ty</th><th class="n">% đạt KH tháng</th><th class="n">Kém dẫn đầu</th><th>Nhóm sản phẩm hụt nhiều nhất so với ${L.c.name.replace(/^BIC /,'')}</th><th>Kênh hụt nhiều nhất</th></tr></thead>
    <tbody>${T.others.map(x=>html`<tr key=${x.c.id} class=${'go l-'+(lvlOf(x.p)||'none')} onClick=${()=>onOpen(x.c.id)}><td><span class="nm">${x.c.name}</span></td><td class="n">${pct(x.p)}</td><td class="n">${pts(-x.gapLeader)}</td>
      <td>${x.topP?html`${x.topP.label}: ${nf(1,1).format(x.topP.xp)} so với ${nf(1,1).format(x.topP.lp)} điểm %<span class="vnd">bằng mức dẫn đầu cần thêm ≈ ${money(x.topP.money)}</span>`:'—'}</td>
      <td>${x.topC?html`${x.topC.label}: ${nf(1,1).format(x.topC.xp)} so với ${nf(1,1).format(x.topC.lp)} điểm %<span class="vnd">≈ ${money(x.topC.money)}</span>`:'—'}</td></tr>`)}</tbody></table></div>`:null}
    <${SplitRows} M=${M} style=${{marginTop:'14px'}} rows=${[{label:T.leader.c.name.replace(/^BIC /,'')+' (dẫn đầu)',ids:[T.leader.c.id]},{label:'Cả '+clusterLabel(cl).toLowerCase(),ids:T.cos.map(x=>x.c.id)},...T.others.slice(-2).map(x=>({label:x.c.name.replace(/^BIC /,''),ids:[x.c.id]}))]} />
  </section>`;
}
function LearnPanel({M,id,onOpen}){
  const c=M.coById.get(id);const T=clusterTrace(M,c.cl);
  if(!T.leader)return null;
  const L=T.leader;
  if(L.c.id===id)return html`<section class="panel" style=${{marginTop:'var(--gap)'}} aria-labelledby="h-learn">
    <div class="panel-head" style=${{marginBottom:'10px'}}><div><h2 id="h-learn">Đơn vị dẫn đầu ${clusterLabel(c.cl)}</h2><p class="lede">${c.name} có % đạt kế hoạch cao nhất cụm. Các phần đóng góp vượt mức của cụm:</p></div></div>
    <ul class="evl2">${T.strengths.map((s,i)=>html`<li key=${i}><b>${s.label}</b>: ${nf(1,1).format(s.pts)} điểm % KH, cụm ${nf(1,1).format(s.base)} điểm %, hơn <b>${nf(1,1).format(s.d)} điểm</b></li>`)}</ul>
    <${SplitRows} M=${M} style=${{marginTop:'14px'}} rows=${[{label:c.name.replace(/^BIC /,''),ids:[id]},{label:'Cả '+clusterLabel(c.cl).toLowerCase(),ids:T.cos.map(x=>x.c.id)}]} /></section>`;
  const me=T.others.find(x=>x.c.id===id);if(!me)return null;
  const rows=['prod','ch'].flatMap(dim=>{const keys=new Set([...L.parts[dim].keys(),...me.parts[dim].keys()]);return [...keys].map(k=>{const lp=L.parts[dim].has(k)?L.parts[dim].get(k).pts:0;const xp=me.parts[dim].has(k)?me.parts[dim].get(k).pts:0;return {dim,label:dim==='prod'?bigKeyLabel(M,k):'Kênh '+k,lp,xp,d:lp-xp,money:(lp-xp)*me.t/100};});}).filter(r=>Math.abs(r.d)>=0.5).sort((a,b)=>b.d-a.d).slice(0,6);
  return html`<section class="panel" style=${{marginTop:'var(--gap)'}} aria-labelledby="h-learn">
    <div class="panel-head" style=${{marginBottom:'10px'}}><div><h2 id="h-learn">Học từ ${L.c.name} (dẫn đầu ${clusterLabel(c.cl)})</h2><p class="lede">${L.c.name} đạt ${pct(L.p)} kế hoạch, ${c.name} đạt ${pct(me.p)}. Bảng so từng phần bằng điểm % kế hoạch của mỗi công ty; số tiền là phần ${c.name} cần thêm để bằng mức của đơn vị dẫn đầu ở phần đó.</p></div>
      <button type="button" class="btn sm" onClick=${()=>onOpen(L.c.id)}>Xem ${L.c.name.replace(/^BIC /,'')}${I.chev}</button></div>
    <div style=${{overflowX:'auto'}}><table class="mini"><thead><tr><th>Phần</th><th class="n">${c.name.replace(/^BIC /,'')}</th><th class="n">${L.c.name.replace(/^BIC /,'')}</th><th class="n">Chênh (điểm % KH tháng)</th><th class="n">Quy ra tiền</th></tr></thead>
    <tbody>${rows.map((r,i)=>html`<tr key=${i}><td>${r.label}</td><td class="n">${nf(1,1).format(r.xp)} điểm %</td><td class="n">${nf(1,1).format(r.lp)} điểm %</td><td class=${'n dev '+(r.d>0?'bad':'ok')}>${pts(-r.d)}</td><td class="n">${r.d>0?money(r.money):'—'}</td></tr>`)}</tbody></table></div>
    <${SplitRows} M=${M} style=${{marginTop:'14px'}} rows=${[{label:c.name.replace(/^BIC /,''),ids:[id]},{label:L.c.name.replace(/^BIC /,'')+' (dẫn đầu)',ids:[L.c.id]}]} />
  </section>`;
}

/* ---------- Bản đồ nhiệt tổ ong theo tiêu chí ---------- */
const HM_CRIT=[
  {k:'plan_m',t:'% đạt KH tháng',have:true},
  {k:'plan_pk',t:'% KH phân khai lũy kế',need:['history','plan_split'],why:'Cần doanh thu lũy kế từ 1/1/2026 và tỷ lệ tiến độ phân khai theo công ty. Màu: xanh trên 90%, vàng 60–90%, đỏ dưới 60%.'},
  {k:'plan_y',t:'% KH năm',need:['history'],why:'Cần doanh thu lũy kế từ 1/1/2026. Trang mới có '+'dữ liệu một tháng.'},
  {k:'loss',t:'Tỷ lệ bồi thường',need:['claims'],why:'Khi có số, màu so với tỷ lệ bồi thường trung bình: xanh thấp hơn trung bình quá 10%, vàng trong khoảng ±10%, đỏ cao hơn quá 10%. Cần BIC xác nhận 10% là điểm % hay tương đối.'},
  {k:'yoy',t:'Tăng trưởng so cùng kỳ',need:['history'],why:'Cần doanh thu cùng kỳ năm 2025.'},
];
const HEX_W=80,HEX_H=92,HEX_STEP=70,HEX_COLS=3;
/* Cỡ ô: diện tích tỷ lệ với giá trị của công ty so với công ty cao nhất trong cùng cụm (cạnh = căn bậc hai), sàn 0,68 để tên còn đọc được.
   Chữ được bù lại theo tỷ lệ thu nhỏ nên không nhỏ theo ô. */
const HEX_MIN=0.68;
const hexScale=(v,max)=>!(v>0)||!(max>0)?HEX_MIN:Math.max(HEX_MIN,Math.min(1,Math.sqrt(v/max)));
const hexFont=(base,s)=>base*(0.87+0.13*(s-HEX_MIN)/(1-HEX_MIN))/s+'px';
function Honey({M,cl,vals,crit,onCluster,onCompany,clVal,sizeOf,sizeTip}){
  const cos=M.companies.filter(c=>c.cl===cl).map(c=>({c,p:vals.get(c.id)})).sort((a,b)=>(b.p??-1)-(a.p??-1));
  const cells=[{cluster:true},...cos];
  const rows=Math.ceil(cells.length/HEX_COLS);
  const w=HEX_COLS*HEX_W+(rows>1?HEX_W/2:0),h=(rows-1)*HEX_STEP+HEX_H;
  return html`<div class="honey" style=${{width:w+'px',height:h+'px'}}>
    ${cells.map((x,i)=>{const r=Math.floor(i/HEX_COLS),col=i%HEX_COLS;const st={left:(col*HEX_W+(r%2?HEX_W/2:0))+'px',top:(r*HEX_STEP)+'px'};
      if(x.cluster)return html`<button type="button" key="cl" class="hex hex-cl" style=${st} onClick=${onCluster} aria-label=${clusterLabel(cl)+(clVal!=null?', cả cụm '+crit.fmt(clVal):'')+'. Bấm để lọc cụm.'}><span class="hin"><span class="hn">${clusterLabel(cl)}</span><span class="hv">${clVal!=null?crit.fmt(clVal,0):'—'}</span></span></button>`;
      const l=crit.have?crit.lvl(x.p):null;
      const sc=sizeOf?sizeOf(x.c.id):1;const tip=sizeTip?sizeTip(x.c.id):'';
      if(sc<1)st.transform='scale('+sc.toFixed(3)+')';
      return html`<button type="button" key=${x.c.id} class=${'hex hx-'+(l||'none')} style=${st} onClick=${()=>onCompany(x.c.id)} title=${x.c.name+': '+(x.p!=null?crit.fmt(x.p):'chưa có số')+(tip?' · '+tip:'')} aria-label=${x.c.name+', '+(x.p!=null?crit.fmt(x.p)+' '+crit.t:'chưa có dữ liệu')+(l?', mức '+LVL[l].t:'')+(tip?', '+tip:'')+'. Bấm để mở chi tiết.'}><span class="hin"><span class="hn" style=${sc<1?{fontSize:hexFont(11.5,sc)}:null}>${x.c.name.replace(/^BIC /,'')}</span><span class="hv" style=${sc<1?{fontSize:hexFont(14,sc)}:null}>${x.p!=null?crit.fmt(x.p,0):'—'}</span></span></button>`;})}
  </div>`;
}
/* ---------- Bản đồ nhiệt tổ ong, bản 18: các ô tự xếp sát quanh ô cụm (D3 force), không nằm trong lưới cố định ----------
   D3 chỉ tính vị trí; phần vẽ là SVG do trang dựng, chuyển động bằng CSS. Không tải được D3 thì dùng lưới cũ. */
const D3_URL='https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js';
function useD3(){
  const [st,setSt]=useState(window.d3&&window.d3.forceSimulation?1:0);
  useEffect(()=>{if(st)return;let live=true;loadScript(D3_URL).then(()=>live&&setSt(window.d3&&window.d3.forceSimulation?1:-1),()=>live&&setSt(-1));return()=>{live=false;};},[]);
  return st;
}
const HEX_PATH=(()=>{const c=0.17;const V=[...Array(6)].map((_,k)=>{const a=(-90+60*k)*Math.PI/180;return [Math.cos(a),Math.sin(a)];});let d='';
  for(let k=0;k<6;k++){const v=V[k],p=V[(k+5)%6],n=V[(k+1)%6];const a=[v[0]+(p[0]-v[0])*c,v[1]+(p[1]-v[1])*c],b=[v[0]+(n[0]-v[0])*c,v[1]+(n[1]-v[1])*c];
    d+=(k?'L':'M')+a[0].toFixed(4)+','+a[1].toFixed(4)+'Q'+v[0].toFixed(4)+','+v[1].toFixed(4)+' '+b[0].toFixed(4)+','+b[1].toFixed(4);}
  return d+'Z';})();
function hexLines(name,r,fs){
  const w=String(name).split(' ');if(w.length===1||name.length*fs*0.56<=r*1.5)return [name];
  let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' ');const m=Math.max(a.length,b.length);if(!best||m<best.m)best={m,l:[a,b]};}
  return best.l;
}
function hiveLayout(d3,groups,W,R){
  const hubR=R*0.94,gap=2.5;
  for(const g of groups){
    const ns=[{hub:true,r:hubR,x:0,y:0,fx:0,fy:0},...g.nodes.map((n,i)=>{const ring=Math.floor(i/6),a=(-60+60*(i%6)+(ring?30:0))*Math.PI/180,d=(hubR+n.r)*0.9*(1+ring*0.9);return {...n,x:Math.cos(a)*d,y:Math.sin(a)*d};})];
    const sim=d3.forceSimulation(ns).alphaDecay(0.03).force('c',d3.forceCollide(d=>d.r*0.9+gap).strength(1).iterations(4)).force('x',d3.forceX(0).strength(0.09)).force('y',d3.forceY(0).strength(0.09)).stop();
    for(let i=0;i<280;i++)sim.tick();
    g.ns=ns;g.rad=Math.max(...ns.map(n=>Math.hypot(n.x,n.y)+n.r*0.95));
    const pts=[];for(const n of ns)for(let k=0;k<6;k++){const a=(-90+60*k)*Math.PI/180;pts.push([n.x+Math.cos(a)*n.r*0.82,n.y+Math.sin(a)*n.r*0.82]);}
    const hull=d3.polygonHull(pts);g.hull=hull?'M'+hull.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'Z':'';
  }
  // Xếp các cụm thành hàng so le rồi để lực va chạm kéo sát lại: gọn theo chiều ngang, không thành lưới thẳng hàng.
  const pad=9;const n=groups.length;const rs=groups.map(g=>g.rad+pad);const avg=rs.reduce((a,b)=>a+b,0)/n;
  let per=Math.max(1,Math.floor(W/(2*avg)));const rows=Math.ceil(n/per);per=Math.ceil(n/rows);
  const stag=rows>1&&per*2*avg+avg<=W;
  const cs=groups.map((g,i)=>{const row=Math.floor(i/per),col=i%per,cnt=Math.min(per,n-row*per);
    const x0=W/2+(col-(cnt-1)/2)*2*avg+(stag?(row%2?avg/2:-avg/2):0),y0=row*avg*1.78+(col%2?avg*0.13:-avg*0.13);return {g,r:rs[i],x:x0,y:y0,x0,y0};});
  if(n>1){
    const sim=d3.forceSimulation(cs).alphaDecay(0.025).force('c',d3.forceCollide(d=>d.r).strength(1).iterations(4)).force('x',d3.forceX(d=>d.x0).strength(0.05)).force('y',d3.forceY(d=>d.y0*0.86).strength(0.09)).stop();
    for(let i=0;i<420;i++){sim.tick();for(const c of cs)c.x=Math.max(c.r-pad+2,Math.min(W-c.r+pad-2,c.x));}
  } else {cs[0].x=W/2;cs[0].y=0;}
  const top=Math.min(...cs.map(c=>c.y-c.r)),bot=Math.max(...cs.map(c=>c.y+c.r));
  for(const c of cs){c.g.cx=c.x;c.g.cy=c.y-top;}
  return {H:Math.ceil(bot-top),groups};
}
function Hive({M,cls,vals,clv,crit,sizeOf,ct,hot,setHot,onCluster,onCompany,sz,compact,vk}){
  const d3ok=useD3();const box=useRef(null);const [W,setW]=useState(0);const [intro,setIntro]=useState(true);
  useEffect(()=>{const el=box.current;if(!el)return;const set=()=>setW(Math.round(el.clientWidth));set();
    if(typeof ResizeObserver==='undefined')return;let tm;const ro=new ResizeObserver(()=>{clearTimeout(tm);tm=setTimeout(set,140);});ro.observe(el);return()=>{clearTimeout(tm);ro.disconnect();};},[d3ok]);
  useEffect(()=>{if(d3ok===1&&W){const t=setTimeout(()=>setIntro(false),1100);return()=>clearTimeout(t);}},[d3ok,!!W]);
  const R0=!W?48:cls.length===1?Math.max(44,Math.min(compact?56:66,W/6.4)):W<520?38:48;
  const sig=cls.join(',')+'|'+crit.k+'|'+(vk||'')+'|'+sz+'|'+(crit.have?1:0)+'|'+W+'|'+(compact?1:0)+'|'+M.companies.map(c=>sizeOf?sizeOf(c.id).toFixed(2):'1').join('');
  const lay=useMemo(()=>{
    if(d3ok!==1||!W)return null;
    const build=R=>{const groups=cls.map(id=>({id,nodes:M.companies.filter(c=>c.cl===id).map(c=>({c,p:vals.get(c.id),r:R*(sizeOf?Math.max(0.7,sizeOf(c.id)):crit.have?1:0.86)})).sort((a,b)=>(b.p??-1)-(a.p??-1))}));
      const L=hiveLayout(window.d3,groups,W,R);L.R=R;return L;};
    // Trang Tổng quan: chọn cỡ ô lớn nhất mà bản đồ vẫn gọn trong khoảng hai hàng cụm.
    if(compact&&cls.length>1&&W>=900){for(let R=R0;R>=38;R-=2){const L=build(R);if(L.H<=470)return L;}return build(42);}
    return build(R0);
  },[d3ok,sig]);
  if(d3ok===-1)return null;
  const tipFor=()=>{
    if(!lay||!hot)return null;const g=lay.groups.find(x=>x.id===hot.cl);if(!g)return null;
    const cos=M.companies.filter(c=>c.cl===g.id);const agg=rateAgg(M,ct,cos.map(c=>c.id));
    let x=g.cx,y=g.cy,r=lay.R,body;
    if(hot.id){const n=g.ns.find(n=>n.c&&n.c.id===hot.id);if(!n)return null;x+=n.x;y+=n.y;r=n.r;
      const v=ct.has(hot.id)?ct.get(hot.id).v:null,t=(ct.plan||M.target).get(hot.id),l=crit.have?crit.lvl(n.p):null;
      body=html`<p class="tt">${n.c.name}<span>${clusterLabel(g.id)}</span></p>
        ${crit.have&&n.p!=null?html`<p class="tv"><b class=${'num '+l}>${crit.fmt(n.p)}</b><span class=${'lvl '+l}>${LVL[l].t}</span></p>
        ${crit.syn?html`<dl><dt>Cả cụm</dt><dd>${clv.get(g.id)!=null?crit.fmt(clv.get(g.id)):'—'}</dd><dt>Phí tạm tính tháng</dt><dd>${v!=null?money(v):'—'}</dd></dl><p class="tn">${crit.unit} · mô phỏng</p>`:html`<dl><dt>Phí tạm tính</dt><dd>${v!=null?money(v):'—'}</dd><dt>Kế hoạch tháng</dt><dd>${t>0?money(t):'—'}</dd>
          <dt>So với cả cụm</dt><dd class=${n.p-agg.p<0?'num bad':'num ok'}>${pts(n.p-agg.p)}</dd>
          ${v!=null&&agg.b>0?html`<dt>Đóng góp vào cụm</dt><dd>${nf(1,1).format(v/agg.b*100)} điểm %</dd>`:null}</dl>`}`:html`<p class="tn">${crit.t}: chưa có dữ liệu.</p>`}
        <p class="tn">Bấm để mở chi tiết</p>`;
    } else {
      const n={ok:0,warn:0,bad:0};if(crit.have)for(const c of cos){const l=crit.lvl(vals.get(c.id));if(l)n[l]++;}
      body=html`<p class="tt">${clusterLabel(g.id)}<span>${cos.length} công ty</span></p>
        ${crit.have&&clv.get(g.id)!=null?html`<p class="tv"><b class=${'num '+crit.lvl(clv.get(g.id))}>${crit.fmt(clv.get(g.id))}</b><span>cả cụm</span></p>
        <dl><dt>Phí tạm tính</dt><dd>${money(agg.a)}</dd>${crit.syn?null:html`<dt>Kế hoạch tháng</dt><dd>${money(agg.b)}</dd>`}<dt>Theo mức</dt><dd>${n.ok} trên ${LVL_HI}% · ${n.warn} từ ${LVL_LO}–${LVL_HI}% · ${n.bad} dưới ${LVL_LO}%</dd></dl>`:null}
        <p class="tn">Bấm để lọc theo cụm này</p>`;
    }
    const below=y-r<190;
    return html`<div class=${'hv-tip'+(below?' below':'')} style=${{left:Math.max(136,Math.min(W-136,x))+'px',top:(below?y+r+10:y-r-10)+'px'}} role="tooltip">${body}</div>`;
  };
  const key=e=>fn=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};
  const cls2=['hive',hot?'has-hot':'',intro?'intro':'',crit.have?'':'off'].filter(Boolean).join(' ');
  return html`<div class=${cls2} ref=${box} onMouseLeave=${()=>setHot(null)}>
    ${lay?html`<svg width=${W} height=${lay.H} viewBox=${'0 0 '+W+' '+lay.H} role="group" aria-label="Bản đồ nhiệt: mỗi cụm là một nhóm ô, ô viền là cụm, ô màu là công ty">
      <defs>
        <linearGradient id="hv-ok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F9960"/><stop offset="1" stop-color="#1A6C41"/></linearGradient>
        <linearGradient id="hv-warn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6CB58"/><stop offset="1" stop-color="#E2A822"/></linearGradient>
        <linearGradient id="hv-bad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DC5544"/><stop offset="1" stop-color="#B62E1F"/></linearGradient>
        <linearGradient id="hv-none" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF1F1"/><stop offset="1" stop-color="#E2E7E6"/></linearGradient>
        <filter id="hv-sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#10201F" flood-opacity=".26"/></filter>
      </defs>
      ${lay.groups.map((g,gi)=>html`<g key=${g.id} class=${'hv-cl'+(hot&&hot.cl===g.id?' hot':'')+(crit.have&&!crit.syn&&clv.get(g.id)!=null?' c-'+(clv.get(g.id)>=PLAN_FULL?'done':crit.lvl(clv.get(g.id))):'')} style=${{transform:'translate('+g.cx.toFixed(1)+'px,'+g.cy.toFixed(1)+'px)'}}>
        <path class="hv-hull" d=${g.hull}/>
        ${g.ns.map((n,ni)=>{
          const l=n.hub?null:(crit.have?crit.lvl(n.p):null);const isHot=hot&&hot.cl===g.id&&(n.hub?!hot.id:hot.id===n.c.id);
          const name=n.hub?clusterLabel(g.id):n.c.name.replace(/^BIC /,'');const val=n.hub?clv.get(g.id):n.p;
          const fs=n.hub?13.5:Math.max(11,Math.min(14,n.r*0.29));const vfs=n.hub?17:Math.max(13.5,Math.min(18,n.r*0.36));
          const lines=hexLines(name,n.r,fs);const lh=fs*1.14;const blockH=lines.length*lh+vfs*1.02;const y0=-blockH/2+fs*0.82;
          const aria=n.hub?clusterLabel(g.id)+(val!=null?', cả cụm '+crit.fmt(val):'')+'. Bấm để lọc cụm.':n.c.name+', '+(val!=null?crit.fmt(val)+' '+crit.t:'chưa có dữ liệu')+(l?', mức '+LVL[l].t:'')+'. Bấm để mở chi tiết.';
          const act=n.hub?()=>onCluster(g.id):()=>onCompany(n.c.id);const h={cl:g.id,id:n.hub?null:n.c.id};
          return html`<g key=${n.hub?'hub':n.c.id} class=${'hv-n'+(n.hub?' hub':' l-'+(l||'none'))+(isHot?' hot':'')} style=${{transform:'translate('+n.x.toFixed(1)+'px,'+n.y.toFixed(1)+'px)'}}
            role="button" tabIndex="0" aria-label=${aria} onClick=${act} onKeyDown=${e=>key(e)(act)} onMouseEnter=${()=>setHot(h)} onFocus=${()=>setHot(h)} onBlur=${()=>setHot(null)}>
            <g class="pop" style=${{animationDelay:(gi*45+ni*55)+'ms'}}><g class="lift">
              <path class="shape" d=${HEX_PATH} style=${{transform:'scale('+n.r.toFixed(2)+')'}} fill=${n.hub?'#fff':'url(#hv-'+(l||'none')+')'}/>
              <text text-anchor="middle" class="hn" style=${{fontSize:fs.toFixed(1)+'px'}}>${lines.map((t,i)=>html`<tspan key=${i} x="0" y=${(y0+i*lh).toFixed(1)}>${t}</tspan>`)}</text>
              <text text-anchor="middle" class="hv" x="0" y=${(y0+(lines.length-1)*lh+vfs*1.08).toFixed(1)} style=${{fontSize:vfs.toFixed(1)+'px'}}>${val!=null?crit.fmt(val,0):'—'}</text>
            </g></g></g>`;})}
      </g>`)}
    </svg>${tipFor()}`:html`<div class="hv-skel" aria-hidden="true"></div>`}
  </div>`;
}

function HeatmapPanel({M,flt,setFlt,onOpen,compact}){
  const [ck,setCk]=useState('plan_m');const [hot,setHot]=useState(null);const d3ok=useD3();
  const canCrit=!compact&&!!M.syn&&!!M.ops;const ckE=canCrit?ck:'plan_m';   // tab Tổng quan (compact) và chế độ chỉ số có nguồn luôn tô theo % kế hoạch tháng
  const base=HM_CRIT.find(c=>c.k===ckE);
  const cd=useMemo(()=>ckE==='plan_m'?null:critDataOps(M,ckE,{product:flt.product,channel:flt.channel}),[M,ckE,flt.product,flt.channel,flt.mk]);
  const crit=cd?{...base,have:true,syn:true,low:base.k==='loss',lvl:cd.lvl,fmt:cd.fmt,leg:cd.leg,unit:cd.unit}:{...base,lvl:lvlOf,fmt:pct,leg:['trên '+LVL_HI+'% kế hoạch tháng',LVL_LO+'–'+LVL_HI+'%','dưới '+LVL_LO+'%']};
  const ct=useMemo(()=>companyTotals(M,{product:flt.product,channel:flt.channel}),[M,flt.product,flt.channel,flt.mk]);
  let vals=new Map();if(cd)vals=cd.vals;else for(const c of M.companies){const p=rateOf(M,ct,c.id);if(p!=null)vals.set(c.id,p);}
  const cls=flt.cluster?[flt.cluster]:M.clusterIds;
  const clv=new Map(cls.map(id=>{const ids=M.companies.filter(c=>c.cl===id).map(c=>c.id);return [id,cd?cd.agg(ids):rateAgg(M,ct,ids).p];}));
  // Cỡ ô theo giá trị của công ty trong cụm: 'pct' = % đạt kế hoạch; 'share' = điểm % đóng góp vào % đạt của cả cụm (phí công ty ÷ kế hoạch cả cụm).
  const [sz0,setSz]=useState('eq');const sz=cd?'eq':sz0;
  const sizeV=new Map(),sizeMax=new Map();
  if(crit.have&&sz!=='eq')for(const id of cls){const cos=M.companies.filter(c=>c.cl===id);const clPlan=rateAgg(M,ct,cos.map(c=>c.id)).b;
    for(const c of cos){const v=sz==='pct'?vals.get(c.id):(ct.has(c.id)&&clPlan>0?ct.get(c.id).v/clPlan*100:null);if(v!=null){sizeV.set(c.id,v);sizeMax.set(id,Math.max(sizeMax.get(id)||0,v));}}}
  const sizeOf=crit.have&&sz!=='eq'?id=>hexScale(sizeV.get(id),sizeMax.get(M.coById.get(id).cl)):null;
  const sizeTip=crit.have&&sz==='share'?id=>sizeV.has(id)?'đóng góp '+nf(1,1).format(sizeV.get(id))+' điểm % vào '+pct(clv.get(M.coById.get(id).cl))+' của cả cụm':'':null;
  // Nhận định 2–3 dòng và danh sách bên phải, tính bằng code
  let say=null,lists=[];
  if(crit.have){
    const scope=M.companies.filter(c=>cls.includes(c.cl)&&vals.has(c.id));
    const n={ok:0,warn:0,bad:0};for(const c of scope)n[crit.lvl(vals.get(c.id))]++;
    const rk=scope.map(c=>({c,p:vals.get(c.id)})).sort((a,b)=>b.p-a.p);
    if(!flt.cluster){
      const cr=[...clv.entries()].filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
      const redBy=M.clusterIds.map(id=>({id,r:M.companies.filter(c=>c.cl===id&&crit.lvl(vals.get(c.id))==='bad').length,n:M.companies.filter(c=>c.cl===id).length})).sort((a,b)=>b.r-a.r||a.n-b.n);
      say=html`${clusterLabel(cr[0][0])} cao nhất (${crit.fmt(cr[0][1])}), ${clusterLabel(cr[cr.length-1][0])} thấp nhất (${crit.fmt(cr[cr.length-1][1])}).${redBy[0].r?html` Ô đỏ nằm ở ${clusterLabel(redBy[0].id)} (${redBy[0].r}/${redBy[0].n} công ty).`:null} Công ty cao nhất và thấp nhất cách nhau ${nf(1,1).format(rk[0].p-rk[rk.length-1].p)} điểm %.`;
      const lo=rk.slice(-5).reverse(),hi=rk.slice(0,5);lists=[{t:'Cần xem trước',d:'5 công ty '+(crit.low?'cao nhất':'thấp nhất')+' theo '+crit.t,rows:crit.low?hi:lo},{t:'Tỷ lệ cao nhất',d:'5 công ty cao nhất theo '+crit.t,rows:crit.low?lo:hi}];
    } else if(rk.length){
      say=html`${clusterLabel(flt.cluster)}${cd?': ':' đạt '}<b>${crit.fmt(clv.get(flt.cluster))}</b>: ${n.ok} CTTV trên ${LVL_HI}%, ${n.warn} từ ${LVL_LO}–${LVL_HI}%, ${n.bad} dưới ${LVL_LO}%. ${rk[0].c.name} và ${rk[rk.length-1].c.name} cách nhau ${nf(1,1).format(rk[0].p-rk[rk.length-1].p)} điểm %.`;
      lists=[{t:'Xếp hạng trong cụm',d:'Theo '+crit.t,rows:crit.low?[...rk].reverse():rk}];
    }
  }
  return html`<section class="panel heat" aria-labelledby="h-heat">
    <div class="panel-head"><div><h2 id="h-heat">${cd?crit.t+' theo cụm và CTTV · mô phỏng':'% so với '+planWord(flt)+' theo cụm và CTTV'}${flt.cluster?' · '+clusterLabel(flt.cluster):''}${isSliced(flt)?' · '+[flt.product?M.prodName[flt.product]:null,flt.channel?'kênh '+flt.channel:null].filter(Boolean).join(' · '):''}</h2>
      ${say?html`<p class="lede">${say}</p>`:html`<p class="lede">Ô viền là cụm, ô màu là công ty.</p>`}</div>
      ${compact?null:html`<div class="heat-ctl">
        ${canCrit?html`<div class="field crit"><label for="hm-crit">Tô màu theo</label>
        <select id="hm-crit" value=${ckE} onChange=${e=>setCk(e.target.value)}><option value="plan_m">% KH tháng ${moNum(M)} · có nguồn</option><option value="plan_pk">% KH phân khai lũy kế · mô phỏng</option><option value="plan_y">% KH năm · mô phỏng</option><option value="yoy">Tăng trưởng so cùng kỳ · mô phỏng</option></select></div>`:null}
        <div class="field crit"><label for="hm-size">Cỡ ô theo</label>
        <select id="hm-size" value=${sz} disabled=${!!cd} onChange=${e=>setSz(e.target.value)}><option value="eq">Bằng nhau</option><option value="pct">% so với KH trong cụm</option><option value="share">Điểm % đóng góp vào cụm</option></select></div></div>`}</div>
    ${cd?html`<p class="fine3" style=${{margin:'0 0 12px'}}><${SynTag} /> ${crit.t} = ${crit.unit}. Dữ liệu vận hành mô phỏng, không phải kết quả của đơn vị; ngưỡng màu tạm, chờ BIC xác nhận.</p>`:null}
    ${!cd&&crit.have?(()=>{const rows=cls.map(id=>{const r=rateAgg(M,ct,M.companies.filter(c=>c.cl===id).map(c=>c.id));return {id,...r};}).filter(r=>r.p!=null);const done=rows.filter(r=>r.p>=PLAN_FULL).length;
      return rows.length?html`<div class="clstrip" role="group" aria-label="Cả cụm có hoàn thành kế hoạch không">${rows.length>1?html`<p class="cs-h"><b>${done}/${rows.length}</b> cụm đạt kế hoạch (từ 100%)<span> · mỗi ô: % đạt = tổng phí tháng của cụm ÷ tổng kế hoạch tháng của cụm · bấm một cụm để lọc cả trang</span>${isSliced(flt)?html` <${SynTag} />`:null}</p>`:null}
        <div class="cs-l">${rows.map(r=>html`<button type="button" key=${r.id} class=${'cs '+(r.p>=PLAN_FULL?'done':lvlOf(r.p))+(hot&&hot.cl===r.id&&!hot.id?' hot':'')} onClick=${()=>setFlt({...flt,cluster:flt.cluster===r.id?'':r.id,company:''})} onMouseEnter=${()=>setHot({cl:r.id,id:null})} onMouseLeave=${()=>setHot(null)}
          aria-label=${clusterLabel(r.id)+': cả cụm đạt '+pct(r.p)+', '+(r.p>=PLAN_FULL?'hoàn thành, vượt '+money(r.a-r.b):'chưa hoàn thành, thiếu '+money(r.b-r.a))}>
          <span class="cn">${clusterLabel(r.id)}</span><b>${pct(r.p)}</b><small class="cst">${r.p>=PLAN_FULL?'Hoàn thành · vượt '+moneyShort(r.a-r.b):'Chưa hoàn thành · thiếu '+moneyShort(r.b-r.a)}</small><small>Phí ${moneyShort(r.a)} / KH ${moneyShort(r.b)}</small></button>`)}</div></div>`:null;})():null}
    <div class=${'heat-body'+(flt.cluster?' one':'')}>
      <div>
        ${d3ok!==-1?html`<${Hive} vk=${flt.product+'|'+flt.channel} M=${M} cls=${cls} vals=${vals} clv=${clv} crit=${crit} sizeOf=${sizeOf} sz=${sz} ct=${ct} compact=${compact} hot=${hot} setHot=${setHot} onCluster=${id=>setFlt({...flt,cluster:id,company:''})} onCompany=${onOpen} />`:html`<div class=${'honeys'+(crit.have?'':' off')}>${cls.map(id=>html`<div class="hcard" key=${id}><${Honey} M=${M} cl=${id} vals=${vals} crit=${crit} clVal=${clv.get(id)} sizeOf=${sizeOf} sizeTip=${sizeTip} onCluster=${()=>setFlt({...flt,cluster:id,company:''})} onCompany=${onOpen} /></div>`)}</div>`}
        ${crit.have?html`<ul class="lvl-legend hm-leg" aria-label="Chú giải màu"><li><i class="sw ok"></i>${crit.leg[0]}</li><li><i class="sw warn"></i>${crit.leg[1]}</li><li><i class="sw bad"></i>${crit.leg[2]}</li><li><i class="sw cl"></i>cụm (bấm để lọc)</li><li>Ô xanh là lớn hơn ${LVL_HI}%, chưa chắc đã đạt 100%.</li>${sz==='pct'?html`<li>Số trong ô: % đạt kế hoạch tháng. Ô lớn hơn là công ty đạt cao hơn trong cụm. Ô trắng ở giữa là cả cụm. Bấm một ô để mở chi tiết.</li>`:sz==='share'?html`<li>Ô càng lớn, công ty đóng góp càng nhiều điểm % vào kết quả của cả cụm.</li>`:null}${isFiltered(flt)?html`<li>Bản đồ dùng toàn bộ phí của công ty, không theo bộ lọc nhóm hoặc kênh.</li>`:null}</ul>`:null}
      </div>
      ${lists.length&&(!compact||flt.cluster)?html`<aside class="agenda" aria-label="Danh sách công ty theo % đạt kế hoạch">${lists.map(L=>html`<div key=${L.t}><h3 class="h3s">${L.t}</h3><p class="fine2">${L.d}</p>
        <ol>${L.rows.map(r=>html`<li key=${r.c.id}><button type="button" class=${hot&&hot.id===r.c.id?'hot':''} onClick=${()=>onOpen(r.c.id)} onMouseEnter=${()=>setHot({cl:r.c.cl,id:r.c.id})} onMouseLeave=${()=>setHot(null)} onFocus=${()=>setHot({cl:r.c.cl,id:r.c.id})} onBlur=${()=>setHot(null)}><span class="nm">${r.c.name.replace(/^BIC /,'')}</span><span class="cl">${flt.cluster&&ct.has(r.c.id)?moneyShort(ct.get(r.c.id).v):clusterLabel(r.c.cl)}</span><b class=${'num '+crit.lvl(r.p)}>${crit.fmt(r.p)}</b></button></li>`)}</ol></div>`)}</aside>`:null}
    </div>
  </section>`;
}

/* ---------- Danh mục dữ liệu (ngăn kéo) ---------- */
function DataDrawer({M,open,onClose,focus}){
  const ref=useRef(null);
  useEffect(()=>{const d=ref.current;if(!d)return;if(open&&!d.open){try{d.showModal();}catch(e){d.setAttribute('open','');}}if(!open&&d.open)d.close();},[open]);
  useEffect(()=>{if(open&&focus){requestAnimationFrame(()=>{const el=document.getElementById('dt-'+focus);el&&el.scrollIntoView({block:'start'});});}},[open,focus]);
  const states=DATA_TYPES.map(d=>({d,st:dataState(M,d.id)}));
  const n={have:0,partial:0,synth:0,missing:0};states.forEach(x=>n[x.st.s]++);
  async function tpl(d){const csv='﻿'+d.cols.map(c=>c[0]).join(',')+'\n';await saveFile('Mau-cot-'+d.id+'.csv',csv,'text/csv');}
  return html`<dialog class="drawer" ref=${ref} aria-labelledby="h-dt" onClose=${onClose} onCancel=${e=>{e.preventDefault();onClose();}} onClick=${e=>{if(e.target===ref.current)onClose();}}>
    ${open?html`<div><div class="dhead"><h2 id="h-dt">Dữ liệu cần nạp</h2><button type="button" class="btn" onClick=${onClose} autoFocus>${I.close}<span>Đóng</span></button></div>
    <div class="dbody">
      <p>Danh mục này quyết định phần nào của trang chạy được. Mỗi loại ghi trạng thái, cột cần có, người cung cấp và tính năng dùng đến. Bản sau sẽ cho chọn loại dữ liệu rồi nạp tệp theo đúng cột này.</p>
      <div class="dsum"><span class="ds have"><b>${n.have}</b> đã có</span><span class="ds partial"><b>${n.partial}</b> một phần</span><span class="ds synth"><b>${n.synth}</b> mô phỏng</span><span class="ds missing"><b>${n.missing}</b> chưa có</span></div>
      ${states.map(({d,st})=>html`<section class=${'dtype'+(focus===d.id?' focus':'')} id=${'dt-'+d.id} key=${d.id}>
        <div class="dt-h"><h3>${d.name}</h3><span class=${'ds '+st.s}>${DS_LABEL[st.s]}</span></div>
        <p class="dt-st">${st.t}</p>
        <dl class="kv"><dt>Người cung cấp</dt><dd>${d.from}</dd><dt>Dùng cho</dt><dd>${d.uses.join(' · ')}</dd></dl>
        <details class="more"><summary>Cột cần có (${d.cols.length})</summary><div class="inner"><table class="mini"><thead><tr><th>Cột</th><th>Ý nghĩa</th></tr></thead><tbody>${d.cols.map(c=>html`<tr key=${c[0]}><td><code>${c[0]}</code></td><td>${c[1]}</td></tr>`)}</tbody></table></div></details>
        ${d.id!=='report_tpl'?html`<button type="button" class="btn sm" style=${{marginTop:'8px'}} onClick=${()=>tpl(d)}>Tải mẫu cột (CSV)</button>`:null}
      </section>`)}
      <div class="note-amber" style=${{marginTop:'18px'}}>${I.info}<span>Bản mô tả của BIC dùng dữ liệu 3 năm liên tiếp (2024, 2025, 2026). Khi có, trang mở thêm so cùng kỳ, xu hướng D1/W1/M1, % KH năm và % phân khai.</span></div>
    </div></div>`:null}
  </dialog>`;
}

/* ---------- Báo cáo tuần: Excel và PDF ----------
   Mẫu tạm theo cấu trúc trang. Khi BIC gửi mẫu Excel, PDF đang dùng, sửa hàm buildWeekly để khớp cột. */
const LIB={xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/pdfmake.min.js',pdfFonts:'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/vfs_fonts.js'};
const _libs={};
function loadScript(u){if(!_libs[u])_libs[u]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=()=>res();s.onerror=()=>{delete _libs[u];rej(new Error('Không tải được thư viện '+u.split('/').slice(-2).join('/')));};document.head.appendChild(s);});return _libs[u];}
function buildWeekly(M,E,w,withActs){
  const W=M.weeks.find(x=>x.week_id===w);
  const wk=sumBy(M,f=>f.w===w,f=>f.co),cum=sumBy(M,f=>f.w<=w,f=>f.co);
  const v=(m,id)=>m.has(id)?m.get(id).v:0;
  const coRows=M.companies.map(c=>{const t=M.target.get(c.id)||0;const cv=v(cum,c.id);const p=t>0?cv/t*100:null;return {c,wv:v(wk,c.id),cv,t,p,l:lvlOf(p)};});
  const clRows=M.clusterIds.map(id=>{const r=coRows.filter(x=>x.c.cl===id);const wv=r.reduce((a,x)=>a+x.wv,0),cv=r.reduce((a,x)=>a+x.cv,0),t=r.reduce((a,x)=>a+x.t,0);return {id,n:r.length,wv,cv,t,p:t>0?cv/t*100:null};});
  const sysW=coRows.reduce((a,x)=>a+x.wv,0),sysC=coRows.reduce((a,x)=>a+x.cv,0),sysT=coRows.reduce((a,x)=>a+x.t,0);
  for(const r of coRows){const cr=clRows.find(x=>x.id===r.c.cl);r.d=r.p!=null&&cr.p!=null?r.p-cr.p:null;}
  const pw=sumBy(M,f=>f.w===w,f=>f.p),pc=sumBy(M,f=>f.w<=w,f=>f.p);
  const prodRows=M.products.map(p=>({name:p.name,wv:v(pw,p.id),cv:v(pc,p.id)}));
  const chw=sumBy(M,f=>f.w===w,f=>f.ch),chc=sumBy(M,f=>f.w<=w,f=>f.ch);
  const chRows=[...new Set([...chc.keys()])].filter(k=>!HIDE_CH.has(k)).map(k=>({name:k,wv:v(chw,k),cv:v(chc,k)})).sort((a,b)=>b.cv-a.cv);
  let pri=[];try{pri=E.priorities(Store.get().profile,{},5);}catch(e){}
  let acts=[],actsN=0;try{const all=(Store.get().profile.actions||[]).filter(a=>a.status!=='Hoàn tất');actsN=all.length;if(withActs)acts=all;}catch(e){}
  const coList=coRows.filter(x=>x.c.cl);   // bảng theo công ty: 38 CTTV; tổng hệ thống vẫn cộng mọi đơn vị
  const nFull=coList.filter(x=>x.p!=null&&x.p>=PLAN_FULL).length,nRated=coList.filter(x=>x.p!=null).length;
  const hid=sumBy(M,f=>f.w<=w&&HIDE_CH.has(f.ch),f=>1);const hidV=hid.has(1)?hid.get(1).v:0;
  const missing=DATA_TYPES.map(d=>({d,st:dataState(M,d.id)})).filter(x=>x.st.s!=='have');
  return {W,w,coRows:coList,clRows,sysW,sysC,sysT,sysP:sysT>0?sysC/sysT*100:null,prodRows,chRows,pri,acts,actsN,missing,nFull,nRated,hidV,
    scope:'Toàn hệ thống · '+M.cttv.length+' CTTV · tất cả nghiệp vụ và kênh (không theo bộ lọc đang chọn trên trang)',
    status:'Số tiền lấy từ tệp BIC bàn giao (phí tạm tính '+periodLabel(M.period).toLowerCase()+'). Việc chia theo tuần là giả lập: lũy kế đến tuần cuối bằng tổng tháng có nguồn, các tuần trước đó chỉ minh họa.',
    title:'Báo cáo tuần bán lẻ BIC · tuần '+dateVN(W.start_date)+'–'+dateVN(W.end_date)+'/'+W.end_date.slice(0,4),
    notes:['Phí tạm tính theo quy ước demo, chưa phải doanh thu chính thức.','Số tiền từ nguồn, phân bổ tuần giả lập; lũy kế tính từ 01/'+M.period.split('-')[1]+' đến hết tuần.','% so với kế hoạch tham chiếu = lũy kế tháng ÷ kế hoạch tháng của CTTV (10% kế hoạch năm, cộng '+tyNum(sysT)+' tỷ, chờ BIC xác nhận). Đạt kế hoạch là từ 100%; mức màu: trên '+LVL_HI+'%, '+LVL_LO+'–'+LVL_HI+'%, dưới '+LVL_LO+'%.',(hidV?'Kênh ẩn vẫn tính trong tổng: '+vnd(hidV)+' ('+[...HIDE_CH].join(', ')+').':''),'Mẫu báo cáo tạm của bản demo, chờ mẫu Excel/PDF của BIC.'].filter(Boolean)};
}
const r0=x=>Math.round(x);
async function exportXlsx(M,E,w,withActs){
  await loadScript(LIB.xlsx);const X=window.XLSX;const R=buildWeekly(M,E,w,withActs);
  const wb=X.utils.book_new();
  const sheet=(name,aoa,widths)=>{const ws=X.utils.aoa_to_sheet(aoa);if(widths)ws['!cols']=widths.map(wch=>({wch}));X.utils.book_append_sheet(wb,ws,name);};
  const pv=p=>p==null?'':Math.round(p*10)/10;
  sheet('Tong quan',[[R.title],['Phạm vi: '+R.scope],['Trạng thái dữ liệu: '+R.status],[],['Chỉ tiêu','Giá trị'],['Phí trong tuần (đồng)',r0(R.sysW)],['Lũy kế tháng đến hết tuần (đồng)',r0(R.sysC)],['Kế hoạch tham chiếu tháng (đồng, cộng các CTTV, chờ xác nhận)',r0(R.sysT)],['% so với kế hoạch tham chiếu (lũy kế)',pv(R.sysP)],['Số CTTV đạt kế hoạch (từ 100%)',R.nFull+' / '+R.nRated],['Số CTTV trên '+LVL_HI+'% / '+LVL_LO+'–'+LVL_HI+'% / dưới '+LVL_LO+'%',['ok','warn','bad'].map(l=>R.coRows.filter(x=>x.l===l).length).join(' / ')],['Kênh ẩn vẫn tính trong tổng (đồng)',r0(R.hidV)],[],['Ghi chú'],...R.notes.map(n=>[n])],[44,26]);
  sheet('Theo cum',[['Cụm','Số công ty','Phí trong tuần','Lũy kế tháng','Kế hoạch tháng','% đạt KH'],...R.clRows.map(r=>[clusterLabel(r.id),r.n,r0(r.wv),r0(r.cv),r0(r.t),pv(r.p)])],[12,12,18,18,18,12]);
  sheet('Theo CTTV',[['Công ty','Cụm','Phí trong tuần','Lũy kế tháng','Kế hoạch tháng','% đạt KH','Chênh với cả cụm (điểm %)','Mức'],...R.coRows.slice().sort((a,b)=>(b.p??-1)-(a.p??-1)).map(r=>[r.c.name,clusterLabel(r.c.cl),r0(r.wv),r0(r.cv),r0(r.t),pv(r.p),pv(r.d),r.l?LVL[r.l].t:''])],[24,10,16,16,16,10,14,12]);
  sheet('San pham - kenh',[['Nhóm sản phẩm','Phí trong tuần','Lũy kế tháng'],...R.prodRows.map(r=>[r.name,r0(r.wv),r0(r.cv)]),[],['Kênh khai thác','Phí trong tuần','Lũy kế tháng'],...R.chRows.map(r=>[r.name,r0(r.wv),r0(r.cv)]),R.hidV?['Kênh ẩn vẫn tính trong tổng','',r0(R.hidV)]:[]],[32,18,18]);
  sheet('Uu tien va viec',[['#','Công ty','Cụm','% đạt KH tháng','Còn thiếu (đồng)','Chênh với cả cụm (điểm %)'],...R.pri.map(p=>[p.rank,p.company,p.cluster,pv(p.rate),r0(p.short),pv(p.gapPts)]),...(R.acts.length?[[],['Việc đang mở (sổ việc cá nhân)','Công ty','Trạng thái','Hạn'],...R.acts.map(a=>[a.title,(M.coById.get(a.company_id)||{}).name||a.company_id,a.status,a.due_date||''])]:[])],[30,24,14,14,16,16]);
  sheet('Du lieu con thieu',[['Loại dữ liệu','Trạng thái','Ghi chú','Dùng cho'],...R.missing.map(x=>[x.d.name,DS_LABEL[x.st.s],x.st.t,x.d.uses.join('; ')])],[46,12,60,60]);
  const ab=X.write(wb,{type:'array',bookType:'xlsx'});
  return saveFile('Bao-cao-tuan-BIC-'+R.W.start_date+'_'+R.W.end_date+'.xlsx',new Blob([ab]),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
async function exportPdf(M,E,w,withActs){
  await loadScript(LIB.pdf);await loadScript(LIB.pdfFonts);const P=window.pdfMake;const R=buildWeekly(M,E,w,withActs);
  const T='#0D746E',G='#55615F';
  const tbl=(head,rows,widths)=>({table:{headerRows:1,widths:widths||head.map(()=>'auto'),body:[head.map(h=>({text:h,bold:true,color:'#fff',fillColor:T,fontSize:8})),...rows.map(r=>r.map((c,i)=>({text:String(c),fontSize:8,alignment:i>0&&/^[−+\d]/.test(String(c))?'right':'left'})))]},layout:{hLineColor:()=>'#D7E6E3',vLineColor:()=>'#D7E6E3',paddingTop:()=>3,paddingBottom:()=>3},margin:[0,4,0,10]});
  const H=t=>({text:t,fontSize:12,bold:true,color:T,margin:[0,10,0,4]});
  const doc={pageSize:'A4',pageMargins:[36,40,36,40],defaultStyle:{font:'Roboto',fontSize:9,color:'#262F2F'},
    footer:(cp,pc)=>({text:'Bản demo nội bộ · số tiền từ nguồn, phân bổ tuần giả lập · không phải hệ thống chính thức của BIC · trang '+cp+'/'+pc,fontSize:7,color:G,alignment:'center',margin:[0,10,0,0]}),
    content:[{text:R.title,fontSize:16,bold:true,color:T},{text:'Kỳ dữ liệu '+periodLabel(M.period)+' · lập lúc '+nowVN(),fontSize:8,color:G,margin:[0,2,0,2]},{text:'Phạm vi: '+R.scope,fontSize:8,bold:true,margin:[0,0,0,2]},{text:'Trạng thái dữ liệu: '+R.status,fontSize:8,color:'#5E4300',background:'#FFF3CF',margin:[0,0,0,8]},
      tbl(['Chỉ tiêu','Giá trị'],[['Phí trong tuần',vnd(R.sysW)],['Lũy kế tháng đến hết tuần',vnd(R.sysC)],['Kế hoạch tham chiếu tháng (chờ xác nhận)',vnd(R.sysT)],['% so với kế hoạch tham chiếu (lũy kế)',R.sysP!=null?pct(R.sysP):'—'],['CTTV đạt kế hoạch (từ 100%)',R.nFull+' / '+R.nRated],['CTTV trên '+LVL_HI+'% / '+LVL_LO+'–'+LVL_HI+'% / dưới '+LVL_LO+'%',['ok','warn','bad'].map(l=>R.coRows.filter(x=>x.l===l).length).join(' / ')]],['*',160]),
      H('Theo cụm'),tbl(['Cụm','Công ty','Phí tuần','Lũy kế','Kế hoạch','% đạt KH'],R.clRows.map(r=>[clusterLabel(r.id),r.n,moneyShort(r.wv),moneyShort(r.cv),moneyShort(r.t),r.p!=null?pct(r.p):'—']),['*',40,70,70,70,55]),
      H('Theo công ty (xếp theo % đạt KH)'),tbl(['Công ty','Cụm','Phí tuần','Lũy kế','% đạt KH','Chênh cụm','Mức'],R.coRows.slice().sort((a,b)=>(b.p??-1)-(a.p??-1)).map(r=>[r.c.name,clusterLabel(r.c.cl),moneyShort(r.wv),moneyShort(r.cv),r.p!=null?pct(r.p):'—',r.d!=null?pts(r.d):'—',r.l?LVL[r.l].t:'']),['*',42,52,52,46,62,50]),
      H('Nhóm sản phẩm và kênh'),tbl(['Nhóm / kênh','Phí tuần','Lũy kế'],[...R.prodRows.map(r=>[r.name,moneyShort(r.wv),moneyShort(r.cv)]),...R.chRows.map(r=>['Kênh '+r.name,moneyShort(r.wv),moneyShort(r.cv)]),...(R.hidV?[['Kênh ẩn vẫn tính trong tổng','',moneyShort(R.hidV)]]:[])],['*',80,80]),
      H('Ưu tiên làm việc (code xếp)'),tbl(['#','Công ty','% đạt KH','Còn thiếu','Chênh cụm'],R.pri.map(p=>[p.rank,p.company,pct(p.rate),moneyShort(p.short),pts(p.gapPts)]),[16,'*',50,60,70]),
      R.acts.length?H('Việc đang mở (sổ việc cá nhân)'):null,R.acts.length?tbl(['Việc','Công ty','Trạng thái','Hạn'],R.acts.map(a=>[a.title,(M.coById.get(a.company_id)||{}).name||'',a.status,a.due_date?dateVNfull(a.due_date):'']),['*',100,70,60]):null,
      H('Dữ liệu còn thiếu'),{ul:R.missing.map(x=>({text:x.d.name+': '+x.st.t,fontSize:8})),margin:[0,0,0,8]},
      H('Ghi chú'),{ul:R.notes.map(n=>({text:n,fontSize:8,color:G}))}].filter(Boolean)};
  const blob=await new Promise((res,rej)=>{try{P.createPdf(doc).getBlob(b=>res(b));}catch(e){rej(e);}});
  return saveFile('Bao-cao-tuan-BIC-'+R.W.start_date+'_'+R.W.end_date+'.pdf',blob,'application/pdf');
}
function WeeklyModal({M,E,open,onClose,flt}){
  const [w,setW]=useState(M.weeks[M.weeks.length-1].week_id);const [busy,setBusy]=useState('');const [msg,setMsg]=useState('');const [wa,setWa]=useState(false);
  const R=open?buildWeekly(M,E,w,wa):null;const filt=flt&&(flt.cluster||flt.company||flt.product||flt.channel);
  async function go(kind){setBusy(kind);setMsg('');try{const r=kind==='x'?await exportXlsx(M,E,w,wa):await exportPdf(M,E,w,wa);setMsg(r&&r.msg||'Đã tạo tệp.');}catch(e){setMsg((e&&e.message)||'Không tạo được tệp.');}finally{setBusy('');}}
  return html`<${KModal} open=${open} onClose=${onClose} title="Xuất báo cáo tuần" id="h-wk-rep" footer=${html`<button type="button" class="btn" onClick=${onClose}>Đóng</button>`}>
    ${R?html`<div>
      <p class="repscope"><b>Phạm vi báo cáo: ${R.scope}.</b>${filt?' Trang đang có bộ lọc, nhưng báo cáo này chỉ hỗ trợ toàn hệ thống.':''}</p>
      <p class="repscope warn">${R.status}</p>
      <div class="field" style=${{maxWidth:'340px'}}><label for="wk-sel">Tuần (phân bổ tuần giả lập)</label><select id="wk-sel" value=${w} onChange=${e=>setW(Number(e.target.value))}>${M.weeks.map(x=>html`<option key=${x.week_id} value=${x.week_id}>${dateVN(x.start_date)}–${dateVN(x.end_date)}/${x.end_date.slice(0,4)}${x.is_partial?' (không đủ 7 ngày)':''}</option>`)}</select></div>
      <div class="planbox" style=${{marginTop:'14px'}}><div class="cell"><div class="lab">Phí trong tuần</div><div class="num">${money(R.sysW)}</div></div><div class="cell"><div class="lab">Lũy kế tháng · % so với KH tham chiếu · toàn hệ thống</div><div class="num">${money(R.sysC)} · ${pct(R.sysP)}</div></div></div>
      <p style=${{fontSize:'15px'}}>Tệp gồm: tổng quan, theo cụm, theo công ty, nhóm sản phẩm và kênh, ${R.pri.length} ưu tiên, dữ liệu còn thiếu${wa&&R.acts.length?', '+R.acts.length+' việc đang mở':''}. Mỗi tệp ghi phạm vi và trạng thái dữ liệu ở đầu.</p>
      <label class="repck"><input type="checkbox" checked=${wa} onChange=${e=>setWa(e.target.checked)} /> Kèm sổ việc cá nhân (${R.actsN} việc đang mở). Mặc định không kèm.</label>
      <div style=${{display:'flex',gap:'10px',flexWrap:'wrap'}}>
        <button type="button" class="btn primary" disabled=${!!busy} onClick=${()=>go('x')}>${I.dl}<span>${busy==='x'?'Đang tạo…':'Tải Excel (.xlsx)'}</span></button>
        <button type="button" class="btn primary" disabled=${!!busy} onClick=${()=>go('p')}>${I.dl}<span>${busy==='p'?'Đang tạo…':'Tải PDF'}</span></button></div>
      ${msg?html`<p class="okbox" role="status">${msg}</p>`:null}
      <${Missing} ids=${['report_tpl','plan_split','history']} style=${{marginTop:'14px'}}>Báo cáo đang theo mẫu tạm của bản demo. Khi BIC gửi mẫu Excel, PDF đang dùng, tệp xuất sẽ theo đúng cột. Chưa có KH tuần theo phân khai và ngày ghi nhận thật.<//>
    </div>`:null}
  <//>`;
}
