/* ================= Bản 35 · Hai chiều điều hành (góp ý anh Tuấn, 06/12/2026) =================
   Chiều 1 · Tốc độ: lũy kế so với nhịp kế hoạch; công ty, nghiệp vụ, kênh nào đang kéo.
   Chiều 2 · Tăng trưởng: so cùng kỳ năm trước và tháng trước; ai tăng, ai giảm.
   Trang chính chỉ có biểu đồ, nhãn và con số. Cách tính nằm trong "Phân tích sâu".
   Ngưỡng tốc độ (dự báo hết tháng ÷ kế hoạch tháng): dưới 100% kém, 100% đến dưới PACE_HI đủ, từ PACE_HI vượt. */
const PACE_HI=105;
const paceState=r=>r==null?null:r>=PACE_HI?'up':r>=100?'ok':'bad';
const PACE_T={up:'Vượt tốc độ',ok:'Đủ tốc độ',bad:'Kém tốc độ'};
const gPct=p=>p==null||!isFinite(p)?'—':(p>0?'+':p<0?MINUS:'')+nf(1,1).format(Math.abs(p))+'%';
const KHW=()=>PLAN_REF?'mốc tạm':'kế hoạch';
const gM=v=>Math.abs(v)<1e6?'0':signM(v);
const coLabel=(M,k)=>M.coById.get(k).name.replace(/^BIC /,'');

/* Gom phí lũy kế và kế hoạch theo công ty, nghiệp vụ, kênh tại ngày D. Dự báo = lũy kế × ngày làm việc cả tháng ÷ ngày đã qua. */
function paceRows(M,pred,D){
  const S=M.syn,N=S.wdN,el=S.wdTo(D),ok=el>=N||el>=(S.minWD||5);
  const g={co:new Map(),nv:new Map(),ch:new Map()};let mtd=0,P=0;
  for(const c of S.cells){if(!pred(c))continue;const m=c.dd?sumTo(c.dd,D):0;mtd+=m;P+=c.plan||0;
    for(const [d,k] of [['co',c.co],['nv',c.p],['ch',c.ch]]){let o=g[d].get(k);if(!o){o={k,mtd:0,P:0};g[d].set(k,o);}o.mtd+=m;o.P+=c.plan||0;}}
  const fin=o=>{o.fc=el?o.mtd*N/el:0;o.gap=o.fc-o.P;o.r=o.P>0?o.fc/o.P*100:null;return o;};
  const list=d=>[...g[d].values()].map(fin).filter(o=>o.P>0&&!(d==='ch'&&HIDE_CH.has(o.k)));
  return {ok,el,N,rem:N-el,sys:fin({mtd,P}),co:list('co'),nv:list('nv'),ch:list('ch')};
}

/* Phí của tháng mi (chỉ số tháng trong lịch vận hành) so với cùng kỳ năm trước và tháng liền trước, theo công ty, nghiệp vụ, kênh. */
function growthMonths(M){const O=M.ops,S=M.syn;if(!O)return [];const cur=O.mIdx.get(S.period);
  const partial=S.asOfDefault<S.nDays;const out=[];for(let i=cur-(partial?1:0);i>=Math.max(0,cur-24);i--)out.push(i);return out;}
function growthRows(M,pred,mi){
  const O=M.ops,mo=O.months[mi],Y=+mo.slice(0,4),Mo=+mo.slice(5,7),iL=mi-12,iP=mi-1,pM=Mo===1?12:Mo-1,pY=Mo===1?Y-1:Y;
  const g={co:new Map(),nv:new Map(),ch:new Map()};const T={cur:0,ly:0,pm:0,ytd:0,ytdLy:0};
  for(const c of O.cells){if(!pred(c))continue;const h=O.hist.get(c.k);const at=i=>h&&i>=0&&!isNaN(h[i])?h[i]:0;
    const a=at(mi),l=at(iL),p=at(iP);if(!a&&!l&&!p)continue;T.cur+=a;T.ly+=l;T.pm+=p;
    for(let m=0;m<Mo;m++){T.ytd+=at(mi-m);T.ytdLy+=at(iL-m);}
    for(const [d,k] of [['co',c.co],['nv',c.p],['ch',c.ch]]){let o=g[d].get(k);if(!o){o={k,cur:0,ly:0,pm:0};g[d].set(k,o);}o.cur+=a;o.ly+=l;o.pm+=p;}}
  const list=d=>[...g[d].values()].filter(o=>!(d==='ch'&&HIDE_CH.has(o.k)));
  return {T,Mo,Y,co:list('co'),nv:list('nv'),ch:list('ch'),mNow:Mo+'/'+Y,mLy:Mo+'/'+(Y-1),mPm:pM+'/'+pY,per:mo};
}

