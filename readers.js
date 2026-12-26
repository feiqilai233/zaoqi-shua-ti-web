// 浏览器内解析课件：PDF / PPTX / DOCX / TXT / MD，不上传文件、不依赖本机服务。
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'

function splitPages(text) {
  return text.match(/[\s\S]{1,3500}(?:\n|$)|[\s\S]{1,3500}/g) || ['']
}

async function readPDF(file) {
  const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise
  const pages = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const content = await page.getTextContent()
    const lines = []
    let lastY = null, line = ''
    for (const item of content.items) {
      if (!item.str) continue
      const y = item.transform?.[5]
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
        if (line.trim()) lines.push(line.trim())
        line = ''
      }
      line += item.str + (item.hasEOL ? '\n' : ' ')
      lastY = y
    }
    if (line.trim()) lines.push(line.trim())
    pages.push(lines.join('\n'))
  }
  return pages
}

async function readPPTX(file) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const names = Object.keys(zip.files)
    .filter(n => /^ppt\/slides\/slide(\d+)\.xml$/.test(n))
    .sort((a, b) => Number(a.match(/slide(\d+)/)[1]) - Number(b.match(/slide(\d+)/)[1]))
  if (!names.length) throw Error('未找到幻灯片页面')
  const pages = []
  for (const name of names) {
    const xml = await zip.files[name].async('string')
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    pages.push([...doc.getElementsByTagNameNS('*', 'p')]
      .map(p => [...p.getElementsByTagNameNS('*', 't')].map(t => t.textContent).join(''))
      .filter(Boolean).join('\n'))
  }
  return pages
}

async function readDOCX(file) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const name = Object.keys(zip.files).find(n => /(^|\/)word\/document\.xml$/.test(n))
  if (!name) throw Error('未找到 Word 正文')
  const xml = await zip.files[name].async('string')
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const text = [...doc.getElementsByTagNameNS('*', 'p')]
    .map(p => [...p.getElementsByTagNameNS('*', 't')].map(t => t.textContent).join(''))
    .join('\n')
  return splitPages(text)
}

async function readMaterial(file) {
  if (file.size > 67108864) throw Error('文件上限 64 MB')
  const name = file.name || ''
  if (/\.pdf$/i.test(name)) return readPDF(file)
  if (/\.pptx$/i.test(name)) return readPPTX(file)
  if (/\.ppt$/i.test(name)) throw Error('旧式 .ppt 暂不支持，请在电脑上另存为 .pptx 后再上传')
  if (/\.docx$/i.test(name)) return readDOCX(file)
  if (/\.(txt|md|csv)$/i.test(name)) return splitPages(await file.text())
  throw Error('支持 PDF、PPTX、DOCX、TXT、MD 格式')
}
