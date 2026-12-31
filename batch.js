const letters='ABCDEFGH'
const columns=['题目',...letters,'答案','解析','题目来源','出处']
function template(){
 const w=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([columns,['2+3=?','4','5','','','','','','','B','示例，使用时删除'],['哪些是偶数？','2','3','4','','','','','','AC',''],['地球是行星','','','','','','','','','正确','']])
 s['!cols']=columns.map(x=>({wch:x==='题目'?48:16}))
 XLSX.utils.book_append_sheet(w,s,'练习')
 XLSX.writeFile(w,'趁早刷题-批量模板.xlsx')
}
let pending=[],busy=false
const sourceKinds=['作业原题','老师/教材原题','AI 自编题','本地规则生成题','AI 提取待核对题']
function stamp(q,origin,fileName,page){
 const ai=origin===sourceKinds[2]||origin===sourceKinds[4]
 const gap=origin===sourceKinds[3]
 const src=q.source
 return {...q,origin,fileName,page,source:[origin,src].filter(Boolean).join(' · '),
  originalAnswer:ai||gap?'':q.originalAnswer,
  basis:ai?'模型草稿，需对照资料核实':gap?q.explanation:(q.explanation||'原题标注答案 '+q.originalAnswer)}
}
function describeBank(item,subject,chapter){
 return {...item,courseName:subject.trim()||'我的课程',unitName:chapter.trim()||item.name,
  lesson:'unit-'+Date.now()+'-'+Math.random().toString(36).slice(2)}
}
function resetPreview(){
 pending=[]; preview.innerHTML='';commit.disabled=true
}
async function parseFile(f,records,issues,origin){
 const src=f.name
 if(f.size>8*1024*1024)throw Error('单文件限 8 MB')
 if(/\.(txt|docx|pdf|pptx|md)$/i.test(src)){
  const doc=Paper.scan(await readMaterial(f),src,origin)
  records.push(...doc.records);issues.push(...doc.issues)
  return
 }
 const buf=await f.arrayBuffer()
 const w=XLSX.read(buf,{sheetRows:5002,codepage:65001})
 for(const name of w.SheetNames){
 const sheet=w.Sheets[name],tag=src+' / '+name
 if(!sheet?.['!ref'])continue
 const r=XLSX.utils.decode_range(sheet['!fullref']||sheet['!ref'])
 if(r.e.c>100||r.e.r>5000){issues.push(tag+' · 请拆分为每表最多5000题、100列');continue}
 const rows=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:true})
 const h=rows.shift().map(x=>String(x).trim().toUpperCase().replace(/^题干$/,'题目').replace(/^正确答案$/,'答案').replace(/^(答案解析|试题解析|解析说明)$/,'解析').replace(/^选项([A-H])$/,'$1'))
 if(!h.includes('题目')){issues.push(tag+' · 首行缺少题目列');continue}
 rows.forEach((row,n)=>{
 if(!row.some(x=>String(x).trim()))return
 const get=x=>String(row[h.indexOf(x)]??'').trim()
 const source=tag+' 第'+(r.s.r+n+2)+'行'
 const evidence=[]
 h.forEach((v,i)=>{
  if(v==='答案'||v==='参考答案')evidence.push({value:String(row[i]??'').trim(),where:source+' 第'+(i+1)+'列',method:'表格答案'})
 })
 records.push({source,fileName:src,origin:Paper.originOf(get('题目来源')||get('来源'),origin),question:get('题目'),
  options:[...letters].map(get),evidence,explanation:h.flatMap((v,i)=>v==='解析'&&row[i]?[String(row[i]).trim()]:[]).join('\n'),note:get('出处')||get('来源')})
 })
 }
}
function showPreview(records,issues){
 const result=Paper.assemble(records)
 pending=result.bank
 issues=issues.concat(result.issues)
 const good=pending.filter(Paper.ready).length
 preview.innerHTML='<h3>可练 '+good+' 题 · 待核对 '+(pending.length-good)+' 题 · 批内重复 '+result.dupes+' · 提醒 '+issues.length+'</h3>'+
 issues.map(x=>'<div class="problem">'+esc(x)+'</div>').join('')+
 pending.map((q,i)=>'<details><summary>'+(i+1)+'. '+esc(q.question.slice(0,55))+'　· '+esc(q.origin)+' · '+(Paper.statuses[q.reviewStatus]||Paper.label(q.choices))+
  (q.repeatedAnswers?' · 重复答案已合并':'')+'</summary><p>'+esc([q.source,q.question,...q.options.map((x,j)=>letters[j]+'. '+x),
  ...q.evidence.map(e=>e.method+' '+(e.value||'未提供')+' · '+e.where),q.explanation].join('\n'))+'</p></details>').join('')
 commit.textContent=good===pending.length?'导入有效题并开练 →':good?'导入并练习可判分题':'保存到题库并核对'
 commit.disabled=!pending.length
}
async function inspectBatch(){
 if(busy)return
 resetPreview();busy=true
 const records=[],issues=[],origin=batchSource.value
 preview.textContent='正在检查题目…'
 const files=[...fileInput.files]
 fileInput.disabled=pasted.disabled=batchSource.disabled=true
 try{
  for(const f of files){
   const before=records.length+issues.length
   try{await parseFile(f,records,issues,origin);if(before===records.length+issues.length)issues.push(f.name+' · 未识别到题目')}
   catch(e){issues.push(f.name+' · '+e.message)}
  }
  if(pasted.value.trim()){
   const doc=Paper.scan(splitPages(pasted.value),'粘贴文本',origin)
   records.push(...doc.records);issues.push(...doc.issues)
   if(!doc.records.length&&!doc.issues.length)issues.push('粘贴文本 · 未识别题目，请核对格式')
  }
  showPreview(records,issues)
 }finally{busy=false;fileInput.disabled=pasted.disabled=batchSource.disabled=false}
}
function importBatch(){
 if(!pending.length||busy)return
 const name=titleInput.value.trim()||fileInput.files[0]?.name.replace(/\.[^.]+$/,'')||'粘贴练习 '+(state.custom.length+1)
 const bank=pending
 const item=describeBank({name,cat:'我的题库',icon:'自建',bank},batchSubject.value,batchUnit.value)
 state.custom.push(item)
 if(!save()){state.custom.pop();return}
 banks.push(item);box.close();fileInput.value=titleInput.value=pasted.value=batchSubject.value=batchUnit.value='';batchSource.selectedIndex=0;resetPreview();start(banks.length-1)
}
