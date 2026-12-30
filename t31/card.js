const cotton = 'comfort-water-absorption'
const pet = 'comfort-wettability'
const wool = 'comfort-vapour-sorption'
const viscose = 'comfort-viscose-water-absorption'
const elastic = 'eu-elastane-recovery'

export function selectCard(r, category, use) {
  const available = new Set(r.notes.map(note => note.id))
  const gaps = r.supported && r.status === 'Completa' ? r.composition
    .filter(row => row.percent > 0 && !r.notes.some(note => note.fiberIds.includes(row.id)))
    .map(row => row.rawLabel) : []
  const checks = r.practical.slice(0, 2)
  if (checks.includes(r.practical.at(-1))) checks[checks.length - 1] = 'Controlla le cuciture.'
  if (use && r.supported) checks.reverse()
  if (use === 'movement' && r.supported) {
    // Jeans e maglietta hanno già una prova di movimento specifica.
    checks.splice(category === 'sweater' ? 1 : 0, 1)
  }
  const show = (message, limit, ...ids) => ({message, limit, ids, gaps, checks})

  if (r.status !== 'Completa') {
    checks.splice(1)
    if (!r.composition.length) return show('Composizione non indicata', 'Cerca le fibre e le percentuali sulla stessa sezione dell’etichetta.')
    const missing = ((10000 - Math.round(r.total * 100)) / 100).toLocaleString('it-IT')
    return show('Composizione incompleta', 'Quota mancante per arrivare al 100%: ' + missing + '%. Controlla la stessa sezione dell’etichetta.')
  }
  if (!r.supported) return show('Categoria fuori prova', 'Per questo capo sono disponibili solo controlli generali.')

  const movement = () => show('È presente una fibra elastica, l’elastan.',
    'La definizione riguarda la fibra. Non indica quanto si allunga il capo o come riprende la forma.', elastic)
  const vapour = () => show('In aria umida la lana può assorbire vapore acqueo.',
    'Questo non misura quanta aria passa attraverso il tessuto.', wool)
  if (available.has(elastic) && (use === 'movement' || category === 'jeans')) return movement()
  if (category === 'sweater' && available.has(wool)) return vapour()
  if (available.has(cotton) && available.has(pet)) return {
    ...show(
      'Le fibre a contatto con l’acqua',
      'La sola voce “poliestere” non conferma il tipo di fibra né i trattamenti. Non si possono dedurre asciugatura, impermeabilità o trasporto dell’acqua nel tessuto.', cotton, pet),
    materials: [
      ['Cotone', 'La cellulosa del cotone favorisce l’assorbimento dell’acqua.'],
      ['Poliestere', 'Se è PET senza modifiche superficiali, la superficie si bagna con difficoltà.']
    ]
  }
  if (available.has(cotton)) return show('A contatto con l’acqua, la cellulosa del cotone ne favorisce l’assorbimento.',
    'Non indica quanto in fretta si asciuga il capo.', cotton)
  if (available.has(wool)) return vapour()
  if (available.has(viscose)) return show('La viscosa convenzionale può assorbire umidità.',
    'La fonte non distingue acqua liquida e vapore e non misura i tempi di asciugatura.', viscose)
  if (available.has(elastic)) return movement()
  if (available.has(pet)) return show('A contatto con acqua liquida, il PET senza modifiche superficiali si bagna con difficoltà.',
    'La voce “poliestere” non conferma il tipo di fibra né i trattamenti. Non indica impermeabilità o trasporto di liquidi nel capo.', pet)
  return show('Informazioni insufficienti', 'FILO non ha informazioni applicabili ai materiali indicati. Questo non segnala un difetto del capo.')
}

// Nomi espliciti del vocabolario FILO esterni alle sei fibre della prova.
// Nessun riconoscimento approssimativo o attribuzione di proprietà.
const outside = new Set(['lino','linen','canapa','hemp','lana merino','merino wool',
  'cashmere','seta','silk','modal','lyocell','acrilico','acrylic','acetato','acetate'])

export function materialNote(row) {
  if (row.id) return ''
  if (['sconosciuta','unknown'].includes(row.rawLabel.toLowerCase())) return 'Materiale non indicato.'
  return outside.has(row.rawLabel.toLowerCase())
    ? 'Fibra non ancora presente nel database FILO di questa prova.'
    : 'Nome non riconosciuto. Verifica la dicitura sull’etichetta.'
}

// Una sola sezione attiva. Le altre restano in memoria fino al ricaricamento.
export function sectionSwitcher(current) {
  const sections = new Map()
  return (next, rows) => {
    sections.set(current, Array.from(rows))
    current = next
    const restored = sections.get(current) ?? []
    sections.delete(current)
    return restored
  }
}

export function compositionLabel(rows) {
  return rows.some(row => row.percent > 0 && !row.id && !outside.has(row.rawLabel.toLowerCase()))
    ? 'Percentuali complete · materiale da verificare'
    : 'Composizione completa'
}
