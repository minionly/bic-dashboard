/* ================= Bản 32: tab Theo cụm =================
   Bảng so sánh cụm (sắp xếp theo từng tiêu chí, mở xuống CTTV), xu hướng 3 năm (liền hoặc so từng năm), cơ cấu nghiệp vụ theo cụm,
   và các tiêu chí tô màu bản đồ ngoài % kế hoạch tháng. Số tháng kỳ chốt và kế hoạch CTTV có nguồn; phần còn lại là dữ liệu vận hành mô phỏng. */
function cumStats(M,flt){
  const S=M.pc;if(!S||!S.ops)return null;const key=(flt.product||'')+'|'+(flt.channel||'')+'|'+(flt.mk||'');S._cs=S._cs||new Map();if(S._cs.has(key))return S._cs.get(key);
  const Mo=S.Mo,b=(S.Y-S.Y0)*12,iLy=b+Mo-1-12;const m=new Map();
  const F=REAL&&S.asOfDefault<S.nDays?PLAN_FRAC:1;   // tháng đang chạy: chỉ số cùng kỳ lấy phần tương ứng số ngày làm việc đã qua; kế hoạch luôn cả tháng (15/12)
  for(const c of S.cells){if(!matchPC(c,flt))continue;let o=m.get(c.co);if(!o){o={v:0,pm:0,ytd:0,pYtd:0,pYear:0,ly:0,lyYtd:0,inc:0,earned:0};m.set(c.co,o);}
    const h=S.hist.get(c.k);o.v+=c.act;o.pm+=c.plan;for(let k=1;k<=12;k++){o.pYear+=c.planY[k];if(k<=Mo){o.ytd+=c.actY[k];o.pYtd+=c.planY[k];}}
    if(h&&iLy>=0){if(!isNaN(h[iLy]))o.ly+=h[iLy]*F;for(let k=0;k<Mo;k++){const x=h[b-12+k];if(!isNaN(x))o.lyYtd+=x*(k===Mo-1?F:1);}}}
  // bồi thường theo CTTV × nghiệp vụ (không chia theo kênh)
  const t=S.ops.op.claims_monthly;if(t){const I=Object.fromEntries(t.columns.map((c,i)=>[c,i]));for(const r of t.rows){if(r[I.month]!==S.period||(flt.product&&r[I.product_id]!==flt.product))continue;const o=m.get(String(r[I.company_id]));if(o){o.inc+=r[I.incurred_vnd]||0;o.earned+=r[I.earned_vnd]||0;}}}
  S._cs.set(key,m);return m;
}
const CUM_F=['v','pm','ytd','pYtd','pYear','ly','lyYtd','inc','earned'];
function cumAgg(st,ids){const o={n:0};for(const f of CUM_F)o[f]=0;for(const id of ids){const x=st.get(id);if(!x)continue;o.n++;for(const f of CUM_F)o[f]+=x[f];}return cumRates(o);}
function cumRates(o){return {...o,pM:o.pm>0?o.v/o.pm*100:null,g:o.ly>0?(o.v-o.ly)/o.ly*100:null,pPk:o.pYtd>0?o.ytd/o.pYtd*100:null,pY:o.pYear>0?o.ytd/o.pYear*100:null,gY:o.lyYtd>0?(o.ytd-o.lyYtd)/o.lyYtd*100:null,lr:o.earned>0?o.inc/o.earned*100:null};}
const sgnPct=v=>v==null?'—':(v>0?'+':v<0?MINUS:'')+nf(1,1).format(Math.abs(v))+'%';
/* Tiêu chí tô màu bản đồ từ dữ liệu vận hành mô phỏng (cùng hợp đồng với critData cũ) */
function critDataOps(M,k,flt){
  const st=cumStats(M,flt);if(!st)return null;const S=M.pc;const vals=new Map();const f=k==='plan_pk'?'pPk':k==='plan_y'?'pY':'g';
  for(const c of M.companies){const x=st.get(c.id);if(!x)continue;const r=cumRates(x)[f];if(r!=null)vals.set(c.id,r);}
  const agg=ids=>cumAgg(st,ids)[f];const sys=agg(M.companies.map(c=>c.id));
  const spec=k==='yoy'?{lvl:v=>v==null?null:v>=10?'ok':v>=0?'warn':'bad',fmt:sgnPct,leg:['tăng từ 10%','tăng dưới 10%','giảm so cùng kỳ'],unit:'phí tháng '+S.Mo+'/'+S.Y+' so với tháng '+S.Mo+'/'+(S.Y-1)}
    :{lvl:lvlOf,fmt:v=>pct(v),leg:['trên '+LVL_HI+'%',LVL_LO+'–'+LVL_HI+'%','dưới '+LVL_LO+'%'],unit:k==='plan_pk'?'phí lũy kế từ 1/1 ÷ kế hoạch phân khai lũy kế đến hết tháng '+S.Mo:'phí lũy kế từ 1/1 ÷ kế hoạch cả năm '+S.Y};
  return {vals,agg,sys,...spec};
}

