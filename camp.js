// 课件在浏览器内解析，题目保存在当前浏览器；云端模型请求由当前页面直连。
const music=new Audio('dusk.mp3')
music.loop=true
gain.value=localStorage.getItem('study.gain')??32
music.volume=Number(gain.value)/100
gain.oninput=()=>{music.volume=Number(gain.value)/100;localStorage.setItem('study.gain',gain.value)}
let soundOn=localStorage.getItem('study.fx')!=='off'
function soundLabel(){sfxSwitch.textContent='音效 · '+(soundOn?'开':'关');sfxSwitch.setAttribute('aria-pressed',soundOn)}
soundLabel()
function soundToggle(){soundOn=!soundOn;localStorage.setItem('study.fx',soundOn?'on':'off');soundLabel();if(soundOn)chime(true)}
function chime(ok){
 if(!soundOn)return
 const fx=new Audio(ok?'pop.wav':'soft.wav')
 fx.volume=ok?.45:.58;fx.play().catch(()=>{})
}
async function musicToggle(){
 try{if(music.paused)await music.play();else music.pause()
 musicSwitch.textContent=music.paused?'▷  播放 Lo-fi':'Ⅱ  暂停 Lo-fi'
 musicSwitch.setAttribute('aria-pressed',!music.paused)
 }catch{musicSwitch.textContent='重试播放音乐'}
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
 while(list.length<bank.length){const j=list.length;list.push({i:bi,j,q:bank[j]})}
 const p=document.querySelector('#task progress')
 if(p)p.max=list.length
 const counter=document.getElementById('taskCount')
 if(counter)counter.textContent=(pos+1)+' / '+list.length
 const button=document.getElementById('advanceBtn')
 if(button&&pos<list.length-1)button.textContent=list[pos].q.page===list[pos+1].q.page?'下一题 →':'下一页 →'
 remember();paintSheet();showJob()
}
function parseQuestions(text){
 const oldP=pending,oldI=issues,oldS=seen
 pending=[];issues=[];seen=new Map()
 try{parseText(text,'云端');return pending.slice()}
 finally{pending=oldP;issues=oldI;seen=oldS}
}
async function cloudRun(all){
 if(job&&!job.finished){message.textContent='还有课件正在生成，请先在练习页停止生成或稍后再试。';return}
 if(!cloudProviders.includes(provider.value)){message.textContent='请先选择一个云端模型';return}
 const count=limitCount();if(!count)return
 pages[pageNo]=material.value
 const plan=pages.map((text,n)=>({text,n})).filter(({n})=>all||n===pageNo)
 const skipped=plan.filter(p=>p.text.replace(/\s/g,'').length<10).map(p=>p.n+1)
 const usable=plan.filter(p=>!skipped.includes(p.n+1))
 if(!usable.length){message.textContent='可读内容过少，请换一页或粘贴更多资料。';return}
 const name=materialFile.files[0]?.name||'粘贴资料'
 const courseName=classNameInput.value.trim()||'我的课件'
 const unitName=chapterInput.value.trim()||name
 const current=job={index:-1,message:'',finished:false,cancel:false}
 controls.disabled=true;message.textContent='正在向云端模型请求…'
 const bank=[],failures=[]
 const note=()=>skipped.length?' · 跳过文字不足页 '+skipped.slice(0,12).join('、'):''
 const baseInstruction=buildInstruction(purpose.value,count)
 try{
  for(const {n,text} of usable){
   const avoid=[]
   for(let k=0;k<count;k++){
    if(current.cancel)return
    current.message='云端模型正在生成第 '+(n+1)+' 页 · '+(k+1)+' / '+count+' 题'+note()
    if(!bank.length){if(!trainer.open)return;message.textContent=current.message}
    else showJob()
    let q
    try{
     const instruction=baseInstruction+(avoid.length?' 请勿重复以下已出题目：'+avoid.map(x=>x.slice(0,60)).join(' | '):'')
     const raw=await callCloud(instruction,text)
     const parsed=parseQuestions(raw)
     if(!parsed.length)throw Error('题目格式无法解析，请检查原文或模型返回')
     q=parsed[0]
    }catch(e){
     failures.push(n+1)
     if(failures.length>=3&&!bank.length)throw e
     if(usable.length===1&&!bank.length)throw e
     break
    }
    if(current.cancel||(!bank.length&&!trainer.open))return
    avoid.push(q.question)
    q.page=n+1;q.source='云端练习 · '+name+' · 第 '+q.page+' 页'
    bank.push(q)
    if(current.index<0){
     current.index=enrol({name:courseName+' · '+unitName+(all?'':' · 第 '+q.page+' 页'),cat:'我的题库',icon:'AI',bank,lesson:'upload/'+Date.now(),courseName,unitName})
     chapterInput.value=''
     trainer.close();controls.disabled=false;start(current.index)
    }else{
     if(!save()){bank.pop();throw Error('浏览器存储已满，已停止出题。')}
     updateQueue(current)
    }
   }
  }
  if(!bank.length)throw Error('未生成可用题目，请检查资料内容或模型返回格式。')
  current.message='已生成 '+bank.length+' 题 · 请对照原文复核'+note()+(failures.length?' · 未完整生成页 '+failures.join('、'):'')
 }catch(e){current.message=e.message;message.textContent=e.message}
 finally{current.finished=true;controls.disabled=false;if(job===current)showJob()}
}
let courseData=[],subjectNo=0
function buildCourses(){
 const map=new Map()
 banks.forEach((b,i)=>{
  if(!b.courseName||!b.unitName)return
  let c=map.get(b.courseName)
  if(!c){c={name:b.courseName,chapters:[]};map.set(b.courseName,c)}
  let ch=c.chapters.find(x=>x.title===b.unitName)
  if(!ch){ch={title:b.unitName,files:[],upload:i};c.chapters.push(ch)}
  ch.files.push(b.name);ch.upload=i
 })
 return [...map.values()].map(c=>({...c,chapters:c.chapters.map(ch=>({...ch,count:banks[ch.upload].bank.length,materials:0}))}))
}
function uploadForCourse(s){classNameInput.value=courseData[s].name;trainer.showModal()}
async function semester(s=subjectNo){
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
 '<p><small>章节来自你上传的课件与导入的题目，保存在当前浏览器；换设备请重新导入课件或批量导入题目。</small></p><button class="on uploadLesson" onclick="uploadForCourse('+s+')">＋ 上传本课新章节</button><div id="route"></div></section>'
 const route=document.getElementById('route')
 chosen.chapters.forEach((c,i)=>{
  const b=banks[c.upload]
  const done=b.bank.filter((_,j)=>scores[key(c.upload,j)]===true).length
  const won=!!state.cleared?.[b.lesson]
  const tile=document.createElement('article')
  tile.className='station'+(won?' cleared':'')
  tile.innerHTML='<div class="row"><span class="pin">'+(won?'★':String(i+1).padStart(2,'0'))+'</span><h3>'+esc(c.title)+'</h3></div><small>'+c.count+' 道练习　·　已答对 '+done+' 题</small>'+
  '<div class="row"><button onclick="start('+c.upload+')">练课件</button><button class="primary" onclick="start('+c.upload+');expedition()">✦ '+(won?'再闯一次':'章节闯关')+'</button></div>'
  tile.title=c.files.join('\n');route.append(tile)
 })
 scrollTo(0,0)
}
function lesson(s,n,ai,game){
 const c=courseData[s]?.chapters[n]
 if(!c)return
 start(c.upload)
 if(game)expedition()
}
function markChapter(){
 const b=banks[bi]
 if(!b?.lesson)return
 state.cleared=state.cleared||{}
 state.cleared[b.lesson]=true;save()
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
