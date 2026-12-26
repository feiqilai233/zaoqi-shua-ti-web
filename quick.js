function limitCount(){
 const n=Number(amount.value==='custom'?customN.value:amount.value)
 if(Number.isInteger(n)&&n>=1&&n<=50)return n
 message.textContent='每页题量请填 1 至 50 的整数。'
 return 0
}
function extractLocal(text,src){
 // Reuse the batch validator with a separate, synchronous scratch buffer.
 const old={pending,issues,seen,dupes}
 try{
 pending=[];issues=[];seen=new Map();dupes=0
 parseText(text,src)
 return {bank:pending,invalid:issues.length}
 }finally{({pending,issues,seen,dupes}=old)}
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
function quickRun(all){
 const limit=limitCount()
 if(!limit||busy)return
 pages[pageNo]=material.value
 const bank=[],skipped=[]
 let errors=0
 pages.forEach((text,n)=>{
 if(!all&&n!==pageNo)return
 const src='第 '+(n+1)+' 页'
 let part=[]
 if(/(?:参考)?答案\s*[:：]/.test(text)){
 const extracted=extractLocal(text,src)
 part=extracted.bank.slice(0,limit);errors+=extracted.invalid
 }else if(!/^[A-D][、.．)）:：]/m.test(text))part=makeGaps(text,src,limit)
 if(!part.length)skipped.push(n+1)
 part.forEach((q,j)=>bank.push({...q,page:n+1,source:q.source+' · 本页 '+(j+1)+' / '+part.length}))
 })
 if(!bank.length){message.textContent='未找到可练内容。请提供完整讲义，或按题干、选项、答案分行排列。扫描件需要先识别文字。';return}
 if((skipped.length||errors)&&!confirm('可练 '+bank.length+' 题。空白或未识别页：'+(skipped.slice(0,20).join('、')||'无')+'。格式异常 '+errors+' 处。继续练有效题？'))return
 const name='快练 · '+(materialFile.files[0]?.name||'粘贴资料')+(all?'':' · 第 '+(pageNo+1)+' 页')
 const item={name,cat:'我的题库',icon:'练',bank}
 const existing=state.custom.findIndex(b=>b.name===name&&b.bank.length===bank.length&&b.bank.every((q,n)=>q.question===bank[n].question&&q.source===bank[n].source&&q.explanation===bank[n].explanation&&
 (q.source.includes('原文挖空')||JSON.stringify(q.options)===JSON.stringify(bank[n].options)&&String(q.choices)===String(bank[n].choices))))
 if(existing>=0){trainer.close();start(banks.indexOf(state.custom[existing]));return}
 state.custom.push(item)
 if(!save()){state.custom.pop();return}
 banks.push(item);trainer.close();start(banks.length-1)
}
