/* ---------- Bản 19: khung dashboard theo ảnh mẫu của BIC (thanh bên, thẻ có thanh tiêu đề, nền màu) ---------- */
const dsvg=(d,extra)=>html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${extra||null}<path d=${d}/></svg>`;
const DI={
  home:dsvg('M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6'),
  hex:dsvg('M12 3l7 4v8l-7 4-7-4V7zM12 9v4'),
  building:dsvg('M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M2 21h20M8 7h4M8 11h4M8 15h4'),
  box:dsvg('M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8'),
  star:dsvg('M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1-5.5-3-5.5 3 1-6.1L3 9.5l6.3-.9z'),
  coins:dsvg('M15.5 10.5a6 6 0 1 1-5 5',html`<circle cx="9" cy="9" r="6"/>`),
  target:dsvg('M12 12h.01',html`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>`),
  bars:dsvg('M5 20V11M12 20V4M19 20v-7M2 20h20'),
  shield:dsvg('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4'),
  trophy:dsvg('M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8'),
  trend:dsvg('M3 17l6-6 4 4 8-8M15 7h6v6'),
  spark:dsvg('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z'),
  share:dsvg('M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8',html`<circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/>`),
  list:dsvg('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'),
};
function Card({title,icon,right,children,cls,id}){
  return html`<section class=${'card '+(cls||'')} aria-labelledby=${id}><header class="card-h"><span class="ci" aria-hidden="true">${icon}</span><h2 id=${id}>${title}</h2>${right?html`<div class="card-r">${right}</div>`:null}</header><div class="card-b">${children}</div></section>`;
}
function Kpi({icon,label,children,off}){
  return html`<div class=${'kpi2'+(off?' off':'')}><span class="kic" aria-hidden="true">${icon}</span><div class="kb"><p class="kl">${label}</p>${children}</div></div>`;
}
/* Vành khuyên cơ cấu: mỗi cung là một nhóm, bấm để lọc */
function Donut({items,total,unit}){
  const R=62,C=2*Math.PI*R;const pos=items.filter(x=>x.v>0);const sum=pos.reduce((a,x)=>a+x.v,0);let acc=0;
  return html`<div class="donut"><svg viewBox="0 0 170 170" role="img" aria-label=${'Cơ cấu: '+pos.map(x=>x.label+' '+x.pctText).join(', ')}>
    <circle cx="85" cy="85" r=${R} fill="none" stroke="var(--line-2)" stroke-width="24"/>
    ${pos.map(x=>{const len=x.v/sum*C;const el=html`<circle key=${x.key} class=${'arc'+(x.muted?' muted':'')} cx="85" cy="85" r=${R} fill="none" stroke=${x.color} stroke-width="24" stroke-dasharray=${Math.max(0,len-1.5)+' '+(C-len+1.5)} stroke-dashoffset=${-acc} transform="rotate(-90 85 85)" onClick=${x.onClick}><title>${x.label+': '+x.valueText+' ('+x.pctText+')'}</title></circle>`;acc+=len;return el;})}
    <text x="85" y="82" text-anchor="middle" class="dv">${total}</text><text x="85" y="101" text-anchor="middle" class="du">${unit}</text></svg>
    <ul class="dleg">${items.map(x=>html`<li key=${x.key}><button type="button" class=${(x.sel?'sel':'')+(x.muted?' muted':'')} onClick=${x.onClick} aria-label=${x.aria}><i style=${{background:x.color}}></i><span class="n">${x.label}</span><b>${x.valueText||'—'}</b><span class="p">${x.pctText}</span></button></li>`)}</ul></div>`;
}
function ScopeTable({rows,total,nameHead,filtered}){
  const mx=Math.max(...rows.map(r=>r.p||0),PLAN_FULL);
  return html`<div class="tw2"><table class="t2 sc"><thead><tr><th>${nameHead}</th><th class="n">Phí tháng</th><th class="n">Kế hoạch tháng</th><th class="n">${filtered?'Phần lọc ÷ KH tháng':'% đạt KH tháng'}</th></tr></thead>
    <tbody>${rows.map(r=>{const l=filtered?null:lvlOf(r.p);return html`<tr key=${r.key} class=${'go'+(r.sel?' sel':'')} onClick=${r.onClick} tabIndex="0" onKeyDown=${e=>{if(e.key==='Enter'){e.preventDefault();r.onClick();}}} aria-label=${r.aria}>
      <td><span class=${'dot '+(l||'none')} aria-hidden="true"></span>${r.label}</td><td class="n">${r.p!=null?moneyShort(r.a):'—'}</td><td class="n">${r.b?moneyShort(r.b):'—'}</td>
      <td class="n"><span class="pb" aria-hidden="true"><i class=${l||'none'} style=${{width:Math.min(100,(r.p||0)/mx*100)+'%'}}></i></span><b class=${'num '+(l||'')}>${r.p!=null?pct(r.p):'—'}</b></td></tr>`;})}</tbody>
    ${total?html`<tfoot><tr><td>${total.label}</td><td class="n">${moneyShort(total.a)}</td><td class="n">${moneyShort(total.b)}</td><td class="n"><b class=${'num '+(filtered?'':lvlOf(total.p)||'')}>${total.p!=null?pct(total.p):'—'}</b></td></tr></tfoot>`:null}</table></div>`;
}
function HBars({items,empty}){
  if(!items.length)return html`<p class="empty">${empty||'Chưa có dòng phù hợp.'}</p>`;
  const mx=Math.max(...items.map(x=>Math.abs(x.v)),1);
  return html`<ul class="hb">${items.map(x=>html`<li key=${x.key}><button type="button" disabled=${!!x.hid} class=${(x.sel?'sel':'')+(x.muted?' muted':'')+(x.hid?' hid':'')} onClick=${x.onClick} aria-label=${x.aria}>
    <span class="n">${x.label}</span><span class="t"><i style=${{width:Math.max(1.5,Math.abs(x.v)/mx*100)+'%',background:x.color||'var(--hd2)'}}></i></span><b>${x.valueText}</b><span class="p">${x.pctText||''}</span></button></li>`)}</ul>`;
}
function RankList({title,rows,onOpen,tone}){
  return html`<div class=${'rank '+(tone||'')}><h3>${title}</h3><table class="t2"><thead><tr><th>#</th><th>CTTV</th><th>Cụm</th><th class="n">% đạt KH</th></tr></thead>
    <tbody>${rows.map((r,i)=>html`<tr key=${r.c.id} class="go" onClick=${()=>onOpen(r.c.id)} tabIndex="0" onKeyDown=${e=>{if(e.key==='Enter'){e.preventDefault();onOpen(r.c.id);}}} aria-label=${r.c.name+', '+pct(r.p)+'. Mở chi tiết.'}>
      <td class="ix">${r.rank}</td><td>${r.c.name.replace(/^BIC /,'')}</td><td class="mut">${clusterLabel(r.c.cl).replace('Cụm ','')}</td><td class="n"><b class=${'num '+(r.l||'')}>${pct(r.p)}</b></td></tr>`)}</tbody></table></div>`;
}
function WeekCols({M,pred}){
  const m=sumBy(M,pred,f=>f.w);const rows=M.weeks.map(w=>({w,v:m.has(w.week_id)?m.get(w.week_id).v:0}));const mx=Math.max(...rows.map(r=>Math.abs(r.v)),1);
  return html`<div><div class="wc" role="img" aria-label=${'Phí theo tuần: '+rows.map(r=>dateVN(r.w.start_date)+' '+moneyShort(r.v)).join('; ')}>${rows.map(r=>html`<div key=${r.w.week_id} class="wcol"><span class="v">${tyNum(r.v)}</span><span class="b"><i class=${(r.w.is_partial?'part':'')+(r.v<0?' neg':'')} style=${{height:Math.max(2,Math.abs(r.v)/mx*100)+'%'}}></i></span><span class="l">${dateVN(r.w.start_date)}</span></div>`)}</div>
    <p class="cap">Tỷ đồng, theo ngày đầu tuần. Ngày theo tuần là giả lập; cột nhạt là tuần không đủ 7 ngày.</p>
    <p class="cap"><button type="button" class="linkish" onClick=${()=>openData('history')}>Xu hướng D1, W1, M1 và 3 năm: cần doanh thu theo ngày thật</button></p></div>`;
}
function AskCard({onAsk,onTab,coName}){
  const [t,setT]=useState('');const lk=useLocked('ai_chat');
  const go=q=>{q=String(q||'').trim();if(q){onAsk(q);setT('');}};
  return html`<${Card} id="h-ask" title="Trợ lý điều hành" icon=${DI.spark} cls="ask">
    <p class="hello">Anh cần phân tích gì hôm nay?</p>
    <div class="qa">
      <button type="button" onClick=${()=>onTab('pri')}><span class="qi">${DI.list}</span>Công ty ưu tiên hôm nay</button>
      <button type="button" disabled=${lk} onClick=${()=>go('Cụm nào đang thấp nhất theo % đạt kế hoạch tháng và công ty nào kéo cụm đó xuống?')}><span class="qi">${DI.bars}</span>Cụm nào cần xem trước?</button>
      <button type="button" disabled=${lk} onClick=${()=>go('Trong cụm của '+coName+', các đơn vị xếp theo % so với kế hoạch thế nào, và '+coName+' chênh với cả cụm ở sản phẩm hay kênh nào?')}><span class="qi">${DI.trophy}</span>Xếp hạng trong cụm</button>
    </div>
    ${lk?html`<${LockNote} what="Hỏi đáp và phân tích bằng trợ lý AI" />`:null}
    <form class="askbox" onSubmit=${e=>{e.preventDefault();go(t);}}><label class="sr" for="ask-in">Đặt câu hỏi cho trợ lý</label>
      <input id="ask-in" type="text" disabled=${lk} value=${t} onInput=${e=>setT(e.target.value)} placeholder="Đặt câu hỏi cho trợ lý…" autocomplete="off"/>
      <button type="submit" class="send" aria-label="Gửi câu hỏi" disabled=${!t.trim()}>${I.up}</button></form>
  <//>`;
}

