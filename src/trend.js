/* ================= Bản 22 · Dữ liệu giả lập cho bản demo + cảnh báo xu hướng và dự báo cuối tháng =================
   Mọi số sinh ở đây là GIẢ LẬP, có hạt giống cố định (mở lại trang ra đúng số cũ) và luôn gắn nhãn "Giả lập" trên giao diện.
   Số thật vẫn là: phí theo công ty × nhóm × kênh × tuần của tệp tháng, và kế hoạch năm theo công ty.
   Khi nạp dữ liệu thật, thay từng khối trong buildSyn bằng dữ liệu tương ứng; phần hiển thị không đổi. */
function hash32(s){let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=hash32(String(seed))||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const WD_W=[1.0,1.08,1.05,1.04,1.10,0.22,0.08];           // nhịp trong tuần: Thứ Hai … Chủ Nhật (cuối tuần rất thấp)
const HIDE_CH=new Set(['Môi giới nước ngoài']);              // BIC: kênh này không phát sinh doanh thu, ẩn khỏi mọi bảng theo kênh (số trong tệp vẫn nằm trong tổng)
const isWDdow=w=>w<5;                                      // ngày làm việc: Thứ Hai đến Thứ Sáu
const WD_MEAN=WD_W.reduce((a,b)=>a+b,0)/7;
const SI_FALLBACK=[1.12,0.78,1.0,0.96,0.98,1.02,0.97,0.95,1.0,1.04,1.08,1.18];
const LR_BASE={XCG:0.50,CN:0.31,TN_HH:0.24};                // tỷ lệ bồi thường nền theo nhóm (giả lập)
const SRC_CATS=['Khách hàng qua BIDV','Doanh nghiệp trong địa bàn cụm','Cá nhân trong địa bàn cụm','Ngoài địa bàn cụm'];
const cellKey=f=>f.co+'|'+f.p+'|'+f.sg+'|'+f.ch;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function buildSyn(M){
  const [Y,Mo]=String(M.period).split('-').map(Number);const nDays=new Date(Y,Mo,0).getDate();
  const dowOf=(y,m,d)=>(new Date(Date.UTC(y,m-1,d)).getUTCDay()+6)%7;const dow=d=>dowOf(Y,Mo,d);
  const dayW=new Array(nDays+1).fill(0);for(const w of M.weeks){const a=Number(w.start_date.slice(8)),b=Number(w.end_date.slice(8));for(let d=a;d<=b;d++)dayW[d]=w.week_id;}
  const wDays=new Map(M.weeks.map(w=>[w.week_id,[]]));for(let d=1;d<=nDays;d++)if(wDays.has(dayW[d]))wDays.get(dayW[d]).push(d);
  const wk=M.weeks.map(w=>w.week_id);
  // 1) Chuỗi theo ngày: mỗi dòng (ô × tuần) được rải vào các ngày của đúng tuần đó → tổng tuần và tổng tháng khớp tệp.
  // Tỷ trọng tái tục của từng ô và độ dốc theo ngày (để tái tục và làm mới có nhịp khác nhau trong tháng)
  const rcs=new Map();const rcell=k=>{let o=rcs.get(k);if(!o){const [co,p]=k.split('|');const base=({XCG:0.56,CN:0.44,TN_HH:0.62}[p]??0.5);
    o={r0:clamp(base+(rng('rn|'+co+p)()-0.5)*0.34+(rng('rnc|'+k)()-0.5)*0.12,0.12,0.9),sl:clamp((rng('rsl|'+co)()-0.5)*0.5+(rng('rslc|'+k)()-0.5)*0.4,-0.5,0.5)};rcs.set(k,o);}return o;};
  const lvl=new Map();for(const f of M.facts){const ds=wDays.get(f.w);if(!ds||!ds.length)continue;const k=cellKey(f);const o=lvl.get(k)||{};o[f.w]=(o[f.w]||0)+f.m/ds.length;lvl.set(k,o);}
  for(const f of M.facts){const ds=wDays.get(f.w)||[];if(!ds.length){f.dd=[];continue;}
    const o=lvl.get(cellKey(f)),i=wk.indexOf(f.w),cur=o[f.w],prev=i>0?(o[wk[i-1]]??cur):cur,next=i<wk.length-1?(o[wk[i+1]]??cur):cur;
    const tilt=cur>0&&prev>=0&&next>=0?clamp((next-prev)/(cur*4+1e-9),-0.45,0.45):0;   // cuối tuần nghiêng về mức của tuần sau
    const r=rng('d|'+cellKey(f)+'|'+f.w);
    const wts=ds.map((d,j)=>WD_W[dow(d)]*(1+tilt*((ds.length>1?j/(ds.length-1):0.5)*2-1))*(0.8+0.4*r()));
    const s=wts.reduce((a,b)=>a+b,0);const R=rcell(cellKey(f)),mid=(nDays+1)/2;
    f.dd=ds.map((d,j)=>{const v=f.m*wts[j]/s;const rho=clamp(R.r0*(1+R.sl*(d-mid)/mid)*(0.9+0.2*r()),0.05,0.95);return [d,v,v*rho];});}
  // 2) Lịch sử theo tháng 2024–2026 theo từng ô (công ty × nhóm × phân nhóm × kênh)
  const sched=((M.raw.plan_reference_2026||{}).source_monthly_schedule||[]).map(r=>Number(r.target_vnd));
  const si=sched.length===12&&sched[Mo-1]>0?sched.map(v=>v/sched[Mo-1]):SI_FALLBACK.map(v=>v/SI_FALLBACK[Mo-1]);
  const cumRatio=sched.length===12?sched.slice(0,Mo).reduce((a,b)=>a+b,0)/sched.reduce((a,b)=>a+b,0):Mo/12;
  const act=new Map();for(const f of M.facts){const k=cellKey(f);act.set(k,(act.get(k)||0)+f.m/M.scale);}
  const gCo=new Map(M.companies.map(c=>{const r=rng('g|'+c.id);const x=r();return [c.id,x<0.16?-0.07+0.07*r():0.03+0.19*r()];}));
  const dCo=new Map(M.companies.map(c=>[c.id,0.80+0.16*rng('drift|'+c.id)()]));
  const hist=new Map();
  for(const [k,A0] of act){const co=k.split('|')[0],A=Math.max(0,A0),r=rng('h|'+k),g=clamp(gCo.get(co)+(r()-0.5)*0.08,-0.12,0.3),h=new Float64Array(36).fill(NaN);
    for(let m=1;m<=12;m++){const y26=m===Mo?A:A*si[m-1]*(dCo.get(co)+(m/Mo)*0.06)*(0.9+0.2*r());
      if(m<=Mo)h[24+m-1]=y26;h[12+m-1]=y26/(1+g)*(0.93+0.14*r());h[m-1]=y26/((1+g)*(1+g))*(0.9+0.2*r());}
    hist.set(k,h);}
  // 3) Bồi thường theo công ty × nhóm; 4) khai thác mới / tái tục; 5) nguồn khách hàng
  const lr=new Map(),renew=new Map(),src=new Map();
  for(const c of M.companies){const bias=(rng('lrco|'+c.id)()-0.5)*0.16;const rs=rng('src|'+c.id);
    const w=[0.30+0.25*rs(),0.18+0.22*rs(),0.16+0.2*rs(),0.05+0.14*rs()];const ws=w.reduce((a,b)=>a+b,0);src.set(c.id,w.map(x=>x/ws));
    for(const p of M.products){const r=rng('lr|'+c.id+p.id);lr.set(c.id+'|'+p.id,clamp((LR_BASE[p.id]??0.35)+bias+(r()-0.5)*0.2+(r()<0.09?0.22:0),0.08,0.95));
      renew.set(c.id+'|'+p.id,clamp(({XCG:0.56,CN:0.44,TN_HH:0.62}[p.id]??0.5)+(rng('rn|'+c.id+p.id)()-0.5)*0.34,0.15,0.88));}}
  const eff=D=>{let t=0;for(let d=D+1;d<=nDays;d++)t+=WD_W[dow(d)];return t/WD_MEAN;};
  // 6) Kế hoạch tháng chia xuống từng ô (công ty × nhóm × phân nhóm × kênh) và phần tái tục; tổng mỗi công ty khớp đúng kế hoạch thật
  const cells=[];const byCoC=new Map();for(const [k,A] of act){const [co,p,sg,ch]=k.split('|');const c={k,co,p,sg,ch,act:A,plan:0,planR:0};cells.push(c);if(!byCoC.has(co))byCoC.set(co,[]);byCoC.get(co).push(c);}
  for(const [co,cs] of byCoC){const T=M.target.get(co)||0;const w=cs.map(c=>HIDE_CH.has(c.ch)?0:Math.max(c.act,0)*(0.72+0.56*rng('pl|'+c.k)())+T*0.0004);const sw=w.reduce((a,b)=>a+b,0);
    cs.forEach((c,i)=>{c.plan=sw>0?T*w[i]/sw:0;c.planR=c.plan*clamp(rcell(c.k).r0+(rng('plr|'+c.k)()-0.5)*0.1,0.1,0.92);});}
  // 7) Lịch 52 tuần chia theo tháng: mỗi quý 13 tuần, chia 4-4-5. Phí theo tuần của từng ô là giả lập; tổng các tuần của một tháng khớp phí tháng đó.
  const wkOf=[0],wkByM=[];{let w=0;for(let m=1;m<=12;m++){const kk=(m%3===0)?5:4;const a=[];for(let i=0;i<kk;i++){w++;a.push(w);wkOf.push(m);}wkByM.push(a);}}
  const cellDay=new Map();for(const f of M.facts){if(!f.dd)continue;const k=cellKey(f);let a=cellDay.get(k);if(!a){a=new Float64Array(nDays+1);cellDay.set(k,a);}for(const x of f.dd)a[x[0]]+=x[1]/M.scale;}
  const wkCache=new Map();const weekOf=k=>{let w=wkCache.get(k);if(w)return w;w=new Float64Array(53);const h=hist.get(k),dd=cellDay.get(k);
    for(let m=1;m<=Mo;m++){const ws=wkByM[m-1],nw=ws.length;
      if(m===Mo){if(dd)for(let j=0;j<nw;j++){const a=Math.floor(j*nDays/nw)+1,b=Math.floor((j+1)*nDays/nw);let t=0;for(let d=a;d<=b;d++)t+=dd[d];w[ws[j]]=t;}}
      else{const v=(h&&h[24+m-1])||0;if(v){const rr=rng('wk|'+k+'|'+m);const wt=ws.map(()=>0.82+0.36*rr());const sw=wt.reduce((a,b)=>a+b,0);ws.forEach((xw,j)=>{w[xw]=v*wt[j]/sw;});}}}
    wkCache.set(k,w);return w;};
  const isWD=d=>isWDdow(dow(d));let wdN=0;const wdCum=[0];for(let d=1;d<=nDays;d++){if(isWD(d))wdN++;wdCum.push(wdN);}
  // Lũy kế tháng trước tới ngày D (rải tổng tháng trước theo nhịp trong tuần)
  const pY=Mo===1?Y-1:Y,pM=Mo===1?12:Mo-1,pN=new Date(pY,pM,0).getDate();const pW=[0];for(let d=1;d<=pN;d++)pW.push(pW[d-1]+WD_W[dowOf(pY,pM,d)]);
  const prevCum=D=>pW[Math.min(D,pN)]/pW[pN];
  return {si,wk:{of:wkOf,byM:wkByM,last:wkByM[Mo-1][wkByM[Mo-1].length-1]},weekOf,Y,Mo,nDays,dow,dayW,hist,lr,renew,src,eff,prevCum,pM,pY,cumRatio,cells,isWD,wdN,wdTo:D=>wdCum[Math.max(0,Math.min(nDays,D))],asOfDefault:Math.min(nDays,18)};
}
// Chuỗi theo ngày (đồng), 1..nDays, gộp theo khoá
function synSeries(M,pred,keyFn){const n=M.syn.nDays,out=new Map();
  for(const f of M.facts){if(!pred(f))continue;const k=keyFn(f);let a=out.get(k);if(!a){a=new Float64Array(n+1);out.set(k,a);}for(const x of f.dd)a[x[0]]+=x[1]/M.scale;}return out;}
function addSeries(list,n){const t=new Float64Array(n+1);for(const s of list)for(let d=1;d<=n;d++)t[d]+=s[d];return t;}
// Lịch sử theo tháng (36 phần tử, 2024-01 … 2026-12) cho các dòng khớp bộ lọc
function synHist(M,pred){const seen=new Set(),t=new Float64Array(36);for(const f of M.facts){if(!pred(f))continue;const k=cellKey(f);if(seen.has(k))continue;seen.add(k);const h=M.syn.hist.get(k);if(h)for(let i=0;i<36;i++)if(!isNaN(h[i]))t[i]+=h[i];}return t;}
// Bồi thường giả lập = phí dương × tỷ lệ của (công ty, nhóm)
function synClaims(M,pred){let c=0,p=0;for(const f of M.facts){if(!pred(f))continue;const v=f.m/M.scale;p+=v;if(v>0)c+=v*(M.syn.lr.get(f.co+'|'+f.p)||0);}return {claims:c,prem:p,lr:p>0?c/p*100:null};}
function synSplit(M,ids){const set=new Set(ids);let tot=0,rn=0;const sc=SRC_CATS.map(()=>0);
  for(const f of M.facts){if(!set.has(f.co))continue;const v=Math.max(0,f.m/M.scale);tot+=v;rn+=v*(M.syn.renew.get(f.co+'|'+f.p)||0);const s=M.syn.src.get(f.co);if(s)s.forEach((x,i)=>sc[i]+=v*x);}
  return tot>0?{renew:rn/tot*100,src:sc.map(x=>x/tot*100)}:null;}
function coYTD(M,id){let t=0;for(const [k,h] of M.syn.hist){if(k.split('|')[0]!==id)continue;for(let m=0;m<M.syn.Mo;m++)if(!isNaN(h[24+m]))t+=h[24+m];}return t;}
function coMonth(M,id,idx){let t=0;for(const [k,h] of M.syn.hist){if(k.split('|')[0]===id&&!isNaN(h[idx]))t+=h[idx];}return t;}

/* ---------- Xu hướng và kịch bản ---------- */
const TR_TH=10;   // ngưỡng ±10% để gọi là tăng hoặc giảm
function trendOf(s,D){
  const sum=(a,b)=>{let t=0;for(let d=Math.max(1,a);d<=b;d++)t+=s[d];return t;};
  const rel=(a,b)=>b>0?(a-b)/b*100:null;
  const mtd=sum(1,D),last7=sum(D-6,D),prev7=sum(D-13,D-7),last3=sum(D-2,D),ref3=sum(D-9,D-7);
  let peak=-Infinity;for(let e=7;e<=D;e++)peak=Math.max(peak,sum(e-6,e)/7);
  const wk=rel(last7,prev7),dy=rel(last3,ref3),run=last7/7;
  const st=(p,dl)=>p==null?(dl<0?'down':dl>0?'up':'flat'):p<=-TR_TH?'down':p>=TR_TH?'up':'flat';
  return {mtd,last7,prev7,dW:last7-prev7,dD:last3-ref3,wk,dy,run,peak:Math.max(peak,run),st:st(wk,last7-prev7),stD:st(dy,last3-ref3),acc:wk!=null&&dy!=null?dy-wk:null};
}
// Ba kịch bản theo năng lực đã chứng minh của chính đơn vị trong tháng
const FC_CAP=1.30;   // trần của kịch bản tăng mạnh so với tốc độ hiện tại
function fcOf(t,eff){const run=Math.max(0,t.run),strong=run>0?clamp(t.peak,run*1.10,run*FC_CAP):Math.max(0,t.peak)*0.5,mid=run+(strong-run)/2;
  return {run,mid,strong,hold:t.mtd+run*eff,midF:t.mtd+mid*eff,strongF:t.mtd+strong*eff};}
const ST_T={down:'Đang giảm',flat:'Đi ngang',up:'Đang tăng'};const ST_G={down:'▼',flat:'→',up:'▲'};
const sPct=p=>p==null?'—':p<-100?'xuống âm':(p>0?'+':p<0?MINUS:'')+nf(0,0).format(Math.min(999,Math.abs(p)))+'%';
const mRate=v=>Math.abs(v)<1e6?'gần 0':moneyShort(v);
function TrChip({p,st,label}){return html`<span class=${'trc '+st} aria-label=${label+': '+ST_T[st]+(p!=null?' '+sPct(p):'')}><i aria-hidden="true">${ST_G[st]}</i>${sPct(p)}<small>${label}</small></span>`;}
function SynTag({on}){if(REAL)return null;return html`<button type="button" class=${'syn'+(on?' on':'')} onClick=${()=>openData('history')} title="Số trong khối này là dữ liệu mô phỏng để demo, không phải kết quả kinh doanh của đơn vị. Bấm để xem dữ liệu thật cần nạp.">Mô phỏng</button>`;}
function Spark({s,D,st}){
  const pts=[];for(let e=7;e<=D;e++){let t=0;for(let d=e-6;d<=e;d++)t+=s[d];pts.push(t/7);}
  if(pts.length<2)return html`<span class="spark"></span>`;const mn=Math.min(...pts),mx=Math.max(...pts),W=64,H=22;
  const y=v=>mx===mn?H/2:H-2-(v-mn)/(mx-mn)*(H-4);
  return html`<svg class=${'spark '+st} viewBox=${'0 0 '+W+' '+H} aria-hidden="true"><polyline fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" points=${pts.map((v,i)=>(i/(pts.length-1)*(W-4)+2).toFixed(1)+','+y(v).toFixed(1)).join(' ')}/><circle cx=${W-2} cy=${y(pts[pts.length-1]).toFixed(1)} r="2.4"/></svg>`;
}
const dLab=(M,d)=>d+'/'+M.syn.Mo;

function ForecastChart({M,total,D,agg,plan}){
  const n=M.syn.nDays,W=560,H=250,L=44,R=92,T=14,B=26;const cum=[0];for(let d=1;d<=n;d++)cum.push(cum[d-1]+total[d]);
  const top=Math.max(agg.strongF,plan||0,cum[D])*1.06||1;const x=d=>L+(d/n)*(W-L-R),y=v=>H-B-(v/top)*(H-T-B);
  const ends=[['strong','Tăng mạnh',agg.strongF],['mid','Tăng vừa',agg.midF],['hold','Giữ tốc độ',agg.hold]].map(e=>({k:e[0],t:e[1],v:e[2],y:y(e[2])})).sort((a,b)=>a.y-b.y);
  for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<28)ends[i].y=ends[i-1].y+28;
  const ticks=[0.25,0.5,0.75,1].map(k=>top/1.06*k);
  return html`<svg class="fchart" viewBox=${'0 0 '+W+' '+H} role="img" aria-label=${'Lũy kế đến '+dLab(M,D)+' là '+money(cum[D])+'. Dự báo cuối tháng: giữ tốc độ '+money(agg.hold)+', tăng vừa '+money(agg.midF)+', tăng mạnh '+money(agg.strongF)+(plan?'. Kế hoạch tháng '+money(plan):'')}>
    ${ticks.map((v,i)=>html`<g key=${i}><line class="grid" x1=${L} x2=${W-R} y1=${y(v)} y2=${y(v)}/><text class="ax" x=${L-6} y=${y(v)+4} text-anchor="end">${nf(0,0).format(v/1e9)}</text></g>`)}
    ${[1,5,10,15,20,25,n].map(d=>html`<text key=${d} class="ax" x=${x(d)} y=${H-8} text-anchor="middle">${d}</text>`)}
    ${plan?html`<g><line class="plan" x1=${L} x2=${W-R} y1=${y(plan)} y2=${y(plan)}/><text class="planl" x=${L+4} y=${y(plan)-5}>Kế hoạch tháng ${moneyShort(plan)}</text></g>`:null}
    <rect class="future" x=${x(D)} y=${T} width=${x(n)-x(D)} height=${H-T-B}/>
    <path class="area" d=${'M'+x(0)+','+y(0)+' '+cum.slice(0,D+1).map((v,d)=>'L'+x(d).toFixed(1)+','+y(v).toFixed(1)).join(' ')+' L'+x(D)+','+y(0)+' Z'}/>
    <polyline class="actual" fill="none" points=${cum.slice(0,D+1).map((v,d)=>x(d).toFixed(1)+','+y(v).toFixed(1)).join(' ')}/>
    ${[['strong',agg.strongF],['mid',agg.midF],['hold',agg.hold]].map(([k,v])=>html`<line key=${k} class=${'sc '+k} x1=${x(D)} y1=${y(cum[D])} x2=${x(n)} y2=${y(v)}/>`)}
    <line class="now" x1=${x(D)} x2=${x(D)} y1=${T} y2=${H-B}/><circle class="dot" cx=${x(D)} cy=${y(cum[D])} r="4"/>
    <text class="nowl" x=${x(D)} y=${T+10} text-anchor=${D>n*0.7?'end':'start'} dx=${D>n*0.7?-6:6}>Hôm nay ${dLab(M,D)}</text>
    ${ends.map(e=>html`<g key=${e.k} class=${'end '+e.k}><text x=${W-R+8} y=${e.y+1}>${e.t}</text><text class="v" x=${W-R+8} y=${e.y+13}>${moneyShort(e.v)}</text></g>`)}
    <text class="ax" x=${L-6} y=${H-8} text-anchor="end">tỷ</text>
  </svg>`;
}

