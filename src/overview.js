/* ================= Tổng quan (12/2026): bản minh họa anh Thành + lưới CTTV anh Tuấn, sửa theo góp ý 12/12 =================
   Thứ tự: 6 ô chỉ số · Tốc độ tháng (đã khóa) · Bản đồ nhiệt CTTV theo cụm · Tỷ trọng · Xu hướng 3 năm · Hoàn thành KH · Tăng trưởng.
   Mỗi biểu đồ có một dòng nhận định. Chi tiết phụ hiện khi rê chuột (hoặc chạm) vào số.
   Kế hoạch luôn tính cả tháng (KH lũy kế = 1/1 đến hết tháng). Tháng đang chạy: chỉ số cùng kỳ lấy phần tương ứng số ngày làm việc đã qua (PLAN_FRAC); pm/pYs chỉ dùng làm vạch tiến độ. */

const OV_C={dk:'#0A5550',gr:'#2E9C94',yl:'#FFA600',or:'#FF6B7B',rd:'#C8324A',ne:'#CDD6D5',on:'#A7C2BE',te:'#0D746E',lo:'#FFA600',ink:'#13201E'};
const OV_PAL=['#0D746E','#0083B0','#7682DE','#E46CCA','#FF6B7B','#FFA600','#A3B1AF'];
const OV_PALX=['#9F1239','#3F6212','#1E40AF','#854D0E','#155E75','#7C2D12'];   // v69 · màu đậm thêm khi tỷ trọng có hơn 6 phần
const OV_DARKTXT=new Set(['yl','ne','on','lo','or']);
const ovTxt=l=>OV_DARKTXT.has(l)?'#17221F':'#fff';

function ovUseW(def){const ref=useRef(null),[w,setW]=useState(def);
  useEffect(()=>{const el=ref.current;if(!el)return;const f=()=>setW(Math.max(280,Math.round(el.clientWidth)));f();
    if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',f);return ()=>window.removeEventListener('resize',f);}
    const ro=new ResizeObserver(f);ro.observe(el);return ()=>ro.disconnect();},[]);return [ref,w];}
const ovFrac=()=>REAL?PLAN_FRAC:1;
const ovKh=()=>PLAN_REF?'mốc':'KH';

/* Cộng dồn theo 4 chiều (cụm, CTTV, nghiệp vụ, kênh) và toàn phạm vi */
function ovAgg(M,pred){
  const S=M.syn,O=M.ops,F=S.asOfDefault<S.nDays?ovFrac():1,Mo=S.Mo,mi=O.mIdx.get(S.period);   // tháng đã trọn: kế hoạch tính đủ tháng
  const z=()=>({a:0,a5:0,pm:0,pmF:0,ly:0,ytd:0,pY:0,pYs:0,pYr:0,lyY:0});   // pY: KH lũy kế 1/1 đến hết tháng đang xem (anh Vũ 14/12); pYs: tới ngày đang xem, chỉ dùng làm vạch tiến độ
  const add=(g,o)=>{for(const k in o)if(k!=='k')g[k]+=o[k];};
  const T=z(),dims={cl:new Map(),co:new Map(),p:new Map(),ch:new Map()},seen=new Set();
  for(const c of S.cells){if(!pred(c))continue;
    const h=O.hist.get(c.k),at=i=>h&&i>=0&&!isNaN(h[i])?h[i]:0,o=z();
    o.a=c.act;o.a5=c.a5||0;o.pmF=c.plan;o.pm=c.plan*F;o.ly=at(mi-12)*F;
    for(let k=1;k<=12;k++){o.pYr+=(c.planY&&c.planY[k])||0;if(k<Mo){o.ytd+=(c.actY&&c.actY[k])||0;o.pY+=(c.planY&&c.planY[k])||0;o.lyY+=at(mi-12-(Mo-k));}}
    o.pYs=o.pY+o.pm;o.ytd+=o.a;o.pY+=o.pmF;o.lyY+=o.ly;
    add(T,o);
    const cl=(M.coById.get(c.co)||{}).cl||'';
    for(const [d,k] of [['cl',cl],['co',c.co],['p',c.p],['ch',c.ch]]){if(d==='cl'&&!k)continue;let g=dims[d].get(k);if(!g){g=z();g.k=k;dims[d].set(k,g);}add(g,o);}
    seen.add(c.k);
  }
  // Ô không có phát sinh hay kế hoạch trong tháng này vẫn có lũy kế, cùng kỳ và kế hoạch các tháng khác: cộng từ lịch sử
  if(O.cells)O.cells.forEach((c,i)=>{if(seen.has(c.k)||!pred(c))return;const h=O.hist.get(c.k),pl=O.cellPlan&&O.cellPlan[i],at=(a,j)=>a&&j>=0&&!isNaN(a[j])?a[j]:0,o=z();
    o.ly=at(h,mi-12)*F;for(let k=1;k<=12;k++){const j=mi-(Mo-k);o.pYr+=at(pl,j);if(k<Mo){o.ytd+=at(h,j);o.pY+=at(pl,j);o.lyY+=at(h,j-12);}}o.pYs=o.pY;o.lyY+=o.ly;
    if(!(o.ytd||o.lyY||o.pYr))return;add(T,o);const cl=(M.coById.get(c.co)||{}).cl||'';
    for(const [d,k] of [['cl',cl],['co',c.co],['p',c.p],['ch',c.ch]]){if(d==='cl'&&!k)continue;let g=dims[d].get(k);if(!g){g=z();g.k=k;dims[d].set(k,g);}add(g,o);}});
  return {T,dims};
}
const ovR=(a,b)=>b>0?a/b*100:null;
const ovG=(a,b)=>b>0?(a-b)/b*100:null;
const ovName=(M,d,k)=>d==='cl'?clusterLabel(k):d==='co'?coLabel(M,k):d==='p'?(M.prodName[k]||k):k;
const ovDims=[['cl','Cụm'],['co','CTTV'],['p','Sản phẩm'],['ch','Kênh bán']];

const ovKUI=()=>typeof window!=='undefined'&&window.KUI&&window.KUI.SmoothTab?window.KUI:null;
/* Nút chọn trong thân thẻ dùng Swipe Tabs của Kokonut UI (thanh trượt theo tab, vuốt được). panels: mỗi tab một nội dung, vuốt ngang để chuyển. */
function OvTabs({v,set,opts,label,panels,cls,pcls}){const K=ovKUI();
  if(!K)return html`<span class="seg2 ov-seg2" role="tablist" aria-label=${label}>${opts.map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${v===k?'true':'false'} onClick=${()=>set(k)}>${l}</button>`)}</span>${panels?panels(v):null}`;
  return html`<div class=${'kui ov-kt'+(panels?' has-p':'')+(cls?' '+cls:'')}><${K.SmoothTab} className="max-w-none" label=${label} value=${v} onChange=${set}
    panelClassName=${pcls||'p-0 min-h-0'} items=${opts.map(([k,l])=>({id:k,title:l,content:panels?html`<div class="kui-out">${panels(k)}</div>`:undefined}))} /></div>`;}
function OvSeg({v,set,opts,label,body}){
  if(body&&ovKUI())return html`<${OvTabs} v=${v} set=${set} opts=${opts} label=${label} />`;
  return html`<span class=${body?'seg2 ov-seg2':'seg live'} role="tablist" aria-label=${label}>${opts.map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${v===k?'true':'false'} onClick=${()=>set(k)}>${l}</button>`)}</span>`;
}

/* ---------- Chú thích nổi: một phần tử dùng chung, dựng bằng textContent ---------- */
let OV_TT=null,OV_TTon=false;
function ovTipEl(){if(OV_TT)return OV_TT;const el=document.createElement('div');el.className='ov-tt';el.setAttribute('role','tooltip');document.body.appendChild(el);OV_TT=el;
  const hide=()=>ovTipHide();window.addEventListener('scroll',hide,{passive:true,capture:true});
  document.addEventListener('touchstart',e=>{if(OV_TTon&&!(e.target.closest&&e.target.closest('[data-ovtip]')))hide();},{passive:true});return el;}
function ovTipShow(e,c){if(!c)return;const el=ovTipEl();el.textContent='';
  if(c.t){const h=document.createElement('div');h.className='ov-tt-h';h.textContent=c.t;el.appendChild(h);}
  for(const r of c.rows||[]){if(!r)continue;const p=document.createElement('div');p.className='ov-tt-r';
    const a=document.createElement('span');a.textContent=r[0];const b=document.createElement('b');b.textContent=r[1];if(r[2])b.className=r[2];
    if(r[3]){const i=document.createElement('i');i.style.background=r[3];a.prepend(i);}p.append(a,b);el.appendChild(p);}
  if(c.note){const n=document.createElement('div');n.className='ov-tt-n';n.textContent=c.note;el.appendChild(n);}
  el.classList.add('on');OV_TTon=true;ovTipMove(e);}
function ovTipMove(e){if(!OV_TT||!OV_TTon)return;let x=e&&e.clientX,y=e&&e.clientY;
  if(x==null||(x===0&&y===0)){const r=e&&e.currentTarget&&e.currentTarget.getBoundingClientRect?e.currentTarget.getBoundingClientRect():{left:0,bottom:0,width:0};x=r.left+r.width/2;y=r.bottom;}
  const w=OV_TT.offsetWidth,h=OV_TT.offsetHeight,vw=window.innerWidth,vh=window.innerHeight;
  let l=x+14,t=y+16;if(l+w>vw-8)l=Math.max(8,x-w-14);if(t+h>vh-8)t=Math.max(8,y-h-12);
  OV_TT.style.transform='translate('+Math.round(l)+'px,'+Math.round(t)+'px)';}
function ovTipHide(){if(OV_TT){OV_TT.classList.remove('on');}OV_TTon=false;}
function ovTipP(get){return {'data-ovtip':'1',onMouseEnter:e=>ovTipShow(e,get()),onMouseMove:ovTipMove,onMouseLeave:ovTipHide,onFocus:e=>ovTipShow(e,get()),onBlur:ovTipHide};}
const ovSgn=v=>v==null?'—':(v>=0?'+':MINUS)+nf(1,1).format(Math.abs(v));
/* v50 · Nhận định nhanh của từng biểu đồ: Claude (qua tài khoản người đang xem) viết đúng một câu từ số đang hiện trên thẻ.
   Chưa gọi được Claude thì hiện câu tính sẵn. Kết quả lưu theo phiên để không gọi lại khi số không đổi. */
