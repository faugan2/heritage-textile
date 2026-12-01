import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../config/firebase'
import { useAuth } from '../context/AuthContext'
import { useActiveNames } from '../hooks/useTaxonomy'
import { CATEGORIES_COL, COUNTRIES_COL } from '../services/taxonomy'
import { formatPrice } from '../services/price'
import '../styles/template/base.css'
import '../styles/pages/Publish.css'

const EMPTY = { title: '', category: '', country: '', price: '', quantity: '1', description: '' }
const MAX_PHOTOS = 5
const MAX_SIZE_MB = 5

const STEPS = [
  { key: 'product', label: 'Produit' },
  { key: 'price', label: 'Prix et stock' },
  { key: 'photos', label: 'Photos' },
  { key: 'summary', label: 'Description' }
]

// Erreurs d'une étape donnée
function stepErrors(step, form, photoCount) {
  const e = {}
  if (step === 0) {
    if (form.title.trim().length < 3) e.title = 'Donnez un titre d’au moins 3 caractères.'
    if (!form.category) e.category = 'Choisissez une catégorie.'
    if (!form.country) e.country = 'Choisissez le pays d’origine.'
  }
  if (step === 1) {
    if (!(Number(form.price) > 0)) e.price = 'Indiquez un prix supérieur à 0.'
    if (!(Number(form.quantity) >= 1)) e.quantity = 'La quantité doit être d’au moins 1.'
  }
  if (step === 2) {
    if (photoCount === 0) e.photos = 'Ajoutez au moins une photo du textile.'
  }
  if (step === 3) {
    if (form.description.trim().length < 20) e.description = 'Décrivez le produit en 20 caractères minimum.'
  }
  return e
}