/* ---------- Bảng so sánh cụm: sắp xếp theo từng tiêu chí, mở xuống CTTV ---------- */
function ClusterTable({M,flt,setFlt,onOpen}){
  const [sort,setSort]=useState({k:'pM',d:-1});const [open,setOpen]=useState({});
  const st=useMemo(()=>cumStats(M,flt),[M,flt.product,flt.channel,flt.mk]);if(!st)return null;
  const S=M.pc,sim=!!M.syn,one=!!flt.cluster;const sl=isSliced(flt)?[flt.product?M.prodName[flt.product]:null,flt.channel?'kênh '+flt.channel:null].filter(Boolean).join(' · '):'';
  const coRow=c=>({id:c.id,co:c,label:c.name.replace(/^BIC /,''),...cumRates({n:1,...st.get(c.id)})});
  const cosOf=id=>M.companies.filter(c=>c.cl===id&&st.has(c.id));
  const srt=a=>a.slice().sort((x,y)=>{const u=x[sort.k],v=y[sort.k];if(sort.k==='label')return sort.d*String(u).localeCompare(String(v),'vi');if(u==null)return 1;if(v==null)return -1;return sort.d*(u-v);});
  const rows=srt(one?cosOf(flt.cluster).map(coRow):M.clusterIds.map(id=>({id,cl:true,label:clusterLabel(id),...cumAgg(st,cosOf(id).map(c=>c.id))})).filter(r=>r.n));
  const tot=cumAgg(st,(one?cosOf(flt.cluster):M.companies).map(c=>c.id));
  const COLS=REAL?[['label',one?'CTTV':'Cụm',0,''],['v','Phí tháng '+S.Mo+(AS_OF?' đến '+AS_OF:''),0,''],['pM','% '+planWord(flt),0,''],['g','So cùng kỳ',0,''],['ytd','Lũy kế từ 1/1',0,''],['pPk','% '+(PLAN_REF?'mốc':'KH')+' lũy kế',0,'']]
    :[['label',one?'CTTV':'Cụm',0,''],['v','Phí tháng '+S.Mo,0,'src'],['pM','% KH tháng '+S.Mo,0,'src'],
    ['g','So cùng kỳ',1,'sim'],['ytd','Lũy kế từ 1/1',1,'sim'],['pPk','% KH phân khai',1,'sim'],['pY','% KH năm',1,'sim'],['lr','Bồi thường',1,'sim']].filter(c=>sim||!c[2]);
  const th=([k,t,,tag])=>html`<th key=${k} class=${k==='label'?'':'n'} aria-sort=${sort.k===k?(sort.d<0?'descending':'ascending'):'none'}><button type="button" class=${'sortb'+(sort.k===k?' on':'')} onClick=${()=>setSort(s=>({k,d:s.k===k?-s.d:(k==='label'?1:-1)}))} aria-label=${'Sắp xếp theo '+t}>${t}${tag==='sim'?html`<i class="dotc sim" title="Dữ liệu mô phỏng"></i>`:tag==='src'?html`<i class="dotc src" title="Số có nguồn"></i>`:null}<span class="ar" aria-hidden="true">${sort.k===k?(sort.d<0?'▼':'▲'):''}</span></button></th>`;
  const cell=(r,k)=>k==='v'?moneyShort(r.v):k==='ytd'?moneyShort(r.ytd)
    :k==='pM'||k==='pPk'?(r[k]==null?'—':html`<span class=${'rb '+(lvlOf(r[k])||'')}><i style=${{width:clamp(r[k]/1.5,0,100)+'%'}}></i><u></u></span><b class=${'num '+(lvlOf(r[k])||'')}>${r[k]>=PLAN_FULL?'✓ ':''}${pct(r[k])}</b>`)
    :k==='pY'?(r.pY==null?'—':pct(r.pY)):k==='g'?html`<span class=${'num '+(r.g==null?'':r.g<0?'bad':'ok')}>${sgnPct(r.g)}</span>`:k==='lr'?(r.lr==null?html`<span class="mut">chưa đủ dữ liệu</span>`:pct(r.lr)):null;
  const tr=(r,sub)=>html`<tr key=${(sub?'s':'')+r.id} class=${(sub?'sub':'')+(r.cl&&open[r.id]?' open':'')}>
    <td>${r.cl?html`<button type="button" class="rowb" aria-expanded=${open[r.id]?'true':'false'} onClick=${()=>setOpen({...open,[r.id]:!open[r.id]})} aria-label=${r.label+': '+(open[r.id]?'thu gọn':'xem các CTTV trong cụm')}><span class="car" aria-hidden="true">${open[r.id]?'▾':'▸'}</span>${r.label}<small>${r.n} CTTV</small></button>`
      :html`<button type="button" class="rowb" onClick=${()=>onOpen(r.id)} aria-label=${'Mở trang '+r.co.name}>${r.label}</button>`}</td>
    ${COLS.slice(1).map(([k])=>html`<td key=${k} class="n">${cell(r,k)}</td>`)}</tr>`;
  return html`<${Card} id="h-cltab" cls="d12" icon=${DI.list} title=${(one?'So sánh các CTTV trong '+clusterLabel(flt.cluster):'So sánh '+M.clusterIds.length+' cụm')+(sl?' · '+sl:'')}
    right=${one?html`<button type="button" class="hbtn" onClick=${()=>setFlt({...flt,cluster:'',company:''})}>Về các cụm${I.chev}</button>`:null}>
    <p class="hsub">Bấm tiêu đề cột để xếp từ cao xuống thấp hoặc ngược lại. ${one?'Bấm một CTTV để mở trang chi tiết.':'Bấm một cụm để mở các CTTV bên trong.'} <i class="dotc src"></i> số có nguồn${sim?html` · <i class="dotc sim"></i> dữ liệu mô phỏng`:' · các cột lũy kế năm, cùng kỳ, bồi thường chỉ hiện ở chế độ đủ màn hình'}.</p>
    <div class="tw2"><table class="t2 wide cltab"><thead><tr>${COLS.map(th)}</tr></thead>
      <tbody>${rows.map(r=>[tr(r),r.cl&&open[r.id]?srt(cosOf(r.id).map(coRow)).map(x=>tr(x,true)).concat([html`<tr key=${'f'+r.id} class="sub act"><td colspan=${COLS.length}><button type="button" class="linkish" onClick=${()=>setFlt({...flt,cluster:r.id,company:''})}>Lọc cả trang theo ${r.label}</button></td></tr>`]):null])}</tbody>
      <tfoot><tr><td>${one?'Cả '+clusterLabel(flt.cluster):'Toàn hệ thống'}</td>${COLS.slice(1).map(([k])=>html`<td key=${k} class="n">${cell(tot,k)}</td>`)}</tr></tfoot></table></div>
    ${REAL?html`<p class="cap">% = phí ÷ ${planWord(flt)}; cụm = tổng phí ÷ tổng ${PLAN_REF?'mốc':'kế hoạch'}. % lũy kế = phí từ 1/1 ÷ ${PLAN_REF?'mốc':'kế hoạch'} từ 1/1 đến hết tháng.${AS_OF?' Tháng đang chạy: số cùng kỳ lấy phần tương ứng số ngày làm việc đã qua, nên cột So cùng kỳ là ước tính.':''} ${PLAN_REF?'Mốc tạm = bình quân 3 tháng liền trước, chưa phải kế hoạch BIC. ':''}Màu: xanh lớn hơn ${LVL_HI}%, vàng ${LVL_LO}–${LVL_HI}%, đỏ nhỏ hơn ${LVL_LO}%.</p>`:html`<p class="cap">% KH tháng = phí tạm tính tháng ÷ ${planWord(flt)}; cụm = tổng phí ÷ tổng kế hoạch. Màu: xanh lớn hơn ${LVL_HI}%, vàng ${LVL_LO}–${LVL_HI}%, đỏ nhỏ hơn ${LVL_LO}%; ✓ là đạt từ 100%.${sim?html` Cột mô phỏng: tăng trưởng = phí tháng ${S.Mo}/${S.Y} so với tháng ${S.Mo}/${S.Y-1}; % KH phân khai lũy kế = phí từ 1/1 ÷ kế hoạch các tháng 1–${S.Mo}; % KH năm = phí từ 1/1 ÷ kế hoạch cả năm; tỷ lệ bồi thường = phát sinh ÷ phí được hưởng, theo CTTV × nghiệp vụ${flt.channel?', không theo bộ lọc kênh':''}. Cột bồi thường không tô màu và không dùng để xếp loại đơn vị: KPI chính thức chờ BIC đối soát.`:''}</p>`}<//>`;
}

