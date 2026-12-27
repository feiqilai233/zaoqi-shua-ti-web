// 课件在浏览器内解析，题目保存在当前浏览器；云端模型请求由当前页面直连。
const music=new Audio()
music.preload='none'
music.src='dusk.mp3'
let localTrack=null
music.loop=true
gain.value=localStorage.getItem('study.gain')??32
music.volume=Number(gain.value)/100
focusVolume.value=gain.value
gain.oninput=focusVolume.oninput=e=>{
 gain.value=focusVolume.value=e.target.value
 music.volume=Number(gain.value)/100
 try{localStorage.setItem('study.gain',gain.value)}catch{}
}
let soundOn=localStorage.getItem('study.fx')!=='off'
function soundLabel(){sfxSwitch.textContent='音效 · '+(soundOn?'开':'关');sfxSwitch.setAttribute('aria-pressed',soundOn)}
soundLabel()
function soundToggle(){soundOn=!soundOn;localStorage.setItem('study.fx',soundOn?'on':'off');soundLabel();if(soundOn)chime(true)}
function chime(ok){
 if(!soundOn)return
 const fx=new Audio(ok?'pop.wav':'soft.wav')
 fx.volume=ok?.45:.58;fx.play().catch(()=>{})
}
function musicLabel(){
 musicSwitch.textContent=(music.paused?'▷  播放':'Ⅱ  暂停')+(localTrack?'本地音乐':' Lo-fi')
 focusPlay.textContent=music.paused?'播放':'暂停'
 for(const el of [musicSwitch,focusPlay])el.setAttribute('aria-pressed',String(!music.paused))
}
function changeTrack(file){
 music.pause()
 if(localTrack)URL.revokeObjectURL(localTrack)
 localTrack=file?URL.createObjectURL(file):null
 music.src=localTrack||'dusk.mp3'
 musicName.textContent=file?file.name:'内置 Lo-fi'
 musicLabel()
}
musicFile.onchange=()=>{
 const file=musicFile.files[0]
 if(!file)return
 musicFile.value=''
 if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|m4a|flac|ogg|aac)$/i.test(file.name)){
  musicName.textContent='请选择音频文件，原曲目未更换。';return
 }
 changeTrack(file)
}
defaultTrack.onclick=()=>changeTrack(null)
music.onpause=music.onplay=musicLabel
musicLabel()
async function musicToggle(){
 try{
  if(music.paused)await music.play()
  else music.pause()
  musicLabel()
 }catch(e){
  if(e.name==='AbortError')return
  musicLabel();musicName.textContent='无法播放，请更换文件或使用浏览器支持的格式。'
  musicSwitch.textContent='重试播放音乐'
 }
}
function enrol(item){
 if(!item.bank.length)throw Error('暂无可用题目')
 state.custom.push(item)
 if(!save()){state.custom.pop();throw Error('浏览器存储已满，未保存本次题目。')}
 banks.push(item);return banks.length-1
}
let job=null
function showJob(){
 const area=document.getElementById('jobArea')
 const btn=document.getElementById('advanceBtn')
 if(!area||!job||job.index!==bi)return
 area.textContent=job.message
 if(!job.finished){
 const stop=document.createElement('button');stop.textContent='停止生成'
 stop.onclick=()=>{job.cancel=true;job.message='已停止，已生成的题目保留在我的题库。';job.finished=true;showJob()}
 area.append(stop)
 }
 if(btn&&pos===list.length-1&&order==='顺序练习')btn.textContent=job.finished?'查看成绩':'等待下一题'
}
function updateQueue(current){
 if(current!==job||bi!==current.index||!view.querySelector('#task')||order!=='顺序练习')return
 const bank=banks[bi].bank
 const loaded=new Set(list.map(x=>x.j))
 bank.forEach((q,j)=>{if(Paper.ready(q)&&!loaded.has(j))list.push({i:bi,j,q})})
 const p=document.querySelector('#task progress')
 if(p)p.max=list.length
 const counter=document.getElementById('taskCount')
 if(counter)counter.textContent=(pos+1)+' / '+list.length
 const button=document.getElementById('advanceBtn')
 if(button&&pos<list.length-1)button.textContent=list[pos].q.page===list[pos+1].q.page?'下一题 →':'下一页 →'
 remember();paintSheet();showJob()
}
async function cloudRun(all){
 if(job&&!job.finished){message.textContent='还有课件正在生成，请先在练习页停止生成或稍后再试。';return}
 if(!cloudProviders.includes(provider.value)){message.textContent='请先选择一个云端模型';return}
 const count=limitCount();if(!count)return
 pages[pageNo]=material.value
 const extract=purpose.value==='extract'
 if(extract){
  const doc=scanMaterial()
  if(doc.structured)return quickRun(all,doc)
 }
 const plan=pages.map((text,n)=>({text,n})).filter(({n})=>all||n===pageNo)
 const skipped=plan.filter(p=>p.text.replace(/\s/g,'').length<10).map(p=>p.n+1)
 const usable=plan.filter(p=>!skipped.includes(p.n+1))
 if(!usable.length){message.textContent='可读内容过少，请换一页或粘贴更多资料。';return}
 const name=materialFile.files[0]?.name||'粘贴资料'
 const subject=classNameInput.value.trim()||'我的课件',unit=chapterInput.value.trim()||name
 const remote=usable
 if(remote.length&&!authorizeSend(remote))return
 const current=job={index:-1,finished:false,cancel:false,message:''}
 controls.disabled=true
 const bank=[],seenHere=new Set(),problems=[]
 const item=describeBank({name:subject+' · '+unit+(all?'':' · 第 '+(pageNo+1)+' 页'),cat:'我的题库',icon:'AI',bank},subject,unit)
 try{
  for(const {text,n} of usable){
   if((current.index<0&&!trainer.open)||current.cancel)return

   current.message=message.textContent='正在处理第 '+(n+1)+' 页…'
   if(current.index>=0)showJob()
   const previousCount=bank.length
   const origin=extract?sourceKinds[4]:sourceKinds[2]
   let parsed
   try{
    const answer=await callCloud(buildInstruction(purpose.value,count),text)
    if((current.index<0&&!trainer.open)||current.cancel)return
    const doc=Paper.scan([answer],name,origin,true,n)
    const result=Paper.assemble(doc.records)
    parsed=result.bank
    if(result.issues.length||doc.issues.length)problems.push(n+1)
   }catch(e){if(!bank.length)throw e;problems.push(n+1);continue}
   if(!parsed.length){problems.push(n+1);continue}
   for(const q of parsed.slice(0,count)){
    const id=JSON.stringify([n,q.question,q.options])
    if(seenHere.has(id))continue
    seenHere.add(id)
    bank.push(q)
   }
   if(bank.length===previousCount)continue
   if(current.index<0){
    current.index=enrol(item)
    chapterInput.value=''
    trainer.close();if(bank.some(Paper.ready))start(current.index)
   }else{
    if(!save()){bank.length=previousCount;throw Error('存储空间不足，已保留成功写入的题目。')}
    if(!bank.slice(0,previousCount).some(Paper.ready)&&bank.some(Paper.ready))start(current.index)
    else updateQueue(current)
   }
  }
  if(!bank.length)throw Error('未识别到带明确答案的完整题目。请检查题目与选项排版。')
  const omitted=[...new Set([...skipped,...problems])]
  if(!bank.some(Paper.ready))start(current.index)
  current.message='模型结果请对照资料核实。'+(omitted.length?'部分内容未识别，页码 '+omitted.join('、'):'')
 }catch(e){current.message=message.textContent=e.message}
 finally{current.finished=true;controls.disabled=false;if(current.index>=0)showJob()}
}
let courseData=[],subjectNo=0
function buildCourses(){
 const map=new Map()
 banks.forEach((b,i)=>{
  if(!b.courseName||!b.unitName)return
  let c=map.get(b.courseName)
  if(!c){c={name:b.courseName,chapters:[]};map.set(b.courseName,c)}
  c.chapters.push({title:b.unitName,files:[b.name],upload:i})
 })
 return [...map.values()].map(c=>({...c,chapters:c.chapters.map(ch=>({...ch,count:banks[ch.upload].bank.filter(Paper.ready).length,materials:0}))}))
}
function uploadForCourse(s){classNameInput.value=courseData[s].name;trainer.showModal()}
async function semester(s=subjectNo){
 if(window.localReview?.available&&!buildCourses().length&&!arguments.length)return window.localReview.show()
 courseData=buildCourses()
 if(typeof s==='string')s=courseData.findIndex(a=>a.name===s)
 if(!courseData[s])s=0
 subjectNo=s
 if(!courseData.length){
  view.innerHTML='<section id="camp"><div class="maphead"><small>我的课程　/　浏览器本地</small><h1>还没有课程章节</h1></div><p>上传课件生成题目后，会自动按「科目 · 章节」归档在这里。题目与进度保存在当前浏览器，不会上传到本机服务。</p><button class="primary" onclick="trainer.showModal()">＋ 上传课件 · 生成章节</button></section>'
  return
 }
 const chosen=courseData[s]
 const stars=chosen.chapters.filter(c=>state.cleared?.[banks[c.upload].lesson]).length
 view.innerHTML='<section id="camp"><div class="maphead"><small>我的课程　/　浏览器本地</small><h1>'+esc(chosen.name)+'</h1>已通关 '+stars+' / '+chosen.chapters.length+' 个单元<progress max="'+chosen.chapters.length+'" value="'+stars+'"></progress></div>'+
 '<div class="row subjects">'+courseData.map((v,i)=>'<button class="'+(i===s?'on':'')+'" onclick="semester('+i+')">'+esc(v.name)+'</button>').join('')+'</div>'+
 '<p><small>章节来自你上传的课件与导入的题目，保存在当前浏览器；换设备可使用「学习备份」迁移。</small></p><button class="on uploadLesson" onclick="uploadForCourse('+s+')">＋ 上传本课新章节</button><div id="route"></div></section>'
 const route=document.getElementById('route')
 if(window.localReview?.available){
  const back=document.createElement('button')
  back.textContent='全部科目';back.className='on';back.onclick=window.localReview.show
  document.querySelector('#camp .subjects').prepend(back)
 }
 chosen.chapters.forEach((c,i)=>{
  const b=banks[c.upload]
  const done=b.bank.filter((_,j)=>scores[key(c.upload,j)]===true).length
  const won=!!state.cleared?.[b.lesson]
  const tile=document.createElement('article')
  tile.className='station'+(won?' cleared':'')
  tile.innerHTML='<div class="row"><span class="pin">'+(won?'★':String(i+1).padStart(2,'0'))+'</span><h3>'+esc(c.title)+(chosen.chapters.filter(t=>t.title===c.title).length>1?' · '+esc(b.name)+' #'+(i+1):'')+'</h3></div><small>'+c.count+' 道练习　·　已答对 '+done+' 题</small>'+
  '<div class="row"><button onclick="start('+c.upload+')">练课件</button><button class="primary" onclick="if(start('+c.upload+')!==false)expedition()">✦ '+(won?'再闯一次':'章节闯关')+'</button></div>'
  if(b.bank.length!==c.count){
   const audit=document.createElement('button')
   audit.className='on';audit.textContent='待核对 '+(b.bank.length-c.count)+' 题'
   audit.onclick=()=>Audit.open(c.upload)
   tile.append(audit)
   if(!c.count)tile.querySelector('button.primary').disabled=true
  }
  tile.title=c.files.join('\n');route.append(tile)
 })
 scrollTo(0,0)
}
function lesson(s,n,ai,game){
 const c=courseData[s]?.chapters[n]
 if(!c)return
 if(start(c.upload)!==false&&game)expedition()
}
async function nextChapter(){
 const b=banks[bi]
 await semester(b.courseName??b.courseIndex)
 if(!document.querySelector('#camp .station'))return
 const units=courseData[subjectNo].chapters
 const here=units.findIndex(c=>c.upload===bi)
 const c=units[here+1]
 if(here>=0&&c)lesson(subjectNo,here+1,false,true)
 else document.querySelector('#camp .maphead')?.insertAdjacentHTML('beforeend','<p>已到这门课的最后一个单元，可复习错题或换一门课。</p>')
}