/* ---------- Bản 21: chuyển động ---------- */
const REDUCED=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}})();
// Số chạy mượt từ giá trị cũ sang giá trị mới khi đổi bộ lọc (không chạy lúc mở trang).
function useTween(v,ms){
  const [d,setD]=useState(v);const cur=useRef(v);
  useEffect(()=>{if(v==null||cur.current==null||REDUCED||cur.current===v){cur.current=v;setD(v);return;}
    const a=cur.current,t0=performance.now(),T=ms||480;let raf;
    const step=t=>{const k=Math.min(1,(t-t0)/T);const x=a+(v-a)*(1-Math.pow(1-k,3));cur.current=x;setD(x);if(k<1)raf=requestAnimationFrame(step);else{cur.current=v;setD(v);}};
    raf=requestAnimationFrame(step);return()=>cancelAnimationFrame(raf);},[v]);
  return d;
}
// Vệt chọn trượt theo mục đang chọn: đo vị trí phần tử khớp `sel` trong khung gắn ref.
function useSlide(sel,deps){
  const ref=useRef(null);const [s,setS]=useState(null);
  useEffect(()=>{const n=ref.current;if(!n)return;
    const m=()=>{const el=n.querySelector(sel);const v=el&&el.offsetWidth?{x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}:null;
      setS(p=>(p&&v&&p.x===v.x&&p.y===v.y&&p.w===v.w&&p.h===v.h)||(!p&&!v)?p:v);};
    m();window.addEventListener('resize',m);let ro;if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(m);ro.observe(n);}
    try{document.fonts&&document.fonts.ready&&document.fonts.ready.then(m);}catch(e){}
    return()=>{window.removeEventListener('resize',m);ro&&ro.disconnect();};},deps);
  return [ref,s];
}
const slideStyle=s=>s?{transform:'translate('+s.x+'px,'+s.y+'px)',width:s.w+'px',height:s.h+'px',opacity:1}:{opacity:0};

