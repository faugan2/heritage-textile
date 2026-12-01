// All prices are stored as whole F CFA numbers.
export const formatPrice = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} F CFA`

// Accepts a number, "30 000 F CFA" or legacy "45.99€" strings and returns a number of F CFA.
export const parsePrice = (v) => {
  if (typeof v === 'number') return v
  if (typeof v !== 'string') return 0
  const cleaned = v.replace(/F CFA|€/g, '').replace(/\s/g, '').replace(',', '.')
  return parseFloat(cleaned) || 0
}

// Price of one cart line in F CFA.
export const itemPrice = (item) => (typeof item.priceNum === 'number' ? item.priceNum : parsePrice(item.price))
