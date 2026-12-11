/* ================= Tổng quan theo bản minh họa của anh Thành và lưới CTTV của anh Tuấn (12/2026) =================
   Thẻ Tốc độ (PaceBoard) giữ nguyên, đã khóa theo yêu cầu anh Tuấn. Phần này thêm:
   6 ô chỉ số · Tỷ trọng doanh thu · Tỷ lệ hoàn thành kế hoạch · Tăng trưởng so cùng kỳ · Lưới CTTV theo cụm (nhiều góc nhìn).
   Tháng đang chạy: kế hoạch và cùng kỳ của tháng lấy phần tương ứng số ngày làm việc đã qua (PLAN_FRAC), giống thẻ Tốc độ. */

const OV_C={dk:'#0B4F4A',gr:'#1E8E5A',yl:'#F2B01E',or:'#EE8B4E',rd:'#C0392B',ne:'#DCE6E4',te:'#0B6E69'};
const OV_PAL=['#0B6E69','#F2B01E','#4FB3AA','#123B5C','#8FD0C8','#E76F51','#6C8EAD','#B8C9C6'];
function ovUseW(def){const ref=useRef(null),[w,setW]=useState(def);
  useEffect(()=>{const el=ref.current;if(!el)return;const f=()=>setW(Math.max(280,Math.round(el.clientWidth)));f();
    if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',f);return ()=>window.removeEventListener('resize',f);}
    const ro=new ResizeObserver(f);ro.observe(el);return ()=>ro.disconnect();},[]);return [ref,w];}
const ovFrac=()=>REAL?PLAN_FRAC:1;
const ovKh=()=>PLAN_REF?'mốc':'KH';

/* Cộng dồn theo 4 chiều (cụm, CTTV, nghiệp vụ, kênh) và toàn phạm vi */
function ovAgg(M,pred){
  const S=M.syn,O=M.ops,F=ovFrac(),Mo=S.Mo,mi=O.mIdx.get(S.period);
  const z=()=>({a:0,a5:0,pm:0,pmF:0,ly:0,ytd:0,pY:0,pYr:0,lyY:0});
  const add=(g,o)=>{for(const k in o)if(k!=='k')g[k]+=o[k];};
  const T=z(),dims={cl:new Map(),co:new Map(),p:new Map(),ch:new Map()};
  for(const c of S.cells){if(!pred(c))continue;
    const h=O.hist.get(c.k),at=i=>h&&i>=0&&!isNaN(h[i])?h[i]:0,o=z();
    o.a=c.act;o.a5=c.a5||0;o.pmF=c.plan;o.pm=c.plan*F;o.ly=at(mi-12)*F;
    for(let k=1;k<=12;k++){o.pYr+=(c.planY&&c.planY[k])||0;if(k<Mo){o.ytd+=(c.actY&&c.actY[k])||0;o.pY+=(c.planY&&c.planY[k])||0;o.lyY+=at(mi-12-(Mo-k));}}
    o.ytd+=o.a;o.pY+=o.pm;o.lyY+=o.ly;
    add(T,o);
    const cl=(M.coById.get(c.co)||{}).cl||'';
    for(const [d,k] of [['cl',cl],['co',c.co],['p',c.p],['ch',c.ch]]){if(d==='cl'&&!k)continue;let g=dims[d].get(k);if(!g){g=z();g.k=k;dims[d].set(k,g);}add(g,o);}
  }
  return {T,dims};
}
const ovR=(a,b)=>b>0?a/b*100:null;
const ovG=(a,b)=>b>0?(a-b)/b*100:null;
const ovName=(M,d,k)=>d==='cl'?clusterLabel(k):d==='co'?coLabel(M,k):d==='p'?(M.prodName[k]||k):k;
const ovDims=[['cl','Cụm'],['co','CTTV'],['p','Sản phẩm'],['ch','Kênh bán']];