const ovAI=(()=>{const mem=new Map();let q=Promise.resolve();
  const hk=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return 'ovai2:'+h;};
  const ready=async()=>{try{if(typeof AIcap==='undefined')return false;const s=await AIcap.get();if(!s)return false;if(AIcap.status().lastOk)return true;return (await AIcap.perm())==='granted';}catch(e){return false;}};
  function ask(title,facts,base){const k=hk(title+'|'+base+'|'+facts);
    if(mem.has(k))return mem.get(k);
    try{const v=sessionStorage.getItem(k);if(v){const p=Promise.resolve(v);mem.set(k,p);return p;}}catch(e){}
    const p=q.catch(()=>null).then(async()=>{if(!(await ready()))return null;
      const prompt='Bạn viết nhận định nhanh cho một biểu đồ trên dashboard điều hành doanh thu bán lẻ bảo hiểm BIC. Người đọc là giám đốc, đọc lướt.\n'+
        'Yêu cầu: đúng MỘT câu tiếng Việt, tối đa 16 từ, nói điều quan trọng nhất cần biết ở biểu đồ này và điều cần chú ý. Chỉ dùng số có trong dữ liệu dưới đây, giữ nguyên cách viết số. Không mở đầu bằng "Biểu đồ". Không markdown, không ngoặc kép. Chỉ trả về câu đó.\n'+
        'Tên biểu đồ: '+title+'\nNhận định tính sẵn: '+base+'\nChữ và số đang hiện trên thẻ: '+facts;
      const r=await aiText([{role:'user',content:prompt}],{cache:true,modelTier:'default'});
      let t=String(r&&r.text||'').replace(/[*_`#>"“”]/g,'').replace(/\s+/g,' ').trim();
      const m=/^(.+?[.!?])(\s|$)/.exec(t);if(m)t=m[1];
      if(!t||t.length>240)return null;try{sessionStorage.setItem(k,t);}catch(e){}return t;}).catch(()=>null);
    q=p;mem.set(k,p);return p;}
  return {ask};})();
function OvIns({children}){
  const ref=useRef(null),sig=useRef(''),tm=useRef(0),[ai,setAi]=useState(null),[base,setBase]=useState('');
  useEffect(()=>()=>{sig.current='#';clearTimeout(tm.current);},[]);
  useEffect(()=>{const el=ref.current;if(!el)return;const bEl=el.querySelector('.kk-ai-base');const b=(bEl?bEl.textContent:'').replace(/\s+/g,' ').trim();
    if(b===sig.current)return;sig.current=b;setBase(b);setAi(null);clearTimeout(tm.current);
    tm.current=setTimeout(()=>{if(sig.current!==b)return;const card=el.closest('section');if(!card)return;const h=card.querySelector('h2');
      const body=card.querySelector('.card-b')||card;let f='';
      try{const c=body.cloneNode(true);c.querySelectorAll('.ov-ins,.kk-mc,svg,button[aria-pressed="false"]').forEach(n=>n.remove());f=(c.textContent||'').replace(/\s+/g,' ').trim().slice(0,1600);}catch(e){}
      ovAI.ask(h?h.textContent.trim():'',f,b).then(v=>{if(v&&sig.current===b)setAi(v);});},800);});
  return html`<p class=${'ov-ins kk-ai'+(ai?' on':'')} ref=${ref} title=${ai||base}><span class="kk-ai-mk" aria-hidden="true">!</span><span class="kk-ai-t">${ai?html`<span key="ai">${ai}</span>`:null}<span class="kk-ai-base" hidden=${!!ai}>${children}</span></span>${ai?html`<span class="kk-ai-tag" ...${ovTipP(()=>({t:'Nhận định do Claude viết',rows:[],note:'Viết từ số đang hiện trên thẻ, qua tài khoản Claude của người xem. Câu tính sẵn: '+base}))}>AI</span>`:null}</p>`;
}

/* ---------- 6 ô chỉ số ---------- */
function OvKpis({M,A}){
  const S=M.syn,T=A.T,Mo=S.Mo,Y=S.Y,kh=ovKh(),part=AS_OF?' đến '+AS_OF:'';
  const gM=ovG(T.a,T.ly),gY=ovG(T.ytd,T.lyY),rM=ovR(T.a,T.pmF),rY=ovR(T.ytd,T.pY),rA=ovR(T.ytd,T.pYr);
  const cos=[...A.dims.co.values()].filter(g=>g.pY>0&&(M.coById.get(g.k)||{}).cl).map(g=>({k:g.k,r:g.ytd/g.pY*100}));
  const b1=cos.filter(c=>c.r>=100),b2=cos.filter(c=>c.r>=80&&c.r<100),b3=cos.filter(c=>c.r<80).sort((a,b)=>a.r-b.r);
  const lv=r=>r==null?'':r>=100?'ok':r>=90?'warn':'bad';
  const chip=g=>g==null?null:html`<span class=${'ov-k-d '+(g>=0?'up':'dn')}>${g>=0?'▲':'▼'} ${pct(Math.abs(g))} <small>svck</small></span>`;
  const bar=r=>r==null?null:html`<i class="ov-k-bar"><em class=${lv(r)} style=${{width:clamp(r,0,100)+'%'}}></em></i>`;
  const gapRow=(a,p)=>p>0?[a>=p?'Vượt':'Thiếu',mS(Math.abs(a-p)),a>=p?'up':'dn']:null;
  const names=l=>l.slice(0,4).map(c=>coLabel(M,c.k)+' '+pct(c.r,0)).join(', ')+(l.length>4?'…':'');
  const tile=(cls,head,big,extra,tip)=>html`<div class=${'ov-k '+cls} tabIndex="0" ...${ovTipP(tip)}><span class="ov-k-h">${head}</span><b>${big}</b>${extra}</div>`;
  return html`<section class="ov-kpis" aria-label="Chỉ số chính">
    ${tile('', 'Doanh thu tháng '+Mo+'/'+Y+part, mS(T.a),
      html`${T.a5?html`<i class="ov-k5"><em class="d1" style=${{width:clamp((T.a-T.a5)/T.a*100,0,100)+'%'}}></em><em class="d5" style=${{width:clamp(T.a5/T.a*100,0,100)+'%'}}></em></i>`:null}${chip(gM)}`,
      ()=>({t:'Doanh thu tháng '+Mo+'/'+Y+part,rows:[T.a5?['DTPS',mS(T.a-T.a5),'','#0D746E']:null,T.a5?['005 (tạm tính)',mS(T.a5),'','#8FD0C8']:null,['Cùng kỳ năm trước',mS(T.ly)],['Tăng trưởng',gPct(gM),gM>=0?'up':'dn']]}))}
    ${tile('', 'Lũy kế năm '+Y+part, mS(T.ytd), chip(gY),
      ()=>({t:'Lũy kế từ 1/1'+part,rows:[['Thực hiện',mS(T.ytd)],['Cùng kỳ lũy kế',mS(T.lyY)],['Chênh lệch',(T.ytd>=T.lyY?'+':MINUS)+mS(Math.abs(T.ytd-T.lyY)),T.ytd>=T.lyY?'up':'dn']]}))}
    ${tile(lv(rM),'Hoàn thành '+kh+' tháng '+Mo, rM==null?'—':pct(rM), bar(rM),
      ()=>({t:'Kế hoạch tháng '+Mo+'/'+Y,rows:[['Thực hiện'+part,mS(T.a)],[kh+' cả tháng '+Mo,mS(T.pmF)],gapRow(T.a,T.pmF)],note:kh+' tháng là kế hoạch cả tháng theo phân giao đầu năm.'}))}
    ${tile(lv(rY),'Hoàn thành '+kh+' lũy kế', rY==null?'—':pct(rY), bar(rY),
      ()=>({t:'Kế hoạch lũy kế 1/1 – hết tháng '+Mo,rows:[['Thực hiện'+part,mS(T.ytd)],[kh+' lũy kế đến hết tháng '+Mo,mS(T.pY)],gapRow(T.ytd,T.pY)],note:kh+' lũy kế = tổng '+kh+' từ tháng 1 đến hết tháng '+Mo+'.'}))}
    ${tile(lv(rA),'Hoàn thành '+kh+' năm '+Y, rA==null?'—':pct(rA), bar(rA),
      ()=>({t:'Kế hoạch năm '+Y,rows:[['Thực hiện',mS(T.ytd)],[kh+' năm',mS(T.pYr)],['Còn phải làm',mS(Math.max(0,T.pYr-T.ytd)),'dn']]}))}
    ${tile('ov-k-co','CTTV đạt '+kh+' lũy kế', html`${b1.length}<small> / ${cos.length}</small>`,
      html`<i class="ov-k-st"><em class="s1" style=${{flex:b1.length}}></em><em class="s2" style=${{flex:b2.length}}></em><em class="s3" style=${{flex:b3.length}}></em></i>
        <span class="ov-k-bk"><span><i class="s1"></i><b>${b1.length}</b> ≥100%</span><span><i class="s2"></i><b>${b2.length}</b> 80–100%</span><span><i class="s3"></i><b>${b3.length}</b> dưới 80%</span></span>`,
      ()=>({t:'CTTV theo mức hoàn thành '+kh+' lũy kế',rows:[['Đạt từ 100%',b1.length+' CTTV','up','#0D746E'],['Từ 80% đến dưới 100%',b2.length+' CTTV','','#FFA600'],['Dưới 80%',b3.length+' CTTV','dn','#C8324A']],
        note:b3.length?'Dưới 80%: '+names(b3):b1.length?'Đạt: '+names(b1.slice().sort((a,b)=>b.r-a.r)):null}))}
  </section>`;
}

/* v51 · Bảng màu đậm hơn cho toàn bộ biểu đồ Tổng quan (Nguyen 12/12: "nhìn quá nhạt"). Mọi màu nền đạt tối thiểu 3:1 với nền trắng. */
OV_PAL.splice(0,OV_PAL.length,'#00605C','#B87400','#16305A','#C2410C','#0E7490','#6D4BB0','#7C5A3A');
Object.assign(OV_C,{dk:'#064A2C',gr:'#178A4A',yl:'#E0A000',or:'#D9620B',rd:'#B71F1F',ne:'#8A9C98',on:'#5E8F89',te:'#00605C',lo:'#D98E00'});
/* v58 · Nút "i" (Cách đọc, ngắn gọn) ở góc phải trên mọi biểu đồ. Gắn theo id tiêu đề thẻ. */
const OV_INFO={
  'h-pz':[['Cột','Doanh thu từng ngày'],['Thiếu, vượt','Dự báo cuối tháng so kế hoạch']],
  'h-gw':[['Số','% tăng so cùng kỳ'],['Dưới 0','Đang giảm']],
  'h-gwd':[['Số','% tăng so cùng kỳ'],['Dưới 0','Đang giảm']],
  'h-ovgap':[['Thanh','Đã làm so kế hoạch'],['Vạch','Mức cần đạt tới hôm nay'],['Cần mỗi ngày','Để đủ kế hoạch']],
  'h-ovh':[['Ô','Một CTTV, xếp theo cụm'],['Màu','Xem thang màu phía trên'],['Bấm ô','Mở CTTV']],
  'h-ovtr':[['Ô','Một ngày'],['Màu đậm','Doanh thu cao']],
  'h-ovs':[['Vòng','Tỷ trọng từng mục'],['Bấm 1 lần','Xem số'],['Bấm 2 lần','Lọc cả trang']],
  'h-ovm':[['Số lớn','Tổng kỳ đang chọn'],['%','So kỳ liền trước'],['Nét đứt cam','Kỳ liền trước']],
  'h-ovt':[['Số lớn','Tổng 30, 90 hoặc 365 ngày gần nhất'],['%','So cùng số ngày liền trước'],['Nét đứt cam','Kỳ liền trước']],
  'h-ovc':[['Cột','% hoàn thành kế hoạch'],['Nét đứt','Mức hệ thống'],['Bấm cột','Lọc theo mục đó']],
  'h-ovg':[['Cột','% tăng so cùng kỳ'],['Đỏ','Đang giảm'],['Bấm cột','Lọc theo mục đó']]
};
(function(){
  const add=()=>{for(const id in OV_INFO){const h=document.getElementById(id);if(!h)continue;const hd=h.closest('header');if(!hd||hd.querySelector(':scope > .kk-info'))continue;
    const b=document.createElement('button');b.type='button';b.className='kk-info';b.textContent='i';b.setAttribute('aria-label','Cách đọc: '+h.textContent.trim());
    const c=()=>({t:'Cách đọc',rows:OV_INFO[id]});
    b.addEventListener('mouseenter',e=>ovTipShow(e,c()));b.addEventListener('mousemove',ovTipMove);b.addEventListener('mouseleave',ovTipHide);
    b.addEventListener('focus',e=>ovTipShow(e,c()));b.addEventListener('blur',ovTipHide);b.addEventListener('click',e=>ovTipShow(e,c()));
    hd.appendChild(b);}};
  let t=0;const mo=new MutationObserver(()=>{if(t)return;t=requestAnimationFrame(()=>{t=0;try{add();}catch(e){}});});
  try{add();mo.observe(document.getElementById('root')||document.body,{childList:true,subtree:true});}catch(e){}
})();
/* ---------- Tỷ trọng doanh thu: vòng xoay kiểu Kokonut spending-ring ---------- */
function OvShare({M,A,flt,setFlt}){
  const [bs,setBs]=useState('ytd'),[dim,setDim]=useState('p'),[sel,setSel]=useState(0);
  const rows=[...A.dims[dim].values()].map(g=>({k:g.k,v:bs==='ytd'?g.ytd:g.a})).filter(r=>r.v>0).sort((a,b)=>b.v-a.v);
  const lim=dim==='cl'?rows.length:6;   // v69 · theo cụm: hiện đủ mọi cụm, không gộp "Khác" (anh Vũ 14/12)
  const top=rows.slice(0,lim),rest=rows.slice(lim).reduce((s,r)=>s+r.v,0);if(rest>0)top.push({k:'__',v:rest,n:rows.length-lim});
  const tot=top.reduce((s,r)=>s+r.v,0);
  const C=120,R=90,SW=22,GAP=top.length>1?2.4:0;
  let at=0;const arcs=top.map((r,i)=>{const sw=r.v/tot*360,s={from:at,to:at+sw,mid:at+sw/2};at+=sw;return {...s,c:r.k==='__'?OV_PAL[OV_PAL.length-1]:i<OV_PAL.length-1?OV_PAL[i]:OV_PALX[(i-OV_PAL.length+1)%OV_PALX.length],r};});
  const pol=(deg)=>{const a=deg*Math.PI/180;return (C+R*Math.sin(a)).toFixed(2)+' '+(C-R*Math.cos(a)).toFixed(2);};
  const arcD=(f,t)=>t-f>=359.5?`M${C} ${C-R}A${R} ${R} 0 1 1 ${C-0.01} ${C-R}`:`M${pol(f)}A${R} ${R} 0 ${t-f>180?1:0} 1 ${pol(t)}`;
  const nm=r=>r.k==='__'?'Khác ('+r.n+')':ovName(M,dim,r.k);
  const pick=k=>{if(k==='__')return;if(dim==='cl')setFlt({...flt,cluster:flt.cluster===k?'':k,company:''});else if(dim==='co')setFlt({...flt,company:flt.company===k?'':k});else if(dim==='p')setFlt({...flt,product:flt.product===k?'':k});else setFlt({...flt,channel:flt.channel===k?'':k});};
  const active=dim==='cl'?flt.cluster:dim==='co'?flt.company:dim==='p'?flt.product:flt.channel;
  const tip=r=>()=>({t:nm(r),rows:[['Doanh thu',mS(r.v)],['Tỷ trọng',pct(r.v/tot*100)]],note:r.k==='__'?null:(active===r.k?'Đang lọc cả trang theo mục này. Bấm lần nữa để bỏ lọc.':'Bấm để xoay tới, bấm lần nữa để lọc cả trang.')});
  const key=dim+'|'+bs;
  useEffect(()=>{setSel(0);},[key]);
  const si=arcs.length?Math.min(sel,arcs.length-1):0,cur=arcs[si];
  const rot=useRef({a:0,k:''});
  if(cur){const goal=-cur.mid,w=((((goal-rot.current.a+180)%360)+360)%360)-180;rot.current.a=rot.current.k!==key?goal:rot.current.a+w;rot.current.k=key;}
  const choose=i=>{if(i===si)pick(arcs[i].r.k);else setSel(i);};
  const onKey=e=>{const n=arcs.length;if(!n)return;const st={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];let nx=null;
    if(st)nx=(si+st+n)%n;else if(e.key==='Home')nx=0;else if(e.key==='End')nx=n-1;else if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(cur.r.k);return;}
    if(nx!=null){e.preventDefault();setSel(nx);}};
  const t1=top[0],t2=top[1];
  return html`<section class="card ov-card" aria-labelledby="h-ovs"><header class="card-h"><h2 id="h-ovs">Tỷ trọng doanh thu</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['ytd','Lũy kế năm'],['m','Tháng '+M.syn.Mo]]} label="Kỳ" /></div></header>
    <div class="card-b">${t1&&tot>0?html`<${OvIns}><b>${nm(t1)}</b> chiếm <b>${pct(t1.v/tot*100,0)}</b>${t2?html`, cùng <b>${nm(t2)}</b> là <b>${pct((t1.v+t2.v)/tot*100,0)}</b> doanh thu`:null}.<//>`:null}
      <div class="ov-tb"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${[['cl','Cụm'],['co','CTTV'],['p','Sản phẩm'],['ch','Kênh bán']]} label="Chiều" /></div>
      <div class="ov-donut kk">${tot>0&&cur?html`<div class="kk-sr-w">
          <div class="kk-sr-top"><span>${bs==='ytd'?'Lũy kế năm':'Tháng '+M.syn.Mo}</span><b>${mS(tot)}</b></div>
          <div class="kk-sr" role="slider" tabIndex="0" aria-label="Tỷ trọng doanh thu. Dùng phím mũi tên để xoay vòng, Enter để lọc cả trang." aria-valuemin="1" aria-valuemax=${arcs.length} aria-valuenow=${si+1} aria-valuetext=${nm(cur.r)+', '+mS(cur.r.v)+', '+pct(cur.r.v/tot*100,0)} onKeyDown=${onKey}>
            <svg viewBox="0 0 240 240" aria-hidden="true">
              <g key=${key} class="kk-sr-g" style=${{transform:'rotate('+rot.current.a.toFixed(3)+'deg)'}}>
                ${arcs.map((a,i)=>html`<path key=${a.r.k} class=${'sl'+(i===si?'':' off')} d=${arcD(a.from+GAP/2,a.to-GAP/2)} stroke=${a.c} strokeWidth=${i===si?SW+8:SW} onClick=${()=>choose(i)} ...${ovTipP(tip(a.r))}></path>`)}
              </g>
              <path class="kk-sr-mk" d="M115 2 L125 2 L120 8 Z"></path>
            </svg>
            <div class="kk-sr-c" key=${key+'|'+si}>
              <p class="n"><i style=${{background:cur.c}}></i><span>${nm(cur.r)}</span></p>
              <p class="v">${mS(cur.r.v)}</p>
              <p class="s">${pct(cur.r.v/tot*100,0)} tổng</p>
              ${cur.r.k==='__'?null:html`<p class="h">${active===cur.r.k?'Đang lọc cả trang':'Bấm lần nữa để lọc'}</p>`}
            </div>
          </div></div>
        <ul class="ov-lg kk">${arcs.map((a,i)=>html`<li key=${a.r.k}><button type="button" aria-pressed=${i===si?'true':'false'} class=${active===a.r.k?'flt':''} onClick=${()=>choose(i)} ...${ovTipP(tip(a.r))}><i style=${{background:a.c}}></i><span>${nm(a.r)}</span><b>${pct(a.r.v/tot*100,0)}</b></button></li>`)}</ul>`
        :html`<p class="ov-empty">Chưa có doanh thu.</p>`}</div></div></section>`;
}

/* Bản vòng tròn cũ, giữ lại để đối chiếu, không còn dùng */
function OvShareOld({M,A,flt,setFlt}){
  const [bs,setBs]=useState('ytd'),[dim,setDim]=useState('p');
  const rows=[...A.dims[dim].values()].map(g=>({k:g.k,v:bs==='ytd'?g.ytd:g.a})).filter(r=>r.v>0).sort((a,b)=>b.v-a.v);
  const top=rows.slice(0,6),rest=rows.slice(6).reduce((s,r)=>s+r.v,0);if(rest>0)top.push({k:'__',v:rest,n:rows.length-6});
  const tot=top.reduce((s,r)=>s+r.v,0);
  let ang=-Math.PI/2;const R=82,r0=54,cx=92,cy=92;
  const arcs=top.map((r,i)=>{const a0=ang,a1=ang+r.v/tot*Math.PI*2;ang=a1;const big=a1-a0>Math.PI?1:0;
    const p=(rr,a)=>(cx+rr*Math.cos(a)).toFixed(2)+','+(cy+rr*Math.sin(a)).toFixed(2);
    const d=top.length===1?`M${cx-R},${cy}a${R},${R} 0 1,0 ${2*R},0a${R},${R} 0 1,0 ${-2*R},0M${cx-r0},${cy}a${r0},${r0} 0 1,1 ${2*r0},0a${r0},${r0} 0 1,1 ${-2*r0},0`
      :`M${p(R,a0)}A${R},${R} 0 ${big} 1 ${p(R,a1)}L${p(r0,a1)}A${r0},${r0} 0 ${big} 0 ${p(r0,a0)}Z`;
    return {d,c:r.k==='__'?'#C5CECD':OV_PAL[i%(OV_PAL.length-1)],r};});
  const nm=r=>r.k==='__'?'Khác ('+r.n+')':ovName(M,dim,r.k);
  const pick=k=>{if(k==='__')return;if(dim==='cl')setFlt({...flt,cluster:flt.cluster===k?'':k,company:''});else if(dim==='co')setFlt({...flt,company:flt.company===k?'':k});else if(dim==='p')setFlt({...flt,product:flt.product===k?'':k});else setFlt({...flt,channel:flt.channel===k?'':k});};
  const tip=r=>()=>({t:nm(r),rows:[['Doanh thu',mS(r.v)],['Tỷ trọng',pct(r.v/tot*100)]]});
  const t1=top[0],t2=top[1];
  return html`<section class="card ov-card" aria-labelledby="h-ovs"><header class="card-h"><h2 id="h-ovs">Tỷ trọng doanh thu</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['ytd','Lũy kế năm'],['m','Tháng '+M.syn.Mo]]} label="Kỳ" /></div></header>
    <div class="card-b">${t1&&tot>0?html`<${OvIns}><b>${nm(t1)}</b> chiếm <b>${pct(t1.v/tot*100,0)}</b>${t2?html`, cùng <b>${nm(t2)}</b> là <b>${pct((t1.v+t2.v)/tot*100,0)}</b> doanh thu`:null}.<//>`:null}
      <div class="ov-tb"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${[['cl','Cụm'],['co','CTTV'],['p','Sản phẩm'],['ch','Kênh bán']]} label="Chiều" /></div>
      <div class="ov-donut">${tot>0?html`<svg viewBox="0 0 184 184" role="img" aria-label="Tỷ trọng doanh thu">
          ${arcs.map(a=>html`<path key=${a.r.k} d=${a.d} fill=${a.c} class="ov-arc" onClick=${()=>pick(a.r.k)} ...${ovTipP(tip(a.r))}></path>`)}
          <text x="92" y="92" text-anchor="middle" class="ov-dc-v">${nf(0,0).format(tot/1e9)}</text><text x="92" y="110" text-anchor="middle" class="ov-dc-l">tỷ đồng</text></svg>
        <ul class="ov-lg">${arcs.map(a=>html`<li key=${a.r.k}><button type="button" onClick=${()=>pick(a.r.k)} disabled=${a.r.k==='__'} ...${ovTipP(tip(a.r))}><i style=${{background:a.c}}></i><span>${nm(a.r)}</span><b>${pct(a.r.v/tot*100,0)}</b></button></li>`)}</ul>`
        :html`<p class="ov-empty">Chưa có doanh thu.</p>`}</div></div></section>`;
}

/* ---------- Biểu đồ cột dùng chung ---------- */
function OvBars({rows,refV,refLab,fmt,col,onPick,kind}){
  const [ref,cw]=ovUseW(900);const n=rows.length;if(!n)return html`<div ref=${ref}><p class="ov-empty">Chưa có dữ liệu cho bộ lọc này.</p></div>`;
  const vals=rows.map(r=>r.v).concat(refV!=null?[refV]:[]);
  const tp=r=>ovTipP(()=>({t:r.label,rows:[[kind==='pct'?'Hoàn thành':'Tăng trưởng',fmt(r.v),'',col(r.v)],...(r.tip||[]),refV!=null?['So mức hệ thống',ovSgn(r.v-refV)+' điểm',r.v>=refV?'up':'dn']:null]}));
  if(cw<560){
    let mx=Math.max(0,...vals),mn=Math.min(0,...vals);if(kind==='pct')mn=0;const sp=(mx-mn)||1,LW=100,VW=56,BW=Math.max(60,cw-LW-VW-8),rh=26,H=rows.length*rh+8;
    const bx=v=>LW+(v-mn)/sp*BW;
    return html`<div class="ov-bars" ref=${ref}><svg viewBox=${'0 0 '+cw+' '+H} width=${cw} height=${H} role="img" aria-label=${refLab}>
      ${rows.map((r,i)=>{const y=4+i*rh,x0=bx(Math.max(mn,Math.min(0,mx))),x1=bx(r.v);return html`<g key=${r.k} class="ov-bar" onClick=${()=>onPick&&onPick(r.k)} role="button" tabIndex="0" aria-label=${r.label+': '+fmt(r.v)} ...${tp(r)}>
        <rect x=${LW-100} y=${y} width=${cw} height=${rh} fill="transparent"/>
        <text x=${LW-6} y=${y+16} text-anchor="end" class="ov-bl">${r.label.length>14?r.label.slice(0,13)+'…':r.label}</text>
        <rect class="b" x=${Math.min(x0,x1)} y=${y+4} width=${Math.max(1,Math.abs(x1-x0))} height=${rh-8} rx=${Math.min(8,(rh-8)/2)} fill=${col(r.v)}/>
        <text x=${LW+BW+VW} y=${y+16} text-anchor="end" class="ov-bv">${fmt(r.v)}</text></g>`;})}
      ${refV!=null?html`<line x1=${bx(refV)} x2=${bx(refV)} y1="0" y2=${H} class="ov-ref"/>`:null}</svg></div>`;
  }
  let hi=Math.max(0,...vals),lo=Math.min(0,...vals);if(kind==='pct')lo=0;
  const pad=(hi-lo)*0.14||10;hi+=pad;if(lo<0)lo-=pad*0.6;
  const rot=n*64>cw,L=rot?64:28,R=12,slot=Math.max(rot?26:40,(cw-L-R)/n),W=Math.max(cw,Math.round(slot*n+L+R)),bw=Math.min(56,slot*0.62),H=rot?310:256,top=34,bot=rot?92:28,ih=H-top-bot;
  const y=v=>top+(hi-v)/(hi-lo)*ih,x=i=>L+i*((W-L-R)/n)+((W-L-R)/n-bw)/2;   // nhãn xoay: chừa lề trái để tên cột đầu không bị cắt
  return html`<div class="ov-bars" ref=${ref}><svg viewBox=${'0 0 '+W+' '+H} width=${W} height=${H} role="img" aria-label=${refLab} class=${n>12?'kk-dense':''}>
    ${[0,1,2,3,4].map(k=>html`<line key=${'g'+k} x1="20" x2=${W-8} y1=${top+ih*k/4} y2=${top+ih*k/4} class="kk-grid"/>`)}<line x1="20" x2=${W-8} y1=${y(0)} y2=${y(0)} class="ov-ax"/>
    ${rows.map((r,i)=>{const y0=y(0),yv=y(r.v),h=Math.abs(yv-y0);return html`<g key=${r.k} class="ov-bar" onClick=${()=>onPick&&onPick(r.k)} role="button" tabIndex="0" aria-label=${r.label+': '+fmt(r.v)} ...${tp(r)}>
      <rect x=${x(i)-(slot-bw)/2} y=${top} width=${slot} height=${ih+bot} fill="transparent"/>
      <rect class="b" x=${x(i)} y=${Math.min(yv,y0)} width=${bw} height=${Math.max(1,h)} rx=${Math.min(8,bw/2,Math.max(1,h)/2)} fill=${col(r.v)}/>
      <text x=${x(i)+bw/2} y=${r.v>=0?yv-12:yv+22} text-anchor="middle" class="ov-bv">${fmt(r.v)}</text>
      ${rot?html`<text transform=${`translate(${x(i)+bw/2},${y(Math.min(0,lo))+12}) rotate(-45)`} text-anchor="end" class="ov-bl">${r.label}</text>`
        :html`<text x=${x(i)+bw/2} y=${H-10} text-anchor="middle" class="ov-bl">${r.label}</text>`}</g>`;})}
    ${refV!=null?html`<line x1="20" x2=${W-8} y1=${y(refV)} y2=${y(refV)} class="ov-ref"/><text x=${W-10} y=${y(refV)-6} text-anchor="end" class="ov-reft">${refLab}</text>`:null}
  </svg></div>`;
}
function ovPickFn(M,flt,setFlt,onOpen,dim){
  return k=>dim==='co'?onOpen(k):dim==='cl'?setFlt({...flt,cluster:flt.cluster===k?'':k,company:''}):dim==='p'?setFlt({...flt,product:flt.product===k?'':k}):setFlt({...flt,channel:flt.channel===k?'':k});
}
const ovDimWord={cl:'cụm',co:'CTTV',p:'sản phẩm',ch:'kênh'};
const ovList=l=>l.map((r,i)=>html`${i?', ':''}<b>${r.label}</b> ${r.f}`);
function OvCompletion({M,A,flt,setFlt,onOpen,dim0}){
  const [bs,setBs]=useState('lk'),[dim,setDim]=useState(dim0||'cl');const kh=ovKh();
  const T=A.T,sys=bs==='lk'?ovR(T.ytd,T.pY):ovR(T.ytd,T.pYr);
  const rows=[...A.dims[dim].values()].filter(g=>g.k!==BICIngest.NA_CO&&(dim!=='co'||(M.coById.get(g.k)||{}).cl)).map(g=>{const p=bs==='lk'?g.pY:g.pYr;return {k:g.k,v:ovR(g.ytd,p),label:ovName(M,dim,g.k),
    tip:[['Thực hiện',mS(g.ytd)],[kh+(bs==='lk'?' lũy kế':' năm'),mS(p)]]};}).filter(r=>r.v!=null).sort((a,b)=>b.v-a.v);
  const up=rows.filter(r=>sys!=null&&r.v>=sys),dn=rows.filter(r=>sys!=null&&r.v<sys);
  const F=r=>({label:r.label,f:'('+pct(r.v,0)+')'});
  return html`<section class="card ov-card" aria-labelledby="h-ovc"><header class="card-h"><h2 id="h-ovc">Tỷ lệ hoàn thành ${kh}</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['lk','Lũy kế'],['yr','Cả năm']]} label="Kỳ" /></div></header>
    <div class="card-b">${rows.length&&sys!=null?html`<${OvIns}><b>${up.length}/${rows.length}</b> ${ovDimWord[dim]} cao hơn mức hệ thống ${pct(sys)}. Kéo lên: ${ovList(up.slice(0,2).map(F))}${dn.length?html`. Kéo xuống: ${ovList(dn.slice(-2).reverse().map(F))}`:null}.<//>`:null}
      <div class="ov-tb"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${ovDims} label="Chiều" /></div>
      <${OvBars} rows=${rows} refV=${sys} refLab=${'Hệ thống '+(sys==null?'—':pct(sys))} fmt=${v=>pct(v)} kind="pct"
        col=${v=>sys!=null&&v>=sys?OV_C.te:OV_C.lo} onPick=${ovPickFn(M,flt,setFlt,onOpen,dim)} /></div></section>`;
}
function OvGrowth({M,A,flt,setFlt,onOpen,dim0}){
  const [bs,setBs]=useState('lk'),[dim,setDim]=useState(dim0||'cl');
  const T=A.T,sys=bs==='lk'?ovG(T.ytd,T.lyY):ovG(T.a,T.ly);
  const rows=[...A.dims[dim].values()].filter(g=>g.k!==BICIngest.NA_CO&&(dim!=='co'||(M.coById.get(g.k)||{}).cl)).map(g=>{const a=bs==='lk'?g.ytd:g.a,b=bs==='lk'?g.lyY:g.ly;return {k:g.k,v:ovG(a,b),label:ovName(M,dim,g.k),tip:[['Kỳ này',mS(a)],['Cùng kỳ',mS(b)]]};})
    .filter(r=>r.v!=null&&isFinite(r.v)).sort((a,b)=>b.v-a.v);
  const neg=rows.filter(r=>r.v<0),pos=rows.length-neg.length,F=r=>({label:r.label,f:'('+gPct(r.v)+')'});
  return html`<section class="card ov-card" aria-labelledby="h-ovg"><header class="card-h"><h2 id="h-ovg">Tăng trưởng so cùng kỳ</h2>
      <div class="card-r"><${OvSeg} v=${bs} set=${setBs} opts=${[['lk','Lũy kế'],['m','Tháng '+M.syn.Mo]]} label="Kỳ" /></div></header>
    <div class="card-b">${rows.length?html`<${OvIns}><b>${pos}/${rows.length}</b> ${ovDimWord[dim]} tăng trưởng dương, hệ thống ${gPct(sys)}. Dẫn đầu: ${ovList(rows.slice(0,2).map(F))}${neg.length?html`. Đang giảm: ${ovList(neg.slice(-3).reverse().map(F))}`:html`. Thấp nhất: ${ovList([F(rows[rows.length-1])])}`}.<//>`:null}
      <div class="ov-tb"><${OvSeg} body=${1} v=${dim} set=${setDim} opts=${ovDims} label="Chiều" /></div>
      <${OvBars} rows=${rows} refV=${sys} refLab=${'Hệ thống '+gPct(sys)} fmt=${v=>gPct(v)} kind="g"
        col=${v=>v<0?OV_C.rd:sys!=null&&v>=sys?OV_C.te:OV_C.lo} onPick=${ovPickFn(M,flt,setFlt,onOpen,dim)} /></div></section>`;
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


/* ---------- Bản đồ nhiệt CTTV theo cụm ----------
   Cụm: khối chữ nhật xếp kiểu treemap, diện tích theo doanh thu lũy kế của cụm.
   CTTV trong cụm: ô Voronoi khít nhau (d3-voronoi-treemap), diện tích theo doanh thu lũy kế của CTTV.
   Màu theo góc nhìn đang chọn. Rê chuột xem đủ chỉ số, bấm để mở trang CTTV. */
const ovFc=(g,f)=>f===1?g.a:(g.a-g.a5)*f+g.a5;   // dự báo cuối tháng: DTPS chạy theo nhịp, 005 giữ nguyên
function ovLvKh(v){return v==null?'ne':v>=110?'dk':v>=100?'gr':v>=90?'yl':'rd';}
function ovLvG(v){return v==null?'ne':v>=10?'dk':v>=0?'gr':v>=-10?'yl':'rd';}
const OV_HV=[['lk','% KH phân khai'],['nam','% KH năm'],['ck','Tăng trưởng svck'],['qd','Quỹ đạo 10 tuần'],['tong','Tổng hợp']];
function ovRng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const ovHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
function ovCoData(M,A,TJ){
  const S=M.syn,fcF=S.asOfDefault>=S.nDays||!AS_OF?1:(S.wdTo(S.asOfDefault)>=5&&S.wdN>0?S.wdN/S.wdTo(S.asOfDefault):null);
  const co=[...A.dims.co.values()].filter(g=>g.k!==BICIngest.NA_CO&&(M.coById.get(g.k)||{}).cl&&(g.pY>0||g.ytd>0)).map(g=>{
    const c=M.coById.get(g.k)||{},t=TJ.sig.get(g.k);
    return {k:g.k,cl:c.cl,name:coLabel(M,g.k),lk:ovR(g.ytd,g.pY),nam:ovR(g.ytd,g.pYr),fc:fcF!=null&&g.pmF>0?ovFc(g,fcF)/g.pmF*100:null,
      ck:ovG(g.ytd,g.lyY),ytd:g.ytd,pY:g.pY,pYr:g.pYr,lyY:g.lyY,t:t||null,qd:t?t.s:'na'};});
  const byCl=new Map();co.forEach(d=>{if(!byCl.has(d.cl))byCl.set(d.cl,[]);byCl.get(d.cl).push(d);});
  for(const [,list] of byCl){const xs=list.map(d=>d.lk).filter(v=>v!=null).sort((a,b)=>a-b),md=xs.length?(xs.length%2?xs[(xs.length-1)/2]:(xs[xs.length/2-1]+xs[xs.length/2])/2):null;
    list.forEach(d=>{d.nh=d.lk!=null&&md!=null?d.lk-md:null;d.md=md;});}
  co.forEach(d=>{const f=d.fc!=null?d.fc:d.lk,ok=f!=null&&f>=97;d.tong=ok?(d.qd==='xau'?'yl':'gr'):(d.qd==='xau'?'rd':'or');});
  return {co,byCl,fcF};
}
function ovHeatLayout(byCl,clIds,W,H){
  const d3=window.d3;if(!d3||!d3.hierarchy||!d3.treemap)return null;
  const kids=clIds.filter(c=>byCl.has(c)).map(cl=>({cl,children:byCl.get(cl).map(d=>({d}))}));
  const root=d3.hierarchy({children:kids}).sum(n=>n.d?Math.max(n.d.ytd,1):0).sort((a,b)=>b.value-a.value);
  d3.treemap().size([W,H]).tile(d3.treemapSquarify.ratio(1.15)).paddingInner(5).paddingTop(n=>n.depth===1?22:0).round(true)(root);
  const out=[];
  for(const c of root.children||[]){
    const x0=c.x0,y0=c.y0+22,x1=c.x1,y1=c.y1,leaves=c.leaves();let cells;
    if(d3.voronoiTreemap&&leaves.length>1&&x1-x0>8&&y1-y0>8){
      try{const h=d3.hierarchy({children:c.data.children}).sum(n=>n.d?Math.max(n.d.ytd,1):0);
        d3.voronoiTreemap().clip([[x0,y0],[x0,y1],[x1,y1],[x1,y0]]).prng(ovRng(ovHash(c.data.cl))).maxIterationCount(60).convergenceRatio(0.004)(h);
        cells=h.leaves().map(l=>({d:l.data.d,poly:l.polygon.map(p=>[p[0],p[1]])}));}catch(e){cells=null;}}
    if(!cells)cells=leaves.map(l=>({d:l.data.d,poly:[[l.x0,l.y0],[l.x1,l.y0],[l.x1,l.y1],[l.x0,l.y1]]}));
    out.push({cl:c.data.cl,x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1,cells:cells.map(e=>{const a=Math.abs(d3.polygonArea?d3.polygonArea(e.poly):0),ct=d3.polygonCentroid?d3.polygonCentroid(e.poly):[(x0+x1)/2,(y0+y1)/2];return {...e,area:a,ct};})});
  }
  return out;
}
function OvHeat({M,A,pred,onOpen}){
  const S=M.syn,kh=ovKh(),[vw,setVw]=useState('lk'),[sel,setSel]=useState(null),ptr=useRef('mouse');
  const TJ=useMemo(()=>ovTraj(M,pred),[M,pred]);
  const D=useMemo(()=>ovCoData(M,A,TJ),[M,A,TJ]);
  const [ref,w]=ovUseW(1100);const H=w<640?Math.round(w*1.8):Math.round(clamp(w*0.43,380,560));
  const lay=useMemo(()=>ovHeatLayout(D.byCl,M.clusterIds,w,H),[D,w,H,M]);
  const fnsOf=vw=>{
    const lv=d=>vw==='tong'?d.tong:vw==='lk'||vw==='nam'?ovLvKh(d[vw]):vw==='ck'?ovLvG(d.ck):d.qd==='tot'?'dk':d.qd==='xau'?'rd':d.qd==='na'?'ne':'on';
    const val=d=>vw==='lk'?(d.lk==null?'—':pct(d.lk,0)):vw==='nam'?(d.nam==null?'—':pct(d.nam,0)):vw==='ck'?gPct(d.ck,0):vw==='tong'?(d.fc!=null?pct(d.fc,0):d.lk==null?'—':pct(d.lk,0))
    :d.qd==='tot'?'Tốt lên':d.qd==='xau'?'Xấu đi':d.qd==='na'?'—':'Ổn';
    const clVal=cl=>{const g=A.dims.cl.get(cl),list=D.byCl.get(cl)||[];if(!g)return '';
    if(vw==='lk')return pct(ovR(g.ytd,g.pY),1);if(vw==='nam')return pct(ovR(g.ytd,g.pYr),1);if(vw==='ck')return gPct(ovG(g.ytd,g.lyY));
    if(vw==='qd'){const x=list.filter(d=>d.qd==='xau').length;return x?x+' xấu đi':'ổn';}
    return D.fcF!=null&&g.pmF>0?'dự báo '+pct(ovFc(g,D.fcF)/g.pmF*100,0):'';};
    return {lv,val,clVal};};
  const {lv,val,clVal}=fnsOf(vw);
  /* v61 · Phân nhóm CTTV cần chú ý (Nguyen 13/12): theo % KH phân khai lũy kế và quỹ đạo 10 tuần */
  const flagOf=d=>{if(d.lk==null||(d.qd!=='xau'&&d.qd!=='tot'))return null;
    if(d.qd==='xau'&&d.nam!=null&&d.nam>=100)return {k:'warn',t:'Đã đủ '+kh+' năm nhưng quỹ đạo 10 tuần giảm'};
    if(d.qd==='xau'&&d.lk>=100)return {k:'note',t:'Theo kịp tiến độ nhưng quỹ đạo giảm'};
    if(d.qd==='tot'&&d.lk<100)return {k:'up',t:'Chưa theo kịp tiến độ nhưng quỹ đạo đi lên'};
    if(d.qd==='xau'&&d.lk<100)return {k:'bad',t:'Chưa theo kịp tiến độ và quỹ đạo xấu đi'};return null;};
  const FG=vw==='lk'?(()=>{const g={warn:[],note:[],up:[],bad:[]};for(const d of D.co){const f=flagOf(d);if(f)g[f.k].push(d);}return g;})():null;
  const qdTxt=d=>d.qd==='xau'?'Xấu đi':d.qd==='tot'?'Tốt lên':d.qd==='na'?'Chưa đủ số':'Ổn';
  const tip=d=>()=>({t:d.name+' · '+clusterLabel(d.cl),rows:[
    ['% '+kh+' phân khai (lũy kế)',d.lk==null?'—':pct(d.lk),'',OV_C[ovLvKh(d.lk)]],['% '+kh+' năm',d.nam==null?'—':pct(d.nam)],
    ['Tăng trưởng lũy kế svck',gPct(d.ck),d.ck>=0?'up':'dn'],['Dự báo tháng '+S.Mo+' / '+kh,d.fc==null?'—':pct(d.fc)],
    ['So trung vị cụm',d.nh==null?'—':ovSgn(d.nh)+' điểm',d.nh>=0?'up':'dn'],['Quỹ đạo 10 tuần',qdTxt(d)+(d.t&&d.qd!=='on'&&d.qd!=='na'?' ('+d.t.why+')':''),d.qd==='xau'?'dn':d.qd==='tot'?'up':''],
    ['Doanh thu lũy kế',mS(d.ytd)],[kh+' lũy kế',mS(d.pY)],flagOf(d)?['❗ Cần chú ý',flagOf(d).t,'dn']:null].filter(Boolean),
    note:(REAL?'Quỹ đạo tính trên Xe cơ giới. ':'')+'Bấm để mở trang CTTV.'});
  const click=d=>{if(ptr.current==='touch'&&sel!==d.k){setSel(d.k);return;}onOpen(d.k);};
  const LG={lk:[['dk','≥110%'],['gr','100–110%'],['yl','90–100%'],['rd','<90%']],nam:[['dk','≥110%'],['gr','100–110%'],['yl','90–100%'],['rd','<90%']],
    ck:[['dk','≥+10%'],['gr','0 đến +10%'],['yl','−10% đến 0'],['rd','<−10%']],qd:[['dk','Tốt lên'],['on','Ổn'],['rd','Xấu đi']],
    tong:[['gr','Dự báo đạt'],['yl','Đạt, nhịp giảm'],['or','Dự báo hụt'],['rd','Hụt, nhịp giảm']]}[vw];
  // nhận định một dòng
  const co=D.co,n=co.length,by=(f,dir)=>co.filter(d=>d[f]!=null).sort((a,b)=>dir*(a[f]-b[f]));
  const nm=l=>l.map((d,i)=>html`${i?', ':''}<b>${d.name}</b>`);
  let ins=null;
  if(n){if(vw==='lk'){const ok=co.filter(d=>d.lk>=100).length,low=by('lk',1).filter(d=>d.lk<90);ins=html`<b>${ok}/${n}</b> CTTV đạt ${kh} phân khai lũy kế. ${low.length?html`<b>${low.length}</b> CTTV dưới 90%, thấp nhất ${nm(low.slice(0,3))}.`:'Không CTTV nào dưới 90%.'}`;}
    else if(vw==='nam'){const s=by('nam',-1);ins=html`Hệ thống đạt <b>${pct(ovR(A.T.ytd,A.T.pYr))}</b> ${kh} năm. Cao nhất ${nm(s.slice(0,1))} (${pct(s[0].nam,0)}), thấp nhất ${nm(s.slice(-1))} (${pct(s[s.length-1].nam,0)}).`;}
    else if(vw==='ck'){const neg=by('ck',1).filter(d=>d.ck<0);ins=html`<b>${n-neg.length}/${n}</b> CTTV tăng trưởng dương so cùng kỳ. ${neg.length?html`Đang giảm: ${nm(neg.slice(0,4))}.`:'Không CTTV nào giảm.'}`;}
    else if(vw==='qd'){const x=co.filter(d=>d.qd==='xau'),t=co.filter(d=>d.qd==='tot');ins=x.length?html`<b>${x.length}</b> CTTV đang xấu đi trong 10 tuần: ${nm(x.slice(0,4))}. <b>${t.length}</b> CTTV tốt lên.`:html`Không CTTV nào xấu đi trong 10 tuần. <b>${t.length}</b> CTTV tốt lên.`;}
    else{const g=co.filter(d=>d.tong==='gr').length,r=co.filter(d=>d.tong==='rd');ins=html`<b>${g}/${n}</b> CTTV dự báo đạt ${kh} tháng với nhịp ổn. ${r.length?html`Cần chú ý: ${nm(r.slice(0,4))} dự báo hụt và đang xấu đi.`:'Không CTTV nào vừa hụt vừa xấu đi.'}`;}}
  return html`<section class="card ov-card ov-heat" aria-labelledby="h-ovh"><header class="card-h"><h2 id="h-ovh">Bản đồ nhiệt CTTV theo cụm</h2></header>
    <div class="card-b">${ins?html`<${OvIns}>${ins}<//>`:null}
      <div class="ov-tb"><span class="ov-scale" aria-label="Thang màu">${LG.map(([l,t])=>html`<span key=${l}><i style=${{background:OV_C[l]}}></i>${t}</span>`)}</span></div>
      ${FG&&(FG.warn.length+FG.note.length+FG.up.length+FG.bad.length)?html`<div class="kk-fg">${[['warn','Đủ '+kh+' năm, quỹ đạo giảm',FG.warn,'Cảnh báo'],['note','Theo kịp tiến độ, quỹ đạo giảm',FG.note,'Ghi chú'],['up','Chưa theo kịp, quỹ đạo đi lên',FG.up,'Theo dõi'],['bad','Chưa theo kịp, quỹ đạo xấu đi',FG.bad,'Cần xử lý']].filter(r=>r[2].length).map(([k,t,l,tag])=>html`<div key=${k} class=${'kk-fg-r '+k}><span class="kk-fg-m">!</span><b>${t}</b><span class="kk-fg-tag">${tag}</span><span class="kk-fg-n">${l.map((d,i)=>html`${i?', ':''}<button type="button" onClick=${()=>onOpen(d.k)}>${d.name}</button>`)}</span></div>`)}</div>`:null}
      <div class="ov-hm-w" ref=${ref}><${OvTabs} v=${vw} set=${setVw} opts=${OV_HV} label="Góc nhìn" cls="ov-hm-t" panels=${hv=>svgOf(hv)} /></div>
    </div></section>`;
  function svgOf(hv){const {lv,val,clVal}=fnsOf(hv),vw=hv;
    return lay?html`<svg class="ov-hm" viewBox=${'0 0 '+w+' '+H} width=${w} height=${H} role="img" aria-label="Bản đồ nhiệt CTTV theo cụm" onPointerDown=${e=>{ptr.current=e.pointerType||'mouse';}}>
        ${lay.map(c=>{const cw=c.x1-c.x0;return html`<g key=${c.cl} class="ov-hc">
          <rect x=${c.x0} y=${c.y0} width=${cw} height=${c.y1-c.y0} rx="6" class="ov-hc-bg"/>
          <text x=${(c.x0+c.x1)/2} y=${c.y0+15} text-anchor="middle" class="ov-hc-t">${cw>130?clusterLabel(c.cl)+' · ':cw>70?clusterLabel(c.cl).replace('Cụm ','C')+' · ':''}<tspan class="v">${clVal(c.cl)}</tspan></text>
          ${c.cells.map(e=>{const d=e.d,l=lv(d),s=Math.sqrt(e.area),fs=clamp(s/6.2,9,15),tc=ovTxt(l),show=s>30,sp=vw==='qd'&&d.t&&s>74;
            const xs=e.poly.map(p=>p[0]),bw=Math.min(Math.max(...xs)-Math.min(...xs),s*1.3),fn=Math.max(9,fs*0.82),mc=Math.floor((bw-10)/(fn*0.56));
            const nmS=d.name.length<=mc?d.name:mc>=6?d.name.slice(0,mc-1)+'…':'',showN=s>44&&!!nmS;
            return html`<g key=${d.k} class=${'ov-cell'+(sel===d.k?' sel':'')} role="button" tabIndex="0" aria-label=${d.name+': '+val(d)} onClick=${()=>click(d)} onKeyDown=${ev=>{if(ev.key==='Enter')onOpen(d.k);}} ...${ovTipP(tip(d))}>
              <path d=${'M'+e.poly.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'Z'} fill=${OV_C[l]} class="ov-poly"/>
              ${showN?html`<text x=${e.ct[0]} y=${e.ct[1]-(sp?22:fs*0.25)} text-anchor="middle" class="ov-cn" style=${{fontSize:fn+'px',fill:tc}}>${nmS}</text>`:null}
              ${show?html`<text x=${e.ct[0]} y=${sp?e.ct[1]-3:e.ct[1]+(showN?fs*0.95:fs*0.35)} text-anchor="middle" class="ov-cv" style=${{fontSize:fs+'px',fill:tc}}>${val(d)}</text>`:null}
              ${sp?html`<g transform=${`translate(${e.ct[0]-30},${e.ct[1]+5})`}><${OvSparkG} w=${d.t.w} col=${tc} /></g>`:null}</g>`;})}
        </g>`;})}
        ${hv==='lk'?html`<g class="kk-flags">${lay.flatMap(c=>c.cells).filter(e=>flagOf(e.d)).map(e=>{const s=Math.sqrt(e.area),top=Math.min(...e.poly.map(p=>p[1])),y=Math.max(top+13,e.ct[1]-Math.min(s*0.42,40));
          return html`<g key=${'f'+e.d.k} class=${'kk-flag '+flagOf(e.d).k} transform=${`translate(${e.ct[0].toFixed(1)},${y.toFixed(1)})`}><circle r="10"/><text y="5" text-anchor="middle">!</text></g>`;})}</g>`:null}</svg>`:html`<p class="ov-empty">Chưa dựng được bản đồ.</p>`;}
}
function OvSparkG({w,col}){const mn=Math.min(...w),mx=Math.max(...w),yy=v=>16-((v-mn)/(mx-mn||1))*14,xx=i=>i*(60/9);
  return html`<polyline points=${[...w].map((v,i)=>xx(i).toFixed(1)+','+yy(v).toFixed(1)).join(' ')} fill="none" stroke=${col} stroke-width="1.6" stroke-linejoin="round" opacity=".9"/><circle cx="60" cy=${yy(w[9])} r="2.2" fill=${col}/>`;}

/* ---------- Xu hướng doanh thu 3 năm: Ngày / Tuần / Tháng, so sánh năm hoặc liên tục ---------- */
const OV_YC=['#B5C0BE','#7682DE','#0D746E'];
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
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const Ys=[S.Y-2,S.Y-1,S.Y],day=864e5;
  const daily=useMemo(()=>g==='mo'?null:ovDaily(M,pred,pr),[M,pred,pr,g==='mo']);
  const P=useMemo(()=>{
    const ser=[];   // mỗi phần tử: {name,col,pts:[[xi,v,label]]}
    if(g==='mo'){
      const mo=new Float64Array(36).fill(NaN);
      for(const c of (O.cells||S.cells)){if(!pred(c)||(pr&&c.p!==pr))continue;const h=O.hist.get(c.k);if(!h)continue;for(let i=0;i<36;i++)if(!isNaN(h[i]))mo[i]=(isNaN(mo[i])?0:mo[i])+h[i];}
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
  const spread=REAL&&g!=='mo'&&pr!=='XCG';
  const onMove=e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W;const xv=P.xs[0]+(x-L)/(W-L-R)*(P.xs[1]-P.xs[0]);
    const rows=P.ser.map(s=>{let b=null,bd=1e18;for(const p of s.pts){const d=Math.abs(p[0]-xv);if(d<bd){bd=d;b=p;}}return b?{s,p:b}:null;}).filter(Boolean);
    setHot(rows.length?{x:rows[rows.length-1].p[0],rows}:null);
    if(rows.length){const lst=rows[rows.length-1],prv=rows.length>1?rows[rows.length-2]:null;
      ovTipShow(e,{t:md==='yoy'?lst.p[2].replace(/\/\d{4}.*$/,''):lst.p[2],rows:[...rows.slice().reverse().map(r=>[md==='yoy'?r.s.name+(r.p[3]?' (chưa trọn)':''):r.p[2],mS(r.p[1]),'',r.s.col]),
        md==='yoy'&&prv&&prv.p[0]===lst.p[0]?['So năm trước',gPct(ovG(lst.p[1],prv.p[1])),lst.p[1]>=prv.p[1]?'up':'dn']:null],
        note:spread?'Con người chưa có ngày phát sinh: phí mỗi kỳ chia đều theo ngày làm việc.':null});}};
  const prods=[['','Tổng'],...M.products.map(p=>[p.id,M.prodName[p.id]||p.id])];
  // nhận định: kỳ trọn gần nhất của năm nay so cùng kỳ, hoặc đỉnh khi xem liên tục
  let ins=null;
  if(md==='yoy'&&P.ser.length===3){const cur=P.ser[2].pts.filter(p=>!p[3]),lst=cur[cur.length-1],prv=lst&&P.ser[1].pts.find(p=>p[0]===lst[0]);
    if(lst&&prv){const gg=ovG(lst[1],prv[1]);ins=html`<b>${lst[2]}</b> đạt <b>${mS(lst[1])}</b>, <b class=${gg>=0?'up':'dn'}>${gPct(gg)}</b> so cùng kỳ năm trước.`;}}
  else if(P.ser[0]&&P.ser[0].pts.length){const s=P.ser[0].pts.filter(p=>!p[3]);if(s.length){const top=s.reduce((a,b)=>b[1]>a[1]?b:a),lst=s[s.length-1];
    ins=html`Đỉnh: <b>${top[2]}</b> (${mS(top[1])}). Gần nhất: <b>${lst[2]}</b> (${mS(lst[1])}).`;}}
  // v48 · Đầu thẻ kiểu Kokonut metric-card: số lớn của kỳ trọn gần nhất, đổi theo điểm đang rê chuột; đường năm nay có vùng nền chuyển màu
  const mc=(()=>{const main=P.ser[P.ser.length-1];if(!main)return null;const sol=main.pts.filter(p=>!p[3]);
    let p=null;if(hot){const r=hot.rows.find(r=>r.s===main);p=r?r.p:null;}if(!p)p=sol[sol.length-1];if(!p)return null;
    let ref=null,refL='';
    if(md==='yoy'&&P.ser.length>1){const ps=P.ser[P.ser.length-2],q=ps.pts.find(x=>x[0]===p[0]);if(q){ref=q[1];refL='so cùng kỳ '+ps.name;}}
    else{const i=main.pts.indexOf(p);if(i>0){ref=main.pts[i-1][1];refL=g==='mo'?'so tháng trước':g==='wk'?'so tuần trước':'so ngày trước';}}
    return {lab:p[2]+(p[3]?' · chưa trọn kỳ':''),v:p[1],gg:ref?ovG(p[1],ref):null,refL,hov:!!hot,k:main.name+'|'+p[0]};})();
  const mcArea=(()=>{const s=P.ser[P.ser.length-1],sol=s?s.pts.filter(p=>!p[3]):[];if(sol.length<2)return null;
    const b=yy(0).toFixed(1),d='M'+xx(sol[0][0]).toFixed(1)+','+b+'L'+sol.map(p=>xx(p[0]).toFixed(1)+','+yy(p[1]).toFixed(1)).join('L')+'L'+xx(sol[sol.length-1][0]).toFixed(1)+','+b+'Z';
    return html`<defs><linearGradient id="kk-mc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${s.col} stop-opacity=".24"/><stop offset="1" stop-color=${s.col} stop-opacity="0"/></linearGradient></defs><path d=${d} fill="url(#kk-mc-g)" class="kk-mc-area"/>`;})();
  return html`<section class="card ov-card" aria-labelledby="h-ovt"><header class="card-h"><h2 id="h-ovt">Xu hướng doanh thu ${S.Y-2}–${S.Y}</h2>
      <div class="card-r"><${OvSeg} v=${g} set=${setG} opts=${[['d','Ngày'],['wk','Tuần'],['mo','Tháng']]} label="Độ chi tiết" /></div></header>
    <div class="card-b">${mc?html`<div class=${'kk-mc'+(mc.hov?' hov':'')} aria-live="polite">
        <span class="kk-mc-l">${mc.hov?mc.lab:'Kỳ trọn gần nhất · '+mc.lab}</span>
        <b class="kk-mc-v" key=${mc.k}>${mS(mc.v)}</b>
        ${mc.gg!=null?html`<span class="kk-mc-d"><i class=${mc.gg>=0?'up':'dn'}>${mc.gg>=0?'▲':'▼'} ${gPct(mc.gg)}</i>${mc.refL}</span>`:null}</div>`:null}${ins?html`<${OvIns}>${ins}<//>`:null}
      <div class="ov-tb"><${OvSeg} body=${1} v=${md} set=${setMd} opts=${[['yoy','So sánh năm'],['cont','Liên tục']]} label="Cách xếp" />
      <${OvSeg} body=${1} v=${pr} set=${setPr} opts=${prods} label="Sản phẩm" />
      ${P.ser.length>1?html`<span class="ov-scale ov-yl">${P.ser.map(s=>html`<span key=${s.name}><i class="ln" style=${{background:s.col}}></i>${s.name}</span>`)}</span>`:null}</div>
      <div class="ov-trend" ref=${tref} data-ovtip="1"><svg viewBox=${'0 0 '+W+' '+H} width=${W} height=${H} role="img" aria-label="Xu hướng doanh thu" onMouseMove=${onMove} onMouseLeave=${()=>{setHot(null);ovTipHide();}}>
        ${yt.map(v=>html`<g key=${v}><line x1=${L} x2=${W-R} y1=${yy(v)} y2=${yy(v)} class="ov-grid"/><text x=${L-6} y=${yy(v)+4} text-anchor="end" class="ov-bl">${nf(0,0).format(v/unit)}</text></g>`)}
        <text x=${L-6} y=${T-3} text-anchor="end" class="ov-bl">${uL}</text>
        ${P.ticks.map(([x,l])=>html`<text key=${x} x=${xx(x)} y=${H-8} text-anchor="middle" class="ov-bl">${l}</text>`)}
        ${mcArea}
        ${P.ser.map(s=>{const sol=s.pts.filter(p=>!p[3]),pp=s.pts.find(p=>p[3]),lst=sol[sol.length-1],xy=p=>xx(p[0]).toFixed(1)+','+yy(p[1]).toFixed(1);
          return html`<g key=${s.name}><polyline class="ov-ln" points=${sol.map(xy).join(' ')} fill="none" stroke=${s.col} stroke-width=${s.w} stroke-linejoin="round"/>
            ${pp&&lst?html`<polyline points=${xy(lst)+' '+xy(pp)} fill="none" stroke=${s.col} stroke-width=${s.w} stroke-dasharray="4 4"/><circle cx=${xx(pp[0])} cy=${yy(pp[1])} r="4" fill="#fff" stroke=${s.col} stroke-width="2"/>`:null}</g>`;})}
        ${g==='mo'?P.ser.map(s=>s.pts.filter(p=>!p[3]).map(p=>html`<circle key=${s.name+p[0]} cx=${xx(p[0])} cy=${yy(p[1])} r="3.2" fill=${s.col}/>`)):null}
        ${hot?html`<line x1=${xx(hot.x)} x2=${xx(hot.x)} y1=${T} y2=${H-B} class="ov-hair"/>${hot.rows.map(r=>html`<circle key=${r.s.name} cx=${xx(r.p[0])} cy=${yy(r.p[1])} r="4.5" fill="#fff" stroke=${r.s.col} stroke-width="2.4"/>`)}`:null}
      </svg></div>
    </div></section>`;
}

/* ---------- Ghép phần tổng quan ---------- */
function OvTop({M,flt,inScope}){
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const A=useMemo(()=>ovAgg(M,pred),[M,pred]);
  return html`<${OvPer} M=${M} pred=${pred} A0=${A} lab="6 ô chỉ số, khoảng cách kế hoạch">${(M2,A2)=>html`<${OvKpis} M=${M2} A=${A2} /><${OvGap} M=${M2} A=${A2} />`}<//>`;
}
/* v68 · Kỳ xem: một ô chọn tháng chung cho cả trang (PerBar) và một ô riêng trên từng biểu đồ (OvPer). Dữ liệu có từ tháng nào thì chọn được từ tháng đó. */
const ovPerLab=m=>m?'Tháng '+Number(m.slice(5,7))+'/'+m.slice(0,4):'';
function PerBar({M,per,setPer}){const ops=M.ops;if(!ops||!M.syn)return null;const ms=ops.dataMonths||[];if(ms.length<2)return null;
  return html`<div class="kk-gper" role="group" aria-label="Kỳ xem chung"><label><span>Kỳ xem</span>
    <select value=${per} onChange=${e=>setPer(e.target.value===M.syn.period?'':e.target.value)}>${ms.slice().reverse().map(m=>html`<option key=${m} value=${m}>${ovPerLab(m)}${m===M.syn.period?' (mặc định)':''}</option>`)}</select></label></div>`;}