/* ---------- Xu hướng 3 năm: một đường liền hoặc so từng năm; phí hoặc tỷ lệ bồi thường; tổng hoặc theo nghiệp vụ ---------- */
const TR_COL={all:'#0D746E',XCG:'#0B7A75',CN:'#4E9BD6',TN_HH:'#D99A00'},TR_YCOL=['#9DB5B2','#4E9BD6','#0D746E'];
function Trend3Y({M,flt,inScope,scopeName}){
  const S=M.syn,ops=M.ops;const [met,setMet]=useState('rev');const [mode,setMode]=useState('line');const [ser,setSer]=useState('all');const [zoom,setZoom]=useState(36);const [hot,setHot]=useState(null);
  const X=useMemo(()=>{if(!S||!ops)return null;const prods=M.products.map(p=>p.id);const rev={all:new Float64Array(36)};const has=new Uint8Array(36);for(const p of prods)rev[p]=new Float64Array(36);
    for(const c of S.cells){if(!matchPC(c,flt)||!inScope(M.coById.get(c.co)))continue;const h=S.hist.get(c.k);if(!h)continue;for(let i=0;i<36;i++){if(isNaN(h[i]))continue;has[i]=1;rev.all[i]+=h[i];if(rev[c.p])rev[c.p][i]+=h[i];}}
    const lr={all:new Float64Array(36).fill(NaN)};for(const p of prods)lr[p]=new Float64Array(36).fill(NaN);const coOk=id=>inScope(M.coById.get(id));
    ops.months.forEach((m,i)=>{if(i>=36||!has[i])return;const rs=(ops.claims(m,coOk)||[]).filter(r=>inFlt(flt,'product',r.k));let a=0,b=0;for(const r of rs){a+=r.inc;b+=r.earned;if(lr[r.k])lr[r.k][i]=r.ratio==null?NaN:r.ratio;}lr.all[i]=b>0?a/b*100:NaN;});
    let last=0;for(let i=0;i<36;i++)if(has[i])last=i;return {rev,lr,has,last,prods};},[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  if(!X)return null;
  const D=met==='rev'?X.rev:X.lr;const fixed=flt.product||'';const serK=fixed||ser;const keys=mode==='line'&&serK==='split'?X.prods:[serK==='split'?'all':serK];
  const Y0=S.Y0,lab=i=>'T'+(i%12+1)+'/'+(Y0+Math.floor(i/12));const fmt=v=>v==null||isNaN(v)?'—':met==='rev'?moneyShort(v):pct(v);
  const W=1160,H=300,L=58,R=16,T=18,B=34;
  let lines=[],xs=[],xl=[];
  if(mode==='line'){const from=Math.max(0,X.last+1-zoom+(zoom===36?35-X.last:0)),to=zoom===36?35:X.last;for(let i=from;i<=to;i++)xs.push(i);
    lines=keys.map(k=>({k,name:k==='all'?'Tổng':M.prodName[k],col:TR_COL[k]||'#555',pts:xs.map(i=>X.has[i]&&!isNaN(D[k][i])?D[k][i]:null)}));xl=xs.map(i=>({t:lab(i),yr:i%12===0?String(Y0+Math.floor(i/12)):''}));}
  else{for(let m=0;m<12;m++)xs.push(m);const k=keys[0];lines=[0,1,2].map(y=>({k:'y'+y,name:String(Y0+y),col:TR_YCOL[y],bold:y===2,pts:xs.map(m=>{const i=y*12+m;return X.has[i]&&!isNaN(D[k][i])?D[k][i]:null;})}));xl=xs.map(m=>({t:'Tháng '+(m+1),yr:''}));}
  const all=lines.flatMap(l=>l.pts.filter(v=>v!=null));const mx=(Math.max(...all,1))*1.12,mn=met==='rev'?0:Math.max(0,Math.min(...all)*0.85);
  const x=j=>L+(xs.length>1?j*(W-L-R)/(xs.length-1):0),y=v=>H-B-(v-mn)/(mx-mn||1)*(H-T-B);
  const ticks=[0,1,2,3,4].map(i=>mn+(mx-mn)*i/4);const step=xs.length>24?3:xs.length>12?2:1;
  const path=pts=>{let d='',pen=false;pts.forEach((v,j)=>{if(v==null){pen=false;return;}d+=(pen?'L':'M')+x(j).toFixed(1)+' '+y(v).toFixed(1);pen=true;});return d;};
  // nhận định nhanh, tính bằng code
  const k0=serK==='split'?'all':serK,Lm=X.last,v=D[k0][Lm],ly=Lm>=12?D[k0][Lm-12]:NaN;const avg=(a,b)=>{let s=0,n=0;for(let i=a;i<=b;i++)if(i>=0&&X.has[i]&&!isNaN(D[k0][i])){s+=D[k0][i];n++;}return n?s/n:NaN;};
  const r3=avg(Lm-2,Lm),p3=avg(Lm-5,Lm-3);const dir=isNaN(r3)||isNaN(p3)||!p3?'':(r3-p3)/Math.abs(p3)>0.05?'tăng':(r3-p3)/Math.abs(p3)<-0.05?'giảm':'đi ngang';
  let ytd=0,ytdL=0;if(met==='rev'){const b=Math.floor(Lm/12)*12;for(let i=b;i<=Lm;i++){ytd+=X.rev[k0][i];if(i-12>=0)ytdL+=X.rev[k0][i-12];}}
  const nm=k0==='all'?(fixed?M.prodName[fixed]:'tất cả nghiệp vụ'):M.prodName[k0];
  const seg=(val,set,opts,label)=>html`<span class="seg dimseg" role="group" aria-label=${label}>${opts.map(([k,t])=>html`<button type="button" key=${k} aria-pressed=${val===k?'true':'false'} onClick=${()=>set(k)}>${t}</button>`)}</span>`;
  return html`<${Card} id="h-tr3" cls="d12" icon=${DI.trend} title=${'Xu hướng 3 năm · '+scopeName} right=${html`<${SynTag} on=${true} />`}>
    <div class="tr3-ctl">${(REAL?null:seg(met,setMet,[['rev','Phí'],['lr','Tỷ lệ bồi thường']],'Chỉ tiêu'))}${seg(mode,setMode,[['line','Một đường liền 3 năm'],['year','So từng năm']],'Kiểu xem')}
      ${fixed?html`<span class="tr3-fx">Đang theo bộ lọc: ${M.prodName[fixed]}</span>`:seg(mode==='year'&&ser==='split'?'all':ser,setSer,[['all','Tổng'],...(mode==='line'?[['split','Tách 3 nghiệp vụ']]:[]),...X.prods.map(p=>[p,M.prodName[p]])],'Nghiệp vụ')}
      ${mode==='line'?seg(zoom,setZoom,[[36,'3 năm'],[24,'24 tháng'],[12,'12 tháng']],'Thu phóng'):null}</div>
    <p class="hsub"><b>${met==='rev'?'Phí':'Tỷ lệ bồi thường'} ${nm} ${lab(Lm)}: ${fmt(v)}</b>${!isNaN(ly)&&ly?(met==='rev'?', '+sgnPct((v-ly)/ly*100)+' so với '+lab(Lm-12)+' ('+moneyShort(ly)+')':', '+(v-ly>=0?'+':MINUS)+nf(1,1).format(Math.abs(v-ly))+' điểm % so với '+lab(Lm-12)+' ('+pct(ly)+')'):''}. ${dir?'Ba tháng gần nhất '+dir+' so với ba tháng liền trước (bình quân '+fmt(r3)+' so với '+fmt(p3)+'). ':''}${met==='rev'&&ytdL>0?'Lũy kế từ đầu năm '+moneyShort(ytd)+', '+sgnPct((ytd-ytdL)/ytdL*100)+' so với cùng kỳ năm trước.':''}</p>
    <div class="tr3"><svg viewBox=${'0 0 '+W+' '+H} role="img" aria-label=${'Biểu đồ đường '+(met==='rev'?'phí':'tỷ lệ bồi thường')+' theo tháng, '+(mode==='line'?'liền '+xs.length+' tháng':'so ba năm theo tháng')} onMouseLeave=${()=>setHot(null)}>
      ${ticks.map((t,i)=>html`<g key=${i}><line class="grid" x1=${L} x2=${W-R} y1=${y(t)} y2=${y(t)}/><text class="ax" x=${L-8} y=${y(t)+4} text-anchor="end">${met==='rev'?nf(0,t>=1e10?0:1).format(t/1e9):nf(0,0).format(t)+'%'}</text></g>`)}
      <text class="ax" x=${L+6} y=${T+4}>${met==='rev'?'đơn vị: tỷ đồng':''}</text>
      ${xl.map((o,j)=>html`<g key=${j}>${o.yr&&j>0?html`<line class="grid yr" x1=${x(j)} x2=${x(j)} y1=${T} y2=${H-B}/>`:null}${j%step===0||j===xs.length-1?html`<text class="ax" x=${x(j)} y=${H-B+16} text-anchor="middle">${mode==='line'?o.t.split('/')[0]:o.t.replace('Tháng ','T')}</text>`:null}${o.yr?html`<text class="ax yrl" x=${x(j)+4} y=${H-4}>${o.yr}</text>`:null}</g>`)}
      ${hot!=null?html`<line class="hotl" x1=${x(hot)} x2=${x(hot)} y1=${T} y2=${H-B}/>`:null}
      ${lines.map(l=>html`<g key=${l.k}><path d=${path(l.pts)} fill="none" stroke=${l.col} stroke-width=${l.bold||lines.length===1?3:2} stroke-linejoin="round"/>${l.pts.map((v,j)=>v!=null&&(hot===j||xs.length<=12)?html`<circle key=${j} cx=${x(j)} cy=${y(v)} r=${hot===j?4.5:3} fill=${l.col}/>`:null)}</g>`)}
      ${mode==='line'&&X.last<xs[xs.length-1]?html`<text class="ax" x=${W-R} y=${T+10} text-anchor="end">Tháng ${X.last%12+2}–12/${Y0+2}: chỉ có kế hoạch, chưa có số</text>`:null}
      ${xs.map((_,j)=>html`<rect key=${j} class="hitc" x=${x(j)-(W-L-R)/Math.max(1,xs.length-1)/2} y=${T} width=${(W-L-R)/Math.max(1,xs.length-1)} height=${H-T-B} onMouseEnter=${()=>setHot(j)} onClick=${()=>setHot(j)}/>`)}
    </svg></div>
    <p class="hlg">${lines.map(l=>html`<span key=${l.k}><i class="sq" style=${{background:l.col}}></i>${l.name}${hot!=null?html`: <b>${fmt(l.pts[hot])}</b>`:null}</span>`)}<span class="tr3-at">${hot!=null?(mode==='line'?lab(xs[hot]):'Tháng '+(hot+1)):'Rê chuột hoặc chạm vào biểu đồ để đọc số từng tháng'}</span></p>
    <p class="cap">${REAL?html`Số BIC theo quy tắc tạm.${AS_OF?' Tháng '+lab(X.last)+' mới tính đến '+AS_OF+', nên điểm cuối thấp hơn các tháng đã chốt.':''} Xu hướng theo ngày của tháng đang chạy nằm ở thẻ Tốc độ trên tab Tổng quan.`:html`<b>Có kỳ mô phỏng.</b> ${met==='rev'?'Tổng phí '+lab(X.last)+' khớp tệp BIC bàn giao; phí các tháng khác là dữ liệu mô phỏng.':'Tỷ lệ bồi thường = phát sinh ÷ phí được hưởng, toàn bộ là dữ liệu mô phỏng, theo CTTV × nghiệp vụ'+(flt.channel?'; bộ lọc kênh '+flt.channel+' không áp dụng':'')+'.'} Xu hướng theo ngày và theo tuần của một kỳ nằm ở thẻ Xu hướng doanh thu trên tab Tổng quan.`}</p><//>`;
}

/* ---------- Cơ cấu phí theo nghiệp vụ của từng cụm (số có nguồn, kỳ chốt) ---------- */
function ClusterMix({M,flt,setFlt}){
  const X=useMemo(()=>{const m=new Map();for(const f of M.facts){if(flt.channel&&f.ch!==flt.channel)continue;const cl=M.coById.get(f.co).cl;let o=m.get(cl);if(!o){o={};m.set(cl,o);}o[f.p]=(o[f.p]||0)+f.m/M.scale;}return m;},[M,flt.channel,flt.mk]);
  const prods=M.products.map(p=>p.id);const sum=o=>prods.reduce((a,p)=>a+Math.max(0,o[p]||0),0);
  const sys={};for(const o of X.values())for(const p of prods)sys[p]=(sys[p]||0)+(o[p]||0);
  const rows=[{id:'',label:'Toàn hệ thống',o:sys},...M.clusterIds.filter(id=>X.has(id)).map(id=>({id,label:clusterLabel(id),o:X.get(id)}))];
  const share=(o,p)=>{const s=sum(o);return s>0?Math.max(0,o[p]||0)/s*100:0;};
  return html`<${Card} id="h-clmix" cls="d12" icon=${DI.box} title=${'Cơ cấu phí theo nghiệp vụ của từng cụm'+(flt.channel?' · kênh '+flt.channel:'')} right=${html`<${SrcTag} on=${true} />`}>
    <div class="clmix">${rows.map(r=>html`<button type="button" key=${r.id||'sys'} class=${'cm-r'+(!r.id?' sys':'')+(flt.cluster&&flt.cluster===r.id?' sel':'')} disabled=${!r.id} onClick=${()=>setFlt({...flt,cluster:flt.cluster===r.id?'':r.id,company:''})} aria-label=${r.label+': '+prods.map(p=>M.prodName[p]+' '+pct(share(r.o,p))).join(', ')}>
      <span class="nm">${r.label}</span><span class="bar">${prods.map(p=>{const s=share(r.o,p);return s>0?html`<i key=${p} style=${{width:s+'%',background:PCOLOR[p]}}>${s>=9?pct(s,0):''}</i>`:null;})}</span><span class="tt">${moneyShort(sum(r.o))}</span></button>`)}</div>
    <p class="hlg">${prods.map(p=>html`<span key=${p}><i class="sq" style=${{background:PCOLOR[p]}}></i>${M.prodName[p]}</span>`)}</p>
    <p class="cap">Mỗi thanh = 100% phí tạm tính ${periodLabel(M.period).toLowerCase()} của cụm, chia theo ba nhóm nghiệp vụ. So với dòng Toàn hệ thống để thấy cụm nào lệch cơ cấu. Bấm một cụm để lọc cả trang.</p><//>`;
}