function ForecastCard({M,flt,setFlt,D,setD,onOpen,filtered,inScope,scopeName}){
  const S=M.syn,n=S.nDays;const [tab,setTab]=useState('co');const [stf,setStf]=useState('down');const [more,setMore]=useState(false);const [allRec,setAllRec]=useState(false);
  const X=useMemo(()=>{
    const pred=f=>matchPC(f,flt)&&inScope(M.coById.get(f.co));
    const byCo=synSeries(M,pred,f=>f.co),byCh=synSeries(M,pred,f=>f.ch),byNv=synSeries(M,pred,bigKey);
    return {pred,byCo,byCh,byNv,total:addSeries([...byCo.values()],n)};},[M,flt]);
  const V=useMemo(()=>{
    const eff=S.eff(D),left=n-D;const tot=trendOf(X.total,D);
    const cos=[...X.byCo.entries()].map(([id,s])=>{const c=M.coById.get(id),t=trendOf(s,D),f=fcOf(t,eff),plan=filtered?null:(M.target.get(id)||null);
      const need=plan!=null&&eff>0?Math.max(0,(plan-t.mtd)/eff):null;
      const verdict=plan==null?null:f.hold>=plan?'ok':f.midF>=plan?'mid':f.strongF>=plan?'strong':'miss';
      return {id,c,s,t,f,plan,need,verdict,gap:plan!=null?plan-f.hold:0,upl:need!=null&&f.run>0?(need/f.run-1)*100:null};});
    const agg={hold:0,midF:0,strongF:0,run:0,mid:0,strong:0};for(const r of cos){agg.hold+=r.f.hold;agg.midF+=r.f.midF;agg.strongF+=r.f.strongF;agg.run+=r.f.run;agg.mid+=r.f.mid;agg.strong+=r.f.strong;}
    const plan=filtered?null:cos.reduce((a,r)=>a+(r.plan||0),0)||null;
    const mk=(map,lab,sub,click)=>[...map.entries()].map(([k,s])=>({k,s,t:trendOf(s,D),label:lab(k),sub:sub?sub(k):'',click:()=>click(k)})).filter(r=>Math.abs(r.t.mtd)>=Math.abs(tot.mtd)*0.004);
    const ent={co:cos.map(r=>({k:r.id,s:r.s,t:r.t,label:r.c.name.replace(/^BIC /,''),sub:clusterLabel(r.c.cl),click:()=>onOpen(r.id)})),
      ch:mk(X.byCh,k=>k,null,k=>setFlt({...flt,channel:flt.channel===k?'':k})),
      nv:mk(X.byNv,k=>bigKeyLabel(M,k),null,k=>setFlt({...flt,product:k.split('|')[0]}))};
    for(const k in ent)ent[k].sort((a,b)=>a.t.dW-b.t.dW);
    // Đề xuất: đơn vị giữ tốc độ thì chưa đạt kế hoạch, xếp theo số tiền còn thiếu
    const SEV={miss:0,strong:1,mid:2,ok:3};
    const rec=cos.filter(r=>r.verdict&&r.verdict!=='ok').sort((a,b)=>SEV[a.verdict]-SEV[b.verdict]||b.gap-a.gap).map(r=>{
      const cells=[...synSeries(M,f=>f.co===r.id,f=>bigKey(f)+'¦'+f.ch).entries()].map(([k,s])=>{const t=trendOf(s,D);const run=Math.max(0,t.run);return {k,t,run,head:(t.peak-run)*eff};}).filter(x=>x.head>=Math.max(3e7,r.gap*0.04)).sort((a,b)=>b.head-a.head).slice(0,2);
      return {...r,cells};});
    return {eff,left,tot,cos,agg,plan,ent,rec,need:plan!=null&&eff>0?Math.max(0,(plan-tot.mtd)/eff):null};},[X,D,filtered]);
  const {tot,agg,plan}=V;const list=V.ent[tab];const cnt={down:0,flat:0,up:0};for(const r of list)cnt[r.t.st]++;
  const shown=list.filter(r=>r.t.st===stf);const rows=stf==='up'?[...shown].reverse():shown;const vis=more?rows:rows.slice(0,6);
  const timePct=D/n*100;const accT=tot.acc==null?'chưa đủ số':tot.acc<=-5?'đang chậm dần':tot.acc>=5?'đang nhanh dần':'giữ nhịp';
  const scen=[['hold','Giữ tốc độ','7 ngày gần nhất',agg.run,agg.hold],['mid','Tăng vừa','nửa đường tới mức tốt nhất',agg.mid,agg.midF],['strong','Tăng mạnh','về 7 ngày tốt nhất của từng CTTV, trần +30%',agg.strong,agg.strongF]];
  const VT={miss:'Tăng mạnh vẫn thiếu',strong:'Phải tăng mạnh',mid:'Tăng vừa là đạt',ok:'Giữ tốc độ là đạt'};
  const lkR=useLocked('recs');const recs=lkR?V.rec.slice(0,1):allRec?V.rec:V.rec.slice(0,5);const nOk=V.cos.filter(r=>r.verdict==='ok').length;
  const cellLab=k=>{const [a,b]=k.split('¦');return bigKeyLabel(M,a)+' · '+b;};
  return html`<section class="card fcard d12" aria-labelledby="h-fc">
    <header class="card-h"><span class="ci" aria-hidden="true">${DI.trend}</span><h2 id="h-fc">Cảnh báo xu hướng và dự báo cuối tháng</h2>
      <div class="card-r asof"><${SynTag} on=${true} /><label for="asof">Tua về ngày</label>
        <button type="button" class="hbtn sq" onClick=${()=>setD(Math.max(14,D-1))} disabled=${D<=14} aria-label="Lùi một ngày">${I.back}</button>
        <input id="asof" type="range" min="14" max=${n} step="1" value=${D} onInput=${e=>setD(Number(e.target.value))} aria-valuetext=${'Ngày '+dLab(M,D)}/>
        <button type="button" class="hbtn sq fw" onClick=${()=>setD(Math.min(n,D+1))} disabled=${D>=n} aria-label="Tiến một ngày">${I.back}</button>
        <b class="dnow">${dLab(M,D)}</b></div></header>
    <div class="card-b">
      <p class="fc-note">Tháng ${S.Mo} đã chốt số. Khối này tua về <b>${dLab(M,D)}</b> để xem trang cảnh báo thế nào khi tháng còn ${V.left} ngày. Chuỗi theo ngày là giả lập, rải từ số tuần của tệp; kéo tới ngày ${n} thì dự báo trùng số đã chốt.</p>
      <div class="fc-grid">
        <div class="fc-kpis">
          <div class="fk"><p class="l">Lũy kế đến ${dLab(M,D)}</p><p class="v">${tyNum(tot.mtd)}<small>tỷ đồng</small></p>
            ${plan?html`<div class="pace" role="img" aria-label=${'Đạt '+pct(tot.mtd/plan*100)+' kế hoạch khi đã qua '+pct(timePct)+' thời gian'}><i style=${{width:Math.min(100,tot.mtd/plan*100)+'%'}}></i><b style=${{left:timePct+'%'}}></b></div>
              <p class="s"><b>${pct(tot.mtd/plan*100)}</b> kế hoạch · đã qua ${pct(timePct)} thời gian</p>`:html`<p class="s">Đang lọc nhóm hoặc kênh nên không so kế hoạch.</p>`}</div>
          <div class="fk"><p class="l">Tốc độ 7 ngày gần nhất</p><p class="v">${tyNum(agg.run)}<small>tỷ / ngày</small></p><p class="s">7 ngày trước đó ${tyNum(tot.prev7/7)} tỷ / ngày</p></div>
          <div class="fk"><p class="l">Xu hướng hiện tại</p>
            <p class="chips"><${TrChip} p=${tot.wk} st=${tot.st} label="theo tuần" /><${TrChip} p=${tot.dy} st=${tot.stD} label="theo ngày" /></p>
            <p class="s">Gia tốc: <b>${accT}</b>${tot.acc!=null?' ('+pts(tot.acc,0)+')':''}</p></div>
          <p class="fine3">Theo tuần: 7 ngày gần nhất so với 7 ngày liền trước. Theo ngày: 3 ngày gần nhất so với cùng 3 thứ của tuần trước. Gia tốc = theo ngày trừ theo tuần. Lệch từ ${TR_TH}% trở lên mới gọi là tăng hoặc giảm.</p>
        </div>
        <div class="fc-mid">
          <${ForecastChart} M=${M} total=${X.total} D=${D} agg=${agg} plan=${plan} />
          <div class="tw2"><table class="t2 scen"><thead><tr><th>Kịch bản cho ${V.left} ngày còn lại</th><th class="n">Tốc độ</th><th class="n">Dự báo cuối tháng</th>${plan?html`<th class="n">% kế hoạch</th>`:null}</tr></thead>
            <tbody>${scen.map(([k,t,d,rate,f])=>html`<tr key=${k}><td><i class=${'ln '+k} aria-hidden="true"></i><b>${t}</b><span class="mut"> · ${d}</span></td><td class="n">${tyNum(rate)} tỷ/ngày</td><td class="n"><b>${moneyShort(f)}</b></td>${plan?html`<td class="n"><b class=${'num '+(f>=plan?'ok':f>=plan*0.95?'warn':'bad')}>${pct(f/plan*100)}</b></td>`:null}</tr>`)}</tbody>
            ${plan&&V.need!=null?html`<tfoot><tr><td>Cần để đạt 100% kế hoạch</td><td class="n">${tyNum(V.need)} tỷ/ngày</td><td class="n">${moneyShort(plan)}</td><td class="n">${agg.run>0?(V.need<=agg.run?'đang đủ nhịp':'+'+nf(0,0).format((V.need/agg.run-1)*100)+'% so với hiện tại'):'—'}</td></tr></tfoot>`:null}</table></div>
        </div>
        <div class="fc-alerts">
          <div class="seg2" role="tablist" aria-label="Xem xu hướng theo">${[['co','CTTV'],['ch','Kênh'],['nv','Nghiệp vụ']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${tab===k?'true':'false'} onClick=${()=>{setTab(k);setMore(false);}}>${l}</button>`)}</div>
          <div class="stf" role="group" aria-label="Lọc theo xu hướng tuần">${['down','flat','up'].map(k=>html`<button type="button" key=${k} class=${k} aria-pressed=${stf===k?'true':'false'} onClick=${()=>{setStf(k);setMore(false);}}><i aria-hidden="true">${ST_G[k]}</i>${ST_T[k]}<b>${cnt[k]}</b></button>`)}</div>
          ${vis.length?html`<ul class="al">${vis.map(r=>html`<li key=${r.k}><button type="button" onClick=${r.click} aria-label=${r.label+', '+ST_T[r.t.st]+' theo tuần '+sPct(r.t.wk)+', 7 ngày gần nhất chênh '+money(r.t.dW)+' so với 7 ngày trước'}>
            <span class="nm">${r.label}${r.sub?html`<small>${r.sub}</small>`:null}</span><${Spark} s=${r.s} D=${D} st=${r.t.st} />
            <span class="dv"><b class=${r.t.st}>${ST_G[r.t.st]} ${sPct(r.t.wk)}</b><small>${(r.t.dW>0?'+':'')+moneyShort(r.t.dW)} / tuần</small></span>
            <span class=${'dd '+r.t.stD} title="Theo ngày: 3 ngày gần nhất so với cùng thứ tuần trước">${ST_G[r.t.stD]} ${sPct(r.t.dy)}<small>ngày</small></span></button></li>`)}</ul>`
            :html`<p class="empty">Không có mục nào ${ST_T[stf].toLowerCase()} trong phạm vi này.</p>`}
          ${rows.length>6?html`<button type="button" class="linkish" onClick=${()=>setMore(!more)}>${more?'Thu gọn':'Xem thêm '+(rows.length-6)+' mục'}</button>`:null}
          <p class="fine3">${tab==='co'?'Bấm một CTTV để mở trang chi tiết.':'Bấm để lọc toàn trang theo mục đó.'} Xếp theo số tiền chênh của 7 ngày gần nhất.</p>
        </div>
      </div>
      ${plan?html`<div class="recs"><h3>Đề xuất tăng tốc cho ${V.left} ngày còn lại<span class="mut"> · ${V.rec.length} CTTV giữ tốc độ thì chưa đạt kế hoạch, ${nOk} CTTV đang đủ nhịp</span></h3>
        ${V.rec.length?html`<div class="tw2"><table class="t2 rec"><thead><tr><th>CTTV</th><th>Xu hướng</th><th class="n">Giữ tốc độ thì đạt</th><th>Cần tăng tốc</th><th>Tăng ở đâu và vì sao</th></tr></thead>
          <tbody>${recs.map(r=>html`<tr key=${r.id} class="go" tabIndex="0" onClick=${()=>onOpen(r.id)} onKeyDown=${e=>{if(e.key==='Enter'){e.preventDefault();onOpen(r.id);}}}>
            <td><b>${r.c.name.replace(/^BIC /,'')}</b><span class="sub">${clusterLabel(r.c.cl)}</span></td>
            <td><${TrChip} p=${r.t.wk} st=${r.t.st} label="tuần" /><${TrChip} p=${r.t.dy} st=${r.t.stD} label="ngày" /></td>
            <td class="n"><b class=${'num '+(r.f.hold>=r.plan*0.95?'warn':'bad')}>${pct(r.f.hold/r.plan*100)}</b><span class="sub">thiếu ${moneyShort(r.gap)}</span></td>
            <td><span class=${'vd '+r.verdict}>${VT[r.verdict]}</span><span class="sub">${r.upl!=null?'cần +'+nf(0,0).format(r.upl)+'%/ngày: từ '+mRate(r.f.run)+' lên '+mRate(r.need):'cần '+mRate(r.need)+'/ngày'}${r.verdict==='miss'?' · tăng mạnh tới '+pct(r.f.strongF/r.plan*100):''}</span></td>
            <td class="why">${r.cells.length?r.cells.map((c,i)=>html`<span key=${i}><b>${cellLab(c.k)}</b>: đang ${mRate(c.run)}/ngày, từng đạt ${mRate(c.t.peak)}/ngày trong tháng. Lấy lại mức đó thêm ≈ <b>${moneyShort(c.head)}</b>${c.t.st==='down'?'; mảng này đang giảm theo tuần ('+sPct(c.t.wk)+')':''}.</span>`):html`<span>Mọi mảng đang ở mức tốt nhất tháng; cần nguồn mới ngoài các mảng đang chạy.</span>`}</td></tr>`)}</tbody></table></div>
          ${lkR&&V.rec.length>1?html`<${LockNote} what=${'Đề xuất tăng tốc cho '+(V.rec.length-1)+' CTTV còn lại'} style=${{marginTop:'10px'}} />`:null}
          ${!lkR&&V.rec.length>5?html`<button type="button" class="linkish" onClick=${()=>setAllRec(!allRec)}>${allRec?'Chỉ xem 5 CTTV thiếu nhiều nhất':'Xem cả '+V.rec.length+' CTTV'}</button>`:null}
          <p class="fine3">"Tăng vừa" = mỗi CTTV lấy lại một nửa khoảng cách tới 7 ngày tốt nhất của chính mình trong tháng; "tăng mạnh" = chạy bằng 7 ngày tốt nhất đó (ít nhất +10%, nhiều nhất +30% so với tốc độ hiện tại). Đây là phép tính trên chuỗi giả lập, không phải cam kết.</p>`
          :html`<p class="empty">Mọi CTTV trong phạm vi giữ tốc độ hiện tại là đạt kế hoạch tháng.</p>`}</div>`:null}
    </div></section>`;
}

/* ---------- Thẻ xu hướng: D-1, W-1, M-1, 3 năm ---------- */
function TrendCard({M,pred,D,cls}){
  const S=M.syn,n=S.nDays;const [tab,setTab]=useState('d');
  const s=useMemo(()=>addSeries([...synSeries(M,pred,()=>1).values()],n),[M,pred]);const h=useMemo(()=>synHist(M,pred),[M,pred]);
  const rel=(a,b)=>b>0?(a-b)/b*100:null;const dl=p=>p==null?'—':(p>0?'+':p<0?MINUS:'')+nf(1,1).format(Math.abs(p))+'%';const cl=p=>p==null?'':p>=0?'ok':'bad';
  let head,body;
  if(tab==='d'){const a=Math.max(1,D-13),days=[];for(let d=a;d<=D;d++)days.push(d);const mx=Math.max(...days.map(d=>Math.abs(s[d])),1);const p=rel(s[D],s[D-1]),pw=rel(s[D],s[D-7]);
    head=html`<p class="th">Phí ngày ${dLab(M,D)}: <b>${moneyShort(s[D])}</b>${D>1?html` · so với ngày ${dLab(M,D-1)}: <b class=${'num '+cl(p)}>${dl(p)}</b>`:null}${D>7?html` · so với ngày ${dLab(M,D-7)} (cùng thứ tuần trước): <b class=${'num '+cl(pw)}>${dl(pw)}</b>`:null}</p>`;
    body=html`<div class="wc tight" role="img" aria-label=${'Phí theo ngày từ '+dLab(M,a)+' đến '+dLab(M,D)}>${days.map(d=>html`<div key=${d} class="wcol"><span class="b"><i class=${(d===D?'cur':'')+(s[d]<0?' neg':'')+(S.dow(d)>4?' we':'')} style=${{height:Math.max(2,Math.abs(s[d])/mx*100)+'%'}}></i></span><span class="l">${d}</span></div>`)}</div>`;}
  else if(tab==='w'){const ws=M.weeks.filter(w=>Number(w.start_date.slice(8))<=D).map(w=>{const a=Number(w.start_date.slice(8)),b=Math.min(D,Number(w.end_date.slice(8)));let t=0;for(let d=a;d<=b;d++)t+=s[d];return {w,t,days:b-a+1,part:b<Number(w.end_date.slice(8))||w.is_partial};});
    const mx=Math.max(...ws.map(x=>Math.abs(x.t/x.days)),1);const t=trendOf(s,D);
    head=html`<p class="th">Phí 7 ngày ${dLab(M,Math.max(1,D-6))}–${dLab(M,D)}: <b>${moneyShort(t.last7)}</b>${D>=14?html` · so với 7 ngày liền trước (${dLab(M,D-13)}–${dLab(M,D-7)}): <b class=${'num '+cl(t.wk)}>${dl(t.wk)}</b>`:null}</p>`;
    body=html`<div class="wc" role="img" aria-label="Phí bình quân ngày theo tuần">${ws.map(x=>html`<div key=${x.w.week_id} class="wcol"><span class="v">${tyNum(x.t/x.days)}</span><span class="b"><i class=${(x.part?'part':'')+(x.t<0?' neg':'')} style=${{height:Math.max(2,Math.abs(x.t/x.days)/mx*100)+'%'}}></i></span><span class="l">${dateVN(x.w.start_date)}</span></div>`)}</div>`;}
  else if(tab==='m'){let mtd=0;for(let d=1;d<=D;d++)mtd+=s[d];const pmTot=h[24+S.Mo-2]||0,pm=pmTot*S.prevCum(D),p=rel(mtd,pm);
    const W=300,H=150,pad=6;const cur=[0],prv=[0];for(let d=1;d<=D;d++){cur.push(cur[d-1]+s[d]);prv.push(pmTot*S.prevCum(d));}const top=Math.max(cur[D],prv[D],1);
    const line=a=>a.map((v,d)=>(pad+d/D*(W-2*pad)).toFixed(1)+','+(H-pad-(v/top)*(H-2*pad)).toFixed(1)).join(' ');
    head=html`<p class="th">Phí lũy kế ${dLab(M,1)}–${dLab(M,D)}: <b>${moneyShort(mtd)}</b> · lũy kế cùng số ngày của tháng ${S.pM}: ${moneyShort(pm)} <b class=${'num '+cl(p)}>${dl(p)}</b></p>`;
    body=html`<svg class="mini-line" viewBox=${'0 0 '+W+' '+H} role="img" aria-label=${'Lũy kế tháng này so với tháng '+S.pM}><polyline class="prev" fill="none" points=${line(prv)}/><polyline class="cur" fill="none" points=${line(cur)}/></svg>
      <p class="lgd"><span><i class="cur"></i>Tháng ${S.Mo}</span><span><i class="prev"></i>Tháng ${S.pM}</span></p>`;}
  else{const W=300,H=150,pad=6;const ys=[0,1,2].map(y=>Array.from({length:12},(_,m)=>h[y*12+m]));let mtd=0;for(let d=1;d<=D;d++)mtd+=s[d];
    const top=Math.max(...ys.flat().filter(v=>v>0),1);const cur=h[24+S.Mo-1],ly=h[12+S.Mo-1],p=rel(cur,ly);
    const line=(a,upto)=>a.slice(0,upto).map((v,m)=>(pad+m/11*(W-2*pad)).toFixed(1)+','+(H-pad-(v/top)*(H-2*pad)).toFixed(1)).join(' ');
    head=html`<p class="th">Phí cả tháng ${S.Mo}/${S.Y}: <b>${moneyShort(cur)}</b> · tháng ${S.Mo}/${S.Y-1}: ${moneyShort(ly)} <b class=${'num '+cl(p)}>${dl(p)}</b></p>`;
    body=html`<svg class="mini-line" viewBox=${'0 0 '+W+' '+H} role="img" aria-label="Phí theo tháng của ba năm"><polyline class="y0" fill="none" points=${line(ys[0],12)}/><polyline class="prev" fill="none" points=${line(ys[1],12)}/><polyline class="cur" fill="none" points=${line(ys[2],S.Mo)}/></svg>
      <p class="lgd"><span><i class="cur"></i>${S.Y}</span><span><i class="prev"></i>${S.Y-1}</span><span><i class="y0"></i>${S.Y-2}</span><span>Tháng 1 → 12</span></p>`;}
  return html`<${Card} id="h-trend" cls=${cls} icon=${DI.trend} title="Phí so với kỳ liền trước"
    right=${html`<span class="seg live" role="tablist" aria-label="Kỳ so sánh">${[['d','Ngày'],['w','Tuần'],['m','Tháng'],['y','3 năm']].map(([k,l])=>html`<button type="button" key=${k} role="tab" aria-selected=${tab===k?'true':'false'} onClick=${()=>setTab(k)}>${l}</button>`)}</span>`}>
    <div class="tpane" key=${tab}>${head}${body}</div>
    <p class="cap"><${SynTag} /> Tính tại ngày ${dLab(M,D)}. ${tab==='d'?'Mỗi cột: phí của một ngày, 14 ngày gần nhất. Cột nhạt là Thứ Bảy, Chủ Nhật.':tab==='w'?'Mỗi cột: phí bình quân mỗi ngày của tuần đó (tỷ đồng); cột sọc là tuần chưa đủ 7 ngày.':tab==='m'?'Đường liền: phí lũy kế tháng này. Đường đứt: tháng trước, rải theo nhịp trong tuần.':'Phí từng tháng của ba năm; sinh từ phí tháng này và lịch phân khai.'}</p><//>`;
}