function OvSeg({v,set,opts,label,body}){
  return html`<span class=${body?'seg2 ov-seg2':'seg live'} role="tablist" aria-label=${label}>${opts.map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${v===k?'true':'false'} onClick=${()=>set(k)}>${l}</button>`)}</span>`;
}

/* ---------- 6 ô chỉ số ---------- */
function OvKpis({M,A}){
  const S=M.syn,T=A.T,Mo=S.Mo,Y=S.Y,kh=ovKh(),part=AS_OF?' đến '+AS_OF:'';
  const gM=ovG(T.a,T.ly),gY=ovG(T.ytd,T.lyY),rM=ovR(T.a,T.pm),rY=ovR(T.ytd,T.pY),rA=ovR(T.ytd,T.pYr);
  const cos=[...A.dims.co.values()].filter(g=>g.pY>0&&(M.coById.get(g.k)||{}).cl),nOk=cos.filter(g=>g.ytd>=g.pY).length;
  const lv=r=>r==null?'':r>=100?'ok':r>=90?'warn':'bad';
  const gTxt=g=>g==null?html`<span class="ov-k-s">chưa có cùng kỳ</span>`:html`<span class=${'ov-k-d '+(g>=0?'up':'dn')}>${g>=0?'▲':'▼'} ${pct(Math.abs(g))}</span><span class="ov-k-s">so cùng kỳ</span>`;
  const bar=r=>r==null?null:html`<i class="ov-k-bar"><em class=${lv(r)} style=${{width:clamp(r,0,100)+'%'}}></em></i>`;
  const gap=(a,p)=>p>0?(a>=p?'Vượt '+mS(a-p):'Thiếu '+mS(p-a))+' · '+kh+' '+mS(p):'Chưa có '+kh;
  return html`<section class="ov-kpis" aria-label="Chỉ số chính">
    <div class="ov-k"><span class="ov-k-h">Doanh thu tháng ${Mo}/${Y}${part}</span><b>${mS(T.a)}</b>
      ${T.a5?html`<i class="ov-k5" aria-label=${'DTPS '+mS(T.a-T.a5)+', 005 '+mS(T.a5)}><em class="d1" style=${{width:clamp((T.a-T.a5)/T.a*100,0,100)+'%'}}></em><em class="d5" style=${{width:clamp(T.a5/T.a*100,0,100)+'%'}}></em></i>`:null}
      <p>${T.a5?html`<span class="ov-k-s"><i class="dot d1"></i>DTPS ${mS(T.a-T.a5)} <i class="dot d5"></i>005 ${mS(T.a5)}</span>`:gTxt(gM)}</p>${T.a5?html`<p>${gTxt(gM)}</p>`:null}</div>
    <div class="ov-k"><span class="ov-k-h">Lũy kế năm ${Y}${part}</span><b>${mS(T.ytd)}</b><p>${gTxt(gY)}</p></div>
    <div class=${'ov-k '+lv(rM)}><span class="ov-k-h">Hoàn thành ${kh} tháng ${Mo}${part}</span><b>${rM==null?'—':pct(rM)}</b>${bar(rM)}<p class="ov-k-s">${gap(T.a,T.pm)}</p></div>
    <div class=${'ov-k '+lv(rY)}><span class="ov-k-h">Hoàn thành ${kh} lũy kế</span><b>${rY==null?'—':pct(rY)}</b>${bar(rY)}<p class="ov-k-s">${gap(T.ytd,T.pY)}</p></div>
    <div class=${'ov-k '+lv(rA)}><span class="ov-k-h">Hoàn thành ${kh} năm ${Y}</span><b>${rA==null?'—':pct(rA)}</b>${bar(rA)}<p class="ov-k-s">${T.pYr>0?'Còn '+mS(Math.max(0,T.pYr-T.ytd))+' · '+kh+' '+mS(T.pYr):'Chưa có '+kh}</p></div>
    <div class="ov-k"><span class="ov-k-h">CTTV đạt ${kh} lũy kế</span><b>${nOk}<small> / ${cos.length}</small></b>
      <i class="ov-k-bar"><em class="ok" style=${{width:(cos.length?nOk/cos.length*100:0)+'%'}}></em></i><p class="ov-k-s">${cos.length-nOk} chưa đạt</p></div>
  </section>`;
}

/* ---------- Tỷ trọng doanh thu (donut) ---------- */
function OvShare({M,A,flt,setFlt}){
  const [bs,setBs]=useState('ytd'),[dim,setDim]=useState('p');
  const rows=[...A.dims[dim].values()].map(g=>({k:g.k,v:bs==='ytd'?g.ytd:g.a})).filter(r=>r.v>0).sort((a,b)=>b.v-a.v);
  const top=rows.slice(0,6),rest=rows.slice(6).reduce((s,r)=>s+r.v,0);if(rest>0)top.push({k:'__',v:rest});
  const tot=top.reduce((s,r)=>s+r.v,0);
  let ang=-Math.PI/2;const R=78,r0=50,cx=90,cy=90;
  const arcs=top.map((r,i)=>{const a0=ang,a1=ang+r.v/tot*Math.PI*2;ang=a1;const big=a1-a0>Math.PI?1:0;
    const p=(rr,a)=>(cx+rr*Math.cos(a)).toFixed(2)+','+(cy+rr*Math.sin(a)).toFixed(2);
    const d=top.length===1?`M${cx-R},${cy}a${R},${R} 0 1,0 ${2*R},0a${R},${R} 0 1,0 ${-2*R},0M${cx-r0},${cy}a${r0},${r0} 0 1,1 ${2*r0},0a${r0},${r0} 0 1,1 ${-2*r0},0`
      :`M${p(R,a0)}A${R},${R} 0 ${big} 1 ${p(R,a1)}L${p(r0,a1)}A${r0},${r0} 0 ${big} 0 ${p(r0,a0)}Z`;
    return {d,c:OV_PAL[i%OV_PAL.length],r};});
  const nm=k=>k==='__'?'Khác':ovName(M,dim,k);
  const pick=k=>{if(k==='__')return;if(dim==='cl')setFlt({...flt,cluster:flt.cluster===k?'':k,company:''});else if(dim==='p')setFlt({...flt,product:flt.product===k?'':k});else setFlt({...flt,channel:flt.channel===k?'':k});};
  return html`<section class="card ov-card" aria-labelledby="h-ovs"><header class="card-h"><h2 id="h-ovs">Tỷ trọng doanh thu</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['ytd','Lũy kế năm'],['m','Tháng '+M.syn.Mo]]} label="Kỳ" /></div></header>
    <div class="card-b"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${[['cl','Cụm'],['p','Sản phẩm'],['ch','Kênh bán']]} label="Chiều" />
      <div class="ov-donut">${tot>0?html`<svg viewBox="0 0 180 180" role="img" aria-label=${'Tỷ trọng theo '+(dim==='cl'?'cụm':dim==='p'?'sản phẩm':'kênh')}>
          ${arcs.map(a=>html`<path key=${a.r.k} d=${a.d} fill=${a.c} class="ov-arc" onClick=${()=>pick(a.r.k)}><title>${nm(a.r.k)}: ${mS(a.r.v)} (${pct(a.r.v/tot*100)})</title></path>`)}
          <text x="90" y="88" text-anchor="middle" class="ov-dc-v">${nf(0,0).format(tot/1e9)}</text><text x="90" y="106" text-anchor="middle" class="ov-dc-l">tỷ đồng</text></svg>
        <ul class="ov-lg">${arcs.map(a=>html`<li key=${a.r.k}><button type="button" onClick=${()=>pick(a.r.k)} disabled=${a.r.k==='__'}><i style=${{background:a.c}}></i><span>${nm(a.r.k)}</span><b>${pct(a.r.v/tot*100,0)}</b></button></li>`)}</ul>`
        :html`<p class="ov-empty">Chưa có doanh thu.</p>`}</div></div></section>`;
}

/* ---------- Biểu đồ cột dùng chung: % hoàn thành, % tăng trưởng ---------- */
function OvBars({rows,refV,refLab,fmt,col,onPick,kind}){
  const [ref,cw]=ovUseW(900);const n=rows.length;if(!n)return html`<div ref=${ref}><p class="ov-empty">Chưa có dữ liệu cho bộ lọc này.</p></div>`;
  const vals=rows.map(r=>r.v).concat(refV!=null?[refV]:[]);
  if(cw<560){   // màn hẹp: cột ngang, tên bên trái
    let mx=Math.max(0,...vals),mn=Math.min(0,...vals);if(kind==='pct')mn=0;const sp=(mx-mn)||1,LW=96,VW=58,BW=Math.max(60,cw-LW-VW-8),rh=26,H=rows.length*rh+8;
    const bx=v=>LW+(v-mn)/sp*BW;
    return html`<div class="ov-bars" ref=${ref}><svg viewBox=${'0 0 '+cw+' '+H} width=${cw} height=${H} role="img" aria-label=${refLab}>
      ${rows.map((r,i)=>{const y=4+i*rh,x0=bx(Math.max(mn,Math.min(0,mx))),x1=bx(r.v);return html`<g key=${r.k} class="ov-bar" onClick=${()=>onPick&&onPick(r.k)} role="button" tabIndex="0" aria-label=${r.label+': '+fmt(r.v)}>
        <title>${r.tip||r.label}</title><text x=${LW-6} y=${y+15} text-anchor="end" class="ov-bl">${r.label.length>14?r.label.slice(0,13)+'…':r.label}</text>
        <rect x=${Math.min(x0,x1)} y=${y+3} width=${Math.max(1,Math.abs(x1-x0))} height=${rh-8} rx="3" fill=${col(r.v)}/>
        <text x=${LW+BW+VW} y=${y+15} text-anchor="end" class="ov-bv">${fmt(r.v)}</text></g>`;})}
      ${refV!=null?html`<line x1=${bx(refV)} x2=${bx(refV)} y1="0" y2=${H} class="ov-ref"/>`:null}</svg></div>`;
  }
  let hi=Math.max(0,...vals),lo=Math.min(0,...vals);if(kind==='pct'){lo=0;}
  const pad=(hi-lo)*0.14||10;hi+=pad;if(lo<0)lo-=pad*0.6;
  const rot=n*64>cw,slot=Math.max(rot?26:40,(cw-40)/n),W=Math.max(cw,Math.round(slot*n+40)),bw=Math.min(56,slot*0.62),H=rot?300:250,top=24,bot=rot?92:30,ih=H-top-bot;
  const y=v=>top+(hi-v)/(hi-lo)*ih,x=i=>28+i*((W-40)/n)+((W-40)/n-bw)/2;
  return html`<div class="ov-bars" ref=${ref}><svg viewBox=${'0 0 '+W+' '+H} width=${W} height=${H} role="img" aria-label=${refLab}>
    <line x1="20" x2=${W-8} y1=${y(0)} y2=${y(0)} class="ov-ax"/>
    ${rows.map((r,i)=>{const y0=y(0),yv=y(r.v),h=Math.abs(yv-y0);return html`<g key=${r.k} class="ov-bar" onClick=${()=>onPick&&onPick(r.k)} role="button" tabIndex="0" aria-label=${r.label+': '+fmt(r.v)}>
      <title>${r.tip||r.label+': '+fmt(r.v)}</title>
      <rect x=${x(i)} y=${Math.min(yv,y0)} width=${bw} height=${Math.max(1,h)} rx="3" fill=${col(r.v)}/>
      <text x=${x(i)+bw/2} y=${r.v>=0?yv-6:yv+14} text-anchor="middle" class="ov-bv">${fmt(r.v)}</text>
      ${rot?html`<text transform=${`translate(${x(i)+bw/2},${y(Math.min(0,lo))+12}) rotate(-45)`} text-anchor="end" class="ov-bl">${r.label}</text>`
        :html`<text x=${x(i)+bw/2} y=${H-12} text-anchor="middle" class="ov-bl">${r.label}</text>`}</g>`;})}
    ${refV!=null?html`<line x1="20" x2=${W-8} y1=${y(refV)} y2=${y(refV)} class="ov-ref"/><text x=${W-10} y=${y(refV)-5} text-anchor="end" class="ov-reft">${refLab}</text>`:null}
  </svg></div>`;
}
function ovPickFn(M,flt,setFlt,onOpen,dim){
  return k=>dim==='co'?onOpen(k):dim==='cl'?setFlt({...flt,cluster:flt.cluster===k?'':k,company:''}):dim==='p'?setFlt({...flt,product:flt.product===k?'':k}):setFlt({...flt,channel:flt.channel===k?'':k});
}
function OvCompletion({M,A,flt,setFlt,onOpen}){
  const [bs,setBs]=useState('lk'),[dim,setDim]=useState('cl');const kh=ovKh();
  const T=A.T,sys=bs==='lk'?ovR(T.ytd,T.pY):ovR(T.ytd,T.pYr);
  const rows=[...A.dims[dim].values()].map(g=>({k:g.k,v:bs==='lk'?ovR(g.ytd,g.pY):ovR(g.ytd,g.pYr),label:ovName(M,dim,g.k),
    tip:ovName(M,dim,g.k)+': '+mS(g.ytd)+' / '+kh+' '+mS(bs==='lk'?g.pY:g.pYr)})).filter(r=>r.v!=null).sort((a,b)=>b.v-a.v);
  return html`<section class="card ov-card" aria-labelledby="h-ovc"><header class="card-h"><h2 id="h-ovc">Tỷ lệ hoàn thành ${kh}</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['lk','Lũy kế'],['yr','Cả năm']]} label="Kỳ" /></div></header>
    <div class="card-b"><div class="ov-tb"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${ovDims} label="Chiều" />
      <span class="ov-key"><i class="ln-rd"></i>Toàn hệ thống ${sys==null?'—':pct(sys)} <i class="sq" style=${{background:OV_C.te}}></i>Bằng hoặc cao hơn <i class="sq" style=${{background:OV_C.yl}}></i>Thấp hơn${(dim==='p'||dim==='ch')&&!PLAN_REF?' · '+kh+' chia ước tính':''}</span></div>
      <${OvBars} rows=${rows} refV=${sys} refLab=${'Hệ thống '+(sys==null?'—':pct(sys))} fmt=${v=>pct(v)} kind="pct"
        col=${v=>sys!=null&&v>=sys?OV_C.te:OV_C.yl} onPick=${ovPickFn(M,flt,setFlt,onOpen,dim)} /></div></section>`;
}
function OvGrowth({M,A,flt,setFlt,onOpen}){
  const [bs,setBs]=useState('lk'),[dim,setDim]=useState('cl');
  const T=A.T,sys=bs==='lk'?ovG(T.ytd,T.lyY):ovG(T.a,T.ly);
  const rows=[...A.dims[dim].values()].map(g=>{const a=bs==='lk'?g.ytd:g.a,b=bs==='lk'?g.lyY:g.ly;return {k:g.k,v:ovG(a,b),label:ovName(M,dim,g.k),tip:ovName(M,dim,g.k)+': '+mS(a)+' · cùng kỳ '+mS(b)};})
    .filter(r=>r.v!=null&&isFinite(r.v)).sort((a,b)=>b.v-a.v);
  return html`<section class="card ov-card" aria-labelledby="h-ovg"><header class="card-h"><h2 id="h-ovg">Tăng trưởng so cùng kỳ</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['lk','Lũy kế'],['m','Tháng '+M.syn.Mo+(AS_OF?' đến '+AS_OF:'')]]} label="Kỳ" /></div></header>
    <div class="card-b"><div class="ov-tb"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${ovDims} label="Chiều" />
      <span class="ov-key"><i class="ln-rd"></i>Toàn hệ thống ${gPct(sys)} <i class="sq" style=${{background:OV_C.te}}></i>Bằng hoặc cao hơn <i class="sq" style=${{background:OV_C.yl}}></i>Thấp hơn <i class="sq" style=${{background:OV_C.rd}}></i>Giảm</span></div>
      <${OvBars} rows=${rows} refV=${sys} refLab=${'Hệ thống '+gPct(sys)} fmt=${v=>gPct(v)} kind="g"
        col=${v=>v<0?OV_C.rd:sys!=null&&v>=sys?OV_C.te:OV_C.yl} onPick=${ovPickFn(M,flt,setFlt,onOpen,dim)} /></div></section>`;
}

/* ---------- Quỹ đạo 10 tuần gần nhất (tuần trọn, Thứ Hai đến Chủ Nhật) ----------
   Giới hạn kiểm soát kiểu XmR trên 7 tuần đầu: TB ± 2,66 × biến động bình quân giữa hai tuần liền nhau.
   3 tuần cuối có từ 2 tuần dưới giới hạn dưới: xấu đi; từ 2 tuần trên giới hạn trên: tốt lên; còn lại: ổn.
   Số BIC thật: chỉ Xe cơ giới có ngày phát sinh, Con người ghi theo kỳ chốt nên tháng đang chạy luôn thiếu.
   Vì vậy quỹ đạo tính trên Xe cơ giới; chia đều Con người theo ngày sẽ tạo ra sụt giả ở các tuần gần nhất. */
function ovTraj(M,pred){
  const O=M.ops,S=M.syn,D=S.asOfDefault,day=864e5;
  const asOf=Date.UTC(S.Y,S.Mo-1,D),dow=(new Date(asOf).getUTCDay()+6)%7;
  const end=asOf-(dow===6?0:dow+1)*day,start=end-69*day;
  const W=new Map(),sd=new Date(start);
  for(let y=sd.getUTCFullYear(),m=sd.getUTCMonth();Date.UTC(y,m,1)<=end;m++){if(m>11){m=0;y++;}
    const per=y+'-'+String(m+1).padStart(2,'0'),V=per===S.period?S:O.view(per,false);if(!V)continue;
    const lastD=per===S.period?D:V.nDays,wds=[];for(let d=1;d<=lastD;d++)if(V.isWD(d))wds.push(d);
    for(const c of V.cells){if(!pred(c))continue;let w=W.get(c.co);if(!w){w=new Float64Array(10);W.set(c.co,w);}
      const put=(d,v)=>{const t=Date.UTC(y,m,d);if(t<start||t>end)return;w[Math.floor((t-start)/(7*day))]+=v;};
      if(!REAL||c.p==='XCG'){if(c.dd)for(let d=1;d<=V.nDays;d++)if(c.dd[d])put(d,c.dd[d]);}}
  }
  const sig=new Map();
  for(const [co,w] of W){const b=[...w].slice(0,7),mu=b.reduce((a,c)=>a+c,0)/7;let mr=0;for(let j=1;j<7;j++)mr+=Math.abs(b[j]-b[j-1]);mr/=6;
    const U=mu+2.66*mr,L=mu-2.66*mr;let lo=0,hi=0;for(let q=7;q<10;q++){if(w[q]<L)lo++;if(w[q]>U)hi++;}
    // Bổ sung luật chuỗi: 4 tuần gần nhất cùng nằm một phía đường trung bình và lệch quá 10% thì coi là đổi nhịp, dù chưa vượt giới hạn
    const l4=[w[6],w[7],w[8],w[9]],m4=l4.reduce((a,c)=>a+c,0)/4,runLo=l4.every(v=>v<mu)&&m4<mu*0.9,runHi=l4.every(v=>v>mu)&&m4>mu*1.1;
    const s=mu<=0?'na':lo>=2||runLo?'xau':hi>=2||runHi?'tot':'on';
    sig.set(co,{w,U,L,mu,lo,hi,m4,s,why:s==='xau'?(lo>=2?lo+'/3 tuần dưới giới hạn dưới':'4 tuần liền dưới trung bình, thấp hơn '+pct((1-m4/mu)*100,0)):
      s==='tot'?(hi>=2?hi+'/3 tuần trên giới hạn trên':'4 tuần liền trên trung bình, cao hơn '+pct((m4/mu-1)*100,0)):s==='na'?'chưa đủ số':'trong giới hạn'});}
  return {sig,start,end};
}
function OvSpark({w,col,U,L,big}){
  const vals=[...w].concat(big&&U!=null?[U,Math.max(0,L)]:[]),mn=Math.min(...vals),mx=Math.max(...vals),Wd=big?240:60,Hd=big?56:16;
  const yy=v=>Hd-2-((v-mn)/(mx-mn||1))*(Hd-4),xx=i=>2+i*((Wd-4)/9);
  const pts=[...w].map((v,i)=>xx(i).toFixed(1)+','+yy(v).toFixed(1)).join(' ');
  return html`<svg viewBox=${'0 0 '+Wd+' '+Hd} width="100%" height=${Hd} aria-hidden="true" class="ov-spk">
    ${big&&U!=null?html`<rect x="0" y=${yy(U)} width=${Wd} height=${Math.max(0,yy(Math.max(mn,L))-yy(U))} class="ov-band"/>`:null}
    <polyline points=${pts} fill="none" stroke=${col} stroke-width=${big?2:1.4} stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx=${xx(9)} cy=${yy(w[9])} r=${big?3:1.9} fill=${col}/></svg>`;
}

/* ---------- Lưới CTTV theo cụm, nhiều góc nhìn ---------- */
const OV_VIEWS=[
  ['tong','Tổng hợp'],['lk','% KH phân khai'],['nam','% KH năm'],['fc','Dự báo tháng'],['ck','So cùng kỳ'],['nh','So với cụm'],['qd','Quỹ đạo 10 tuần']];
// Dự báo cuối tháng: phần DTPS chạy theo nhịp ngày làm việc; phần 005 (tạm tính, có dòng ghi ngày tương lai) giữ nguyên, không nhân theo nhịp
const ovFc=(g,f)=>f===1?g.a:(g.a-g.a5)*f+g.a5;
function ovLvKh(v){return v==null?'ne':v>=110?'dk':v>=100?'gr':v>=90?'yl':'rd';}
function ovLvG(v){return v==null?'ne':v>=10?'dk':v>=0?'gr':v>=-10?'yl':'rd';}
function ovLvP(v){return v==null?'ne':v>=5?'dk':v>=0?'gr':v>=-5?'yl':'rd';}
function CttvGrid({M,A,pred,onOpen}){
  const S=M.syn,[vw,setVw]=useState('tong'),[sel,setSel]=useState(null);const kh=ovKh();
  const TJ=useMemo(()=>ovTraj(M,pred),[M,pred]);
  const fcF=S.asOfDefault>=S.nDays||!AS_OF?1:(S.wdTo(S.asOfDefault)>=5&&S.wdN>0?S.wdN/S.wdTo(S.asOfDefault):null);
  const data=useMemo(()=>{
    const co=[...A.dims.co.values()].filter(g=>g.k!==BICIngest.NA_CO&&(g.pY>0||g.ytd>0)).map(g=>{
      const c=M.coById.get(g.k)||{},t=TJ.sig.get(g.k);
      return {k:g.k,cl:c.cl||'',name:coLabel(M,g.k),lk:ovR(g.ytd,g.pY),nam:ovR(g.ytd,g.pYr),fc:fcF!=null&&g.pmF>0?ovFc(g,fcF)/g.pmF*100:null,
        ck:ovG(g.ytd,g.lyY),ytd:g.ytd,pY:g.pY,t:t||null,qd:t?t.s:'na'};});
    const byCl=new Map();co.forEach(d=>{if(!byCl.has(d.cl))byCl.set(d.cl,[]);byCl.get(d.cl).push(d);});
    for(const [cl,list] of byCl){const xs=list.map(d=>d.lk).filter(v=>v!=null).sort((a,b)=>a-b),md=xs.length?(xs.length%2?xs[(xs.length-1)/2]:(xs[xs.length/2-1]+xs[xs.length/2])/2):null;
      list.forEach(d=>{d.nh=d.lk!=null&&md!=null?d.lk-md:null;d.md=md;});}
    co.forEach(d=>{const f=d.fc!=null?d.fc:d.lk,ok=f!=null&&f>=97;d.tong=ok?(d.qd==='xau'?'yl':'gr'):(d.qd==='xau'?'rd':'or');});
    return {co,byCl};},[A,TJ]);
  const lvOf=d=>vw==='tong'?d.tong:vw==='lk'||vw==='nam'||vw==='fc'?ovLvKh(d[vw]):vw==='ck'?ovLvG(d.ck):vw==='nh'?ovLvP(d.nh):d.qd==='tot'?'gr':d.qd==='xau'?'rd':'ne';
  const txtOf=d=>vw==='tong'?(d.fc!=null?pct(d.fc,0):d.lk==null?'—':pct(d.lk,0)):vw==='lk'?(d.lk==null?'—':pct(d.lk,0)):vw==='nam'?(d.nam==null?'—':pct(d.nam,0)):vw==='fc'?(d.fc==null?'—':pct(d.fc,0)):vw==='ck'?gPct(d.ck):vw==='nh'?(d.nh==null?'—':(d.nh>=0?'+':MINUS)+nf(1,1).format(Math.abs(d.nh))+' đ'):d.qd==='tot'?'Tốt lên':d.qd==='xau'?'Xấu đi':d.qd==='na'?'—':'Ổn';
  const LG={tong:[['gr','Dự báo đạt, nhịp ổn'],['yl','Dự báo đạt, nhịp đang giảm'],['or','Dự báo hụt'],['rd','Dự báo hụt, nhịp đang giảm']],
    lk:[['dk','Từ 110%'],['gr','100–110%'],['yl','90–100%'],['rd','Dưới 90%']],ck:[['dk','Từ +10%'],['gr','0 đến +10%'],['yl','−10% đến 0'],['rd','Dưới −10%']],
    nh:[['dk','Hơn trung vị cụm từ 5 điểm'],['gr','0 đến 5 điểm'],['yl','Kém 0 đến 5 điểm'],['rd','Kém hơn 5 điểm']],qd:[['gr','Tốt lên'],['ne','Ổn'],['rd','Xấu đi']]};
  const lg=LG[vw==='nam'||vw==='fc'?'lk':vw];
  const cnt={};data.co.forEach(d=>{const l=lvOf(d);cnt[l]=(cnt[l]||0)+1;});
  const clHead=(cl,list)=>{const g=A.dims.cl.get(cl);
    if(vw==='ck')return g?gPct(ovG(g.ytd,g.lyY)):'';if(vw==='qd'){const x=list.filter(d=>d.qd==='xau').length;return x?x+' xấu đi':'ổn';}
    if(vw==='nam')return g?pct(ovR(g.ytd,g.pYr),1):'';if(vw==='nh')return list[0]&&list[0].md!=null?'trung vị '+pct(list[0].md,0):'';
    if(vw==='fc'||vw==='tong'){if(!g||fcF==null||!(g.pmF>0))return '';return 'dự báo '+pct(ovFc(g,fcF)/g.pmF*100,0);}return g?pct(ovR(g.ytd,g.pY),1):pct(ovR(list.reduce((s,d)=>s+d.ytd,0),list.reduce((s,d)=>s+d.pY,0)),1);};
  const order=[...M.clusterIds.filter(c=>data.byCl.has(c)),...(data.byCl.has('')?['']:[])];
  const S1=sel&&data.co.find(d=>d.k===sel);
  const tc=l=>l==='yl'||l==='ne'?'#17302d':'#fff';
  return html`<section class="card ov-card" aria-labelledby="h-ovl"><header class="card-h"><h2 id="h-ovl">Lưới CTTV theo cụm</h2></header>
    <div class="card-b"><div class="ov-tb"><${OvSeg} body=${1} v=${vw} set=${setVw} opts=${OV_VIEWS} label="Góc nhìn" />
      <span class="ov-key">${lg.map(([l,t])=>html`<span key=${l}><i class="sq" style=${{background:OV_C[l]}}></i>${t} (${cnt[l]||0})</span>`)}</span></div>
      ${vw==='fc'&&fcF==null?html`<p class="ov-empty">Dự báo tháng có từ ngày làm việc thứ 5.</p>`:null}
      ${REAL&&(vw==='qd'||vw==='tong')?html`<p class="ov-note">Quỹ đạo tính trên Xe cơ giới theo tuần trọn (thứ Hai đến Chủ nhật). Con người chưa có ngày phát sinh.</p>`:null}
      <div class="ov-cl">${order.map(cl=>{const list=data.byCl.get(cl).slice().sort((a,b)=>(b.ytd)-(a.ytd));return html`<div class="ov-clb" key=${cl||'none'}>
        <p class="ov-clh"><b>${cl?clusterLabel(cl):'Không thuộc cụm'}</b><span>${clHead(cl,list)}</span></p>
        <div class="ov-tiles">${list.map(d=>{const l=lvOf(d),col=tc(l);return html`<button type="button" key=${d.k} class=${'ov-tile'+(sel===d.k?' sel':'')} style=${{background:OV_C[l],color:col}}
            onClick=${()=>setSel(sel===d.k?null:d.k)} aria-pressed=${sel===d.k?'true':'false'} aria-label=${d.name+': '+txtOf(d)}>
          <span class="ov-tn"><span>${d.name}</span><span aria-hidden="true">${d.qd==='xau'?'▼':d.qd==='tot'?'▲':'–'}</span></span>
          <span class="ov-tv">${txtOf(d)}</span>${d.t?html`<${OvSpark} w=${d.t.w} col=${col} />`:null}</button>`;})}</div></div>`;})}</div>
      ${S1?html`<div class="ov-det" role="region" aria-label=${'Chi tiết '+S1.name}>
        <div class="ov-det-h"><b>${S1.name}</b><span>${S1.cl?clusterLabel(S1.cl):'Không thuộc cụm'}</span>
          <span class="ov-pill" style=${{background:OV_C[S1.tong],color:tc(S1.tong)}}>${LG.tong.find(x=>x[0]===S1.tong)[1]}</span>
          <button type="button" class="hbtn" onClick=${()=>onOpen(S1.k)}>Mở trang CTTV${I.chev}</button></div>
        <div class="ov-det-g">
          <div><span>% ${kh} phân khai</span><b class=${'c-'+ovLvKh(S1.lk)}>${S1.lk==null?'—':pct(S1.lk)}</b></div>
          <div><span>% ${kh} năm</span><b>${S1.nam==null?'—':pct(S1.nam)}</b></div>
          <div><span>Dự báo tháng</span><b class=${'c-'+ovLvKh(S1.fc)}>${S1.fc==null?'—':pct(S1.fc)}</b></div>
          <div><span>Lũy kế so cùng kỳ</span><b class=${'c-'+ovLvG(S1.ck)}>${gPct(S1.ck)}</b></div>
          <div><span>So trung vị cụm</span><b class=${'c-'+ovLvP(S1.nh)}>${S1.nh==null?'—':(S1.nh>=0?'+':MINUS)+nf(1,1).format(Math.abs(S1.nh))+' điểm'}</b></div>
          <div class="ov-det-sp"><span>10 tuần gần nhất · ${S1.qd==='xau'?'xấu đi':S1.qd==='tot'?'tốt lên':S1.qd==='na'?'chưa đủ số':'ổn'}${S1.t?' ('+S1.t.why+')':''}</span>${S1.t?html`<${OvSpark} w=${S1.t.w} col=${S1.qd==='xau'?OV_C.rd:S1.qd==='tot'?OV_C.gr:OV_C.te} U=${S1.t.U} L=${S1.t.L} big=${true} />`:null}</div>
        </div></div>`:null}
    </div></section>`;
}

/* ---------- Xu hướng doanh thu 3 năm: Ngày / Tuần / Tháng, so sánh năm hoặc liên tục ---------- */
const OV_YC=['#B8C9C6','#6C8EAD','#0B6E69'];
function ovDaily(M,pred,prod){
  const O=M.ops,S=M.syn,out=new Map();   // khóa: Date.UTC của ngày, giá trị: doanh thu
  const last=Date.UTC(S.Y,S.Mo-1,S.asOfDefault);
  for(const per of O.months){const [y,m]=per.split('-').map(Number);if(Date.UTC(y,m-1,1)>last)break;
    const V=per===S.period?S:O.view(per,false);if(!V)continue;const lastD=per===S.period?S.asOfDefault:V.nDays;
    const wds=[];for(let d=1;d<=lastD;d++)if(V.isWD(d))wds.push(d);
    for(const c of V.cells){if(!pred(c)||(prod&&c.p!==prod))continue;
      const put=(d,v)=>{if(d>lastD)return;const t=Date.UTC(y,m-1,d);out.set(t,(out.get(t)||0)+v);};
      if(REAL&&c.p!=='XCG'){if(wds.length&&c.act){const v=c.act/wds.length;for(const d of wds)put(d,v);}}
      else if(c.dd){for(let d=1;d<=V.nDays;d++)if(c.dd[d])put(d,c.dd[d]);}
      else if(c.act&&wds.length){const v=c.act/wds.length;for(const d of wds)put(d,v);}}}
  return out;
}
function OvTrend({M,flt,inScope}){
  const S=M.syn,O=M.ops,[g,setG]=useState('mo'),[md,setMd]=useState('yoy'),[pr,setPr]=useState(''),[hot,setHot]=useState(null);
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company]);
  const Ys=[S.Y-2,S.Y-1,S.Y],day=864e5;
  const daily=useMemo(()=>g==='mo'?null:ovDaily(M,pred,pr),[M,pred,pr,g==='mo']);
  const P=useMemo(()=>{
    const ser=[];   // mỗi phần tử: {name,col,pts:[[xi,v,label]]}
    if(g==='mo'){
      const mo=new Float64Array(36).fill(NaN);
      for(const c of S.cells){if(!pred(c)||(pr&&c.p!==pr))continue;const h=O.hist.get(c.k);if(!h)continue;for(let i=0;i<36;i++)if(!isNaN(h[i]))mo[i]=(isNaN(mo[i])?0:mo[i])+h[i];}
      const base=(S.Y-2-O.Y0)*12;
      if(md==='yoy'){Ys.forEach((y,j)=>{const pts=[];for(let m=1;m<=12;m++){const v=mo[base+j*12+m-1],pt=AS_OF&&y===S.Y&&m===S.Mo;if(!isNaN(v)&&v>0)pts.push([m,v,'Tháng '+m+'/'+y+(pt?' (đến '+AS_OF+')':''),pt]);}ser.push({name:String(y),col:OV_YC[j],w:j===2?2.6:1.8,pts});});
        return {ser,xs:[1,12],ticks:[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>[m,'T'+m])};}
      const pts=[];for(let i=0;i<36;i++){const v=mo[base+i],pt=AS_OF&&i===24+S.Mo-1;if(!isNaN(v)&&v>0)pts.push([i,v,'Tháng '+(i%12+1)+'/'+(S.Y-2+Math.floor(i/12))+(pt?' (đến '+AS_OF+')':''),pt]);}
      ser.push({name:'Doanh thu',col:OV_C.te,w:2.2,pts});
      return {ser,xs:[0,35],ticks:[0,6,12,18,24,30].map(i=>[i,'T'+(i%12+1)+'/'+String(S.Y-2+Math.floor(i/12)).slice(2)])};}
    const by=new Map();
    for(const [t,v] of daily){const dt=new Date(t),y=dt.getUTCFullYear();if(y<S.Y-2)continue;
      const doy=Math.floor((t-Date.UTC(y,0,1))/day)+1;
      let k;if(g==='d')k=md==='yoy'?y*1000+doy:t;
      else k=md==='yoy'?y*1000+Math.min(52,Math.floor((doy-1)/7)+1):Math.floor((t-Date.UTC(1970,0,5))/(7*day));
      by.set(k,(by.get(k)||0)+v);}
    const fmtD=t=>{const d=new Date(t);return d.getUTCDate()+'/'+(d.getUTCMonth()+1)+'/'+d.getUTCFullYear();};
    const tA=Date.UTC(S.Y,S.Mo-1,S.asOfDefault),dA=(new Date(tA).getUTCDay()+6)%7,wPart=g==='wk'&&dA!==6;
    const doyA=Math.floor((tA-Date.UTC(S.Y,0,1))/day)+1,kPartY=Math.min(52,Math.floor((doyA-1)/7)+1),kPartC=Math.floor((tA-Date.UTC(1970,0,5))/(7*day));
    if(md==='yoy'){const mt=[1,32,60,91,121,152,182,213,244,274,305,335];
      Ys.forEach((y,j)=>{const pts=[];for(const [k,v] of by){if(Math.floor(k/1000)!==y||v<=0)continue;const x=k%1000;
          const pt=wPart&&y===S.Y&&x===kPartY;pts.push([x,v,(g==='d'?fmtD(Date.UTC(y,0,x)):'Tuần '+x+'/'+y)+(pt?' (đến '+AS_OF+')':''),pt]);}
        pts.sort((a,b)=>a[0]-b[0]);ser.push({name:String(y),col:OV_YC[j],w:j===2?2.2:1.4,pts});});
      return {ser,xs:g==='d'?[1,366]:[1,52],ticks:g==='d'?mt.map((d,i)=>[d,'T'+(i+1)]):[1,9,18,27,35,44,52].map(w=>[w,'Tuần '+w])};}
    const pts=[...by].filter(([,v])=>v>0).sort((a,b)=>a[0]-b[0]).map(([k,v])=>g==='d'?[k/day,v,fmtD(k)]:[k,v,'Tuần từ '+fmtD(Date.UTC(1970,0,5)+k*7*day)+(wPart&&k===kPartC?' (chưa trọn tuần)':''),wPart&&k===kPartC]);
    ser.push({name:'Doanh thu',col:OV_C.te,w:g==='d'?1.2:2,pts});
    const x0=pts.length?pts[0][0]:0,x1=pts.length?pts[pts.length-1][0]:1,tk=[];
    for(let y=S.Y-2;y<=S.Y;y++)for(const m of [0,6]){const t=Date.UTC(y,m,1);const x=g==='d'?t/day:Math.floor((t-Date.UTC(1970,0,5))/(7*day));if(x>=x0&&x<=x1)tk.push([x,'T'+(m+1)+'/'+String(y).slice(2)]);}
    return {ser,xs:[x0,x1],ticks:tk};
  },[M,pred,pr,g,md,daily]);
  const [tref,tw]=ovUseW(720);const W=tw,H=Math.round(Math.min(300,Math.max(220,tw*0.38))),L=46,R=12,T=14,B=28,all=P.ser.flatMap(s=>s.pts.map(p=>p[1])),hi=Math.max(1,...all)*1.08;
  const xx=x=>L+(x-P.xs[0])/((P.xs[1]-P.xs[0])||1)*(W-L-R),yy=v=>T+(1-v/hi)*(H-T-B);
  const yt=[0,.25,.5,.75,1].map(f=>hi/1.08*f);
  const unit=hi>=5e9?1e9:1e6,uL=unit===1e9?'tỷ':'tr';
  const onMove=e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W;const xv=P.xs[0]+(x-L)/(W-L-R)*(P.xs[1]-P.xs[0]);
    const rows=P.ser.map(s=>{let b=null,bd=1e18;for(const p of s.pts){const d=Math.abs(p[0]-xv);if(d<bd){bd=d;b=p;}}return b?{s,p:b}:null;}).filter(Boolean);
    setHot(rows.length?{x:rows[rows.length-1].p[0],rows}:null);};
  const prods=[['','Tổng'],...M.products.map(p=>[p.id,M.prodName[p.id]||p.id])];
  return html`<section class="card ov-card" aria-labelledby="h-ovt"><header class="card-h"><h2 id="h-ovt">Xu hướng doanh thu ${S.Y-2}–${S.Y}</h2>
      <div class="card-r"><${OvSeg} v=${g} set=${setG} opts=${[['d','Ngày'],['wk','Tuần'],['mo','Tháng']]} label="Độ chi tiết" /></div></header>
    <div class="card-b"><div class="ov-tb"><${OvSeg} body=${1} v=${md} set=${setMd} opts=${[['yoy','So sánh năm'],['cont','Liên tục']]} label="Cách xếp" />
      <${OvSeg} body=${1} v=${pr} set=${setPr} opts=${prods} label="Sản phẩm" /></div>
      <div class="ov-trend" ref=${tref}><svg viewBox=${'0 0 '+W+' '+H} width=${W} height=${H} role="img" aria-label="Xu hướng doanh thu" onMouseMove=${onMove} onMouseLeave=${()=>setHot(null)}>
        ${yt.map(v=>html`<g key=${v}><line x1=${L} x2=${W-R} y1=${yy(v)} y2=${yy(v)} class="ov-grid"/><text x=${L-6} y=${yy(v)+4} text-anchor="end" class="ov-bl">${nf(0,0).format(v/unit)}</text></g>`)}
        <text x=${L-6} y=${T-3} text-anchor="end" class="ov-bl">${uL}</text>
        ${P.ticks.map(([x,l])=>html`<text key=${x} x=${xx(x)} y=${H-8} text-anchor="middle" class="ov-bl">${l}</text>`)}
        ${P.ser.map(s=>{const sol=s.pts.filter(p=>!p[3]),pp=s.pts.find(p=>p[3]),lst=sol[sol.length-1],xy=p=>xx(p[0]).toFixed(1)+','+yy(p[1]).toFixed(1);
          return html`<g key=${s.name}><polyline points=${sol.map(xy).join(' ')} fill="none" stroke=${s.col} stroke-width=${s.w} stroke-linejoin="round"/>
            ${pp&&lst?html`<polyline points=${xy(lst)+' '+xy(pp)} fill="none" stroke=${s.col} stroke-width=${s.w} stroke-dasharray="4 4"/><circle cx=${xx(pp[0])} cy=${yy(pp[1])} r="4" fill="#fff" stroke=${s.col} stroke-width="2"/>`:null}</g>`;})}
        ${g==='mo'?P.ser.map(s=>s.pts.filter(p=>!p[3]).map(p=>html`<circle key=${s.name+p[0]} cx=${xx(p[0])} cy=${yy(p[1])} r="3" fill=${s.col}/>`)):null}
        ${hot?html`<line x1=${xx(hot.x)} x2=${xx(hot.x)} y1=${T} y2=${H-B} class="ov-ref" style=${{stroke:'#55615F'}}/>${hot.rows.map(r=>html`<circle key=${r.s.name} cx=${xx(r.p[0])} cy=${yy(r.p[1])} r="4" fill="#fff" stroke=${r.s.col} stroke-width="2"/>`)}`:null}
      </svg>
      <div class="ov-tip" aria-live="polite">${hot?hot.rows.map(r=>html`<span key=${r.s.name}><i style=${{background:r.s.col}}></i>${r.p[2]}: <b>${mS(r.p[1])}</b></span>`)
        :html`${P.ser.length>1?P.ser.map(s=>html`<span key=${s.name}><i style=${{background:s.col}}></i>${s.name}</span>`):null}${P.ser.some(s=>s.pts.some(p=>p[3]))?html`<span><i class="dash"></i>Kỳ chưa trọn, đến ${AS_OF}</span>`:null}`}</div></div>
      ${REAL&&g!=='mo'&&pr!=='XCG'?html`<p class="ov-note">Con người chưa có ngày phát sinh: phí mỗi kỳ chia đều theo ngày làm việc.</p>`:null}
    </div></section>`;
}

/* ---------- Ghép phần tổng quan ---------- */
function OvTop({M,flt,inScope}){
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company]);
  const A=useMemo(()=>ovAgg(M,pred),[M,pred]);
  return html`<${OvKpis} M=${M} A=${A} />`;
}
function OvBottom({M,flt,setFlt,onOpen,inScope}){
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company]);
  const A=useMemo(()=>ovAgg(M,pred),[M,pred]);
  return html`<div class="ov-row"><${OvShare} M=${M} A=${A} flt=${flt} setFlt=${setFlt} /><${OvTrend} M=${M} flt=${flt} inScope=${inScope} /></div>
    <${OvCompletion} M=${M} A=${A} flt=${flt} setFlt=${setFlt} onOpen=${onOpen} />
    <${OvGrowth} M=${M} A=${A} flt=${flt} setFlt=${setFlt} onOpen=${onOpen} />
    <${CttvGrid} M=${M} A=${A} pred=${pred} onOpen=${onOpen} />`;
}
