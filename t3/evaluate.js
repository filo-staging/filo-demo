const checks = new Map([
  ['jeans', 'Siediti e piega le ginocchia. La cintura stringe o il tessuto tira?'],
  ['tshirt', 'Alza le braccia. Controlla se il bordo sale troppo e se il collo tira.'],
  ['sweater', 'Provalo sopra lo strato abituale. Controlla spalle e polsini.']
])
const uses = new Map([
  ['skin', 'Prova il contatto con la pelle anche lungo le cuciture.'],
  ['movement', 'Ripeti il gesto che farai più spesso e verifica se hai spazio per muoverti.'],
  ['daily', 'Confronta le istruzioni di cura con la tua routine di lavaggio.']
])

function hundredths(value, max, field) {
  if (!value) return null
  if (!/^\d+([.,]\d{1,2})?$/.test(value)) throw Error(field + ' richiede un numero positivo o zero con al massimo due decimali.')
  const [whole, fraction = ''] = value.split(/[.,]/)
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(n) || n > max) throw Error(field + ' fuori intervallo.')
  return n
}

export function evaluate({category, section, rows, price = '', use, confirmed}, db) {
  if (confirmed !== true) throw Error('Conferma i dati inseriti.')
  const seen = new Set()
  let total = 0
  const composition = []
  for (const [label, amount] of rows) {
    const rawLabel = label.trim()
    const n = hundredths(amount.trim(), 10000, 'Percentuale')
    if (!rawLabel && n === null) continue
    if (!rawLabel) throw Error('Indica la fibra oppure scrivi “sconosciuta”.')
    const key = rawLabel.toLowerCase()
    const fiber = db.fibers.find(f => [...Object.values(f.name), ...f.aliases.it, ...f.aliases.en].includes(key))
    const id = fiber?.id ?? null
    if (seen.has(id ?? key)) throw Error('Fibra ripetuta. Controlla le righe e la sezione.')
    seen.add(id ?? key)
    total += n ?? 0
    composition.push({rawLabel, id, percent:n === null ? null : n / 100})
  }
  if (total > 10000 || (total === 10000 && composition.some(r => r.percent === null)))
    throw Error('Quote incoerenti. Ricontrolla il totale della sola sezione scelta.')
  const status = !composition.length ? 'Sconosciuta' : total === 10000 ? 'Completa' : 'Parziale'
  const supported = checks.has(category) && db.categories.some(c => c.id === category)
  const notes = supported && status === 'Completa' ? db.claims.filter(c =>
    c.level === 'fiber' && c.verificationStatus === 'passage-checked' &&
    ['general','regulatory-definition'].includes(c.evidenceType) &&
    (!c.categoryIds || c.categoryIds.includes(category)) &&
    c.fiberIds.length === 1 && composition.some(r => r.id === c.fiberIds[0] && r.percent > 0) &&
    c.references.length && c.references.every(ref => db.sources.some(s => s.id === ref.sourceId))
  ) : []
  const practical = [supported && checks.get(category), uses.get(use),
    'Controlla le cuciture e segui l’etichetta originale per la cura.'].filter(Boolean)
  return {section, composition, total:total/100, status, supported, notes, practical,
    cents:hundredths(price.trim(), Number.MAX_SAFE_INTEGER, 'Prezzo')}
}
