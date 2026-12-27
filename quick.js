function limitCount(){
 const n=Number(amount.value==='custom'?customN.value:amount.value)
 if(Number.isInteger(n)&&n>=1&&n<=50)return n
 message.textContent='每页题量请填 1 至 50 的整数。'
 return 0
}
function makeGaps(text,src,limit){
 const result=[]
 const lines=text.split(/[。！？；\n]|(?<=\.)\s+/).map(x=>x.trim()).filter(x=>x.length>=5&&x.length<=400)
 const terms=lines.map(s=>{
 const m=s.match(/^(.{2,18}?)(?:是指|是|指的是|包括|属于|用于|具有|叫作|表示|称为|为|：|:)/)
 return m?.[1]||s.match(/[A-Za-z][\w-]{2,}|\d+(?:\.\d+)?/)?.[0]||s.match(/[\u4e00-\u9fff]{2,4}$/)?.[0]
 }).filter(Boolean)
 for(const s of lines){
 const term=terms.find(t=>s.includes(t))
 if(!term||s.length-term.length<2)continue
 const options=[...new Set(terms.filter(t=>!s.includes(t)))].slice(0,3)
 if(!options.length){
 const other=s.replaceAll(term,' ').split(/(?:是指|是|属于|包括|表示|用于|和|与|或|的|指|为|，|、|。|\s)+/).filter(x=>x.length>=2&&x.length<=18&&!x.includes(term))
 if(/^\d+$/.test(term))options.push(String(Number(term)+1))
 else options.push(...new Set(other.slice(0,3)))
 }
 if(!options.length||options.includes(term))continue
 const answer=Math.floor(Math.random()*(options.length+1))
 options.splice(answer,0,term)
 result.push({question:'根据原文补全空缺\n'+s.replaceAll(term,'____'),options,answer,explanation:'原文：'+s,source:src+' · 原文挖空'})
 if(result.length===limit)break
 }
 return result
}
function scanMaterial(){
 pages[pageNo]=material.value
 const fileName=materialFile.files[0]?.name||'粘贴资料'
 return Paper.scan(pages,fileName,lectureSource.value)
}
function quickRun(all,originals=null){
 const limit=limitCount()
 if(!limit||busy)return
 const doc=originals||scanMaterial()
 const extracted=Paper.assemble(doc.records)
 const bank=[],skipped=[],fileName=materialFile.files[0]?.name||'粘贴资料'
 const grouped=new Map()
 for(const q of extracted.bank){
  if(!grouped.has(q.page))grouped.set(q.page,[])
  grouped.get(q.page).push(q)
 }
 let limited=0
 pages.forEach((text,n)=>{
  if(!all&&n!==pageNo)return
  const page=n+1,src=fileName+' · 第 '+page+' 页'
  if(doc.used.has(page)||doc.structured){
   const part=grouped.get(page)||[]
   let taken=0
   for(const q of part){
    if(Paper.ready(q)&&++taken>limit){limited++;continue}
    bank.push(q)
   }
  }else if(!originals){
   const part=makeGaps(text,src,limit)
   if(!part.length)skipped.push(page)
   part.forEach(q=>bank.push(stamp(q,sourceKinds[3],fileName,page)))
  }
 })
 const warnings=[...doc.issues,...extracted.issues]
 if(!bank.length){
  message.textContent=warnings[0]||(doc.structured?'本页没有起始题目，请选题干所在页或整份提取。':'未找到可练内容。扫描件需要先识别文字。')
  return
 }
 if(limited&&!confirm('按每页题量设置，本次会跳过 '+limited+' 道已识别原题。确认继续？取消后可调高每页题量，或用批量导入。'))return
 if((skipped.length||warnings.length)&&!confirm('可练 '+bank.filter(Paper.ready).length+' 题，待核对题单独保留。'+
  (skipped.length?'未识别页 '+skipped.slice(0,20).join('、'):'')+'\n'+warnings.slice(0,4).join('\n')+'\n继续导入？'))return
 const name='快练 · '+(materialFile.files[0]?.name||'粘贴资料')+(all?'':' · 第 '+(pageNo+1)+' 页')
 const item=describeBank({name,cat:'我的题库',icon:'练',bank},classNameInput.value,chapterInput.value)
 const existing=state.custom.findIndex(b=>b.name===name&&b.courseName===item.courseName&&b.unitName===item.unitName&&b.bank.length===bank.length&&b.bank.every((q,n)=>q.question===bank[n].question&&q.source===bank[n].source&&q.reviewStatus===bank[n].reviewStatus&&JSON.stringify(q.evidence)===JSON.stringify(bank[n].evidence)&&q.explanation===bank[n].explanation&&
 (q.source.includes('原文挖空')||JSON.stringify(q.options)===JSON.stringify(bank[n].options)&&String(q.choices)===String(bank[n].choices))))
 if(existing>=0){trainer.close();start(banks.indexOf(state.custom[existing]));return}
 state.custom.push(item)
 if(!save()){state.custom.pop();return}
 banks.push(item);chapterInput.value='';trainer.close();start(banks.length-1)
}
