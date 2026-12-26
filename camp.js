// Personal study data is requested only from this machine, never bundled with the site.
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
async function studyCall(path,data={}){
 let r
 try{r=await fetch('http://127.0.0.1:8767/'+path,{method:'POST',headers:{'X-Study':'1'},body:data instanceof Blob?data:JSON.stringify(data)})}
 catch{throw Error('网页版不含本机推理与课件解析服务；如需本机 AI 逐页出题和期末章节地图，请在电脑上双击「启动网站.cmd」并从 127.0.0.1:8765 进入。')}
 if(!r.ok)throw Error('本机服务仅支持从 http://127.0.0.1:8765 打开。')
 const result=await r.json()
 if(result.error)throw Error(result.error)
 return result
}
function enrol(item){
 if(!item.bank.length)throw Error('暂无可用题目')
 state.custom.push(item)
 if(!save()){state.custom.pop();throw Error('学习记录空间已满，未保存本次题目。')}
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
async function nativeRun(all){
 if(job&&!job.finished){message.textContent='还有课件正在生成，请先在练习页停止生成或稍后再试。';return}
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
 controls.disabled=true;message.textContent='本机正在准备模型，首次加载需要一点时间…'
 const bank=[],failures=[]
 const note=()=>skipped.length?' · 跳过文字不足页 '+skipped.slice(0,12).join('、'):''
 try{
 if(!(await studyCall('ready')).ready)throw Error('尚未安装本地模型。请查看使用说明。')
 for(const {n,text} of usable){
 const avoid=[]
 for(let k=0;k<count;k++){
 if(current.cancel)return
 current.message='本机 AI 正在生成第 '+(n+1)+' 页 · '+(k+1)+' / '+count+' 题'+note()
 if(!bank.length){if(!trainer.open)return;message.textContent=current.message}
 else showJob()
 let q
 try{q=await studyCall('quiz',{text,avoid})}
 catch(e){
 failures.push(n+1)
 if(failures.length>=3&&!bank.length)throw e
 if(usable.length===1&&!bank.length)throw e
 break
 }
 if(current.cancel||(!bank.length&&!trainer.open))return
 avoid.push(q.question)
 q.page=n+1;q.source='本机 AI 练习 · '+name+' · 第 '+q.page+' 页 · '+(k+1)+' / '+count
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
 if(!bank.length)throw Error('未通过原文核对，请检查资料内容后再试。')
 current.message='已生成 '+bank.length+' 题 · 请对照原文复核'+note()+(failures.length?' · 未完整生成页 '+failures.join('、'):'')
 }catch(e){current.message=e.message;message.textContent=e.message}
 finally{current.finished=true;controls.disabled=false;if(job===current)showJob()}
}
let courseData=[],subjectNo=0,lessonBusy=false
function lessonKey(s,n,mode){return 'finals/'+s+'/'+n+'/'+mode}
function locateLesson(s,n,mode){return banks.findIndex(b=>b.lesson===lessonKey(s,n,mode))}
async function semester(s=subjectNo){
 subjectNo=s
 view.innerHTML='<section id="camp"><h2>期末复习</h2><p>正在读取本机课程目录…</p></section>'
 const area=document.getElementById('camp')
 try{
 const response=await studyCall('courses')
 if(!area.isConnected)return
 courseData=response.courses
 banks.forEach((b,i)=>{
  if(!b.courseName)return
  let entry=courseData.find(x=>x.name===b.courseName)
  if(!entry){entry={name:b.courseName,chapters:[]};courseData.push(entry)}
  entry.chapters.push({title:b.unitName,count:b.bank.length,materials:0,files:[b.name],upload:i})
 })
 if(typeof s==='string')s=courseData.findIndex(a=>a.name===s)
 if(!courseData[s])s=0
 subjectNo=s
 if(!courseData.length)throw Error('未找到本机课程目录。也可以从 AI 出题上传自己的课件。')
 const chosen=courseData[s]
 const stars=chosen.chapters.filter((c,i)=>state.cleared?.[c.upload!==undefined?banks[c.upload].lesson:lessonKey(s,i,'pass')]).length
 area.innerHTML='<div class="maphead"><small>期末远征　 / 　'+(response.ready?'本机模型就绪':'本机模型未安装')+'</small><h1>'+esc(chosen.name)+'</h1>已通关 '+stars+' / '+chosen.chapters.length+' 个单元<progress max="'+chosen.chapters.length+'" value="'+stars+'"></progress></div>'+
 '<div class="row subjects">'+courseData.map((v,i)=>'<button class="'+(i===s?'on':'')+'" onclick="semester('+i+')">'+esc(v.name)+'</button>').join('')+'</div>'+
 '<p><small>按资料原章号与作业主题编排。原题答案沿用资料整理稿，已跳过部分存疑题。AI 变式依据讲解生成，答后可核对原文。</small></p><button class="on uploadLesson" onclick="classNameInput.value=courseData[subjectNo].name;trainer.showModal()">＋ 上传本课新章节</button><div id="route"></div>'
 const route=area.querySelector('#route')
 chosen.chapters.forEach((c,i)=>{
 const open=c.upload??locateLesson(s,i,'original'),ai=locateLesson(s,i,'ai')
 const done=[open,ai].filter(x=>x>=0).reduce((sum,x)=>sum+banks[x].bank.filter((_,j)=>scores[key(x,j)]===true).length,0)
 const won=state.cleared?.[c.upload!==undefined?banks[c.upload].lesson:lessonKey(s,i,'pass')]
 const tile=document.createElement('article')
 tile.className='station'+(won?' cleared':'')
 tile.innerHTML='<div class="row"><span class="pin">'+(won?'★':String(i+1).padStart(2,'0'))+'</span><h3>'+esc(c.title)+'</h3></div><small>'+(c.upload!==undefined?c.count+' 道 AI 练习':c.count+' 道资料题　·　'+c.materials+' 段讲解')+'　·　已答对 '+done+' 题'+(c.omitted?'　·　跳过 '+c.omitted+' 条':'')+'</small>'+
 '<div class="row">'+(c.count?'<button onclick="lesson('+s+','+i+',false,false)">'+(c.upload!==undefined?'练课件':'刷原题')+'</button>':'')+
 (c.materials?'<button onclick="lesson('+s+','+i+',true,false)">'+(ai>=0?'练已生成变式':'AI 出变式')+'</button>':'')+
 '<button class="primary" onclick="lesson('+s+','+i+','+(!c.count)+',true)">✦ '+(won?'再闯一次':'章节闯关')+'</button></div><small class="notice" role="status"></small>'
 tile.title=c.files.join('\n');route.append(tile)
 })
 scrollTo(0,0)
 }catch(e){area.textContent=e.message}
}
async function lesson(s,n,ai,game){
 if(lessonBusy){areaMessage();return}
 function areaMessage(){const node=document.querySelectorAll('.station .notice')[n];if(node)node.textContent='正在准备其他章节，请稍候。'}
 const area=document.getElementById('camp'),note=area.querySelectorAll('.notice')[n]
 const mode=ai?'ai':'original'
 let i=courseData[s].chapters[n].upload??locateLesson(s,n,mode)
 lessonBusy=true
 try{
 if(i<0){
 const course=courseData[s],c=course.chapters[n]
 note.textContent='正在读取章节…'
 const chapter=await studyCall('chapter',{subject:s,chapter:n})
 let set=chapter.questions
 if(ai){
 set=[]
 const limit=Math.min(4,Math.max(3,chapter.texts.length))
 for(let k=0;k<limit&&area.isConnected;k++){
 note.textContent='本机 AI 正在设计案例题 '+(k+1)+' / '+limit+'，首次生成较慢…'
 const ex=chapter.texts[k%chapter.texts.length]
 try{
 const q=await studyCall('quiz',{text:ex.text,avoid:set.map(q=>q.question)})
 q.source='AI 变式 · '+ex.tag;set.push(q)
 }catch(e){if(!set.length)throw e;break}
 }
 }
 if(!area.isConnected)return
 i=enrol({name:course.name+' · '+c.title+(ai?' · AI 变式':''),icon:ai?'AI':'课',cat:'我的题库',bank:set,lesson:lessonKey(s,n,mode),courseIndex:s,unit:n})
 }
 if(!area.isConnected)return
 start(i)
 if(game)expedition()
 }catch(e){note.textContent=e.message}
 finally{lessonBusy=false}
}
function markChapter(){
 const b=banks[bi]
 if(!b?.lesson)return
 state.cleared=state.cleared||{}
 state.cleared[b.courseName?b.lesson:lessonKey(b.courseIndex,b.unit,'pass')]=true;save()
}


async function nextChapter(){
 const b=banks[bi]
 await semester(b.courseName??b.courseIndex)
 if(!document.querySelector('#camp .station'))return
 const units=courseData[subjectNo].chapters
 const here=b.courseName?units.findIndex(c=>c.upload===bi):b.unit
 const c=units[here+1]
 if(here>=0&&c)await lesson(subjectNo,here+1,!c.count,true)
 else document.querySelector('#camp .maphead').insertAdjacentHTML('beforeend','<p>已到这门课的最后一个单元，可复习错题或换一门课。</p>')
}
