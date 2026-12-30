import { selectCard, materialNote, sectionSwitcher, compositionLabel } from './card.js'
import { evaluate } from './evaluate.js'
const get = id => document.getElementById(id)
const form = document.querySelector('form')
const result = get('result')
function append(parent, tag, text = '') {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}
function clear() {
  result.hidden = true
  get('error').textContent = ''
}
function addRow() {
  clear()
  const row = append(get('rows'), 'div')
  row.className = 'row'
  const label = append(row, 'input')
  label.placeholder = 'Fibra IT / EN'
  label.setAttribute('aria-label','Fibra')
  label.setAttribute('list','names')
  const amount = append(row,'input')
  amount.inputMode = 'decimal'
  amount.placeholder = '%'
  amount.setAttribute('aria-label','Percentuale')
  const remove = append(row,'button','×')
  remove.type = 'button'
  remove.setAttribute('aria-label','Rimuovi fibra')
  remove.onclick = () => { row.remove(); clear() }
  return label
}
function color(index) {
  return ['#41668a','#9973a5','#af8455','#547f89','#635880','#857669'][index % 6]
}
function render(r, db) {
  result.replaceChildren()
  const line = text => append(result,'p',text)
  const card = selectCard(r, get('category').value, get('use').value)
  const price = r.cents === null ? '' : ' · ' + (r.cents/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'})
  const category = get('category')
  const name = {tshirt:'Maglietta',sweater:'Maglione'}[category.value] ?? category.selectedOptions[0].text
  append(result,'h1',name + price)
  const section = r.section === 'Unica' ? '' : r.section + ' · '
  if (r.status === 'Completa') line(section + compositionLabel(r.composition))
  else if (section) line(r.section)
  if (r.total > 0) {
    const bar = append(result,'div')
    bar.className = 'bar'
    bar.setAttribute('aria-hidden','true')
    for (const [i,row] of r.composition.entries()) {
      if (!row.percent) continue
      const segment = append(bar,'span')
      segment.style.width = row.percent + '%'
      segment.style.background = color(i)
    }
  }
  for (const [i,row] of r.composition.entries()) {
    const item = line('')
    if (row.percent > 0) {
      const key = append(item,'span')
      key.className = 'key'
      key.style.background = color(i)
    }
    const percent = row.percent === null ? 'Quota mancante' : row.percent.toLocaleString('it-IT') + '%'
    item.append(percent + ' ' + row.rawLabel)
    if (materialNote(row)) append(item,'small',' · ' + materialNote(row))
  }
  if (card.gaps.length && card.ids.length) line('Informazioni disponibili solo per alcuni materiali. Senza note per ' + card.gaps.join(', ') + '.')
  append(result,'h2',card.message)
  for (const [label,text] of card.materials ?? []) {
    const block = line('')
    block.className = 'note'
    append(block,'strong',label)
    block.append(' · ' + text)
  }
  line(card.limit)
  if (card.checks.length) append(result,'h2','Controlli per il capo e l’uso')
  const list = append(result,'ul')
  for (const check of card.checks) append(list,'li',check)
  const details = append(result,'details')
  append(details,'summary','Approfondimenti, metodo e fonti')
  append(details,'p','T3.1 · Dati T1.3. Solo quote positive di una sezione completa. Capo e uso orientano la scelta della nota, senza fare medie. Il prezzo non incide.')
  append(details,'p','Qualità e durata non si ricavano dal prezzo o dalle fibre. Dati mancanti non indicano difetti.')
  append(details,'p',r.notes.length ? 'Fonti accanto alle note. I link richiedono rete.' : 'Nessuna fonte applicata.')
  for (const c of [...r.notes].sort((a,b) => Number(card.ids.includes(b.id)) - Number(card.ids.includes(a.id)))) {
    const article = append(details,'article')
    append(article,'h2',db.fibers.find(f => f.id === c.fiberIds[0]).name.it + (card.ids.includes(c.id) ? ' · in sintesi' : ' · fibra'))
    append(article,'p',c.conditions.it + ' ' + c.description.it)
    append(article,'strong',c.limitations.it)
    for (const ref of c.references) {
      const s = db.sources.find(x => x.id === ref.sourceId)
      const link = append(append(article,'p'),'a',s.title + ' (' + s.year + ')')
      link.href = s.url
      link.target = '_blank'
      link.rel = 'noreferrer'
      append(article,'small',ref.locator)
    }
  }
  const edit = append(result,'button','Modifica dati')
  edit.type = 'button'
  edit.onclick = () => {
    clear()
    form.focus()
    form.scrollIntoView()
  }
  result.hidden = false
  result.focus()
  result.scrollIntoView()
}

try {
  const db = {}
  for (const key of ['categories','fibers','claims','sources']) {
    const data = await (await fetch(key + '.json')).json()
    db[key] = data[key]
  }
  for (const c of db.categories) get('category').add(new Option(c.name.it,c.id))
  get('category').add(new Option('Altro','other'))
  for (const f of db.fibers) for (const name of Object.values(f.name)) get('names').append(new Option(name,name))
  addRow()
  get('add').onclick = () => addRow().focus()
  form.oninput = clear
  // Keep the original inputs, including incomplete rows, only in this page.
  const switchSection = sectionSwitcher(get('part').value)
  get('part').onchange = () => {
    clear()
    const rows = get('rows')
    rows.replaceChildren(...switchSection(get('part').value, rows.children))
    if (!rows.childElementCount) addRow()
  }
  form.onsubmit = event => {
    event.preventDefault()
    clear()
    try {
      const rows = Array.from(get('rows').children,row => [row.children[0].value,row.children[1].value])
      render(evaluate({rows,category:get('category').value,section:get('part').value,
        use:get('use').value,price:get('price').value,confirmed:true},db),db)
    } catch (error) { get('error').textContent = error.message }
  }
  form.querySelector('[type=submit]').disabled = false
} catch { get('error').textContent = 'Dati non disponibili. Riprova con la rete attiva.' }
try {
  const registration = await navigator.serviceWorker.register('./sw.js')
  // A parent app can already control this page. Wait for T3.1 itself.
  const deadline = performance.now() + 15000
  while (registration.installing || registration.active?.state !== 'activated') {
    if (performance.now() >= deadline) throw Error()
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  if (registration.waiting) {
    get('network').textContent = 'Aggiornamento pronto. Chiudi tutte le schede T3.1 e riapri.'
  } else {
    await verifyCache(registration)
  }
} catch { get('network').textContent = 'Offline non disponibile' }

async function verifyCache(registration) {
  const cache = await caches.open('filo-t31:' + registration.scope + ':v3')
  for (const file of ['index.html','manifest.webmanifest','filo-180.png','ui.js','evaluate.js', 'card.js',
    'categories.json','claims.json','fibers.json','sources.json']) {
    if (!await cache.match(new URL(file, registration.scope))) throw Error()
  }
  get('network').textContent = 'Cache pronta'
}
