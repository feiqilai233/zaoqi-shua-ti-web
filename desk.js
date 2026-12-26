const targetInfo=()=>JSON.parse(localStorage.getItem('study.exam')||'null')
const pad=x=>String(x).padStart(2,'0')
function clockPanel(){
 const exam=targetInfo(),date=exam?new Date(exam.when):new Date(),y=date.getFullYear(),m=date.getMonth()
 clockCard.innerHTML=`<div class="row"><small style="margin-right:auto">考试倒计时</small><button onclick="editExam()">${exam?'修改':'设置考试'}</button></div><h3>${exam?esc(exam.name):'下一场考试'}</h3><div id="remaining"></div><small>${exam?exam.when.replace('T',' '):'选择考试时间，开始倒计时'}</small>`
 monthCard.innerHTML=`<strong>${y} 年 ${m+1} 月</strong><div class="week">${[...'一二三四五六日'].map(x=>'<small>'+x+'</small>').join('')}${'<span></span>'.repeat((new Date(y,m,1).getDay()+6)%7)}${Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>'<span class="'+(exam&&date.getDate()===i+1?'target ':'')+(new Date(y,m,i+1).toDateString()===new Date().toDateString()?'today':'')+'">'+(i+1)+'</span>').join('')}</div><a style="display:block;margin-top:12px" href="calendar.html">查看趁早日历 ↗</a>`
 tick()
}
function tick(){
 const e=targetInfo(),s=e?Math.ceil((new Date(e.when)-Date.now())/1000):0
 remaining.innerHTML=!e?'<span class="digits">––</span> 天':s<=0?'已到考试时间':'<span class="digits">'+Math.floor(s/86400)+'</span> 天 <span class="ticks">'+[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(pad).join(':')+'</span>'
}
function editExam(){
 const e=targetInfo()
 examName.value=e?.name||'';examTime.value=e?.when||'';editor.showModal()
}
examForm.onsubmit=e=>{
 e.preventDefault()
 if(!examName.value.trim())return
 localStorage.setItem('study.exam',JSON.stringify({name:examName.value.trim(),when:examTime.value}))
 editor.close();clockPanel()
}
clockPanel();setInterval(tick,1000)
function paintSheet(){
 if(!view.querySelector('.study #task')||!list.length){sheet.innerHTML='';return}
 const left=Math.max(0,Math.min(pos-10,list.length-25))
 sheet.innerHTML='<section><h3>答题卡　<small>'+Object.keys(attempts).length+' / '+list.length+'</small></h3><div id="jump">'+list.slice(left,left+25).map((_,n)=>{
 const j=n+left
 return '<button onclick="pos='+j+';render()" class="'+(pos===j?'here ':'')+(attempts[j]?attempts[j].ok?'good':'bad':'')+'">'+(j+1)+'</button>'
 }).join('')+'</div></section>'
}
new MutationObserver(paintSheet).observe(view,{childList:true})
paintSheet()
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||!view.querySelector('#task')||!list.length||e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='ArrowLeft'&&pos>0){pos--;render()}
 if(e.key==='ArrowRight'&&pos<list.length-1)advance()
 if(/^[1-8]$/.test(e.key))opts()[Number(e.key)-1]?.click()
})