function OvPer({M,pred,A0,lab,children}){
  const ops=M.ops,base=M.syn?M.syn.period:'';const [p,setP]=useState('');const own=!!p&&p!==base;
  const M2=useMemo(()=>{if(!own||!ops)return M;const S=ops.view(p,false);return S?{...M,syn:S}:M;},[M,p]);
  const A=useMemo(()=>own&&pred&&M2.syn?ovAgg(M2,pred):A0,[M2,pred,A0]);
  const ms=ops?ops.dataMonths||[]:[];
  return html`<div class=${'kk-perw'+(own?' own':'')}>${ms.length>1?html`<div class="kk-perbar"><label>
      <select value=${own?p:''} onChange=${e=>setP(e.target.value)} aria-label=${'Kỳ xem'+(lab?' · '+lab:'')} title=${'Kỳ xem'+(lab?' · '+lab:'')}><option value="">Theo kỳ chung (${ovPerLab(base)})</option>${ms.slice().reverse().map(m=>html`<option key=${m} value=${m}>${ovPerLab(m)}</option>`)}</select></label></div>`:null}${children(M2,A)}</div>`;
}
/* v66 · Tầng CTTV: cùng bộ thẻ Tổng quan cho một CTTV (mặc định CTTV doanh thu lớn nhất trong phạm vi), chi tiết theo sản phẩm. */
function OvCoLevel({M,flt,setFlt,ct,onOpen,asOf,setAsOf,sliceTxt}){
  const list=useMemo(()=>M.cttv.filter(c=>inFlt(flt,'cluster',c.cl)).sort((a,b)=>((ct.get(b.id)||{}).v||0)-((ct.get(a.id)||{}).v||0)),[M,ct,flt.cluster,flt.mk]);
  const [pick,setPick]=useState('');
  const co=flt.company||(list.some(c=>c.id===pick)?pick:(list[0]||{}).id);
  if(!co||!M.coById.has(co))return null;
  const C=M.coById.get(co),f2={...flt,cluster:C.cl,company:co},isc=c=>c.id===co;
  return html`<div class="kk-lvl"><p class="kk-lvl-h">Bộ thẻ theo CTTV · <b>${C.name}</b> · ${clusterLabel(C.cl)}</p>
    <div class="kk-pick kk-pick-co"><label>Chọn CTTV <select value=${co} onChange=${e=>{if(flt.company)setFlt({...flt,company:e.target.value});else setPick(e.target.value);}}>${list.map(c=>html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</select></label>
      <button type="button" onClick=${()=>onOpen(co)}>Mở trang chi tiết</button></div></div>
    <${OvTop} M=${M} flt=${f2} inScope=${isc} />
    <div class="boards"><${PaceBoard} M=${M} flt=${f2} setFlt=${setFlt} D=${asOf} setD=${setAsOf} onOpen=${onOpen} inScope=${isc} scopeName=${C.name+sliceTxt} /></div>
    <${OvBottom} M=${M} flt=${f2} setFlt=${setFlt} onOpen=${onOpen} inScope=${isc} lvl="co" key=${'co'+co} />`;
}
function OvBottom({M,flt,setFlt,onOpen,inScope,lvl}){
  const dim0=lvl==='cl'?'co':lvl==='co'?'p':'cl';
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const A=useMemo(()=>ovAgg(M,pred),[M,pred]);
  const P=(lab,f)=>html`<${OvPer} M=${M} pred=${pred} A0=${A} lab=${lab}>${f}<//>`;
  return html`${lvl==='co'?null:P('bản đồ nhiệt',(M2,A2)=>html`<${OvHeat} M=${M2} A=${A2} pred=${pred} onOpen=${onOpen} />`)}
    ${P('nhịp doanh thu 12 tháng',M2=>html`<${OvTerrain} M=${M2} flt=${flt} inScope=${inScope} />`)}
    <div class="ov-row">${P('tỷ trọng',(M2,A2)=>html`<${OvShare} M=${M2} A=${A2} flt=${flt} setFlt=${setFlt} />`)}${P('doanh thu theo ngày',M2=>ovKUI()?html`<${OvMetric} M=${M2} flt=${flt} inScope=${inScope} />`:html`<${OvTrend} M=${M2} flt=${flt} inScope=${inScope} />`)}</div>
    ${ovKUI()?P('xu hướng 3 năm',M2=>html`<${OvTrendK} M=${M2} flt=${flt} inScope=${inScope} />`):null}
    ${P('hoàn thành KH',(M2,A2)=>html`<${OvCompletion} M=${M2} A=${A2} flt=${flt} setFlt=${setFlt} onOpen=${onOpen} dim0=${dim0} key=${'c'+dim0} />`)}
    ${P('tăng trưởng',(M2,A2)=>html`<${OvGrowth} M=${M2} A=${A2} flt=${flt} setFlt=${setFlt} onOpen=${onOpen} dim0=${dim0} key=${'g'+dim0} />`)}`;
}