/* Thanh lệch hai phía quanh trục 0: âm màu đỏ, dương màu xanh. */
function DivBars({rows,fmt,sep}){
  if(!rows.length)return html`<p class="xdv-e">Không có dòng phù hợp.</p>`;
  const mx=Math.max(...rows.map(r=>Math.abs(r.v)),1);
  return html`<ul class="xdv">${rows.map((r,i)=>html`<li key=${r.k} class=${sep&&i===sep?'gap':''}>
    <button type="button" class=${'xdv-r'+(r.sel?' sel':'')} onClick=${r.onClick} disabled=${!r.onClick} title=${r.tip||''} aria-label=${r.aria||r.label}>
      <span class="nm">${r.label}</span>
      <span class="tk" aria-hidden="true"><i class=${r.v<0?'neg':'pos'} style=${{width:Math.max(1.5,Math.abs(r.v)/mx*50)+'%'}}></i></span>
      <b class=${'num '+(r.v<0?'bad':r.v>0?'ok':'')}>${fmt(r.v)}</b></button></li>`)}</ul>`;
}
/* Lấy k dòng thấp nhất và j dòng cao nhất, giữ thứ tự từ thấp lên cao. */
function pickEnds(rows,k,j){const s=[...rows].sort((a,b)=>a.v-b.v);if(s.length<=k+j)return {rows:s,sep:0};
  const lo=s.slice(0,k),hi=s.slice(-j);return {rows:[...lo,...hi],sep:k};}

function DeepBtn({on,set,id,label,hint}){
  return html`<span class="deepbw"><button type="button" class=${'deepb'+(on?' on':'')} aria-expanded=${on?'true':'false'} aria-controls=${id} onClick=${()=>set(!on)}>
    <span>${on?'Thu gọn phân tích':(label||'Phân tích sâu')}</span>${I.chev}</button>${hint&&!on?html`<small class="deep-hint">${hint}</small>`:null}</span>`;
}

