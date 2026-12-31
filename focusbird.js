// Original, non-speed-scored quiz flight game and user-adjustable gradual focus.
window.FocusRoutine=(()=>{
 const defaults=[5,8,12,15],dlg=document.getElementById('focusBreak')
 const validStages=v=>Array.isArray(v)&&v.length===4&&v.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=99&&(!i||n>=v[i-1]))
 let stage=defaults,enabled=false,seconds=45,level,answers,pending,last,interval,completed,baseline
 try{
  enabled=localStorage.getItem('study.focus')==='on'
  const rest=Number(localStorage.getItem('study.focus.rest')),saved=JSON.parse(localStorage.getItem('study.focus.sizes'))
  if(Number.isInteger(rest)&&rest>=1&&rest<=3600)seconds=rest
  if(validStages(saved))stage=saved
 }catch{}
 function reset(){level=0;answers=[];pending=false;completed=0;baseline=null;last=performance.now();clearInterval(interval)}
 reset()
 function snapshot(){if(enabled)return {stage,level,answers:answers.slice(),completed,baseline}}
 function restore(f){
  reset()
  if(!enabled||!f||!validStages(f.stage)||stage.join()!==f.stage.join()||!Number.isInteger(f.level)||f.level<0||f.level>3||
   !Number.isSafeInteger(f.completed)||f.completed<0||!Array.isArray(f.answers)||f.answers.length>99||
   !f.answers.every(a=>a&&typeof a.ok==='boolean'&&typeof a.hard==='boolean'&&Number.isFinite(a.time)&&a.time>=0))return
  level=f.level;answers=f.answers.slice();completed=f.completed;pending=answers.length>=stage[level]
  if(Number.isFinite(f.baseline?.avg)&&Number.isFinite(f.baseline?.accuracy))baseline=f.baseline
 }
 function paint(){
  const el=document.getElementById('focusProgress')
  if(el)el.textContent=enabled?'渐进专注 · 本组 '+answers.length+' / '+stage[level]+' 题'+(completed?' · 已完成 '+completed+' 组':''):'渐进专注关闭 · 可随时开启'
 }
 function answered(ok,q){
  if(!enabled||pending)return
  const now=performance.now(),before=last
  answers.push({ok,time:Math.max(0,now-last),hard:(q.choices?.length||0)>1||String(q.question).length>180})
  last=now;pending=answers.length>=stage[level];paint()
  return ()=>{answers.pop();pending=false;last=before;paint()}
 }
 function settings(){
  clearInterval(interval)
  dlg.innerHTML=`<h2>渐进专注</h2><p>先回想，再看解析。短休息可能缓解疲劳，题量可以按自己的节奏调整。</p>
  <label><input type="checkbox" id="gradualEnabled"> 开启渐进专注</label>
  <strong>每组题量</strong><div class="focusSizes">${stage.map((n,i)=>`<label>阶段 ${i+1}<input type="number" inputmode="numeric" min="1" max="99" value="${n}" required></label>`).join('')}</div>
  <small>每组 1–99 题，可填相同题量。最后一组的题量会沿用。</small>
  <label>每组休息 <select id="gradualRest"><option>30</option><option>45</option><option>60</option><option value="custom">自定义</option></select> 秒</label>
  <label id="customRestLabel">自定义秒数（1–3600）<input type="number" id="customRest" inputmode="numeric" min="1" max="3600" value="${seconds}"></label>
  <small>用时变长或错误增多时会建议减量。默认 5 → 8 → 12 → 15 仅供试用。</small><p role="alert" id="focusError"></p>
  <div class="row"><button class="primary" id="gradualSave">保存设置</button><button id="focusDefaults">恢复默认</button><button id="gradualClose">取消</button></div>`
  const field=id=>dlg.querySelector('#'+id),rest=field('gradualRest'),sizes=[...dlg.querySelectorAll('.focusSizes input')]
  dlg.oninput=()=>field('focusError').textContent=''
  field('gradualEnabled').checked=enabled
  rest.value=[30,45,60].includes(seconds)?String(seconds):'custom'
  rest.onchange=()=>field('customRestLabel').hidden=rest.value!=='custom';rest.onchange()
  field('focusDefaults').onclick=()=>{sizes.forEach((v,i)=>v.value=defaults[i]);rest.value='45';rest.onchange()}
  field('gradualSave').onclick=()=>{
   const next=sizes.map(v=>v.valueAsNumber),duration=rest.value==='custom'?field('customRest').valueAsNumber:Number(rest.value)
   if(!validStages(next)||!Number.isInteger(duration)||duration<1||duration>3600){
    field('focusError').textContent='题量请填从小到大的整数（可相同），休息时间为 1–3600 秒。';return
   }
   if(enabled!==field('gradualEnabled').checked||stage.join()!==next.join())reset()
   enabled=field('gradualEnabled').checked;seconds=duration;stage=next
   try{
    localStorage.setItem('study.focus.sizes',JSON.stringify(stage));localStorage.setItem('study.focus.rest',String(seconds))
    localStorage.setItem('study.focus',enabled?'on':'off')
   }catch{alert('设置仅在当前页面生效，请检查存储空间。')}
   remember();paint();dlg.close()
  }
  field('gradualClose').onclick=()=>dlg.close();dlg.showModal();dlg.scrollTop=0
 }
 function pauseBeforeAdvance(){
  if(!enabled||!pending)return false
  clearInterval(interval)
  const accuracy=answers.filter(x=>x.ok).length/Math.max(answers.length,1),avg=answers.reduce((n,a)=>n+a.time,0)/Math.max(answers.length,1),hard=answers.filter(a=>a.hard).length/Math.max(answers.length,1)
  const slower=baseline&&avg>baseline.avg*1.35&&avg>baseline.avg+3000
  const moreErrors=baseline&&accuracy<baseline.accuracy-.12
  const reason=moreErrors||accuracy<.65?'本组错误较多':slower||avg>75000?'本组用时较长':hard>.65?'长题或多选题较多':''
  const next=reason?Math.max(0,level-1):accuracy>=.8&&avg<45000?Math.min(stage.length-1,level+1):level
  let remaining=seconds
  dlg.innerHTML='<h2>小休息一下！</h2><p>本段 '+answers.length+' 题，正确率 '+Math.round(accuracy*100)+'%。休息不计分，你可以提前继续。</p><div id="restClock" class="restClock">'+remaining+' 秒</div><small>'+(reason?reason+'，':'')+'下一段建议 '+stage[next]+' 题。如觉得累，可主动减少题量。</small><div class="row"><button class="primary" id="restContinue">继续（可跳过休息）</button><button id="restLess">我累了，减少题量</button><button id="restStop">结束本轮</button></div>'
  let closed=false
  function done(target,stop=false){
   if(closed)return;closed=true;clearInterval(interval);level=target;baseline={avg,accuracy};answers=[];completed++;last=performance.now();pending=false;dlg.close()
   if(stop)finish();else{pos++;render()}
  }
  dlg.querySelector('#restContinue').onclick=()=>done(next)
  dlg.querySelector('#restLess').onclick=()=>done(Math.max(0,level-1))
  dlg.querySelector('#restStop').onclick=()=>done(level,true)
  dlg.oncancel=e=>{e.preventDefault();done(next)}
  dlg.showModal()
  interval=setInterval(()=>{remaining=Math.max(0,remaining-1);const el=document.getElementById('restClock');if(el)el.textContent=remaining?remaining+' 秒':'休息完成，准备好再继续';if(!remaining)clearInterval(interval)},1000)
  return true
 }
 dlg.addEventListener('close',()=>{clearInterval(interval);dlg.oncancel=null;dlg.oninput=null})
 return {reset,paint,answered,settings,pauseBeforeAdvance,snapshot,restore}
})();
window.BirdFlight=(()=>{
 const dlg=document.getElementById('birdPlay')
 let pool=[],n=0,selected=[],scope=null,graded=null,wrong=new Set(),locked=false,exam=null,sourceBank=-1,started=false,fx=true,context=null
 const answers=q=>q.choices||[q.answer],letters=a=>a.map(x=>String.fromCharCode(65+x)).join('、')
 const el=(id)=>document.getElementById(id)
 try{fx=localStorage.getItem('study.bird.fx')!=='off'}catch{}
 const drawing=(count)=>'<svg viewBox="0 0 320 132" aria-hidden="true"><rect width="320" height="132" rx="18" fill="#dff2ff"/><circle cx="260" cy="22" r="14" fill="#ffe190"/><path d="M0 111 Q55 79 110 112T220 108T320 109V132H0Z" fill="#b5dfb3"/><g fill="#fff" opacity=".9"><ellipse cx="48" cy="26" rx="24" ry="11"/><ellipse cx="65" cy="19" rx="15" ry="10"/><ellipse cx="146" cy="43" rx="24" ry="9"/></g><g class="birdSprite"><path d="M35 64 21 54 22 72 35 78" fill="#b47f38"/><ellipse cx="47" cy="70" rx="25" ry="20" fill="#ffca54"/><ellipse cx="43" cy="75" rx="13" ry="7" fill="#e4a23c"/><circle cx="61" cy="62" r="4" fill="#273b46"/><circle cx="62" cy="61" r="1.3" fill="#fff"/><path d="M69 65 81 69 69 72" fill="#e97836"/></g><path d="M103 66H211" stroke="#7699a3" stroke-dasharray="5 7" stroke-width="2"/>'+Array.from({length:count},(_,k)=>{const cols=count>4?2:1,rows=Math.ceil(count/cols),x=cols===1?245:222+(k%2)*48,y=10+Math.floor(k/cols)*Math.min(34,111/rows),w=cols===1?53:43,h=Math.min(30,108/rows-3);return '<g class="skyGate"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="#ecfff2" stroke="#629784" stroke-width="2"/><text x="'+(x+w/2)+'" y="'+(y+h/2+4)+'" text-anchor="middle" font-size="13" font-weight="bold" fill="#356553">'+String.fromCharCode(65+k)+'</text></g>'}).join('')+'</svg>'
 function effect(ok){
  if(!fx)return
  try{
   const C=window.AudioContext||window.webkitAudioContext
   if(!C)return
   context??=new C()
   if(context.state==='suspended')context.resume()
   const size=Math.round(context.sampleRate*.075),buffer=context.createBuffer(1,size,context.sampleRate),data=buffer.getChannelData(0)
   for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(size*(ok?.16:.3)))*.17
   const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain()
   source.buffer=buffer;filter.type='lowpass';filter.frequency.value=ok?2800:320;gain.gain.value=.28;source.connect(filter);filter.connect(gain);gain.connect(context.destination);source.start()
  }catch{}
 }
 const runs=()=>state.birdRuns||[]
 const same=r=>r.bi===sourceBank&&r.examId===exam&&r.reviewBank===scope
 function checkpoint(end=false){
  const before=state.birdRuns,others=runs().filter(r=>!same(r))
  const run={bi:sourceBank,examId:exam,reviewBank:scope,ids:pool.map(x=>key(x.i,x.j)),pos:n,
   missed:[...wrong],picks:selected.slice(),gradedWith:graded?.slice()||null}
  state.birdRuns=end?others:[run,...others]
  if(save())return true
  state.birdRuns=before
  return false
 }
 function resume(r=runs()[0]){
  if(!r)return
  if(r.bi<0)mistakes(false,r.reviewBank,r.examId)
  else start(r.bi,true,r.examId)
  open(r)
 }
 function open(saved){
  if(!list.length&&!saved)return
  if(job?.index===bi&&!job.finished)return alert('请先完成当前题目生成。')
  exam=examPractice;sourceBank=bi;scope=reviewBank
  const r=saved||runs().find(same)
  pool=r?r.ids.map(byKey):list.slice()
  n=r?.pos??0;wrong=new Set(r?.missed);selected=r?.picks.slice()||[];graded=r?.gradedWith||null
  if(!r&&!checkpoint())return
  started=true;dlg.showModal();draw()
 }
 function restart(){
  const old={n,wrong,selected,graded}
  n=0;wrong=new Set();selected=[];graded=null
  if(!checkpoint()){({n,wrong,selected,graded}=old);return}
  started=true;draw()
 }
 function updateFx(){const b=el('birdFx');if(b){b.textContent='音效 '+(fx?'开':'关');b.setAttribute('aria-pressed',String(fx))}}
 function toggleFx(){fx=!fx;try{localStorage.setItem('study.bird.fx',fx?'on':'off')}catch{};updateFx()}
 function draw(){
  locked=!!graded;dlg.scrollTop=0
  const q=pool[n].q,multi=answers(q).length>1
  dlg.innerHTML='<div class="row birdTop"><h2>笨鸟先飞</h2><button id="birdFx">音效</button><button id="birdLeave">返回刷题</button></div><div class="birdPath"><span>第 '+(n+1)+' / '+pool.length+' 关</span><progress max="'+pool.length+'" value="'+n+'" aria-label="飞行进度"></progress><span>★ '+(n-wrong.size+Number(wrong.has(key(pool[n].i,pool[n].j))))+'</span></div><div id="birdScene">'+drawing(q.options.length)+'</div><small>小鸟在答题门口等待；不计时间。'+(multi?'多选题，可选多扇门后确认。':'选择正确的门即可飞过！')+'</small><small class="birdSource">'+esc(q.source||banks[pool[n].i].name)+'</small>'+(q.passage?.length?'<details><summary>阅读材料</summary>'+q.passage.map(s=>'<p>'+esc(s)+'</p>').join('')+'</details>':'')+'<h3>'+esc(q.question)+'</h3><div id="birdDoors">'+q.options.map((x,k)=>'<button class="birdDoor" data-k="'+k+'" aria-pressed="false"><strong>'+letters([k])+'</strong> '+esc(x)+'</button>').join('')+'</div>'+(multi?'<button class="primary" id="birdSubmit" disabled>确认飞行</button>':'')+'<div id="birdResult" role="status" aria-live="polite"></div><button id="birdStop">结束本局</button>'
  el('birdStop').onclick=()=>{
   if(confirm('结束本局并放弃续玩位置？已答成绩和错题仍会保留。')&&checkpoint(true))dlg.close()
  }
  el('birdFx').onclick=toggleFx;updateFx();el('birdLeave').onclick=()=>dlg.close()
  el('birdDoors').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>select(k))
  el('birdScene').querySelectorAll('.skyGate').forEach((gate,k)=>gate.onclick=()=>select(k))
  const submit=el('birdSubmit');if(submit)submit.onclick=grade
  paintPicks()
  if(graded)feedback()
  else dlg.querySelector('.birdDoor')?.focus({preventScroll:true})
 }
 function select(k){
  if(locked||!Number.isInteger(k)||k<0||k>=pool[n].q.options.length)return
  const multi=answers(pool[n].q).length>1
  const before=selected
  selected=multi?(selected.includes(k)?selected.filter(x=>x!==k):[...selected,k].sort((a,b)=>a-b)):[k]
  if(multi&&!checkpoint())selected=before
  paintPicks()
  if(!multi)grade()
 }
 function paintPicks(){
  el('birdDoors').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(selected.includes(i))))
  el('birdScene').querySelectorAll('.skyGate').forEach((gate,i)=>gate.classList.toggle('pickedGate',selected.includes(i)))
  if(el('birdSubmit'))el('birdSubmit').disabled=!selected.length
 }
 function grade(){
  if(locked||!selected.length)return
  const {q,i,j}=pool[n],right=answers(q),ok=selected.join()===right.join()
  const token=key(i,j),marks=activeScores(),old=marks[token],wasWrong=wrong.has(token)
  if(!ok||!wasWrong)marks[token]=ok
  if(!ok)wrong.add(token)
  graded=right.slice()
  if(!checkpoint()){
   if(old===undefined)delete marks[token];else marks[token]=old
   if(!wasWrong)wrong.delete(token)
   graded=null;el('birdResult').textContent='未保存，请检查浏览器存储后重试。';return
  }
  locked=true;effect(ok);feedback()
  if(exam)StudyPlus.draw()
 }
 function feedback(){
  const q=pool[n].q,right=graded,ok=selected.join()===right.join()
  const star=ok&&!wrong.has(key(pool[n].i,pool[n].j))
  if(ok){
   if(star)el('birdScene').insertAdjacentHTML('beforeend','<b class="birdReward" aria-hidden="true">★ +1</b>')
   el('birdPlay').querySelector('progress').value=n+1
   if(star)el('birdPlay').querySelector('.birdPath span:last-child').textContent='★ '+(n+1-wrong.size)
  }
  el('birdScene').querySelectorAll('.skyGate').forEach((g,k)=>g.classList.toggle('openGate',right.includes(k)))
  const door=el('birdScene').querySelector('.openGate rect')
  if(door)el('birdScene').style.setProperty('--gate-y',(Number(door.getAttribute('y'))+Number(door.getAttribute('height'))/2-70)+'px')
  el('birdDoors').querySelectorAll('button').forEach((b,k)=>{b.disabled=true;if(right.includes(k))b.classList.add('good');else if(selected.includes(k))b.classList.add('bad')})
  if(el('birdSubmit'))el('birdSubmit').hidden=true
  el('birdScene').classList.add(ok?'birdPassed':'birdWait')
  const area=el('birdResult')
  area.innerHTML='<p class="'+(ok?'good':'bad')+'">'+(ok?(star?'★ 首次答对，收获一颗星！':'答对了，飞过答题门！'):'小鸟停在门前，再试一次。错题已保留。')+'<br>正确答案：'+letters(right)+'<br>'+esc(q.explanation||'暂无解析')+'</p><button class="primary" id="birdNext">'+(ok?(n+1===pool.length?'查看飞行报告':'下一道门 →'):'再试一次')+'</button>'
  el('birdNext').onclick=()=>{
   if(ok&&n+1===pool.length)return finishGame()
   const previous={n,selected,graded}
   if(ok)n++
   selected=[];graded=null
   if(!checkpoint()){({n,selected,graded}=previous);return}
   draw()
  }
  el('birdNext').focus({preventScroll:true});area.scrollIntoView({block:'nearest'})
 }
 function finishGame(){
  const first=pool.length-wrong.size
  const name=sourceBank<0?'错题重练':banks[sourceBank].name
  const undo=StudyPlus.record(name,'笨鸟先飞',first,pool.length,pool.length,exam)
  if(!checkpoint(true)){undo();return}
  started=false;dlg.scrollTop=0
  dlg.innerHTML='<div class="birdEnd"><h2>✦ 成功抵达！</h2><p>'+pool.length+' 道答题门全部通过</p><div class="scoreHero"><strong>'+Math.round(first/pool.length*100)+'%</strong><small>首次正确率</small></div><p>首次成绩 '+Math.round(first/pool.length*100)+' 分 · 获得 '+first+' 颗星</p><p>首次答对 '+first+' 题 · '+wrong.size+' 道错题留待重练</p><button class="primary" id="birdReview">刷错题</button><button id="birdAgain">再飞一次</button><button id="birdLeave">回到普通练习</button></div>'
  el('birdReview').onclick=()=>{dlg.close();mistakes(true,sourceBank<0?reviewBank:sourceBank,exam)}
  el('birdAgain').onclick=restart
  el('birdLeave').onclick=()=>dlg.close()
 }
 dlg.addEventListener('keydown',ev=>{
  if(!started||locked||ev.ctrlKey||ev.altKey||ev.metaKey)return
  const k=/^[1-8]$/.test(ev.key)?+ev.key-1:/^[a-h]$/i.test(ev.key)?ev.key.toUpperCase().charCodeAt(0)-65:-1
  if(k>=0&&k<pool[n].q.options.length){ev.preventDefault();select(k)}
 })
 dlg.addEventListener('close',()=>{started=false})
 return {open,resume}
})();