/* ---------- Bản 25: khoá tạm một số tính năng với người xem không phải chủ trang ----------
   Đổi true/false ở LOCK để khoá hoặc mở từng phần. Chủ trang luôn dùng được đủ; mục "Xem thử như người được chia sẻ" ở tab Dữ liệu cho chủ trang xem trạng thái khoá. */
const LOCK={ai_brief:false,ai_inv:false,ai_chat:false,recs:false};
const OWNER_NAME='Trần Ngọc Khôi Nguyên';
const Gate={owner:null,as:false,subs:new Set(),ping(){this.subs.forEach(f=>f());}};
(async()=>{if(window.KN_WEB){try{Gate.owner=!!(await window.KN_WEB.ready).owner;}catch(e){Gate.owner=false;}Gate.ping();return;}try{const u=window.claude&&window.claude.use?await window.claude.use('user'):null;Gate.owner=u?!!(await u.isOwner()):false;}catch(e){Gate.owner=false;}Gate.ping();})();
function useGate(){const [,f]=useState(0);useEffect(()=>{const g=()=>f(x=>x+1);Gate.subs.add(g);return()=>Gate.subs.delete(g);},[]);return Gate;}
function useLocked(k){const G=useGate();return !!LOCK[k]&&(G.owner!==true||G.as);}
function LockNote(){return null;}   // bản 28: bỏ hẳn thông báo khoá


