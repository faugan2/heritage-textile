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
export function useCountryFlags() {
  const [items, setItems] = useState([])

  useEffect(() => subscribeList(COUNTRIES_COL, setItems), [])

  const flags = useMemo(() => {
    const map = {}
    items.forEach(i => { if (i.active && i.flagUrl) map[i.name] = i.flagUrl })
    return map
  }, [items])
  return { flags }
}
