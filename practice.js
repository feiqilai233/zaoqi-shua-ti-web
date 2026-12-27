let order='顺序练习',attempts={},draftsByPos={}
function start(i,resume=false){
 if(!banks[i].bank.some(Paper.ready)){if(!document.getElementById('camp'))home('我的题库');Audit.open(i);return false}
 bi=i
 const cur=state.cursors[i]||(resume&&state.last===i?state.cursor:null)
 paper=cur?cur.paper:''
 kind=cur?cur.kind:''
 order=cur?.order||'顺序练习'
 if(cur?.ids?.length){
 if(banks[i].courseName&&order==='顺序练习'&&!paper&&!kind){
  const shown=new Set(cur.ids)
  banks[i].bank.forEach((q,j)=>{if(Paper.ready(q)&&!shown.has(j))cur.ids.push(j)})
 }
 list=cur.ids.map(j=>({i,j,q:banks[i].bank[j]}));attempts=cur.attempts||{};draftsByPos=cur.drafts||{};pos=cur.pos;render()
 }else filter(cur?cur.pos:0)
}
function filter(p=0){
 list=banks[bi].bank.map((q,j)=>({q,i:bi,j})).filter(({q,j})=>Paper.ready(q)&&(!paper||q.paper===paper)&&(!kind||q.type===kind)&&(order!=='只练未做'||!(key(bi,j) in scores)))
 if(order==='随机练习')for(let a=list.length-1;a>0;a--){
 const b=Math.floor(Math.random()*(a+1));[list[a],list[b]]=[list[b],list[a]]
 }
 attempts={};draftsByPos={};pos=p;render()
}
function byKey(id){
 const [i,j]=id.split('_').map(Number)
 return {i,j,q:banks[i].bank[j]}
}
function mistakes(reset=false){
 bi=-1
 const prev=!reset&&state.review
 const wrong=Object.keys(scores).filter(id=>scores[id]===false&&byKey(id).q)
 const keep=prev?.ids?.some(id=>wrong.includes(id))
 const ids=keep?[...new Set([...prev.ids,...wrong])]:wrong
 list=ids.map(byKey)
 pos=keep?prev.pos:0;attempts=keep?prev.attempts||{}:{};draftsByPos=keep?prev.drafts||{}:{}
 if(!list.length)state.review=null
 render()
}
function remember(){
 const details={pos,attempts,drafts:draftsByPos}
 if(bi<0)state.review={...details,ids:list.map(x=>key(x.i,x.j))}
 else{
  state.last=bi
  state.cursor=state.cursors[bi]={...details,paper,kind,order,ids:list.map(x=>x.j)}
 }
 return save()
}
function render(){
 const prior=document.querySelector('#task progress')?.position
 const wrong=bi===-1
 view.innerHTML=`<section class="study"><div class="row"><button onclick="home()">← 大厅</button><h3 style="margin-right:auto">${wrong?'错题重练':esc(banks[bi].name)}</h3>${list.length?'<button class="launch" onclick="expedition()">✦ 闯关模式</button>':''}${banks[bi]?.lesson?'<button onclick="semester(banks[bi].courseName??banks[bi].courseIndex)">章节地图</button>':''}<button onclick="bi<0?mistakes(true):filter()">重新练习</button><button onclick="finish()">结束本轮</button></div>
 <div class="row">${wrong?'':'<select onchange="order=this.value;filter()">'+['顺序练习','随机练习','只练未做'].map(x=>'<option '+(x===order?'selected':'')+'>'+x+'</option>').join('')+'</select>'}</div><small id="jobArea"></small><div id="task"></div></section>`
 if(!list.length){if(!wrong)remember();task.textContent=wrong?'目前没有待复习的错题。':'没有符合条件的题目，请切换练习模式或筛选条件。';return}
 const {q,i,j}=list[pos],multi=q.choices?.length>1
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
 const previous=scores[key(i,j)],draft=draftsByPos[pos]
 attempts[pos]={chosen,ok,gradedWith:(q.choices||[q.answer]).slice()};scores[key(i,j)]=ok;delete draftsByPos[pos]
 if(!remember()){
  if(previous==null)delete scores[key(i,j)]
  else scores[key(i,j)]=previous
  delete attempts[pos];if(draft)draftsByPos[pos]=draft
  result.textContent='本题未保存，请先检查存储或刷新页面。'
  if(!draft)opts().forEach(x=>{x.classList.remove('picked');x.setAttribute('aria-pressed','false')})
  return
 }
 chime(ok);feedback();paintSheet();reaction(task,ok)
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
function advance(){if(pos+1===list.length&&job?.index===bi&&!job.finished&&order==='顺序练习'){showJob();return}if(pos+1===list.length)return finish();pos++;render()}
function finish(){
 const a=Object.values(attempts),correct=a.filter(x=>x.ok).length
 const missed=list.findIndex((_,n)=>!attempts[n])
 view.innerHTML=`<section class="study"><small>本轮练习</small><h1>答对 ${correct} / ${a.length} 道已答题</h1><p>答错 ${a.length-correct} 题　·　未答 ${list.length-a.length} 题</p>${missed<0?'':'<button onclick="pos='+missed+';render()">继续未答题</button>'}${banks[bi]?.lesson?'<button onclick="semester(banks[bi].courseName??banks[bi].courseIndex)">章节地图</button>':''}<button onclick="home()">返回大厅</button><button class="primary" onclick="mistakes()">全部错题重练</button></section>`
 if(missed<0){
  if(bi<0)state.review=null
  else {delete state.cursors[bi];if(state.last===bi)state.cursor=null}
  save()
 }
}
