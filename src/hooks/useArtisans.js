import { useEffect, useMemo, useState } from 'react'
import { subscribeArtisans, isComplete } from '../services/artisans'

// Fiches artisans depuis la base. completeOnly : seulement les profils complets (public).
export function useArtisans({ completeOnly = false } = {}) {
  const [all, setAll] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => subscribeArtisans(list => {
    setAll(list)
    setLoading(false)
  }), [])

  const artisans = useMemo(() => (completeOnly ? all.filter(isComplete) : all), [all, completeOnly])
  return { artisans, loading }
}