/* ---------- Khoảng cách kế hoạch: tháng đang chạy và cả năm ----------
   Còn thiếu = kế hoạch − thực hiện. Cần mỗi ngày = còn thiếu ÷ ngày làm việc còn lại.
   Nhịp hiện tại = thực hiện ÷ ngày làm việc đã qua (tháng: giống "Bình quân ngày" ở thẻ Tốc độ). */
function ovWdOf(M,per){const S=M.syn;if(per===S.period)return S.wdN;const V=M.ops.mIdx.has(per)?M.ops.view(per,false):null;return V&&V.wdN?V.wdN:21;}
function OvGapPanel({title,done,plan,sched,schedLab,left,elapsed,unit,tipX}){
  const kh=ovKh(),miss=Math.max(0,plan-done),need=left>0?miss/left:null,rate=elapsed>0?done/elapsed:null,ahead=done-sched;
  const pc=v=>plan>0?clamp(v/plan*100,0,100):0,ok=ahead>=0,ratio=need&&rate?rate/need:null;
  const st=plan<=0?['ne','Chưa có '+kh]:miss<=0?['ok','Đã đủ '+kh]:ok?['ok','Vượt tiến độ']:['bad','Chậm tiến độ'];
  const ins=plan<=0?null:miss<=0?html`Đã vượt ${kh} <b>${mS(done-plan)}</b>.`
    :need==null?html`Hết thời gian, còn thiếu <b class="dn">${mS(miss)}</b>.`
    :html`Cần <b>${mS(need)}</b> mỗi ngày làm việc trong <b>${left}</b> ngày còn lại; nhịp hiện tại <b>${mS(rate)}</b>/ngày, ${ratio>=1?html`<b class="up">gấp ${nf(1,1).format(ratio)} lần</b> mức cần`:html`<b class="dn">mới bằng ${pct(ratio*100,0)}</b> mức cần`}.`;
  return html`<div class=${'ov-gp '+st[0]}>
    <div class="ov-gp-h"><b>${title}</b><span class=${'ov-pill2 '+st[0]}>${st[1]}</span></div>
    <div class="ov-gp-bar" tabIndex="0" ...${ovTipP(()=>({t:title,rows:[['Thực hiện',mS(done),'','#0D746E'],[kh+' '+schedLab,mS(sched)],[ok?'Vượt tiến độ':'Hụt tiến độ',mS(Math.abs(ahead)),ok?'up':'dn'],[kh+' '+unit,mS(plan)],['Còn thiếu để đủ '+kh,mS(miss),miss>0?'dn':'up']],note:tipX||null}))}>
      <em class="d" style=${{width:pc(done)+'%'}}></em>
      ${sched>0&&sched<plan?html`<i class=${'mk'+(pc(sched)>80?' e':pc(sched)<20?' s':'')} style=${{left:pc(sched)+'%'}}><span>Mốc ${schedLab}</span></i>`:null}
      ${pc(done)>=12?html`<span class="lb l">${pct(plan>0?done/plan*100:0,0)}</span>`:null}${miss>0&&pc(done)<70?html`<span class="lb r">thiếu ${mS(miss)}</span>`:null}</div>
    <div class="ov-gp-g">
      <div><span>Còn thiếu</span><b class=${miss>0?'dn':'up'}>${miss>0?mS(miss):'0'}</b></div>
      <div><span>Cần mỗi ngày</span><b>${need==null?'—':mS(need)}</b></div>
      <div><span>Nhịp hiện tại</span><b class=${ratio==null?'':ratio>=1?'up':'dn'}>${rate==null?'—':mS(rate)}</b></div>
      <div><span>Ngày làm việc còn</span><b>${left}</b></div>
    </div>
    ${ins?html`<p class="ov-gp-i">${ins}</p>`:null}</div>`;
}
function OvGap({M,A}){
  const S=M.syn,O=M.ops,T=A.T,Y=S.Y,Mo=S.Mo,kh=ovKh(),D=S.asOfDefault,el=AS_OF?S.wdTo(D):S.wdN,leftM=Math.max(0,S.wdN-el);
  let wdPast=el,wdFut=leftM;for(let m=1;m<=12;m++){if(m===Mo)continue;const n=ovWdOf(M,Y+'-'+String(m).padStart(2,'0'));if(m<Mo)wdPast+=n;else wdFut+=n;}
  const lab=AS_OF?'đến '+AS_OF:'cả tháng';
  return html`<section class="card ov-card ov-gap" aria-labelledby="h-ovgap"><header class="card-h"><h2 id="h-ovgap">Khoảng cách kế hoạch</h2></header>
    <div class="card-b ov-gap-b">
      <${OvGapPanel} title=${'Tháng '+Mo+'/'+Y} done=${T.a} plan=${T.pmF} sched=${T.pm} schedLab=${lab} left=${leftM} elapsed=${el} unit="tháng"
        tipX=${REAL?'Nhịp hiện tại tính cả 005 tạm tính, gồm phần ghi ngày tương lai dồn vào '+(AS_OF||'cuối kỳ')+'.':null} />
      <${OvGapPanel} title=${'Năm '+Y} done=${T.ytd} plan=${T.pYr} sched=${T.pYs} schedLab=${lab} left=${wdFut} elapsed=${wdPast} unit="năm"
        tipX=${'Nhịp hiện tại = lũy kế ÷ '+wdPast+' ngày làm việc đã qua trong năm.'} />
    </div></section>`;
}

