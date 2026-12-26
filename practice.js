let order='顺序练习',attempts={}
function start(i,resume=false){
 bi=i
 const cur=resume&&state.cursor
 paper=cur?cur.paper:''
 kind=cur?cur.kind:''
 order=cur?.order||'顺序练习'
 if(cur?.ids){
 if(banks[i].courseName&&order==='顺序练习')cur.ids=banks[i].bank.map((_,j)=>j)
 list=cur.ids.map(j=>({i,j,q:banks[i].bank[j]}));attempts=cur.attempts||{};pos=cur.pos;render()
 }else filter(cur?cur.pos:0)
}
function filter(p=0){
 list=banks[bi].bank.map((q,j)=>({q,i:bi,j})).filter(({q,j})=>(!paper||q.paper===paper)&&(!kind||q.type===kind)&&(order!=='只练未做'||!(key(bi,j) in scores)))
 if(order==='随机练习')for(let a=list.length-1;a>0;a--){
 const b=Math.floor(Math.random()*(a+1));[list[a],list[b]]=[list[b],list[a]]
 }
 attempts={};pos=p;render()
}
function mistakes(){
 bi=-1;pos=0;attempts={}
 list=banks.flatMap(({bank},i)=>bank.map((q,j)=>({q,i,j}))).filter(({i,j})=>scores[key(i,j)]===false)
 render()
}
function remember(){
 if(bi<0)return save()
 state.last=bi;state.cursor={paper,kind,pos,order,attempts,ids:list.map(x=>x.j)};save()
}
function render(){
 const wrong=bi===-1
 view.innerHTML=`<section class="study"><div class="row"><button onclick="home()">← 大厅</button><h3 style="margin-right:auto">${wrong?'错题重练':esc(banks[bi].name)}</h3>${list.length?'<button class="launch" onclick="expedition()">✦ 闯关模式</button>':''}${banks[bi]?.lesson?'<button onclick="semester(banks[bi].courseName??banks[bi].courseIndex)">章节地图</button>':''}<button onclick="finish()">结束本轮</button></div>
 <div class="row">${wrong?'':'<select onchange="order=this.value;filter()">'+['顺序练习','随机练习','只练未做'].map(x=>'<option '+(x===order?'selected':'')+'>'+x+'</option>').join('')+'</select>'}</div><small id="jobArea"></small><div id="task"></div></section>`
 if(!list.length){task.textContent=wrong?'目前没有待复习的错题。':'没有符合条件的题目，请切换练习模式或筛选条件。';return}
 const {q,i}=list[pos],multi=q.choices?.length>1
 remember()
 task.innerHTML=`<progress value="${pos+1}" max="${list.length}"></progress><p><small><span id="taskCount">${pos+1} / ${list.length}</span>　·　${multi?'多选题':q.options.join()==='正确,错误'?'判断题':'单选题'}　·　${esc(q.source||banks[i].name)} ${q.type==='真题听力'?'（暂无音频，仅供核对答案）':''}</small></p>
 ${q.passage?.length?'<details open><summary>阅读材料</summary>'+q.passage.map(s=>'<p>'+esc(s)+'</p>').join('')+'</details>':''}
 <h3>${esc(q.question)}</h3>${q.options.map((s,k)=>`<button class="opt" aria-pressed="false" onclick="pick(${k})">${String.fromCharCode(65+k)+'. '}${esc(s)}</button>`).join('')}
 ${multi?'<button class="primary" id="submitMulti" onclick="grade()" disabled>提交多选答案</button>':''}
 <p id="result" aria-live="polite"></p><div class="row"><button ${pos?'':'disabled'} onclick="pos--;render()">上一题</button><button id="advanceBtn" class="primary" onclick="advance()">${pos===list.length-1?'查看成绩':q.page&&list[pos+1]?.q.page!==q.page?'下一页 →':'下一题 →'}</button></div>`
 showJob();if(attempts[pos])feedback()
 window.scrollTo(0,0)
}
const opts=()=>[...document.querySelectorAll('.opt')]
function pick(k){
 const el=opts()[k]
 el.setAttribute('aria-pressed',el.classList.toggle('picked'))
 if(list[pos].q.choices?.length>1)submitMulti.disabled=!opts().some(x=>x.classList.contains('picked'))
 else grade()
}
function grade(){
 const {q,i,j}=list[pos]
 const chosen=opts().flatMap((x,k)=>x.classList.contains('picked')?[k]:[])
 const ok=chosen.join()===(q.choices||[q.answer]).join()
 chime(ok);attempts[pos]={chosen,ok};scores[key(i,j)]=ok;remember();feedback();paintSheet()
}
function feedback(){
 const {q}=list[pos],{chosen,ok}=attempts[pos],right=q.choices||[q.answer]
 opts().forEach((el,k)=>{el.disabled=true;el.classList.remove('picked');if(right.includes(k))el.classList.add('good');else if(chosen.includes(k))el.classList.add('bad')})
 if(right.length>1)submitMulti.hidden=true
 const label=a=>a.map(k=>String.fromCharCode(65+k)).join('')
 result.textContent=(ok?'回答正确':'已加入错题本')+'　你的答案 '+label(chosen)+'　正确答案 '+label(right)+'\n'+(q.explanation||'')
 result.className=ok?'good':'bad'
}
function advance(){if(pos+1===list.length&&job?.index===bi&&!job.finished&&order==='顺序练习'){showJob();return}if(pos+1===list.length)return finish();pos++;render()}
function finish(){
 const a=Object.values(attempts),correct=a.filter(x=>x.ok).length
 const missed=list.findIndex((_,n)=>!attempts[n])
 view.innerHTML=`<section class="study"><small>本轮练习</small><h1>答对 ${correct} / ${a.length} 道已答题</h1><p>答错 ${a.length-correct} 题　·　未答 ${list.length-a.length} 题</p>${missed<0?'':'<button onclick="pos='+missed+';render()">继续未答题</button>'}${banks[bi]?.lesson?'<button onclick="semester(banks[bi].courseName??banks[bi].courseIndex)">章节地图</button>':''}<button onclick="home()">返回大厅</button><button class="primary" onclick="mistakes()">全部错题重练</button></section>`
 if(bi>=0&&missed<0){state.cursor=null;save()}
}
