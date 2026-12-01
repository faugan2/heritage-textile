import { useEffect, useMemo, useState } from 'react'
import { subscribeList } from '../services/taxonomy'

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
