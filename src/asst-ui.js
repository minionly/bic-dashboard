
/* =====================================================================
   GIAO DIỆN TRỢ LÝ ĐIỀU HÀNH
   ===================================================================== */
const STCLS=s=>'st s'+Math.max(0,STATUSES.indexOf(s));
function evValue(e){if(!e)return '—';if(e.unit==='VND')return fmtM(e.value)+' · '+vnd(e.value);if(e.unit==='%')return pct(e.value);if(e.unit==='điểm %')return pts(e.value,2);if(e.unit==='điểm')return nf(3,3).format(e.value)+' điểm';return nf(0,2).format(e.value)+' '+(e.unit||'');}

function KModal({open,onClose,title,children,footer,id}){
  const ref=useRef(null);const last=useRef(null);
  useEffect(()=>{const d=ref.current;if(!d)return;
    if(open&&!d.open){last.current=document.activeElement;try{d.showModal();}catch(e){d.setAttribute('open','');}}
    if(!open&&d.open){d.close();const l=last.current;l&&l.focus&&requestAnimationFrame(()=>l.focus());}},[open]);
  return html`<dialog class="kmodal" ref=${ref} aria-labelledby=${id} onCancel=${e=>{e.preventDefault();onClose();}} onClick=${e=>{if(e.target===ref.current)onClose();}}>
    ${open?html`<div class="mh"><h3 id=${id}>${title}</h3><button type="button" class="btn" onClick=${onClose} autoFocus>${I.close}<span>Đóng</span></button></div>
    <div class="mb">${children}</div>${footer?html`<div class="mf">${footer}</div>`:null}`:null}</dialog>`;
}
function EvidenceList({E,ids,saved}){
  const list=[...new Set(ids||[])];
  if(!list.length)return html`<p>Mục này chưa gắn mã bằng chứng.</p>`;
  return list.map(id=>{const e=E.L.get(id)||(saved&&saved[id]);
    if(!e)return html`<div class="ev" key=${id}><b>Chưa khôi phục được căn cứ</b><p class="errbox" style=${{marginTop:'6px'}}>Mã ${id} không có trong dữ liệu đang mở và không tái dựng được bằng công cụ tính. Câu gắn mã này chưa được xác minh; không dùng để tạo việc.</p></div>`;
    const old=e.snapshot_id!==E.snap;
    return html`<div class="ev" key=${id}>
      ${old?html`<p class="warnbox" style=${{marginTop:0}}>Dữ liệu đã cũ: bản ghi lưu từ snapshot ${e.snapshot_id}, khác dữ liệu đang mở. Chỉ dùng để xem lịch sử, không phải căn cứ hiện hành.</p>`:null}
      <div><b>${e.metric}</b></div>
      ${calcOf(e)?html`<div class="calcbox"><b>Cách tính</b>${calcOf(e)}</div>`:null}
      <dl>
        <dt>Giá trị</dt><dd><b>${evValue(e)}</b></dd>
        ${e.alts&&e.alts.length&&e.unit==='VND'&&/Chênh/.test(e.metric)&&e.alts[0]!=null&&Math.abs(e.alts[0])<1000?html`<dt>Tương đối</dt><dd>${pct(e.alts[0])}</dd>`:null}
        <dt>Phạm vi lọc</dt><dd>${Object.entries(e.filters||{}).map(([k,v])=>v).join(' · ')||'—'}</dd>
        <dt>Kỳ</dt><dd>${e.period||'—'}</dd>
        <dt>Cơ sở tính</dt><dd>${e.basis||'—'}</dd>
        ${e.note?html`<dt>Ghi chú</dt><dd>${e.note}</dd>`:null}
      </dl>
      <details class="tech"><summary>Nguồn, chất lượng dữ liệu, mã</summary><div class="techb"><ul>
        <li>Nguồn: ${e.source}</li><li>Chất lượng dữ liệu: ${e.data_quality}</li>
        <li class="mono">${e.evidence_id} · ${e.snapshot_id}${e.snapshot_id!==E.snap?' (khác dữ liệu đang mở)':''}</li></ul></div></details>
      ${e.table?html`<div class="tw"><table class="kv-table"><thead><tr>${e.table.cols.map((c,i)=>html`<th key=${i} class=${i>1?'n':''}>${c}</th>`)}</tr></thead>
        <tbody>${e.table.rows.map((r,j)=>html`<tr key=${j} class=${r[0]==='Tổng'?'tot':''}>${r.map((c,i)=>html`<td key=${i} class=${i>1?'n':''}>${c}</td>`)}</tr>`)}</tbody></table></div>`:null}
    </div>`;});
}
function calcOf(e){if(!e)return null;if(e.calc)return e.calc;
  if(e.unit==='%'&&Array.isArray(e.alts)&&e.alts.length>=2&&Math.abs(e.alts[0])>1e5&&Math.abs(e.alts[1])>1e5)return vnd(e.alts[0])+' ÷ '+vnd(e.alts[1])+' × 100 = '+pct(e.value,2);
  if(e.unit==='VND'){const m=/trên (\d+) dòng tổng hợp/.exec(e.basis||'');if(m)return 'Cộng '+m[1]+' dòng tổng hợp của kỳ (amount_minor ÷ '+E_SCALE+') = '+vnd(e.value);}
  return null;}
let E_SCALE=100;
function evLabel(e){if(!e)return '';if(e.label)return e.label;const m=String(e.metric||'');return m.length>40?m.slice(0,38)+'…':m;}
function RefChip({id,E,ui}){
  const e=E.L.get(id);
  return html`<button type="button" class=${'ref'+(e?'':' bad')} title=${e?'Xem bảng căn cứ ('+id+')':'Mã '+id+': chưa khôi phục được căn cứ'} aria-label=${e?'Căn cứ: '+evLabel(e):'Chưa khôi phục được căn cứ'} onClick=${()=>ui.openEv([id])}>${e?html`<span aria-hidden="true">↗</span><i class="rl">${evLabel(e)}</i>`:'Chưa khôi phục được căn cứ'}</button>`;
}
/* Khôi phục căn cứ của briefing đã lưu. Có bundle: nạp đúng bản ghi cùng snapshot. Bản cũ chưa có bundle (trước v9):
   tái dựng bằng các công cụ tính xác định từ dữ liệu đang mở, chỉ ghép theo đúng mã (mã băm từ khóa chuẩn), không dò theo số tiền. */
