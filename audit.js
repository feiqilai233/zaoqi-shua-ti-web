// Corrections never change a question's index, source evidence or prior grades.
const Audit=(()=>{
 const modal=document.createElement('dialog')
 modal.id='answerAudit'
 modal.setAttribute('aria-labelledby','auditTitle')
 document.body.append(modal)
 let index,no,selected,fromTask
 const byId=id=>modal.querySelector('#'+id)
 const firstUnresolved=bank=>bank.findIndex(q=>!Paper.ready(q))
 const lettersOf=a=>a?.length?Paper.label(a):'无'
 function open(i,j,task=false){
  if(!banks[i]?.bank.length)return
  index=i;fromTask=task
  no=j??Math.max(0,firstUnresolved(banks[i].bank))
  draw();modal.showModal()
 }
 function draw(notice=''){
  const item=banks[index],q=item.bank[no]
  const current=Paper.ready(q)?q.choices||[q.answer]:[]
  const verified=q.verification
  const status=q.reviewStatus||verified?.status
  const essay=status==='subjective'
  const blocked=status==='placeholder'||essay
  const original=verified?verified.initial:current
  selected=current.slice()
  const details=(q.evidence||[]).map(e=>[e.method+'　'+(e.value||'未提供'),e.where,e.explanation&&e.explanation!==q.explanation?e.explanation:''].filter(Boolean).join(' · '))
  const evidence=[...new Set([q.source,q.declaredOrigin?'导入时标注 · '+q.declaredOrigin:'',...(q.locations||[]),...details,q.originalAnswer?'原答案　'+q.originalAnswer:'',q.explanation,q.basis!==q.explanation?q.basis:''].filter(Boolean))]
  const remaining=item.bank.filter(x=>!Paper.ready(x)).length
  const origin=q.origin||(index<7?'内置样题':'旧题库 · 未标注来源')
  modal.innerHTML='<div class="row"><h2 id="auditTitle">逐题核对</h2><button id="auditClose">关闭</button></div>'+
   '<small>'+esc(item.name)+'　'+(no+1)+' / '+item.bank.length+'　·　待核对 '+remaining+'</small>'+
   '<div class="row"><button id="auditPrev">上一题</button><button id="auditNext">下一题</button><button class="on" id="auditPending">下个待核对</button><button id="auditEssay">下道大题</button></div>'+
   '<p class="auditTag">'+esc(origin)+' · '+(verified?'已核对'+(status?'（原为'+Paper.statuses[status]+'）':''):(Paper.statuses[status]||'可练习'))+'</p>'+
   '<h3>'+esc(q.question)+'</h3><div id="auditOptions"></div>'+
   '<p id="auditEvidence">'+esc(evidence.join('\n'))+'</p>'+
   '<div id="auditValues"></div>'+
   (essay?'<p>大题仅供阅读和自评，保留原文与参考内容，不自动判分。</p>':blocked?'<p>占位题缺少完整内容。请补齐原文后重新导入，当前不参与判分。</p>':
    '<small>点选一个或多个答案。修订只影响后续作答，保留原答案、历史成绩和错题。</small>'+
    '<label>核对备注（可选）<input id="auditNote" maxlength="180" placeholder="例如，老师勘误第 3 页"></label>'+
    '<div class="row"><button class="primary" id="auditSave">确认并保存</button><button id="auditOriginal">选回初始答案</button></div>')+
   '<p role="status" id="auditMsg"></p>'
  byId('auditClose').onclick=()=>modal.close()
  function go(n){
   if(!blocked&&(selected.join()!==current.join()||byId('auditNote').value!==(verified?.note||''))&&!confirm('放弃本题未保存的修改？'))return
   no=n;draw()
  }
  byId('auditPrev').disabled=no===0;byId('auditPrev').onclick=()=>go(no-1)
  byId('auditNext').disabled=no===item.bank.length-1;byId('auditNext').onclick=()=>go(no+1)
  const essays=item.bank.map((x,j)=>x.reviewStatus==='subjective'?j:-1).filter(j=>j>=0)
  byId('auditEssay').hidden=!essays.length
  byId('auditEssay').onclick=()=>go(essays.find(j=>j>no)??essays[0])
  byId('auditPending').disabled=remaining===0
  byId('auditPending').onclick=()=>{
   const next=item.bank.findIndex((x,n)=>n>no&&!Paper.ready(x))
   go(next===-1?firstUnresolved(item.bank):next)
  }
  function refresh(){
   byId('auditValues').textContent='初始判分 '+lettersOf(original)+'　当前 '+lettersOf(current)+'　选中 '+lettersOf(selected)
   Array.from(byId('auditOptions').children).forEach((el,k)=>el.setAttribute('aria-pressed',selected.includes(k)))
   if(!blocked)byId('auditSave').disabled=!selected.length
  }
  q.options.forEach((value,k)=>{
   const el=document.createElement('button')
   el.type='button';el.textContent=letters[k]+'. '+value;el.disabled=blocked
   el.onclick=()=>{
    selected=selected.includes(k)?selected.filter(v=>v!==k):[...selected,k].sort((a,b)=>a-b)
    byId('auditMsg').textContent='';refresh()
   }
   byId('auditOptions').append(el)
  })
  if(!blocked){
   byId('auditNote').value=verified?.note||''
   byId('auditOriginal').disabled=!original.length
   byId('auditOriginal').onclick=()=>{selected=original.slice();refresh()}
   byId('auditSave').onclick=()=>commit(q,current,original,status||'')
  }
  refresh()
  byId('auditMsg').textContent=notice
  modal.scrollTop=0
 }
 function commit(q,current,initial,status){
  if(!selected.length||status==='placeholder')return
  const id=key(index,no),changed=current.join()!==selected.join()
  if(changed&&(state.flight?.keys.includes(id)||state.birdRuns?.some(r=>r.ids.includes(id)))){
   byId('auditMsg').textContent='本题在未结束的闯关中。请先完成这场闯关，再改答案。'
   return
  }
  const verification={initial,status,selected:selected.slice(),note:byId('auditNote').value.trim(),at:new Date().toISOString()}
  const before={...q},oldChecks=state.sampleChecks
  if(index<7)state.sampleChecks={...oldChecks,[id]:verification}
  Object.assign(q,{choices:verification.selected,answer:selected[0],verification})
  delete q.reviewStatus
  if(!save()){
   delete q.verification;delete q.choices;Object.assign(q,before)
   if(oldChecks)state.sampleChecks=oldChecks
   else delete state.sampleChecks
   byId('auditMsg').textContent='未保存，已保留修改前的答案。'
   return
  }
  if(fromTask&&document.querySelector('#task'))render()
  else if(document.getElementById('deck'))cards(view.querySelector('input[type=search]')?.value||'')
  else if(document.getElementById('camp'))semester(banks[index].courseName)
  draw('已保存，下次作答使用核对后的答案。')
  byId('auditMsg').scrollIntoView({block:'nearest'})
 }
 return {open}
})()