export default function PublishPage({ asAdmin = false }) {
  const { names: categories } = useActiveNames(CATEGORIES_COL)
  const { names: countries } = useActiveNames(COUNTRIES_COL)
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [serverError, setServerError] = useState('')
  const [photos, setPhotos] = useState([])
  const [progress, setProgress] = useState('')

  const set = (key, value) => {
    setForm(f => ({ ...f, [key]: value }))
    setErrors(e => ({ ...e, [key]: undefined }))
  }

  // Passe à l'étape suivante si l'étape courante est valide
  const next = () => {
    const e = stepErrors(step, form, photos.length)
    setErrors(e)
    if (Object.keys(e).length === 0) setStep(s => Math.min(s + 1, STEPS.length - 1))
  }

  const back = () => {
    setErrors({})
    setStep(s => Math.max(s - 1, 0))
  }

  const addPhotos = (ev) => {
    const files = Array.from(ev.target.files || [])
    ev.target.value = ''
    const valid = files.filter(f => f.type.startsWith('image/') && f.size <= MAX_SIZE_MB * 1024 * 1024)
    setPhotos(prev => [
      ...prev,
      ...valid.map(f => ({ file: f, preview: URL.createObjectURL(f) }))
    ].slice(0, MAX_PHOTOS))
    setErrors(e => ({ ...e, photos: undefined }))
  }

  const removePhoto = (idx) => {
    setPhotos(prev => {
      URL.revokeObjectURL(prev[idx].preview)
      return prev.filter((_, i) => i !== idx)
    })
  }

  const uploadPhotos = async () => {
    const urls = []
    for (let i = 0; i < photos.length; i++) {
      setProgress(`Envoi des photos ${i + 1} / ${photos.length}…`)
      const f = photos[i].file
      const safeName = f.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `her_products/${user?.uid || 'anonymous'}/${Date.now()}-${i}-${safeName}`
      const snap = await uploadBytes(ref(storage, path), f, { contentType: f.type })
      urls.push(await getDownloadURL(snap.ref))
    }
    return urls
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    setServerError('')

    // Revalide toutes les étapes et revient à la première en erreur
    for (let i = 0; i < STEPS.length; i++) {
      const e = stepErrors(i, form, photos.length)
      if (Object.keys(e).length > 0) {
        setErrors(e)
        setStep(i)
        return
      }
    }

    setSaving(true)
    try {
      const imageUrls = await uploadPhotos()
      setProgress('Enregistrement…')
      await addDoc(collection(db, 'her_products'), {
        images: imageUrls,
        title: form.title.trim(),
        category: form.category,
        price: Number(form.price),
        quantity: Number(form.quantity),
        country: form.country,
        description: form.description.trim(),
        ownerUid: user?.uid || null,
        ownerEmail: user?.email || null,
        status: asAdmin ? 'approved' : 'pending',
        ownerName: user?.displayName || null,
        createdAt: serverTimestamp(),
      })
      photos.forEach(p => URL.revokeObjectURL(p.preview))
      setPhotos([])
      setDone(true)
      setForm(EMPTY)
      setStep(0)
    } catch (err) {
      console.error(err)
      setServerError('Impossible d’enregistrer votre publication. Réessayez dans un instant.')
    } finally {
      setSaving(false)
      setProgress('')
    }
  }

  if (done) {
    return (
      <div className="publish">
        <div className="container">
          <div className="publish__done">
            <i className="fa-solid fa-circle-check"></i>
            <h1>{asAdmin ? 'Produit ajouté' : 'Publication envoyée'}</h1>
            <p>{asAdmin ? 'Le produit est publié dans la boutique.' : 'Votre textile sera visible après vérification par notre équipe.'}</p>
            <div className="publish__actions">
              <button className="publish__btn" onClick={() => setDone(false)}>
                {asAdmin ? 'Ajouter un autre produit' : 'Publier un autre textile'}
              </button>
              <Link to={asAdmin ? '/admin/products' : '/account'} className="publish__btn publish__btn--ghost">
                {asAdmin ? 'Retour aux produits' : 'Retour à mon compte'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isLast = step === STEPS.length - 1
  const categoryOptions = [...new Set([...categories, form.category].filter(Boolean))]
  const countryOptions = [...new Set([...countries, form.country].filter(Boolean))]

  return (
    <div className="publish">
      <div className="container">
        <header className="publish__head">
          <h1>{asAdmin ? 'Ajouter un produit' : 'Publier un textile'}</h1>
          <p>{asAdmin ? 'Ce produit sera publié directement dans la boutique.' : 'Ajoutez une création à la boutique VPTT. Toute publication est vérifiée avant d’apparaître.'}</p>
        </header>

        <ol className="publish__steps" aria-label="Étapes de publication">
          {STEPS.map((s, i) => (
            <li key={s.key} className={i === step ? 'is-active' : i < step ? 'is-done' : ''}>
              <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step} aria-current={i === step ? 'step' : undefined}>
                <span className="publish__step-num">{i < step ? <i className="fa-solid fa-check"></i> : i + 1}</span>
                <span className="publish__step-label">{s.label}</span>
              </button>
            </li>
          ))}
        </ol>

        <form className="publish__form" onSubmit={handleSubmit} noValidate>
          {step === 0 && (
            <>
              <div className="publish__field">
                <label htmlFor="title">Titre</label>
                <input id="title" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ex. Tissu Kente traditionnel" />
                {errors.title && <small className="publish__error">{errors.title}</small>}
              </div>
              <div className="publish__row">
                <div className="publish__field">
                  <label htmlFor="category">Catégorie</label>
                  <select id="category" value={form.category} onChange={e => set('category', e.target.value)}>
                    <option value="">Choisir…</option>
                    {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {errors.category && <small className="publish__error">{errors.category}</small>}
                </div>
                <div className="publish__field">
                  <label htmlFor="country">Pays d’origine</label>
                  <select id="country" value={form.country} onChange={e => set('country', e.target.value)}>
                    <option value="">Choisir…</option>
                    {countryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {errors.country && <small className="publish__error">{errors.country}</small>}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <div className="publish__row">
              <div className="publish__field">
                <label htmlFor="price">Prix (F CFA)</label>
                <input id="price" type="number" min="1" value={form.price} onChange={e => set('price', e.target.value)} placeholder="45000" />
                {errors.price && <small className="publish__error">{errors.price}</small>}
              </div>
              <div className="publish__field">
                <label htmlFor="quantity">Quantité disponible</label>
                <input id="quantity" type="number" min="1" value={form.quantity} onChange={e => set('quantity', e.target.value)} />
                {errors.quantity && <small className="publish__error">{errors.quantity}</small>}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="publish__field">
              <label htmlFor="photos">Photos du textile ({photos.length}/{MAX_PHOTOS}, 5 Mo chacune). La première sera la photo principale.</label>
              {photos.length < MAX_PHOTOS && (
                <input id="photos" type="file" accept="image/*" multiple onChange={addPhotos} />
              )}
              {errors.photos && <small className="publish__error">{errors.photos}</small>}
              {photos.length > 0 && (
                <div className="publish__thumbs">
                  {photos.map((p, idx) => (
                    <div key={p.preview} className="publish__thumb">
                      <img src={p.preview} alt={`Photo ${idx + 1}`} />
                      <button type="button" onClick={() => removePhoto(idx)} aria-label="Retirer la photo">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <>
              <div className="publish__field">
                <label htmlFor="description">Description</label>
                <textarea id="description" rows="5" value={form.description} onChange={e => set('description', e.target.value)} placeholder="Matière, motifs, technique, origine de l’artisan…" />
                {errors.description && <small className="publish__error">{errors.description}</small>}
              </div>
              <dl className="publish__summary">
                <dt>Titre</dt><dd>{form.title || '—'}</dd>
                <dt>Catégorie</dt><dd>{form.category || '—'}</dd>
                <dt>Pays d’origine</dt><dd>{form.country || '—'}</dd>
                <dt>Prix</dt><dd>{Number(form.price) > 0 ? formatPrice(Number(form.price)) : '—'}</dd>
                <dt>Quantité</dt><dd>{form.quantity || '—'}</dd>
                <dt>Photos</dt><dd>{photos.length}</dd>
              </dl>
            </>
          )}

          {serverError && <p className="publish__error publish__error--block">{serverError}</p>}

          <div className="publish__nav">
            {step > 0 ? (
              <button type="button" className="publish__btn publish__btn--ghost" onClick={back} disabled={saving}>
                <i className="fa-solid fa-arrow-left"></i> Précédent
              </button>
            ) : <span />}
            {isLast ? (
              <button className="publish__btn publish__btn--submit" type="submit" disabled={saving}>
                {saving ? (progress || 'Envoi en cours…') : (asAdmin ? 'Publier le produit' : 'Envoyer la publication')}
              </button>
            ) : (
              <button type="button" className="publish__btn" onClick={next}>
                Suivant <i className="fa-solid fa-arrow-right"></i>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