/* ---------- Chiều 1 · Tốc độ ---------- */
function PaceBoard({M,flt,setFlt,D,setD,onOpen,inScope,scopeName}){
  const S=M.syn,n=S.nDays;const [view,setView]=useState('day');const [deep,setDeep]=useState(false);const [who,setWho]=useState(false);const [curY,setCurY]=useState({});   // cột có line theo ngày, tuần, tháng (theo yêu cầu anh Tuấn); không dùng đường lũy kế
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  // Số thật: r = phần DTPS (màu đậm), phần còn lại là 005 (màu nhạt). Bản demo: r = tái tục.
  const ser=useMemo(()=>{const a=new Float64Array(n+1),r=new Float64Array(n+1);let t5=0;
    for(const c of S.cells){if(!c.dd||!pred(c))continue;for(let d=1;d<=n;d++){a[d]+=c.dd[d];if(REAL)r[d]+=c.dd[d]-(c.dd5?c.dd5[d]:0);else if(c.ddR)r[d]+=c.ddR[d];}t5+=c.a5||0;}return {a,r,t5};},[S,pred]);
  const R=useMemo(()=>paceRows(M,pred,D),[M,pred,D]);
  const P=R.sys.P,pace=paceOf(M,ser.a,P,D),ended=D>=n,hasP=P>0;
  const ratio=hasP&&(pace.ok||ended)?(ended?pace.mtd/P*100:pace.pctFc):null;const st=paceState(ratio);
  const gap=ended?pace.mtd-P:pace.fc-P,dD=dLab(M,D);
  const rowsOf=(d,list)=>list.map(o=>({k:o.k,v:o.gap,
    label:d==='co'?coLabel(M,o.k):d==='nv'?(M.prodName[o.k]||o.k):o.k,
    sel:d==='nv'?flt.product===o.k:d==='ch'?flt.channel===o.k:false,
    onClick:d==='co'?()=>onOpen(o.k):d==='nv'?()=>setFlt({...flt,product:flt.product===o.k?'':o.k}):()=>setFlt({...flt,channel:flt.channel===o.k?'':o.k}),
    tip:(ended?'Phí cả tháng ':'Dự báo hết tháng ')+mS(o.fc)+' · '+KHW()+' '+mS(o.P)+(o.r!=null?' · '+pct(o.r,0):''),
    aria:(d==='co'?coLabel(M,o.k):d==='nv'?(M.prodName[o.k]||o.k):'Kênh '+o.k)+': '+(o.gap<0?'thiếu ':'vượt ')+money(Math.abs(o.gap))+' so với '+KHW()+' tháng'}));
  const co=pickEnds(rowsOf('co',R.co),5,3),nv=rowsOf('nv',R.nv).sort((a,b)=>a.v-b.v),ch=rowsOf('ch',R.ch).sort((a,b)=>a.v-b.v);
  const nBehind=R.co.filter(o=>o.gap<0).length;
  // Theo tuần, theo tháng: dùng lại khung năm của thẻ Xu hướng
  const yr=view==='wk'||view==='mo',X=useMemo(()=>({pred}),[pred]);
  const ML=S.MoLast||S.Mo,lastWk=(S.wk.byM[ML-1]||[]).slice(-1)[0]||S.wk.last||52;
  const dIso=S.Y+'-'+String(S.Mo).padStart(2,'0')+'-'+String(D).padStart(2,'0'),wkD=(S.wk.byM[S.Mo-1]||[]).find(w=>S.wk.range[w]&&S.wk.range[w][0]<=dIso&&dIso<=S.wk.range[w][1])||S.wk.last;
  const yKey=S.Y+'|'+view,curV=curY[yKey]!=null?curY[yKey]:(view==='wk'?wkD:S.Mo),setCurV=v=>setCurY(o=>({...o,[yKey]:v}));
  const A=view==='wk'?{v:clamp(curV,1,lastWk),set:setCurV,max:lastWk,name:'Tại tuần',lab:'Tuần '+clamp(curV,1,lastWk),u:'tuần'}
    :view==='mo'?{v:clamp(curV,1,ML),set:setCurV,max:ML,name:'Tại tháng',lab:'Tháng '+clamp(curV,1,ML),u:'tháng'}
    :{v:D,set:setD,max:n,name:'Tại ngày',lab:dD,u:'ngày'};
  // Màn hẹp: biểu đồ cuộn ngang, đưa ngày đang xem vào giữa khung
  const chRef=useRef(null);useEffect(()=>{const el=chRef.current;if(el&&el.scrollWidth>el.clientWidth+4)el.scrollLeft=Math.max(0,el.scrollWidth*D/n-el.clientWidth/2);},[D,n,view]);
  return html`<div class="board"><section class=${'card pz'+(st?' st-'+st:'')} aria-labelledby="h-pz">
    <header class="card-h"><span class="ci" aria-hidden="true">${DI.trend}</span><h2 id="h-pz">Tốc độ ${perLabel(S.period).toLowerCase()}</h2>
      <div class="card-r asof"><${SynTag} on=${true} />
        <span class="seg live" role="tablist" aria-label="Kiểu xem">${[['day','Theo ngày'],['wk','Theo tuần'],['mo','Theo tháng']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${view===k?'true':'false'} onClick=${()=>setView(k)}>${l}</button>`)}</span>
        <label for="pz-d">${A.name}</label>
        <button type="button" class="hbtn sq" onClick=${()=>A.set(Math.max(1,A.v-1))} disabled=${A.v<=1} aria-label=${'Lùi một '+A.u}>${I.back}</button>
        <input id="pz-d" type="range" min="1" max=${A.max} step="1" value=${A.v} onInput=${e=>A.set(Number(e.target.value))} aria-valuetext=${A.lab}/>
        <button type="button" class="hbtn sq fw" onClick=${()=>A.set(Math.min(A.max,A.v+1))} disabled=${A.v>=A.max} aria-label=${'Tiến một '+A.u}>${I.back}</button>
        <b class=${'dnow'+(view!=='day'?' wide':'')}>${A.lab}</b></div></header>
    <div class="card-b">
      ${yr?html`<${YearPane} M=${M} X=${X} mode=${view} cur=${A.v} setCur=${setCurV} scopeName=${scopeName} single=${!!(flt.company)} flt=${flt} setFlt=${setFlt} onOpen=${onOpen} />`:html`
      <div class="pz-top">
        <div class="pz-chart" ref=${chRef}><${HeroChart} M=${M} sAll=${ser.a} sRen=${ser.r} D=${D} setD=${setD} pace=${pace} view=${view} allLab=${true} />
          <p class="pz-lg">${view==='cum'?html`${REAL&&ser.t5?html`<span><i class="sq d1"></i>DTPS</span><span><i class="sq d5"></i>005 (tạm)</span>`:html`<span><i class="ln ac"></i>Lũy kế thực tế</span>`}<span><i class="ln pl"></i>${PLAN_REF?'Mốc tạm lũy kế':'Kế hoạch lũy kế'}</span>${pace.ok&&!ended?html`<span><i class="ln fcl"></i>Dự báo</span>`:null}`
            :html`${REAL?html`<span><i class="sq d1"></i>DTPS</span><span><i class="sq d5"></i>005 (tạm)</span>`:html`<span><i class="sq ren"></i>Tái tục</span><span><i class="sq new"></i>Cấp mới</span>`}<span><i class="ln tr"></i>Bình quân ngày</span><span><i class="ln pl"></i>${PLAN_REF?'Mốc tạm/ngày':'Mục tiêu ngày'}</span>`}</p></div>
        <div class=${'pz-st '+(st||'na')} role="status">
          ${!hasP?html`<p class="pz-badge">Chưa có ${KHW()}</p>`
          :st?html`<p class="pz-badge">${PACE_T[st]}</p>
            <p class="pz-big num" tabIndex="0" style=${{cursor:'help'}} ...${ovTipP(()=>({t:PACE_T[st],rows:[[ended?'Phí cả tháng':'Dự báo hết tháng',mS(ended?pace.mtd:pace.fc)],['÷ '+(PLAN_REF?'Mốc tạm tháng':'Kế hoạch tháng'),mS(P)],['= Tốc độ',pct(ratio)]],note:'Dưới 100%: kém tốc độ. Từ 100% đến dưới '+PACE_HI+'%: đủ tốc độ. Từ '+PACE_HI+'%: vượt tốc độ.'}))}>${pct(ratio)}</p>
            <p class="pz-l">${ended?'phí cả tháng / '+KHW():'dự báo hết tháng / '+KHW()}</p>
            <dl class="pz-kv">
              <div tabIndex="0" style=${{cursor:'help'}} ...${ovTipP(()=>ended?{t:'Phí cả tháng',rows:[['Cộng phí từng ngày 1–'+n,mS(pace.mtd)]]}:{t:'Dự báo hết tháng',rows:[['Phí lũy kế tới '+dD,mS(pace.mtd)],['÷ Ngày làm việc đã qua',String(pace.el)],['× Ngày làm việc cả tháng',String(pace.N)],['= Dự báo',mS(pace.fc)]],note:'Giả định các ngày làm việc còn lại giữ đúng bình quân ngày '+mRate(pace.rate)+'.'})}><dt>${ended?'Phí cả tháng':'Dự báo hết tháng'}</dt><dd>${mS(ended?pace.mtd:pace.fc)}</dd></div>
              <div tabIndex="0" style=${{cursor:'help'}} ...${ovTipP(()=>({t:PLAN_REF?'Mốc tạm tháng':'Kế hoạch tháng',rows:[['Phạm vi đang xem',mS(P)]],note:PLAN_REF?'Mốc tạm = bình quân 3 tháng liền trước, chưa phải kế hoạch BIC.':'Tổng kế hoạch tháng của các CTTV, nghiệp vụ, kênh trong phạm vi đang lọc.'}))}><dt>${PLAN_REF?'Mốc tạm tháng':'Kế hoạch tháng'}</dt><dd>${mS(P)}</dd></div>
              <div tabIndex="0" style=${{cursor:'help'}} ...${ovTipP(()=>({t:gap<0?'Thiếu':'Vượt',rows:[[ended?'Phí cả tháng':'Dự báo hết tháng',mS(ended?pace.mtd:pace.fc)],['− '+(PLAN_REF?'Mốc tạm tháng':'Kế hoạch tháng'),mS(P)],['=',signM(gap),gap<0?'dn':'up']]}))}><dt>${gap<0?'Thiếu':'Vượt'}</dt><dd class=${'num '+(gap<0?'bad':'ok')}>${mS(Math.abs(gap))}</dd></div>
              ${gap<0&&R.rem>0?html`<div tabIndex="0" style=${{cursor:'help'}} ...${ovTipP(()=>({t:'Cần thêm mỗi ngày',rows:[['Thiếu nếu giữ nhịp',mS(-gap)],['÷ Ngày làm việc còn lại',String(R.rem)],['= Cần thêm mỗi ngày',mRate(-gap/R.rem),'dn']],note:'Phần cộng thêm trên bình quân ngày hiện tại '+mRate(pace.rate)+'. Tổng cần mỗi ngày = '+mRate(pace.rate)+' + '+mRate(-gap/R.rem)+' ≈ '+mS(Math.max(0,pace.need))+', là số trên đường "Cần …/ngày" của biểu đồ.'}))}><dt>Cần thêm mỗi ngày</dt><dd class="num bad">${mRate(-gap/R.rem)}</dd></div>`:null}</dl>`
          :html`<p class="pz-badge">Chưa đủ ${S.minWD} ngày làm việc</p><p class="pz-l">Lũy kế ${dD}: ${mS(pace.mtd)}</p>`}
        </div>
      </div>
      ${hasP&&st?html`<div class=${'pz-whow'+(who?' on':'')}><button type="button" class="pz-tg" aria-expanded=${who?'true':'false'} aria-controls="pz-who" onClick=${()=>setWho(!who)}>
          <span>Thiếu, vượt dự báo theo công ty, nghiệp vụ, kênh bán</span><small>${nBehind}/${R.co.length} công ty dưới nhịp</small><i aria-hidden="true">${I.chev}</i></button>
        ${who?html`<div class="pz-who" id="pz-who">
        <div class="pz-col"><h3>Công ty <small>${nBehind}/${R.co.length} dưới nhịp</small></h3><${DivBars} rows=${co.rows} sep=${co.sep} fmt=${gM} /></div>
        <div class="pz-col"><h3>Nghiệp vụ</h3><${DivBars} rows=${nv} fmt=${gM} /></div>
        <div class="pz-col"><h3>Kênh bán</h3><${DivBars} rows=${ch} fmt=${gM} /></div>
      </div>`:null}</div>`:null}`}
      <div class="pz-f"><span class="pz-note">${yr?'':(ended?'Thiếu, vượt so với ':'Thiếu, vượt dự báo so với ')+KHW()+' tháng'}${yr?'':PLAN_REF?' · mốc tạm = bình quân 3 tháng trước, chờ kế hoạch BIC':REAL&&isSliced(flt)?' · kế hoạch theo nghiệp vụ, kênh là ước tính chia theo cơ cấu 3 tháng trước':''}</span></div>
    </div></section>
    <div id="pz-deep" class="deepw" hidden>${false&&deep?html`<${TrendHero} M=${M} flt=${flt} setFlt=${setFlt} D=${D} setD=${setD} onOpen=${onOpen} inScope=${inScope} scopeName=${scopeName} />`:null}</div></div>`;
}

/* ---------- Chiều 2 · Tăng trưởng ---------- */
function GrowthBoard({M,flt,setFlt,onOpen,inScope,scopeName,pred:wkPred}){
  const S=M.syn;const [basis,setBasis]=useState('ly');const [deep,setDeep]=useState(false);const [dim,setDim]=useState('co');
  const MS=useMemo(()=>growthMonths(M),[M]);const [gmi,setGmi]=useState(MS[0]);
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const G=useMemo(()=>growthRows(M,pred,gmi),[M,pred,gmi]);const T=G.T;
  const base=basis==='ly'?'ly':'pm',bLab=basis==='ly'?G.mLy:G.mPm;
  const nameOf=(d,k)=>d==='co'?coLabel(M,k):d==='nv'?(M.prodName[k]||k):k;
  const rowsOf=(d,list)=>list.filter(o=>o[base]>0).map(o=>{const pc=(o.cur-o[base])/o[base]*100;return {k:o.k,v:pc,label:nameOf(d,o.k),
    sel:d==='nv'?flt.product===o.k:d==='ch'?flt.channel===o.k:false,
    onClick:d==='co'?()=>onOpen(o.k):d==='nv'?()=>setFlt({...flt,product:flt.product===o.k?'':o.k}):()=>setFlt({...flt,channel:flt.channel===o.k?'':o.k}),
    tip:'Tháng '+G.mNow+': '+mS(o.cur)+' · tháng '+bLab+': '+mS(o[base])+' · '+signM(o.cur-o[base]),
    aria:(d==='ch'?'Kênh ':'')+nameOf(d,o.k)+': '+gPct(pc)+' so với tháng '+bLab};});
  const co=pickEnds(rowsOf('co',G.co),5,3),nv=rowsOf('nv',G.nv).sort((a,b)=>a.v-b.v),ch=rowsOf('ch',G.ch).sort((a,b)=>a.v-b.v);
  const tile=(k,lab,b)=>{const d=T.cur-b,pc=b>0?d/b*100:null,mx=Math.max(T.cur,b,1);
    return html`<button type="button" key=${k} class=${'gw-t'+(basis===k?' on':'')} aria-pressed=${basis===k?'true':'false'} onClick=${()=>setBasis(k)}>
      <span class="gw-l">${lab}</span><b class=${'gw-v num '+(pc==null?'':pc<0?'bad':'ok')}>${gPct(pc)}</b><span class="gw-d">${b>0?signM(d):'Chưa có số kỳ trước'}</span>
      <span class="gw-bars" aria-hidden="true"><span><em>${G.mNow}</em><i class="a" style=${{width:T.cur/mx*100+'%'}}></i><small>${mS(T.cur)}</small></span><span><em>${k==='ly'?G.mLy:G.mPm}</em><i style=${{width:b/mx*100+'%'}}></i><small>${mS(b)}</small></span></span></button>`;};
  const nDown=rowsOf('co',G.co).filter(r=>r.v<0).length;
  return html`<div class="board"><section class="card gw" aria-labelledby="h-gw">
    <header class="card-h"><span class="ci" aria-hidden="true">${DI.bars}</span><h2 id="h-gw">Tăng trưởng ${perLabel(G.per).toLowerCase()}</h2>
      <div class="card-r"><${SynTag} on=${true} />
        <label class="sr" for="gw-m">Tháng</label><select id="gw-m" class="gw-sel" value=${gmi} onChange=${e=>setGmi(Number(e.target.value))}>${MS.map(i=>html`<option key=${i} value=${i}>${perLabel(M.ops.months[i])}</option>`)}</select>
        <span class="seg live" role="tablist" aria-label="Kỳ so sánh">${[['ly','So cùng kỳ'],['pm','So tháng trước']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${basis===k?'true':'false'} onClick=${()=>setBasis(k)}>${l}</button>`)}</span></div></header>
    <div class="card-b">
      <div class="gw-tiles">${tile('ly','So cùng kỳ tháng '+G.mLy,T.ly)}${tile('pm','So tháng trước '+G.mPm,T.pm)}</div>
      <div class="pz-who">
        <div class="pz-col"><h3>Công ty <small>${nDown}/${G.co.length} giảm</small></h3><${DivBars} rows=${co.rows} sep=${co.sep} fmt=${gPct} /></div>
        <div class="pz-col"><h3>Nghiệp vụ</h3><${DivBars} rows=${nv} fmt=${gPct} /></div>
        <div class="pz-col"><h3>Kênh bán</h3><${DivBars} rows=${ch} fmt=${gPct} /></div>
      </div>
      <div class="pz-f"><span class="pz-note">Tăng, giảm so với tháng ${bLab}</span><${DeepBtn} on=${deep} set=${setDeep} id="gw-deep" /></div>
    </div></section>
    <div id="gw-deep" class="deepw">${deep?html`<${GrowthDeep} M=${M} G=${G} dim=${dim} setDim=${setDim} basis=${basis} onOpen=${onOpen} />`:null}</div></div>`;
}

function GrowthDeep({M,G,dim,setDim,basis,onOpen}){
  const S=M.syn,T=G.T;const [sortK,setSortK]=useState(null);const sk=sortK||(basis==='ly'?'dly':'dpm');
  const name=(d,k)=>d==='co'?M.coById.get(k).name:d==='nv'?(M.prodName[k]||k):k;
  const rows=G[dim].map(o=>({o,dly:o.ly>0?(o.cur-o.ly)/o.ly*100:null,dpm:o.pm>0?(o.cur-o.pm)/o.pm*100:null,ely:o.cur-o.ly,epm:o.cur-o.pm}))
    .sort((a,b)=>(a[sk]??Infinity)-(b[sk]??Infinity));
  const ytd=T.ytdLy>0?(T.ytd-T.ytdLy)/T.ytdLy*100:null;
  const th=(k,l)=>html`<th class="n"><button type="button" class=${'sortb'+(sk===k?' on':'')} onClick=${()=>setSortK(k)}>${l}${sk===k?' ▲':''}</button></th>`;
  return html`<section class="card gwd" aria-labelledby="h-gwd">
    <header class="card-h"><span class="ci" aria-hidden="true">${DI.list}</span><h2 id="h-gwd">Phân tích tăng trưởng</h2>
      <div class="card-r"><${SynTag} on=${true} /><span class="seg live" role="tablist" aria-label="Chiều xem">${[['co','Công ty'],['nv','Nghiệp vụ'],['ch','Kênh bán']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${dim===k?'true':'false'} onClick=${()=>setDim(k)}>${l}</button>`)}</span></div></header>
    <div class="card-b">
      <div class="gwd-sum">
        <div><span>Tháng ${G.mNow}</span><b>${mS(T.cur)}</b></div>
        <div><span>Cùng kỳ ${G.mLy}</span><b>${mS(T.ly)}</b><em class=${'num '+(T.cur<T.ly?'bad':'ok')}>${T.ly>0?gPct((T.cur-T.ly)/T.ly*100):'—'}</em></div>
        <div><span>Tháng trước ${G.mPm}</span><b>${mS(T.pm)}</b><em class=${'num '+(T.cur<T.pm?'bad':'ok')}>${T.pm>0?gPct((T.cur-T.pm)/T.pm*100):'—'}</em></div>
        <div><span>Lũy kế 1–${G.Mo}/${G.Y} so cùng kỳ</span><b>${mS(T.ytd)}</b><em class=${'num '+(ytd!=null&&ytd<0?'bad':'ok')}>${gPct(ytd)}</em></div>
      </div>
      <div class="tw2"><table class="t2 wide gwt"><thead><tr><th>${dim==='co'?'Công ty':dim==='nv'?'Nghiệp vụ':'Kênh bán'}</th><th class="n">Tháng ${G.mNow}</th><th class="n">Cùng kỳ ${G.mLy}</th>${th('dly','So cùng kỳ')}<th class="n">Tháng trước ${G.mPm}</th>${th('dpm','So tháng trước')}</tr></thead>
        <tbody>${rows.map(r=>html`<tr key=${r.o.k}><td>${dim==='co'?html`<button type="button" class="linkish" onClick=${()=>onOpen(r.o.k)}>${name(dim,r.o.k)}</button>`:name(dim,r.o.k)}</td>
          <td class="n">${mS(r.o.cur)}</td><td class="n">${mS(r.o.ly)}</td><td class=${'n num '+(r.dly==null?'':r.dly<0?'bad':'ok')}>${gPct(r.dly)}<small>${r.o.ly>0?signM(r.ely):''}</small></td>
          <td class="n">${mS(r.o.pm)}</td><td class=${'n num '+(r.dpm==null?'':r.dpm<0?'bad':'ok')}>${gPct(r.dpm)}<small>${r.o.pm>0?signM(r.epm):''}</small></td></tr>`)}</tbody></table></div>
      <p class="cap">${REAL?'Số từ tệp DTPS của BIC theo quy tắc tạm ở mục Cách tính.':'Phí tháng '+G.mNow+' lấy từ tệp BIC. Phí cùng kỳ '+(G.Y-1)+' và các tháng trước là dữ liệu mô phỏng, chưa dùng để kết luận tăng trưởng của đơn vị.'}${dim==='ch'&&HIDE_CH.size?' Kênh ẩn không hiện trong bảng nhưng vẫn nằm trong tổng.':''}</p>
    </div></section>`;
}
