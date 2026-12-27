// Parse a whole document before choosing a page. Question numbers are local to a file.
const Paper=(()=>{
 const statuses={subjective:'大题 · 单独自评',disputed:'答案有争议',missing:'缺失答案',conflict:'答案冲突',placeholder:'占位题',ambiguous:'题号不明或重复',model:'AI 提取待核对',invalid:'答案异常'}
 const ready=q=>!q.reviewStatus
 const label=a=>a.map(x=>letters[x]).join('')
 const placeholder=s=>/^(?:[（(【[]\s*)?(?:占位(?:题|符)?(?:\s*\d+)?|(?:本题|此题|题目|题干|选项)?(?:暂缺|待补全|待补充|待完善|缺失|待录入|待替换|待补录|占位)|待补(?:充|录|题|全)?|待完善|题[目干]待补.*|题干|题目内容|选项内容|略|暂无题目|见图|TODO|TBD|[?？…._＿-]{2,})(?:\s*[）)】\]])?[。！]?$/i.test(s.trim())
 const subjective=s=>/^[【（\[]?(?:大题|简答题|论述题|案例分析题|综合分析题|计算题|材料分析题)(?:[】）\]：:\s\d、]|$)/.test(s)
 const missingStem=s=>/(?:缺失|缺少|未提供|暂无|无)(?:原始?)?题干|(?:题干|原题|题目)(?:缺失|缺漏|未提供|待补|暂缺)|占位题/.test(s)
 const disputed=s=>/(?:答案|判分|此题|本题)\s*(?:存在争议|有争议|争议|存疑|待核实|待核对|不确定)|[【（\[](?:争议题|存疑|有争议)[】）\]]/.test(s)
 const blank=s=>/^(?:[?？…._＿—-]+|无|略|不详|见解析|暂无(?:答案)?|缺失|待定|待补充?|待核对|未提供|未知|N\/A|TODO|TBD)?$/i.test(s.trim())
 const binary=/^(?:对|错|正确|错误|√|×|✓|✗|T|F|TRUE|FALSE)$/i
 function choices(raw,opts){
  let s=raw.normalize('NFKC').trim().toUpperCase().replace(/^[（(【[]|[）)】\]。.]$/g,'').replace(/[,，、\s；;]+/g,'')
  if(binary.test(s)){
   const correct=/^(对|正确|√|✓|T|TRUE)$/.test(s)
   const pos=opts.findIndex(x=>binary.test(x)&&/^(对|正确|√|✓|T|TRUE)$/i.test(x)===correct)
   if(pos>=0)return [pos]
  }
  if(!s||[...s].some(c=>!letters.slice(0,opts.length).includes(c))||new Set(s).size!==s.length)return null
  return [...s].sort().map(x=>letters.indexOf(x))
 }
 function originOf(value,fallback){
  const s=value.replace(/\s/g,'')
  const aliases={'老师原题':sourceKinds[1],'教材原题':sourceKinds[1],'教师原题':sourceKinds[1],'作业':sourceKinds[0]}
  return sourceKinds.find(x=>x.replace(/\s/g,'')===s)||(Object.hasOwn(aliases,s)?aliases[s]:fallback)
 }
 function pairs(s){
  // Require the whole line to be a key. Never zip an unnumbered list to the questions.
  let line=s.trim().replace(/^[|｜]|[|｜]$/g,'').trim()
  const range=line.match(/^(\d+)\s*[-~—～至]\s*(\d+)\s*[:：.、]?\s*([A-Ha-h√×\s]+)$/)
  if(range){
   const parts=range[3].replace(/\s/g,'')
   return +range[2]-Number(range[1])+1===parts.length?[...parts].map((v,n)=>[+range[1]+n,v]):[]
  }
  const re=/[（(【[]?(\d{1,5})[）)】\]]?\s*(?:[.．、:：)）\-|｜]\s*)?(?:[（(【[]\s*)?(正确|错误|对|错|TRUE|FALSE|[√×✓✗TF]|[A-HＡ-Ｈ](?:[\s,，、]*[A-HＡ-Ｈ]){0,7}|[?？-]+|待定|略)\s*[）)】\]]?(?=$|[\s、,，;；。|｜\d(（])/ig
  const result=[]
  let end=0
  for(const m of line.matchAll(re)){
   if(!/^[\s、,，;；。|｜]*$/.test(line.slice(end,m.index)))return []
   result.push([+m[1],m[2]]);end=m.index+m[0].length
  }
  return result.length&&/^[\s、,，;；。|｜]*$/.test(line.slice(end))?result:[]
 }
 function scan(pages,file,fallback,locked=false,pageOffset=0){
  const records=[],keys=[],issues=[],used=new Set()
  let rec=null,lastOpt=-1,mode='',inKey=false,section='',keySection='',origin=fallback,columns=null,lastKey=null
  const where=(page,line)=>file+' · 第 '+page+' 页 第'+line+'行'
  function flush(){
   if(rec){
    rec.question=rec.question.trim()
    rec.source=where(rec.page,rec.line)+(rec.endPage>rec.page?' 至第 '+rec.endPage+' 页':'')
    records.push(rec)
   }
   rec=null;lastOpt=-1;mode=''
  }
  function begin(page,line,no=null){
   flush()
   rec={no,page,endPage:page,line,section,origin,fileName:file,question:'',options:[],explanation:'',evidence:[]}
  }
  function keyLine(list,loc){
   for(const [no,value] of list){
    lastKey={no,value,where:loc,method:'集中答案',section:keySection}
    keys.push(lastKey)
   }
  }
  function read(text,page,lineNo){
   const s=text.trim(),loc=where(page,lineNo)
   if(!s||/^(?:第\s*\d+\s*页(?:\s*共\s*\d+\s*页)?|[-—]\s*\d+\s*[-—])$/.test(s))return
   let m
   if((m=s.match(/^(?:题目来源|来源|题源)\s*[:：]\s*(.+)$/))){
    if(!locked){
     const kind=originOf(m[1],null)
     if(kind){origin=kind;return}
    }
    if(rec)rec.note=s
    return
   }
   const head=s.match(/^(?:[一二三四五六七八九十\d]+[、.．]\s*)?(单项选择|单选|多项选择|多选|判断|选择)题(?:\s*[（(].*)?$/)
   if(head){
    flush()
    const next=head[1].replace('项选择','选')
    if(inKey)keySection=next
    else section=next
    return
   }
   if(/^(?:参考|标准|正确)?答案\s*[:：]/.test(s)){
    const parts=s.split(/[\s，,；;]+(?=(?:参考|标准|正确)?答案\s*[:：])/)
    if(parts.length>1){for(const part of parts)read(part,page,lineNo);return}
   }
   const marker=/^答案解析/.test(s)?null:s.replace(/^答\s*[:：]/,'答案：').match(/^(?:[#*]+\s*)?[【\[]?\s*(?:参考|标准|正确|集中|试题)?答案(?:汇总|汇编|一览表?|表|及解析|与解析)?[】\]]?\s*[:：]?\s*(.*?)\s*$/)
   const tail=marker?marker[1]:s
   const numbering=s.match(/^题号\s*[:：]?\s*([\d\s,，|｜、]+)$/)
   if(numbering){
    flush();inKey=true;columns=numbering[1].match(/\d+/g)?.map(Number)
    used.add(page);return
   }
   if(columns){
    const vals=tail.split(/[\s|｜,，、]+/).filter(Boolean)
    if(vals.length===columns.length&&vals.every(x=>binary.test(x)||/^[A-Ha-h]{1,8}$/.test(x)||blank(x))){
     keyLine(columns.map((n,j)=>[n,vals[j]]),loc)
     columns=null;used.add(page);return
    }
    issues.push(loc+' · 题号与答案列数或格式不符，未顺序猜配');columns=null
   }
   const annotated=tail.match(/^(.+?)\s*(?:【?解析】?|解答)\s*[:：]\s*(.+)$/)
   if(annotated){
    const entry=pairs(annotated[1].trim())
    if(entry.length===1){
     flush();inKey=true;keyLine(entry,loc);lastKey.explanation=annotated[2];used.add(page);return
    }
   }
   const seq=/^[（(【[]?\d/.test(tail)?pairs(tail):[]
   if(seq.length&&(marker||inKey||seq.length>1||rec?.options.length>=2||records.length)){
    flush();inKey=true;keyLine(seq,loc);used.add(page);return
   }
   if(marker&&!tail){
    if(rec&&/答案\s*[:：]\s*$/.test(s)&&!/^.*答案(?:汇总|表)/.test(s)){mode='await';used.add(page);return}
    flush();inKey=true;keySection='';used.add(page);return
   }
   if(inKey){
    used.add(page)
    if(lastKey&&/^(解析|说明|解答)\s*[:：]/.test(s))lastKey.explanation=s.replace(/^.*?[:：]\s*/,'')
    else issues.push(loc+' · 集中答案格式或题号不明，请核对 '+s.slice(0,60))
    return
   }
   if(marker&&rec&&!rec.evidence.length&&/^(?:[A-Ha-h√×]+[\s,，、;；]+)+[A-Ha-h√×]+$/.test(tail)&&records.some(r=>r.no!=null&&!r.evidence.length)){
    // A bare sequence could also be a multi-select answer. Keep it as unassigned evidence.
    const group=records.filter(r=>r.no!=null&&!r.evidence.length)
    for(const row of [...group,rec]){
     row.ambiguous=true
     row.evidence.push({value:tail,where:loc,method:'无题号候选'})
    }
    used.add(page);mode='answer';return
   }
   if(marker||mode==='await'&&/^(?:[a-hA-H,，、\s]+|对|错|正确|错误|√|×)$/.test(s)){
    used.add(page)
    if(!rec){issues.push(loc+' · 孤立答案，请核对');return}
    rec.evidence.push({value:annotated?annotated[1].trim():tail,where:loc,method:'题内答案'})
    if(annotated)rec.explanation=annotated[2]
    mode='answer';return
   }
   if((m=s.match(/^[【\[]?(?:答案)?解析[】\]]?\s*[:：]?\s*(.*)$/))){
    if(rec){rec.explanation+=(rec.explanation?'\n':'')+m[1];mode='explanation';used.add(page)}
    return
   }
   const inline=s.includes('答案')&&s.match(/^(.+?)\s*(?:【(?:正确|参考)?答案】|(?:正确|参考)?答案\s*[:：])\s*(.+)$/)
   if(inline&&inline[1].length<5000&&!/^(?:解答|解析)/.test(s)&&mode!=='explanation'){
    read(inline[1],page,lineNo);read('答案：'+inline[2],page,lineNo);return
   }
   const start=s.match(/^(?:第\s*(\d+)\s*题\s*[:：.、]?|[（(](\d+)[）)]|(\d+)\s*(?:[、．)）]|[.](?!\d)))\s*(.*)$/)
   if(start||mode==='answer'||!rec)begin(page,lineNo,start?+(start[1]||start[2]||start[3]):null)
   const body=start?start[4]:s
   rec.endPage=page
   if(mode==='explanation'){rec.explanation+='\n'+text;return}
   const chunks=body.split(/(?<=\s)(?=[A-HＡ-Ｈ][、.．)）:：]\s*\S)/)
   for(const chunk of chunks){
    const opt=chunk.trim().match(/^([A-HＡ-Ｈ])[、.．)）:：]\s*(.*)$/i)
    if(opt){
     lastOpt=letters.indexOf(opt[1].normalize('NFKC').toUpperCase())
     if(lastOpt in rec.options)rec.bad=true
     rec.options[lastOpt]=opt[2];mode='option'
    }else if(mode==='option'){
     rec.options[lastOpt]+=(rec.options[lastOpt]?'\n':'')+chunk.trim()
    }else{
     rec.question+=(rec.question?'\n':'')+chunk.trim()
    }
   }
  }
  pages.forEach((text,n)=>text.replace(/\r\n?/g,'\n').split('\n').forEach((line,i)=>read(line,n+1+pageOffset,i+1)))
  flush()
  const numbered=new Map()
  for(const r of records){
   if(r.no==null)continue
   if(!numbered.has(r.no))numbered.set(r.no,[])
   numbered.get(r.no).push(r)
  }
  for(const k of keys){
   const candidates=(numbered.get(k.no)||[]).filter(r=>!k.section||k.section===r.section)
   if(!candidates.length){issues.push(k.where+' · 未匹配到第 '+k.no+' 题，答案 '+k.value);continue}
   for(const r of candidates){
    if(candidates.length>1)r.ambiguous=true
    r.evidence.push({...k,method:candidates.length>1?'同号候选':k.method})
    if(k.explanation&&!r.explanation&&candidates.length===1)r.explanation=k.explanation
   }
  }
  const questions=records.filter(r=>r.options.length||r.evidence.length||placeholder(r.question)||subjective(r.question)||missingStem(r.question)||r.no!=null&&(r.section||keys.length||/[？?（(]\s*[）)]?$/.test(r.question)))
  for(const r of questions){
   for(let p=r.page;p<=r.endPage;p++)used.add(p)
  }
  return {records:questions,issues,used,structured:!!(questions.length||keys.length||inKey)}
 }
 function assemble(records){
  const groups=new Map(),issues=[],bank=[]
  let dupes=0
  for(const r of records){
   const opts=Array.from(r.options,x=>(x||'').trim())
   while(opts.length&&!opts.at(-1))opts.pop()
   if(!opts.length&&(r.section==='判断'||r.evidence.some(x=>binary.test(x.value))))opts.push('正确','错误')
   const stub=placeholder(r.question)||missingStem(r.question)||opts.some(placeholder)
   const essay=subjective(r.question)
   if(!r.question||opts.length>8||(!stub&&!essay&&(r.bad||opts.length<2||opts.some(x=>!x)||new Set(opts).size!==opts.length))){
    issues.push(r.source+' · 检查题干、连续且不同的选项　'+r.question.slice(0,42));continue
   }
   const id=JSON.stringify([r.question,opts,r.origin,stub||essay?r.source:null])
   let group=groups.get(id)
   if(!group){
    group={r,opts,stub,evidence:[],locations:[],versions:new Set()}
    groups.set(id,group)
   }
   const ev=r.evidence.map(e=>({...e,origin:r.origin}))
   const fingerprint=ev.map(e=>choices(e.value,opts)?.join()||e.value).sort().join('|')
   if(group.versions.has(fingerprint))dupes++
   group.versions.add(fingerprint)
   group.disputed||=[r.question,r.note,r.explanation,...opts,...ev.map(e=>e.value)].some(s=>s&&disputed(s))
   group.ambiguous||=r.ambiguous
   group.locations.push([r.source,r.note].filter(Boolean).join(' · '))
   for(const e of ev)group.evidence.push({...e,...(r.explanation&&!e.explanation?{explanation:r.explanation}:{})})
  }
  for(const {r,opts,stub,evidence,locations,ambiguous,disputed:flagged} of groups.values()){
   const defined=evidence.filter(e=>!blank(e.value))
   const valid=defined.map(e=>choices(e.value,opts))
   const distinct=new Set(valid.filter(Boolean).map(label))
   const status=stub?'placeholder':subjective(r.question)?'subjective':flagged?'disputed':ambiguous?'ambiguous':!defined.length?'missing':distinct.size>1?'conflict':
    valid.includes(null)?'invalid':r.origin===sourceKinds[4]?'model':''
   const explanation=r.explanation||defined.find(e=>e.explanation)?.explanation||''
   if(status)issues.push(r.source+' · '+statuses[status]+'　'+r.question.slice(0,44))
   if(status==='invalid'&&defined.length===1&&/^[A-Ha-h]$/.test(defined[0].value))continue
   const correct=status?[]:valid[0]
   const ref=defined[0]?.value||''
   const q=stamp({question:r.question,options:opts,answer:correct[0]??null,choices:correct,explanation,
    originalAnswer:!status?ref:'',source:locations[0],endPage:r.endPage,
    number:r.no,locations,evidence},r.origin,r.fileName,r.page)
   if(status){
    if(['placeholder','disputed','conflict','ambiguous','subjective'].includes(status)){
     q.declaredOrigin=q.origin
     q.origin=statuses[status]
     q.source=q.origin+' · '+locations[0]
    }
    q.reviewStatus=status;q.basis=statuses[status]+'，需人工核对'}
   else if(defined.length>1)q.repeatedAnswers=defined.length-1
   bank.push(q)
  }
  return {bank,issues,dupes}
 }
 return {scan,assemble,ready,label,choices,statuses,originOf}
})()

