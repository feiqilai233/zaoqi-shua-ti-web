const letters='ABCDEFGH'
const columns=['题目',...letters,'答案','解析']
function template(){
 const w=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([columns,['2+3=?','4','5','','','','','','','B','示例，使用时删除'],['哪些是偶数？','2','3','4','','','','','','AC',''],['地球是行星','','','','','','','','','正确','']])
 s['!cols']=columns.map(x=>({wch:x==='题目'?48:16}))
 XLSX.utils.book_append_sheet(w,s,'练习')
 XLSX.writeFile(w,'趁早刷题-批量模板.xlsx')
}
let pending=[],issues=[],seen,dupes,busy=false
function resetPreview(){
 pending=[]; preview.innerHTML='';commit.disabled=true
}
function accept(src,question,options,answer,explanation=''){
 question=question.trim()
 while(options.length&&!options.at(-1))options.pop()
 let a=answer.trim().toUpperCase().replace(/[,，、\s；;]/g,'')
 if(!options.length&&/^(对|错|正确|错误|√|×|T|F|TRUE|FALSE)$/.test(a)){
 options=['正确','错误'];a=/^(对|正确|√|T|TRUE)$/.test(a)?'A':'B'
 }
 if(!question||options.length>8||options.length<2||options.some(x=>!x)||new Set(options).size!==options.length||!a||[...a].some(c=>!letters.slice(0,options.length).includes(c))||new Set(a).size!==a.length){
 issues.push(src+' · 检查题干、连续且不同的选项和答案　'+question.slice(0,45));return
 }
 const choices=[...a].sort().map(x=>letters.indexOf(x))
 const id=JSON.stringify([question,options])
 const signature=choices.join(',')
 if(seen.has(id)){
 if(seen.get(id)===signature)dupes++
 else issues.push(src+' · 同题答案冲突，保留先前答案，请核对　'+question.slice(0,45))
 return
 }
 seen.set(id,signature)
 pending.push({question,options,answer:choices[0],choices,explanation,source:src})
}
function parseText(text,src,collect=accept,errors=issues){
 let q='',opts=[],ans='',exp='',at=1,mode='q',k=-1
 function flush(){
 if(q||opts.length||ans||exp)collect(src+' 第'+at+'行',q,opts,ans,exp)
 q=ans=exp='';opts=[];mode='q';k=-1
 }
 text.replace(/\r/g,'').split('\n').forEach((raw,i)=>{
 const line=raw.trim()
 if(!line){if(ans&&mode==='exp')flush();return}
 let m
 if((m=line.match(/^(?:参考)?答案\s*[:：]\s*(.*)$/))){
 ans=m[1];mode='answer';return
 }
 if((m=line.match(/^解析\s*[:：]\s*(.*)$/))){exp=m[1];mode='exp';return}
 if(/^\d+[、.．)]\s*/.test(line)&&(ans||opts.length))flush()
 if((m=line.match(/^([A-H])[、.．)）:：]\s*(.+)$/i))&&mode!=='exp'){
 k=letters.indexOf(m[1].toUpperCase());while(opts.length<=k)opts.push('')
 if(opts[k]){errors.push(src+' 第'+(i+1)+'行 · 选项重复，请检查分题');opts[8]='无效'}
 opts[k]=m[2];mode='option';return
 }
 if(mode==='answer')flush()
 if(mode==='exp')exp+='\n'+raw
 else if(mode==='option')opts[k]+='\n'+raw
 else if(!q){q=line.replace(/^\d+[、．)]\s*|^\d+\.(?!\d)\s*/,'');at=i+1}
 else q+='\n'+raw
 })
 flush()
}
async function parseFile(f){
 const src=f.name
 if(f.size>8*1024*1024)throw Error('单文件限 8 MB')
 if(/\.txt$/i.test(src))return parseText(await f.text(),src)
 const buf=await f.arrayBuffer()
 if(/\.docx$/i.test(src)){
 const z=XLSX.CFB.read(new Uint8Array(buf),{type:'array'})
 const part=z.FileIndex[z.FullPaths.findIndex(x=>x.endsWith('/word/document.xml'))]
 if(!part)throw Error('未找到 Word 正文')
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(part.content),'application/xml')
 return parseText([...doc.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n'),src)
 }
 const w=XLSX.read(buf,{sheetRows:5002,codepage:65001})
 for(const name of w.SheetNames){
 const sheet=w.Sheets[name],tag=src+' / '+name
 if(!sheet?.['!ref'])continue
 const r=XLSX.utils.decode_range(sheet['!fullref']||sheet['!ref'])
 if(r.e.c>100||r.e.r>5000){issues.push(tag+' · 请拆分为每表最多5000题、100列');continue}
 const rows=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:true})
 const h=rows.shift().map(x=>String(x).trim().toUpperCase().replace(/^题干$/,'题目').replace(/^正确答案$/,'答案').replace(/^选项([A-H])$/,'$1'))
 if(!h.includes('题目')||!h.includes('答案')){issues.push(tag+' · 首行缺少题目或答案列');continue}
 rows.forEach((row,n)=>{
 if(!row.some(x=>String(x).trim()))return
 const get=x=>String(row[h.indexOf(x)]??'').trim()
 accept(tag+' 第'+(r.s.r+n+2)+'行',get('题目'),[...letters].map(get),get('答案'),get('解析'))
 })
 }
}
async function inspectBatch(){
 if(busy)return
 resetPreview();busy=true;issues=[];dupes=0;seen=new Map()
 preview.textContent='正在检查题目…'
 const files=[...fileInput.files]
 fileInput.disabled=pasted.disabled=true
 try{
 for(const f of files){
 const before=pending.length+issues.length+dupes
 try{await parseFile(f);if(before===pending.length+issues.length+dupes)issues.push(f.name+' · 未识别到题目')}
 catch(e){issues.push(f.name+' · '+e.message)}
 }
 if(pasted.value.trim())parseText(pasted.value,'粘贴文本')
 preview.innerHTML='<h3>可导入 '+pending.length+' 题 · 批内重复 '+dupes+' · 待检查 '+issues.length+'</h3>'+
 issues.map(x=>'<div class="problem">'+esc(x)+'</div>').join('')+
 pending.map((q,i)=>'<details><summary>'+(i+1)+'. '+esc(q.question.slice(0,55))+'　· '+q.choices.map(k=>letters[k]).join('')+'</summary><p>'+esc([q.source,q.question,...q.options.map((x,j)=>letters[j]+'. '+x),q.explanation].join('\n'))+'</p></details>').join('')
 commit.disabled=!pending.length
 }finally{busy=false;fileInput.disabled=pasted.disabled=false}
}
function importBatch(){
 if(!pending.length||busy)return
 const name=titleInput.value.trim()||fileInput.files[0]?.name.replace(/\.[^.]+$/,'')||'粘贴练习 '+(state.custom.length+1)
 const item={name,cat:'我的题库',icon:'自建',bank:pending}
 state.custom.push(item)
 if(!save()){state.custom.pop();return}
 banks.push(item);box.close();fileInput.value=titleInput.value=pasted.value='';resetPreview();start(banks.length-1)
}