function hydrateBriefing(E,cur,profile){
  const used=[...new Set(refsInText(JSON.stringify(cur&&cur.result||{})))];
  const b=cur&&cur.evidence_bundle;
  if(b){
    const r=E.restoreBundle(b);
    if(b.snapshot_id!==E.snap)return {status:'foreign',bundleSnap:b.snapshot_id,unresolved:used.filter(id=>!E.L.has(id)),persist:false,restored:r};
    const unresolved=used.filter(id=>!E.L.has(id));
    return {status:unresolved.length?'partial':'ok',unresolved,persist:false,restored:r};
  }
  const pr=E.priorities(profile,{});
  const ids=[...new Set([...(cur.cands||[]),...((cur.result&&cur.result.cards)||[]).map(c=>String(c.company_id))])].filter(id=>E.M.coById.has(id));
  E.briefPack(ids.map(id=>pr.find(r=>r.company_id===id)||{company_id:id}));
  for(const id of used)if(!E.L.has(id))E.resolveLegacyAlias(id);
  const unresolved=used.filter(id=>!E.L.has(id));
  const keep=used.filter(id=>E.L.has(id)).concat(pr.filter(r=>ids.includes(r.company_id)).flatMap(r=>Object.values(r.refs)));
  return {status:unresolved.length?'partial':'ok',unresolved,persist:true,migrated:true,bundle:E.bundle(keep)};
}
const cardRefs=a=>a?[...new Set(refsInText(JSON.stringify(a)))]:[];
function Refs({ids,E,ui}){const l=[...new Set((ids||[]).filter(Boolean))];return l.length?html`<span>${l.map(r=>html`<${RefChip} key=${r} id=${r} E=${E} ui=${ui} />`)}</span>`:null;}
/* Chỉ đổi cách hiển thị: không để tên công cụ, tham số hay mã nghiệp vụ lộ ra màn của giám đốc */
const TOOL_WORDS={getChannelExamples:'đối chiếu đơn vị có quy mô phí cao hơn ở cùng nghiệp vụ và kênh',decomposeGap:'phân rã chênh lệch',getCompanySnapshot:'số liệu của công ty',comparePeers:'so sánh các công ty cùng cụm',getOpenActions:'sổ việc đang theo dõi',getVerifiedMarketEvidence:'số liệu thị trường đã kiểm nguồn'};
function humanize(t){
  let s=String(t==null?'':t);
  s=s.replace(/\s*\((?:[^()]*=[^()]*)\)/g,'');
  s=s.replace(/\b(?:[Gg]ọi|[Dd]ùng|[Cc]hạy|[Ss]ử dụng)\s+(?:công cụ\s+)?(getChannelExamples|decomposeGap|getCompanySnapshot|comparePeers|getOpenActions|getVerifiedMarketEvidence)\b/g,(m,n)=>{const w=TOOL_WORDS[n];return w.charAt(0).toUpperCase()+w.slice(1);});
  s=s.replace(/\b(getChannelExamples|decomposeGap|getCompanySnapshot|comparePeers|getOpenActions|getVerifiedMarketEvidence)\b/g,n=>TOOL_WORDS[n]);
  s=s.replace(/\b(?:dimension|baseline|product|channel|company_id|exclude_company_id|scope|limit)\s*=\s*[\w\/.-]+,?\s*/g,'');
  s=s.replace(/\bproduct_channel\b/g,'nghiệp vụ × kênh').replace(/\bcluster_mean\b/g,'cả cụm').replace(/\bothers_mean\b/g,'các công ty còn lại');
  s=s.replace(/\bTN_HH\b/g,'Trách nhiệm – Hỗn hợp').replace(/\bXCG\b/g,'Xe cơ giới').replace(/(^|[^\p{L}])CN(?=[^\p{L}]|$)/gu,'$1Con người');
  return s.replace(/\s{2,}/g,' ');
}
function inline(s,E,ui,k=''){
  s=humanize(s);
  const parts=[];const re=/(\*\*[^*]+\*\*|\[?E-[A-Z0-9]{5}X*\]?)/g;let last=0,m,i=0;const t=String(s||'');
  while((m=re.exec(t))){if(m.index>last)parts.push(t.slice(last,m.index));const x=m[0];
    if(x.startsWith('**'))parts.push(html`<b key=${k+'b'+i++}>${x.slice(2,-2)}</b>`);
    else parts.push(html`<${RefChip} key=${k+'r'+i++} id=${x.replace(/[\[\]]/g,'')} E=${E} ui=${ui} />`);
    last=m.index+x.length;}
  if(last<t.length)parts.push(t.slice(last));return parts;
}
function Md({text,E,ui}){
  const lines=String(text||'').split('\n');const out=[];let list=null;let n=0;
  const flush=()=>{if(list){out.push(list.ordered?html`<ol key=${'l'+n++}>${list.items}</ol>`:html`<ul key=${'l'+n++}>${list.items}</ul>`);list=null;}};
  for(const raw of lines){const l=raw.trim();
    if(!l){flush();continue;}
    let m;
    if((m=/^#{1,4}\s+(.*)/.exec(l))){flush();out.push(html`<h5 key=${'h'+n++}>${inline(m[1],E,ui,'h'+n)}</h5>`);continue;}
    if((m=/^[-*•]\s+(.*)/.exec(l))){if(!list||list.ordered){flush();list={ordered:false,items:[]};}list.items.push(html`<li key=${'i'+n++}>${inline(m[1],E,ui,'i'+n)}</li>`);continue;}
    if((m=/^\d+[.)]\s+(.*)/.exec(l))){if(!list||!list.ordered){flush();list={ordered:true,items:[]};}list.items.push(html`<li key=${'i'+n++}>${inline(m[1],E,ui,'i'+n)}</li>`);continue;}
    flush();out.push(html`<p key=${'p'+n++}>${inline(l,E,ui,'p'+n)}</p>`);
  }
  flush();return html`<div class="md">${out}</div>`;
}
function Thinking({label}){return html`<p class="thinking" role="status"><i aria-hidden="true"></i><span>${label||'Claude đang suy nghĩ…'}</span></p>`;}
function ChkNote({o}){const c=o&&o._chk;if(!c)return null;const br=c.badRules||[];const n=c.badRefs.length+c.badNums.length+c.badNames.length+br.length;
  return n?html`<p class="warnbox" style=${{margin:'4px 0'}}>Chưa đạt kiểm tra: ${[...c.badNums.map(x=>'số "'+x+'" không khớp căn cứ'),...c.badRefs.map(x=>'căn cứ không tồn tại'),...c.badNames.map(x=>'tên "'+x+'" không có trong danh sách'),...br].join('; ')}. Không dùng phần này khi chưa kiểm lại.</p>`:null;}

/* ---------------- Form tạo việc ---------------- */
function ActionForm({E,draft,onClose}){
  const [d,setD]=useState(draft);const [err,setErr]=useState('');
  const c=E.M.coById.get(d.company_id);
  const set=(k,v)=>setD(x=>({...x,[k]:v}));
  function save(){
    if(!d.title.trim())return setErr('Cần tên việc.');
    if(!String(d.owner||'').trim())return setErr('Cần người phụ trách.');
    if(!d.due_date)return setErr('Cần hạn.');
    if(!String(d.target_text||'').trim())return setErr('Cần mục tiêu đo được.');
    const refs=(d.evidence_refs||[]).filter(r=>E.L.has(r));
    Store.update(p=>{p.actions.unshift({id:'A-'+Date.now().toString(36).toUpperCase(),recommendation_id:d.recommendation_id,company_id:d.company_id,title:d.title.trim(),rationale:d.rationale||'',
      evidence_refs:refs,evidence:Object.fromEntries(refs.map(r=>[r,E.L.get(r)])),snapshot_id:E.snap,period:E.M.period,filters:d.filters||{},
      owner:d.owner.trim(),due_date:d.due_date,due_is_suggestion:d.due_date===draft.due_date,baseline:{text:d.baseline_text||''},target:{text:d.target_text.trim()},measure:d.measure||'',
      actual:{text:''},status:d.status,created_at:new Date().toISOString(),source:d.source||'',
      history:[{at:nowVN(),status:d.status,note:'Anh Tuấn duyệt người phụ trách, hạn, mục tiêu và lưu việc'}]});});
    onClose(true);
  }
  return html`<${KModal} open=${!!draft} onClose=${()=>onClose(false)} title="Tạo việc theo dõi" id="h-actform"
    footer=${html`<button type="button" class="btn" onClick=${()=>onClose(false)}>Hủy</button><button type="button" class="btn kvp" onClick=${save}>${I.ok}<span>Duyệt và lưu việc</span></button>`}>
    <p class="lede">Công ty <b>${c?c.name:d.company_id}</b> · dữ liệu ${periodLabel(E.M.period)}. Việc chỉ nằm trong sổ của anh, trang không gửi cho công ty nào.</p>
    <div class="fld"><label for="af-t">Tên việc</label><input id="af-t" value=${d.title} onInput=${e=>set('title',e.target.value)} /></div>
    <div class="fld"><label for="af-r">Luận cứ</label><textarea id="af-r" value=${d.rationale} onInput=${e=>set('rationale',e.target.value)}></textarea>
      <span class="hint">Căn cứ gắn kèm: ${[...new Set(d.evidence_refs||[])].filter(r=>E.L.has(r)).map(r=>evLabel(E.L.get(r))).join(' · ')||'—'}</span></div>
    <div class="grid2">
      <div class="fld"><label for="af-o">Người phụ trách</label><input id="af-o" value=${d.owner} onInput=${e=>set('owner',e.target.value)} placeholder="Ví dụ: Giám đốc BIC Hồng Hà" /><span class="hint">Gợi ý từ trợ lý, anh sửa theo người thật.</span></div>
      <div class="fld"><label for="af-d">Hạn</label><input id="af-d" type="date" value=${d.due_date} onInput=${e=>set('due_date',e.target.value)} /><span class="hint">Hạn gợi ý là giả định. Quá hạn tính theo ngày thật giờ Việt Nam.</span></div>
    </div>
    <div class="fld"><label for="af-b">Mốc ban đầu (baseline)</label><textarea id="af-b" value=${d.baseline_text} onInput=${e=>set('baseline_text',e.target.value)}></textarea></div>
    <div class="fld"><label for="af-g">Mục tiêu</label><input id="af-g" value=${d.target_text} onInput=${e=>set('target_text',e.target.value)} placeholder="Ví dụ: có báo cáo nguyên nhân và kế hoạch khai thác XCG trước hạn" /><span class="hint">Mục tiêu do anh đặt, ví dụ % đạt kế hoạch tháng sau. Kế hoạch tháng đang tạm lấy 10% kế hoạch năm, chờ BIC chốt.</span></div>
    <div class="grid2">
      <div class="fld"><label for="af-m">Cách đo</label><input id="af-m" value=${d.measure} onInput=${e=>set('measure',e.target.value)} /></div>
      <div class="fld"><label for="af-s">Trạng thái</label><select id="af-s" value=${d.status} onChange=${e=>set('status',e.target.value)}>${STATUSES.slice(0,4).map(s=>html`<option key=${s} value=${s}>${s}</option>`)}</select></div>
    </div>
    ${err?html`<p class="errbox" role="alert">${err}</p>`:null}
  <//>`;
}
function draftFromCard(E,card,ai){
  const c=E.M.coById.get(card.company_id);
  const ids=[card.refs.value,card.refs.plan,card.refs.rate,card.refs.crate,card.refs.gap];
  return {recommendation_id:'R-'+fnv(E.snap+card.company_id+'brief').slice(0,6).toUpperCase(),company_id:card.company_id,
    title:'Làm việc với '+c.name+' về % đạt kế hoạch tháng',
    rationale:[(ai&&(ai.headline||ai.why))||(c.name+' đạt '+fmtP(card.rate)+' kế hoạch tháng, '+(card.gapPts<0?'thấp hơn':'cao hơn')+' cả '+card.cluster+' ('+fmtP(card.crate)+') '+nf(1,1).format(Math.abs(card.gapPts))+' điểm %; còn thiếu '+fmtM(card.short)+' so với kế hoạch.'),ai&&Array.isArray(ai.steps)&&ai.steps.length?'Bước làm: '+ai.steps.join(' / '):''].filter(Boolean).join('\n'),
    evidence_refs:ids.concat(ai&&ai._chk?ai._chk.refs:[]).concat(ai&&Array.isArray(ai.evidence)?ai.evidence.map(e=>e.ref):[]),
    owner:'Giám đốc '+c.name,due_date:addDays(todayVN(),14),baseline_text:'Phí tạm tính '+periodLabel(E.M.period)+': '+fmtM(card.value)+'; kế hoạch tháng: '+fmtM(card.plan)+'; đạt '+fmtP(card.rate)+'; cả '+card.cluster+' đạt '+fmtP(card.crate)+'.',
    target_text:'',measure:'% đạt kế hoạch kỳ sau, cùng quy ước tính phí và cùng nguồn kế hoạch',status:'Đề xuất',filters:{},source:'Thẻ ưu tiên #'+card.rank};
}
function draftFromOption(E,inv,o,i){
  const c=E.M.coById.get(inv.companyId);const s=inv.res.pre.snap;const b=s.baselines&&(s.baselines.cluster||s.baselines.cluster_mean);
  return {recommendation_id:'R-'+fnv(E.snap+inv.companyId+o.title).slice(0,6).toUpperCase(),company_id:inv.companyId,title:o.title||('Phương án '+(i+1)+' cho '+c.name),
    rationale:[o.rationale,o.conditions?('Điều kiện: '+o.conditions):'',o.assumptions?('Giả định: '+o.assumptions):''].filter(Boolean).join('\n'),
    evidence_refs:(o._chk?o._chk.refs:(o.refs||[])).concat(s.refs?[s.refs.value,s.refs.plan,s.refs.rate,s.refs.cluster,s.refs.gap_cluster]:[]).filter(Boolean),
    owner:o.owner_suggested||'',due_date:addDays(todayVN(),Math.max(3,Math.min(90,Number(o.due_days)||14))),
    baseline_text:s.value?('Phí tạm tính '+periodLabel(E.M.period)+' ('+s.scope+'): '+s.value+(s.plan_month?'; kế hoạch tháng: '+s.plan_month+'; tỷ lệ: '+s.rate:'')+(b&&b.rate?'; '+b.label+': '+b.rate+'; chênh '+b.gap_points:'')):'',
    target_text:'',measure:o.measure||'',status:'Đề xuất',filters:inv.flt,source:'Phương án AI '+(i+1)+' · phân tích lúc '+inv.res.at};
}

/* ---------------- Tab: Việc cần anh xem ---------------- */
function TechDetails({children,label}){return html`<details class="tech"><summary>${label||'Chi tiết kỹ thuật'}</summary><div class="techb">${children}</div></details>`;}
/* ---------------- Bản 20: hình minh hoạ tính bằng code cho mọi tab của trợ lý (không gọi AI) ---------------- */
function FigTiles({items,cols}){
  const l=(items||[]).filter(Boolean);if(!l.length)return null;
  return html`<div class=${'a-figs'+(cols?' g'+cols:'')}>${l.map((f,i)=>{const body=html`<b class=${'num '+(f.cls||'')}>${f.v}${f.u?html`<small>${f.u}</small>`:null}</b><span>${f.label}</span>${f.calc?html`<span class="fc">${f.calc}</span>`:null}`;
    return f.onClick?html`<button type="button" key=${i} class="a-fig" onClick=${f.onClick} title="Xem cách tính">${body}</button>`:html`<div key=${i} class="a-fig still">${body}</div>`;})}</div>`;
}
const signedPts=x=>(x>0?'+':x<0?MINUS:'')+nf(1,1).format(Math.abs(x));
// Biểu đồ lệch hai phía từ kết quả decomposeGap đã có sẵn (không gọi lại công cụ).
function gapChart(M,r,co,dim){
  const comps=(r&&r._comps||[]).filter(x=>Math.abs(x.gap)>=0.05).sort((a,b)=>a.gap-b.gap).slice(0,7);
  if(!comps.length||!M.coById.has(co))return null;
  return {kind:'div',title:'So với cả '+clusterLabel(M.coById.get(co).cl)+' · theo '+(dim==='channel'?'kênh':'nhóm sản phẩm'),note:'Điểm % kế hoạch: âm là hụt so với cả cụm. Số tiền quy theo kế hoạch của công ty.',
    rows:comps.map((x,i)=>({key:i,label:x.label,v:x.gap,text:pts(x.gap),sub:'≈ '+moneyShort(Math.abs(x.money)),aria:x.label+' '+pts(x.gap)})),ref:r.refs&&r.refs.table};
}
function posChart(E,co){const ch=chatChart(E,{type:'company_rank',company_id:co,highlight:[co]},{companyId:co,flt:{product:'',channel:''}});
  return ch?{...ch,title:'Vị trí trong '+clusterLabel(E.M.coById.get(co).cl)+' · % đạt kế hoạch tháng'}:null;}
// Thanh "từ hiện tại tới kế hoạch": phần đã đạt, phần bù được nếu một mảng bằng mức cả cụm, vạch 100%.
function PlanBridge({value,plan,add,addLabel}){
  if(!(plan>0))return null;const cur=value/plan*100;const plus=Math.max(0,add||0)/plan*100;const after=cur+plus;const mx=Math.max(PLAN_FULL,after)*1.03;const l=lvlOf(cur)||'none';
  return html`<figure class="bridge">
    <div class="br-bar" role="img" aria-label=${'Hiện tại '+pct(cur)+' kế hoạch tháng'+(plus>0?'; nếu '+addLabel+' bằng mức cả cụm thì '+pct(after):'')}>
      <i class=${'cur '+l} style=${{width:cur/mx*100+'%'}}></i>${plus>0?html`<i class="add" style=${{left:cur/mx*100+'%',width:plus/mx*100+'%'}}></i>`:null}<b class="goal" style=${{left:PLAN_FULL/mx*100+'%'}}></b></div>
    <div class="br-leg"><span><i class=${'sw '+l}></i>Hiện tại <b>${pct(cur)}</b></span>${plus>0?html`<span><i class="sw add"></i>Nếu ${addLabel} bằng mức cả cụm: <b>${pct(after)}</b></span>`:null}<span><i class="sw goal"></i>Kế hoạch 100%</span></div>
    ${plus>0&&after<PLAN_FULL?html`<figcaption>Bù xong phần này vẫn còn thiếu ${fmtM((PLAN_FULL-after)/100*plan)} để đạt kế hoạch tháng. Đây là phép tính, không phải dự báo.</figcaption>`:plus>0?html`<figcaption>Đây là phép tính trên số tháng này, không phải dự báo.</figcaption>`:null}</figure>`;
}
function StatusBar({actions,today}){
  const n=STATUSES.map(s=>actions.filter(a=>a.status===s).length);const late=actions.filter(a=>a.status!=='Hoàn tất'&&a.due_date&&a.due_date<today).length;const open=actions.length-n[STATUSES.length-1];
  return html`<div class="bookviz">
    <${FigTiles} items=${[{v:String(open),label:'việc đang mở'},{v:String(late),cls:late?'bad':'',label:'quá hạn'},{v:String(n[STATUSES.length-1]),cls:n[STATUSES.length-1]?'ok':'',label:'đã hoàn tất'}]} />
    <div class="stbar" role="img" aria-label=${'Việc theo trạng thái: '+STATUSES.map((s,i)=>s+' '+n[i]).join(', ')}>${STATUSES.map((s,i)=>n[i]?html`<i key=${s} class=${'s'+i} style=${{flexGrow:n[i]}}>${n[i]}</i>`:null)}</div>
    <p class="br-leg">${STATUSES.map((s,i)=>html`<span key=${s}><i class=${'sw s'+i}></i>${s}</span>`)}</p></div>`;
}
function ReadyStrip({E}){
  const ds=DATA_TYPES.map(d=>({d,s:dataState(E.M,d.id).s}));const cnt=k=>ds.filter(x=>x.s===k).length;
  return html`<div class="readyviz">
    <${FigTiles} items=${[{v:String(cnt('have')),cls:'ok',label:'loại đã có đủ'},{v:String(cnt('partial')),cls:'warn',label:'mới có một phần'},{v:String(cnt('synth')),label:'đang giả lập'},{v:String(cnt('missing')),label:'chưa có'}]} cols=${2} />
    <div class="dstrip" style=${{gridTemplateColumns:'repeat('+ds.length+',minmax(0,1fr))'}}>${ds.map(x=>html`<button type="button" key=${x.d.id} class=${x.s} onClick=${()=>openData(x.d.id)} aria-label=${x.d.name+': '+DS_LABEL[x.s]+'. Mở mô tả.'} title=${x.d.name+' · '+DS_LABEL[x.s]}></button>`)}</div>
    <p class="br-leg"><span><i class="sw ok"></i>Đã có</span><span><i class="sw warn"></i>Một phần</span><span><i class="sw synth"></i>Giả lập</span><span><i class="sw none"></i>Chưa có</span><span>Mỗi ô là một loại dữ liệu, bấm để xem cần nạp gì.</span></p></div>`;
}
function PriorityTab({E,rinfo,store,ai,brief,runBrief,cancelBrief,cands,ui,onAnalyze}){
  const fp=E.snap+'|'+POLICY_V;const stored0=store.profile.briefings[fp];
  // Nhận định lập theo cách so cũ (phí tuyệt đối) không hiện như kết quả hiện hành; không tự gọi lại Claude.
  const legacy=!!(stored0&&stored0.logic!==LOGIC_V);const stored=legacy?null:stored0;
  const shown0=brief.status==='done'||brief.status==='error'?(brief.res||stored):stored;const shown=shown0&&shown0.logic===LOGIC_V?shown0:null;
  const R=shown&&shown.result;
  const candBy=new Map(cands.map(c=>[c.company_id,c]));
  // Công ty Claude đã chọn nhưng nay rơi khỏi danh sách sơ bộ (ví dụ vì đã có việc mở) vẫn giữ thẻ, số lấy từ dữ liệu đang mở.
  if(R&&Array.isArray(R.cards)&&R.cards.some(x=>!candBy.has(String(x.company_id)))){for(const r of E.priorities(store.profile,{},99))if(!candBy.has(r.company_id))candBy.set(r.company_id,r);}
  const staleLedger=shown&&shown.ledger_version!==store.profile.ledger_version;
  // Thẻ hiển thị: theo thứ tự Claude chọn khi đã có nhận định; nếu chưa có thì hiện 5 ứng viên đầu của code (chỉ tín hiệu dữ liệu).
  const cards0=R&&Array.isArray(R.cards)&&R.cards.length
    ?[...R.cards].filter(x=>candBy.has(String(x.company_id))).sort((x,y)=>(x.priority||9)-(y.priority||9)).map((a,i)=>({pos:i+1,card:candBy.get(String(a.company_id)),a}))
    :cands.slice(0,5).map((c,i)=>({pos:i+1,card:c,a:null}));
  const cards=cards0;
  // Lý do và đề xuất tính bằng code cho từng thẻ (phân rã chênh với cả cụm, đơn vị tham khảo), không gọi AI.
  const packKey=E.snap+'|'+cards.map(x=>x.card.company_id).join(',');
  const packs=useMemo(()=>{E_SCALE=E.M.scale;const m=new Map();try{for(const p of E.briefPack(cards.map(x=>x.card))){const id=p.r.company_id;const hasP=(p.dp._comps||[]).some(x=>x.gap<0);
      m.set(id,{...p,chPos:posChart(E,id),gapDim:hasP?'product':'channel',chGap:gapChart(E.M,hasP?p.dp:p.dc,id,hasP?'product':'channel')});}}catch(e){}return m;},[packKey]);
  const sumShort=cards.reduce((a,x)=>a+Math.max(0,x.card.short||0),0);const lowest=cards.reduce((m,x)=>!m||x.card.rate<m.card.rate?x:m,null);
  const ovChart=cards.length?{kind:'bars',title:'Danh sách ưu tiên · % đạt kế hoạch tháng',note:'Dòng phụ là số tiền còn thiếu để đạt 100% kế hoạch. Bấm tên để mở trang công ty.',goal:PLAN_FULL,
    rows:cards.map(({card})=>({key:card.company_id,label:shortCo(card.company),sub2:card.cluster,v:card.rate,text:fmtP(card.rate),sub:'thiếu '+moneyShort(card.short),lvl:lvlOf(card.rate),onClick:()=>{location.hash='#cong-ty-'+card.company_id;},aria:card.company+' đạt '+fmtP(card.rate)+' kế hoạch tháng, còn thiếu '+fmtM(card.short)}))}:null;
  return html`<div>
    <div class="asst-sec">
      <h3>Việc cần anh xem · ${periodLabel(E.M.period)}</h3>
      ${brief.status==='running'?html`<div class="blk ai"><${Thinking} label="Đang đối chiếu dữ liệu…" />
          <button type="button" class="btn kv" onClick=${cancelBrief}>Hủy</button>
          ${brief.steps&&brief.steps.length?html`<${TechDetails}><ol class="steps">${brief.steps.map((x,i)=>html`<li key=${i}>${x.name}</li>`)}</ol><//>`:null}</div>`
       :html`<div style=${{display:'flex',gap:'8px',flexWrap:'wrap',alignItems:'center'}}>
          <button type="button" class=${shown?'btn kv':'btn kvp'} onClick=${()=>runBrief(false)} disabled=${ai.sample===false}>${shown?'Phân tích lại':'Tạo briefing bằng Claude'}</button>
          ${staleLedger?html`<span class="tag stale">Sổ việc đã đổi, nên phân tích lại</span>`:null}
        </div>`}
      ${brief.status==='error'&&brief.err?html`<p class="errbox" role="alert">${errCopy(brief.err)} ${PERMANENT.has(brief.err.code)?null:html`<button type="button" class="btn kv sm" onClick=${()=>runBrief(false)}>Thử lại</button>`}</p>`:null}
      ${ai.locked?html`<${LockNote} what="Nhận định của trợ lý AI cho danh sách ưu tiên" style=${{marginTop:'10px'}} />`:ai.sample===false?html`<${AiGateNote} cls="warnbox" />`:null}
      ${legacy&&!shown&&brief.status!=='running'?html`<p class="warnbox" style=${{marginTop:'8px'}}>Nhận định AI lần trước (${stored0.at}) lập theo cách so cũ: phí tuyệt đối với bình quân cụm. Trang đã chuyển sang so % đạt kế hoạch của từng công ty, nên nhận định cũ được ẩn. Bấm "Tạo briefing bằng Claude" khi anh muốn Claude đọc lại theo cách so mới.</p>`:null}
      ${!shown&&brief.status!=='running'&&!ai.locked?html`<p class="lede" style=${{marginTop:'8px'}}>Chưa có nhận định AI. Các thẻ dưới đây chỉ có số liệu. ${ai.perm!=='granted'?'Lần đầu bấm, claude.ai hỏi anh cho phép trang dùng Claude; mỗi lần gọi tính vào hạn mức của người đang mở trang.':''}</p>`:null}
      ${cards.length?html`<${FigTiles} items=${[{v:String(cards.length),label:'công ty cần xem trước'},{v:moneyShort(sumShort),cls:'bad',label:'còn thiếu, cộng cả danh sách'},lowest?{v:fmtP(lowest.card.rate),cls:lvlOf(lowest.card.rate)||'',label:'thấp nhất: '+shortCo(lowest.card.company)}:null]} />
        <${ChatChart} ch=${ovChart} E=${E} ui=${ui} />`:null}
      ${R&&R.overview?html`<div class="blk ai"><div class="bh"><span class="tag ai">Nhận định AI</span><small>${shown.at}</small></div><p>${inline(R.overview,E,ui)}</p><${ChkNote} o=${R} /></div>`:null}
      ${shown&&shown.errs&&shown.errs.length?html`<p class="warnbox">Chưa đối soát xong nội dung: còn ${shown.errs.length} điểm chưa đạt kiểm tra sau khi tự sửa; các câu đó được đánh dấu.</p>`:null}
      ${shown&&rinfo&&rinfo.status==='foreign'?html`<p class="warnbox">Dữ liệu đã cũ: căn cứ đã lưu thuộc snapshot ${rinfo.bundleSnap}, khác dữ liệu đang mở. Briefing này chỉ còn giá trị lịch sử.</p>`:null}
      ${shown&&rinfo&&rinfo.unresolved&&rinfo.unresolved.length?html`<p class="warnbox">Chưa khôi phục được căn cứ cho ${rinfo.unresolved.length} mã. Các câu gắn mã đó chưa xác minh, được đánh dấu, và không đưa vào việc theo dõi.</p>`:null}
    </div>
    ${cards.map(({pos,card,a})=>{const pk=packs.get(card.company_id)||{};const dpN=(pk.dp&&pk.dp._comps||[]).filter(x=>x.gap<0).slice(0,2);const dcN=(pk.dc&&pk.dc._comps||[]).filter(x=>x.gap<0).slice(0,1);
      const cell=(pk.cells||[])[0];const ex=pk.refs&&pk.refs.examples?pk.refs.examples.filter(x=>x.company_id!==card.company_id).slice(0,2):[];
      return html`<article class="pcard" key=${card.company_id} aria-labelledby=${'pc-'+card.company_id}>
        <div class="ph"><div style=${{display:'flex',gap:'10px'}}><span class="rk">${pos}</span><div><h4 id=${'pc-'+card.company_id}>${card.company}</h4><div class="sub">${card.cluster}${card.open?' · '+card.open+' việc đang theo dõi':''}${card.overdue?' · '+card.overdue+' quá hạn':''}</div></div></div>
          <${LvlPill} l=${card.lvl} /></div>
        ${a&&a.headline?html`<p class="concl">${inline(a.headline,E,ui)}</p><${ChkNote} o=${a} />`:null}
        <div class="pc-sec s1"><h5><span class="no">1</span>Hiện trạng <span class="tag data">Số liệu</span></h5>
          <${FigTiles} items=${[
            {v:fmtP(card.rate),cls:card.lvl,label:'đạt kế hoạch tháng',calc:moneyShort(card.value)+' ÷ '+moneyShort(card.plan),onClick:()=>ui.openEv([card.refs.rate,card.refs.value,card.refs.plan],'Cách tính · '+card.company)},
            card.gapPts!=null?{v:signedPts(card.gapPts),u:'điểm %',cls:card.gapPts<0?'bad':'ok',label:'so với cả '+card.cluster+' ('+fmtP(card.crate)+')',calc:'≈ '+moneyShort(Math.abs(card.gapPts)*card.plan/100)+' theo KH công ty',onClick:()=>ui.openEv([card.refs.gap,card.refs.crate],'Cách tính · '+card.company)}:null,
            {v:moneyShort(card.short),label:'còn thiếu để đạt 100%',calc:moneyShort(card.plan)+' − '+moneyShort(card.value),onClick:()=>ui.openEv([card.refs.value,card.refs.plan],'Cách tính · '+card.company)}]} />
          <${ChatChart} ch=${pk.chPos} E=${E} ui=${ui} />
          <ul class="evl">
            ${a&&Array.isArray(a.evidence)?a.evidence.map((e,j)=>html`<li key=${j}>${inline(e.text,E,ui)} ${e.ref?html`<${RefChip} id=${e.ref} E=${E} ui=${ui} />`:null}<${ChkNote} o=${e} /></li>`):null}
          </ul></div>
        <div class="pc-sec"><h5><span class="no">2</span>Lý do</h5>
          <${ChatChart} ch=${pk.chGap} E=${E} ui=${ui} />
          ${(pk.chGap&&pk.gapDim==='product'?dcN.length:dpN.length||dcN.length)?html`<ul>
            ${(pk.chGap&&pk.gapDim==='product'?[]:dpN).map((x,i)=>html`<li key=${'p'+i}>Nhóm <b>${x.label}</b> góp ${nf(1,1).format(x.cop)} điểm % kế hoạch, cả cụm ${nf(1,1).format(x.basep)} điểm %: hụt <b>${pts(x.gap)}</b>, ≈ ${fmtM(Math.abs(x.money))}${i===0&&pk.dp.refs?html` <${RefChip} id=${pk.dp.refs.table} E=${E} ui=${ui} />`:null}</li>`)}
            ${dcN.map((x,i)=>html`<li key=${'c'+i}>Kênh <b>${x.label}</b> góp ${nf(1,1).format(x.cop)} điểm %, cả cụm ${nf(1,1).format(x.basep)} điểm %: hụt <b>${pts(x.gap)}</b>, ≈ ${fmtM(Math.abs(x.money))}${pk.dc.refs?html` <${RefChip} id=${pk.dc.refs.table} E=${E} ui=${ui} />`:null}</li>`)}
          </ul>`:pk.chGap?null:html`<p class="fine" style=${{marginTop:0}}>Cơ cấu nhóm và kênh không có phần nào hụt so với cả cụm.</p>`}
          ${a&&a.why?html`<div class="blk ai" style=${{margin:'8px 0 0'}}><div class="bh"><span class="tag ai">Nhận định AI</span>${staleLedger?html`<span class="tag stale">cần làm mới</span>`:null}${cardRefs(a).some(id=>!E.L.has(id))?html`<span class="tag err">Có câu chưa xác minh</span>`:null}</div><p style=${{margin:0}}>${inline(a.why,E,ui)}</p></div>`:null}
          <p class="fine">Chưa tách được do khai thác mới hay tái tục, do nguồn khách hay do đơn lớn kỳ trước: chưa có dữ liệu. <button type="button" class="linkish" onClick=${()=>openData('renewal')}>Xem dữ liệu cần nạp</button></p></div>
        <div class="pc-sec"><h5><span class="no">3</span>Đề xuất</h5>
          <${PlanBridge} value=${card.value} plan=${card.plan} add=${cell?Math.abs(cell.money):0} addLabel=${cell?cell.label:''} />
          <ul>
            ${cell?html`<li>Làm việc với công ty về <b>${cell.label}</b>: để bằng mức của cả cụm ở phần này cần thêm ≈ <b>${fmtM(Math.abs(cell.money))}</b>.</li>`:null}
            ${ex.length?html`<li>Tham khảo ${ex.map((x,i)=>html`${i?', ':''}<b>${x.company}</b> (${x.cluster}, riêng phần này bằng ${x.points_of_plan} kế hoạch tháng của họ)`)} <${RefChip} id=${pk.refs.ref} E=${E} ui=${ui} /></li>`:null}
            <li>Ghi mục tiêu bù ${fmtM(card.short)} vào sổ việc, hẹn kiểm tra lại ở kỳ dữ liệu sau.</li>
          </ul>
          ${a&&Array.isArray(a.steps)&&a.steps.length?html`<div class="blk ai" style=${{margin:'8px 0 0'}}><div class="bh"><span class="tag ai">Bước làm do AI đề xuất</span></div><ol>${a.steps.map((v,i)=>html`<li key=${i}>${inline(v,E,ui)}</li>`)}</ol>
            ${Array.isArray(a.references)&&a.references.length?html`<h4>Đơn vị tham khảo</h4><ul>${a.references.map((x,i)=>{const pc=E.M.coById.get(String(x.company_id));return html`<li key=${i}><b>${pc?pc.name:'Mã '+x.company_id}</b>: ${inline(x.why,E,ui)} ${x.ref?html`<${RefChip} id=${x.ref} E=${E} ui=${ui} />`:null}<${ChkNote} o=${x} /></li>`;})}</ul>`:null}
            ${Array.isArray(a.verify)&&a.verify.length?html`<h4>Điều cần xác minh</h4><ul>${a.verify.map((v,i)=>html`<li key=${i}>${inline(v,E,ui)}</li>`)}</ul>`:null}
            ${Array.isArray(a.ask_bic)&&a.ask_bic.length?html`<h4>Cần BIC cung cấp</h4><ul>${a.ask_bic.map((v,i)=>html`<li key=${i}>${humanize(v)}</li>`)}</ul>`:null}
            ${a.merged_with?html`<p class="fine">Gộp với: ${humanize(a.merged_with)}</p>`:null}</div>`:html`<p class="fine">Gợi ý trên do code tính từ số liệu. Bấm "Lập phương án" để Claude soạn bước làm cụ thể.</p>`}</div>
        <div class="acts">
          <button type="button" class="btn kvp" onClick=${()=>onAnalyze(card.company_id,{product:'',channel:''})}>Lập phương án</button>
          <button type="button" class="btn kv" onClick=${()=>ui.openForm(draftFromCard(E,card,a&&!cardRefs(a).some(id=>!E.L.has(id))?a:null))}>Tạo việc theo dõi</button>
          <button type="button" class="btn kv" onClick=${()=>{const r=E.tools.comparePeers({company_id:card.company_id,scope:'cluster'});ui.openEv([r.ref],'So sánh đơn vị · '+card.cluster);}}>So sánh đơn vị</button>
          <button type="button" class="btn kv" onClick=${()=>ui.openEv([card.refs.value,card.refs.plan,card.refs.rate,card.refs.crate,card.refs.gap].concat(pk.dp&&pk.dp.refs?[pk.dp.refs.table]:[]).concat(a&&a._chk?a._chk.refs:[]),'Căn cứ · '+card.company)}>Xem căn cứ</button>
        </div>
        <${TechDetails}><ul>
          <li>Thứ tự sơ bộ của code: #${card.rank}/${cands.length} · điểm ${nf(2,2).format(card.score)} <${RefChip} id=${card.refs.score} E=${E} ui=${ui} /></li>
          <li>Độ phủ dữ liệu: ${card.n}/${card.clAll} công ty trong ${card.cluster} có dữ liệu · ${card.rows} dòng tổng hợp · ${card.srcRows.toLocaleString('vi-VN')} dòng nguồn. Đây là độ phủ, không phải xác suất đúng.</li>
          ${card.adj?html`<li>Điều chỉnh theo việc tồn: ${card.adj}</li>`:null}
          <li>Mã bằng chứng: ${[card.refs.value,card.refs.plan,card.refs.rate,card.refs.crate,card.refs.gap].concat(a&&a._chk?a._chk.refs:[]).join(', ')}</li>
        </ul><//>
      </article>`;})}
    <${TechDetails} label="Chi tiết kỹ thuật của briefing"><ul>
      <li>Code lập ${cands.length} ứng viên trong các công ty chưa đạt kế hoạch tháng, theo số tiền còn thiếu (45%), phần % còn thiếu (35%), độ phủ dữ liệu (20%) và việc tồn. Trọng số do demo tự đặt. Claude đọc phân rã nhóm, kênh, giao cắt nhóm × kênh và đơn vị tham khảo rồi chọn, gộp, sắp lại.</li>
      <li>Ứng viên của code: ${cands.map(c=>'#'+c.rank+' '+c.company).join(', ')}</li>
      ${R&&Array.isArray(R.dropped)&&R.dropped.length?html`<li>Claude không chọn: ${R.dropped.map(d=>{const pc=E.M.coById.get(String(d.company_id));return (pc?pc.name:d.company_id)+' ('+d.reason+')';}).join('; ')}</li>`:null}
      ${rinfo?html`<li>Căn cứ: ${rinfo.status==='ok'?'đã nạp đủ':rinfo.status==='foreign'?'thuộc dữ liệu khác':'thiếu '+rinfo.unresolved.length+' mã ('+rinfo.unresolved.join(', ')+')'}${rinfo.migrated?' · tái dựng từ dữ liệu đang mở cho briefing lưu trước bản sửa (khớp theo mã)':''}${rinfo.restored?' · nạp '+(rinfo.restored.ok+rinfo.restored.same)+' bản ghi từ gói đã lưu':''}</li>`:null}
      ${shown?html`<li>Nhận định AI lúc ${shown.at}${shown.auto?' (tự chạy khi mở dữ liệu mới)':''}${shown.repaired?' · đã tự sửa 1 lượt theo kiểm tra bằng chứng':''}${shown.steps?' · '+shown.steps+' lần gọi công cụ':''}</li>`:null}
      ${shown&&shown.errs&&shown.errs.length?html`<li>Lỗi kiểm tra còn lại: ${shown.errs.join('; ')}</li>`:null}
      <li>Snapshot ${E.snap} · chính sách ${POLICY_V}</li>
    </ul><//>
  </div>`;
}

/* ---------------- Tab: Phân tích công ty ---------------- */
function InvTab({E,inv,startInv,cancelInv,ui,ctx,store}){
  const [pick,setPick]=useState(ctx.companyId||(E.M.companies.find(c=>c.name==='BIC Hồng Hà')||E.M.companies[0]).id);const [q,setQ]=useState('');
  useEffect(()=>{if(ctx.companyId)setPick(ctx.companyId);},[ctx.companyId]);
  const cid=inv?inv.companyId:null;const flt=inv?inv.flt:{product:'',channel:''};
  const code=useMemo(()=>{if(!cid)return null;try{return {s:E.tools.getCompanySnapshot({company_id:cid,...flt}),d:E.tools.decomposeGap({company_id:cid,...flt,baseline:'cluster',dimension:'product'}),dc:E.tools.decomposeGap({company_id:cid,...flt,baseline:'cluster',dimension:'channel'})};}catch(e){return {err:e.message};}},[E,cid,flt.product,flt.channel]);
  const viz=useMemo(()=>{if(!code||!code.s||!code.s.baselines||!cid)return null;const s=code.s;const bc=s.baselines.cluster;
    const tile=(id,label)=>{if(!id||!E.L.has(id))return null;const v=figView(E.L.get(id),label);return {...v,onClick:()=>ui.openEv([id],'Cách tính')};};
    return {tiles:[tile(s.refs.value,'Phí tạm tính'),tile(s.refs.plan,'Kế hoạch tháng'),tile(s.refs.rate,s.rate_kind),bc?tile(bc.gap_ref,'Chênh với cả '+clusterLabel(E.M.coById.get(cid).cl)):null],
      pos:!flt.product&&!flt.channel?posChart(E,cid):null,gp:gapChart(E.M,code.d,cid,'product'),gc:gapChart(E.M,code.dc,cid,'channel')};},[code,cid]);
  const r=inv&&inv.res&&inv.res.result;
  const ctxDiff=inv&&ctx.companyId===inv.companyId&&((ctx.flt.product||'')!==(flt.product||'')||(ctx.flt.channel||'')!==(flt.channel||''));
  const ledgerStale=inv&&inv.res&&inv.ledgerVersion!==store.profile.ledger_version;
  return html`<div>
    <div class="asst-sec">
      <h3>Phân tích công ty</h3>
      <div class="grid2">
        <div class="fld"><label for="inv-co">Công ty</label><select id="inv-co" value=${pick} onChange=${e=>setPick(e.target.value)}>${E.M.clusterIds.map(cl=>html`<optgroup key=${cl} label=${clusterLabel(cl)}>${E.M.companies.filter(c=>c.cl===cl).map(c=>html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</optgroup>`)}</select></div>
        <div class="fld"><label for="inv-q">Câu hỏi thêm (tùy chọn)</label><input id="inv-q" value=${q} onInput=${e=>setQ(e.target.value)} placeholder="Ví dụ: tập trung vào kênh" /></div>
      </div>
      <button type="button" class="btn kvp" disabled=${inv&&inv.status==='running'} onClick=${()=>startInv(pick,ctx.companyId===pick?{product:ctx.flt.product||'',channel:ctx.flt.channel||''}:{product:'',channel:''},q,false)}>Phân tích ${E.M.coById.get(pick).name}</button>
      <${TechDetails}><p class="fine">Một phiên phân tích gồm tối đa 4 lượt Claude (3 vòng gọi công cụ, 1 lượt kết luận) và 1 lượt tự sửa nếu kiểm tra bằng chứng báo lỗi.</p><//>
    </div>
    ${inv?html`<div class="asst-sec">
      <div style=${{display:'flex',flexWrap:'wrap',gap:'8px',alignItems:'center'}}>
        <h3 style=${{margin:0}}>${E.M.coById.get(cid).name}</h3><span class="tag data">${E.scopeLabel(flt)}</span>
        ${ctxDiff?html`<span class="tag stale">Anh đang xem phạm vi khác; kết quả theo phạm vi cũ</span>`:null}
        ${ledgerStale?html`<span class="tag stale">Sổ việc đã đổi sau lần phân tích này</span>`:null}
      </div>
      ${code&&code.s&&code.s.baselines?html`<div class="blk data"><div class="bh"><span class="tag data">Số căn cứ</span><small>${periodLabel(E.M.period)} · phí tạm tính</small></div>
        ${viz?html`<${FigTiles} items=${viz.tiles} cols=${2} />
          <${ChatChart} ch=${viz.pos} E=${E} ui=${ui} /><${ChatChart} ch=${viz.gp} E=${E} ui=${ui} /><${ChatChart} ch=${viz.gc} E=${E} ui=${ui} />`:null}
        <${TechDetails} label="Bảng số và các mốc so sánh">
        <dl><dt>Phí tạm tính</dt><dd>${code.s.value} <${RefChip} id=${code.s.refs.value} E=${E} ui=${ui} /></dd>
        <dt>Kế hoạch tháng</dt><dd>${code.s.plan_month} <${RefChip} id=${code.s.refs.plan} E=${E} ui=${ui} /></dd>
        <dt>${code.s.rate_kind}</dt><dd><b>${code.s.rate}</b> <${RefChip} id=${code.s.refs.rate} E=${E} ui=${ui} /></dd>
        ${['cluster','cluster_median','others'].filter(k=>code.s.baselines[k]).map(k=>{const b=code.s.baselines[k];return html`<dt key=${k+'a'}>${b.label}</dt><dd key=${k+'b'}>${b.rate} · chênh ${b.gap_points} (quy ra ${b.gap_money_equiv}) <${RefChip} id=${b.gap_ref} E=${E} ui=${ui} /></dd>`;})}</dl>
        ${code.d._comps?html`<h4>Phân rã chênh với cả cụm theo nhóm sản phẩm</h4>
        <div class="tw"><table class="kv-table"><thead><tr><th>Nhóm</th><th class="n">Công ty ÷ KH</th><th class="n">Cả cụm ÷ KH</th><th class="n">Chênh (điểm %)</th><th class="n">Quy ra tiền</th></tr></thead>
          <tbody>${code.d._comps.map(x=>html`<tr key=${x.k}><td>${x.label}${x.missing||x.co_missing?html`<br/><small>thiếu dòng, tính 0</small>`:null}</td><td class="n">${fmtP(x.cop)}</td><td class="n">${fmtP(x.basep)}</td><td class="n">${pts(x.gap).replace(' điểm %','')}</td><td class="n">${signed(x.money,moneyShort)}</td></tr>`)}
          <tr class="tot"><td>Tổng</td><td class="n">${fmtP(code.d._p)}</td><td class="n">${fmtP(code.d._Bp)}</td><td class="n">${pts(code.d._gap).replace(' điểm %','')}</td><td class="n">${signed(code.d._gap*code.d._t/100,moneyShort)}</td></tr></tbody></table></div>
        <p class="fine">Mỗi phần = phí phần đó ÷ kế hoạch tháng. Quy ra tiền = chênh × kế hoạch của công ty: số tiền cần thêm để bằng tỷ lệ của cả cụm.</p>`:null}
        <//>
        <p class="fine">${code.d.reconciles?'Các phần cộng khớp chênh tổng.':'Các phần KHÔNG cộng khớp, cần kiểm tra.'} Xem thêm: ${code.dc.refs?html`<${RefChip} id=${code.dc.refs.table} E=${E} ui=${ui} />`:null} ${code.s.refs.by_product_channel?html`<${RefChip} id=${code.s.refs.by_product_channel} E=${E} ui=${ui} />`:null}</p>
        ${code.d.median_note?html`<p style=${{fontSize:'14px',margin:0}}>${code.d.median_note}</p>`:null}</div>`:code&&code.s&&code.s.status?html`<p class="warnbox">${code.s.status}</p>`:null}
      ${inv.status==='running'?html`<div class="blk ai"><${Thinking} label="Đang đối chiếu dữ liệu…" />
        <button type="button" class="btn kv" onClick=${cancelInv}>Hủy</button>
        <${TechDetails}><ol class="steps">${inv.steps.length?inv.steps.map((s,i)=>html`<li key=${i}>Vòng ${s.round}: ${s.name}${s.input&&Object.keys(s.input).length?' ('+Object.entries(s.input).map(([k,v])=>k+'='+v).join(', ')+')':''}</li>`):html`<li>Claude đang đọc số liệu tính sẵn</li>`}</ol><//></div>`:null}
      ${inv.status==='error'&&inv.err&&inv.err.code==='locked'?html`<${LockNote} what=${'Phần trợ lý AI đọc số, nêu giả thuyết và phương án cho '+E.M.coById.get(cid).name} style=${{marginTop:'12px'}} />`:inv.status==='error'?html`<p class="errbox" role="alert">${errCopy(inv.err)} ${PERMANENT.has(inv.err&&inv.err.code)?null:html`<button type="button" class="btn kv sm" onClick=${()=>startInv(cid,flt,inv.question,true)}>Thử lại</button>`}</p>`:null}
      ${r?html`<div class="blk ai"><div class="bh"><span class="tag ai">Nhận định AI</span><small>${inv.res.at}</small>
          <button type="button" class="btn kv sm co-ai" onClick=${()=>startInv(cid,flt,inv.question,true)}>Phân tích lại</button></div>
        ${inv.res.errs&&inv.res.errs.length?html`<p class="warnbox">Còn ${inv.res.errs.length} điểm chưa đạt kiểm tra; các câu đó được đánh dấu.</p>`:null}
        ${r.headline?html`<p><b>${inline(r.headline,E,ui)}</b> <${Refs} ids=${r.headline_refs} E=${E} ui=${ui} /></p>`:null}
        ${r.baseline_used?html`<p><small>Mốc đang dùng: ${r.baseline_used}</small></p>`:null}
        ${(r.observations||[]).length?html`<h4>Quan sát</h4><ul>${r.observations.map((x,i)=>html`<li key=${i}>${inline(x.text,E,ui)} <${Refs} ids=${x.refs} E=${E} ui=${ui} /><${ChkNote} o=${x} /></li>`)}</ul>`:null}
        ${(r.hypotheses||[]).length?html`<h4>Giả thuyết (chưa kiểm chứng)</h4><ul>${r.hypotheses.map((x,i)=>html`<li key=${i}>${inline(x.text,E,ui)} <${Refs} ids=${x.refs} E=${E} ui=${ui} />${x.verify?html`<br/><small>Xác minh: ${humanize(x.verify)}</small>`:null}<${ChkNote} o=${x} /></li>`)}</ul>`:null}
        ${(r.peers||[]).length?html`<h4>Đơn vị tham khảo</h4><ul>${r.peers.map((x,i)=>{const pc=E.M.coById.get(String(x.company_id));return html`<li key=${i}><b>${pc?pc.name:'Mã '+x.company_id+' (không có trong danh sách)'}</b>${x.product?' · '+E.prodName(x.product):''}${x.channel?' · '+x.channel:''}: ${inline(x.why,E,ui)} <${Refs} ids=${x.refs} E=${E} ui=${ui} /><${ChkNote} o=${x} /></li>`;})}</ul>
          <p style=${{fontSize:'14px'}}>Chỉ là quy mô phí cao hơn. Chưa có bồi thường, chi phí, nhóm khách nên chưa kết luận hiệu quả. Cần hỏi: địa bàn, nguồn khách, nhân lực, chi phí, chính sách.</p>`:null}
        ${(r.verify||[]).length?html`<h4>Việc cần xác minh</h4><ul>${r.verify.map((x,i)=>html`<li key=${i}>${humanize(x)}</li>`)}</ul>`:null}
        ${(r.data_gaps||[]).length?html`<h4>Dữ liệu còn thiếu</h4><ul>${r.data_gaps.map((x,i)=>html`<li key=${i}>${humanize(x)}</li>`)}</ul>`:null}
        <${TechDetails}><ul>
          <li>Phân tích lúc ${inv.res.at}${inv.fromCache?' (lấy lại từ bộ nhớ đệm)':''}${inv.res.repaired?' · đã tự sửa 1 lượt theo kiểm tra bằng chứng':''}</li>
          <li>Bước Claude đã chạy: ${inv.steps&&inv.steps.length?inv.steps.map(x=>'vòng '+x.round+' '+x.name).join('; '):'không gọi thêm công cụ (dữ liệu tính sẵn đã đủ)'}</li>
          <li>Kiểm tra bằng chứng: ${inv.res.errs&&inv.res.errs.length?inv.res.errs.join('; '):'mọi số, tên công ty và căn cứ khớp sổ bằng chứng'}</li>
          <li>Snapshot ${E.snap} · chính sách ${POLICY_V}</li></ul><//>
      </div>
      ${(r.options||[]).length?html`<h3 style=${{marginTop:'14px'}}>Phương án</h3>${[...r.options].sort((a,b)=>(a.priority||9)-(b.priority||9)).map((o,i)=>html`<div class="pcard" key=${i}>
          <div class="ph"><div style=${{display:'flex',gap:'10px'}}><span class="rk">${o.priority||i+1}</span><h4>${humanize(o.title)}</h4></div><span class="tag ai">Nhận định AI</span></div>
          <p style=${{marginTop:'8px'}}>${inline(o.rationale,E,ui)} <${Refs} ids=${o.refs} E=${E} ui=${ui} /></p><${ChkNote} o=${o} />
          <dl class="blk data" style=${{display:'grid',gridTemplateColumns:'auto 1fr',gap:'4px 10px'}}>
            ${o.conditions?html`<dt>Điều kiện</dt><dd style=${{textAlign:'left',fontWeight:400}}>${humanize(o.conditions)}</dd>`:null}
            ${o.assumptions?html`<dt>Giả định</dt><dd style=${{textAlign:'left',fontWeight:400}}>${humanize(o.assumptions)}</dd>`:null}
            ${o.owner_suggested?html`<dt>Người phụ trách đề xuất</dt><dd style=${{textAlign:'left',fontWeight:400}}>${o.owner_suggested}</dd>`:null}
            ${o.measure?html`<dt>Cách đo</dt><dd style=${{textAlign:'left',fontWeight:400}}>${humanize(o.measure)}</dd>`:null}
          </dl>
          ${(o.actions||[]).length?html`<h4>Bước làm</h4><ol>${o.actions.map((a,j)=>html`<li key=${j}>${inline(a,E,ui)}</li>`)}</ol>`:null}
          ${(o.ask_bic||[]).length?html`<h4>Cần BIC cung cấp</h4><ul>${o.ask_bic.map((a,j)=>html`<li key=${j}>${humanize(a)}</li>`)}</ul>`:null}
          <div class="acts"><button type="button" class="btn kvp" onClick=${()=>ui.openForm(draftFromOption(E,inv,o,i))}>Tạo việc theo dõi</button>
            <button type="button" class="btn kv" onClick=${()=>ui.openEv(o.refs||[],'Căn cứ · '+o.title)}>Xem căn cứ</button></div>
        </div>`)}`:null}`:null}
    </div>`:html`<p class="lede">Chọn công ty rồi bấm Phân tích, hoặc bấm "Phân tích công ty này" ở trang chi tiết công ty.</p>`}
  </div>`;
}

/* ---------------- Tab: Hỏi trợ lý ---------------- */
function ctxText(E,ctx,profile){
  const f={product:ctx.flt.product||'',channel:ctx.flt.channel||''};
  const parts=['PHẠM VI ANH ĐANG XEM: '+ctx.label+'.'];
  const sum=E.scopeSummary(f);parts.push('Tổng phí phạm vi '+E.scopeLabel(f)+': '+sum.total+' ['+sum.ref+'], '+sum.rate+' kế hoạch tháng '+sum.plan+' ['+sum.rate_ref+']. Tỷ lệ so với kế hoạch theo cụm: '+sum.clusters.map(c=>c.cluster+' '+c.rate).join('; ')+' ['+sum.cluster_ref+'].');
  if(ctx.companyId){const s=E.tools.getCompanySnapshot({company_id:ctx.companyId,...f});parts.push('Công ty đang xem: '+JSON.stringify(stripPriv(s)));}
  const pr=E.priorities(profile,{});parts.push('Ưu tiên do code xếp (công ty chưa đạt kế hoạch): '+pr.map(r=>'#'+r.rank+' '+r.company+' đạt '+fmtP(r.rate)+' kế hoạch ['+r.refs.rate+'], chênh với cả cụm '+pts(r.gapPts)+' ['+r.refs.gap+']').join('; ')+'.');
  parts.push('Chưa có dữ liệu thật về khai thác mới/tái tục theo hợp đồng, nguồn khách hàng, bồi thường đã đối soát, doanh thu các kỳ trước. Phân tích đơn lớn và truy vết nguồn khách đã đưa ra khỏi phạm vi: không trả lời theo hướng đó.');
  try{const sg=E.opsSignals&&E.opsSignals(ctx);if(sg)parts.push(sg);}catch(e){}
  const open=(profile.actions||[]).filter(a=>a.status!=='Hoàn tất');parts.push('Sổ việc: '+open.length+' việc đang mở'+(open.length?' (gọi getOpenActions để xem chi tiết)':'')+'.');
  return parts.join('\n');
}
/* ---------------- Tab: Hỏi đáp (bản 16) ----------------
   Claude trả về một đối tượng JSON nhỏ: kết luận, mã bằng chứng của các số chính, loại biểu đồ, vài ý ngắn, câu hỏi tiếp.
   Trang tự hiển thị giá trị từ sổ bằng chứng và tự vẽ biểu đồ từ dữ liệu, nên AI không gõ số vào thẻ số hay biểu đồ. */
const QUICK=[
  {t:'Xếp hạng trong cụm',d:'Các đơn vị trong cụm theo % so với kế hoạch',q:'Trong cụm của {co}, các đơn vị xếp theo % so với kế hoạch thế nào?'},
  {t:'{coS} hụt ở phần nào?',d:'Phân rã chênh với cả cụm theo nhóm sản phẩm',q:'{co} đang hụt so với cả cụm ở phần nào nhiều nhất, và nên tham khảo đơn vị nào?'},
  {t:'Cụm nào cần xem trước?',d:'Xếp hạng 10 cụm theo % đạt kế hoạch',q:'Cụm nào đang thấp nhất theo % đạt kế hoạch tháng và công ty nào kéo cụm đó xuống?'},
  {t:'Soạn nội dung làm việc với {coS}',d:'Bản nháp: mục đích, số căn cứ, câu hỏi, mốc theo dõi',q:'Soạn bản nháp nội dung buổi làm việc của anh Tuấn với Giám đốc {co}: mục đích, số liệu căn cứ, câu hỏi cần hỏi, việc đề nghị công ty chuẩn bị, mốc theo dõi.'}
];
const CHART_NAMES={cluster_rank:1,company_rank:1,gap:1,product_mix:1,channel_mix:1,weekly:1};
function parseChatJson(text){
  let t=String(text||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');
  const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<=a)return null;
  try{const o=JSON.parse(t.slice(a,b+1));return o&&typeof o==='object'&&!Array.isArray(o)&&(o.headline||o.draft||o.points)?o:null;}catch(e){return null;}
}
function liveHeadline(stream){const m=/"headline"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(String(stream||''));if(!m)return '';try{return JSON.parse('"'+m[1].replace(/\\$/,'')+'"');}catch(e){return m[1];}}
function normCard(E,o){
  const s=x=>typeof x==='string'?x.trim():'';const arr=x=>Array.isArray(x)?x:[];
  const c={kind:['draft','clarify'].includes(o.kind)?o.kind:'answer',headline:s(o.headline),tone:['good','warn','bad'].includes(o.tone)?o.tone:'neutral',
    figures:arr(o.figures).map(f=>({ref:s(f&&f.ref).replace(/[\[\]]/g,''),label:s(f&&f.label)})).filter(f=>E.L.has(f.ref)).slice(0,3),
    chart:o.chart&&CHART_NAMES[o.chart.type]?{type:o.chart.type,company_id:s(o.chart.company_id),cluster:s(o.chart.cluster),dimension:o.chart.dimension==='channel'?'channel':'product',highlight:arr(o.chart.highlight).map(String)}:null,
    points:arr(o.points).map(s).filter(Boolean).slice(0,4),missing:s(o.missing),draft:s(o.draft),follow:arr(o.follow).map(s).filter(x=>x&&x.length<=90).slice(0,3)};
  // kiểm tự động như các phần AI khác: mã bằng chứng, tên công ty, số
  const items=[];c.chk={};
  if(c.headline){const ob={};items.push({where:'Kết luận',text:c.headline,refs:[],obj:ob,checkNums:c.kind!=='clarify'});c.chk.headline=ob;}
  c.chk.points=c.points.map((p,i)=>{const ob={};items.push({where:'Ý '+(i+1),text:p,refs:[],obj:ob});return ob;});
  if(c.draft){const ob={};items.push({where:'Bản nháp',text:c.draft,refs:[],obj:ob});c.chk.draft=ob;}
  validateItems(E,items);
  // Câu nói rõ là chưa có hoặc không kết luận được thì không tính là so sánh kỳ sai.
  for(const it of items){const k=it.obj._chk;if(k&&k.badRules&&/(chưa|không|thiếu|giả lập)/i.test(it.text))k.badRules=k.badRules.filter(x=>x!=='so sánh kỳ không có trong dữ liệu');}
  return c;
}
const cardRefsAll=c=>[...new Set([...refsInText(c.headline),...c.points.flatMap(refsInText),...c.figures.map(f=>f.ref),...refsInText(c.draft)])];
const stripRefs=t=>String(t||'').replace(/\s*\[?E-[A-Z0-9]{5}X*\]?/g,'').replace(/\*\*/g,'');
function cardText(c,keepRefs){const f=keepRefs?(x=>x):stripRefs;return [f(c.headline),...c.points.map(p=>'- '+f(p)),c.missing?'Chưa có dữ liệu: '+c.missing:'',c.draft?f(c.draft):''].filter(Boolean).join('\n');}

/* ---- dữ liệu biểu đồ: tính bằng code từ tệp đang mở ---- */
const shortCo=n=>String(n).replace(/^BIC /,'');
function chatScope(E,spec,ctx){
  const M=E.M;let co=M.coById.has(spec.company_id)?spec.company_id:'';
  let cl=M.clusterIds.find(x=>x.toLowerCase()===String(spec.cluster||'').replace(/^cụm\s*/i,'').trim().toLowerCase())||'';
  if(!co&&!cl&&ctx.companyId)co=ctx.companyId;
  if(co&&!cl)cl=M.coById.get(co).cl;
  return {co,cl};
}
function chatChart(E,spec,ctx){
  if(!spec)return null;const M=E.M;const {co,cl}=chatScope(E,spec,ctx);
  const cf={product:(ctx.flt&&ctx.flt.product)||'',channel:(ctx.flt&&ctx.flt.channel)||''};const sliced=isSliced(cf);const scp=sliced?' · '+E.scopeLabel(cf)+' · kế hoạch phân bổ mô phỏng':' · tất cả nghiệp vụ và kênh';
  const ct=companyTotals(M,cf);const hi=new Set([...(spec.highlight||[]),co].filter(Boolean));
  const openCo=id=>()=>{location.hash='#cong-ty-'+id;};
  const rateRow=c=>{const p=rateOf(M,ct,c.id);return p==null?null:{key:c.id,label:shortCo(c.name),sub:clusterLabel(c.cl),v:p,text:pct(p),lvl:lvlOf(p),hi:hi.has(c.id),onClick:openCo(c.id),aria:c.name+' đạt '+pct(p)+' kế hoạch tháng'};};
  const P=periodLabel(M.period).toLowerCase();
  try{
    if(spec.type==='cluster_rank'){
      const rows=M.clusterIds.map(id=>({id,...rateAgg(M,ct,M.companies.filter(c=>c.cl===id).map(c=>c.id))})).filter(r=>r.p!=null).sort((a,b)=>b.p-a.p)
        .map(r=>({key:r.id,label:clusterLabel(r.id),v:r.p,text:pct(r.p),lvl:lvlOf(r.p),hi:r.id===cl,aria:clusterLabel(r.id)+' đạt '+pct(r.p)+', phí '+money(r.a)+' trên kế hoạch '+money(r.b)}));
      return {kind:'bars',title:'% so với kế hoạch theo cụm'+scp,note:'Tổng phí ÷ tổng kế hoạch '+P+' của từng cụm, cùng phạm vi lọc.',rows,goal:PLAN_FULL};
    }
    if(spec.type==='company_rank'){
      if(cl){const rows=M.companies.filter(c=>c.cl===cl).map(rateRow).filter(Boolean).sort((a,b)=>b.v-a.v).map(r=>({...r,sub:''}));
        const cr=rateAgg(M,ct,M.companies.filter(c=>c.cl===cl).map(c=>c.id));
        return {kind:'bars',title:'% so với kế hoạch · '+clusterLabel(cl)+scp,note:'Mỗi công ty so với kế hoạch '+P+' của chính nó, cùng phạm vi lọc. Cả cụm '+pct(cr.p)+'.',rows,goal:PLAN_FULL};}
      const all=M.companies.map(rateRow).filter(Boolean).sort((a,b)=>b.v-a.v);
      return {kind:'bars',title:'5 công ty cao nhất và 5 thấp nhất'+scp,note:'% so với kế hoạch '+P+', toàn hệ thống, cùng phạm vi lọc.',rows:[...all.slice(0,5),{sep:true},...all.slice(-5)],goal:PLAN_FULL};
    }
    if(spec.type==='gap'&&co){
      const r=E.tools.decomposeGap({company_id:co,baseline:'cluster',dimension:spec.dimension,product:cf.product,channel:cf.channel});
      const comps=(r._comps||[]).filter(x=>Math.abs(x.gap)>=0.05).sort((a,b)=>a.gap-b.gap).slice(0,7);
      if(!comps.length)return null;
      return {kind:'div',title:shortCo(M.coById.get(co).name)+' so với cả '+clusterLabel(cl)+' · theo '+(spec.dimension==='channel'?'kênh':'nhóm sản phẩm')+scp,note:'Điểm % kế hoạch: âm là hụt so với cả cụm. Số tiền quy theo kế hoạch của công ty.',
        rows:comps.map((x,i)=>({key:i,label:x.label,v:x.gap,text:pts(x.gap),sub:'≈ '+moneyShort(Math.abs(x.money)),aria:x.label+' '+pts(x.gap)})),ref:r.refs&&r.refs.table};
    }
    if(spec.type==='product_mix'||spec.type==='channel_mix'){
      const inS=f=>matchPC(f,cf)&&(co?f.co===co:cl?M.coById.get(f.co).cl===cl:true);const byCh=spec.type==='channel_mix';
      const m=sumBy(M,inS,f=>byCh?f.ch:(f.p==='CN'&&f.sg?'CN|'+f.sg:f.p));const tot=[...m.values()].reduce((a,o)=>a+o.v,0);
      const rows=[...m.entries()].filter(([k])=>!(byCh&&HIDE_CH.has(k))).sort((a,b)=>b[1].v-a[1].v).slice(0,8).map(([k,o])=>({key:k,label:byCh?k:bigKeyLabel(M,k),v:o.v,text:moneyShort(o.v),sub:tot>0&&o.v>=0?pct(o.v/tot*100):'',aria:(byCh?k:bigKeyLabel(M,k))+' '+money(o.v)}));
      const who=co?shortCo(M.coById.get(co).name):cl?clusterLabel(cl):'Toàn hệ thống';
      return {kind:'bars',title:'Phí theo '+(byCh?'kênh':'nhóm sản phẩm')+' · '+who+(sliced?' · '+E.scopeLabel(cf):''),note:'Phí tạm tính '+P+'. Dòng phụ là tỷ trọng trong phạm vi.',rows,money:true};
    }
    if(spec.type==='weekly'){
      const inS=f=>matchPC(f,cf)&&(co?f.co===co:cl?M.coById.get(f.co).cl===cl:true);const m=sumBy(M,inS,f=>f.w);
      const who=co?shortCo(M.coById.get(co).name):cl?clusterLabel(cl):'Toàn hệ thống';
      return {kind:'cols',title:'Phí theo tuần · '+who,note:'Mỗi cột là một tuần, ghi ngày đầu tuần. Ngày theo tuần là giả lập, không dùng để kết luận xu hướng.',
        rows:M.weeks.map(w=>({key:w.week_id,label:dateVN(w.start_date),v:m.has(w.week_id)?m.get(w.week_id).v:0,text:moneyShort(m.has(w.week_id)?m.get(w.week_id).v:0),partial:w.is_partial}))};
    }
  }catch(e){}
  return null;
}
function ChatChart({ch,E,ui}){
  if(!ch)return null;
  let body;
  if(ch.kind==='cols'){
    const mx=Math.max(...ch.rows.map(r=>Math.abs(r.v)),1);
    body=html`<div class="cc-cols" role="img" aria-label=${ch.title+': '+ch.rows.map(r=>r.label+' '+r.text).join('; ')}>${ch.rows.map(r=>html`<div key=${r.key} class="cc-col"><span class="cv">${r.text}</span><span class="cb"><i class=${r.partial?'part':''} style=${{height:Math.max(2,Math.abs(r.v)/mx*100)+'%'}}></i></span><span class="cl">${r.label}</span></div>`)}</div>`;
  } else if(ch.kind==='div'){
    const mx=Math.max(...ch.rows.map(r=>Math.abs(r.v)),1);
    body=html`<ul class="cc-rows div">${ch.rows.map(r=>html`<li key=${r.key} aria-label=${r.aria}><span class="cl">${r.label}</span>
      <span class="ct"><i class="ax"></i><i class=${'cf '+(r.v<0?'neg':'pos')} style=${r.v<0?{right:'50%',width:Math.abs(r.v)/mx*50+'%'}:{left:'50%',width:r.v/mx*50+'%'}}></i></span>
      <span class="cv"><b class=${r.v<0?'num bad':'num ok'}>${r.text}</b><small>${r.sub}</small></span></li>`)}</ul>`;
  } else {
    const vals=ch.rows.filter(r=>!r.sep);const mx=Math.max(...vals.map(r=>Math.max(r.v,r.mark||0)),ch.goal||0,1);
    body=html`<ul class=${'cc-rows'+(vals.some(r=>r.sub2)?' wide':'')}>${ch.rows.map((r,i)=>r.sep?html`<li key=${'s'+i} class="sep" aria-hidden="true"></li>`:html`<li key=${r.key} class=${r.hi?'hi':''}>
      ${r.onClick?html`<button type="button" class="cl" onClick=${r.onClick} aria-label=${r.aria+'. Mở chi tiết.'}>${r.label}${r.sub2?html`<small>${r.sub2}</small>`:null}</button>`:html`<span class="cl" aria-label=${r.aria}>${r.label}${r.sub2?html`<small>${r.sub2}</small>`:null}</span>`}
      <span class="ct">${ch.goal?html`<i class="goal" style=${{left:ch.goal/mx*100+'%'}}></i>`:null}${r.mark!=null?html`<i class="mark" style=${{left:r.mark/mx*100+'%'}}></i>`:null}<i class=${'cf '+(r.lvl||(ch.money?'money':'none'))} style=${{width:Math.max(0,r.v)/mx*100+'%'}}></i></span>
      <span class="cv"><b class=${r.lvl?'num '+r.lvl:''}>${r.text}</b>${r.sub?html`<small>${r.sub}</small>`:null}</span></li>`)}</ul>`;
  }
  return html`<figure class="cchart"><figcaption><b>${ch.title}</b>${ch.goal?html`<span class="lg"><i></i>100% kế hoạch</span>`:null}</figcaption>${body}
    <p class="cnote">${ch.note}${ch.ref&&E.L.has(ch.ref)?html` <${RefChip} id=${ch.ref} E=${E} ui=${ui} />`:null}</p></figure>`;
}
function figView(e,label){
  let v,cls='',u='';
  if(e.unit==='VND')v=moneyShort(e.value);
  else if(e.unit==='%'){v=pct(e.value);if(/kế hoạch|KH/i.test((e.metric||'')+' '+(e.label||''))&&!/chênh/i.test(e.metric||''))cls=lvlOf(e.value)||'';}
  else if(e.unit==='điểm %'){v=(e.value>0?'+':e.value<0?MINUS:'')+nf(1,1).format(Math.abs(e.value));u='điểm %';cls=e.value<0?'bad':e.value>0?'ok':'';}
  else v=nf(0,2).format(e.value)+(e.unit?' '+e.unit:'');
  return {v,u,cls,label:label||evLabel(e)};
}
function ChkTag({o}){const c=o&&o._chk;if(!c)return null;const n=c.badRefs.length+c.badNums.length+c.badNames.length+(c.badRules||[]).length;
  return n?html`<span class="tag err" title=${[...c.badNums.map(x=>'số "'+x+'" không khớp căn cứ'),...c.badRefs.map(()=>'căn cứ không tồn tại'),...c.badNames.map(x=>'tên "'+x+'" không có trong danh sách'),...(c.badRules||[])].join('; ')}>Chưa khớp căn cứ</span>`:null;}

function AnswerCard({t,E,ui,ctx,last,busy,onAsk}){
  const c=t.card;const [open,setOpen]=useState(false);
  const meta=html`<div class="a-meta">${t.at?html`<span>${String(t.at).split(' ')[0]}</span>`:null}${t.scope?html`<span class="a-scope">Phạm vi lúc hỏi: ${t.scope}</span>`:null}${t.scope&&t.scope!==ctx.label?html`<span class="tag stale" title=${'Bộ lọc đã đổi sau khi hỏi. Câu trả lời và biểu đồ này vẫn theo phạm vi: '+t.scope}>Phạm vi cũ</span>`:null}${t.partial?html`<span class="tag err">Bị ngắt giữa chừng</span>`:null}${t.truncated?html`<span class="tag stale">Bị cắt do dài</span>`:null}
    <button type="button" class="linkish" onClick=${()=>{try{navigator.clipboard.writeText(c?cardText(c):t.content);ui.toast('Đã sao chép.');}catch(e){}}}>Sao chép</button>
    ${c&&cardRefsAll(c).length?html`<button type="button" class="linkish" onClick=${()=>ui.openEv(cardRefsAll(c).filter(id=>E.L.has(id)),'Căn cứ của câu trả lời')}>Căn cứ (${cardRefsAll(c).filter(id=>E.L.has(id)).length})</button>`:null}
    ${c&&c.kind==='draft'?html`<button type="button" class="linkish" onClick=${async()=>{const r=await saveFile('Ban-nhap-BIC-'+todayVN()+'.md',cardText(c),'text/markdown');ui.toast(r.msg);}}>Tải .md</button>`:null}</div>`;
  const ch=useMemo(()=>c?chatChart(E,c.chart,{companyId:t.companyId||'',flt:t.flt||{product:'',channel:''}}):null,[c,E]);
  if(!c)return html`<article class="ans"><${Md} text=${t.content} E=${E} ui=${ui} />${meta}</article>`;
  const follow=last&&c.follow.length?html`<div class="followups" aria-label=${c.kind==='clarify'?'Chọn để trả lời':'Hỏi tiếp'}>${c.follow.map((f,j)=>html`<button type="button" key=${j} disabled=${busy} onClick=${()=>onAsk(f)}>${f}</button>`)}</div>`:null;
  if(c.kind==='clarify')return html`<article class="ans clarify"><p class="a-head">${inline(c.headline,E,ui)}</p>${follow}</article>`;
  return html`<article class=${'ans tone-'+c.tone}>
    <p class="a-head"><i class="tone" aria-hidden="true"></i><span>${inline(c.headline,E,ui)} <${ChkTag} o=${c.chk.headline} /></span></p>
    ${c.figures.length?html`<div class="a-figs">${c.figures.map((f,i)=>{const e=E.L.get(f.ref);const v=figView(e,f.label);return html`<button type="button" key=${i} class="a-fig" onClick=${()=>ui.openEv([f.ref])} title="Xem cách tính"><b class=${'num '+v.cls}>${v.v}${v.u?html`<small>${v.u}</small>`:null}</b><span>${v.label}</span></button>`;})}</div>`:null}
    <${ChatChart} ch=${ch} E=${E} ui=${ui} />
    ${c.points.length?html`<ul class="a-points">${c.points.map((p,i)=>html`<li key=${i}>${inline(p,E,ui,'p'+i)} <${ChkTag} o=${c.chk.points[i]} /></li>`)}</ul>`:null}
    ${c.missing?html`<p class="a-missing">${I.info}<span><b>Chưa có dữ liệu.</b> ${humanize(c.missing)} <button type="button" class="linkish" onClick=${()=>openData('')}>Xem dữ liệu cần nạp</button></span></p>`:null}
    ${c.kind==='draft'&&c.draft?html`<section class="a-draft"><header><span class="tag draft">Bản nháp · chưa gửi</span><${ChkTag} o=${c.chk.draft} /></header>
      <div class=${'dbody2'+(open?' open':'')}><${Md} text=${c.draft} E=${E} ui=${ui} /></div>
      <button type="button" class="linkish" aria-expanded=${open?'true':'false'} onClick=${()=>setOpen(!open)}>${open?'Thu gọn':'Xem đủ bản nháp'}</button></section>`:null}
    ${follow}${meta}
  </article>`;
}

function ChatTab({E,ctx,ui,store,ai,chat,setChat,ask,onAsked}){
  const [txt,setTxt]=useState('');const ctlRef=useRef(null);const lastQ=useRef(null);const taRef=useRef(null);
  const coId=ctx.companyId||'86';const coName=E.M.coById.has(coId)?E.M.coById.get(coId).name:E.M.companies[0].name;
  const busy=chat.status==='running';const off=ai.sample===false;
  useEffect(()=>{lastQ.current&&lastQ.current.scrollIntoView({block:'start',behavior:'auto'});},[chat.turns.length,busy]);
  const grow=el=>{if(!el)return;el.style.height='auto';el.style.height=Math.min(160,el.scrollHeight)+'px';};
  async function send(q){
    if(ai.locked)return;
    q=String(q||'').trim();if(!q||busy)return;
    const scopeAt=ctx.label;const turns=[...chat.turns,{role:'user',content:q,scope:scopeAt,at:nowVN()}];
    setChat({...chat,turns,status:'running',stream:'',err:null,steps:[]});setTxt('');requestAnimationFrame(()=>grow(taRef.current));
    const ctl=new AbortController();ctlRef.current=ctl;
    const lim=await AIcap.limits();const useTools=!!(lim&&lim.tools);
    const hist=turns.slice(-7).filter(t=>!t.err).map(t=>({role:t.role,content:t.content}));
    while(hist.length&&hist[0].role!=='user')hist.shift();
    const input=[{role:'user',content:chatRules(E)+'\n\n'+ctxText(E,ctx,store.profile)},...hist];
    const steps=[];
    const opts={signal:ctl.signal,cache:false,modelTier:'default',onText:({text})=>setChat(c=>({...c,stream:text}))};
    if(useTools)opts.tools=makeToolset(E,()=>Store.get().profile,s=>{steps.push(s);setChat(c=>({...c,steps:[...steps]}));},{maxRounds:3,maxCalls:8});
    const base={role:'assistant',scope:scopeAt,at:nowVN(),companyId:ctx.companyId||'',flt:{...ctx.flt}};
    try{
      const res=await aiText(input,opts);
      const o=parseChatJson(res.text);const card=o?normCard(E,o):null;
      setChat(c=>({...c,status:'idle',stream:'',turns:[...turns,{...base,content:card?cardText(card,true):res.text,card,truncated:res.truncated,tier:res.modelTierApplied,steps:steps.length}]}));
    }catch(e){
      const o=e&&e.text?parseChatJson(e.text):null;
      setChat(c=>({...c,status:'idle',stream:'',err:e,turns:o?[...turns,{...base,content:cardText(normCard(E,o),true),card:normCard(E,o),partial:true}]:turns}));
    }
  }
  // Câu hỏi gửi từ thẻ Trợ lý ở trang Tổng quan: gửi một lần rồi xoá, để đổi tab không gửi lại.
  useEffect(()=>{if(!ask||!ask.q)return;const q=ask.q;onAsked&&onAsked();if(busy||off){setTxt(q);return;}send(q);},[ask&&ask.nonce]);
  const fill=s=>s.replace('{co}',coName).replace('{coS}',shortCo(coName));
  const live=busy?liveHeadline(chat.stream):'';
  const step=chat.steps&&chat.steps.length?chat.steps[chat.steps.length-1]:null;
  const lastUser=chat.turns.map(t=>t.role).lastIndexOf('user');
  return html`<div class="chatwrap">
    ${chat.turns.length?null:html`<div class="chat-empty">
      <h3>Hỏi về số liệu ${periodLabel(E.M.period).toLowerCase()}</h3>
      <p class="lede">Mỗi câu trả lời có kết luận, số chính và một biểu đồ vẽ từ dữ liệu. Phạm vi đang hỏi: <b>${ctx.label}</b>.</p>
      <ul class="starters">${QUICK.map(x=>html`<li key=${x.t}><button type="button" disabled=${busy||off} onClick=${()=>send(fill(x.q))}><span><b>${fill(x.t)}</b><small>${x.d}</small></span>${I.chev}</button></li>`)}</ul>
      ${ai.locked?html`<${LockNote} what="Hỏi đáp với trợ lý AI" />`:off?html`<${AiGateNote} cls="a-missing" />`:null}
    </div>`}
    <div class="chat" aria-live="polite">
      ${chat.turns.map((t,i)=>t.role==='user'?html`<div class="msg u" key=${i} ref=${i===lastUser?lastQ:null}>${t.content}</div>`
        :html`<${AnswerCard} key=${i} t=${t} E=${E} ui=${ui} ctx=${ctx} last=${i===chat.turns.length-1} busy=${busy} onAsk=${send} />`)}
      ${busy?html`<article class="ans loading" role="status">
        ${live?html`<p class="a-head"><i class="tone" aria-hidden="true"></i><span>${stripRefs(live)}</span></p>`:html`<p class="thinking"><i aria-hidden="true"></i><span>${step?'Đang lấy '+(TOOL_WORDS[step.name]||'số liệu')+'…':'Đang đối chiếu dữ liệu…'}</span></p>`}
        ${chat.steps&&chat.steps.length?html`<ol class="kk-steps" aria-label="Các bước trợ lý đã làm">${chat.steps.map((s,j)=>html`<li key=${j} class=${j===chat.steps.length-1?'run':'ok'}><i aria-hidden="true"></i><span>${'Lấy '+(TOOL_WORDS[s.name]||'số liệu')}</span></li>`)}</ol>`:html`<div class="skel" aria-hidden="true"><i style=${{width:'82%'}}></i><i style=${{width:'64%'}}></i><i style=${{width:'46%'}}></i></div>`}
        <button type="button" class="kk-stop" onClick=${()=>ctlRef.current&&ctlRef.current.abort()}><i aria-hidden="true"></i>Dừng</button></article>`:null}
      ${chat.err&&chat.err.code!=='cancelled'?html`<p class="errbox" role="alert">${errCopy(chat.err)}</p>`:null}
    </div>
    <div class="composer">
      <label for="chat-in" class="sr">Câu hỏi cho trợ lý</label>
      <div class="cbox"><textarea id="chat-in" ref=${taRef} rows="1" disabled=${!!ai.locked} value=${txt} onInput=${e=>{setTxt(e.target.value);grow(e.target);}}
        onKeyDown=${e=>{if(e.key==='Enter'&&!e.shiftKey&&!(e.nativeEvent&&e.nativeEvent.isComposing)&&e.keyCode!==229){e.preventDefault();send(txt);}}} placeholder=${ai.locked?'Hỏi đáp AI đang hoàn thiện':off?'Chưa gọi được Claude ở trình xem này':'Hỏi về cụm, công ty, sản phẩm, kênh…'}></textarea>
        <button type="button" class="send" aria-label="Gửi câu hỏi" disabled=${!txt.trim()||busy||off} onClick=${()=>send(txt)}>${I.up}</button></div>
      <div class="row"><span class="kk-ctx" title="Enter để gửi · Shift+Enter xuống dòng"><i aria-hidden="true"></i>Phạm vi: <b>${ctx.label}</b></span>
        ${chat.turns.length?html`<button type="button" class="linkish" onClick=${()=>setChat({turns:[],status:'idle',stream:'',err:null,steps:[]})}>Hội thoại mới</button>`:null}</div>
    </div>
  </div>`;
}

/* ---------------- Tab: Sổ việc ---------------- */
function BookTab({E,store,ui}){
  const [showDone,setShowDone]=useState(false);const t=todayVN();
  const acts=store.profile.actions.filter(a=>showDone||a.status!=='Hoàn tất');
  const overdue=store.profile.actions.filter(a=>a.status!=='Hoàn tất'&&a.due_date&&a.due_date<t);
  return html`<div>
    <h3>Sổ việc theo dõi</h3>
    <p class="lede">Hôm nay ${dateVNfull(t)} (giờ Việt Nam). Dữ liệu số vẫn là kỳ ${periodLabel(E.M.period)}. ${overdue.length?html`<b style=${{color:'var(--bad)'}}>${overdue.length} việc quá hạn.</b>`:'Chưa có việc quá hạn.'}</p>
    ${store.profile.actions.length?html`<${StatusBar} actions=${store.profile.actions} today=${t} />`:null}
    <${StoreLine} store=${store} />
    <label style=${{display:'inline-flex',gap:'8px',alignItems:'center',minHeight:'44px'}}><input type="checkbox" checked=${showDone} onChange=${e=>setShowDone(e.target.checked)} style=${{width:'20px',height:'20px'}} />Hiện cả việc đã hoàn tất</label>
    ${acts.length?acts.map(a=>html`<${ActionCard} key=${a.id} a=${a} E=${E} ui=${ui} />`):html`<p class="lede">Chưa có việc. Bấm "Tạo việc theo dõi" trên thẻ ưu tiên hoặc phương án.</p>`}
  </div>`;
}
function ActionCard({a,E,ui}){
  const t=todayVN();const late=a.status!=='Hoàn tất'&&a.due_date&&a.due_date<t?daysBetween(a.due_date,t):0;
  const [note,setNote]=useState('');const [actual,setActual]=useState(a.actual&&a.actual.text||'');
  const c=E.M.coById.get(a.company_id);
  const cur=useMemo(()=>{if(!c)return null;const ct=companyTotals(E.M,{product:'',channel:''});const p=rateOf(E.M,ct,c.id);if(p==null)return null;
    return {kind:'bars',title:'Hiện tại theo dữ liệu đang mở',note:'% đạt kế hoạch '+periodLabel(E.M.period).toLowerCase()+'. Chưa có dữ liệu kỳ sau nên chưa đo được kết quả của việc này.',goal:PLAN_FULL,
      rows:[{key:c.id,label:shortCo(c.name),v:p,text:pct(p),lvl:lvlOf(p),aria:c.name+' đạt '+pct(p)+' kế hoạch tháng'}]};},[E,a.company_id]);
  const upd=(s,n)=>Store.update(p=>{const x=p.actions.find(y=>y.id===a.id);if(!x)return;if(s)x.status=s;x.actual={text:actual};x.history=(x.history||[]).concat([{at:nowVN(),status:x.status,note:n||(s?'Đổi trạng thái':'Cập nhật')}]);});
  return html`<article class="act">
    <div class="top"><div><h4>${a.title}</h4><div class="lede">${c?c.name:a.company_id} · ${a.owner} · hạn ${dateVNfull(a.due_date)}${a.due_is_suggestion?' (hạn gợi ý)':''}</div></div>
      <div style=${{display:'grid',gap:'4px',justifyItems:'end'}}><span class=${STCLS(a.status)}>${a.status}</span>${late?html`<span class="st late">Quá hạn ${late} ngày</span>`:null}</div></div>
    ${a.snapshot_id!==E.snap?html`<p class="warnbox">Lập trên dữ liệu khác (snapshot ${a.snapshot_id}, kỳ ${a.period}). Đề xuất này đã cũ; lịch sử vẫn giữ.</p>`:null}
    <dl class="blk data" style=${{display:'grid',gridTemplateColumns:'auto 1fr',gap:'4px 10px',fontSize:'15px'}}>
      <dt>Mốc ban đầu</dt><dd style=${{margin:0}}>${a.baseline&&a.baseline.text||'—'}</dd>
      <dt>Mục tiêu</dt><dd style=${{margin:0}}>${a.target&&a.target.text||'—'}</dd>
      <dt>Cách đo</dt><dd style=${{margin:0}}>${a.measure||'—'}</dd>
      <dt>Mã đề xuất</dt><dd style=${{margin:0}} class="mono">${a.recommendation_id}</dd></dl>
    <${ChatChart} ch=${cur} E=${E} ui=${ui} />
    <div class="grid2">
      <div class="fld"><label for=${'st-'+a.id}>Trạng thái</label><select id=${'st-'+a.id} value=${a.status} onChange=${e=>upd(e.target.value,note||'Đổi trạng thái')}>${STATUSES.map(s=>html`<option key=${s}>${s}</option>`)}</select></div>
      <div class="fld"><label for=${'ac-'+a.id}>Kết quả thực tế</label><input id=${'ac-'+a.id} value=${actual} onInput=${e=>setActual(e.target.value)} placeholder="Công ty đã báo gì" /></div>
    </div>
    <div class="fld"><label for=${'nt-'+a.id}>Ghi chú cập nhật</label><input id=${'nt-'+a.id} value=${note} onInput=${e=>setNote(e.target.value)} /></div>
    <div class="acts" style=${{display:'flex',gap:'8px',flexWrap:'wrap'}}>
      <button type="button" class="btn kvp" onClick=${()=>{upd(null,note||'Cập nhật kết quả');setNote('');}}>Lưu cập nhật</button>
      <button type="button" class="btn kv" onClick=${()=>ui.openEv(a.evidence_refs,'Căn cứ của việc',a.evidence)}>Xem căn cứ</button>
    </div>
    <details><summary style=${{cursor:'pointer',minHeight:'36px',paddingTop:'8px'}}>Lịch sử (${(a.history||[]).length})</summary><ul class="hist">${(a.history||[]).map((h,i)=>html`<li key=${i}>${h.at} · ${h.status} · ${h.note}</li>`)}</ul></details>
  </article>`;
}
function StoreLine({store}){
  const cls=store.status==='account'?'okbox':store.status==='loading'?'warnbox':'warnbox';
  return html`<p class=${cls} style=${{fontSize:'14.5px'}}><b>${store.status==='account'?'Lưu trữ cá nhân của tài khoản':store.status==='loading'?'Đang mở hồ sơ':'Chỉ có cache trình duyệt'}.</b> ${store.detail}${store.saving?' Đang lưu…':store.lastSaved?' Lần lưu gần nhất: '+store.lastSaved+'.':''}${store.saveErr?' Lỗi lưu: '+store.saveErr+'.':''}</p>`;
}

/* ---------------- Tab: Dữ liệu chờ và bàn giao ---------------- */
function Scenario(){
  const [s,setS]=useState({P:'',L:'',T:'',R:''});
  const n=k=>Number(String(s[k]).replace(',','.'));
  const P=n('P')*1e9,L=n('L'),T=n('T'),R=n('R');
  const filled=['P','L','T','R'].every(k=>String(s[k]).trim()!=='');
  const ok=filled&&P>0&&R<T&&T<L;const x=ok?P*(L-T)/(T-R):null;
  const f=(k,lab,unit)=>html`<div class="fld"><label for=${'sc-'+k}>${lab}</label><input id=${'sc-'+k} inputmode="decimal" value=${s[k]} onInput=${e=>setS({...s,[k]:e.target.value})} placeholder=${unit} /></div>`;
  return html`<div class="blk data">
    <div class="bh"><span class="tag stale">Kịch bản giả định</span><small>không phải số thực tế BIC</small></div>
    <p style=${{fontSize:'15px'}}>Cần thêm bao nhiêu phí ở nhóm có tỷ lệ bồi thường R để kéo tỷ lệ chung từ L về T: <b>x = P × (L − T) / (T − R)</b>, điều kiện ${'R < T < L'}, mọi tỷ lệ cùng cơ sở mẫu số. Không trộn phí được hưởng (earned premium) với phí phát sinh.</p>
    <div class="grid2">${f('P','P: phí hiện có (tỷ đồng)','5')}${f('L','L: tỷ lệ hiện tại (%)','80')}${f('T','T: tỷ lệ mục tiêu (%)','60')}${f('R','R: tỷ lệ nhóm bổ sung (%)','40')}</div>
    <div style=${{display:'flex',gap:'8px',flexWrap:'wrap'}}><button type="button" class="btn kv sm" onClick=${()=>setS({P:'5',L:'80',T:'60',R:'40'})}>Ví dụ: T = 60%</button><button type="button" class="btn kv sm" onClick=${()=>setS({P:'5',L:'80',T:'65',R:'40'})}>Ví dụ: T = 65%</button></div>
    ${filled?ok?html`<p class="okbox" style=${{marginTop:'10px'}}>Cần thêm <b>${fmtM(x)}</b> phí ở nhóm có tỷ lệ ${pct(R,0)} để tỷ lệ chung về ${pct(T,0)} (giả định).</p>`
      :html`<p class="errbox" style=${{marginTop:'10px'}}>Không tính: cần ${'P > 0 và R < T < L'}.</p>`:null}
  </div>`;
}
function scheduleText(E){
  return 'CẤU HÌNH LỊCH NHẮC (chuẩn bị cho tài khoản Claude của anh Tuấn sau bàn giao; chưa tạo lịch nào)\n\n'+
  'Tên: BIC · Nhắc sổ việc bán lẻ\nLịch: 07:40 thứ Hai và thứ Năm, giờ Asia/Ho_Chi_Minh\nNơi tạo: Claude (Cowork) > Scheduled tasks, chạy trên cloud\n'+
  'Điều kiện: (1) bật connector Google Drive trong tài khoản anh Tuấn; (2) sau mỗi lần cập nhật sổ việc, anh Tuấn bấm "Xuất hồ sơ" trong Artifact và lưu tệp vào thư mục Drive "BIC Điều hành" với tên Ho-so-dieu-hanh-BIC.json (ghi đè bản cũ).\n\n'+
  'Lời nhắc cho tác vụ:\n"Đọc tệp Ho-so-dieu-hanh-BIC.json mới nhất trong thư mục Google Drive BIC Điều hành (schema '+PROFILE_SCHEMA+'). Lấy ngày hôm nay theo giờ Asia/Ho_Chi_Minh. Liệt kê: (a) việc chưa Hoàn tất đã quá hạn, số ngày quá hạn; (b) việc đến hạn trong 3 ngày tới; (c) việc ở trạng thái Chờ phản hồi đã hơn 5 ngày không có cập nhật trong history. Với mỗi việc ghi công ty, người phụ trách, hạn, mục tiêu, cập nhật gần nhất. Ghi rõ dữ liệu phí là kỳ trong trường period của từng việc. Chỉ gửi bản tin cho anh Tuấn; không gửi email, Zalo hay giao việc cho công ty nào. Nếu không thấy tệp hoặc tệp sai schema thì báo rõ và dừng."\n\n'+
  'Ghi chú: nhắc trong trang (setInterval) không chạy khi đóng trang, nên không dùng làm nhắc nền. Snapshot hiện tại: '+E.snap+'.';
}
const ART_URL='https://claude.ai/artifact/CMkTPRdE77sZzDYZySxS7V';
function handoffText(){
  return 'HƯỚNG DẪN BÀN GIAO: NHÂN BẢN ARTIFACT "ĐIỀU HÀNH BÁN LẺ BIC" VÀO TÀI KHOẢN CLAUDE PRO CỦA ANH TUẤN\n\n'+
  'Vì sao phải nhân bản\n'+
  'Theo trang hỗ trợ "Share artifacts" của Claude (mục What people see): người mở Artifact "Anyone with the link" từ ngoài tổ chức của chủ sở hữu xem được trang, nhưng phần dùng Claude và connector không chạy, và không ghi được dữ liệu lưu. Với gói Pro, Max, Ultra, "ngoài tổ chức" là bất kỳ ai không phải chủ sở hữu. Mời quyền chỉnh sửa hay mở rộng chia sẻ không thay đổi điều này. Anh Tuấn cần một bản do chính tài khoản Pro của anh ấy sở hữu. Không đổi quyền chia sẻ của bản gốc.\n\n'+
  'Bước 1. Xuất hồ sơ ở bản đang dùng (nếu đã có việc trong sổ)\n'+
  'Mở Trợ lý điều hành > Dữ liệu > Xuất hồ sơ JSON. Giữ tệp Ho-so-dieu-hanh-BIC-<ngày>.json.\n\n'+
  'Bước 2. Tạo bản của anh Tuấn\n'+
  'Cách ưu tiên: Duplicate. Anh Tuấn đăng nhập tài khoản Pro, mở '+ART_URL+', bấm vào tên Artifact ở đầu trang và chọn Duplicate ("Make a copy and it\'s yours to edit and remix"). Bản sao thuộc tài khoản của anh Tuấn. Ghi chú: KN mới thấy mục Duplicate khi mở bằng tài khoản chủ sở hữu; chưa thử từ một tài khoản Pro khác. Nếu tài khoản anh Tuấn không có mục này, dùng cách dự phòng.\n'+
  'Cách dự phòng: dùng tệp HTML. KN gửi tệp bic-dieu-hanh.html. Anh Tuấn mở ứng dụng Claude desktop (phần Code) hoặc Claude Code bằng tài khoản Pro, đính kèm tệp và dán lời nhắc:\n'+
  '"Xuất bản tệp đính kèm thành artifact MỚI thuộc tài khoản của tôi, không sửa nội dung. Khai báo capabilities: sample {}, db với rules [{path:"",read:"owner",write:"owner"},{path:"data/users/{self}",read:"interact",write:"interact"}], user {}, downloads true; contract latest. Để riêng tư, không chia sẻ."\n'+
  'Claude sẽ hỏi xác nhận trước khi xuất bản trang có khai báo quyền; anh Tuấn bấm đồng ý.\n'+
  'Dù dùng cách nào, sổ việc và briefing đã lưu ở bản gốc không tự chuyển sang bản mới; chuyển bằng tệp hồ sơ ở Bước 1.\n\n'+
  'Bước 3. Kiểm thử trên bản mới\n'+
  '1) Mở bản mới > Trợ lý điều hành > Dữ liệu > "Kiểm tra bản này". Cần đạt cả 4 dòng: bản do anh sở hữu; lưu trữ cá nhân ghi và đọc lại được; gọi Claude thật trả lời; tải tệp khả dụng. Nếu bản Duplicate không đạt dòng Claude hoặc lưu trữ, làm lại bằng cách dự phòng.\n'+
  '2) Tab Ưu tiên > Tạo briefing bằng Claude: có thẻ ưu tiên, số căn cứ bấm được.\n'+
  '3) Tạo 1 việc theo dõi, tải lại trang, mở Sổ việc: việc vẫn còn, trạng thái ghi "Lưu trữ cá nhân của tài khoản".\n'+
  '4) Dữ liệu > Nhập hồ sơ JSON: chọn tệp ở Bước 1 nếu có.\n\n'+
  'Dự phòng\n'+
  'Nếu dòng lưu trữ báo "Chỉ có cache trình duyệt", sổ việc chỉ nằm trên trình duyệt đó. Sau mỗi lần cập nhật, bấm Xuất hồ sơ JSON và cất tệp; khi đổi máy thì Nhập hồ sơ JSON.\n'+
  'Mỗi lần gọi Claude trong bản mới tính vào hạn mức gói Pro của anh Tuấn.\n';
}
function HandoffCheck({E}){
  const [own,setOwn]=useState(null);const [res,setRes]=useState(null);const [run,setRun]=useState(false);
  useEffect(()=>{let live=true;(async()=>{try{const u=window.claude&&window.claude.use?await window.claude.use('user'):null;const o=u?await u.isOwner():null;if(live)setOwn(o);}catch(e){if(live)setOwn(null);}})();return()=>{live=false;};},[]);
  async function check(){
    setRun(true);const out=[];
    out.push({k:'Bản do anh sở hữu',ok:own===true,msg:own===true?'Đúng':own===false?'Không. Đây là bản của người khác: phần Claude và lưu trữ có thể không chạy. Cần nhân bản.':'Không xác định được'});
    out.push({k:'Lưu trữ cá nhân',...(await Store.probe())});
    const t0=Date.now();
    try{const r=await aiText('Trả lời đúng một câu tiếng Việt: xác nhận anh đọc được yêu cầu kiểm tra lúc '+nowVN()+'.',{modelTier:'quick',cache:false});out.push({k:'Gọi Claude thật',ok:true,msg:'Trả lời sau '+(Date.now()-t0)+' ms (mức '+r.modelTierApplied+'): '+r.text.slice(0,160)});}
    catch(e){out.push({k:'Gọi Claude thật',ok:false,msg:errCopy(e)});}
    try{const d=window.claude&&window.claude.use?await window.claude.use('downloads'):null;out.push({k:'Tải tệp',ok:!!d,msg:d?'Khả dụng':'Không khả dụng ở bản này'});}catch(e){out.push({k:'Tải tệp',ok:false,msg:'Không khả dụng'});}
    setRes(out);setRun(false);
  }
  return html`<div>
    <p class=${own===true?'okbox':own===false?'warnbox':'warnbox'}>${own===true?'Anh đang mở bản do chính tài khoản này sở hữu.':own===false?'Anh đang mở bản của người khác. Theo trang hỗ trợ của Claude, người ngoài chủ sở hữu không dùng được phần Claude và không ghi được dữ liệu lưu; cần nhân bản vào tài khoản của anh.':'Chưa xác định được chủ sở hữu bản này.'}</p>
    <button type="button" class="btn kvp" onClick=${check} disabled=${run}>${run?'Đang kiểm tra…':'Kiểm tra bản này'}</button>
    ${res?html`<table class="kv-table" style=${{marginTop:'10px'}}><tbody>${res.map(x=>html`<tr key=${x.k}><td><b>${x.k}</b></td><td>${x.ok?html`<span class="st s4">Đạt</span>`:html`<span class="st late">Chưa đạt</span>`}</td><td>${x.msg}</td></tr>`)}</tbody></table>`:null}
  </div>`;
}
function DataTab({E,store,ai,ui}){
  const [doc,setDoc]=useState({title:'',text:''});const [imp,setImp]=useState(null);const [test,setTest]=useState({s:'idle'});
  const ct=E.totals({});const sys=[...ct.values()].reduce((a,o)=>a+o.v,0);
  const hn=E.M.companies.filter(c=>c.cl==='HN'&&ct.has(c.id)).reduce((a,c)=>a+ct.get(c.id).v,0);
  const hhId=(E.M.companies.find(c=>c.name==='BIC Hồng Hà')||{}).id;const hh=hhId&&ct.has(hhId)?ct.get(hhId).v:null;
  const checks=[['Tổng hệ thống',sys,192055986433],['Cụm HN',hn,37307328012],['BIC Hồng Hà',hh,3441797572]];
  async function selfTest(){
    const ctl=new AbortController();setTest({s:'run',ctl});const t0=Date.now();
    const ref=E.scopeSummary({}).ref;
    try{const r=await aiText('Hôm nay là '+dateVNfull(todayVN())+'. Trả lời đúng một câu tiếng Việt, không mở đầu rào đón: nhắc lại tổng phí tạm tính toàn hệ thống BIC '+periodLabel(E.M.period)+' là '+fmtM(sys)+' ['+ref+'] và nói anh Tuấn nên mở thẻ ưu tiên số 1 trước.',{modelTier:'quick',cache:false,signal:ctl.signal});
      setTest({s:'ok',text:r.text,tier:r.modelTierApplied,ms:Date.now()-t0,at:nowVN()});}
    catch(e){setTest({s:'err',e,ms:Date.now()-t0});}
  }
  async function exportProfile(){const p={...store.profile,exported_at:new Date().toISOString(),exported_snapshot:E.snap};const r=await saveFile('Ho-so-dieu-hanh-BIC-'+todayVN()+'.json',JSON.stringify(p,null,2),'application/json');ui.toast(r.msg);}
  function onImport(e){const f=e.target.files&&e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{const p=normalizeProfile(JSON.parse(rd.result));setImp({p,name:f.name});}catch(err){setImp({err:err.message||String(err)});}};rd.readAsText(f);e.target.value='';}
  const G=useGate();
  return html`<div>
    <section class="asst-sec"><h3>Kiểm tra kết nối AI</h3>
      <p class="lede">Gọi Claude một lần thật (mức nhanh) bằng hạn mức của tài khoản đang mở trang. Không có câu trả lời soạn sẵn.</p>
      <button type="button" class="btn kvp" onClick=${selfTest} disabled=${test.s==='run'}>Chạy thử 1 câu với Claude</button>
      ${test.s==='run'?html`<${Thinking} />`:null}
      ${test.s==='ok'?html`<div class="blk ai"><div class="bh"><span class="tag ai">Nhận định AI</span><small>${test.at} · ${test.ms} ms · mức ${test.tier}</small></div><p>${inline(test.text,E,ui)}</p></div>`:null}
      ${test.s==='err'?html`<p class="errbox">${errCopy(test.e)}</p>`:null}
      <p style=${{fontSize:'14.5px'}}>Trạng thái: ${ai.sample===null?'đang kiểm tra':ai.sample?'trình xem có Claude':'không có Claude ở trình xem này'} · quyền: ${ai.perm||'—'} · công cụ trang: ${ai.tools?'được phép':'không'}
        ${ai.perm==='denied'?html` <button type="button" class="btn sm kv" onClick=${()=>AIcap.manage()}>Mở mục Quyền</button>`:null}</p>
    </section>
    <section class="asst-sec"><h3>Đối soát số tổng</h3>
      <${FigTiles} items=${checks.map(([k,v,ref])=>{const ok=v!=null&&Math.round(v)===ref;return {v:v==null?'—':moneyShort(v),cls:ok?'ok':'bad',label:k,calc:ok?'Khớp mốc brief':'Lệch mốc brief'};})} />
      <${TechDetails} label="Số đầy đủ từng đồng"><div class="tw">      <table class="kv-table"><thead><tr><th>Chỉ tiêu</th><th class="n">Trang tính</th><th class="n">Mốc brief</th><th>Kết quả</th></tr></thead><tbody>
      ${checks.map(([k,v,ref])=>html`<tr key=${k}><td>${k}</td><td class="n">${v==null?'—':vnd(Math.round(v))}</td><td class="n">${vnd(ref)}</td><td>${v!=null&&Math.round(v)===ref?'Khớp':'Lệch'}</td></tr>`)}</tbody></table></div><//></section>
    <section class="asst-sec"><h3>Trạng thái công thức</h3><ul>${FORMULA_STATUS.map(x=>html`<li key=${x.k}><b>${x.k}:</b> ${x.s}</li>`)}</ul></section>
    <section class="asst-sec"><h3>Dữ liệu đang chờ</h3>
      <${ReadyStrip} E=${E} />
      <p>${DATA_TYPES.filter(d=>dataState(E.M,d.id).s!=='have').length}/${DATA_TYPES.length} loại dữ liệu chưa có hoặc mới có một phần: bồi thường, doanh thu 3 năm, khai thác mới và tái tục, nguồn khách hàng, dữ liệu từng đơn. Trợ lý không nói về các phần này.</p>
      <button type="button" class="btn kv" onClick=${()=>openData('')}>Mở danh mục dữ liệu cần nạp</button></section>
    <section class="asst-sec"><h3>Kịch bản tỷ lệ bồi thường</h3><${Scenario} /></section>
    <section class="asst-sec"><h3>Bằng chứng thị trường</h3>
      <p class="lede">Claude kiểm tra ngày 18/11/2026. Trang không có truy cập internet khi chạy.</p>
      <ul>${MARKET_BASE.map(x=>html`<li key=${x.id}><b>${x.metric}:</b> ${fmtM(x.value)}; ${x.extra}. ${x.source}, đăng ${x.published}, kỳ ${x.period}. <a href=${x.url} target="_blank" rel="noopener">Nguồn</a></li>`)}</ul>
      <p class="warnbox">${MARKET_PENDING.note} <a href=${MARKET_PENDING.url} target="_blank" rel="noopener">Bản tin Bộ Tài chính</a>. Không áp tỷ lệ bồi thường toàn ngành làm chuẩn cho BIC.</p>
      <div class="fld"><label for="md-t">Thêm tài liệu thị trường (dán nội dung)</label><input id="md-t" value=${doc.title} onInput=${e=>setDoc({...doc,title:e.target.value})} placeholder="Tên, nguồn, ngày đăng, kỳ số" />
        <textarea value=${doc.text} onInput=${e=>setDoc({...doc,text:e.target.value})} aria-label="Nội dung tài liệu" placeholder="Dán đoạn số liệu"></textarea>
        <span class="hint">Lưu với nhãn "người dùng nhập, chưa tra cứu trực tiếp".</span></div>
      <button type="button" class="btn kv" disabled=${!doc.title.trim()||!doc.text.trim()} onClick=${()=>{Store.update(p=>{p.market_docs.push({title:doc.title.trim(),text:doc.text.slice(0,6000),added:nowVN()});},{bump:false});setDoc({title:'',text:''});ui.toast('Đã thêm tài liệu thị trường.');}}>Lưu tài liệu</button>
      ${store.profile.market_docs.length?html`<ul>${store.profile.market_docs.map((d,i)=>html`<li key=${i}>${d.title} · ${d.added} · người dùng nhập</li>`)}</ul>`:null}
    </section>
    <section class="asst-sec"><h3>Hồ sơ điều hành</h3><${StoreLine} store=${store} />
      <div style=${{display:'flex',gap:'8px',flexWrap:'wrap'}}><button type="button" class="btn kvp" onClick=${exportProfile}>Xuất hồ sơ JSON</button>
        <label class="btn kv" style=${{cursor:'pointer'}}>Nhập hồ sơ JSON<input type="file" accept="application/json,.json" onChange=${onImport} class="sr" /></label></div>
      ${imp&&imp.err?html`<p class="errbox">${imp.err}</p>`:null}
      ${imp&&imp.p?html`<div class="warnbox">Tệp ${imp.name}: ${imp.p.actions.length} việc. Nhập sẽ thay hồ sơ hiện tại (${store.profile.actions.length} việc).
        <div style=${{display:'flex',gap:'8px',marginTop:'8px'}}><button type="button" class="btn kvp sm" onClick=${()=>{Store.replace(imp.p);setImp(null);ui.toast('Đã nhập hồ sơ.');}}>Thay bằng tệp này</button><button type="button" class="btn sm" onClick=${()=>setImp(null)}>Hủy</button></div></div>`:null}
    </section>
    <section class="asst-sec"><h3>Bàn giao cho anh Tuấn</h3>
      <p>Anh Tuấn cần một bản Artifact do chính tài khoản Pro của anh ấy sở hữu thì phần Claude và sổ việc mới chạy. Mở rộng quyền chia sẻ không giải quyết được.</p>
      <${HandoffCheck} E=${E} />
      <pre class="prompt">${handoffText()}</pre>
      <div style=${{display:'flex',gap:'8px',flexWrap:'wrap'}}><button type="button" class="btn kv" onClick=${()=>{try{navigator.clipboard.writeText(handoffText());ui.toast('Đã sao chép.');}catch(e){}}}>Sao chép hướng dẫn</button>
      <button type="button" class="btn kv" onClick=${async()=>{const r=await saveFile('Huong-dan-ban-giao-BIC.txt',handoffText(),'text/plain');ui.toast(r.msg);}}>Tải hướng dẫn</button></div>
    </section>
    <section class="asst-sec"><h3>Nhắc việc khi đóng trang</h3>
      <p>Trang không chạy nền khi đã đóng. Muốn nhắc tự động, anh Tuấn tạo một Scheduled task trong tài khoản Claude của mình, đọc hồ sơ xuất ra Google Drive. Cấu hình dưới đây đã chuẩn bị sẵn; chưa tạo lịch nào.</p>
      <pre class="prompt">${scheduleText(E)}</pre>
      <div style=${{display:'flex',gap:'8px',flexWrap:'wrap'}}><button type="button" class="btn kv" onClick=${()=>{try{navigator.clipboard.writeText(scheduleText(E));ui.toast('Đã sao chép.');}catch(e){}}}>Sao chép cấu hình</button>
      <button type="button" class="btn kv" onClick=${async()=>{const r=await saveFile('Cau-hinh-lich-nhac-BIC.txt',scheduleText(E),'text/plain');ui.toast(r.msg);}}>Tải tệp cấu hình</button></div>
    </section>
  </div>`;
}

/* ---------------- Khung trợ lý ---------------- */
function Assistant({E,ctx,open,onClose,wide,setWide,req,onAnalyzeNav}){
  const store=useStore();
  const [tab,setTab]=useState('pri');
  const [ai,setAi]=useState({sample:null,perm:null,tools:false,lastOk:null});
  const [brief,setBrief]=useState({status:'idle'});const briefCtl=useRef(null);const autoRef=useRef('');
  const [inv,setInv]=useState(null);const invCtl=useRef(null);const invCache=useRef(new Map());
  const [chat,setChat]=useState({turns:[],status:'idle',stream:'',err:null,steps:[]});
  const [ev,setEv]=useState(null);const [form,setForm]=useState(null);const [toast,setToast]=useState('');
  const ui=useMemo(()=>({openEv:(ids,title,saved)=>setEv({ids,title:title||'Bằng chứng',saved}),openForm:d=>setForm({...d,_k:Date.now()}),toast:m=>{setToast(m);setTimeout(()=>setToast(''),3500);}}),[]);
  const cands=useMemo(()=>E.priorities(store.profile,{}),[E,store.profile.ledger_version,store.status]);
  const fp=E.snap+'|'+POLICY_V;

  useEffect(()=>{let live=true;const chk=async()=>{const s=await AIcap.get();const lim=s?await AIcap.limits():null;const perm=s?await AIcap.perm():'unavailable';if(live)setAi(a=>({...a,sample:!!s,perm:a.lastOk?'granted':perm,tools:!!(lim&&lim.tools)}));};chk();
    const un2=AIgate.sub(()=>{chk();});
    const un=AIcap.sub(st=>setAi(a=>({...a,lastOk:st.lastOk||a.lastOk,perm:st.lastErr==='not_granted'?'denied':(st.lastOk||st.reached)?'granted':a.perm})));
    return()=>{live=false;un();un2();};},[]);
  // nạp lại bộ nhớ đệm phân tích (chỉ là cache)
  useEffect(()=>{try{const arr=JSON.parse(localStorage.getItem('bic-asst-inv-cache')||'[]');for(const x of arr){if(x.snap!==E.snap)continue;for(const e of x.ev||[])E.restore(e);invCache.current.set(x.key,x.val);}}catch(e){}},[E]);

  const [rinfo,setRinfo]=useState(null);const hydRef=useRef(new Set());
  const curB=store.profile.briefings&&store.profile.briefings[fp];
  const hydKey=curB?fp+'|'+curB.at+'|'+(curB.evidence_bundle?curB.evidence_bundle.created_at:'none'):'';
  useEffect(()=>{
    if(store.status==='loading'||!curB||hydRef.current.has(hydKey))return;
    hydRef.current.add(hydKey);
    const info=hydrateBriefing(E,curB,Store.get().profile);setRinfo(info);
    if(info.persist&&info.bundle){const at=curB.at;Store.update(p=>{const x=p.briefings[fp];if(x&&x.at===at&&!x.evidence_bundle){x.evidence_bundle=info.bundle;x.unresolved=info.unresolved;x.migrated_at=nowVN();}},{bump:false});}
  },[store.status,hydKey,E]);
  const lkB=useLocked('ai_brief'),lkI=useLocked('ai_inv'),lkC=useLocked('ai_chat');const lkRef=useRef({});lkRef.current={b:lkB,i:lkI,c:lkC};
  const runBrief=useCallback(async(auto)=>{
    if(lkRef.current.b)return;
    if(briefCtl.current)return;
    const ctl=new AbortController();briefCtl.current=ctl;setBrief({status:'running',steps:[]});const steps=[];
    try{const res=await runBriefing(E,cands,Store.get().profile,ctl.signal,ai.tools,x=>{steps.push(x);setBrief(b=>({...b,steps:[...steps]}));});
      res.steps=steps.length;res.logic=LOGIC_V;
      const used=[...new Set(refsInText(JSON.stringify(res.result)).concat(cands.flatMap(c=>Object.values(c.refs))))];
      res.evidence_bundle=E.bundle(used);res.unresolved=res.evidence_bundle.missing;
      Store.update(p=>{p.briefings[fp]={...res,auto:!!auto};},{bump:false});setBrief({status:'done',res});
      setRinfo({status:res.unresolved.length?'partial':'ok',unresolved:res.unresolved});}
    catch(e){setBrief({status:e&&e.code==='cancelled'?'idle':'error',err:e});if(e&&(e.code==='not_granted'))setAi(a=>({...a,perm:'denied'}));}
    finally{briefCtl.current=null;}
  },[E,cands,fp,ai.tools]);
  // Tự tạo briefing một lần cho mỗi dữ liệu + chính sách, chỉ khi quyền Claude đã có sẵn (không bật hộp xin quyền khi mở trang)
  useEffect(()=>{
    if(store.status==='loading'||ai.sample!==true||autoRef.current===fp)return;
    if(store.profile.briefings[fp])return;
    if(ai.perm!=='granted')return;
    autoRef.current=fp;runBrief(true);
  },[store.status,ai.sample,ai.perm,fp,!!store.profile.briefings[fp]]);

  const startInv=useCallback(async(companyId,flt,question,force)=>{
    const f={product:flt.product||'',channel:flt.channel||''};const lv=Store.get().profile.ledger_version||0;
    const key=[E.snap,companyId,f.product,f.channel,question||'',POLICY_V,LOGIC_V,lv].join('|');
    setTab('inv');
    if(lkRef.current.i){setInv({companyId,flt:f,question,status:'error',err:{code:'locked'},steps:[],key,ledgerVersion:lv});return;}
    if(invCtl.current&&invCtl.current.key===key)return; // đang chạy đúng yêu cầu này
    if(!force&&invCache.current.has(key)){const v=invCache.current.get(key);setInv({companyId,flt:f,question,status:'done',res:v.res,steps:v.steps||[],key,fromCache:true,ledgerVersion:lv});return;}
    if(invCtl.current)invCtl.current.abort();
    const ctl=new AbortController();ctl.key=key;invCtl.current=ctl;const steps=[];
    setInv({companyId,flt:f,question,status:'running',steps:[],key,ledgerVersion:lv});
    try{
      const res=await runInvestigation(E,{companyId,flt:f,question,signal:ctl.signal,hasTools:ai.tools,getProfile:()=>Store.get().profile,onStep:s=>{steps.push(s);setInv(x=>x&&x.key===key?{...x,steps:[...steps]}:x);}});
      invCache.current.set(key,{res,steps});
      try{const arr=JSON.parse(localStorage.getItem('bic-asst-inv-cache')||'[]').filter(x=>x.key!==key);arr.unshift({key,snap:E.snap,val:{res,steps},ev:E.bundle(refsInText(JSON.stringify(res))).records});localStorage.setItem('bic-asst-inv-cache',JSON.stringify(arr.slice(0,6)));}catch(e){}
      setInv(x=>x&&x.key===key?{...x,status:'done',res,steps}:x);
    }catch(e){setInv(x=>x&&x.key===key?{...x,status:e&&e.code==='cancelled'?'idle':'error',err:e}:x);}
    finally{if(invCtl.current===ctl)invCtl.current=null;}
  },[E,ai.tools]);
  const [askQ,setAskQ]=useState(null);
  useEffect(()=>{if(!req)return;if(req.kind==='inv')startInv(req.companyId,req.flt||{},'',false);else if(req.kind==='tab')setTab(req.tab);else if(req.kind==='ask'){setTab('chat');setAskQ({q:req.q,nonce:req.nonce});}},[req&&req.nonce]);

  const openN=store.profile.actions.filter(a=>a.status!=='Hoàn tất').length;
  const late=store.profile.actions.filter(a=>a.status!=='Hoàn tất'&&a.due_date&&a.due_date<todayVN()).length;
  const tabs=[['pri','Ưu tiên'],['inv','Phân tích'],['chat','Hỏi đáp'],['book','Sổ việc'],['data','Dữ liệu']];
  const panelRef=useRef(null);
  // Giữ tờ ghi chú thêm một nhịp khi đóng để nó trượt ra thay vì biến mất.
  const [vis,setVis]=useState(open);const [out,setOut]=useState(false);
  useEffect(()=>{if(open){setVis(true);setOut(false);return;}if(!vis)return;if(REDUCED){setVis(false);return;}setOut(true);const t=setTimeout(()=>{setVis(false);setOut(false);},230);return()=>clearTimeout(t);},[open]);
  const [tabsRef,tabInd]=useSlide('button[aria-selected="true"]',[tab,vis,openN,wide]);
  useEffect(()=>{if(open&&panelRef.current){const h=panelRef.current.querySelector('h2');h&&h.focus({preventScroll:true});}},[open]);
  return html`<aside class=${'asst'+(out?' out':'')} ref=${panelRef} hidden=${!vis} aria-labelledby="h-asst" onKeyDown=${e=>{if(e.key==='Escape'&&!ev&&!form)onClose();}}>
    <div class="asst-h">
      <div class="row"><h2 id="h-asst" tabIndex="-1" style=${{outline:'none'}}><span class="mk" aria-hidden="true"></span>Trợ lý điều hành</h2>
        <div style=${{display:'flex',gap:'6px'}}>
          <button type="button" class="ib wide-btn" onClick=${()=>setWide(!wide)} aria-pressed=${wide?'true':'false'}>${wide?'Thu hẹp':'Mở rộng'}</button>
          <button type="button" class="ib" onClick=${onClose}>${I.close}<span>Đóng</span></button></div></div>
      <div class="ctx"><span>Kỳ <b>${periodLabel(E.M.period)}</b></span><span>Phạm vi <b>${ctx.label}</b></span><span>${lkB&&lkI&&lkC?'Phân tích AI':'Claude'}: <b>${lkB&&lkI&&lkC?'đang hoàn thiện':ai.sample===null?'đang kiểm tra':!ai.sample?'không khả dụng':ai.lastOk?'đã gọi được lúc '+ai.lastOk.split(' ')[0]:ai.perm==='granted'?'đã cho phép':ai.perm==='denied'?'bị từ chối':'chưa gọi lần nào'}</b></span>${late?html`<span style=${{background:'var(--ko)',color:'#030719'}}><b>${late} việc quá hạn</b></span>`:null}</div>
    </div>
    <div class=${'asst-tabs'+(tabInd?' has-ind':'')} ref=${tabsRef} role="tablist" aria-label="Các phần của trợ lý"><span class="tab-ind" aria-hidden="true" style=${tabInd?{transform:'translateX('+tabInd.x+'px)',width:tabInd.w+'px',opacity:1}:{opacity:0}}></span>${tabs.map(([k,l])=>html`<button key=${k} type="button" role="tab" aria-selected=${tab===k?'true':'false'} onClick=${()=>setTab(k)}>${l}${k==='book'&&openN?html`<span class="n">${openN}</span>`:null}${k==='inv'&&inv&&inv.status==='running'?html`<span class="n" style=${{background:'var(--ko)'}}>…</span>`:null}</button>`)}</div>
    <div class="asst-b" role="tabpanel"><div class="apane" key=${tab}>
      ${tab==='pri'?html`<${PriorityTab} E=${E} rinfo=${rinfo} store=${store} ai=${lkB?{...ai,sample:false,locked:true}:ai} brief=${brief} runBrief=${runBrief} cancelBrief=${()=>briefCtl.current&&briefCtl.current.abort()} cands=${cands} ui=${ui} onAnalyze=${(id,f)=>{startInv(id,f,'',false);}} />`:null}
      ${tab==='inv'?html`<${InvTab} E=${E} inv=${inv} startInv=${startInv} cancelInv=${()=>invCtl.current&&invCtl.current.abort()} ui=${ui} ctx=${ctx} store=${store} />`:null}
      ${tab==='chat'?html`<${ChatTab} E=${E} ctx=${ctx} ui=${ui} store=${store} ai=${lkC?{...ai,sample:false,locked:true}:ai} chat=${chat} setChat=${setChat} ask=${askQ} onAsked=${()=>setAskQ(null)} />`:null}
      ${tab==='book'?html`<${BookTab} E=${E} store=${store} ui=${ui} />`:null}
      ${tab==='data'?html`<${DataTab} E=${E} store=${store} ai=${ai} ui=${ui} />`:null}
    </div></div>
    ${toast?html`<div role="status" class="okbox toastin" style=${{position:'absolute',left:'16px',right:'16px',bottom:'16px',boxShadow:'0 6px 20px rgba(0,0,0,.15)'}}>${toast}</div>`:null}
    <${KModal} open=${!!ev} onClose=${()=>setEv(null)} title=${ev?ev.title:''} id="h-ev"><${EvidenceList} E=${E} ids=${ev?ev.ids:[]} saved=${ev&&ev.saved} /><//>
    ${form?html`<${ActionForm} key=${form._k} E=${E} draft=${form} onClose=${saved=>{setForm(null);if(saved){ui.toast('Đã lưu việc vào sổ.');}}} />`:null}
  </aside>`;
}
