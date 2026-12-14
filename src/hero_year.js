
/* ---------- Xem theo tuần (52 tuần chia theo tháng) và theo tháng (12 tháng) ----------
   Tốc độ theo kế hoạch: tuần = kế hoạch tháng ÷ số tuần của tháng (gãy khúc theo tháng); tháng = kế hoạch từng tháng.
   Đường vàng: bình quân mỗi tuần (hoặc mỗi tháng) tính lũy kế từ đầu năm tới kỳ đang xem.
   Phí các tháng trước, phí theo tuần là số giả lập; kế hoạch từng tháng theo lịch phân khai năm của BIC. */
function YearPane({M,X,mode,cur,setCur,scopeName,single,flt,setFlt,onOpen}){
  const S=M.syn,WK=S.wk,isW=mode==='wk',ML=S.MoLast||S.Mo;const [more,setMore]=useState({});const [lab,setLab]=useState(false);
  const svg=useRef(null),drag=useRef(false);
  const Y=useMemo(()=>{const wk=new Float64Array(53),mo=new Float64Array(13),pl=new Float64Array(13);const dims={nv:new Map(),ch:new Map(),co:new Map()};
    const acc=(m,k)=>{let o=m.get(k);if(!o){o={a:new Float64Array(13),p:new Float64Array(13)};m.set(k,o);}return o;};
    for(const c of S.cells){if(!X.pred(c))continue;const w=S.weekOf(c.k);const os=[acc(dims.nv,bigKey(c)),acc(dims.ch,c.ch),acc(dims.co,c.co)];
      for(let m=1;m<=12;m++){const p=c.planY[m];pl[m]+=p;const a=m>ML?0:c.actY[m];mo[m]+=a;for(const o of os){o.a[m]+=a;o.p[m]+=p;}}
      for(let i=1;i<=52;i++)wk[i]+=w[i];}
    return {wk,mo,pl,dims};},[X]);
  const lastW=WK.byM[ML-1]&&WK.byM[ML-1].length?WK.byM[ML-1][WK.byM[ML-1].length-1]:52;const n=isW?52:12,last=isW?lastW:ML,u=isW?'tuần':'tháng',U1=isW?'Tuần':'Tháng';
  const c0=clamp(cur,1,last);const mOf=i=>isW?WK.of[i]:i;
  const val=i=>isW?Y.wk[i]:Y.mo[i];const prate=i=>isW?(WK.mbd[WK.of[i]]>0?Y.pl[WK.of[i]]*WK.bd[i]/WK.mbd[WK.of[i]]:0):Y.pl[i];   // kế hoạch tuần = tổng kế hoạch ngày của các ngày làm việc trong tuần
  let ytd=0,ytdP=0;for(let i=1;i<=c0;i++){ytd+=val(i);ytdP+=prate(i);}
  let annual=0;for(let m=1;m<=12;m++)annual+=Y.pl[m];
  const hasP=annual>0,rate=ytd/c0,prAvg=ytdP/c0,left=n-c0,ratio=ytdP>0?Math.max(0,ytd/ytdP):0,fc=ytd+ratio*(annual-ytdP),needR=annual-ytdP>0?(annual-ytd)/(annual-ytdP)*100:null;   // dự báo năm: các kỳ còn lại giữ đúng tỷ lệ đạt tiến độ hiện tại, nên tuần và tháng cho cùng một kết quả
  const ahead=ytd>=ytdP,curLab=isW?'tuần '+c0+' (thuộc tháng '+mOf(c0)+')':'tháng '+c0,rngLab=isW?'tuần 1–'+c0:'tháng 1–'+c0;
  const lv=r=>r>=100?'ok':r>=90?'warn':'bad';
  // biểu đồ
  const W=1160,H=isW?340:320,L=50,R=16,T=34,B=isW?46:30,bw=(W-L-R)/n,x=i=>L+(i-1)*bw;
  let mx=0;for(let i=1;i<=n;i++){mx=Math.max(mx,prate(i));if(i<=last)mx=Math.max(mx,val(i));}mx=mx||1;const top=mx*1.24,y=v=>H-B-(Math.max(0,v)/top)*(H-T-B);
  const UN=mx>=1e9?{d:1e9,f:mx>=1e11?0:1,t:'tỷ đồng / '+u}:{d:1e6,f:0,t:'triệu đồng / '+u};const uf=v=>nf(UN.f,UN.f).format(v/UN.d);
  const idx=Array.from({length:n},(_,i)=>i+1);
  let step='M'+x(1).toFixed(1)+','+y(prate(1)).toFixed(1);for(let i=1;i<=n;i++){step+=' H'+(x(i)+bw).toFixed(1);if(i<n&&prate(i+1)!==prate(i))step+=' V'+y(prate(i+1)).toFixed(1);}
  // Đường vàng phải so được trực tiếp với đường kế hoạch của chính tháng đó:
  // tuần = bình quân tuần tính từ tuần đầu của tháng (cùng cách với "bình quân ngày từ đầu tháng"); tháng = phí của chính tháng đó.
  const w0=i=>isW?WK.byM[WK.of[i]-1][0]:i;const mAvg=i=>{let s=0;for(let j=w0(i);j<=i;j++)s+=val(j);return s/(i-w0(i)+1);};
  const tr=[];for(let i=1;i<=c0;i++)tr.push([i,mAvg(i)]);
  const pAvg=i=>{let s=0;for(let j=w0(i);j<=i;j++)s+=prate(j);return s/(i-w0(i)+1);};const cm=mOf(c0),cw0=w0(c0),ck=c0-cw0+1,cAvg=mAvg(c0),cPr=isW?pAvg(c0):prate(c0);
  const at=e=>{const el=svg.current;if(!el)return c0;const r=el.getBoundingClientRect();const vx=(e.clientX-r.left)/Math.max(1,r.width)*W;return clamp(Math.floor((vx-L)/bw)+1,1,last);};
  const hd={onPointerDown:e=>{e.preventDefault();drag.current=true;try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}},
    onPointerMove:e=>{if(drag.current){const d=at(e);if(d!==c0)setCur(d);}},onPointerUp:()=>{drag.current=false;},onPointerCancel:()=>{drag.current=false;},
    onKeyDown:e=>{if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();setCur(Math.max(1,c0-1));}else if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();setCur(Math.min(last,c0+1));}else if(e.key==='Home'){e.preventDefault();setCur(1);}else if(e.key==='End'){e.preventDefault();setCur(last);}}};
  const dl=(isW?'Bình quân tuần của tháng '+cm+': ':'Phí tháng '+c0+': ')+mS(cAvg),dw=dl.length*6.3+20,dx=x(c0)+bw/2,dy=y(cAvg),pl2=dx+16+dw>W-R,px=pl2?dx-16-dw:dx+16;
  const pLabY=y(prate(Math.min(n,last+1)))-8;
  let dty=dy-26;for(const o of [-26,26,-50,50]){const c=dy+o;if(c>T+12&&c<H-B-12&&Math.abs(c-pLabY)>20){dty=c;break;}}
  if(isW)dty=T-6;   // tuần: đặt nhãn lên mép trên, không che số trên cột
  // ba chiều, lũy kế tới hết tháng của kỳ đang xem
  const mTo=mOf(c0);const DCOL=single?[['nv','Nghiệp vụ'],['ch','Kênh bán']]:[['nv','Nghiệp vụ'],['ch','Kênh bán'],['co','CTTV']];
  const labOf=(d,k)=>d==='co'?M.coById.get(k).name.replace(/^BIC /,''):d==='nv'?bigKeyLabel(M,k):k;
  const clickOf=(d,k)=>d==='co'?()=>onOpen(k):d==='nv'?()=>setFlt({...flt,product:k.split('|')[0]}):()=>setFlt({...flt,channel:flt.channel===k?'':k});
  const dimRows=d=>{const rows=[];for(const [k,o] of Y.dims[d]){let a=0,p=0;for(let m=1;m<=mTo;m++){a+=o.a[m];p+=o.p[m];}if(!(p>0)||p<ytdP*0.002||(d==='ch'&&HIDE_CH.has(k)))continue;rows.push({k,label:labOf(d,k),a,p,diff:a-p,r:a/p*100});}return rows.sort((q,w)=>q.diff-w.diff);};
  const D3=Object.fromEntries(DCOL.map(([k])=>[k,dimRows(k)]));const dimName=k=>k==='co'?'CTTV':k==='nv'?'nghiệp vụ':'kênh bán';
  return html`
    ${hasP?html`<div class="yk">
      <div class=${'yk-t '+(ahead?'ok':'bad')} title=${'Phí lũy kế '+rngLab+' ÷ kế hoạch lũy kế '+mS(ytdP)}><span>Lũy kế ${rngLab}</span><b>${mS(ytd)}</b><i class="yk-bar"><em style=${{width:clamp(ytd/Math.max(ytd,ytdP)*100,0,100)+'%'}}></em><u style=${{left:clamp(ytdP/Math.max(ytd,ytdP)*100,0,100)+'%'}}></u></i><small>${pct(ytd/ytdP*100)} KH lũy kế</small></div>
      <div class=${'yk-t '+(val(c0)<prate(c0)?'bad':'ok')}><span>${U1} ${c0}</span><b>${mS(val(c0))}</b><small>KH ${mS(prate(c0))} · <span class="num">${signM(val(c0)-prate(c0))}</span></small></div>
      <div class=${'yk-t '+(ahead?'ok':'bad')}><span>${ahead?'Vượt tiến độ':'Hụt tiến độ'}</span><b>${mS(Math.abs(ytd-ytdP))}</b><small>so KH lũy kế</small></div>
      <div class=${'yk-t '+(fc>=annual?'ok':'bad')} title="Dự báo = phí lũy kế + kế hoạch các kỳ còn lại × tỷ lệ đạt hiện tại"><span>Dự báo năm ${S.Y}</span><b>${mS(fc)}</b><small>${pct(fc/annual*100)} KH năm ${mS(annual)}</small></div>
    </div>`:html`<p class="hx-n">Chưa có kế hoạch cho phạm vi đang chọn.</p>`}
    <div class="hero-grid yr">
      <div class="hero-chart"><svg ref=${svg} class=${'hchart '+(isW?'ywk':'ymo')} viewBox=${'0 0 '+W+' '+H} role="img" aria-label=${'Phí từng '+u+' năm '+S.Y+' so với tốc độ theo kế hoạch. Lũy kế đến hết '+curLab+': '+money(ytd)+(hasP?', bằng '+pct(ytd/ytdP*100)+' kế hoạch lũy kế':'')}>
        <defs><pattern id="hc-h2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#E3EFEC"/><rect width="2.5" height="6" fill="#B7D6D0"/></pattern></defs>
        ${[0.25,0.5,0.75,1].map(k=>html`<g key=${k}><line class="grid" x1=${L} x2=${W-R} y1=${y(mx*k)} y2=${y(mx*k)}/><text class="ax" x=${L-6} y=${y(mx*k)+4} text-anchor="end">${uf(mx*k)}</text></g>`)}
        ${isW?WK.byM.map((ws,mi)=>html`<g key=${mi}>${mi%2?html`<rect class="mband" x=${x(ws[0])} y=${T} width=${bw*ws.length} height=${H-T-B}/>`:null}
          <text class=${'mlab'+(mi+1===mOf(c0)?' cur':'')} x=${x(ws[0])+bw*ws.length/2} y=${H-8} text-anchor="middle">Tháng ${mi+1}</text>
          ${mi?html`<line class="msep" x1=${x(ws[0])} x2=${x(ws[0])} y1=${T} y2=${H-20}/>`:null}</g>`):null}
        ${idx.map(i=>{const v=i<=c0?val(i):0,g=bw*(isW?0.16:0.2),pr=prate(i);
          return html`<g key=${i}>${i===c0?html`<rect class="curbg" x=${x(i)} y=${T} width=${bw} height=${H-T-B}/>`:null}
            ${i<=c0&&v>0?html`<rect class=${'b-'+(pr>0?lv(v/pr*100):'ok')+(S.srcMonth&&mOf(i)===S.Mo&&S.Y===Number(String(M.period).slice(0,4))?' srcb':'')} x=${x(i)+g} y=${y(v)} width=${bw-2*g} height=${Math.max(0,y(0)-y(v))} rx="1.5"/>`
              :i>c0&&i<=last&&ratio>0&&pr>0?html`<rect class="b-fc2" x=${x(i)+g} y=${y(pr*ratio)} width=${bw-2*g} height=${y(0)-y(pr*ratio)} rx="1.5"/>`:null}
            <text class=${(isW?'wkn':'ax')+(i===c0?' cur':'')} x=${x(i)+bw/2} y=${isW?H-B+12:H-9} text-anchor="middle">${isW?i:'Tháng '+i}</text></g>`;})}
        <path class="pstep" d=${step}/>
        <polyline class="trend" fill="none" points=${tr.map(([i,v])=>(x(i)+bw/2).toFixed(1)+','+y(v).toFixed(1)).join(' ')}/>
        ${idx.filter(i=>i<=c0&&val(i)>0&&(!isW||lab||i===c0)).map(i=>isW?html`<text key=${i} class=${'bv rot'+(i===c0?' cur':'')} transform=${'rotate(-90 '+(x(i)+bw/2+3.5).toFixed(1)+' '+(y(val(i))-4).toFixed(1)+')'} x=${(x(i)+bw/2+3.5).toFixed(1)} y=${(y(val(i))-4).toFixed(1)}>${uf(val(i))}</text>`
          :html`<text key=${i} class=${'bv'+(i===c0?' cur':'')} x=${x(i)+bw/2} y=${y(val(i))-5} text-anchor="middle">${uf(val(i))}</text>`)}
        ${idx.filter(i=>i<=last).map(i=>html`<rect key=${i} class="hitc" x=${x(i)} y=${T} width=${bw} height=${H-T-B} onClick=${()=>setCur(i)} ...${ovTipP(()=>({t:isW?'Tuần '+i+' · tháng '+mOf(i):'Tháng '+i+'/'+S.Y,rows:[['Phí '+u,mS(val(i))],[(PLAN_REF?'Mốc':'Kế hoạch')+' '+u,mS(prate(i))],prate(i)>0?['% kế hoạch',pct(val(i)/prate(i)*100),val(i)>=prate(i)?'up':'dn']:null],note:(isW?'Kế hoạch tuần = kế hoạch tháng '+mOf(i)+' ('+mS(Y.pl[mOf(i)])+') × '+WK.bd[i]+' ngày làm việc của tuần ÷ '+WK.mbd[mOf(i)]+' ngày làm việc của tháng. ':'')+'Bấm để xem tại '+u+' này.'}))}></rect>`)}
        ${last<n?html`<text class="lab pl" x=${W-R-4} y=${pLabY} text-anchor="end">Chỉ có kế hoạch · chưa có số phí</text>`:null}
        <g class="dotlab" style=${{cursor:'help',pointerEvents:'all'}} ...${ovTipP(()=>isW?{t:'Bình quân tuần của tháng '+cm,rows:[['Phí tuần '+cw0+(ck>1?'–'+c0:''),mS(cAvg*ck)],['÷ Số tuần đã qua trong tháng',String(ck)],['= Bình quân tuần',mS(cAvg)],[(PLAN_REF?'Mốc':'Kế hoạch')+' bình quân tuần',mS(cPr)]],note:'Tính từ tuần đầu của tháng '+cm+' tới tuần '+c0+'.'}:{t:'Phí tháng '+c0,rows:[['Phí tháng '+c0,mS(cAvg)],[(PLAN_REF?'Mốc':'Kế hoạch')+' tháng',mS(cPr)],cPr>0?['% kế hoạch',pct(cAvg/cPr*100),cAvg>=cPr?'up':'dn']:null]})}><rect x=${px} y=${dty-11} width=${dw} height="22" rx="11"/><text x=${px+dw/2} y=${dty+4} text-anchor="middle">${dl}</text></g>
        <g class="handle" role="slider" tabIndex="0" aria-label=${U1+' đang xem. Kéo hoặc dùng phím mũi tên để đổi.'} aria-valuemin="1" aria-valuemax=${last} aria-valuenow=${c0} aria-valuetext=${U1+' '+c0} ...${hd}>
          <circle class="hit" cx=${dx} cy=${dy} r="17"/><path class="grip" d=${'M'+(dx-11)+','+dy+' l5,-4.5 v9 z M'+(dx+11)+','+dy+' l-5,-4.5 v9 z'}/><circle class="dot" cx=${dx} cy=${dy} r="6"/></g>
        <text class="ax un" x="2" y=${T-14}>${UN.t}</text>
      </svg>
      <p class="hlg"><span><i class="sq up"></i>Đạt kế hoạch</span><span><i class="sq mid"></i>90–100%</span><span><i class="sq dn"></i>Dưới 90%</span><span><i class="ln pl"></i>Kế hoạch</span><span><i class="ln tr"></i>${isW?'Bình quân tuần':'Phí tháng'}</span><span><i class="sq fc"></i>Dự kiến</span>${S.srcMonth?html`<span><i class="sq srcb"></i>Viền đậm: tổng tháng khớp tệp BIC; các cột khác là mô phỏng</span>`:null}${isW?html`<button type="button" class="linkish labtg" aria-pressed=${lab?'true':'false'} onClick=${()=>setLab(!lab)}>${lab?'Chỉ hiện số tuần đang xem':'Hiện số trên mọi cột'}</button>`:null}</p></div>
    </div>
    <ol class="mstrip" aria-label=${'Từng tháng năm '+S.Y+': phí so với kế hoạch tháng'}>${Array.from({length:12},(_,i)=>i+1).map(m=>{const has=m<=ML,r=has&&Y.pl[m]>0?Y.mo[m]/Y.pl[m]*100:null;
      return html`<li key=${m} class=${(has&&r!=null?lv(r):'fut')+(m===mTo?' cur':'')}><span>Tháng ${m}${isW?html`<i>tuần ${WK.byM[m-1][0]}–${WK.byM[m-1][WK.byM[m-1].length-1]}</i>`:null}</span><b>${r!=null?pct(r,0):'—'}</b><small>${has?mS(Y.mo[m])+' / KH '+mS(Y.pl[m]):'Chỉ có kế hoạch · '+mS(Y.pl[m])}</small></li>`;})}</ol>

    <div class="drill"><h3>Lũy kế 1–${mTo}/${S.Y} so kế hoạch</h3>
      <div class="dcols">${DCOL.map(([k,t])=>{const rows=D3[k],show=more[k]?rows:rows.slice(0,5),mxr=Math.max(...rows.map(r=>Math.max(r.a,r.p)),1);
        return html`<div key=${k} class="dcol"><h4>${t}<span>${rows.filter(r=>r.diff<0).length} hụt tiến độ · ${rows.filter(r=>r.diff>=0).length} đạt hoặc vượt</span></h4>
          <p class="colh yr" aria-hidden="true"><span></span><span>Phí · vạch = KH</span><span>Chênh</span><span>% KH</span></p>
          ${show.map(r=>html`<button type="button" key=${r.k} class="dr yr" onClick=${clickOf(k,r.k)} aria-label=${r.label+': phí lũy kế '+money(r.a)+', kế hoạch lũy kế '+money(r.p)+', bằng '+pct(r.r,0)}>
            <span class="nm">${r.label}</span><span class="tk" aria-hidden="true"><i class=${r.diff<0?'bad':'ok'} style=${{width:clamp(r.a/mxr*100,0,100)+'%'}}></i><u style=${{left:clamp(r.p/mxr*100,0,100)+'%'}}></u></span>
            <span class=${'df num '+(r.diff<0?'bad':'ok')}>${signM(r.diff)}</span><span class="pc">${pct(r.r,0)}</span></button>`)}
          ${rows.length>5?html`<button type="button" class="linkish" onClick=${()=>setMore({...more,[k]:!more[k]})}>${more[k]?'Thu gọn':'Xem cả '+rows.length+' dòng'}</button>`:null}</div>`;})}</div></div>
    ${REAL?null:html`<p class="fine3"><b>Có kỳ mô phỏng.</b> Phí các tháng khác, phí theo tuần và kế hoạch chi tiết là dữ liệu mô phỏng.</p>`}`;
}

