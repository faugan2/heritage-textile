import {
  collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, writeBatch, serverTimestamp
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../config/firebase'

// Listes gérées par l'admin : catégories et pays d'origine des produits
export const CATEGORIES_COL = 'her_categories'
export const COUNTRIES_COL = 'her_countries'

export const DEFAULT_CATEGORIES = ['Tissus', 'Pagnes', 'Vêtements', 'Accessoires', 'Artisanat']
export const DEFAULT_COUNTRIES = ['Togo', 'Ghana', 'Bénin', 'Côte d’Ivoire', 'Sénégal', 'Nigeria', 'Mali', 'Burkina Faso', 'Autre']

// Returns an unsubscribe function. Items: { id, name, active }
export function subscribeList(colName, callback) {
  return onSnapshot(
    collection(db, colName),
    snap => {
      const items = snap.docs.map(d => ({
        id: d.id,
        name: d.data().name || '',
        active: d.data().active !== false,
        flagUrl: d.data().flagUrl || ''
      }))
      items.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      callback(items)
    },
    err => { console.error(`${colName} subscription failed:`, err); callback([]) }
  )
}

export const addListItem = (colName, name) =>
  addDoc(collection(db, colName), { name: name.trim(), active: true, createdAt: serverTimestamp() })

export const setListItemActive = (colName, id, active) =>
  updateDoc(doc(db, colName, id), { active })

export const removeListItem = (colName, id) => deleteDoc(doc(db, colName, id))

// Drapeau d'un pays (image stockée sous le préfixe her_countries/)
export async function uploadCountryFlag(id, file) {
  const safe = file.name.replace(/[^\w.-]/g, '_')
  const snap = await uploadBytes(ref(storage, `her_countries/${id}-${Date.now()}-${safe}`), file, { contentType: file.type })
  const url = await getDownloadURL(snap.ref)
  await updateDoc(doc(db, COUNTRIES_COL, id), { flagUrl: url })
  return url
}

export const removeCountryFlag = (id) => updateDoc(doc(db, COUNTRIES_COL, id), { flagUrl: '' })

export async function importDefaultList(colName, names) {
  const batch = writeBatch(db)
  names.forEach(name => {
    batch.set(doc(collection(db, colName)), { name, active: true, createdAt: serverTimestamp() })
  })
  await batch.commit()
}
