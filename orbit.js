const expedition=(()=>{
 const panel=document.createElement('dialog')
 panel.id='orbit'
 panel.setAttribute('aria-label','星际闯关')
 document.body.append(panel)
 let pool,index,won,hp,chain,points,round,done,picks,total,missed,record
 const stars=Array.from({length:45},(_,i)=>'<circle cx="'+(i*113%720)+'" cy="'+(i*i*19%141)+'" r="'+(i%3*.5+.5)+'" fill="white" opacity=".56"/>').join('')
 let gear,shield,risk,boost,hint,offers=[],removed=[],phase
 function checkpoint(where){
  phase=where
  state.flight={bi,examId:examPractice,reviewBank,keys:pool.map(({i,j})=>key(i,j)),index,hp,chain,points,round,
   gear:[...gear],shield,risk,boost,hint,offers:[...offers],removed:[...removed],
   missed:[...missed],phase,picks:[...(picks||[])]}
  if(!save()){
   panel.close()
   return false
  }
  return true
 }
 function best(){
  try{localStorage.setItem('orbit.best.'+total,String(record))}catch{}
 }
 function restore(f){
  pool=f.keys.map(byKey);total=pool.length
  ;({index,hp,chain,points,round,gear,shield,risk,boost,hint,offers,removed,picks,phase}=f)
  won=index;missed=new Set(f.missed)
  record=Math.max(points,Number(localStorage.getItem('orbit.best.'+total)||0))
  panel.showModal()
  if(phase==='supply')return supply(true)
  if(phase==='end')return end()
  if(phase==='next'&&Math.floor(won*3/total)>round)return supply()
  question(phase==='question')
 }
 window.continueFlight=()=>{
  const f=state.flight
  if(!f)return
  if(f.bi<0)mistakes(false,f.reviewBank??null,f.examId)
  else start(f.bi,true,f.examId)
  restore(f)
 }
 const loot=[
 ['引力护盾','抵消下一次答错的伤害，错题仍保留。',()=>shield++],
 ['双倍引擎','接下来两次答对，获得双倍积分。',()=>boost+=2],
 ['维修舱','立即恢复一颗心，满血时改为获得护盾。',()=>{if(hp===3)shield++;else hp++}],
 ['跃迁契约','本局之后每题多得 100 分，但答错多扣一颗心。',()=>risk++],
 ['星图透镜','可以在作答前使用一次提示，排除一个错误选项。',()=>hint++],
 ['星尘宝箱','立即获得 120 分。',()=>{points+=120;record=Math.max(record,points);best()}]
 ]
 function supply(resume=false){
  const ids=loot.map((_,i)=>i).filter(i=>i!==3||!risk)
  for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
  if(!resume)offers=ids.slice(0,3)
  if(!checkpoint('supply'))return
  draw('<h2>'+(won?'航线补给':'选择初始装备')+'</h2><small>'+esc(banks[bi]?.name||'错题重练')+' · 随机三选一，本局生效</small>'+offers.map(i=>'<button class="relic" data-act="loot" data-item="'+i+'"><strong>✦ '+loot[i][0]+'</strong><small>'+loot[i][1]+'</small></button>').join(''))
 }
 const titles=['月球起航','穿越星环','星云守卫']
 const label=a=>a.map(k=>String.fromCharCode(65+k)).join('')
 function scene(){
 const x=35+won/total*494
 const boss=round===2
 return `<div class="hud"><strong>✦ 星际闯关</strong><span>第 ${round+1} 关 · ${titles[round]}</span><button class="miniAudio" data-act="music">${music.paused?"▷ 音乐":"Ⅱ 音乐"}</button><button class="miniAudio" data-act="fx">${soundOn?"音效开":"音效关"}</button><button data-act="leave">返回刷题 ×</button></div>
 <svg viewBox="0 0 720 142" width="100%" aria-hidden="true">${stars}
 <path d="M35 97 Q300 10 610 87" stroke="#b0daff" stroke-dasharray="5 9" stroke-width="2" fill="none"/>
 ${Array.from({length:Math.min(total,18)},(_,i)=>{let cx=35+494*(i+1)/Math.min(total,18);return '<circle cx="'+cx+'" cy="'+(97-146*(cx-35)/575*(1-(cx-35)/575))+'" r="6" fill="'+(i<won/total*Math.min(total,18)?'#ffce53':'#8096cb')+'"/>'}).join('')}
 <g transform="translate(625 73)"><g class="float">${boss?`<path d="M-44 18L-54 -37L-20 -23Q0 -34 20 -23L54 -37L44 18L22 38H-22Z" fill="#ee779e" stroke="#ffa9ba" stroke-width="4"/><rect x="-35" y="-13" width="70" height="31" rx="14" fill="#321f59"/><path d="M-24 -4L-8 5M24 -4L8 5" stroke="#ffde90" stroke-width="6"/>`:`<circle r="45" fill="${round?'#ffb878':'#a7ddff'}"/><circle cx="-17" cy="-18" r="10" fill="#182d6333"/><circle cx="17" cy="13" r="15" fill="#182d6333"/><ellipse rx="73" ry="14" stroke="#fff0c4" stroke-width="6" fill="none" transform="rotate(-21)"/>`}</g></g>
 <g class="ship" transform="translate(${x} ${97-146*(x-35)/575*(1-(x-35)/575)})"><g class="float">
 <path class="plume" d="M-16 -8L-40 0L-16 8" fill="#ffbf44"/><path d="M-18 -7L-25 -23L9 -12V12L-25 23L-18 7" fill="#ff7862"/>
 <path d="M-21 -11Q11 -26 39 0Q11 26 -21 11Z" fill="white"/><circle r="15" fill="#3961a3"/><path d="M-10 3V-9L-4 -5H4L10 -9V3Q10 10 0 10T-10 3" fill="#ffcb78"/><path d="M-4 0v4M4 0v4" stroke="#222646" stroke-width="2"/></g></g></svg>
 <div class="hud"><span class="life">${'♥'.repeat(hp)}${'♡'.repeat(3-hp)}</span><span>${won} / ${total} 命中</span><span>${chain} 连击</span><span>★ ${points} 分</span></div>`
 }
 function draw(body){
 panel.innerHTML='<div class="space">'+scene()+'</div><div class="play">'+body+'</div>'
 panel.scrollTop=0
 }
 function launch(fresh=false){
 if(!list.length)return
 if(job?.index===bi&&!job.finished){alert('还有章节题目正在生成。请等待完成或先停止生成。');return}
 const prev=state.flight
 if(!fresh&&prev&&prev.bi===bi&&(prev.examId??null)===examPractice&&(prev.reviewBank??null)===reviewBank)return restore(prev)
 if(!fresh&&prev&&!confirm('另一场闯关还没结束。开始新一局将替换旧航程，学习成绩会保留。继续吗？'))return
 removed=[];offers=[];picks=[]
 pool=[...list]
 for(let k=pool.length-1;k>0;k--){
 const j=Math.floor(Math.random()*(k+1));[pool[j],pool[k]]=[pool[k],pool[j]]
 }
 total=pool.length
 gear=[];shield=risk=boost=hint=0;hp=3;index=won=round=chain=points=0;missed=new Set()
 record=Number(localStorage.getItem('orbit.best.'+total)||0)
 if(!panel.open)panel.showModal()
 supply()
 }
 function question(resuming=false){
 round=Math.min(2,Math.floor(won*3/total))
 done=false
 if(!resuming){picks=[];removed=[]}
 if(!checkpoint('question'))return
 const {q,i}=pool[index]
 draw(`<div class="gear">${esc(gear.join(" · "))}　|　护盾 ×${shield}　双倍 ×${boost}　${risk?'跃迁契约生效　':''}${hint?'<button data-act="hint">排除一项 ×'+hint+'</button>':''}</div><small>${esc(q.source||banks[i].name)} · ${q.choices?.length>1?'多选':q.options.join()==='正确,错误'?'判断':'单选'}　答对前进，答错扣一颗心并重试。连击加分！</small>
 ${q.type==='真题听力'?'<p>暂无听力音频，仅供核对。</p>':''}
 ${q.passage?.length?'<details open><summary>阅读材料</summary>'+q.passage.map(s=>'<p>'+esc(s)+'</p>').join('')+'</details>':''}
 <h3>${esc(q.question)}</h3>${q.options.map((s,k)=>`<button class="choice" aria-pressed="false" data-k="${k}">${label([k])+'. '}${esc(s)}</button>`).join('')}
 ${q.choices?.length>1?'<button data-act="fire" class="primary" disabled>确认发射</button>':''}<div id="impact" role="status"></div>`)
 panel.querySelectorAll('.choice').forEach((el,k)=>{
  if(removed.includes(k)){el.disabled=true;el.style.opacity=.35}
  if(picks.includes(k))el.setAttribute('aria-pressed','true')
 })
 const submit=panel.querySelector('[data-act=fire]')
 if(submit)submit.disabled=!picks.length
 }
 function fire(){
 if(done||!picks.length)return
 done=true
 const {q,i,j}=pool[index],right=q.choices||[q.answer],ok=label(picks)===label(right)
 const gain=(100+Math.min(chain,5)*20+100*risk)*(boost?2:1)
 const guarded=!ok&&shield>0
 chime(ok)
 if(ok){boost=Math.max(0,boost-1);won++;chain++;points+=gain;index++}
 else{if(guarded)shield--;else hp=Math.max(0,hp-1-risk);chain=0;missed.add(key(i,j))}
 // Keep errors for deliberate review even after the immediate retry.
 if(!ok||!missed.has(key(i,j)))activeScores()[key(i,j)]=ok
 if(currentExam())StudyPlus.draw()
 if(hp&&won===total&&banks[bi]?.lesson&&pool.length===banks[bi].bank.filter(Paper.ready).length)
  state.cleared[banks[bi].lesson]=true
 if(!checkpoint(!hp||won===total?'end':ok?'next':'retry'))return
 if(points>record){record=points;best()}
 const before=panel.querySelector('.ship').transform.baseVal.consolidate().matrix
 panel.querySelector('.space').innerHTML=scene()
 const ship=panel.querySelector('.ship'),after=ship.transform.baseVal.consolidate().matrix
 if(ok&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  ship.animate([{transform:'translate('+before.e+'px,'+before.f+'px)'},{transform:'translate('+after.e+'px,'+after.f+'px)'}],{duration:420,easing:'ease-out'})
 panel.querySelectorAll('.choice').forEach((el,k)=>{
 el.disabled=true
 if(right.includes(k))el.classList.add('hit')
 else if(picks.includes(k))el.classList.add('miss')
 })
 const btn=panel.querySelector('[data-act=fire]')
 if(btn)btn.hidden=true
 const effect=panel.querySelector('#impact')
 const tip=q.hint||q.explanation?.split('\n').find(x=>x.startsWith('易错'))?.replace(/^易错\s*/, '')||'检查题干中的条件，再比较相近选项。'
 const explanation=(ok?q.explanation||'':(q.explanation||'').split('\n').filter(x=>!x.startsWith('易错')).join('\n'))+
  (q.verification?'\n人工核对 '+label(right)+'　'+q.verification.note:'')+
  (q.originalAnswer?'\n原答案 '+q.originalAnswer:'')+(q.basis&&q.basis!==q.explanation?'\n依据 · '+q.basis:'')

 effect.innerHTML=`<p class="${ok?'hit':'miss'}">${ok?'命中！ +'+gain+' 分':(guarded?'护盾抵消伤害':'失去 '+(1+risk)+' 颗心')+'，已加入错题本'}　你的答案 ${label(picks)}　正确答案 ${label(right)}${ok?'':'\n提示 · '+esc(tip)}\n${esc(explanation||'')}</p><button class="primary" data-act="next">${!hp||won===total?'查看战绩':!ok?'再次挑战':Math.floor(won*3/total)>round?'进入下一关 →':'下一题 →'}</button>`
 window.localReview?.reference(effect.querySelector('p'),q)
 reaction(panel.querySelector('.play'),ok)
 effect.scrollIntoView({block:'nearest'})
 }
 function end(){
 state.flight=null;save()
 draw(`<h2 class="medal">${hp?'★ 成功抵达终点！':'护盾耗尽，本次航行结束'}</h2><p>得分 ${points}　·　同题量最高 ${record} 分</p><p>完成 ${won} / ${total} 题，${missed.size} 道失误题已留在错题本。\n普通练习仍停在第 ${pos+1} 题。</p>${banks[bi]?.lesson&&hp?'<button class="primary" data-act="continue">下一单元 →</button> ':''}<button class="on" data-act="again">再来一局</button> ${banks[bi]?.lesson?'<button data-act="map">章节地图</button>':''}<button data-act="leave">回到原题</button>`)
 }
 panel.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const act=b.dataset.act
 if(act==='music'){musicToggle().then(()=>b.textContent=music.paused?'▷ 音乐':'Ⅱ 音乐');return}
 if(act==='fx'){soundToggle();b.textContent=soundOn?'音效开':'音效关';return}
 if(act==='loot'){const item=loot[Number(b.dataset.item)];gear.push(item[0]);item[2]();return question()}
 if(act==='continue'){panel.close();return nextChapter()}
 if(act==='map'){panel.close();return semester(banks[bi].courseName??banks[bi].courseIndex)}
 if(act==='hint'&&hint&&!done){
 const q=pool[index].q,keys=q.choices||[q.answer]
 const el=[...panel.querySelectorAll('.choice')].find((x,j)=>!keys.includes(j)&&!picks.includes(j)&&!x.disabled)
 if(el){el.disabled=true;el.style.opacity=.35;removed.push(Number(el.dataset.k));hint--;checkpoint('question');b.textContent='排除一项 ×'+hint;b.disabled=!hint}
 return
 }
 if(act==='leave')return panel.close()
 if(act==='again')return launch(true)
 if(act==='next'){
 if(!hp||won===total)return end()
 if(Math.floor(won*3/total)>round)return supply()
 return question()
 }
 if(act==='fire')return fire()
 if(done||!b.hasAttribute('data-k'))return
 const k=Number(b.dataset.k)
 picks=picks.includes(k)?picks.filter(v=>v!==k):[...picks,k].sort((a,b)=>a-b)
 b.setAttribute('aria-pressed',picks.includes(k))
 if(pool[index].q.choices?.length>1){panel.querySelector('[data-act=fire]').disabled=!picks.length;checkpoint('question')}
 else fire()
 }
 return launch
})()