/* ---------- Phí so với kỳ trước: ba phép so, mỗi phép hai thanh có số ---------- */
function PrevCompare({M,pred,cls,scopeName}){
  const S=M.syn;const X=useMemo(()=>{let cur=0,pm=0,ly=0,ytd=0,ytdLy=0;
    for(const c of S.cells){if(!pred(c))continue;const h=S.hist.get(c.k)||[];cur+=c.act;pm+=h[24+S.Mo-2]||0;ly+=h[12+S.Mo-1]||0;ytd+=c.act;ytdLy+=h[12+S.Mo-1]||0;for(let m=1;m<S.Mo;m++){ytd+=h[24+m-1]||0;ytdLy+=h[12+m-1]||0;}}
    return {cur,pm,ly,ytd,ytdLy};},[M,pred]);
  const mN='Tháng '+S.Mo+'/'+S.Y,mP='Tháng '+S.pM+'/'+S.pY,mL='Tháng '+S.Mo+'/'+(S.Y-1),yN='Tháng 1–'+S.Mo+'/'+S.Y,yL='Tháng 1–'+S.Mo+'/'+(S.Y-1);
  const rows=[{k:'pm',t:'So với tháng liền trước',a:X.cur,b:X.pm,la:mN,lb:mP},{k:'ly',t:'So với cùng kỳ năm trước',a:X.cur,b:X.ly,la:mN,lb:mL},{k:'ytd',t:'Lũy kế từ đầu năm so với cùng kỳ năm trước',a:X.ytd,b:X.ytdLy,la:yN,lb:yL}].filter(r=>r.b>0);
  const d=r=>(r.a-r.b)/r.b*100;const w=r=>(d(r)>=0?'cao hơn ':'thấp hơn ')+nf(1,1).format(Math.abs(d(r)))+'%';
  if(!rows.length)return html`<${Card} id="h-prev" cls=${cls} icon=${DI.trend} title="Mô phỏng so cùng kỳ"><p class="empty">Chưa có số kỳ trước cho phạm vi đang chọn.</p><//>`;
  return html`<${Card} id="h-prev" cls=${cls} icon=${DI.trend} title="Mô phỏng so cùng kỳ: phí tháng này so với kỳ trước" right=${html`<${SynTag} on=${true} />`}>
    <p class="pv-say">${scopeName}: phí ${mN.toLowerCase()} ${rows.map(r=>r.k==='pm'?w(r)+' '+mP.toLowerCase():r.k==='ly'?w(r)+' '+mL.toLowerCase():'lũy kế '+S.Mo+' tháng '+w(r)+' cùng kỳ '+(S.Y-1)).join('; ')}.</p>
    <div class="pvc">${rows.map(r=>{const mx=Math.max(r.a,r.b,1),up=d(r)>=0;return html`<div key=${r.k} class="pv">
      <p class="pv-t"><span>${r.t}</span><b class=${'pv-d '+(up?'ok':'bad')}>${up?'▲ cao hơn':'▼ thấp hơn'} ${nf(1,1).format(Math.abs(d(r)))}% · ${signM(r.a-r.b)}</b></p>
      <div class="pv-b"><span class="lb">${r.la}</span><span class="tk" aria-hidden="true"><i class="a" style=${{width:clamp(r.a/mx*100,0,100)+'%'}}></i></span><b>${mS(r.a)}</b></div>
      <div class="pv-b prev"><span class="lb">${r.lb}</span><span class="tk" aria-hidden="true"><i style=${{width:clamp(r.b/mx*100,0,100)+'%'}}></i></span><b>${mS(r.b)}</b></div></div>`;})}</div>
    <p class="cap"><b>Có kỳ mô phỏng.</b> Phí ${mN.toLowerCase()} khớp tệp BIC bàn giao; phí các tháng trước và năm ${S.Y-1} là dữ liệu mô phỏng. Chưa dùng để kết luận tăng trưởng.</p><//>`;
}
