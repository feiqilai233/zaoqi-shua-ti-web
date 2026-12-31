// Offline focus audio. User-selected authorized audio is stored locally, never uploaded.
(()=>{
 const $=x=>document.getElementById(x),modeKey='study.audio.source'
 let generation=0,db
 const note=(s)=>{$('noiseStatus').textContent=s}, trackNote=s=>{musicName.textContent=s}
 const set=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
 const get=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}}
 function openDB(){
  if(db)return db
  db=new Promise((resolve,reject)=>{
   if(!window.indexedDB){reject(Error('浏览器不支持离线音频存储'));return}
   const request=indexedDB.open('zaoqi-audio',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('tracks')
   request.onsuccess=()=>resolve(request.result)
   request.onerror=()=>reject(request.error)
   request.onblocked=()=>reject(Error('音频数据库正在被其他标签页占用'))
  }).catch(e=>{db=null;throw e})
  return db
 }
 async function transact(mode,operation){
  const database=await openDB()
  return new Promise((resolve,reject)=>{
   const tx=database.transaction('tracks',mode),store=tx.objectStore('tracks')
   let request
   try{request=operation(store)}catch(e){reject(e);return}
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=tx.onerror=()=>reject(tx.error||request.error||Error('音频保存失败'))
  })
 }
 async function loadTrack(auto=false){
  const n=++generation
  try{
   const saved=await transact('readonly',s=>s.get('focus'))
   if(n!==generation)return
   if(!saved?.blob){$('savedTrack').disabled=true;if(!auto)trackNote('还没有保存音频，请先选择。');return}
   $('savedTrack').disabled=false
   if(!auto||get(modeKey,'local')==='local'){
    changeTrack(new File([saved.blob],saved.name,{type:saved.type||''}))
    trackNote(saved.name+' · 本地已保存')
    set(modeKey,'local')
   }
  }catch(e){if(n===generation)trackNote('无法读取本地音频，请重新选择。')}
 }
 musicFile.onchange=async()=>{
  const file=musicFile.files[0];musicFile.value=''
  if(!file)return
  if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|m4a|flac|ogg|aac|webm)$/i.test(file.name)){trackNote('请选择音频文件，原曲目未更换。');return}
  if(file.size>80*1024*1024){trackNote('文件超过 80 MB，请选择较小的授权音频。原曲目保留。');return}
  const n=++generation;changeTrack(file);trackNote(file.name+' · 正在保存…')
  set(modeKey,'local')
  try{
   await transact('readwrite',s=>s.put({blob:file,name:file.name,type:file.type},'focus'))
   if(n===generation){trackNote(file.name+' · 本地已保存');$('savedTrack').disabled=false}
  }catch{if(n===generation)trackNote(file.name+' · 本页可用，但持久化失败（空间不足或浏览器限制）')}
 }
 defaultTrack.onclick=()=>{generation++;set(modeKey,'default');changeTrack(null)}
 $('savedTrack').onclick=()=>loadTrack(false)
 $('eraseTrack').onclick=async()=>{
  const n=++generation
  try{
   await transact('readwrite',s=>s.delete('focus'))
   if(n===generation){set(modeKey,'default');changeTrack(null);$('savedTrack').disabled=true;trackNote('已移除本地音频 · 内置音乐')}
  }catch{if(n===generation)trackNote('移除失败，请稍后重试。')}
 }
 $('musicLoop').checked=get('study.audio.loop','on')!=='off'
 music.loop=$('musicLoop').checked
 $('musicLoop').onchange=()=>{music.loop=$('musicLoop').checked;set('study.audio.loop',music.loop?'on':'off')}
 music.addEventListener('ended',musicLabel)
 music.addEventListener('error',()=>trackNote('当前曲目格式不兼容或文件不可用，请更换。'))
 loadTrack(true)
 // Continuous non-musical, procedural noise: three independent low-level mixes.
 const defs=[['whiteNoise','white'],['rainNoise','rain'],['windNoise','wind']]
 let ctx=null,master=null,tracks=[],running=false
 for(const [id] of defs){const el=$(id);el.value=get('study.noise.'+id,el.value);el.oninput=()=>{set('study.noise.'+id,el.value);apply()}}
 function build(){
  const C=window.AudioContext||window.webkitAudioContext
  if(!C)throw Error('当前浏览器不支持音频合成。')
  ctx=new C();master=ctx.createGain();master.gain.value=.22;master.connect(ctx.destination)
  // Continuous loop buffers; white, filtered drizzling noise, and smooth gusts.
  for(const [id,type] of defs){
   const n=ctx.sampleRate*5,buffer=ctx.createBuffer(1,n,ctx.sampleRate),data=buffer.getChannelData(0)
   let slow=0,med=0
   for(let i=0;i<n;i++){
    const r=Math.random()*2-1;slow=.999*slow+.001*r;med=.92*med+.08*r
    const gust=.65+.35*Math.sin(i/n*Math.PI*4)
    data[i]=type==='white'?r*.25:type==='rain'?(r-med)*(.12+.23*Math.random()):Math.max(-.5,Math.min(.5,(med*.6+slow*2)*gust))
   }
   // Smooth the seam on the short loop, avoiding clicks.
   const fade=Math.min(n>>3,Math.floor(ctx.sampleRate*.05))
   for(let i=0;i<fade;i++){const x=i/fade;data[n-fade+i]=data[n-fade+i]*(1-x)+data[i]*x}
   const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
   source.buffer=buffer;source.loop=true;filter.type=type==='wind'?'lowpass':type==='rain'?'highpass':'lowpass'
   filter.frequency.value=type==='wind'?680:type==='rain'?160:11000
   source.connect(filter);filter.connect(gain);gain.connect(master);gain.gain.value=0;source.start()
   tracks.push({id,gain,source})
  }
 }
 function apply(){if(!ctx)return;for(const {id,gain} of tracks)gain.gain.setTargetAtTime(Number($(id).value)/100,ctx.currentTime,.08)}
 $('noiseToggle').onclick=async()=>{
  try{
   if(!ctx)build()
   if(running){await ctx.suspend();running=false}
   else{await ctx.resume();running=ctx.state==='running';apply()}
   $('noiseToggle').textContent=running?'暂停白噪音':'播放白噪音'
   $('noiseToggle').setAttribute('aria-pressed',String(running))
   note(running?'正在本机合成 · 可独立调整三种音量':'已暂停')
  }catch(e){running=false;note('白噪音播放失败：'+e.message)}
 }
})();
