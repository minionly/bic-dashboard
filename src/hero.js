/* ================= Bản 28 · Xu hướng doanh thu so với line ngày (theo góp ý của anh Tuấn, BIC) =================
   Hai khái niệm dùng thống nhất trên cả thẻ:
   - LINE NGÀY = kế hoạch tháng ÷ số ngày làm việc của tháng.
   - BÌNH QUÂN NGÀY = phí lũy kế từ đầu tháng tới ngày đang xem ÷ số ngày làm việc đã qua.
   Kế hoạch theo kênh, theo nghiệp vụ, phần tái tục và làm mới, chuỗi theo ngày: đều GIẢ LẬP (xem buildSyn). */
function synSeriesC(M,pred,keyFn,comp){const n=M.syn.nDays,out=new Map();const fld=comp==='renew'?'ddR':comp==='new'?'ddN':comp==='unc'?'ddU':'dd';
  for(const c of M.syn.cells){if(!c.dd||!pred(c))continue;const k=keyFn(c);let a=out.get(k);if(!a){a=new Float64Array(n+1);out.set(k,a);}const s=c[fld];for(let d=1;d<=n;d++)a[d]+=s[d];}return out;}
function planBy(M,pred,keyFn){const out=new Map();for(const c of M.syn.cells){if(!pred(c))continue;const k=keyFn(c);out.set(k,(out.get(k)||0)+c.plan);}return out;}
function sumTo(a,D){let t=0;for(let d=1;d<=D;d++)t+=a[d];return t;}
function paceOf(M,s,P,D){const S=M.syn,N=S.wdN,el=S.wdTo(D),rem=N-el,mtd=sumTo(s,D);const ok=rem<=0||el>=(S.minWD||5);   // dự báo chỉ tính từ ngày làm việc thứ 5
  const rate=el?mtd/el:0,fc=el?mtd*N/el:mtd,line=P>0?P/N:null,need=P>0&&rem>0?(P-mtd)/rem:null;
  return {mtd,rate,day:s[D]||0,line,fc,ok,P,pctFc:P>0?fc/P*100:null,gap:P>0?P-fc:null,need,add:P>0&&rem>0?(P-fc)/rem:null,diff:line!=null?rate-line:null,vsLine:line>0?rate/line*100:null,el,rem,N};}
const mS=v=>Math.abs(v)<500?'0 đồng':Math.abs(v)<1e6?nf(0,0).format(Math.round(v/1e3))+' nghìn':moneyShort(v);
const COMP_T={all:'Tổng phí',renew:'Phí tái tục',new:'Phí làm mới'};
const COMP_S={all:'tổng phí',renew:'tái tục',new:'làm mới'};
const askAI=q=>{try{window.dispatchEvent(new CustomEvent('bic-ask',{detail:q}));}catch(e){}};
const signM=v=>(v>0?'+':v<0?MINUS:'')+mRate(Math.abs(v));

/* ---------- Gợi ý của trợ lý AI ngay tại thẻ ----------
   AI chỉ nhận các số do code đã tính (đúng các số đang hiện trên thẻ) và viết lời.
   Dòng nào có số hoặc tên công ty không khớp bảng số liệu thì bị bỏ, không hiển thị. Không có Claude thì không hiện nút. */
function useAIReady(){const [ok,setOk]=useState(false);useEffect(()=>{let live=true;const chk=()=>Promise.resolve(AIcap.get()).then(s=>{if(live)setOk(!!s);}).catch(()=>{});chk();const un=AIgate.sub(chk);return()=>{live=false;un();};},[]);return ok;}
const AIN_NUM=/(\d+(?:[.,]\d+)*)\s*(tỷ|triệu|nghìn|điểm|%)/g;
function ainNums(t){const out=new Set();let m;const re=new RegExp(AIN_NUM.source,'g');while((m=re.exec(String(t||''))))out.add(m[1]+m[2]);return out;}
function aiNoteCheck(text,facts,names){const ok=ainNums(facts);ok.add('100%');const lines=[];let dropped=0;const ns=[...names];
  for(let ln of String(text||'').split(/\n+/)){ln=ln.replace(/^\s*(?:[-•*–]|\d+[.)])\s*/,'').replace(/\*\*/g,'').replace(/^#+\s*/,'').trim();if(ln.length<8)continue;
    const bad=[...ainNums(ln)].some(k=>!ok.has(k))||namesInText(ln).some(n=>!names.has(n)&&!ns.some(x=>n.startsWith(x)||x.startsWith(n)));
    if(bad){dropped++;continue;}lines.push(ln);}
  return {lines:lines.slice(0,7),dropped};}
const AIN_RULES='Bạn là trợ lý tham mưu kinh doanh bán lẻ bảo hiểm phi nhân thọ của BIC. Người đọc là lãnh đạo khối bán lẻ và giám đốc các công ty thành viên.\n'+
  'QUY TẮC BẮT BUỘC\n'+
  '1. Chỉ dùng con số có trong phần SỐ LIỆU, chép đúng từng chữ số và đơn vị. Không cộng trừ nhân chia ra số mới, không làm tròn lại, không thêm số nào ngoài bảng.\n'+
  '2. Chỉ nhắc tên công ty có trong SỐ LIỆU, viết đúng như trong đó.\n'+
  '3. Không bịa tên khách hàng, đại lý, đối tác, chương trình khuyến mại, chính sách phí hay hoa hồng. Điều gì chưa có trong SỐ LIỆU thì viết là cần đơn vị xác minh.\n'+
  '4. "Mục tiêu ngày" = kế hoạch tháng ÷ số ngày làm việc của tháng. "Bình quân ngày" = phí lũy kế từ đầu tháng ÷ số ngày làm việc đã qua. Dùng đúng hai tên gọi này.\n'+
  '4b. Số theo ngày, kế hoạch chi tiết theo nghiệp vụ và kênh, dự báo là DỮ LIỆU MÔ PHỎNG để minh họa: câu đầu tiên phải nhắc điều này bằng đúng cụm "theo dữ liệu mô phỏng". Không suy diễn quan hệ đối tác, cách bán hay nguyên nhân từ các số này.\n'+
  '5. Không khẳng định nguyên nhân. Nếu nêu lý do thì viết dạng "có thể" và kèm cách kiểm chứng.\n'+
  '6. Chỉ đề xuất việc người làm được; không tuyên bố đã gửi, đã giao hay cam kết kết quả.\n'+
  '7. Tiếng Việt tự nhiên, câu ngắn, chủ động, giọng báo cáo cho lãnh đạo. Không mở bài, không kết bài, không markdown, không in đậm, không ký hiệu đầu dòng nào khác ngoài "- ".\n'+
  'ĐỊNH DẠNG: mỗi dòng bắt đầu bằng "- ", tối đa 45 chữ một dòng, đúng số dòng nhiệm vụ yêu cầu.';
function AiNote({label,k,build}){
  const ok=useAIReady();const [st,setSt]=useState({s:'idle'});const ctl=useRef(null);
  useEffect(()=>{if(ctl.current){ctl.current.abort();ctl.current=null;}setSt({s:'idle'});},[k]);
  useEffect(()=>()=>{if(ctl.current)ctl.current.abort();},[]);
  if(!ok)return null;
  const stop=()=>{if(ctl.current){ctl.current.abort();ctl.current=null;}setSt({s:'idle'});};
  const run=async again=>{const b=build();if(ctl.current)ctl.current.abort();const c=new AbortController();ctl.current=c;setSt({s:'run'});
    try{const r=await withTimeout(aiText(AIN_RULES+'\n\n'+b.task+'\n\nSỐ LIỆU (code đã tính, '+b.asof+')\n'+b.facts,{signal:c.signal,cache:again!==true}),90000);
      if(c.signal.aborted)return;const v=aiNoteCheck(r&&r.text,b.facts,new Set(b.names));
      setSt(v.lines.length?{s:'done',lines:v.lines,dropped:v.dropped,at:nowVN()}:{s:'err',e:{code:'empty_completion'}});}
    catch(e){if(c.signal.aborted||(e&&e.code==='cancelled'))return;setSt({s:'err',e:e||{}});}};
  return html`<div class="ainote">
    ${st.s==='idle'?html`<button type="button" class="aib" onClick=${()=>run(false)}><span class="ai-i" aria-hidden="true">${DI.spark}</span><span>${label}</span></button>`:null}
    ${st.s==='run'?html`<div class="ain-run" role="status"><p class="ain-h"><span class="ai-i" aria-hidden="true">${DI.spark}</span>Trợ lý AI đang viết từ các số ở trên</p><i></i><i></i><i></i><button type="button" class="linkish" onClick=${stop}>Dừng</button></div>`:null}
    ${st.s==='done'?html`<div class="ain-out"><p class="ain-h"><span class="ai-i" aria-hidden="true">${DI.spark}</span>Gợi ý của trợ lý AI</p>
      <ul>${st.lines.map((l,i)=>html`<li key=${i}>${l}</li>`)}</ul>
      <p class="ain-f">Viết lúc ${st.at}. Số lấy từ bảng do code tính ở trên; phần lời là gợi ý, đơn vị cần kiểm chứng trước khi áp dụng.${st.dropped?' Đã bỏ '+st.dropped+' dòng vì có số hoặc tên không khớp bảng.':''} <button type="button" class="linkish" onClick=${()=>run(true)}>Viết lại</button></p></div>`:null}
    ${st.s==='err'?html`<p class="ain-err" role="alert">${errCopy(st.e)} ${PERMANENT.has(st.e&&st.e.code)?null:html`<button type="button" class="linkish" onClick=${()=>run(true)}>Thử lại</button>`}</p>`:null}
  </div>`;
}