/* ================= Bản 31: nhãn trạng thái dữ liệu, chế độ dữ liệu, biểu đồ đầu trang ================= */
function SrcTag({on}){return html`<span class=${'srct'+(on?' on':'')} title="Số có nguồn: tổng hợp từ tệp BIC bàn giao theo quy ước demo, chưa phải số hạch toán chính thức.">Có nguồn</span>`;}
function IllTag(){return html`<span class="syn ill" title="Kế hoạch chi tiết theo nghiệp vụ và kênh là phân bổ mô phỏng từ kế hoạch tham chiếu của từng CTTV, không phải kế hoạch BIC giao.">KH phân bổ mô phỏng</span>`;}
function ModeBar({M,mode,setMode}){
  const P=periodLabel(M.period),sim=mode==='sim'&&!!M.syn;
  return html`<div class=${'modebar'+(sim?' sim':'')} role="group" aria-label="Chế độ dữ liệu">
    <div class="mb-seg"><button type="button" aria-pressed=${sim?'true':'false'} disabled=${!M.syn} onClick=${()=>setMode('sim')}><i class="dotc sim" aria-hidden="true"></i>Đủ màn hình · có dữ liệu mô phỏng</button>
      <button type="button" aria-pressed=${!sim?'true':'false'} onClick=${()=>setMode('src')}><i class="dotc src" aria-hidden="true"></i>Chỉ số có nguồn · ${P}</button></div>
    <p class="mb-t">${sim?html`<b>Kỳ chốt ${P.toLowerCase()} có nguồn.</b> Khối gắn nhãn <span class="syn on">Mô phỏng</span> là dữ liệu vận hành mô phỏng, không phải kết quả của đơn vị.`
      :html`Chỉ hiện phí tạm tính ${P.toLowerCase()} và kế hoạch tham chiếu của CTTV. Ngày ghi nhận, các tháng khác, cùng kỳ chưa có trong tệp nguồn nên để trống.`}</p></div>`;
}
/* Cột % so với kế hoạch theo cụm hoặc theo CTTV, có vạch 100% */
function RateCols({items,note}){
  const [hot,setHot]=useState(null);const its=items.filter(i=>i.v!=null);
  if(!its.length)return html`<p class="empty">Chưa có dòng đủ phí và kế hoạch trong phạm vi này.</p>`;
  const W=780,H=226,L=42,R=10,T=20,B=34,n=its.length,bw=(W-L-R)/n;
  const mx=Math.max(PLAN_FULL*1.12,...its.map(i=>i.v))*1.1,y=v=>H-B-(Math.max(0,v)/mx)*(H-T-B);
  const ticks=[0,50,100,150,200,300].filter(t=>t<=mx);const cur=hot!=null?its.find(i=>i.key===hot):null;
  return html`<div class="rcols"><svg viewBox=${'0 0 '+W+' '+H} role="group" aria-label="Biểu đồ cột phần trăm so với kế hoạch, vạch ngang là 100%">
    ${ticks.map(t=>html`<g key=${t}><line class=${t===100?'goal':'grid'} x1=${L} x2=${W-R} y1=${y(t)} y2=${y(t)}/><text class="ax" x=${L-6} y=${y(t)+4} text-anchor="end">${t}%</text></g>`)}
    ${its.map((it,i)=>{const x=L+i*bw,g=Math.max(bw*0.2,(bw-64)/2),l=lvlOf(it.v)||'none',ev={onMouseEnter:()=>setHot(it.key),onMouseLeave:()=>setHot(null),onFocus:()=>setHot(it.key),onBlur:()=>setHot(null)};
      return html`<g key=${it.key} class=${'rc '+l+(it.sel?' sel':'')+(it.muted?' muted':'')} role=${it.onClick?'button':'img'} tabIndex=${it.onClick?'0':null} aria-label=${it.aria} onClick=${it.onClick} onKeyDown=${e=>{if(it.onClick&&(e.key==='Enter'||e.key===' ')){e.preventDefault();it.onClick();}}} ...${ev}>
        <rect class="hitc" x=${x} y=${T-14} width=${bw} height=${H-T+14}/>
        <rect class="col" x=${x+g} y=${y(it.v)} width=${bw-2*g} height=${Math.max(1,y(0)-y(it.v))} rx="3"/>
        <text class="v" x=${x+bw/2} y=${y(it.v)-5} text-anchor="middle">${pct(it.v)}</text>
        <text class="nm" x=${x+bw/2} y=${H-B+15} text-anchor="middle">${String(it.label).replace(/^Cụm /,'')}</text>
        <text class=${'st '+(it.v>=PLAN_FULL?'ok':'no')} x=${x+bw/2} y=${H-B+29} text-anchor="middle">${it.v>=PLAN_FULL?'đạt':'chưa đạt'}</text></g>`;})}
    <text class="gl" x=${W-R} y=${y(100)-5} text-anchor="end">100% kế hoạch</text>
  </svg><p class="rc-read" aria-live="polite">${cur?cur.readout:note}</p></div>`;
}
function LowList({M,rk,ct,onOpen,pw}){
  if(!rk.length)return html`<p class="empty">Chưa có CTTV đủ phí và kế hoạch trong phạm vi này.</p>`;
  const pm=ct.plan||M.target,gapOf=r=>(pm.get(r.c.id)||0)-ct.get(r.c.id).v;
  const under=rk.filter(r=>r.p<PLAN_FULL);const tot=under.reduce((a,r)=>a+Math.max(0,gapOf(r)),0);const low=[...under].sort((a,b)=>a.p-b.p).slice(0,5);
  if(!under.length)return html`<p class="lowsum"><b>${rk.length}/${rk.length}</b> CTTV trong phạm vi đã đạt ${pw}.</p>`;
  return html`<div class="lowl"><p class="lowsum"><b>${under.length}/${rk.length}</b> CTTV chưa đạt 100%, cộng thiếu <b>${moneyShort(tot)}</b> so với ${pw}.</p>
    <ol>${low.map(r=>html`<li key=${r.c.id}><button type="button" onClick=${()=>onOpen(r.c.id)} aria-label=${r.c.name+': '+pct(r.p)+', thiếu '+money(gapOf(r))+'. Mở chi tiết.'}><span class="nm">${r.c.name.replace(/^BIC /,'')}<small>${clusterLabel(r.c.cl)}</small></span><b class=${'num '+(r.l||'')}>${pct(r.p)}</b><span class="gp">thiếu ${moneyShort(gapOf(r))}</span></button></li>`)}</ol>
    <p class="cap">${low.length} CTTV có tỷ lệ thấp nhất trong kỳ chốt. Bấm để mở chi tiết.</p></div>`;
}
function SimCta({M,onSim}){const mo=moNum(M);
  return html`<section class="simcta d12" aria-label="Dữ liệu vận hành mô phỏng"><span class="ic" aria-hidden="true">${DI.trend}</span>
    <div><p class="t">Xu hướng theo ngày, tuần, tháng, dự báo, tái tục và bồi thường đang ẩn</p>
    <p>Tệp nguồn của BIC mới có phí tháng ${mo} ở cấp tháng. Các màn hình còn lại chạy trên dữ liệu vận hành mô phỏng và chỉ hiện ở chế độ đủ màn hình.</p></div>
    <button type="button" class="btn primary" onClick=${onSim}>Mở đủ màn hình${I.chev}</button></section>`;
}
/* Bồi thường và tái tục theo đoàn hệ: bảng theo CTTV × nghiệp vụ, không theo kênh, không xếp hạng */
function OpsTables({M,coOk,scopeName,flt}){
  const ops=M.ops;const [per,setPer]=useState(M.period);if(!ops||!M.syn)return null;
  const ord=M.products.map(p=>p.id),srt=a=>(a||[]).filter(r=>!flt||!flt.product||r.k===flt.product).sort((x,y)=>ord.indexOf(x.k)-ord.indexOf(y.k));
  const cl=srt(ops.claims(per,coOk)),co=srt(ops.cohorts(per,coOk));const nd=html`<span class="mut">Chưa đủ dữ liệu</span>`;
  const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0);const cE=sum(cl,'earned'),cI=sum(cl,'inc'),oE=sum(co,'el'),oO=sum(co,'on'),oL=sum(co,'late');
  return html`<${Card} id="h-ops" cls="d12" icon=${DI.shield} title=${'Bồi thường và tái tục theo đoàn hệ · '+scopeName}
    right=${html`<${SynTag} on=${true} /><select class="persel" aria-label="Kỳ" value=${per} onChange=${e=>setPer(e.target.value)}>${[...ops.dataMonths].reverse().map(m=>html`<option key=${m} value=${m}>${perLabel(m)}</option>`)}</select>`}>
    <div class="ops2"><div><h3 class="h3s">Bồi thường phát sinh ${perLabel(per).toLowerCase()}<small> = đã trả + dự phòng cuối kỳ − dự phòng đầu kỳ; tỷ lệ = phát sinh ÷ phí được hưởng</small></h3>
      <div class="tw2"><table class="t2 wide"><thead><tr><th>Nghiệp vụ</th><th class="n">Phí được hưởng</th><th class="n">Đã trả</th><th class="n">Thay đổi dự phòng</th><th class="n">Phát sinh</th><th class="n">Tỷ lệ phát sinh</th></tr></thead>
        <tbody>${cl.length?cl.map(r=>html`<tr key=${r.k}><td>${M.prodName[r.k]||r.k}</td><td class="n">${money(r.earned)}</td><td class="n">${money(r.paid)}</td><td class="n">${(r.rc-r.ro>0?'+':'')+money(r.rc-r.ro)}</td><td class="n">${money(r.inc)}</td><td class="n">${r.ratio!=null?html`<b>${pct(r.ratio)}</b>`:nd}</td></tr>`):html`<tr><td colspan="6" class="mut">Không có dòng trong phạm vi này.</td></tr>`}</tbody>
        ${cl.length>1?html`<tfoot><tr><td>${scopeName}</td><td class="n">${money(cE)}</td><td class="n">${money(sum(cl,'paid'))}</td><td class="n">${money(sum(cl,'rc')-sum(cl,'ro'))}</td><td class="n">${money(cI)}</td><td class="n">${cE>0?html`<b>${pct(cI/cE*100)}</b>`:nd}</td></tr></tfoot>`:null}</table></div>
      ${cl.some(r=>r.ratio!=null&&r.ratio>100&&r.rc-r.ro>r.paid)?html`<p class="fine3">Có nghiệp vụ vượt 100% chủ yếu do tăng dự phòng trong kỳ: cần rà hồ sơ đang mở với đầu mối bồi thường, và tính lại tỷ lệ tháng sau từ số phát sinh tháng sau.</p>`:null}
      ${cl.some(r=>r.ratio==null)?html`<p class="fine3">Dòng "Chưa đủ dữ liệu": phí được hưởng bằng 0 nên không tính tỷ lệ.</p>`:null}</div>
    <div><h3 class="h3s">Tái tục của nhóm đến hạn ${perLabel(per).toLowerCase()}<small> tỷ lệ đúng hạn = đúng hạn ÷ đến hạn</small></h3>
      <div class="tw2"><table class="t2 wide"><thead><tr><th>Nghiệp vụ</th><th class="n">Đến hạn</th><th class="n">Đúng hạn</th><th class="n">Muộn</th><th class="n">Đang xử lý</th><th class="n">Mất</th><th class="n">Tỷ lệ đúng hạn</th><th class="n">Giữ được</th></tr></thead>
        <tbody>${co.length?co.map(r=>html`<tr key=${r.k}><td>${M.prodName[r.k]||r.k}${r.done?null:html` <span class="mut">· đang trong kỳ đánh giá</span>`}</td><td class="n">${nf(0,0).format(r.el)}</td><td class="n">${nf(0,0).format(r.on)}</td><td class="n">${nf(0,0).format(r.late)}</td><td class="n">${nf(0,0).format(r.pend)}</td><td class="n">${nf(0,0).format(r.lost)}</td><td class="n">${r.rate!=null?html`<b>${pct(r.rate)}</b>`:nd}</td><td class="n">${r.kept!=null?pct(r.kept):nd}</td></tr>`):html`<tr><td colspan="8" class="mut">Không có đoàn hệ trong phạm vi này.</td></tr>`}</tbody>
        ${co.length>1?html`<tfoot><tr><td>${scopeName}</td><td class="n">${nf(0,0).format(oE)}</td><td class="n">${nf(0,0).format(oO)}</td><td class="n">${nf(0,0).format(oL)}</td><td class="n">${nf(0,0).format(sum(co,'pend'))}</td><td class="n">${nf(0,0).format(sum(co,'lost'))}</td><td class="n">${oE>0?html`<b>${pct(oO/oE*100)}</b>`:nd}</td><td class="n">${oE>0?pct((oO+oL)/oE*100):nd}</td></tr></tfoot>`:null}</table></div>
      <p class="fine3">Giữ được = (đúng hạn + muộn) ÷ đến hạn, đánh giá sau khi quan sát hết tháng kế tiếp. Số là số hợp đồng trong đoàn hệ mô phỏng.</p></div></div>
    <p class="cap"><b>Phạm vi: ${scopeName} × nghiệp vụ.</b> Khối này không chia theo kênh${flt&&flt.channel?' nên bộ lọc kênh '+flt.channel+' không áp dụng':''}. Toàn bộ là dữ liệu mô phỏng; bồi thường gộp trước tái bảo hiểm, chưa tính IBNR. Trang không xếp hạng hay gắn nhãn đơn vị theo các số này; KPI chính thức chờ BIC đối soát.</p><//>`;
}

