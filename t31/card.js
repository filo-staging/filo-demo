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
  const show = (message, limit, ...ids) => ({message, limit, ids, gaps, checks})

  if (r.status !== 'Completa') {
    checks.splice(1)
    return show('Composizione da completare', 'Cerca fibre e quote sulla stessa sezione. Nessuna percentuale stimata.')
  }
  if (!r.supported) return show('Categoria fuori prova', 'Per questo capo sono disponibili solo controlli generali.')

  const movement = () => show('È presente una fibra elastica, l’elastan.',
    'La definizione riguarda la fibra. Non indica quanto si allunga il capo o come riprende la forma.', elastic)
  const vapour = () => show('In aria umida la lana può assorbire vapore acqueo.',
    'Questo non misura quanta aria passa attraverso il tessuto.', wool)
  if (available.has(elastic) && (use === 'movement' || category === 'jeans')) return movement()
  if (category === 'sweater' && available.has(wool)) return vapour()
  if (available.has(cotton) && available.has(pet)) return show(
    'Il cotone assorbe acqua. Il PET senza modifiche superficiali si bagna con difficoltà.',
    'La voce “poliestere” non conferma questa condizione. Non si deducono trasporto dell’acqua, impermeabilità o asciugatura del tessuto.', cotton, pet)
  if (available.has(cotton)) return show('A contatto con l’acqua, la cellulosa del cotone ne favorisce l’assorbimento.',
    'Non indica quanto in fretta si asciuga il capo.', cotton)
  if (available.has(wool)) return vapour()
  if (available.has(viscose)) return show('La viscosa convenzionale può assorbire umidità.',
    'La fonte non distingue acqua liquida e vapore e non misura i tempi di asciugatura.', viscose)
  if (available.has(elastic)) return movement()
  if (available.has(pet)) return show('Il PET senza modifiche superficiali si bagna con difficoltà a contatto con acqua liquida.',
    '“Poliestere” non conferma questa condizione. Non indica impermeabilità o trasporto di liquidi nel capo.', pet)
  return show('Proprietà non determinabili', 'Mancano note applicabili alle fibre con quota positiva. Non è un difetto del capo.')
}
