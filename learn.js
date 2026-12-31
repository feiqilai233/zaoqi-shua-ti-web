const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function sample(name,cat,icon,rows){
 return {name,cat,icon,bank:rows.map(([question,a,b,c,answer,explanation])=>({question,options:[a,b,c],answer,explanation}))}
}
const banks=[
sample('教师资格证 · 教育知识','大学考证','教资',[
['学生将数学课学到的比例知识用于地图测距，体现了什么？','遗忘','正迁移','负迁移',1,'先前的学习促进了新任务的完成。'],
['教师在单元教学中用小测调整后续讲解，属于哪种评价？','形成性评价','总结性评价','选拔性评价',0,'评价发生在学习过程中，用于改进教与学。'],
['学生为了享受解题本身的乐趣而练习，主要动力是什么？','物质奖励','同伴压力','内部动机',2,'活动本身带来的满足感是动力来源。']]),
sample('计算机二级 · 办公基础','大学考证','MS',[
['Excel 中哪项是绝对引用？','$A1','A$1','$A$1',2,'行号与列标前都加美元符号。'],
['计算连续区域 B2 到 B8 的平均值应使用哪个公式？','=AVERAGE(B2:B8)','=SUM(B2:B8)','=COUNT(B2:B8)',0,'AVERAGE 返回数值的算术平均值。'],
['Word 中要让新章节从下一页开始，可插入什么？','制表符','分页符','脚注',1,'分页符使后续文字从下一页开始。']]),
sample('初中数学 · 方程与函数','初中','数',[
['若 3x − 5 = 7，则 x 等于多少？','2','4','6',1,'两边加 5 后同除以 3。'],
['直线 y = −2x + 3 与 y 轴交于哪一点？','(0, 3)','(3, 0)','(0, −2)',0,'令 x = 0，得到 y = 3。'],
['方程 x² − 5x + 6 = 0 的两根为？','1 和 6','−2 和 −3','2 和 3',2,'因式分解得 (x − 2)(x − 3) = 0。']]),
sample('高中数学 · 导数','高中','ƒ',[
['函数 f(x) = x³ 在 x = 2 处的导数为？','6','8','12',2,'导函数为 3x²，代入 2 得 12。'],
['曲线 y = x² 在点 (1, 1) 处的切线方程为？','y = 2x − 1','y = x','y = 2x + 1',0,'切线斜率为 2，由点斜式得 y − 1 = 2(x − 1)。'],
['f(x) = x² − 4x 在哪个区间单调递减？','(2, +∞)','(−∞, 2)','(0, +∞)',1,'当 x < 2 时，导数 2x − 4 为负。']]),sample('计算机二级Python','大学考证','Py',[
['Python 3 中，print(17 // 5, 17 % 5) 输出什么？','3 2','3.4 2','2 3',0,'// 取整商，% 取余数。17 = 3 × 5 + 2。'],
['print("python"[1:5:2]) 的输出是？','pto','yh','yth',1,'从索引 1 开始，每隔 2 取一次，取到 1 和 3，不含 5。'],
['以下代码输出什么？\na = [1, 2]\nb = a\nb.append(3)\nprint(len(a))','1','2','3',2,'两个变量指向同一个列表。append 会原地修改它。'],
['print(sum(range(2, 9, 3))) 输出什么？','15','24','7',0,'依次取 2、5、8，终点 9 不包含在内。'],
['print(len({1, 1, 2, 3})) 的输出是？','4','3','2',1,'集合中重复元素只保留一次。']]),
sample('初级会计实务','大学考证','实务',[
['企业用银行存款偿还应付账款 2 万元，资产和负债如何变化？','均增加','均减少','均不变',1,'银行存款与应付账款各减少 2 万元。'],
['期初资产 80 万元，负债 35 万元。收到投资者现金投入 5 万元后，所有者权益为多少万元？','45','40','50',2,'期初权益 80 − 35 = 45，投入后为 50。'],
['只考虑数量与单价，期初 10 件每件 8 元，本期购入 20 件每件 11 元。月末一次加权平均单位成本为多少元？','10','9.5','11',0,'总成本 300 元除以总数量 30 件。']]),
sample('初级会计经济法基础','大学考证','经济',[
['在买卖合同关系中，买方和卖方属于法律关系的什么要素？','主体','客体','内容',0,'参与法律关系并享有权利、承担义务的是主体。'],
['下列哪一项属于法律事件？','签订合同','自然灾害','开具发票',1,'自然灾害的发生不以当事人的意志为转移。'],
['合同约定买方负有付款义务，这项义务属于法律关系的哪一要素？','主体','客体','内容',2,'权利与义务构成法律关系的内容。']]),]
const state=StudyVault.open(banks)
for(const [id,verification] of Object.entries(state.sampleChecks||{})){
 const [i,j]=id.split('_').map(Number)
 Object.assign(banks[i].bank[j],{verification,choices:verification.selected,answer:verification.selected[0]})
}
banks.push(...state.custom)
const cats=['全部','大学考证','初中','高中','我的题库']
let cat='全部',list=[],pos,bi,paper='',kind=''
const scores=state.scores,key=(i,j)=>i+'_'+j
function home(c=cat){
 cat=c
 window.scrollTo(0,0)
 const vals=Object.values(scores),i=state.last
 const bird=state.birdRuns?.find(r=>!r.examId||state.examPlans?.some(e=>e.id===r.examId))
 view.innerHTML=`<section class="hero"><div class="nightScene" aria-hidden="true"></div><small style="color:#dce6ff">学习概览　·　已练 ${vals.length} 题　·　待复习 ${vals.filter(x=>!x).length} 题</small>
<h1>${state.cursor?esc(banks[i].name):'上传课件，逐页练习。'}</h1>
${state.cursor?esc(state.cursor.order||'顺序练习')+'　·　第 '+(state.cursor.pos+1)+' 题':'用课件出题，或直接导入题库。'}
<div class="row">${bird?'<button class="resumeBird" onclick="BirdFlight.resume()">继续笨鸟先飞 · '+(bird.pos+1)+' / '+bird.ids.length+'</button>':''}${state.flight?'<button onclick="continueFlight()">✦ 继续闯关</button>':''}${state.cursor?'<button onclick="start('+i+',true)">继续练习 →</button>':''}<button onclick="box.showModal()">＋ 批量导入</button><button onclick="trainer.showModal()">✧ 课件出题</button><button onclick="mistakes()">刷全部错题（普通练习）</button><button onclick="semester()">我的课程</button><button onclick="StudyVault.show()">学习备份</button><button onclick="StudyPlus.history()">学习历史</button></div></section>
 <div id="reviewEntry" hidden></div>
 <div class="row"><h2 style="margin-right:auto">我的题库</h2><input type="search" placeholder="搜索考试、科目或题库" oninput="cards(this.value)"></div>
 <div class="row">${cats.map(x=>`<button class="${c===x?'on':''}" onclick="home('${x}')">${x}</button>`).join('')}</div><div class="grid" id="deck"></div>
 <footer>题库与进度仅保存在当前浏览器，清除网站数据会丢失记录。请定期导出「学习备份」。<br>课件在浏览器内解析，云端出题直连你选择的模型服务；不含真题题库，API Key 仅本次会话使用。</footer>`
 let quick=document.getElementById('mobileStart')
 if(!quick){quick=document.createElement('div');quick.id='mobileStart';document.getElementById('right').prepend(quick)}
 quick.innerHTML=(bird?'<button onclick="BirdFlight.resume()">★ 继续飞行 · '+(bird.pos+1)+' / '+bird.ids.length+'</button>':state.cursor?'<button onclick="start('+i+',true)">继续练习 · 第 '+(state.cursor.pos+1)+' 题</button>':'<button onclick="deck.scrollIntoView()">选择题库 ↓</button>')+'<button onclick="box.showModal()">＋ 导入题目</button>'
 cards('')
 window.localReview?.entry()
}
function arrangeBank(i){
 const item=banks[i]
 if(!state.custom.includes(item))return
 editName.value=item.name;editSubject.value=item.courseName;editUnit.value=item.unitName
 bankForm.onsubmit=e=>{
  e.preventDefault()
  const next={name:editName.value.trim(),courseName:editSubject.value.trim(),unitName:editUnit.value.trim()}
  if(!Object.values(next).every(Boolean))return alert('请填写题库名、科目和章节。')
  const old={...item}
  Object.assign(item,next)
  if(!save()){Object.assign(item,old);return}
  editBank.close();home()
 }
 editBank.showModal()
}
function cards(q){
 deck.innerHTML=banks.map(({name,cat:c,icon,bank},i)=>{
 if((cat!=='全部'&&c!==cat)||!(name+icon+c+(banks[i].courseName||"")+(banks[i].unitName||"")).toLowerCase().includes(q.trim().toLowerCase()))return ''
 const n=bank.reduce((a,_,j)=>a+Number(key(i,j) in scores),0)
 const waiting=bank.filter(x=>!Paper.ready(x)).length
 const color=['#e5edff','#dff6ef','#fff0dd','#ede7ff'][i%4],fg=['#304dcc','#127662','#a25b0a','#7544c7'][i%4]
 return `<article style="--step:${Math.min(i,6)}"><div class="row"><b style="--bg:${color};--fg:${fg}">${icon}</b><small>${c} · ${i<7?'原创样题':'自主导入'}</small></div><h3>${esc(name)}</h3><small>已练 ${n} / ${bank.length-waiting} 题${waiting?" · "+waiting+" 待核对":""}</small><progress value="${n}" max="${Math.max(1,bank.length-waiting)}"></progress><button onclick="start(${i})">${waiting===bank.length?'查看待核对题':'进入练习　→'}</button><button class="auditLink" onclick="Audit.open(${i})">逐题核对</button>${bank.some((q,j)=>scores[key(i,j)]===false)?'<button class="manage" onclick="mistakes(false,'+i+')">刷本库错题</button>':''}${i<7?'':'<button class="manage" onclick="arrangeBank('+i+')">编辑题库信息</button>'}</article>`
 }).join('')||'<section>没有匹配的题库，可更换关键词或导入自己的题库。</section>'
}
function selectField(field,label,value){
 return `<select onchange="${field==='type'?'kind':'paper'}=this.value;filter()"><option value="">全部${label}</option>${[...new Set(banks[bi].bank.map(q=>q[field]))].map(s=>`<option ${value===s?'selected':''}>${esc(s)}</option>`).join('')}</select>`
}
home()
function directory(){
 view.innerHTML=`<section><h2>考试目录</h2><p>考试、科目和校内测评按类别收录。开考情况和资格以主办方公告为准。<a href="https://www.neea.edu.cn/">中国教育考试网 ↗</a></p><input id="query" placeholder="搜索 Python、初级会计…" oninput="entries()"><select id="group" onchange="entries()"><option value="">全部分类</option>${Object.keys(groups).map(g=>'<option>'+g+'</option>').join('')}</select> <small id="total"></small><div id="items"></div></section>`
 entries();scrollTo(0,0)
}
function entries(){
 let n=0
 items.innerHTML=catalog.map(({group:g,name},j)=>{
 if(group.value&&group.value!==g||!(g+name).toLowerCase().includes(query.value.trim().toLowerCase()))return ''
 n++
 const i=linked[name]??banks.findIndex((b,k)=>k>=7&&b.name===name)
 return `<article class="row"><h3>${name}<small>${g} · ${i<0?'待补题':(i<7?'原创样题':'已导入')+' '+banks[i].bank.length+' 题'}</small></h3>${i<0?'':`<button onclick="start(${i})">立即速练</button>`}<button onclick="openEntry(${j},true)">做计划</button><button onclick="openEntry(${j},false)">补题提示词</button></article>`
 }).join('')||'暂无匹配项，可直接导入自己的题库。'
 total.textContent=n+' / '+catalog.length+' 个条目'
}
function openEntry(j,plan){
 const name=catalog[j].name,d=document.createElement('dialog')
 const day=n=>{const a=new Date();a.setDate(a.getDate()+n);return [a.getFullYear(),String(a.getMonth()+1).padStart(2,'0'),String(a.getDate()).padStart(2,'0')].join('-')}
 document.body.append(d)
 d.innerHTML='<h3>'+name+'</h3>'+(plan?`<label>考试日期<input type="date" id="deadline" min="${day(0)}"></label><small>日历为独立副本，保存后可在手动添加中查看。</small><p id="schedule"></p><button id="goCal" class="primary" disabled>去趁早日历确认</button>`:`<p>导入时请用上方科目名命名题库。已有内置题的新增题库请到「我的题库」练习。</p><textarea readonly id="briefText">${esc(promptFor(name))}</textarea><button class="primary" onclick="briefText.select();this.textContent=document.execCommand('copy')?'已复制':'请按 Ctrl+C 复制'">复制提示词</button>`)+' <button id="dismiss">关闭</button>'
 d.onclose=()=>d.remove();dismiss.onclick=()=>d.close();d.showModal()
 if(!plan)return
 deadline.onchange=()=>{
 const end=deadline.value
 goCal.disabled=!end||!deadline.validity.valid
 if(goCal.disabled)return
 const days=(Date.parse(end)-Date.parse(day(0)))/86400000
 const note=days<3?'复习错题和常见变式，留出休息时间。':days<8?'今天限时摸底，随后按考点重练，考前一天复盘错题。':`今天做摸底卷，记录失分点。\n${day(Math.floor(days/2))} 重练薄弱考点与同类变式。\n${day(days-2)} 限时模拟，次日复盘错题。`
 schedule.textContent='距考试 '+days+' 天。'+note
 goCal.onclick=()=>location.href='calendar.html?'+new URLSearchParams({study:name,from:day(0),to:end,note})
 }
}



function reaction(area,ok){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 if(!ok){
  area.animate([0,-4,4,-2,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:245})
  return
 }
 const spot=area.querySelector('#impact,#result')
 if(!spot)return
 for(let j=0;j<12;j++){
  const bit=document.createElement('i')
  bit.className='confetti'
  bit.style.background=['#7170e8','#5acfb4','#ffbf56','#ff8b89'][j%4]
  spot.append(bit)
  const dx=(j-5.5)*13
  bit.animate([{transform:'translate(0,0)'},{transform:'translate('+dx+'px,-50px) rotate(140deg)',offset:.5},
   {transform:'translate('+(dx*1.35)+'px,24px) rotate(320deg)',opacity:0}],{duration:560+j*11,easing:'ease-out'}).onfinish=()=>bit.remove()
 }
}