/* ---------- Biểu đồ: cột phí từng ngày, line ngày, đường bình quân ngày; kéo chấm vàng hoặc bấm một ngày để xem lại ---------- */
function HeroChart({M,sAll,sRen,D,setD,pace,view,allLab}){
  const S=M.syn,n=S.nDays,W=820,H=350,L=46,R=16,T=30,B=28,bw=(W-L-R)/n;
  const svg=useRef(null),drag=useRef(false);
  const dayAt=e=>{const el=svg.current;if(!el)return D;const r=el.getBoundingClientRect();const vx=(e.clientX-r.left)/Math.max(1,r.width)*W;return clamp(view==='cum'?Math.round((vx-L)/bw):Math.floor((vx-L)/bw)+1,1,n);};
  const hd={onPointerDown:e=>{e.preventDefault();drag.current=true;try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}},
    onPointerMove:e=>{if(drag.current){const d=dayAt(e);if(d!==D)setD(d);}},
    onPointerUp:()=>{drag.current=false;},onPointerCancel:()=>{drag.current=false;},
    onKeyDown:e=>{if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();setD(Math.max(1,D-1));}else if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();setD(Math.min(n,D+1));}else if(e.key==='Home'){e.preventDefault();setD(1);}else if(e.key==='End'){e.preventDefault();setD(n);}}};
  const days=Array.from({length:n},(_,i)=>i+1);
  const handle=(cx,cy)=>html`<g class="handle" role="slider" tabIndex="0" aria-label="Ngày đang xem. Kéo hoặc dùng phím mũi tên để đổi ngày." aria-valuemin="1" aria-valuemax=${n} aria-valuenow=${D} aria-valuetext=${'Ngày '+dLab(M,D)} ...${hd}>
    <circle class="hit" cx=${cx} cy=${cy} r="17"/><path class="grip" d=${'M'+(cx-11)+','+cy+' l5,-4.5 v9 z M'+(cx+11)+','+cy+' l-5,-4.5 v9 z'}/><circle class="dot" cx=${cx} cy=${cy} r="6"/></g>`;
  const x=d=>L+(d-1)*bw,P=pace.P;
  if(view==='cum'){
    const cum=[0];for(let d=1;d<=n;d++)cum.push(cum[d-1]+(d<=D?sAll[d]:0));const fc=[];let v=cum[D];if(pace.ok)for(let d=D;d<=n;d++){if(d>D&&S.isWD(d))v+=pace.rate;fc.push([d,v]);}
    const pl=[];for(let d=0;d<=n;d++)pl.push(P?P*S.wdTo(d)/S.wdN:0);const mx=Math.max(P||0,pace.ok?pace.fc:0,cum[D])||1,top=mx*1.1,y=u=>H-B-(u/top)*(H-T-B),xe=d=>L+d*bw;
    const U=mx>=2e9?{d:1e9,f:mx>=2e10?0:1,t:'tỷ đồng'}:{d:1e6,f:0,t:'triệu đồng'};const uf=u=>nf(U.f,U.f).format(u/U.d);
    return html`<svg ref=${svg} class=${"hchart"+(REAL?" real":"")} viewBox=${'0 0 '+W+' '+H} role="img" aria-label=${'Phí lũy kế từ '+dLab(M,1)+' đến '+dLab(M,D)+': '+money(cum[D])+(P?'; kế hoạch lũy kế tới ngày này '+money(pl[D]):'')+(pace.ok&&D<n?'. Dự báo hết tháng '+money(pace.fc):'')}>
      ${D<n?html`<rect class="aft" x=${xe(D)} y=${T} width=${xe(n)-xe(D)} height=${H-T-B}/>`:null}
      ${[0.25,0.5,0.75,1].map(k=>html`<g key=${k}><line class="grid" x1=${L} x2=${W-R} y1=${y(mx*k)} y2=${y(mx*k)}/><text class="ax" x=${L-6} y=${y(mx*k)+4} text-anchor="end">${uf(mx*k)}</text></g>`)}
      ${days.filter(d=>d===1||d%5===0||d===n||d===D).map(d=>html`<text key=${d} class=${'ax'+(d===D?' cur':'')} x=${xe(d)} y=${H-9} text-anchor="middle">${d}</text>`)}
      ${P?html`<line class="grid dk" x1=${L} x2=${W-R} y1=${y(P)} y2=${y(P)}/><polyline class="pline" fill="none" points=${pl.map((u,d)=>xe(d).toFixed(1)+','+y(u).toFixed(1)).join(' ')}/>`:null}
      <path class="area" d=${'M'+xe(0)+','+y(0)+' '+cum.slice(0,D+1).map((u,d)=>'L'+xe(d).toFixed(1)+','+y(u).toFixed(1)).join(' ')+' L'+xe(D)+','+y(0)+' Z'}/>
      ${REAL&&sRen?(()=>{const cd=[0];for(let d=1;d<=D;d++)cd.push(cd[d-1]+sRen[d]);return cd[D]<cum[D]-1?html`<path class="area a5" d=${'M'+xe(0)+','+y(0)+' '+cum.slice(0,D+1).map((u,d)=>'L'+xe(d).toFixed(1)+','+y(u).toFixed(1)).join(' ')+' L'+xe(D)+','+y(0)+' Z'}/><path class="area d1" d=${'M'+xe(0)+','+y(0)+' '+cd.map((u,d)=>'L'+xe(d).toFixed(1)+','+y(u).toFixed(1)).join(' ')+' L'+xe(D)+','+y(0)+' Z'}/>`:null;})():null}
      <polyline class="actual" fill="none" points=${cum.slice(0,D+1).map((u,d)=>xe(d).toFixed(1)+','+y(u).toFixed(1)).join(' ')}/>
      <polyline class="fcl" fill="none" points=${fc.map(([d,u])=>xe(d).toFixed(1)+','+y(u).toFixed(1)).join(' ')}/>
      <line class="now" x1=${xe(D)} x2=${xe(D)} y1=${T} y2=${H-B}/>
      ${days.map(d=>html`<rect key=${d} class="hitc" x=${xe(d)-bw/2} y=${T} width=${bw} height=${H-T-B} onClick=${()=>setD(d)}><title>${'Xem tại ngày '+dLab(M,d)}</title></rect>`)}
      <text class="lab ac" x=${Math.min(xe(D)+12,W-R-200)} y=${Math.min(H-B-8,y(cum[D])+18)}>${D<n?'Lũy kế '+dLab(M,D):'Cả tháng'}: ${mS(cum[D])}</text>
      ${D<n&&pace.ok?html`<text class="lab fc" x=${W-R-4} y=${Math.max(T+10,y(pace.fc)-8)} text-anchor="end">Dự báo ${mS(pace.fc)}</text>`:D<n?html`<text class="lab fc" x=${W-R-4} y=${T+12} text-anchor="end">Chưa đủ ${S.minWD} ngày làm việc</text>`:null}
      ${P?html`<text class="lab pl" x=${L+6} y=${y(P)-6}>${PLAN_REF?"Mốc tạm":"KH tháng"} ${mS(P)}</text>`:null}
      ${handle(xe(D),y(cum[D]))}
      <text class="ax un" x="2" y=${T-10}>${U.t}</text>
    </svg>`;}
  let mx=pace.line||0;for(let d=1;d<=D;d++)mx=Math.max(mx,sAll[d]);if(pace.need>0)mx=Math.max(mx,Math.min(pace.need,mx*1.6));
  let hiD=0,loD=0;for(let d=1;d<=D;d++){if(!S.isWD(d)||!(sAll[d]>0))continue;if(!hiD||sAll[d]>sAll[hiD])hiD=d;if(!loD||sAll[d]<sAll[loD])loD=d;}const showLab=d=>allLab||d===D||d===hiD||d===loD;const top=mx*1.2||1,y=u=>H-B-(Math.max(0,u)/top)*(H-T-B);
  const U=mx>=1e9?{d:1e9,f:1,t:'tỷ đồng / ngày'}:{d:1e6,f:0,t:'triệu đồng / ngày'};const uf=v=>nf(U.f,U.f).format(v/U.d);
  const tr=[];{let c=0;for(let d=1;d<=D;d++){c+=sAll[d];const e=S.wdTo(d);if(e>0&&(S.isWD(d)||d===D))tr.push([d,c/e]);}}   // chỉ chấm ở ngày làm việc (và ngày đang xem) để cuối tuần không làm đường nhảy
  const needY=pace.need!=null&&pace.rem>0&&pace.line&&Math.abs(pace.need-pace.line)>pace.line*0.03?y(Math.min(pace.need,top/1.02)):null;const needUp=needY!=null&&pace.need>pace.line;
  const dl='Bình quân ngày: '+mS(pace.rate),dw=dl.length*6.3+20,dx=x(D)+bw/2,dy=y(pace.rate),left=dx+16+dw>W-R;
  const lineLY=pace.line?y(pace.line)+(needUp?15:-6):null,needLY=needY!=null?needY+(needUp?-6:15):null;
  const hit=c=>[lineLY,needLY].some(b=>b!=null&&c+13>b-12&&c-13<b+4)||c<T+11||c>H-B-11;let dty=dy;for(const o of [0,-24,24,-46,46,-68,68]){if(!hit(dy+o)){dty=dy+o;break;}}
  const px=left?dx-16-dw:dx+16;
  return html`<svg ref=${svg} class=${"hchart"+(REAL?" real":"")} viewBox=${'0 0 '+W+' '+H} role="img" aria-label=${'Phí từng ngày từ '+dLab(M,1)+' đến '+dLab(M,D)+'. Bình quân '+money(pace.rate)+' mỗi ngày làm việc'+(pace.line?', mục tiêu ngày '+money(pace.line):'')+'. Riêng ngày '+dLab(M,D)+': '+money(pace.day)}>
    <defs><pattern id="hc-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#E3EFEC"/><rect width="2.5" height="6" fill="#B7D6D0"/></pattern></defs>
    ${days.filter(d=>!S.isWD(d)).map(d=>html`<rect key=${d} class="we" x=${x(d)} y=${T} width=${bw} height=${H-T-B}/>`)}
    ${[0.25,0.5,0.75,1].map(k=>html`<g key=${k}><line class="grid" x1=${L} x2=${W-R} y1=${y(mx*k)} y2=${y(mx*k)}/><text class="ax" x=${L-6} y=${y(mx*k)+4} text-anchor="end">${uf(mx*k)}</text></g>`)}
    ${days.map(d=>{const v=d<=D?sAll[d]:0,r=d<=D?Math.max(0,Math.min(v,sRen[d])):0,g=bw*0.14;
      return html`<g key=${d}>${d===D?html`<rect class="curbg" x=${x(d)} y=${T} width=${bw} height=${H-T-B}/>`:null}${d<=D&&v>0?html`<rect class="b-ren" x=${x(d)+g} y=${y(r)} width=${bw-2*g} height=${Math.max(0,y(0)-y(r))} rx="1.5"/><rect class="b-new" x=${x(d)+g} y=${y(v)} width=${bw-2*g} height=${Math.max(0,y(r)-y(v))} rx="1.5"/>`
        :d>D&&S.isWD(d)&&pace.rate>0&&pace.ok?html`<rect class="b-fc" x=${x(d)+g} y=${y(pace.rate)} width=${bw-2*g} height=${y(0)-y(pace.rate)} rx="1.5"/>`:null}
        <text class=${'ax'+(d===D?' cur':'')} x=${x(d)+bw/2} y=${H-9} text-anchor="middle">${d}</text></g>`;})}
    ${pace.line?html`<line class="pline" x1=${L} x2=${W-R} y1=${y(pace.line)} y2=${y(pace.line)}/>`:null}
    ${needY!=null?html`<line class=${'need '+(needUp?'up':'dn')} x1=${x(D)+bw} x2=${W-R} y1=${needY} y2=${needY}/>`:null}
    <polyline class="trend" fill="none" points=${tr.map(([d,u])=>(x(d)+bw/2).toFixed(1)+','+y(u).toFixed(1)).join(' ')}/>
    ${days.filter(d=>d<=D&&sAll[d]>0&&showLab(d)).map(d=>html`<text key=${d} class=${'bv'+(d===D?' cur':'')} x=${x(d)+bw/2} y=${y(sAll[d])-4} text-anchor="middle">${uf(sAll[d])}</text>`)}
    ${days.map(d=>html`<rect key=${d} class="hitc" x=${x(d)} y=${T} width=${bw} height=${H-T-B} onClick=${()=>setD(d)}><title>${'Xem tại ngày '+dLab(M,d)+(S.isWD(d)?'':S.holOf(d)?' · '+S.holOf(d):' · cuối tuần')}</title></rect>`)}
    ${pace.line?html`<text class="lab pl" x=${W-R-4} y=${lineLY} text-anchor="end">${PLAN_REF?"Mốc tạm/ngày":"Mục tiêu ngày"} ${mS(pace.line)}</text>`:null}
    ${needY!=null?html`<text class=${'lab nd '+(needUp?'up':'dn')} x=${W-R-4} y=${needLY} text-anchor="end">Cần ${mS(Math.max(0,pace.need))}/ngày từ ${dLab(M,Math.min(n,D+1))}</text>`:null}
    ${tr.length?html`<g class="dotlab"><rect x=${px} y=${dty-11} width=${dw} height="22" rx="11"/><text x=${px+dw/2} y=${dty+4} text-anchor="middle">${dl}</text></g>${handle(dx,dy)}`:null}
    <text class="ax un" x="2" y=${T-10}>${U.t}</text>
  </svg>`;
}

