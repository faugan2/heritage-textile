import {
  collection, doc, addDoc, updateDoc, deleteDoc, setDoc, getDoc, getDocs, onSnapshot, query, where, writeBatch, serverTimestamp
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../config/firebase'

export const ARTISANS_COL = 'her_artisans'
export const USERS_COL = 'her_users'

// Champs nécessaires pour qu'une fiche artisan soit complète et publique
const REQUIRED = ['name', 'country', 'city', 'specialty', 'description', 'image']
const LABELS = { name: 'nom', country: 'pays', city: 'ville', specialty: 'spécialité', description: 'description', image: 'photo' }

export function missingFields(a) {
  return REQUIRED.filter(f => !a[f] || !String(a[f]).trim()).map(f => LABELS[f])
}

export const isComplete = a => missingFields(a).length === 0

// Document Firestore -> fiche artisan utilisée par les pages
export function toArtisan(id, d) {
  return {
    id,
    name: d.name || '',
    country: d.country || '',
    city: d.city || '',
    specialty: d.specialty || '',
    image: d.image || '',
    description: d.description || '',
    about: d.about || d.description || '',
    certifications: Array.isArray(d.certifications) ? d.certifications : [],
    stats: Array.isArray(d.stats) ? d.stats : [],
    founded: d.founded ?? null,
    rating: d.rating || 0,
    reviews: d.reviews || 0,
    followers: d.followers || 0,
    productsCount: d.productsCount || 0,
    certified: !!d.certified,
    legacyId: d.legacyId ?? null,
    userId: d.userId ?? null,
    userEmail: d.userEmail || '',
    status: d.status || 'incomplete'
  }
}

// Données envoyées à Firestore, avec le statut calculé
export function buildPayload(form, image) {
  const data = {
    name: form.name.trim(),
    country: form.country || '',
    city: form.city.trim(),
    specialty: form.specialty.trim(),
    description: form.description.trim(),
    about: form.about.trim(),
    founded: form.founded ? Number(form.founded) : null,
    image: image || ''
  }
  return { ...data, status: missingFields(data).length ? 'incomplete' : 'complete' }
}

export function subscribeArtisans(callback) {
  return onSnapshot(
    collection(db, ARTISANS_COL),
    snap => {
      const list = snap.docs.map(d => toArtisan(d.id, d.data()))
      list.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      callback(list)
    },
    err => { console.error('artisans subscription failed:', err); callback([]) }
  )
}

export async function getArtisanDoc(id) {
  const snap = await getDoc(doc(db, ARTISANS_COL, id))
  return snap.exists() ? toArtisan(snap.id, snap.data()) : null
}

export const createArtisan = (payload) =>
  addDoc(collection(db, ARTISANS_COL), { ...payload, createdAt: serverTimestamp() })

export const updateArtisan = (id, payload) =>
  updateDoc(doc(db, ARTISANS_COL, id), { ...payload, updatedAt: serverTimestamp() })

export const removeArtisan = (id) => deleteDoc(doc(db, ARTISANS_COL, id))

export async function uploadArtisanPhoto(file) {
  const safe = file.name.replace(/[^\w.-]/g, '_')
  const snap = await uploadBytes(ref(storage, `her_artisans/${Date.now()}-${safe}`), file, { contentType: file.type })
  return getDownloadURL(snap.ref)
}

// Recherche d'un compte inscrit par son e-mail exact
export async function findUserByEmail(email) {
  const snap = await getDocs(query(collection(db, USERS_COL), where('email', '==', email.trim())))
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }))
}

// Un compte existant devient artisan : fiche créée à compléter, rôle mis à jour
export async function promoteUser(user) {
  const name = user.displayName || (user.email || '').split('@')[0]
  const payload = buildPayload({ name, country: '', city: '', specialty: '', description: '', about: '', founded: '' }, '')
  await addDoc(collection(db, ARTISANS_COL), {
    ...payload,
    userId: user.uid,
    userEmail: user.email || '',
    createdAt: serverTimestamp()
  })
  // Le rôle admin n'est jamais rétrogradé
  if (!user.role || user.role === 'user') {
    await updateDoc(doc(db, USERS_COL, user.uid), { role: 'artisan' })
  }
}

// Import one-shot des artisans codés en dur (identifiants base-<n>)
export async function importBaseArtisans(list) {
  const batch = writeBatch(db)
  list.forEach(a => {
    batch.set(doc(db, ARTISANS_COL, `base-${a.id}`), {
      legacyId: a.id,
      userId: null,
      name: a.name,
      country: a.country,
      city: a.city,
      specialty: a.specialty,
      image: a.image,
      description: a.description,
      about: a.about,
      certifications: a.certifications,
      stats: a.stats,
      founded: a.founded,
      rating: a.rating,
      reviews: a.reviews,
      followers: a.followers,
      productsCount: a.productsCount,
      certified: a.certified,
      status: 'complete',
      createdAt: serverTimestamp()
    })
  })
  await batch.commit()
}
