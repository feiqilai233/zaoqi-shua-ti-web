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
