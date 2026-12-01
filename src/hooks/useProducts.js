import { useEffect, useState } from 'react'
import { subscribeProducts } from '../services/products'

// Live list of approved products (what the shop shows)
export function useApprovedProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => subscribeProducts('approved', list => {
    setProducts(list)
    setLoading(false)
  }), [])
  return { products, loading }
}