/* ---------- Khai thác mới / tái tục và nguồn khách hàng (giả lập) ---------- */
const SRC_COL=['#0B7A75','#1B6FB3','#7D5FC0','#B9C7C4'];
function SplitRows({M,rows,style}){
  const data=rows.map(r=>({...r,x:synSplit(M,r.ids)})).filter(r=>r.x);if(!data.length)return null;
  return html`<div class="splitv" style=${style}><p class="sv-h"><${SynTag} /> <b>Khai thác mới, tái tục và nguồn khách hàng</b></p>
    <div class="sv-grid">${data.map((r,i)=>html`<div key=${i} class="sv-row"><span class="nm">${r.label}</span>
      <div class="sv-bars"><div class="sbar" role="img" aria-label=${r.label+': tái tục '+pct(r.x.renew)+', khai thác mới '+pct(100-r.x.renew)}><i style=${{width:r.x.renew+'%',background:'#0B7A75'}}><em>Tái tục ${nf(0,0).format(r.x.renew)}%</em></i><i style=${{width:(100-r.x.renew)+'%',background:'#EBB93B',color:'#3A2B00'}}><em>Mới ${nf(0,0).format(100-r.x.renew)}%</em></i></div>
        <div class="sbar" role="img" aria-label=${r.label+': '+SRC_CATS.map((c,j)=>c+' '+pct(r.x.src[j])).join(', ')}>${r.x.src.map((v,j)=>html`<i key=${j} style=${{width:v+'%',background:SRC_COL[j],color:j===3?'#12302E':'#fff'}}><em>${nf(0,0).format(v)}%</em></i>`)}</div></div></div>`)}</div>
    <p class="br-leg">${SRC_CATS.map((c,j)=>html`<span key=${j}><i class="sw" style=${{background:SRC_COL[j]}}></i>${c}</span>`)}</p></div>`;
}

