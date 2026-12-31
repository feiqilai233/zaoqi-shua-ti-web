// pass.v1 keeps its historical bank/question indices. Never reorder or splice banks.
const StudyVault=(()=>{
 const KEY='pass.v1', PREVIOUS='pass.v1.rollback', schema='web7/1'
 const fresh=()=>({version:2,layout:schema,custom:[],scores:{},last:0,cursors:{},cleared:{}})
 const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 const text=v=>typeof v==='string'&&v.trim().length>0
 const position=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length
 const requireValue=(ok,msg='备份结构或题目数据不完整')=>{if(!ok)throw Error(msg)}
 let lastRaw,base,blocked='',stale=false
 const safeReviver=(key,value)=>{
  if(/^(?:__proto__|prototype|constructor|key|api[_-]?(?:secret|key)|access[_-]?token|authorization|password|token|secret|credentials)$/i.test(key))
   throw Error('文件含不支持的敏感字段，已停止读取')
  return value
 }
 function indices(a,q,empty=false){
  return Array.isArray(a)&&(empty||a.length>0)&&a.every((x,k)=>position(x,q.options)&&(!k||x>a[k-1]))
 }
 function validCheck(v,q){
  requireValue(object(v)&&indices(v.initial,q,true)&&indices(v.selected,q)&&typeof v.note==='string'&&typeof v.at==='string'&&
   (v.status===''||Object.hasOwn(Paper.statuses,v.status)&&!['placeholder','subjective'].includes(v.status)),'核对记录无效')
 }
 function validQuestion(q){
  const stub=['placeholder','subjective'].includes(q?.reviewStatus)
  requireValue(object(q)&&text(q.question)&&Array.isArray(q.options)&&q.options.length<=8&&(stub?q.options.every(v=>typeof v==='string'):q.options.length>=2&&q.options.every(text)))
  if(q.reviewStatus!=null){
   requireValue(typeof q.reviewStatus==='string'&&Object.hasOwn(Paper.statuses,q.reviewStatus)&&q.answer===null&&Array.isArray(q.choices)&&!q.choices.length&&!q.verification,'待核对题不能自动判分')
  }else{
   requireValue(position(q.answer,q.options),'题目答案超出可选范围')
   if(q.choices!=null)requireValue(indices(q.choices,q)&&q.choices[0]===q.answer,'多选答案无效')
   if(q.verification!=null){
    validCheck(q.verification,q)
    requireValue(q.verification.selected.join()===q.choices?.join(),'修订答案不一致')
   }
  }
  if(q.locations!=null)requireValue(Array.isArray(q.locations)&&q.locations.every(text))
  if(q.evidence!=null)requireValue(Array.isArray(q.evidence)&&q.evidence.every(e=>object(e)&&text(e.method)&&text(e.where)&&typeof e.value==='string'&&(e.explanation==null||typeof e.explanation==='string')))
  if(q.passage!=null)requireValue(Array.isArray(q.passage)&&q.passage.every(x=>typeof x==='string'))
  for(const name of ['source','explanation','hint','origin','fileName','originalAnswer','basis'])
   requireValue(q[name]==null||typeof q[name]==='string')
 }
 function validate(s,layout='web'){
  requireValue(object(s)&&Array.isArray(s.custom)&&object(s.scores),'需要趁早刷题的学习备份')
  requireValue((s.version==null||s.version===2)&&(!s.layout||s.layout===schema),'不支持这个存档版本，原数据已保留')
  const seen=new Set()
  s.custom.forEach((b,i)=>{
   requireValue(object(b)&&text(b.name)&&Array.isArray(b.bank)&&b.bank.length)
   b.bank.forEach(validQuestion)
   b.cat='我的题库'
   if(!['自建','练','AI','导入'].includes(b.icon))b.icon='自建'
   b.courseName=String(b.courseName||'我的课程')
   b.unitName=String(b.unitName||b.name)
   b.lesson=String(b.lesson||'legacy-'+i)
   requireValue(!seen.has(b.lesson)&&!/^(?:__proto__|constructor|prototype)$/.test(b.lesson),'章节编号重复或无效')
   seen.add(b.lesson)
  })
  const all=base.concat(s.custom)
  s.cursors??={}
  s.cleared??={}
  s.last??=0
  requireValue(object(s.cursors)&&object(s.cleared)&&Object.values(s.cleared).every(v=>typeof v==='boolean'))
  if(!s.layout&&layout==='desk'){
   // Desktop bundled two extra banks before the original seven.
   const mapped={},reserved={}
   for(const [k,v] of Object.entries(s.scores)){
    requireValue(/^\d+_\d+$/.test(k)&&typeof v==='boolean')
    const [i,j]=k.split('_').map(Number)
    if(i<2)reserved[k]=v
    else mapped[(i-2)+'_'+j]=v
   }
   s.scores=mapped
   s.desktopArchive={scores:reserved}
   if(s.last<2){s.desktopArchive.cursor=s.cursor;s.desktopArchive.last=s.last;s.cursor=null;s.last=0}
   else s.last-=2
  }
  const bankAt=i=>{requireValue(position(i,all),'题库位置不匹配。若来自旧桌面版，请选择九库格式');return all[i].bank}
  const link=k=>{
   requireValue(/^\d+_\d+$/.test(k))
   const [i,j]=k.split('_').map(Number),bank=bankAt(i)
   requireValue(position(j,bank)&&Paper.ready(bank[j]),'进度中的题号与题库不匹配')
   return bank[j]
  }
  if(s.sampleChecks!=null){
   requireValue(object(s.sampleChecks))
   for(const [id,v] of Object.entries(s.sampleChecks)){
    requireValue(/^\d+_\d+$/.test(id)&&position(Number(id.split('_')[0]),base))
    validCheck(v,link(id))
   }
  }
  bankAt(s.last)
  for(const [k,v] of Object.entries(s.scores)){link(k);requireValue(typeof v==='boolean')}
  function session(c,i){
   requireValue(object(c)&&Number.isInteger(c.pos)&&c.pos>=0)
   if(i>=0){
    const bank=bankAt(i)
    c.ids??=bank.map((_,j)=>j)
    requireValue(Array.isArray(c.ids)&&c.ids.every(j=>position(j,bank)&&Paper.ready(bank[j]))&&new Set(c.ids).size===c.ids.length)
    requireValue(['顺序练习','随机练习','只练未做'].includes(c.order||'顺序练习'))
   }else requireValue(Array.isArray(c.ids)&&c.ids.every(link))
   requireValue(position(c.pos,c.ids)||(!c.ids.length&&!c.pos),'练习位置无效')
   const qAt=k=>{requireValue(/^\d+$/.test(k)&&position(+k,c.ids));return i<0?link(c.ids[k]):all[i].bank[c.ids[k]]}
   for(const field of ['attempts','drafts']){
    const items=c[field]??{}
    requireValue(object(items))
    for(const [k,a] of Object.entries(items)){
     const q=qAt(k),picked=field==='attempts'?a.chosen:a
     requireValue(Array.isArray(picked)&&picked.every(j=>position(j,q.options)))
     if(field==='attempts')requireValue(typeof a.ok==='boolean'&&(a.gradedWith==null||indices(a.gradedWith,q)))
    }
   }
  }
  if(s.cursor){session(s.cursor,s.last);s.cursors[s.last]=s.cursor}
  for(const [i,c] of Object.entries(s.cursors)){requireValue(/^\d+$/.test(i));session(c,+i)}
  if(s.review)session(s.review,-1)
  const exams=new Set()
  for(const plans of [s.examPlans,s.examArchive]){
   if(plans==null)continue
   requireValue(Array.isArray(plans),'考试卡片格式错误')
   for(const e of plans){
    requireValue(object(e)&&text(e.id)&&!exams.has(e.id)&&text(e.name)&&typeof e.when==='string'&&Number.isFinite(Date.parse(e.when))&&Array.isArray(e.banks)&&e.banks.every(i=>position(i,all))&&new Set(e.banks).size===e.banks.length,'考试卡片格式错误')
    exams.add(e.id);e.scores??={};e.cursors??={}
    requireValue(object(e.scores)&&object(e.cursors))
    for(const [k,v] of Object.entries(e.scores)){link(k);requireValue(typeof v==='boolean')}
    for(const [i,c] of Object.entries(e.cursors)){requireValue(/^\d+$/.test(i));session(c,+i)}
    if(e.review)session(e.review,-1)
   }
  }
  for(const owner of [s,...(s.examPlans||[]),...(s.examArchive||[])]){
   if(owner.bankReviews==null)continue
   requireValue(object(owner.bankReviews))
   for(const [i,c] of Object.entries(owner.bankReviews)){requireValue(/^\d+$/.test(i)&&position(+i,all));session(c,-1)}
  }
  if(s.practiceHistory!=null){
   requireValue(Array.isArray(s.practiceHistory)&&s.practiceHistory.every(r=>object(r)&&text(r.name)&&text(r.mode)&&typeof r.at==='string'&&Number.isFinite(Date.parse(r.at))&&[r.correct,r.answered,r.total].every(n=>Number.isSafeInteger(n)&&n>=0)&&r.correct<=r.answered&&r.answered<=r.total),'学习历史格式错误')
  }
  if(s.cardPositions!=null){
   requireValue(object(s.cardPositions)&&Object.values(s.cardPositions).every(n=>Number.isSafeInteger(n)&&n>=0))
  }
  function checkScope(run,ids){
   const exam=run.examId==null?null:s.examPlans?.find(e=>e.id===run.examId)
   requireValue(run.examId==null||exam,'闯关对应的考试不存在')
   requireValue(run.bi===-1||position(run.bi,all))
   requireValue(run.reviewBank==null||run.bi===-1&&position(run.reviewBank,all))
   const bank=run.bi<0?run.reviewBank:run.bi
   for(const id of ids){
    const i=Number(id.split('_')[0])
    requireValue((bank==null||bank===i)&&(!exam||exam.banks.includes(i)),'闯关题库不匹配')
   }
  }
  if(s.birdRuns!=null){
   requireValue(Array.isArray(s.birdRuns))
   const scopes=new Set()
   for(const r of s.birdRuns){
    requireValue(object(r)&&Array.isArray(r.ids)&&position(r.pos,r.ids)&&r.ids.every(link)&&new Set(r.ids).size===r.ids.length,'飞行题号或进度无效')
    checkScope(r,r.ids)
    const scope=JSON.stringify([r.examId,r.bi,r.reviewBank])
    requireValue(!scopes.has(scope)&&Object.hasOwn(r,'examId')&&Object.hasOwn(r,'reviewBank'))
    scopes.add(scope)
    const played=new Set(r.ids.slice(0,r.pos+1)),q=link(r.ids[r.pos])
    requireValue(Array.isArray(r.missed)&&r.missed.every(k=>played.has(k))&&new Set(r.missed).size===r.missed.length)
    requireValue(indices(r.picks,q,true)&&(r.gradedWith==null||indices(r.gradedWith,q)&&r.picks.length>0),'飞行选项无效')
    if(r.gradedWith&&r.picks.join()!==r.gradedWith.join())requireValue(r.missed.includes(r.ids[r.pos]))
   }
  }
  if(s.flight){
   const f=s.flight
   requireValue(Array.isArray(f.keys)&&f.keys.length>0&&f.keys.every(link))
   checkScope(f,f.keys)
   requireValue(['supply','question','retry','next','end'].includes(f.phase))
   requireValue(['index','hp','chain','points','round','shield','boost','hint','risk'].every(k=>Number.isSafeInteger(f[k])&&f[k]>=0))
   requireValue(f.index<=f.keys.length&&f.hp<=3&&f.round<=2&&Array.isArray(f.gear)&&f.gear.every(x=>typeof x==='string'))
   requireValue(Array.isArray(f.missed)&&f.missed.every(link)&&Array.isArray(f.picks)&&Array.isArray(f.removed))
   requireValue(Array.isArray(f.offers)&&f.offers.every(x=>Number.isInteger(x)&&x>=0&&x<6))
   if(f.phase!=='end')requireValue(f.index<f.keys.length&&f.hp>0)
   if(f.phase==='supply')requireValue(f.offers.length===3&&new Set(f.offers).size===3)
   if(f.phase==='question')requireValue(f.index<f.keys.length&&[...f.picks,...f.removed].every(x=>position(x,link(f.keys[f.index]).options)))
  }
  s.layout=schema
  s.version=2
  return s
 }
 function notice(msg){
  const area=document.getElementById('storageStatus')
  area.hidden=false
  area.querySelector('span').textContent=msg
 }
 function open(initial){
  base=initial.slice()
  try{
   lastRaw=localStorage.getItem(KEY)
   if(lastRaw==null)return fresh()
   const plain=JSON.parse(lastRaw,safeReviver)
   if(!plain.layout&&(plain.last>=base.length+(plain.custom?.length||0)||Object.keys(plain.scores||{}).some(k=>+k.split('_')[0]>=base.length+(plain.custom?.length||0))))
    throw Error('可能是旧桌面九库存档。请到学习备份核对格式后恢复')
   if(!plain.layout&&Object.keys(plain.scores||{}).length)
    notice('检测到早期存档。默认按网站七库读取，含四、六级的桌面存档请先在学习备份中选九库格式。')
   return validate(plain)
  }catch(e){
   blocked='原存档已受保护，暂停写入。'+(e instanceof SyntaxError?'JSON 无法解析，请从备份恢复。':e.message)
   notice(blocked)
   return fresh()
  }
 }
 function conflict(){
  stale=true
  notice('其他标签页已更新存档。本页暂停保存，重新加载后再继续。')
 }
 window.addEventListener('storage',e=>{if((e.key===KEY||e.key===null)&&e.newValue!==lastRaw)conflict()})
 function checkCurrent(){
  if(stale||localStorage.getItem(KEY)!==lastRaw){conflict();throw Error('存档已变化，请刷新后再试')}
 }
 function save(){
  if(blocked||stale){
   alert(blocked||'存档在其他标签页已更新，请刷新后再试。')
   return false
  }
  try{
   const next=JSON.stringify(state)
   checkCurrent()
   if(next!==lastRaw){localStorage.setItem(KEY,next);lastRaw=next}
   document.getElementById('storageStatus').hidden=true
   return true
  }catch{
   if(!stale)notice('本次更改未保存。浏览器存储不足或不可用，请先导出学习备份。')
   alert(stale?'其他标签页已修改学习记录，请刷新后继续。':'浏览器存储空间不足或不可用，本次更改未保存。')
   return false
  }
 }
 let candidate=null
 const input=id=>document.getElementById(id)
 function show(){
  generation++;candidate=null
  input('backupFile').value=''
  input('backupSummary').textContent=blocked||'导出包含题库、答题进度、错题、闯关、考试卡片和学习历史记录。音频文件不进入备份。请妥善保存含课程原文的文件。'
  input('restoreNow').disabled=true
  input('undoRestore').disabled=true
  input('readOriginal').disabled=!lastRaw
  try{input('undoRestore').disabled=localStorage.getItem(PREVIOUS)==null}catch{}
  input('transfer').showModal()
 }
 function download(){
  try{
   const data=blocked?JSON.parse(lastRaw,safeReviver):JSON.parse(JSON.stringify(state),safeReviver)
   const file=new Blob([JSON.stringify({format:'study.backup.1',created:new Date().toISOString(),data})],{type:'application/json'})
   const a=document.createElement('a')
   a.href=URL.createObjectURL(file)
   a.download='趁早刷题-'+new Date().toISOString().slice(0,10)+'.json'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }catch{input('backupSummary').textContent='无法导出原存档，请保留当前网站数据。'}
 }
 let generation=0
 async function inspect(source){
  const n=++generation
  candidate=null
  const report=input('backupSummary')
  input('restoreNow').disabled=true
  try{
   const file=input('backupFile').files[0]
   if(source==='file')requireValue(file&&file.size<=16*1024*1024,'请选择不超过 16 MB 的 JSON 学习备份')
   const raw=source==='file'?await file.text():source==='original'?lastRaw:localStorage.getItem(PREVIOUS)
   if(n!==generation)return
   const payload=JSON.parse(raw,safeReviver)
   requireValue(!payload?.format||payload.format==='study.backup.1','不支持这种备份格式')
   const obj=payload?.format?payload.data:payload
   const legacy=!obj?.layout
   const s=validate(obj,input('backupLayout').value)
   const vals=Object.values(s.scores)
   report.textContent=(source==='undo'?'回退到恢复前的记录\n':'待恢复的学习记录\n')+
    s.custom.length+' 个自建题库 · '+s.custom.reduce((n,b)=>n+b.bank.length,0)+' 道题 · 已练 '+vals.length+' · 错题 '+vals.filter(x=>!x).length+' · 已通关 '+Object.values(s.cleared).filter(Boolean).length+' 章\n'+
    '待核对 '+s.custom.reduce((n,b)=>n+b.bank.filter(q=>!Paper.ready(q)).length,0)+' 题 · 已核对 '+(Object.keys(s.sampleChecks||{}).length+s.custom.reduce((n,b)=>n+b.bank.filter(q=>q.verification).length,0))+' 题\n'+
    '考试 '+(s.examPlans?.length||0)+' 场 · 归档 '+(s.examArchive?.length||0)+' 场 · 笨鸟先飞 '+(s.birdRuns?.length||0)+' 局待续\n'+
    s.custom.slice(0,5).map(b=>b.name).join('、')+
    (legacy?'\n旧存档没有版本标识，请确认来源。桌面版四、六级记录会单独保留。':'')+
    '\n确认后替换本机学习记录，保留上一次恢复前的数据。'
   candidate=s
   input('restoreNow').disabled=false
  }catch(e){if(n===generation)report.textContent='无法恢复。'+(e instanceof SyntaxError?'JSON 文件损坏。':e.message)}
 }
 function restore(){
  if(!candidate||!confirm('确认用已预览的记录替换当前学习数据？'))return
  try{
   const next=JSON.stringify(candidate)
   checkCurrent()
   const undo=localStorage.getItem(PREVIOUS)
   localStorage.setItem(PREVIOUS,lastRaw??JSON.stringify(fresh()))
   try{
    checkCurrent()
    localStorage.setItem(KEY,next)
   }catch(e){
    // If the second write fails, preserve the pre-existing restore point as well.
    if(undo!==null&&localStorage.getItem(KEY)===lastRaw)localStorage.setItem(PREVIOUS,undo)
    throw e
   }
   lastRaw=next
   location.reload()
  }catch{
   input('backupSummary').textContent='恢复未完成，当前学习记录没有被替换。请检查空间或刷新后重试。'
  }
 }
 function reset(){generation++;candidate=null;input('restoreNow').disabled=true;input('backupSummary').textContent='来源已更改，请重新选择或读取记录。';input('backupFile').value=''}
 function append(units){
  const old=state.custom.length
  try{
   const checked=validate({custom:JSON.parse(JSON.stringify(units),safeReviver),scores:{},last:0})
   const existing=new Set(state.custom.map(b=>b.lesson))
   const additions=checked.custom.filter(b=>!existing.has(b.lesson))
   if(!additions.length)return true
   state.custom.push(...additions)
   if(!save()){state.custom.length=old;return false}
   banks.push(...additions)
   return true
  }catch{state.custom.length=old;alert('练习包格式不完整，未添加。');return false}
 }
 return {open,save,show,download,inspect,restore,reset,append}
})()
function save(){return StudyVault.save()}
