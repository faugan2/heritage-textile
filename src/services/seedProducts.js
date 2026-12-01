import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../config/firebase'
import { allProducts } from '../data/products'
import { PRODUCTS_COL, uploadProductImage } from './products'

const EUR_TO_XOF = 655.957
const toXof = (eur) => Math.round((eur * EUR_TO_XOF) / 100) * 100

// Copies the hard-coded catalogue into Firestore (approved) and uploads its photos to Storage.
// Document ids are "seed-<id>", so running it again overwrites instead of duplicating.
export async function importBaseProducts(onProgress) {
  for (let i = 0; i < allProducts.length; i++) {
    const p = allProducts[i]
    onProgress?.(`Import ${i + 1} / ${allProducts.length} : ${p.name}`)

    const sources = [...new Set([p.image, ...(p.images || [])].filter(Boolean))]
    const urls = []
    for (let j = 0; j < sources.length; j++) {
      const res = await fetch(sources[j])
      const blob = await res.blob()
      const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg')
      urls.push(await uploadProductImage(`her_products/seed/${p.id}/${j}.${ext}`, blob, blob.type))
    }

    await setDoc(doc(db, PRODUCTS_COL, `seed-${p.id}`), {
      title: p.name,
      category: p.category,
      subcategory: p.subcategory || '',
      price: toXof(p.priceNum),
      quantity: p.inStock ? 10 : 0,
      country: p.artisanCountry || '',
      description: p.description || '',
      fullDescription: p.fullDescription || '',
      details: p.details || {},
      images: urls,
      badge: p.badge || '',
      artisan: p.artisan || '',
      artisanId: p.artisanId ?? null,
      rating: p.rating || 0,
      reviews: p.reviews || 0,
      relatedProducts: [],
      ownerEmail: null,
      status: 'approved',
      source: 'base',
      createdAt: serverTimestamp(),
    })
  }
}