/* ---------- Doanh thu theo ngày: Metric Card của Kokonut UI ----------
   180 ngày gần nhất tới ngày đang xem, tách theo sản phẩm; so 7/30/90 ngày với cùng số ngày liền trước. Đơn vị: tỷ đồng. */
function OvMetric({M,flt,inScope}){
  const K=ovKUI();
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const prods=M.products.filter(p=>inFlt(flt,'product',p.id));
  const data=useMemo(()=>{if(!K)return null;const S=M.syn,day=864e5,end=Date.UTC(S.Y,S.Mo-1,S.asOfDefault),start=end-179*day;
    const ser=prods.map(p=>ovDaily(M,pred,p.id));const out=[];
    for(let t=start;t<=end;t+=day){const d=new Date(t);out.push({date:d.toISOString().slice(0,10),parts:ser.map(m=>(m.get(t)||0)/1e9)});}
    return out;},[M,pred,prods.length]);
  if(!K||!data)return null;
  return html`<section class="card ov-card" aria-labelledby="h-ovm"><header class="card-h"><h2 id="h-ovm">Doanh thu theo ngày (tỷ đồng)</h2>
      <div class="card-r"><button type="button" class="kk-info" hidden aria-label="Cách đọc biểu đồ" ...${ovTipP(()=>({t:'Cách đọc',rows:[['Số lớn','Tổng doanh thu của kỳ đang chọn (7, 30 hoặc 90 ngày gần nhất)'],['Mức tăng, giảm','So với cùng số ngày ngay trước đó'],['Đường liền','Doanh thu từng ngày của kỳ đang chọn'],['Đường nét đứt màu cam','Cùng số ngày ngay trước đó, để so'],['Thanh màu','Tỷ trọng từng sản phẩm, rê chuột để làm nổi một sản phẩm'],['Rê hoặc kéo trên biểu đồ','Xem một ngày, hoặc chọn một khoảng ngày']],note:REAL?'Con người chưa có ngày phát sinh: phí mỗi kỳ chia đều theo ngày làm việc.':null}))}>i</button></div></header>
    <div class="card-b"><div class="kui ov-mc">
      <${K.MetricCard} label="Doanh thu" segments=${prods.map(p=>M.prodName[p.id]||p.id)} data=${data} events=${[]} periods=${[7,30,90]} defaultPeriod=${30} format="number" className="border-0 bg-transparent p-0" /></div></div></section>`;
}

