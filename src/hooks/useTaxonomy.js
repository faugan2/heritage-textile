import { useEffect, useMemo, useState } from 'react'
import { subscribeList, COUNTRIES_COL } from '../services/taxonomy'

// Noms des éléments actifs d'une liste (catégories ou pays)
export function useActiveNames(colName) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => subscribeList(colName, list => {
    setItems(list)
    setLoading(false)
  }), [colName])

  const names = useMemo(() => items.filter(i => i.active).map(i => i.name), [items])
  return { names, loading }
}

// Drapeaux des pays actifs : { 'Togo': 'https://…', … }
// Une seule écoute Firestore partagée par toute l'application
let latestCountries = null
const countryListeners = new Set()
let stopCountries = null

function ensureCountryStore() {
  if (stopCountries) return
  stopCountries = subscribeList(COUNTRIES_COL, items => {
    latestCountries = items
    countryListeners.forEach(fn => fn(items))
  })
}

export function useCountryFlags() {
  const [items, setItems] = useState(latestCountries || [])

  useEffect(() => {
    countryListeners.add(setItems)
    ensureCountryStore()
    if (latestCountries) setItems(latestCountries)
    return () => { countryListeners.delete(setItems) }
  }, [])

  const flags = useMemo(() => {
    const map = {}
    items.forEach(i => { if (i.active && i.flagUrl) map[i.name] = i.flagUrl })
    return map
  }, [items])
  return { flags }
}
