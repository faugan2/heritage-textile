import {
  collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, query, where, serverTimestamp
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../config/firebase'
import { formatPrice } from './price'

export const PRODUCTS_COL = 'her_products'

// Firestore document -> product shape used by the catalogue pages
export function toProduct(id, d) {
  const images = Array.isArray(d.images) ? d.images : []
  const priceNum = Number(d.price) || 0
  return {
    id,
    name: d.title || 'Sans titre',
    price: formatPrice(priceNum),
    priceNum,
    category: d.category || '',
    subcategory: d.subcategory || '',
    image: images[0] || '',
    images,
    badge: d.badge || '',
    artisan: d.artisan || d.ownerName || 'Artisan VPTT',
    artisanId: d.artisanId ?? null,
    artisanCountry: d.country || '',
    rating: d.rating || 0,
    reviews: d.reviews || 0,
    inStock: (d.quantity ?? 1) > 0,
    description: d.description || '',
    fullDescription: d.fullDescription || d.description || '',
    details: { origine: d.country || '', ...(d.details || {}) },
    relatedProducts: Array.isArray(d.relatedProducts) ? d.relatedProducts : [],
    status: d.status || 'pending',
    ownerEmail: d.ownerEmail || null,
    ownerUid: d.ownerUid || null,
    createdAt: d.createdAt?.toMillis ? d.createdAt.toMillis() : 0,
  }
}

// status = 'approved' | 'pending' | 'rejected' | null (all). Returns an unsubscribe function.
export function subscribeProducts(status, callback) {
  const base = collection(db, PRODUCTS_COL)
  const q = status ? query(base, where('status', '==', status)) : base
  return onSnapshot(
    q,
    snap => callback(snap.docs.map(d => toProduct(d.id, d.data())).sort((a, b) => b.createdAt - a.createdAt)),
    err => { console.error('products subscription failed:', err); callback([]) }
  )
}

export const createProduct = (data) => addDoc(collection(db, PRODUCTS_COL), { ...data, createdAt: serverTimestamp() })
export const setProductStatus = (id, status) => updateDoc(doc(db, PRODUCTS_COL, id), { status, reviewedAt: serverTimestamp() })
export const removeProduct = (id) => deleteDoc(doc(db, PRODUCTS_COL, id))

export async function uploadProductImage(path, file, contentType) {
  const snap = await uploadBytes(ref(storage, path), file, { contentType })
  return getDownloadURL(snap.ref)
}

// Modification d'un produit par l'admin (champs éditables uniquement)
export const updateProduct = (id, data) =>
  updateDoc(doc(db, PRODUCTS_COL, id), { ...data, updatedAt: serverTimestamp() })
