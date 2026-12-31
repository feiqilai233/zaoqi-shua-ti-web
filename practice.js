let order='顺序练习',attempts={},draftsByPos={},examPractice=null,reviewBank=null,finishSignature=''
const currentExam=()=>window.StudyPlus?.find(examPractice)
const activeScores=()=>currentExam()?.scores||scores
function start(i,resume=false,examId=null){
 examPractice=window.StudyPlus?.find(examId)?.banks.includes(i)?examId:null;reviewBank=null;finishSignature='';window.FocusRoutine?.reset()

 if(!banks[i].bank.some(Paper.ready)){if(!document.getElementById('camp'))home('我的题库');Audit.open(i);return false}
 bi=i
 const cur=currentExam()?currentExam().cursors?.[i]:state.cursors[i]||(resume&&state.last===i?state.cursor:null)
 paper=cur?cur.paper:''
 kind=cur?cur.kind:''
 order=cur?.order||'顺序练习'
 if(cur?.ids?.length){
 if(banks[i].courseName&&order==='顺序练习'&&!paper&&!kind){
  const shown=new Set(cur.ids)
  banks[i].bank.forEach((q,j)=>{if(Paper.ready(q)&&!shown.has(j))cur.ids.push(j)})
 }
 list=cur.ids.map(j=>({i,j,q:banks[i].bank[j]}));attempts=cur.attempts||{};draftsByPos=cur.drafts||{};pos=cur.pos;window.FocusRoutine?.restore(cur.focus);render()
 }else filter(cur?cur.pos:0)
}
function filter(p=0){
 finishSignature='';window.FocusRoutine?.reset()
 list=banks[bi].bank.map((q,j)=>({q,i:bi,j})).filter(({q,j})=>Paper.ready(q)&&(!paper||q.paper===paper)&&(!kind||q.type===kind)&&(order!=='只练未做'||!(key(bi,j) in activeScores())))
 if(order==='随机练习')for(let a=list.length-1;a>0;a--){
 const b=Math.floor(Math.random()*(a+1));[list[a],list[b]]=[list[b],list[a]]
 }
 attempts={};draftsByPos={};pos=p;render()
}
function byKey(id){
 const [i,j]=id.split('_').map(Number)
 return {i,j,q:banks[i].bank[j]}
}
function mistakes(reset=false,bankFilter=null,examId=null){
 bi=-1;reviewBank=Number.isInteger(bankFilter)?bankFilter:null
 examPractice=window.StudyPlus?.find(examId)?examId:null;finishSignature='';window.FocusRoutine?.reset()
 const e=currentExam(),owner=e||state
 const prev=!reset&&(reviewBank===null?owner.review:owner.bankReviews?.[reviewBank])
 const wrong=Object.keys(activeScores()).filter(id=>activeScores()[id]===false&&Paper.ready(byKey(id).q)&&(reviewBank===null||byKey(id).i===reviewBank)&&(!e||e.banks.includes(byKey(id).i)))
 const keep=prev?.ids?.some(id=>wrong.includes(id))&&prev.ids.every(id=>(reviewBank===null||byKey(id).i===reviewBank)&&(!e||e.banks.includes(byKey(id).i)))
 const ids=keep?[...new Set([...prev.ids,...wrong])].filter(id=>Paper.ready(byKey(id).q)&&(reviewBank===null||byKey(id).i===reviewBank)&&(!e||e.banks.includes(byKey(id).i))):wrong
 list=ids.map(byKey)
 pos=keep?Math.min(prev.pos,ids.length-1):0;attempts=keep?prev.attempts||{}:{};draftsByPos=keep?prev.drafts||{}:{}
 if(keep)window.FocusRoutine?.restore(prev.focus)
 if(!list.length){pos=0;if(reviewBank===null)owner.review=null;else if(owner.bankReviews)delete owner.bankReviews[reviewBank]}
 render()
}
function resetPractice(){if(bi<0)mistakes(true,reviewBank,examPractice);else filter()}
function retryCurrent(){mistakes(true,bi<0?reviewBank:bi,examPractice)}
function remember(){
 const details={pos,attempts,drafts:draftsByPos,focus:window.FocusRoutine?.snapshot()},exam=currentExam()
 if(bi<0){
  const c={...details,ids:list.map(x=>key(x.i,x.j))}
  const owner=exam||state
  if(reviewBank===null)owner.review=c
  else {(owner.bankReviews??={})[reviewBank]=c}
 }else{
  const c={...details,paper,kind,order,ids:list.map(x=>x.j)}
  if(exam){(exam.cursors??={})[bi]=c}
  else{state.last=bi;state.cursor=state.cursors[bi]=c}
 }
 return save()
}
function render(){
 const prior=document.querySelector('#task progress')?.position
 const wrong=bi===-1
 view.innerHTML=`<section class="study"><div class="row"><button onclick="home()">← 我的题库</button><h3 style="margin-right:auto">${wrong?(reviewBank===null?'错题重练':esc(banks[reviewBank].name)+' · 错题重练'):esc(banks[bi].name)}</h3>${list.length?'<button class="launch" onclick="expedition()">✦ 星际闯关</button><button class="launchBird" onclick="BirdFlight.open()">笨鸟先飞</button><button class="focusSettings" onclick="FocusRoutine.settings()">渐进专注</button>':''}${banks[bi]?.lesson?'<button onclick="semester(banks[bi].courseName??banks[bi].courseIndex)">章节地图</button>':''}<button onclick="resetPractice()">重新练习</button><button onclick="finish()">结束本轮</button></div>
 <div class="row">${wrong?'':'<select onchange="order=this.value;filter()">'+['顺序练习','随机练习','只练未做'].map(x=>'<option '+(x===order?'selected':'')+'>'+x+'</option>').join('')+'</select>'}</div><small id="jobArea"></small><details class="studyTools"><summary>题库工具</summary><div class="row"><button onclick="box.showModal()">批量导入</button><button onclick="trainer.showModal()">课件出题</button><button onclick="StudyVault.show()">学习备份</button></div></details><small id="examStudyName"></small><small id="focusProgress"></small><div id="task"></div></section>`
 if(!list.length){if(!wrong)remember();task.textContent=wrong?'目前没有待复习的错题。':'没有符合条件的题目，请切换练习模式或筛选条件。';return}
 const {q,i,j}=list[pos],multi=q.choices?.length>1
 document.getElementById('examStudyName').textContent=currentExam()?'本场考试：'+currentExam().name:'';window.FocusRoutine?.paint()
 remember()
 task.innerHTML=`<progress value="${pos+1}" max="${list.length}"></progress><p><small><span id="taskCount">${pos+1} / ${list.length}</span>　·　${multi?'多选题':q.options.join()==='正确,错误'?'判断题':'单选题'}　·　${esc(q.source||banks[i].name)} ${q.type==='真题听力'?'（暂无音频，仅供核对答案）':''}</small></p>
 ${q.passage?.length?'<details open><summary>阅读材料</summary>'+q.passage.map(s=>'<p>'+esc(s)+'</p>').join('')+'</details>':''}
 <h3>${esc(q.question)}</h3>${q.options.map((s,k)=>`<button class="opt" aria-pressed="false" onclick="pick(${k})">${String.fromCharCode(65+k)+'. '}${esc(s)}</button>`).join('')}
 ${multi?'<button class="primary" id="submitMulti" onclick="grade()" disabled>提交多选答案</button>':''}
 <p id="result" aria-live="polite"></p><button class="auditLink" onclick="Audit.open(${i},${j},true)">核对答案${banks[i].bank.some(x=>!Paper.ready(x))?' · 有待核对题':''}</button><div class="row"><button ${pos?'':'disabled'} onclick="pos--;render()">上一题</button><button id="advanceBtn" class="primary" onclick="advance()">${pos===list.length-1?'查看成绩':q.page&&list[pos+1]?.q.page!==q.page?'下一页 →':'下一题 →'}</button></div>`
 const bar=task.querySelector('progress')
 if(prior>0&&bar.position&&bar.position>prior&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  bar.classList.add('live')
  bar.animate([{transform:'scaleX('+(prior/bar.position)+')'},{transform:'scaleX(1)'}],{duration:280,easing:'ease-out'})
 }
 showJob()
 if(attempts[pos])feedback()
 else if(multi&&draftsByPos[pos]?.length){
  for(const k of draftsByPos[pos]){opts()[k].classList.add('picked');opts()[k].setAttribute('aria-pressed','true')}
  submitMulti.disabled=false
 }
 window.scrollTo(0,0)
}
const opts=()=>[...document.querySelectorAll('.opt')]
function pick(k){
 if(attempts[pos])return
 const el=opts()[k]
 el.setAttribute('aria-pressed',el.classList.toggle('picked'))
 if(list[pos].q.choices?.length>1){
  draftsByPos[pos]=opts().flatMap((x,n)=>x.classList.contains('picked')?[n]:[])
  submitMulti.disabled=!draftsByPos[pos].length
  remember()
 }
 else grade()
}
function grade(){
 if(attempts[pos])return
 const {q,i,j}=list[pos]
 const chosen=opts().flatMap((x,k)=>x.classList.contains('picked')?[k]:[])
 if(!chosen.length)return
 const ok=chosen.join()===(q.choices||[q.answer]).join()
 const marks=activeScores(),previous=marks[key(i,j)],draft=draftsByPos[pos]
 attempts[pos]={chosen,ok,gradedWith:(q.choices||[q.answer]).slice()};marks[key(i,j)]=ok;delete draftsByPos[pos]
 const undoFocus=window.FocusRoutine?.answered(ok,q)
 if(!remember()){
  undoFocus?.();if(previous==null)delete marks[key(i,j)]
  else marks[key(i,j)]=previous
  delete attempts[pos];if(draft)draftsByPos[pos]=draft
  result.textContent='本题未保存，请先检查存储或刷新页面。'
  if(!draft)opts().forEach(x=>{x.classList.remove('picked');x.setAttribute('aria-pressed','false')})
  return
 }
 chime(ok);feedback();paintSheet();reaction(task,ok);if(currentExam())window.StudyPlus?.draw()
}
function feedback(){
 const {q}=list[pos],{chosen,ok,gradedWith}=attempts[pos],right=q.choices||[q.answer]
 const previous=gradedWith||q.verification?.initial||right
 const changed=previous.join()!==right.join()
 opts().forEach((el,k)=>{el.disabled=true;el.classList.remove('picked');if(right.includes(k))el.classList.add('good');else if(chosen.includes(k))el.classList.add('bad')})
 if(right.length>1)submitMulti.hidden=true
 const label=a=>a.map(k=>String.fromCharCode(65+k)).join('')
 result.textContent=(ok?'回答正确':'已加入错题本')+'　你的答案 '+label(chosen)+'　正确答案 '+label(right)+'\n'+(q.explanation||'')
 if(changed)result.textContent='历史判分 · '+(ok?'答对':'答错')+'　你的答案 '+label(chosen)+'　当时答案 '+label(previous)+'\n修订后答案 '+label(right)+'。历史成绩保留，重练使用新答案。\n'+(q.explanation||'')
 if(q.verification)result.textContent+='\n人工核对 '+label(right)+'　'+q.verification.note
 if(q.originalAnswer)result.textContent+='\n原答案 '+q.originalAnswer
 if(q.basis&&q.basis!==q.explanation)result.textContent+='\n依据 · '+q.basis
 result.className=ok?'good':'bad'
 window.localReview?.reference(result,q)
}
function advance(){if(pos+1===list.length&&job?.index===bi&&!job.finished&&order==='顺序练习'){showJob();return}if(pos+1===list.length)return finish();if(window.FocusRoutine?.pauseBeforeAdvance())return;pos++;render()}
function finish(){
 window.scrollTo(0,0)
 const a=Object.values(attempts),correct=a.filter(x=>x.ok).length
 const missed=list.findIndex((_,n)=>!attempts[n]),name=bi<0?(reviewBank===null?'错题重练':banks[reviewBank].name+' · 错题重练'):banks[bi].name
 const rightLabel=a=>a.map(k=>String.fromCharCode(65+k)).join('、')
 const summary=list.map(({q},n)=>{
  const mark=attempts[n];if(!mark)return ''
  return '<details><summary>第 '+(n+1)+' 题 · '+(mark.ok?'答对':'答错')+' · '+esc(q.question.slice(0,66))+'</summary><h3>'+esc(q.question)+'</h3><p>你的答案 '+rightLabel(mark.chosen)+'　当时正确答案 '+rightLabel(mark.gradedWith||q.choices||[q.answer])+'</p><p>'+esc(q.explanation||'暂无解析')+'</p></details>'
 }).join('')
 view.innerHTML='<section class="study finishReport"><small>本轮练习'+(currentExam()?' · '+esc(currentExam().name):'')+'</small><h1>答对 '+correct+' / '+a.length+' 道已答题</h1><div class="scoreHero"><strong>'+(a.length?Math.round(correct/a.length*100)+'%':'—')+'</strong><small>正确率</small></div><p>已完成 '+a.length+' / '+list.length+' 题 · 百分制成绩 '+(list.length?Math.round(correct/list.length*100)+' 分（未答不计分）':'—')+'</p><p>答错 '+(a.length-correct)+' 题　·　未答 '+(list.length-a.length)+' 题</p><div class="row"><button class="primary" onclick="retryCurrent()">刷错题（本轮题库）</button>'+(missed<0?'':'<button onclick="pos='+missed+';render()">继续未答题</button>')+(banks[bi]?.lesson?'<button onclick="semester(banks[bi].courseName??banks[bi].courseIndex)">章节地图</button>':'')+'<button onclick="home()">返回我的题库</button>'+(!currentExam()?'<button onclick="mistakes()">全部错题重练</button>':'')+'<button onclick="StudyPlus.history()">学习历史</button></div><h3>作答回顾与解析</h3><div class="answerSummary">'+(summary||'<p>还没有作答。</p>')+'</div></section>'
 const signature=JSON.stringify([bi,examPractice,reviewBank,list.map(x=>key(x.i,x.j)),attempts])
 const undo=a.length&&finishSignature!==signature?window.StudyPlus?.record(name,bi<0?'错题重练':order,correct,a.length,list.length,examPractice):null
 if(missed<0){
  const exam=currentExam()
  if(bi<0){const owner=exam||state;if(reviewBank===null)owner.review=null;else if(owner.bankReviews)delete owner.bankReviews[reviewBank]}
  else if(exam)delete exam.cursors[bi]
  else {delete state.cursors[bi];if(state.last===bi)state.cursor=null}
 }
 if(save())finishSignature=signature;else undo?.()
 if(currentExam())window.StudyPlus?.draw()
}
