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
function render(r, db) {
  result.replaceChildren()
  const line = text => append(result,'p',text)
  append(result,'h1','Da sapere')
  line([get('category').selectedOptions[0].text, r.section, r.status,
    r.cents === null ? '' : (r.cents/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'})].filter(Boolean).join(' · '))
  for (const row of r.composition) {
    line(row.rawLabel + ' · ' + (row.percent === null ? 'quota ignota' : row.percent + '%') +
      (!row.id ? ' · fibra non riconosciuta' : ''))
  }
  if (!r.supported) line('Categoria fuori prova. Solo controlli generali.')
  if (r.status !== 'Completa') line('Cerca le quote mancanti sulla stessa sezione. Nessuna quota stimata.')
  else if (r.supported && !r.notes.length) line('Nessuna nota generale disponibile per queste fibre.')
  line(r.notes.some(c => c.fiberIds.includes('elastane'))
    ? 'Se cerchi elasticità, verifica quanto il capo segue il movimento. L’elastan da solo non lo garantisce.'
    : 'La composizione da sola non dice come ti sentirai indossando il capo.')
  append(result,'h2','Cosa verificare prima dell’acquisto')
  const list = append(result,'ul')
  for (const check of r.practical) append(list,'li',check)
  const details = append(result,'details')
  append(details,'summary','Approfondimenti sui materiali')
  append(details,'p','Le fibre formano il filato. Come il filato diventa tessuto e come il capo è confezionato qui restano ignoti.')
  for (const row of r.composition.filter(x => x.id && x.percent > 0 && !r.notes.some(c => c.fiberIds.includes(x.id))))
    append(details,'p',row.rawLabel + ' · nessuna nota utilizzabile in questa scheda.')
  for (const c of r.notes) {
    const article = append(details,'article')
    append(article,'h2',db.fibers.find(f => f.id === c.fiberIds[0]).name.it + ' · fibra')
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
  append(result,'h2','Limiti e fonti')
  line('Qualità e durata non si ricavano dal prezzo o dalle fibre. Dati mancanti non indicano difetti.')
  line('T3 · T1.3' + (r.notes.length ? ' · Fonti accanto alle note. I link richiedono rete.' : ' · Nessuna fonte applicata.'))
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
  get('part').onchange = () => {
    get('rows').replaceChildren()
    addRow()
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
  // A parent app can already control this page. Wait for T3 itself.
  const deadline = performance.now() + 15000
  while (registration.active?.state !== 'activated') {
    if (performance.now() >= deadline) throw Error()
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  const cache = await caches.open('filo-t3:' + registration.scope + ':v2')
  for (const file of ['index.html','manifest.webmanifest','filo-180.png','ui.js','evaluate.js',
    'categories.json','claims.json','fibers.json','sources.json']) {
    if (!await cache.match(new URL(file, registration.scope))) throw Error()
  }
  get('network').textContent = 'Cache pronta'
} catch { get('network').textContent = 'Offline non disponibile' }