function TrendHero({M:M0,flt,setFlt,D:D0,setD:setD0,onOpen,inScope,scopeName,single}){
  const ops=M0.ops;const [per,setPer]=useState(M0.period);const [bf,setBf]=useState(false);const [dLoc,setDLoc]=useState({});
  const [view,setView]=useState('day');const [dim,setDim]=useState(single?'nv':'co');const [selA,setSelA]=useState(null);const [more,setMore]=useState({});const [allLab,setAllLab]=useState(true);const [curY,setCurY]=useState({});
  const isDef=per===M0.period;const n=ops?ops.daysIn(per):M0.syn.nDays;
  const D=clamp(isDef?D0:(dLoc[per]||n),1,n);const setD=d=>{if(isDef)setD0(d);else setDLoc(o=>({...o,[per]:d}));};
  const bfE=!!ops&&bf&&D===n&&ops.view(per,false).late.length>0;   // trạng thái sau nạp bù chỉ có nghĩa khi đang xem ngày cuối tháng
  const M=useMemo(()=>{if(!ops)return M0;const S=ops.view(per,bfE);return S===M0.syn?M0:{...M0,syn:S};},[M0,per,bfE]);
  const S=M.syn;const S0=ops?ops.view(per,false):S;const yr=view==='wk'||view==='mo';
  const X=useMemo(()=>{const pred=c=>matchPC(c,flt)&&inScope(M.coById.get(c.co));const one=cp=>[...synSeriesC(M,pred,()=>1,cp).values()][0]||new Float64Array(n+1);
    return {pred,all:{s:one('all')},renew:{s:one('renew')},new:{s:one('new')},unc:{s:one('unc')},P:[...planBy(M,pred,()=>1).values()].reduce((a,b)=>a+b,0),cells:S.cells.filter(pred)};},[M,flt.product,flt.channel,flt.cluster,flt.company]);
  const V=useMemo(()=>{
    const p=paceOf(M,X.all.s,X.P,D);const N=p.N,el=p.el,rem=p.rem;
    const mt={renew:sumTo(X.renew.s,D),new:sumTo(X.new.s,D),unc:sumTo(X.unc.s,D)};
    // Một bảng duy nhất theo ô CTTV × nghiệp vụ × kênh. Dự báo ô = lũy kế × số ngày làm việc cả tháng ÷ số ngày đã qua.
    const cs=X.cells.map(c=>{const mtd=c.dd?sumTo(c.dd,D):0;const fc=el?mtd*N/el:0;return {c,co:c.co,nv:bigKey(c),ch:c.ch,P:c.plan,mtd,fc,sh:Math.max(0,c.plan-fc),a:0};});
    const byCo=new Map();for(const x of cs){let o=byCo.get(x.co);if(!o){o={id:x.co,P:0,mtd:0,cells:[]};byCo.set(x.co,o);}o.P+=x.P;o.mtd+=x.mtd;o.cells.push(x);}
    const cos=[...byCo.values()];let sumShort=0,unalloc=0;const aNv=new Map(),aCh=new Map();
    for(const o of cos){o.fc=el?o.mtd*N/el:0;o.short=p.ok&&o.P>0?Math.max(0,o.P-o.fc):0;o.a=o.short;sumShort+=o.short;if(!(o.short>0))continue;
      const sw=o.cells.reduce((a,x)=>a+x.sh,0);if(!(sw>0)){unalloc+=o.short;continue;}   // thiếu căn cứ để chia xuống ô: để ở "Chưa phân bổ"
      for(const x of o.cells)if(x.sh>0){x.a=o.short*x.sh/sw;aNv.set(x.nv,(aNv.get(x.nv)||0)+x.a);aCh.set(x.ch,(aCh.get(x.ch)||0)+x.a);}}
    const lst=m=>[...m.entries()].map(([k,a])=>({k,a})).sort((x,y)=>y.a-x.a);
    const dimRows=(key,lab,click)=>{const m=new Map();for(const x of cs){const k=x[key];let o=m.get(k);if(!o){o={k,P:0,mtd:0};m.set(k,o);}o.P+=x.P;o.mtd+=x.mtd;}
      return [...m.values()].map(o=>{const rate=el?o.mtd/el:0,line=o.P>0?o.P/N:null;return {k:o.k,label:lab(o.k),click:click(o.k),p:{rate,line,mtd:o.mtd,P:o.P,diff:line!=null?rate-line:null,vsLine:line>0?rate/line*100:null}};})
        .filter(r=>r.p.line>0&&p.line>0&&(r.p.line>=p.line*0.004||Math.abs(r.p.rate)>=p.line*0.004)&&!(key==='ch'&&HIDE_CH.has(r.k))).sort((a,b)=>a.p.diff-b.p.diff);};
    const drill={nv:dimRows('nv',k=>bigKeyLabel(M,k),k=>()=>setFlt({...flt,product:k.split('|')[0]})),ch:dimRows('ch',k=>k,k=>()=>setFlt({...flt,channel:flt.channel===k?'':k})),co:dimRows('co',k=>M.coById.get(k).name.replace(/^BIC /,''),k=>()=>onOpen(k))};
    // bút toán khác ghi nhận thường trong phạm vi: điều chỉnh âm, lô theo đợt
    let adjN=0,adjV=0;const dayEv=[];for(const c of X.cells)if(c.ev)for(const e of c.ev){if(e.d>D)continue;if(e.ty==='DIEU_CHINH_AM'){adjN++;adjV+=e.v;}if(e.d===D)dayEv.push({...e,ci:c.id});}
    dayEv.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));
    return {p,mt,cs,cos,sumShort,unalloc,nShort:cos.filter(o=>o.short>0).length,nCo:cos.filter(o=>o.P>0).length,alloc:{nv:lst(aNv),ch:lst(aCh),co:cos.filter(o=>o.a>0).sort((x,y)=>y.a-x.a)},drill,adjN,adjV,dayEv};},[X,D]);
  const p=V.p,rem=p.rem,N=p.N,hasP=p.P>0,ended=rem<=0,below=hasP&&p.ok&&p.gap>0;
  const d1=dLab(M,1),dD=dLab(M,D),dNext=dLab(M,Math.min(n,D+1)),dEnd=dLab(M,n),rngTo=d1+'–'+dD,rngLeft=D<n?'từ '+dNext+' đến '+dEnd:'';
  const coShort=id=>M.coById.get(id).name.replace(/^BIC /,'');const labOf=(d,k)=>d==='co'?coShort(k):d==='nv'?bigKeyLabel(M,k):HIDE_CH.has(k)?'Kênh ẩn trong tổng':k;
  const DIMS=single?[['nv','Nghiệp vụ'],['ch','Kênh bán']]:[['co','CTTV'],['nv','Nghiệp vụ'],['ch','Kênh bán']];const dimK=DIMS.some(x=>x[0]===dim)?dim:DIMS[0][0];
  const dimName=k=>k==='co'?'CTTV':k==='nv'?'nghiệp vụ':'kênh bán';const DIMT={nv:'Theo nghiệp vụ',ch:'Theo kênh bán',co:'Theo CTTV'};
  const tabs=(id)=>html`<span class="seg dimseg" role="tablist" aria-label="Chọn chiều xem">${DIMS.map(([k,l])=>html`<button type="button" key=${k} role="tab" id=${id+'-'+k} aria-selected=${dimK===k?'true':'false'} aria-pressed=${dimK===k?'true':'false'} onClick=${()=>{setDim(k);setSelA(null);}}>${l}</button>`)}</span>`;
  const toGo=hasP?Math.max(0,p.P-p.mtd):0;const sysGap=below?p.gap:0;
  const selK=single?(V.alloc.co[0]?{dim:'co',k:V.alloc.co[0].id}:null):selA;
  const det=selK?(()=>{const cs=V.cs.filter(x=>x.a>0&&x[selK.dim]===selK.k);if(!cs.length)return null;const tot=cs.reduce((a,x)=>a+x.a,0);
    const lists=['co','nv','ch'].filter(d=>d!==selK.dim&&!(single&&d==='co')).map(d=>{const m=new Map();for(const x of cs)m.set(x[d],(m.get(x[d])||0)+x.a);return {d,rows:[...m.entries()].sort((a,b)=>b[1]-a[1])};});
    return {...selK,tot,lists,top:[...cs].sort((a,b)=>b.a-a.a).slice(0,3)};})():null;
  // Tham chiếu theo quy mô kế hoạch: cùng nghiệp vụ × kênh, kế hoạch mảng gần nhất, bình quân ngày đang trên mục tiêu ngày của chính mảng đó
  const bench=x=>{let best=null;for(const y of V.cs){if(y.co===x.co||y.nv!==x.nv||y.ch!==x.ch||!(y.P>=x.P*0.4)||!(y.P<=x.P*2.5)||!(p.el>0)||!(y.mtd/p.el>y.P/N))continue;const sc=Math.abs(Math.log(y.P/x.P));if(!best||sc<best.sc)best={y,sc};}return best?best.y:null;};
  const worst=k=>V.drill[k][0],bestOf=k=>V.drill[k][V.drill[k].length-1];
  const names=M.companies.map(c=>c.name);const asofTxt='dữ liệu mô phỏng, xem tại ngày '+dD+'/'+S.Y+', kỳ '+rngTo;
  const drillFacts=()=>DIMS.map(([k,t])=>{const rows=V.drill[k];const lo=rows.filter(r=>r.p.diff<0).slice(0,3),hi=rows.filter(r=>r.p.diff>0).slice(-3).reverse();const f=r=>(k==='co'?M.coById.get(r.k).name:r.label)+' '+signM(r.p.diff)+'/ngày, bằng '+pct(r.p.vsLine,0)+' mục tiêu ngày';
    return t+' thấp hơn mục tiêu ngày nhiều nhất: '+(lo.map(f).join('; ')||'không có')+'.\n'+t+' cao hơn mục tiêu ngày nhiều nhất: '+(hi.map(f).join('; ')||'không có')+'.';}).join('\n');
  const buildTrend=()=>({asof:asofTxt,names,
    task:'NHIỆM VỤ: Nhận định nhịp phí của '+scopeName+' tính đến '+dD+'. Viết đúng 5 dòng theo trình tự: điều gì đang diễn ra, căn cứ, giả thuyết cần xác minh, việc ưu tiên.\nDòng 1: mở bằng "Theo dữ liệu mô phỏng", nêu bình quân ngày so với mục tiêu ngày và dự báo hết tháng so với kế hoạch tháng.\nDòng 2: căn cứ, điểm kéo xuống theo CTTV, nghiệp vụ, kênh.\nDòng 3: điểm kéo lên cần giữ.\nDòng 4: một hoặc hai giả thuyết cần xác minh, viết dạng "có thể", kèm cách kiểm chứng.\nDòng 5: việc ưu tiên, gợi ý đội phụ trách và thời điểm kiểm tra lại.',
    facts:'Phạm vi: '+scopeName+'. Phí lũy kế '+rngTo+': '+mS(p.mtd)+(hasP?', bằng '+pct(p.mtd/p.P*100)+' kế hoạch tháng '+mS(p.P):'')+'. Đã qua '+p.el+' trên '+N+' ngày làm việc.\n'+
      (hasP?'Bình quân ngày: '+mRate(p.rate)+'. Mục tiêu ngày: '+mRate(p.line)+'. Chênh: '+signM(p.diff)+'/ngày, bằng '+pct(p.vsLine)+' mục tiêu ngày.\n':'')+
      (hasP&&p.ok&&!ended?'Dự báo hết tháng nếu giữ mức bình quân ngày: '+mS(p.fc)+', bằng '+pct(p.pctFc)+' kế hoạch tháng'+(below?'; thiếu '+mS(p.gap)+'; cần tăng thêm '+mRate(p.add)+' mỗi ngày làm việc '+rngLeft:'; vượt '+mS(-p.gap))+'.\n':!p.ok?'Chưa đủ '+S.minWD+' ngày làm việc nên chưa dự báo.\n':'')+
      'Cơ cấu phí lũy kế: cấp mới '+mS(V.mt.new)+', tái tục '+mS(V.mt.renew)+', chưa phân loại '+mS(V.mt.unc)+'.\n'+drillFacts()+
      (V.sumShort>0?'\nTổng phần thiếu của '+V.nShort+' CTTV dự báo chưa đạt: '+mS(V.sumShort)+'. CTTV thiếu nhiều nhất: '+V.alloc.co.slice(0,5).map(o=>M.coById.get(o.id).name+' '+mS(o.a)).join('; ')+'. Nghiệp vụ: '+V.alloc.nv.slice(0,3).map(o=>bigKeyLabel(M,o.k)+' '+mS(o.a)).join('; ')+'. Kênh: '+V.alloc.ch.slice(0,3).map(o=>labOf('ch',o.k)+' '+mS(o.a)).join('; ')+'.':'')});
  const yCur=S.Y+'|'+view;const curV=curY[yCur]!=null?curY[yCur]:(view==='wk'?S.wk.last:S.Mo);const setCurV=v=>setCurY(o=>({...o,[yCur]:v}));
  const lateT=S0.late&&S0.late.length?S0.late:null;const lateSum=lateT?lateT.reduce((a,x)=>a+x.v,0):0;
  const lastWk=(S.wk.byM[(S.MoLast||S.Mo)-1]||[]).slice(-1)[0]||S.wk.last||52;
  const perSel=ops?html`<select class="persel" aria-label="Kỳ xem theo ngày" value=${per} onChange=${e=>{setPer(e.target.value);setSelA(null);}}>${[...ops.dataMonths].reverse().map(m=>html`<option key=${m} value=${m}>${perLabel(m)}${m===M0.period?' · kỳ chốt':''}</option>`)}</select>`:null;
  return html`<section class=${'card hero'+(single?' single':'')} aria-labelledby="h-hero">
    <header class="card-h"><span class="ci" aria-hidden="true">${DI.trend}</span><h2 id="h-hero">${view==='wk'?'Xu hướng doanh thu 52 tuần so với kế hoạch tuần':view==='mo'?'Xu hướng doanh thu 12 tháng so với kế hoạch tháng':'Xu hướng doanh thu so với kế hoạch ngày'}${single?' · '+scopeName:''}</h2>
      <div class="card-r asof"><${SynTag} on=${true} />${perSel}<span class="seg live" role="tablist" aria-label="Kiểu xem">${[['day','Theo ngày'],['cum','Lũy kế tháng'],['wk','Theo tuần'],['mo','Theo tháng']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${view===k?'true':'false'} onClick=${()=>setView(k)}>${l}</button>`)}</span>
        ${(()=>{const A=view==='wk'?{v:clamp(curV,1,lastWk),set:setCurV,max:lastWk,name:'Xem tại tuần',lab:'Tuần '+clamp(curV,1,lastWk),u:'tuần'}:view==='mo'?{v:clamp(curV,1,S.MoLast||12),set:setCurV,max:S.MoLast||12,name:'Xem tại tháng',lab:'Tháng '+clamp(curV,1,S.MoLast||12),u:'tháng'}:{v:D,set:setD,max:n,name:'Xem tại ngày',lab:dD,u:'ngày'};
          return html`<label for="asof">${A.name}</label>
        <button type="button" class="hbtn sq" onClick=${()=>A.set(Math.max(1,A.v-1))} disabled=${A.v<=1} aria-label=${'Lùi một '+A.u}>${I.back}</button>
        <input id="asof" type="range" min="1" max=${A.max} step="1" value=${A.v} onInput=${e=>A.set(Number(e.target.value))} aria-valuetext=${A.lab}/>
        <button type="button" class="hbtn sq fw" onClick=${()=>A.set(Math.min(A.max,A.v+1))} disabled=${A.v>=A.max} aria-label=${'Tiến một '+A.u}>${I.back}</button>
        <b class=${'dnow'+(yr?' wide':'')}>${A.lab}</b>`;})()}</div></header>
    <div class="card-b">
      ${yr?html`${REAL?html`<p class="simline"><b>Số BIC</b> · kỳ ${perLabel(per).toLowerCase()}${yr?'':' · đang xem ngày '+dD+'/'+S.Y}. ${PLAN_REF?'Mốc tạm = bình quân 3 tháng trước, chưa phải kế hoạch BIC.':'Kế hoạch BIC giao theo CTTV; theo nghiệp vụ, kênh là ước tính.'} Con người ghi sổ theo kỳ.</p>`:html`<p class="simline"><b>Dữ liệu vận hành mô phỏng</b> · kỳ ${perLabel(per).toLowerCase()}${yr?'':' · đang xem ngày '+dD+'/'+S.Y}. ${S.srcMonth?'Tổng phí cả tháng khớp tệp BIC bàn giao; ngày ghi sổ là mô phỏng.':'Cả tổng tháng lẫn ngày ghi sổ của kỳ này là mô phỏng.'} Kế hoạch chi tiết theo nghiệp vụ và kênh, dự báo là mô phỏng.</p>`}
      <${YearPane} M=${M} X=${X} mode=${view} cur=${curV} setCur=${setCurV} scopeName=${scopeName} single=${single} flt=${flt} setFlt=${setFlt} onOpen=${onOpen} />`:html`
      <div class="hero-grid">
        <div class="hero-chart"><${HeroChart} M=${M} sAll=${X.all.s} sRen=${X.renew.s} D=${D} setD=${setD} pace=${p} view=${view} allLab=${allLab} />
          <p class="hread">${view==='day'?'Cách đọc tại ngày '+dD+': cột là phí ghi sổ riêng từng ngày, đường vàng là bình quân mỗi ngày làm việc tính từ '+d1+', đường đứt nét là mục tiêu/ngày làm việc.':'Cách đọc tại ngày '+dD+': đường liền là phí lũy kế từ '+d1+', đường đứt nét là kế hoạch lũy kế.'} Kéo chấm vàng hoặc bấm một ngày để xem lại.</p>
          <p class="hlg">${view==='day'?html`<span><i class="sq ren"></i>Tái tục</span><span><i class="sq new"></i>Cấp mới và chưa phân loại</span><span><i class="ln tr"></i>Bình quân/ngày làm việc từ ${d1}</span><span><i class="ln pl"></i>Mục tiêu/ngày làm việc</span>${p.ok&&!ended?html`<span><i class="sq fc"></i>Các ngày còn lại nếu giữ nhịp (mô phỏng)</span>`:null}<span><i class="sq we"></i>Ngày nghỉ</span>
            <button type="button" class="linkish labtg" aria-pressed=${allLab?'true':'false'} onClick=${()=>setAllLab(!allLab)}>${allLab?'Chỉ hiện số ngày đang xem, cao nhất, thấp nhất':'Hiện số trên mọi cột'}</button>`
            :html`<span><i class="ln tr"></i>Phí lũy kế từ ${d1}</span><span><i class="ln pl"></i>Kế hoạch lũy kế</span>${p.ok&&!ended?html`<span><i class="ln fcl"></i>Dự báo nếu giữ nhịp (mô phỏng), vùng nền nhạt là phần chưa diễn ra</span>`:null}`}</p></div>
        <div class="comps" role="group" aria-label="Số chính tại ngày đang xem">
          <div class=${'cp '+(p.diff==null?'':p.diff<0?'bad':'ok')}><span class="cp-h"><b>Bình quân ngày ${rngTo}</b></span>
            <span class="cp-v">${mRate(p.rate)}<i>/ngày làm việc</i></span>
            ${p.line?html`<span class="cp-bar" aria-hidden="true"><i class=${p.diff<0?'bad':'ok'} style=${{width:clamp(p.vsLine/1.5,0,100)+'%'}}></i><u></u></span>
              <span class="cp-s">= ${mS(p.mtd)} ÷ ${p.el} ngày làm việc đã qua. Mục tiêu/ngày ${mRate(p.line)} = ${mS(p.P)} ÷ ${N} ngày · <b class=${'num '+(p.diff<0?'bad':'ok')}>${signM(p.diff)}/ngày</b>, bằng ${pct(p.vsLine)} mục tiêu</span>`:html`<span class="cp-s">= ${mS(p.mtd)} ÷ ${p.el} ngày làm việc đã qua</span>`}</div>
          <div class="cp"><span class="cp-h"><b>Phí riêng ngày ${dD}</b></span><span class="cp-v">${mS(p.day)}</span>
            <span class="cp-s">${S.isWD(D)?(p.line?html`<b class=${'num '+(p.day<p.line?'bad':'ok')}>${signM(p.day-p.line)}</b> so với mục tiêu/ngày ${mRate(p.line)}`:'ngày làm việc'):(S.holOf(D)||(S.dow(D)===5?'Thứ Bảy':S.dow(D)===6?'Chủ Nhật':'Ngày nghỉ'))+', không tính vào số ngày làm việc'}${V.dayEv.length?html`<br/>${V.dayEv.slice(0,2).map(e=>(e.ty==='DIEU_CHINH_AM'?'Điều chỉnh âm ':e.ty==='LO_HOC_SINH'?'Lô học sinh theo đợt ':'Bút toán ')+ops.cellLabel(e.ci)+': '+(e.v<0?MINUS:'')+mS(Math.abs(e.v))).join('; ')}${V.dayEv.length>2?' và '+(V.dayEv.length-2)+' bút toán khác; cộng điều chỉnh âm trong ngày '+MINUS+mS(Math.abs(V.dayEv.filter(e=>e.ty==='DIEU_CHINH_AM').reduce((a,e)=>a+e.v,0))):''}`:null}</span></div>
          <div class="cp"><span class="cp-h"><b>Cơ cấu phí lũy kế ${rngTo}</b></span>
            ${p.mtd>0?html`<span class="mixbar" role="img" aria-label=${'Tái tục '+pct(V.mt.renew/p.mtd*100)+', cấp mới '+pct(V.mt.new/p.mtd*100)+', chưa phân loại '+pct(V.mt.unc/p.mtd*100)}><i class="ren" style=${{width:clamp(V.mt.renew/p.mtd*100,0,100)+'%'}}></i><i class="new" style=${{width:clamp(V.mt.new/p.mtd*100,0,100)+'%'}}></i><i class="unc" style=${{width:clamp(V.mt.unc/p.mtd*100,0,100)+'%'}}></i></span>
            <span class="cp-s">Tái tục <b>${mS(V.mt.renew)}</b> (${pct(V.mt.renew/p.mtd*100)}) · cấp mới <b>${mS(V.mt.new)}</b> (${pct(V.mt.new/p.mtd*100)})${Math.abs(V.mt.unc)>=1e6?html` · chưa phân loại <b>${mS(V.mt.unc)}</b>`:null}. Đây là tỷ trọng phí, không phải tỷ lệ giữ chân khách.${S.srcMonth?' Riêng Xe cơ giới của kỳ chốt tách theo tệp BIC; các nghiệp vụ khác là mô phỏng.':''}</span>`:html`<span class="cp-s">Chưa có phí dương trong kỳ.</span>`}
            ${V.adjN?html`<span class="cp-s">Đã gồm ${V.adjN} bút toán điều chỉnh âm, tổng ${MINUS}${mS(Math.abs(V.adjV))}.</span>`:null}</div>
        </div>
      </div>
      <div class=${'hx one '+(hasP?(ended?(p.mtd>=p.P?'ok':'bad'):!p.ok?'':below?'bad':'ok'):'')}>
        <div class="hx-main">${!hasP?html`<p class="hx-t">Chưa có kế hoạch tháng cho phạm vi đang chọn nên chưa so được với mục tiêu ngày. Phí lũy kế ${rngTo}: <b>${mS(p.mtd)}</b>.</p>`
          :ended?html`<p class="hx-t">Hết ${perLabel(per).toLowerCase()}${bfE?', sau nạp bù':', số có tại '+dD}: phí <b>${mS(p.mtd)}</b>, bằng <b>${pct(p.mtd/p.P*100)}</b> kế hoạch tháng ${mS(p.P)}. ${p.mtd>=p.P?'Vượt '+mS(p.mtd-p.P):'Thiếu '+mS(p.P-p.mtd)}.</p>`
          :!p.ok?html`<p class="hx-t">Đến ${dD} mới qua ${p.el} ngày làm việc: chưa đủ ${S.minWD} ngày để dự báo hết tháng. Phí lũy kế <b>${mS(p.mtd)}</b>, bằng <b>${pct(p.mtd/p.P*100)}</b> kế hoạch tháng.</p>`
          :below?html`<p class="hx-t">Giữ nhịp hiện tại, hết tháng ${S.Mo} dự báo đạt <b>${mS(p.fc)}</b>, bằng <b>${pct(p.pctFc)}</b> kế hoạch tháng: thiếu <b>${mS(p.gap)}</b>, cần tăng thêm <b>${mRate(p.add)}</b> mỗi ngày làm việc còn lại.</p>`
          :html`<p class="hx-t">Giữ nhịp hiện tại, hết tháng ${S.Mo} dự báo đạt <b>${mS(p.fc)}</b>, bằng <b>${pct(p.pctFc)}</b> kế hoạch tháng: vượt <b>${mS(-p.gap)}</b>.</p>`}
          </div></div>
      ${REAL?html`<p class="simline"><b>Số BIC</b> · kỳ ${perLabel(per).toLowerCase()}${yr?'':' · đang xem ngày '+dD+'/'+S.Y}. ${PLAN_REF?'Mốc tạm = bình quân 3 tháng trước, chưa phải kế hoạch BIC.':'Kế hoạch BIC giao theo CTTV; theo nghiệp vụ, kênh là ước tính.'} Con người ghi sổ theo kỳ.</p>`:html`<p class="simline"><b>Dữ liệu vận hành mô phỏng</b> · kỳ ${perLabel(per).toLowerCase()}${yr?'':' · đang xem ngày '+dD+'/'+S.Y}. ${S.srcMonth?'Tổng phí cả tháng khớp tệp BIC bàn giao; ngày ghi sổ là mô phỏng.':'Cả tổng tháng lẫn ngày ghi sổ của kỳ này là mô phỏng.'} Kế hoạch chi tiết theo nghiệp vụ và kênh, dự báo là mô phỏng.</p>`}
      ${D===n&&lateT?html`<div class="latebox" role="status"><p><b>Lô về sau ngày cắt.</b> ${lateT.map(x=>ops.cellLabel(x.ci)+': '+mS(x.v)+', ghi sổ ngày '+x.d+'/'+S.Mo+', có trong dữ liệu từ '+dateVN(x.ad)).join('; ')}. ${bfE?'Đang xem số sau nạp bù: đã gồm lô này.':'Số tại '+dD+' chưa gồm lô này: cần xác nhận lô đang chờ theo nhật ký nhập.'}</p>
        <span class="seg dimseg" role="group" aria-label="Trạng thái dữ liệu cuối kỳ"><button type="button" aria-pressed=${!bf?'true':'false'} onClick=${()=>setBf(false)}>Tại ${dD}</button><button type="button" aria-pressed=${bf?'true':'false'} onClick=${()=>setBf(true)}>Sau nạp bù${ops.effDate?' '+dateVN(ops.effDate):''} · +${mS(lateSum)}</button></span></div>`:null}
      ${hasP?html`<div class="m3" role="group" aria-label="Ba chỉ tiêu về phần còn thiếu">
        <div><span>1 · Còn phải thu để chạm kế hoạch tháng</span><b>${mS(toGo)}</b><small>= kế hoạch tháng ${mS(p.P)} − phí lũy kế đến ${dD}${rem>0&&toGo>0?' · tức '+mRate(toGo/rem)+' mỗi ngày trong '+rem+' ngày làm việc còn lại':''}</small></div>
        <div><span>2 · Thiếu so với kế hoạch nếu giữ nhịp, cả phạm vi</span><b>${ended?mS(Math.max(0,p.P-p.mtd)):p.ok?mS(sysGap):'—'}</b><small>${ended?'kỳ đã hết: phần thiếu thực tế của cả phạm vi':p.ok?'= kế hoạch tháng − dự báo hết tháng'+(sysGap>0?' · cần tăng thêm '+mRate(sysGap/rem)+' mỗi ngày làm việc còn lại':' · dự báo đủ kế hoạch'):'chưa đủ '+S.minWD+' ngày làm việc để dự báo'}</small></div>
        <div><span>3 · Tổng phần thiếu của các CTTV ${ended?'chưa đạt':'dự báo chưa đạt'}</span><b>${p.ok?mS(V.sumShort):'—'}</b><small>${p.ok?V.nShort+'/'+V.nCo+' CTTV · cộng phần thiếu dương của từng CTTV, không bù trừ CTTV vượt. Khác chỉ tiêu 2 khi có CTTV vượt kế hoạch.':'chưa đủ ngày làm việc để dự báo'}</small></div></div>`:null}
      <details class="hdefs-d"><summary>Cách tính mục tiêu ngày, bình quân ngày và dự báo</summary>
        <dl class="hdefs"><div><dt>Mục tiêu/ngày làm việc (line ngày)</dt><dd>kế hoạch tháng ÷ ${N} ngày làm việc của tháng ${S.Mo} theo lịch mô phỏng (Thứ Hai đến Thứ Sáu, trừ ngày nghỉ). Lịch làm việc thật chờ BIC xác nhận.</dd></div>
        <div><dt>Bình quân ngày</dt><dd>phí lũy kế từ ${d1} đến ngày đang xem ÷ số ngày làm việc đã qua. Chỉ tính bút toán đã có trong dữ liệu tại ngày xem, gồm cả điều chỉnh âm.</dd></div>
        <div><dt>Dự báo hết tháng</dt><dd>phí lũy kế ÷ số ngày làm việc đã qua × ${N}. Chỉ tính từ ngày làm việc thứ ${S.minWD}. Mức cần tăng thêm mỗi ngày = phần thiếu dự báo ÷ số ngày làm việc còn lại.</dd></div></dl></details>

      ${hasP&&V.drill[dimK].length?html`<div class="drill"><h3>Bình quân ngày so với mục tiêu ngày ${tabs('dt')}</h3>
        ${(()=>{const rows=V.drill[dimK],lo=rows.filter(r=>r.p.diff<0),show=more['d'+dimK]?rows:rows.slice(0,5),mx=Math.max(...rows.map(r=>Math.max(r.p.rate,r.p.line)),1);
          return html`<p class="hsub">Kỳ ${rngTo}. ${lo.length}/${rows.length} ${dimName(dimK)} đang dưới mục tiêu ngày của chính mình${lo.length?'; thấp nhất là '+lo[0].label+' ('+signM(lo[0].p.diff)+'/ngày, bằng '+pct(lo[0].p.vsLine,0)+' mục tiêu)':''}. Mục tiêu ngày của mỗi dòng = kế hoạch tháng của dòng đó ÷ ${N} ngày làm việc.</p>
          <div class="dcols one"><div class="dcol">
            <p class="colh" aria-hidden="true"><span></span><span>Bình quân ngày · vạch đen = mục tiêu ngày</span><span>Chênh / ngày</span><span>% mục tiêu</span></p>
            ${show.map(r=>html`<button type="button" key=${r.k} class="dr" onClick=${r.click} aria-label=${r.label+': bình quân '+money(r.p.rate)+' mỗi ngày làm việc, mục tiêu ngày '+money(r.p.line)+', bằng '+pct(r.p.vsLine,0)+' mục tiêu'}>
              <span class="nm">${r.label}</span><span class="tk" aria-hidden="true"><i class=${r.p.diff<0?'bad':'ok'} style=${{width:clamp(r.p.rate/mx*100,0,100)+'%'}}></i><u style=${{left:clamp(r.p.line/mx*100,0,100)+'%'}}></u></span>
              <span class=${'df num '+(r.p.diff<0?'bad':'ok')}>${signM(r.p.diff)}</span><span class="pc">${pct(r.p.vsLine,0)}</span></button>`)}
            ${rows.length>5?html`<button type="button" class="linkish" onClick=${()=>setMore({...more,['d'+dimK]:!more['d'+dimK]})}>${more['d'+dimK]?'Thu gọn':'Xem cả '+rows.length+' dòng'}</button>`:null}</div></div>
          <p class="fine3">Xếp từ dòng hụt nhiều nhất. Bấm ${dimK==='co'?'một CTTV để mở trang công ty':'một dòng để lọc cả trang theo dòng đó'}.</p>`;})()}</div>`:null}

      ${hasP&&p.ok&&V.sumShort>0?html`<div class="alloc"><h3>${ended?'Phần thiếu cuối kỳ':'Phần thiếu dự báo'} của ${V.nShort} CTTV: ${mS(V.sumShort)}${rem>0?', tức '+mRate(V.sumShort/rem)+' mỗi ngày làm việc '+rngLeft:''} ${single?null:tabs('at')}</h3>
        <p class="hsub">Đây là chỉ tiêu 3 ở trên. Phần thiếu của từng CTTV = kế hoạch tháng − ${ended?'phí cả tháng':'dự báo hết tháng'} của chính CTTV, chia xuống các mảng nghiệp vụ × kênh đang dưới kế hoạch theo tỷ trọng phần hụt. Ba chiều cộng từ cùng một bảng nên cùng ra ${mS(V.sumShort-V.unalloc)}${V.unalloc>0?'; chưa phân bổ '+mS(V.unalloc)+' vì thiếu căn cứ':''}.</p>
        ${single?null:(()=>{const rows=V.alloc[dimK],show=more['a'+dimK]?rows:rows.slice(0,5),mx=rows.length?rows[0].a:1;
          return html`<div class="dcols one"><div class="dcol">
            <p class="colh ad" aria-hidden="true"><span></span><span>Tỷ trọng trong tổng phần thiếu</span><span>${rem>0?'Mỗi ngày làm việc còn lại':'Tỷ trọng'}</span><span>Phần thiếu</span></p>
            ${show.map(r=>{const id=dimK==='co'?r.id:r.k;const on=!!selA&&selA.dim===dimK&&selA.k===id;
              return html`<button type="button" key=${id} class=${'dr ad'+(on?' on':'')} onClick=${()=>setSelA(on?null:{dim:dimK,k:id})} aria-expanded=${on?'true':'false'} aria-label=${labOf(dimK,id)+': phần thiếu '+money(r.a)+'. Bấm để xem hai chiều còn lại.'}>
                <span class="nm">${labOf(dimK,id)}</span><span class="tk" aria-hidden="true"><i class="add" style=${{width:clamp(r.a/mx*100,2,100)+'%'}}></i></span>
                <span class="df num">${rem>0?'+'+mRate(r.a/rem):pct(r.a/V.sumShort*100,0)}</span><span class="pc">${mS(r.a)}</span></button>`;})}
            ${rows.length>5?html`<button type="button" class="linkish" onClick=${()=>setMore({...more,['a'+dimK]:!more['a'+dimK]})}>${more['a'+dimK]?'Thu gọn':'Xem cả '+rows.length+' dòng'}</button>`:null}</div></div>
          <p class="fine3 hnt">Bấm một dòng để xem phần thiếu đó nằm ở đâu trong hai chiều còn lại.</p>`;})()}
        ${det?(()=>{const nm=det.dim==='co'?M.coById.get(det.k).name:det.dim==='nv'?bigKeyLabel(M,det.k):labOf('ch',det.k);const cellLab=x=>['co','nv','ch'].filter(d=>d!==det.dim).map(d=>labOf(d,x[d])).join(' · ');
          const tops=det.top.map(x=>({x,b:bench(x)}));
          const buildHow=()=>({asof:asofTxt,names,
            task:'NHIỆM VỤ: Giúp lãnh đạo chuẩn bị làm việc với '+nm+' về phần thiếu '+mS(det.tot)+'. Viết đúng 5 dòng.\nDòng 1: mở bằng "Theo dữ liệu mô phỏng", nêu thứ tự ưu tiên theo mảng thiếu nhiều nhất.\nDòng 2 đến dòng 4: mỗi dòng một mảng trong SỐ LIỆU: nêu số, một giả thuyết dạng "có thể" và cách kiểm chứng (kiểu việc: rà danh sách hợp đồng đến hạn tái tục, đối chiếu nhịp ghi nhận, soát bút toán điều chỉnh).\nDòng 5: câu hỏi cần hỏi đơn vị, đội phụ trách gợi ý và thời điểm kiểm tra lại.',
            facts:'Phạm vi: '+scopeName+'. '+nm+' thiếu '+mS(det.tot)+(rem>0?' theo dự báo, tức '+mRate(det.tot/rem)+' mỗi ngày làm việc '+rngLeft:' cuối kỳ')+'.\n'+
              det.lists.map(L=>DIMT[L.d]+': '+L.rows.slice(0,6).map(([k,a])=>(L.d==='co'?M.coById.get(k).name:labOf(L.d,k))+' thiếu '+mS(a)).join('; ')+'.').join('\n')+'\n'+
              tops.map(({x,b})=>'Mảng '+M.coById.get(x.co).name+' · '+bigKeyLabel(M,x.nv)+' · kênh '+labOf('ch',x.ch)+': phí lũy kế '+mS(x.mtd)+', kế hoạch tháng của mảng '+mS(x.P)+', phần thiếu '+mS(x.a)+'. '+(b?'Tham chiếu theo quy mô kế hoạch: '+M.coById.get(b.co).name+', cùng mảng, phí lũy kế '+mS(b.mtd)+' trên kế hoạch '+mS(b.P)+'.':'Chưa có đơn vị tham chiếu cùng quy mô.')).join('\n')});
          return html`<div class="codetail" key=${det.dim+det.k}><h4>${nm}: thiếu ${mS(det.tot)}${rem>0?', tức '+mRate(det.tot/rem)+' mỗi ngày làm việc còn lại':''}
            ${single?null:det.dim==='co'?html`<button type="button" class="linkish" onClick=${()=>onOpen(det.k)}>Mở trang công ty</button>`
              :HIDE_CH.has(det.k)?null:html`<button type="button" class="linkish" onClick=${()=>setFlt(det.dim==='nv'?{...flt,product:det.k.split('|')[0]}:{...flt,channel:det.k})}>Lọc cả trang theo ${det.dim==='nv'?'nghiệp vụ':'kênh'} này</button>`}</h4>
            <div class="cd-grid">${det.lists.map(L=>{const key='x'+L.d,show=more[key]?L.rows:L.rows.slice(0,6);return html`<div key=${L.d}><p class="l">${DIMT[L.d]}<span>cộng ${mS(det.tot)}</span></p>
                ${show.map(([k,a])=>html`<button type="button" key=${k} class="cd-r" disabled=${!!single} onClick=${()=>{setDim(L.d);setSelA({dim:L.d,k});}} aria-label=${labOf(L.d,k)+': thiếu '+money(a)+'. Bấm để xem riêng phần này.'}><span>${labOf(L.d,k)}</span><b>${rem>0?'+'+mRate(a/rem)+'/ngày':pct(a/det.tot*100,0)}</b><small>${mS(a)}</small></button>`)}
                ${L.rows.length>6?html`<button type="button" class="linkish" onClick=${()=>setMore({...more,[key]:!more[key]})}>${more[key]?'Thu gọn':'Xem cả '+L.rows.length+' dòng'}</button>`:null}</div>`;})}
              <div class="how"><p class="l">Mảng thiếu nhiều nhất và tham chiếu theo quy mô kế hoạch</p>${tops.map(({x,b},i)=>html`<p key=${i}><b>${cellLab(x)}</b>: phí lũy kế ${mS(x.mtd)}, kế hoạch tháng của mảng ${mS(x.P)}, phần thiếu ${mS(x.a)}. ${b?html`Tham chiếu: <button type="button" class="linkish" onClick=${()=>onOpen(b.co)}>${M.coById.get(b.co).name}</button>, cùng nghiệp vụ và kênh, kế hoạch mảng ${mS(b.P)}, đang ở ${pct(b.mtd/p.el/(b.P/N)*100,0)} mục tiêu ngày.`:'Chưa có đơn vị cùng quy mô kế hoạch đang trên mục tiêu ngày ở mảng này.'}</p>`)}
                <p class="fine3">Tham chiếu chọn theo quy mô kế hoạch của mảng, dùng để đặt câu hỏi cho đơn vị. Chưa có dữ liệu để kết luận về cách bán hay đối tác.</p>
                <${AiNote} label="Trợ lý AI gợi ý câu hỏi và việc cần xác minh" k=${det.dim+det.k+'|'+per+D+'|'+flt.product+flt.channel+flt.cluster+flt.company} build=${buildHow} /></div></div></div>`;})():null}</div>`
        :hasP&&p.ok?html`<div class="alloc"><h3>${single?scopeName+(ended?' đạt':' dự báo đạt'):'Mọi CTTV trong phạm vi '+(ended?'đều đạt':'đều dự báo đạt')} kế hoạch tháng${ended?'':' nếu giữ nhịp hiện tại'}.</h3></div>`:null}

      ${hasP&&V.drill[single?'nv':'co'].length?html`<div class="insight"><span class="ic" aria-hidden="true">${DI.spark}</span><div><p class="t">Tóm tắt tự động <small>code tính từ các số ở trên · kỳ ${rngTo} · dữ liệu mô phỏng</small></p>
        <p><b>Kéo xuống:</b> ${DIMS.map(([k])=>worst(k)&&worst(k).p.diff<0?dimName(k)+' '+worst(k).label+' (thấp hơn mục tiêu ngày '+mRate(Math.abs(worst(k).p.diff))+')':null).filter(Boolean).join('; ')||'không có dòng nào dưới mục tiêu ngày'}.</p>
        <p><b>Kéo lên:</b> ${DIMS.map(([k])=>bestOf(k)&&bestOf(k).p.diff>0?dimName(k)+' '+bestOf(k).label+' (cao hơn mục tiêu ngày '+mRate(bestOf(k).p.diff)+')':null).filter(Boolean).join('; ')||'chưa có dòng nào trên mục tiêu ngày'}.</p>
        <${AiNote} label="Trợ lý AI nhận định: căn cứ, giả thuyết, việc ưu tiên" k=${'tr|'+per+D+'|'+flt.product+flt.channel+flt.cluster+flt.company} build=${buildTrend} /></div></div>`:null}`}
    </div></section>`;
}


/* ---------- Bộ lọc kiểu slicer: Nghiệp vụ và Kênh bán ---------- */
function Slicers({M,flt,setFlt}){
  const vol=useMemo(()=>{const m=new Map();for(const f of M.facts)m.set(f.ch,(m.get(f.ch)||0)+f.m);return m;},[M]);
  const chans=(flt.product?[...M.channelsByProduct[flt.product]]:[...M.allChannels]).sort((a,b)=>(vol.get(b)||0)-(vol.get(a)||0));
  const setP=v=>{const n={...flt,product:v};if(v&&n.channel&&!M.channelsByProduct[v].has(n.channel))n.channel='';setFlt(n);};
  return html`<div class="slicers" aria-label="Lọc theo nghiệp vụ và kênh bán">
    <div class="sl" role="group" aria-label="Nghiệp vụ"><span class="sl-l">${DI.box}Nghiệp vụ</span>
      <button type="button" aria-pressed=${!flt.product?'true':'false'} onClick=${()=>setP('')}>Tổng quan</button>
      ${M.products.map(p=>html`<button type="button" key=${p.id} id=${'sl-p-'+p.id} aria-pressed=${flt.product===p.id?'true':'false'} onClick=${()=>setP(flt.product===p.id?'':p.id)}>${p.name}</button>`)}</div>
    <div class="sl" role="group" aria-label="Kênh bán"><span class="sl-l">${DI.share}Kênh bán</span>
      <button type="button" aria-pressed=${!flt.channel?'true':'false'} onClick=${()=>setFlt({...flt,channel:''})}>Tất cả kênh</button>
      ${chans.map(c=>html`<button type="button" key=${c} aria-pressed=${flt.channel===c?'true':'false'} onClick=${()=>setFlt({...flt,channel:flt.channel===c?'':c})}>${c}</button>`)}</div>
    ${isSliced(flt)?html`<p class="sl-note"><${IllTag} /> ${[flt.product?M.prodName[flt.product]:null,flt.channel?'kênh '+flt.channel:null].filter(Boolean).join(' · ')}: tỷ lệ so với kế hoạch phân bổ mô phỏng.</p>`:null}</div>`;
}

/* ---------- CTTV theo ba mức; cơ cấu phí một dòng ---------- */
function LvlGroups({rk,onOpen}){
  const G=[['ok','Xanh','trên '+LVL_HI+'% KH'],['warn','Vàng',LVL_LO+'–'+LVL_HI+'% KH'],['bad','Đỏ','dưới '+LVL_LO+'% KH']];
  return html`<div class="lvg">${G.map(([l,t,d])=>{const rows=rk.filter(r=>r.l===l);return html`<div key=${l} class=${'lvc '+l}><h3><b>${rows.length}</b><span>${t}<small>${d}</small></span></h3>
    ${rows.length?html`<ul>${rows.map(r=>html`<li key=${r.c.id}><button type="button" onClick=${()=>onOpen(r.c.id)} aria-label=${r.c.name+', '+pct(r.p)+' kế hoạch. Mở chi tiết.'}><span>${r.c.name.replace(/^BIC /,'')}</span><b>${r.p>=PLAN_FULL?'✓ ':''}${pct(r.p,r.p>=99&&r.p<100?1:0)}</b></button></li>`)}</ul>`:html`<p class="empty">Không có CTTV nào.</p>`}</div>`;})}</div>`;
}
function MixRow({label,items}){
  const pos=items.filter(x=>x.v>0),sum=pos.reduce((a,x)=>a+x.v,0);if(!pos.length)return null;
  return html`<div class="mix"><span class="mx-l">${label}</span><div class="mx-bar">${pos.map(x=>html`<button type="button" key=${x.key} disabled=${!!x.hid} class=${(x.sel?'sel':'')+(x.muted?' muted':'')+(x.hid?' hid':'')} style=${{width:x.v/sum*100+'%',background:x.color}} onClick=${x.onClick} title=${x.label+': '+x.valueText+' ('+x.pctText+')'} aria-label=${x.aria}><span>${x.v/sum>=0.09?x.label+' '+x.pctText:x.v/sum>=0.045?x.pctText:''}</span></button>`)}</div></div>`;
}

/* ---------- Trang công ty: so với chính mình và so với bên ngoài ---------- */
function DivList({rows,unit}){
  if(!rows.length)return html`<p class="empty">Không có khác biệt đáng kể.</p>`;const mx=Math.max(...rows.map(r=>Math.abs(r.v)),1);
  return html`<ul class="dvl">${rows.map(r=>html`<li key=${r.k}><span class="nm">${r.label}</span><span class="tk" aria-hidden="true"><i class=${r.v<0?'neg':'pos'} style=${{width:Math.abs(r.v)/mx*50+'%'}}></i></span><b class=${'num '+(r.v<0?'bad':'ok')}>${signM(r.v)}</b>${r.sub?html`<small>${r.sub}</small>`:null}</li>`)}</ul>`;
}
function CoCompare({M,id,flt}){
  const S=M.pc;const [basis,setBasis]=useState('yoy');const c=M.coById.get(id);if(!S)return null;flt=flt||{product:'',channel:''};
  const sl=isSliced(flt)?[flt.product?M.prodName[flt.product]:null,flt.channel?'kênh '+flt.channel:null].filter(Boolean).join(' · '):'tất cả nghiệp vụ và kênh';
  const X=useMemo(()=>{const iC=24+S.Mo-1,iL=12+S.Mo-1,iP=24+S.Mo-2;const nv=new Map(),ch=new Map();let cur=0,ly=0,pm=0;
    for(const cell of S.cells){if(cell.co!==id||!matchPC(cell,flt))continue;const h=S.hist.get(cell.k);if(!h)continue;const a=cell.act,l=h[iL]||0,p=h[iP]||0;cur+=a;ly+=l;pm+=p;
      const add=(m,k)=>{const o=m.get(k)||{cur:0,ly:0,pm:0};o.cur+=a;o.ly+=l;o.pm+=p;m.set(k,o);};add(nv,bigKey(cell));if(!HIDE_CH.has(cell.ch))add(ch,cell.ch);}
    // nhóm địa bàn tương đương: 4 CTTV có kế hoạch năm gần nhất (tạm thay cho chỉ số tiềm năng địa bàn)
    const T0=M.target.get(id)||0;const peers=M.companies.filter(x=>x.id!==id&&M.target.get(x.id)>0).sort((a,b)=>Math.abs(Math.log(M.target.get(a.id)/T0))-Math.abs(Math.log(M.target.get(b.id)/T0))).slice(0,4);
    const ct=companyTotals(M,flt);const plm=ct.plan||M.target;const T=plm.get(id)||0;const own=rateOf(M,ct,id),cl=rateAgg(M,ct,M.companies.filter(x=>x.cl===c.cl).map(x=>x.id)).p,sys=rateAgg(M,ct,M.companies.map(x=>x.id)).p,pr=rateAgg(M,ct,peers.map(x=>x.id)).p;
    // tiềm năng bỏ ngỏ: ở từng mảng nghiệp vụ × kênh, nhóm tương đương làm được bao nhiêu điểm % kế hoạch, quy về kế hoạch của đơn vị
    const pT=peers.reduce((a,x)=>a+(plm.get(x.id)||0),0);const mine=new Map(),theirs=new Map();const ps=new Set(peers.map(x=>x.id));
    for(const cell of S.cells){if(HIDE_CH.has(cell.ch)||!matchPC(cell,flt))continue;const k=bigKey(cell)+'¦'+cell.ch;if(cell.co===id)mine.set(k,(mine.get(k)||0)+cell.act);else if(ps.has(cell.co))theirs.set(k,(theirs.get(k)||0)+cell.act);}
    const pot=[...theirs.entries()].map(([k,v])=>{const exp=pT>0?v/pT*T:0;const m=mine.get(k)||0;return {k,v:exp-m,exp,m};}).filter(x=>x.v>T*0.005).sort((a,b)=>b.v-a.v).slice(0,5);
    return {nv,ch,cur,ly,pm,peers,own,cl,sys,pr,pot,T};},[M,id,flt.product,flt.channel]);
  const base=basis==='yoy'?'ly':'pm';const mNow='tháng '+S.Mo+'/'+S.Y,mBase=basis==='yoy'?'tháng '+S.Mo+'/'+(S.Y-1):'tháng '+S.pM+'/'+S.pY;const bl=basis==='yoy'?mBase+' (cùng kỳ năm trước)':mBase+' (tháng trước)';
  const rows=m=>[...m.entries()].map(([k,o])=>({k,label:k.includes('|')||M.prodName[k]?bigKeyLabel(M,k):k,v:o.cur-o[base],sub:o[base]>0?sPct((o.cur-o[base])/o[base]*100):''})).filter(r=>Math.abs(r.v)>=Math.max(1e6,X.cur*0.003)).sort((a,b)=>a.v-b.v);
  const nvR=rows(X.nv),chR=rows(X.ch);const d=X.cur-X[base];const dp=X[base]>0?d/X[base]*100:null;
  const neg=[...nvR.map(r=>({...r,dim:'nghiệp vụ'})),...chR.map(r=>({...r,dim:'kênh'}))].filter(r=>r.v<0).sort((a,b)=>a.v-b.v).slice(0,3);const pos=[...nvR.map(r=>({...r,dim:'nghiệp vụ'})),...chR.map(r=>({...r,dim:'kênh'}))].filter(r=>r.v>0).sort((a,b)=>b.v-a.v).slice(0,2);
  const tile=(t,v,b)=>{const dd=b>0?(v-b)/b*100:null;return html`<div class="cx-t"><span>${t}</span><b>${mS(b)}</b><em class=${'num '+(dd==null?'':dd<0?'bad':'ok')}>${dd==null?'—':mNow+(dd<0?' thấp hơn ':' cao hơn ')+nf(1,1).format(Math.abs(dd))+'%'}</em></div>`;};
  const clName='Cả '+clusterLabel(c.cl).replace(/^C/,'c');
  const bm=[[c.name.replace(/^BIC /,''),X.own,true],[clName,X.cl],['Toàn hệ thống',X.sys],['4 CTTV cùng quy mô kế hoạch',X.pr]];const bmx=Math.max(...bm.map(b=>b[1]||0),PLAN_FULL);
  const cellLab=k=>{const [a,b]=k.split('¦');return bigKeyLabel(M,a)+' · kênh '+b;};const potSum=X.pot.reduce((a,x)=>a+x.v,0);
  const names=M.companies.map(x=>x.name);const rowTxt=r=>r.label+' '+signM(r.v)+(r.sub?' ('+r.sub+')':'');
  const buildSelf=()=>({asof:'phí cả '+mNow+' so với '+bl+'; số kỳ trước là dữ liệu mô phỏng; phạm vi '+sl,names,
    task:'NHIỆM VỤ: Trả lời câu hỏi "'+c.name+' hụt ở đâu so với '+bl+'?". Viết đúng 4 dòng.\nDòng 1: phí '+mNow+' so với '+mBase+'.\nDòng 2: hụt ở nghiệp vụ nào, kênh nào.\nDòng 3: tăng ở đâu.\nDòng 4: hai việc cần kiểm tra trước, viết dạng giả thuyết kèm cách kiểm chứng.',
    facts:c.name+'. Phí '+mNow+': '+mS(X.cur)+'. Phí '+mBase+': '+mS(X[base])+'. Chênh: '+signM(d)+(dp!=null?' ('+sPct(dp)+')':'')+'.\nChênh theo nghiệp vụ ('+mNow+' trừ '+mBase+'): '+(nvR.map(rowTxt).join('; ')||'không có khác biệt đáng kể')+'.\nChênh theo kênh bán: '+(chR.map(rowTxt).join('; ')||'không có khác biệt đáng kể')+'.'});
  const buildPot=()=>({asof:'phí và kế hoạch cả '+mNow+'; phạm vi '+sl,names,
    task:'NHIỆM VỤ: Giúp lãnh đạo đặt câu hỏi cho '+c.name+' từ phép so tham chiếu theo quy mô kế hoạch. Viết đúng 4 dòng.\nDòng 1: % so với kế hoạch của đơn vị, so với cả cụm, toàn hệ thống và 4 CTTV cùng quy mô kế hoạch.\nDòng 2: mảng nghiệp vụ và kênh có chênh benchmark lớn nhất.\nDòng 3: một giả thuyết dạng "có thể" cho mảng đó, kèm cách kiểm chứng.\nDòng 4: câu hỏi cần hỏi đơn vị trước khi kết luận.',
    facts:c.name+': '+(X.own!=null?pct(X.own):'chưa có')+' kế hoạch. '+clName+': '+(X.cl!=null?pct(X.cl):'chưa có')+'. Toàn hệ thống: '+(X.sys!=null?pct(X.sys):'chưa có')+'. 4 CTTV cùng quy mô kế hoạch ('+X.peers.map(x=>x.name).join(', ')+'): '+(X.pr!=null?pct(X.pr):'chưa có')+'.\n'+
      'Chênh benchmark (phí tháng nếu cùng tỷ lệ phí ÷ kế hoạch như nhóm tham chiếu, trừ phí tháng đang có): '+(X.pot.map(x=>cellLab(x.k)+' '+mS(x.v)+' (đang có '+mRate(x.m)+', theo mức nhóm tham chiếu '+mS(x.exp)+')').join('; ')||'không có mảng nào đáng kể')+'.'+(X.pot.length?' Cộng '+X.pot.length+' mảng: '+mS(potSum)+', bằng '+pct(potSum/X.T*100)+' kế hoạch của đơn vị trong phạm vi đang xem.':'')});
  return html`<div class="dgrid cocmp">
    ${M.syn?html`<${Card} id="h-self" cls="d7" icon=${DI.trend} title=${'Mô phỏng so cùng kỳ · '+sl}
      right=${html`<span class="seg live" role="tablist" aria-label="Kỳ so sánh">${[['yoy','Cùng kỳ năm trước'],['mom','Tháng trước']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${basis===k?'true':'false'} onClick=${()=>setBasis(k)}>${l}</button>`)}</span>`}>
      <div class="cx-tiles"><div class="cx-t now"><span>Phí tháng ${S.Mo}/${S.Y}</span><b>${mS(X.cur)}</b><em>phí tạm tính cả tháng</em></div>${tile('Phí tháng '+S.Mo+'/'+(S.Y-1)+' · cùng kỳ',X.cur,X.ly)}${tile('Phí tháng '+S.pM+'/'+S.pY+' · tháng trước',X.cur,X.pm)}</div>
      <div class="cx-2"><div><h3>Theo nghiệp vụ: phí ${mNow} trừ phí ${mBase}</h3><${DivList} rows=${nvR} /></div><div><h3>Theo kênh bán: phí ${mNow} trừ phí ${mBase}</h3><${DivList} rows=${chR} /></div></div>
      <p class="fine3">Thanh đỏ: phí ${mNow} thấp hơn ${mBase}. Thanh xanh: cao hơn. Cột số: chênh bằng tiền và bằng % so với ${mBase}. Chỉ hiện dòng chênh đáng kể.</p>
      <div class="cans"><span class="ic" aria-hidden="true">${DI.spark}</span><div><p class="t">Đơn vị hụt ở đâu? <small>tính tự động từ bảng trên</small></p>
        <p>Phí ${mNow} ${d<0?'giảm':'tăng'} <b>${mS(Math.abs(d))}</b>${dp!=null?' ('+sPct(dp)+')':''} so với ${bl}. ${neg.length?'Hụt nhiều nhất ở '+neg.map(r=>r.dim+' '+r.label+' ('+signM(r.v)+')').join('; ')+'.':'Không có nghiệp vụ hay kênh nào hụt đáng kể.'} ${pos.length?'Tăng nhiều nhất ở '+pos.map(r=>r.dim+' '+r.label+' ('+signM(r.v)+')').join('; ')+'.':''}</p>
        <${AiNote} label="Trợ lý AI phân tích phần hụt" k=${'self|'+id+'|'+basis} build=${buildSelf} /></div></div>
      <p class="cap"><${SynTag} /> <b>Có kỳ mô phỏng.</b> Phí ${mNow} khớp tệp BIC; phí tháng trước và cùng kỳ năm trước là dữ liệu mô phỏng. Chỉ dùng để minh họa cách đọc, chưa kết luận tăng trưởng của đơn vị.</p><//>`:null}
    <${Card} id="h-out" cls=${M.syn?'d5':'d12'} icon=${DI.target} title=${'Tham chiếu theo quy mô kế hoạch · '+sl}>
      <h3 class="h3s">% so với ${planWord(flt)} tháng ${S.Mo}/${S.Y}<small> = phí tạm tính tháng ÷ kế hoạch · vạch đen = 100%${isSliced(flt)?' · kế hoạch phân bổ mô phỏng':''}</small></h3>
      <ul class="bml">${bm.map(([t,v,me])=>html`<li key=${t} class=${me?'me':''}><span class="nm">${t}</span><span class="tk" aria-hidden="true"><i class=${lvlOf(v)||''} style=${{width:(v||0)/bmx*100+'%'}}></i><u style=${{left:PLAN_FULL/bmx*100+'%'}}></u></span><b class=${'num '+(lvlOf(v)||'')}>${v!=null?pct(v):'—'}</b></li>`)}</ul>
      <p class="fine3">4 CTTV cùng quy mô kế hoạch: ${X.peers.map(x=>x.name.replace(/^BIC /,'')).join(', ')}. Chọn theo kế hoạch năm gần với đơn vị nhất. Đây là mốc tham chiếu theo quy mô, chưa phải chỉ số tiềm năng địa bàn.</p>
      <h3 class="h3s">Chênh benchmark<small> theo từng mảng nghiệp vụ × kênh, đơn vị: phí mỗi tháng</small></h3>
      ${X.pot.length?html`<ul class="potl">${X.pot.map(x=>html`<li key=${x.k}><span class="nm">${cellLab(x.k)}</span><b>${mS(x.v)}/tháng</b><small>đơn vị đang có ${mRate(x.m)}/tháng · cùng tỷ lệ phí ÷ kế hoạch như nhóm tham chiếu: ${mS(x.exp)}/tháng</small></li>`)}</ul>`:html`<p class="empty">Không có mảng nào thấp hơn nhóm tham chiếu một cách đáng kể.</p>`}
      <div class="cans"><span class="ic" aria-hidden="true">${DI.spark}</span><div><p class="t">Đọc phép so này thế nào? <small>tính tự động từ bảng trên</small></p>
        <p>${X.pot.length?html`Chênh benchmark cộng ${X.pot.length} mảng là <b>${mS(potSum)}</b>, bằng ${pct(potSum/X.T*100)} kế hoạch của đơn vị trong phạm vi đang xem. Lớn nhất là <b>${cellLab(X.pot[0].k)}</b>. Đây là khoảng cách so với mốc tham chiếu, dùng để đặt câu hỏi cho đơn vị, chưa phải phần phí chắc chắn làm thêm được.`:'Đơn vị không thấp hơn nhóm tham chiếu ở mảng nào đáng kể.'} ${X.own!=null&&X.cl!=null?'So với cả cụm: '+pts(X.own-X.cl)+'; so với toàn hệ thống: '+pts(X.own-X.sys)+'.':''}</p>
        <${AiNote} label="Trợ lý AI gợi ý câu hỏi cho đơn vị" k=${'pot|'+id+flt.product+flt.channel} build=${buildPot} /></div></div><//>
  </div>`;
}