/* ---------- Bản 33: ghi chú và ô mở khóa trợ lý AI theo tài khoản ---------- */
function AiGateNote({cls}){
  const [g,setG]=useState(AIgate.status());
  useEffect(()=>{const un=AIgate.sub(setG);AIgate.check().then(()=>setG(AIgate.status()));return un;},[]);
  const base='Số liệu, biểu đồ và nhận định tự động trên trang do code tính, không phụ thuộc AI.';
  if(g.state==='locked')return html`<p class=${'aigate '+(cls||'')}><b>Trợ lý AI chỉ mở cho tài khoản được cấp quyền.</b> ${g.why==='other'?'Tài khoản Claude đang đăng nhập không nằm trong danh sách.':'claude.ai chưa xác nhận tài khoản đang xem là tài khoản được cấp quyền.'} Anh/chị vẫn xem được toàn bộ dashboard. ${base}</p>`;
  if(g.state==='checking')return html`<p class=${'aigate '+(cls||'')}>Đang kiểm tra quyền dùng trợ lý AI…</p>`;
  if(window.KN_WEB)return html`<p class=${cls||''}>Trợ lý AI không có trong bản web này; nó chỉ chạy ở bản trên claude.ai. ${base}</p>`;
  return html`<p class=${cls||''}>${g.state==='ok'?'Tài khoản này được cấp quyền, nhưng trợ lý AI chỉ chạy khi trang được mở trong claude.ai bằng một tài khoản Claude. ':'Trợ lý AI chỉ chạy khi trang được mở trong claude.ai bằng tài khoản được cấp quyền. '}${base}</p>`;
}