/* v60 · Xu hướng doanh thu 2024–2026 dùng Metric Card thật của Kokonut UI (Nguyen 13/12).
   Dữ liệu ngày từ 1/1 năm đầu tới ngày đang xem, tách theo sản phẩm; so 30/90/365 ngày với cùng số ngày liền trước. */
function OvTrendK({M,flt,inScope}){
  const K=ovKUI(),S=M.syn;
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const prods=M.products.filter(p=>inFlt(flt,'product',p.id));
  const D=useMemo(()=>{if(!K)return null;const day=864e5,end=Date.UTC(S.Y,S.Mo-1,S.asOfDefault),start=Date.UTC(S.Y-2,0,1);
    const ser=prods.map(p=>ovDaily(M,pred,p.id));const out=[];let a=0,b=0;
    for(let t=start;t<=end;t+=day){const v=ser.map(m=>m.get(t)||0);const s=v.reduce((x,y)=>x+y,0);if(t>end-365*day)a+=s;else if(t>end-730*day)b+=s;
      out.push({date:new Date(t).toISOString().slice(0,10),parts:v.map(x=>x/1e9)});}
    return {out,a,b};},[M,pred,prods.length]);
  if(!K||!D)return null;
  const gg=D.b>0?ovG(D.a,D.b):null;
  const ins=gg==null?null:html`365 ngày gần nhất đạt <b>${mS(D.a)}</b>, <b class=${gg>=0?'up':'dn'}>${gPct(gg)}</b> so 365 ngày trước đó.`;
  return html`<section class="card ov-card" aria-labelledby="h-ovt"><header class="card-h"><h2 id="h-ovt">Xu hướng doanh thu ${S.Y-2}–${S.Y} (tỷ đồng)</h2></header>
    <div class="card-b">${ins?html`<${OvIns}>${ins}<//>`:null}<div class="kui ov-mc">
      <${K.MetricCard} label="Doanh thu" segments=${prods.map(p=>M.prodName[p.id]||p.id)} data=${D.out} events=${[]} periods=${[30,90,365]} defaultPeriod=${365} format="number" className="border-0 bg-transparent p-0" /></div></div></section>`;
}

/* ---------- Nhịp doanh thu 52 tuần: Activity Terrain của Kokonut UI ----------
   Mỗi ô một ngày, độ đậm (và độ cao khi xem dạng địa hình) theo doanh thu ngày, tỷ đồng. */
function OvTerrain({M,flt,inScope}){
  const K=ovKUI();
  const pred=useMemo(()=>c=>matchPC(c,flt)&&inScope(M.coById.get(c.co)),[M,flt.product,flt.channel,flt.cluster,flt.company,flt.mk]);
  const D=useMemo(()=>{if(!K||!K.ActivityTerrain)return null;const S=M.syn,day=864e5,end=Date.UTC(S.Y,S.Mo-1,S.asOfDefault),start=end-363*day;
    const m=ovDaily(M,pred,flt.product||'');const data=[];for(let t=start;t<=end;t+=day)data.push(Math.round((m.get(t)||0)/1e7)/100);
    return {data,endDate:new Date(end).toISOString().slice(0,10)};},[M,pred]);
  if(!D)return null;
  return html`<section class="card ov-card" aria-labelledby="h-ovtr"><header class="card-h"><h2 id="h-ovtr">Nhịp doanh thu 12 tháng (tỷ đồng/ngày)</h2></header>
    <div class="card-b"><div class="kui ov-tr"><${K.ActivityTerrain} title="Doanh thu theo ngày" data=${D.data} endDate=${D.endDate} defaultFlat=${true} className="border-0 bg-transparent" /></div>
    ${REAL?html`<p class="ov-tr-n" ...${ovTipP(()=>({t:'Cách tính',rows:[['Xe cơ giới','theo ngày phát sinh'],['Con người','chia đều theo ngày làm việc của kỳ']]}))}>Con người chưa có ngày phát sinh · rê chuột để xem cách tính</p>`:null}</div></section>`;
}
