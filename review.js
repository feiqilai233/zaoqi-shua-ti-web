// Optional course data is supplied only by the local preview or the private deployment.
window.localReview=(()=>{
 let pack,subjects=[]
 const hosted=document.querySelector('meta[name=study-edition]')?.content==='private'
 const unitsFor=s=>pack.units.filter(x=>x.courseName===s)
 const cardsFor=s=>pack.cards.filter(x=>x.subject===s)
 const count=units=>units.reduce((n,x)=>n+x.bank.length,0)
 const button=(label,fn,style='on')=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=label;b.className=style;b.onclick=fn
  return b
 }
 function entry(){
  const area=document.getElementById('reviewEntry')
  if(!area||!pack)return
  area.hidden=false
  area.innerHTML='<div><strong>今晚复习</strong><small>'+subjects.length+' 门课 · '+count(pack.units)+' 道客观题 · '+pack.cards.length+' 张复习卡</small></div>'
  area.append(button('选科目',show,'primary'))
 }
 function show(){
  if(!pack)return
  const lecture=pack.lecture
  view.innerHTML='<section id="personal"><div id="studyBanner"><small>月夜自习室　/　'+(hosted?'仅自己可见':'本机复习')+'</small><h2>今晚复习</h2><p>'+subjects.length+' 门课　·　'+count(pack.units)+' 道客观题　·　'+pack.cards.length+' 张卡</p><div class="row" id="resumeActions"></div></div><div id="subjects" class="grid"></div><small>首练时追加本科目的题库，已有成绩保留。进度存在当前浏览器。换设备前，请先导出学习备份。</small></section>'
  const actions=document.getElementById('resumeActions')
  if(state.flight)actions.append(button('继续闯关',()=>continueFlight()))
  if(state.cursor)actions.append(button('继续练习',()=>start(state.last,true)))
  actions.append(button('题库大厅',()=>home()))
  const ordered=lecture?[lecture.subject,...subjects.filter(x=>x!==lecture.subject)]:subjects
  for(const name of ordered){
   const units=unitsFor(name),cards=cardsFor(name)
   const tile=document.createElement('article')
   const current=lecture?.subject===name
   const pset=units.filter(u=>u.bank.some(q=>q.fileName===lecture?.file&&q.page))
   if(current)tile.className='highlight'
   tile.innerHTML='<h3>'+esc(name)+(current?'<span>新课件</span>':'')+'</h3><small>'+(units.length?units.length+' 个单元 · '+count(units)+' 道客观题 · ':'')+cards.length+' 张卡</small>'
   if(current){
    const row=document.createElement('div')
    row.className='lectureActions'
    row.append(button('复习课 · '+count(pset)+' 题',()=>pickLecture(units,pset),'primary'),button('讲义 '+lecture.pages.length+' 页',()=>readPage(1)))
    tile.append(row)
   }
   const actions=document.createElement('div')
   actions.className='lectureActions'
   if(units.length)actions.append(button('选章节练习或闯关',()=>{
    if(!StudyVault.append(units))return
    const saved=banks.find(x=>x.lesson===units[0].lesson)
    semester(saved.courseName)
   },current?'on':'primary'))
   if(cards.length)actions.append(button('翻卡复习',()=>flip(name)))
   tile.append(actions)
   document.getElementById('subjects').append(tile)
  }
  scrollTo(0,0)
 }
 function pickLecture(units,pset){
  if(!StudyVault.append(units))return
  view.innerHTML='<section id="courseMenu"><div class="row" id="courseTop"><h2>复习课 · 章节练习</h2></div><p>根据老师课件改编的练习，按课堂口径作答。解析可回看原页。老师的例题可单独翻卡。</p><div id="unitList"></div></section>'
  const top=document.getElementById('courseTop')
  top.prepend(button('选科目',show))
  const original=cardsFor(pack.lecture.subject).findIndex(c=>c.file===pack.lecture.file)
  if(original>=0)top.append(button('老师原题',()=>flip(pack.lecture.subject,original)))
  pset.forEach((unit,n)=>{
   const i=banks.findIndex(b=>b.lesson===unit.lesson)
   if(i<0)return
   const done=banks[i].bank.filter((q,j)=>scores[key(i,j)]===true).length
   const item=document.createElement('article')
   item.innerHTML='<h3>'+esc(unit.unitName.replace('复习课 · ',''))+'</h3><small>答对 '+done+' / '+unit.bank.length+' 题</small>'
   const row=document.createElement('div')
   row.className='lectureActions'
   row.append(button('练习',()=>start(i),'primary'),button('闯关',()=>{if(start(i)!==false)expedition()}),button('讲义',()=>readPage(pack.lecture.bounds[n])))
   item.append(row)
   document.getElementById('unitList').append(item)
  })
  scrollTo(0,0)
 }
 function readPage(page){
  const deck=pack?.lecture
  if(!deck||!deck.pages[page-1])return
  const modal=document.createElement('dialog')
  modal.id='pageReader'
  modal.setAttribute('aria-label','复习课讲义')
  document.body.append(modal)
  modal.onclose=()=>modal.remove()
  function renderPage(n){
   const chapter=deck.bounds.findIndex((x,k)=>x<=n&&n<deck.bounds[k+1])
   modal.innerHTML='<div class="row"><strong>'+esc(deck.sections[chapter])+'</strong><span>第 '+n+' / '+deck.pages.length+' 页</span></div><p></p><div class="row controls"></div>'
   modal.querySelector('p').textContent=deck.pages[n-1]
   const prev=button('上一页',()=>renderPage(n-1)),next=button('下一页',()=>renderPage(n+1))
   prev.disabled=n===1;next.disabled=n===deck.pages.length
   modal.querySelector('.row').append(button('关闭',()=>modal.close()))
   const jump=document.createElement('select')
   jump.setAttribute('aria-label','选择讲义页码')
   deck.pages.forEach((s,i)=>jump.add(new Option('第 '+(i+1)+' 页',i+1)))
   jump.value=n;jump.onchange=()=>renderPage(+jump.value)
   modal.querySelector('.controls').append(prev,jump,next)
   modal.scrollTop=0
  }
  renderPage(page);modal.showModal()
 }
 function reference(area,q){
  if(!pack?.lecture||q.fileName!==pack.lecture.file||!pack.lecture.pages[q.page-1])return
  area.append(button('回看讲义第 '+q.page+' 页',()=>readPage(q.page),'pageLink'))
 }
 function flip(subject,initial){
  const cards=cardsFor(subject),id='local-'+subjects.indexOf(subject)
  let index=initial??Math.min(cards.length-1,state.cardPositions?.[id]||0)
  function draw(){
   const q=cards[index]
   view.innerHTML='<section id="flash"><div class="row"><button id="backToSubjects">选科目</button><strong>'+esc(subject)+'</strong><small>'+(index+1)+' / '+cards.length+'</small></div>'+
    '<progress value="'+(index+1)+'" max="'+cards.length+'"></progress><p><small>'+esc(q.source)+'</small></p><h3>'+esc(q.front)+'</h3>'+
    '<div id="reveal"></div><div class="row" id="flipButtons"></div></section>'
   document.getElementById('backToSubjects').onclick=show
   const reveal=document.getElementById('reveal')
   reveal.append(button('翻开参考答案',()=>{
    reveal.innerHTML='<p class="reference">'+esc(q.back)+'</p><small>依据 · '+esc(q.file)+'。资料中的 AI 参考或推导请自行核对。</small>'
   },'primary'))
   const move=n=>{
    index=n
    state.cardPositions??={}
    state.cardPositions[id]=n
    save();draw()
   }
   const prev=button('上一张',()=>move(index-1))
   prev.disabled=index===0
   document.getElementById('flipButtons').append(prev,button(index===cards.length-1?'再来一轮':'下一张 →',()=>move((index+1)%cards.length)))
   scrollTo(0,0)
  }
  draw()
 }
 async function load(){
  if(!hosted&&location.origin!=='http://127.0.0.1:8873')return
  try{
   const res=await fetch(hosted?'/study-pack':'/local-review',{headers:{'X-Study-Request':'review'},cache:'no-store',redirect:'error'})
   if(!res.ok)throw Error()
   const data=await res.json()
   subjects=[...new Set([...data.units.map(u=>u.courseName),...data.cards.map(c=>c.subject)])]
   if(!subjects.length)return
   pack=data
   if((hosted||location.search==='?review')&&document.getElementById('reviewEntry')&&!document.querySelector('dialog[open]'))show()
   else entry()
  }catch{
   const area=document.getElementById('reviewEntry')
   if(hosted&&area){
    area.hidden=false
    area.textContent='课程暂未加载。请确认使用站点所属账号登录。'
    area.append(button('重新加载',load))
   }
  }
 }
 load()
 return {show,entry,reference,get available(){return !!pack}}
})()