/* ---------- Tiêu chí tô màu bản đồ nhiệt từ dữ liệu giả lập ---------- */
function critData(M,k){
  const S=M.syn,vals=new Map();const agg=ids=>{let a=0,b=0;for(const id of ids){const x=raw.get(id);if(x){a+=x[0];b+=x[1];}}return b>0?a/b*100:null;};const raw=new Map();
  for(const c of M.companies){const T=M.target.get(c.id);
    if(k==='plan_y'||k==='plan_pk'){if(!(T>0))continue;const y=coYTD(M,c.id),den=T*10*(k==='plan_pk'?S.cumRatio:1);raw.set(c.id,[y,den]);}
    else if(k==='loss'){const x=synClaims(M,f=>f.co===c.id);if(x.prem>0)raw.set(c.id,[x.claims,x.prem]);}
    else if(k==='yoy'){const a=coMonth(M,c.id,24+S.Mo-1),b=coMonth(M,c.id,12+S.Mo-1);if(b>0)raw.set(c.id,[a-b,b]);}}
  for(const [id,x] of raw)vals.set(id,x[0]/x[1]*100);
  const sys=agg(M.companies.map(c=>c.id));
  const spec=k==='loss'?{lvl:v=>v==null?null:v<sys*0.9?'ok':v<=sys*1.1?'warn':'bad',fmt:v=>pct(v),leg:['thấp hơn trung bình hơn 10%','quanh trung bình ('+pct(sys)+') ±10%','cao hơn trung bình hơn 10%'],unit:'bồi thường ÷ phí'}
    :k==='yoy'?{lvl:v=>v==null?null:v>=10?'ok':v>=0?'warn':'bad',fmt:v=>(v>0?'+':v<0?MINUS:'')+nf(1,1).format(Math.abs(v))+'%',leg:['tăng từ 10%','tăng dưới 10%','giảm so cùng kỳ'],unit:'so với tháng '+S.Mo+'/'+(S.Y-1)}
    :{lvl:lvlOf,fmt:v=>pct(v),leg:['trên '+LVL_HI+'%',LVL_LO+'–'+LVL_HI+'%','dưới '+LVL_LO+'%'],unit:k==='plan_pk'?'lũy kế từ 1/1 ÷ kế hoạch phân khai tới tháng '+S.Mo:'lũy kế từ 1/1 ÷ kế hoạch năm'};
  return {vals,agg,sys,...spec};
}
