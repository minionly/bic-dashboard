/* ================= Dữ liệu vận hành (operational · bic-operational-sim-v1) =================
   Khi tệp có `operational`, mọi màn hình ngày, tuần, tháng, kế hoạch chi tiết, tái tục, bồi thường đọc từ đây.
   Không còn hàm tự chia tuần, tự sinh lịch sử, chia mới/tái tục theo tỷ lệ cố định hay tự sinh bồi thường.
   Nguồn: tổng tháng kỳ chốt và tách cấp mới/tái tục XCG kỳ chốt khớp tệp BIC; ngày ghi sổ, lịch sử, kế hoạch chi tiết, đoàn hệ tái tục, bồi thường là mô phỏng. */
function buildOps(M){
  const op=M.raw&&M.raw.operational;if(!op||!op.calendar||!op.daily_postings||!op.dimensions)return null;
  const ix=t=>Object.fromEntries(t.columns.map((c,i)=>[c,i]));
  const cal=op.calendar.rows,CI=ix(op.calendar);const meta=op.metadata||{};
  const months=[],mIdx=new Map();for(const r of cal){const m=r[CI.month];if(!mIdx.has(m)){mIdx.set(m,months.length);months.push(m);}}
  const nM=months.length,Y0=Number(months[0].slice(0,4));
  const mInfo=months.map(()=>({d0:-1,n:0,bd:[0],hol:[]}));
  cal.forEach((r,i)=>{const o=mInfo[mIdx.get(r[CI.month])];if(o.d0<0)o.d0=i;o.n++;o.bd.push(r[CI.is_business_day]?1:0);if(r[CI.holiday_label])o.hol.push([o.n,String(r[CI.holiday_label])]);});
  const DX=ix(op.dimensions);const cells=op.dimensions.rows.map((r,i)=>{const c={id:i,co:String(r[DX.company_id]),p:r[DX.product_id],sg:r[DX.subgroup]||'',ch:r[DX.channel]};c.k=c.co+'|'+c.p+'|'+c.sg+'|'+c.ch;return c;});
  const mk=()=>cells.map(()=>{const a=new Float64Array(nM);a.fill(NaN);return a;});
  const net=mk(),nw=mk(),rn=mk(),un=mk(),pl=mk();const srcNet=cells.map(()=>new Uint8Array(nM)),srcSplit=cells.map(()=>new Uint8Array(nM));
  {const I=ix(op.month_end);for(const r of op.month_end.rows){const m=mIdx.get(r[I.month]),c=r[I.cell_id];net[c][m]=r[I.net_vnd];nw[c][m]=r[I.new_vnd];rn[c][m]=r[I.renew_vnd];un[c][m]=r[I.unclassified_vnd];srcNet[c][m]=r[I.net_origin]==='BIC_TAM_TINH'?1:0;srcSplit[c][m]=r[I.split_origin]==='BIC_TAM_TINH'?1:0;}}
  if(op.detailed_plan){const I=ix(op.detailed_plan);for(const r of op.detailed_plan.rows)pl[r[I.cell_id]][mIdx.get(r[I.month])]=r[I.target_vnd];}
  const coPlan=months.map(()=>new Map()),coPlanSrc=months.map(()=>false);
  if(op.company_plan){const I=ix(op.company_plan);for(const r of op.company_plan.rows){const m=mIdx.get(r[I.month]);coPlan[m].set(String(r[I.company_id]),r[I.target_vnd]);if(r[I.origin]==='BIC_TAM_TINH')coPlanSrc[m]=true;}}
  const sysPlan=new Map();if(op.system_plan){const I=ix(op.system_plan);for(const r of op.system_plan.rows)sysPlan.set(r[I.month],{v:r[I.target_vnd],src:r[I.origin]==='BIC_TAM_TINH'});}
  const P=op.daily_postings.rows,PI=ix(op.daily_postings);const byM=months.map(()=>[]);
  for(const r of P)byM[mIdx.get(cal[r[PI.posted_day_id]][CI.month])].push(r);
  let lastM=0;for(let m=0;m<nM;m++)if(byM[m].length)lastM=m;
  const hist=new Map();cells.forEach((c,i)=>hist.set(c.k,net[i]));   // 36 tháng từ tháng 1 của năm đầu; tháng chưa có số = NaN
  const wkNo=id=>Number(String(cal[id][CI.week_445]).split('-T')[1]);
  const ZW=new Float64Array(54);const vc=new Map();
  const daysIn=period=>{const mi=mIdx.get(period);return mi==null?0:mInfo[mi].n;};
  const dShow=meta.default_showcase_as_of&&String(meta.default_showcase_as_of).slice(0,7)===meta.default_showcase_period?Number(String(meta.default_showcase_as_of).slice(8,10)):0;
  function view(period,bf){
    const mi=mIdx.get(period);if(mi==null)return null;const key=period+(bf?'+':'');if(vc.has(key))return vc.get(key);
    const info=mInfo[mi];const [Y,Mo]=period.split('-').map(Number);const n=info.n,mEnd=info.d0+n-1,base=(Y-Y0)*12;
    const wdCum=[0];for(let d=1;d<=n;d++)wdCum.push(wdCum[d-1]+info.bd[d]);
    const vcs=cells.map((c,i)=>({...c,act:isNaN(net[i][mi])?0:net[i][mi],has:!isNaN(net[i][mi]),plan:isNaN(pl[i][mi])?0:pl[i][mi],planR:0,dd:null,ddN:null,ddR:null,ddU:null,dd5:null,a5:0,src:!!srcNet[i][mi],srcSplit:!!srcSplit[i][mi],actY:new Float64Array(13),planY:new Float64Array(13),hasY:new Uint8Array(13),ev:null}));
    for(const c of vcs){const i=c.id;for(let m=1;m<=12;m++){const a=net[i][base+m-1],p=pl[i][base+m-1];c.actY[m]=isNaN(a)?0:a;c.hasY[m]=isNaN(a)?0:1;c.planY[m]=isNaN(p)?0:p;}}
    const late=[];
    for(const r of byM[mi]){const pd=r[PI.posted_day_id],ad=r[PI.available_day_id],ci=r[PI.cell_id],d=pd-info.d0+1,a=r[PI.new_vnd]||0,b=r[PI.renew_vnd]||0,u=r[PI.unclassified_vnd]||0,ty=r[PI.posting_type];
      if(ad>mEnd){late.push({d,ad:cal[ad][CI.date],ci,v:a+b+u});if(!bf)continue;}   // lô về sau ngày cuối tháng: chỉ tính khi xem ở trạng thái sau nạp bù
      const c=vcs[ci];if(!c.dd){c.dd=new Float64Array(n+1);c.ddN=new Float64Array(n+1);c.ddR=new Float64Array(n+1);c.ddU=new Float64Array(n+1);}
      c.dd[d]+=a+b+u;c.ddN[d]+=a;c.ddR[d]+=b;c.ddU[d]+=u;
      if(ty==='TAM_TINH_005'){if(!c.dd5)c.dd5=new Float64Array(n+1);c.dd5[d]+=a+b+u;c.a5+=a+b+u;}   // 005: doanh thu tạm, tách màu trong tháng đang chạy
      else if(ty!=='GHI_NHAN')(c.ev=c.ev||[]).push({d,v:a+b+u,ty});}
    let MoLast=0;for(let m=1;m<=12;m++)if(byM[base+m-1]&&byM[base+m-1].length)MoLast=m;
    const wkOf=[0],wkByM=Array.from({length:12},()=>[]),wbd=new Float64Array(54),wRange=[null],mbd=new Float64Array(13);
    for(let m=1;m<=12;m++){const inf=mInfo[base+m-1];if(!inf)continue;for(let d=1;d<=inf.n;d++){const id=inf.d0+d-1,w=wkNo(id),dt=cal[id][CI.date];if(!wkOf[w]){wkOf[w]=m;wkByM[m-1].push(w);wRange[w]=[dt,dt];}else wRange[w][1]=dt;wbd[w]+=inf.bd[d];mbd[m]+=inf.bd[d];}}
    let wkAll=null;const weekOf=k=>{if(!wkAll){wkAll=new Map();for(let m=1;m<=12;m++){const inf=mInfo[base+m-1];if(!inf)continue;const end=inf.d0+inf.n-1;
        for(const r of byM[base+m-1]){if(!bf&&r[PI.available_day_id]>end)continue;const kk=cells[r[PI.cell_id]].k;let a=wkAll.get(kk);if(!a){a=new Float64Array(54);wkAll.set(kk,a);}a[wkNo(r[PI.posted_day_id])]+=(r[PI.new_vnd]||0)+(r[PI.renew_vnd]||0)+(r[PI.unclassified_vnd]||0);}}}return wkAll.get(k)||ZW;};
    const lastW=wkByM[Mo-1].length?wkByM[Mo-1][wkByM[Mo-1].length-1]:1;
    const S={ops:API,period,bf:!!bf,Y,Mo,Y0,nDays:n,MoLast,pM:Mo===1?12:Mo-1,pY:Mo===1?Y-1:Y,
      dow:d=>(new Date(Date.UTC(Y,Mo-1,d)).getUTCDay()+6)%7,isWD:d=>!!info.bd[d],wdN:wdCum[n],wdTo:D=>wdCum[Math.max(0,Math.min(n,D))],holOf:d=>{const h=info.hol.find(x=>x[0]===d);return h?h[1]:'';},
      cells:vcs.filter(c=>c.has||c.plan>0||c.dd),hist,weekOf,wk:{of:wkOf,byM:wkByM,last:lastW,bd:wbd,range:wRange,mbd},
      coPlan:coPlan[mi],coPlanSrc:coPlanSrc[mi],sysPlan:sysPlan.get(period)||null,late,minWD:Number(meta.hold_forecast_minimum_workdays)||5,
      srcMonth:vcs.some(c=>c.src),asOfDefault:period===meta.default_showcase_period&&dShow?Math.min(n,dShow):n};
    vc.set(key,S);return S;
  }
  // Bồi thường: phát sinh = đã trả + dự phòng cuối kỳ − dự phòng đầu kỳ; tỷ lệ = tổng phát sinh ÷ tổng phí được hưởng. Phạm vi CTTV × nghiệp vụ, không theo kênh.
  function claims(period,coOk){const t=op.claims_monthly;if(!t)return null;const I=ix(t);const m=new Map();
    for(const r of t.rows){if(r[I.month]!==period||!coOk(String(r[I.company_id])))continue;const k=r[I.product_id];const o=m.get(k)||{k,earned:0,paid:0,ro:0,rc:0,inc:0,n:0};o.earned+=r[I.earned_vnd]||0;o.paid+=r[I.paid_vnd]||0;o.ro+=r[I.reported_reserve_open_vnd]||0;o.rc+=r[I.reported_reserve_close_vnd]||0;o.inc+=r[I.incurred_vnd]||0;o.n++;m.set(k,o);}
    return [...m.values()].map(o=>({...o,ratio:o.earned>0?o.inc/o.earned*100:null}));}
  // Tái tục theo đoàn hệ đến hạn: tỷ lệ đúng hạn = đúng hạn ÷ đến hạn; giữ được = (đúng hạn + muộn) ÷ đến hạn.
  const effM=String(op.effective_demo_as_of||'').slice(0,7);
  function cohorts(period,coOk){const t=op.renewal_cohorts;if(!t)return null;const I=ix(t);const m=new Map();
    for(const r of t.rows){if(r[I.due_month]!==period||!coOk(String(r[I.company_id])))continue;const k=r[I.product_id];const o=m.get(k)||{k,el:0,on:0,late:0,pend:0,lost:0,thru:r[I.assessed_through_month]};o.el+=r[I.eligible]||0;o.on+=r[I.renewed_on_time]||0;o.late+=r[I.renewed_late]||0;o.pend+=r[I.pending]||0;o.lost+=r[I.lost]||0;m.set(k,o);}
    return [...m.values()].map(o=>({...o,rate:o.el>0?o.on/o.el*100:null,kept:o.el>0?(o.on+o.late)/o.el*100:null,done:!effM||o.thru<effM}));}
  const events=op.ingestion_events?op.ingestion_events.rows.map(r=>Object.fromEntries(op.ingestion_events.columns.map((c,i)=>[c,r[i]]))):[];
  const table=n=>op[n]?op[n].rows.map(r=>Object.fromEntries(op[n].columns.map((c,i)=>[c,r[i]]))):[];
  const API={op,meta,months,mIdx,Y0,cells,hist,cellPlan:pl,dataMonths:months.slice(0,lastM+1),daysIn,view,claims,cohorts,events,table,sysPlan,coPlan:p=>coPlan[mIdx.get(p)],effDate:op.effective_demo_as_of||'',cellLabel:i=>{const c=cells[i];return (M.coById.get(c.co)||{name:c.co}).name+' · '+(M.prodName[c.p]||c.p)+(c.sg?' · '+c.sg:'')+' · kênh '+c.ch;}};
  return API;
}
const perLabel=p=>{const [y,m]=String(p).split('-');return 'Tháng '+Number(m)+'/'+y;};
