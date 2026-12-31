// 2026-12-30 local multi-exam workspace. Bank indices and pass.v1 are preserved.
window.StudyPlus=(()=>{
 const $=id=>document.getElementById(id), today=()=>new Date(), plans=()=>state.examPlans??[], label=a=>a.map(k=>String.fromCharCode(65+k)).join('、')
 let page=0, touchY=0, touchX=0, editing=null, monthOffset=0
 const nearest=()=>plans().slice().sort((a,b)=>Number(new Date(a.when)<Date.now())-Number(new Date(b.when)<Date.now())||new Date(a.when)-new Date(b.when))
 const chosen=()=>nearest()[Math.min(page,Math.max(0,plans().length-1))]
 function initial(){
  if(!state.examPlans){
   try{const old=JSON.parse(localStorage.getItem('study.exam')||'null')
    if(old&&typeof old.name==='string'&&Number.isFinite(Date.parse(old.when)))state.examPlans=[{id:'legacy-exam',name:old.name,when:old.when,banks:[],scores:{},cursors:{}}]
   }catch{}
   state.examPlans??=[]
  }
 }
 function find(id){return plans().find(x=>x.id===id)}
 function edit(id){
  const e=find(id);editing=e?.id??null
  $('examName').value=e?.name||''
  $('examTime').value=e?.when||''
  const area=$('examBanks');area.replaceChildren()
  banks.forEach((b,i)=>{
   const l=document.createElement('label'),cb=document.createElement('input')
   cb.type='checkbox';cb.value=i;cb.checked=e?.banks.includes(i)||false
   l.append(cb,document.createTextNode(b.name));area.append(l)
  })
  $('examDelete').hidden=!e
  $('examFormTitle').textContent=e?'编辑考试':'新增考试'
  $('editor').showModal()
 }
 function persist(next,previous){
  state.examPlans=next
  if(!save()){state.examPlans=previous;return false}
  return true
 }
 function inFlight(id,links=[]){
  const active=state.birdRuns?.some(r=>r.examId===id&&r.ids.some(k=>!links.includes(Number(k.split('_')[0]))))||
   state.flight?.examId===id&&state.flight.keys.some(k=>!links.includes(Number(k.split('_')[0])))
  if(active)alert('这场考试还有未结束的游戏，请先完成游戏再移除关联。')
  return active
 }
 function remove(){
  const e=find(editing)
  if(!e||inFlight(e.id)||!confirm('移除考试卡并归档本场成绩？可在学习历史恢复，题库仍保留。'))return
  const archive=state.examArchive||[]
  state.examArchive=[...archive,e]
  const old=plans()
  if(persist(old.filter(x=>x.id!==e.id),old)){
   page=Math.min(page,Math.max(0,plans().length-1));monthOffset=0;$('editor').close();draw();if(editing&&editing===examPractice)home()
  }else state.examArchive=archive
 }
 function submit(e){
  e.preventDefault()
  const name=$('examName').value.trim(),when=$('examTime').value
  if(!name||!Number.isFinite(Date.parse(when)))return
  const links=[...$('examBanks').querySelectorAll('input:checked')].map(x=>Number(x.value))
  const old=plans(),prev=find(editing),obj={id:prev?.id||globalThis.crypto?.randomUUID?.()||('exam-'+Date.now()+'-'+Math.random().toString(36).slice(2)),name,when,banks:links,scores:prev?.scores||{},cursors:prev?.cursors||{},review:prev?.review||null}
  if(prev&&inFlight(prev.id,links))return
  if(prev?.bankReviews)obj.bankReviews=prev.bankReviews
  if(persist(prev?old.map(x=>x.id===prev.id?obj:x):[...old,obj],old)){
   page=prev?Math.max(0,nearest().findIndex(x=>x.id===obj.id)):0;monthOffset=0;$('editor').close();draw();if(editing&&editing===examPractice)home()
  }
 }
 function move(n){if(!plans().length)return;page=Math.max(0,Math.min(plans().length-1,page+n));monthOffset=0;draw()}
 function resources(e){
  const el=document.createElement('div');el.className='examResources'
  const linked=e.banks.filter(i=>banks[i])
  const total=linked.reduce((n,i)=>n+banks[i].bank.filter(Paper.ready).length,0)
  const marks=Object.entries(e.scores||{}).filter(([k])=>linked.includes(Number(k.split('_')[0])))
  const correct=marks.filter(([,v])=>v===true).length
  const summary=document.createElement('small');summary.textContent='本场独立进度：已练 '+marks.length+' / '+total+' · 正确率 '+(marks.length?Math.round(correct/marks.length*100)+'%':'—');el.append(summary)
  if(total){
   const bar=document.createElement('progress');bar.max=total;bar.value=marks.length
   bar.setAttribute('aria-label','本场练习进度');el.append(bar)
  }
  linked.forEach(i=>{
   const b=document.createElement('button');b.textContent=banks[i].name;b.className='examResource'
   b.onclick=()=>start(i,true,e.id);el.append(b)
  })
  if(marks.some(([,v])=>v===false)){
   const b=document.createElement('button');b.textContent='刷本场错题';b.className='examResource';b.onclick=()=>mistakes(false,null,e.id);el.append(b)
  }
  if(!linked.length){const b=document.createElement('button');b.textContent='关联题库';b.onclick=()=>edit(e.id);el.append(b)}
  return el
 }
 function draw(){
  const all=nearest(),e=chosen();const clock=$('clockCard')
  clock.classList.add('examStack');clock.replaceChildren()
  const head=document.createElement('div');head.className='row examHead';head.innerHTML='<small>考试倒计时</small><button id="newExam" aria-label="新增考试">＋ 新增</button>';head.querySelector('button').onclick=()=>edit();clock.append(head)
  if(!e){
   const blank=document.createElement('div');blank.className='examSlide blankExam';blank.innerHTML='<h3>还没有考试</h3><p>添加考试时间，关联题库。</p><button class="primary" id="newFirstExam">设置考试</button>';blank.querySelector('button').onclick=()=>edit();clock.append(blank)
  }else{
   const deck=document.createElement('div');deck.className='examDeck';deck.tabIndex=0
   deck.setAttribute('aria-label','考试卡片，使用左右方向键切换');deck.addEventListener('keydown',ev=>{if(ev.target!==deck)return;if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();move(ev.key==='ArrowLeft'?-1:1);$('clockCard').querySelector('.examDeck')?.focus()}})
   deck.addEventListener('touchstart',ev=>{touchX=ev.changedTouches[0].clientX;touchY=ev.changedTouches[0].clientY},{passive:true})
   deck.addEventListener('touchend',ev=>{const dx=ev.changedTouches[0].clientX-touchX;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(ev.changedTouches[0].clientY-touchY))move(dx>0?-1:1)},{passive:true})
   if(all.length>1){const back=document.createElement('div');back.className='examBack';back.setAttribute('aria-hidden','true');deck.append(back)}
   const card=document.createElement('div');card.className='examSlide '+(new Date(e.when)<Date.now()?'pastExam':page===0?'urgentExam':'laterExam')
   card.innerHTML='<div class="row"><small>'+(page===0?'最近考试':'后续考试')+'</small><button id="modifyExam">编辑</button></div><h3>'+esc(e.name)+'</h3><div id="remaining" role="status"></div><small>'+esc(e.when.replace('T',' '))+'</small>'
   card.querySelector('button').onclick=()=>edit(e.id);card.append(resources(e));deck.append(card);clock.append(deck)
   const controls=document.createElement('div');controls.className='examPager';controls.innerHTML='<button aria-label="上一场考试">‹</button><small>'+Number(page+1)+' / '+all.length+' · 滑动切换</small><button aria-label="下一场考试">›</button>'
   const [prev,next]=controls.querySelectorAll('button');prev.disabled=page===0;next.disabled=page===all.length-1;prev.onclick=()=>move(-1);next.onclick=()=>move(1);clock.append(controls)
  }
  const date=e?new Date(e.when):today();date.setDate(1);date.setMonth(date.getMonth()+monthOffset)
  const y=date.getFullYear(),m=date.getMonth(),days=new Date(y,m+1,0).getDate(),empty=(new Date(y,m,1).getDay()+6)%7
  const month=$('monthCard');month.innerHTML='<div class="row"><button id="monthPrev" aria-label="上一月">‹</button><strong>'+y+' 年 '+(m+1)+' 月</strong><button id="monthNext" aria-label="下一月">›</button></div><div class="week">'+[...'一二三四五六日'].map(x=>'<small>'+x+'</small>').join('')+'<span></span>'.repeat(empty)+'</div><small>橙色框：考试日期</small><a style="display:block;margin-top:8px" href="calendar.html">查看趁早日历 ↗</a>'
  $('monthPrev').onclick=()=>{monthOffset--;draw()};$('monthNext').onclick=()=>{monthOffset++;draw()}
  const grid=month.querySelector('.week')
  for(let d=1;d<=days;d++){
   const day=new Date(y,m,d),items=all.filter(x=>new Date(x.when).toDateString()===day.toDateString())
   const span=document.createElement(items.length?'button':'span');span.textContent=d
   if(day.toDateString()===today().toDateString())span.classList.add('today')
   if(items.length){span.classList.add('target');span.title=items.map(x=>x.name).join('、');span.setAttribute('aria-label',d+' 日：'+span.title);span.onclick=()=>{page=all.indexOf(items[0]);monthOffset=0;draw()}}
   grid.append(span)
  }
  tick()
 }
 function tick(){
  const e=chosen(),r=$('remaining');if(!e||!r)return
  if(r.dataset.exam&&r.dataset.exam!==e.id)return draw()
  r.dataset.exam=e.id
  const s=Math.ceil((new Date(e.when)-Date.now())/1000)
  r.innerHTML=s<=0?'已到考试时间':'<span class="digits">'+Math.floor(s/86400)+'</span> 天 <span class="ticks">'+[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')+'</span>'
 }
 function hall(){view.innerHTML='<section class="hallPlaceholder"><small>公共题库 · 正在准备</small><h1>题库大厅</h1><p>考证、考公、考编的公共资料将在核实来源后整理上线。当前先使用自己的题库。</p><button class="primary" onclick="home(\'我的题库\')">前往我的题库 →</button></section>';window.scrollTo(0,0)}
 function history(){
  const d=$('studyHistory');d.replaceChildren()
  const row=document.createElement('div');row.className='row';row.innerHTML='<h2>学习历史</h2><button>关闭</button>';row.querySelector('button').onclick=()=>d.close();d.append(row)
  for(const run of state.birdRuns||[]){
   const btn=document.createElement('button'),bank=banks[run.bi]||banks[run.reviewBank]
   btn.textContent='继续飞行 · '+(find(run.examId)?.name||'普通练习')+' · '+(bank?.name||'全部题库')+(run.bi<0?'错题':'')+' · '+(run.pos+1)+' / '+run.ids.length
   btn.onclick=()=>{d.close();BirdFlight.resume(run)}
   d.append(btn)
  }
  for(const exam of state.examArchive||[]){
   const btn=document.createElement('button')
   btn.textContent='恢复考试卡 · '+exam.name
   btn.onclick=()=>{
    const archive=state.examArchive
    state.examArchive=archive.filter(e=>e!==exam)
    if(!persist([...plans(),exam],plans())){state.examArchive=archive;return}
    page=nearest().indexOf(exam);monthOffset=0;d.close();draw()
   }
   d.append(btn)
  }
  const items=state.practiceHistory||[]
  if(!items.length&&!state.birdRuns?.length&&!state.examArchive?.length){d.append(document.createTextNode('还没有完成的练习记录。'))}
  for(const item of items.slice().reverse()){
   const entry=document.createElement('article');const h=document.createElement('h3'),p=document.createElement('small')
   const exam=find(item.examId)||state.examArchive?.find(e=>e.id===item.examId)
   h.textContent=(exam?exam.name+' · ':'')+item.name;p.textContent=new Date(item.at).toLocaleString()+' · '+item.mode+' · '+item.correct+'/'+item.answered+' · '+(item.answered?Math.round(item.correct/item.answered*100)+'%':'—')+' · '+(item.total-item.answered)+' 未答'
   entry.append(h,p);d.append(entry)
  }d.showModal()
 }
 function record(name,mode,correct,answered,total,examId=null){
  state.practiceHistory??=[];const item={name,mode,correct,answered,total,examId,at:new Date().toISOString()};state.practiceHistory.push(item)
  return ()=>{const i=state.practiceHistory.indexOf(item);if(i>=0)state.practiceHistory.splice(i,1)}
 }
 function examScore(id,i,j,ok,retainWrong=false){
  const e=find(id);if(!e||!e.banks.includes(i))return ()=>{}
  e.scores??={};const k=key(i,j),old=e.scores[k]
  if(!retainWrong||old!==false)e.scores[k]=ok
  return ()=>{if(old===undefined)delete e.scores[k];else e.scores[k]=old}
 }
 function init(){
  initial()
  $('examForm').onsubmit=submit;$('examDelete').onclick=remove
  draw();setInterval(tick,1000)
 }
 return {init,draw,tick,edit,find,hall,history,record,examScore}
})()
StudyPlus.init()
