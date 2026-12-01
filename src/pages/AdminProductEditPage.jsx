import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../config/firebase'
import { updateProduct, uploadProductImage, PRODUCTS_COL } from '../services/products'
import { useActiveNames } from '../hooks/useTaxonomy'
import { CATEGORIES_COL, COUNTRIES_COL } from '../services/taxonomy'
import '../styles/template/base.css'
import '../styles/pages/Publish.css'
import '../styles/pages/AdminLayout.css'

const MAX_PHOTOS = 5
const MAX_SIZE_MB = 5

const STATUSES = [
  { value: 'approved', label: 'Publié' },
  { value: 'pending', label: 'En attente' },
  { value: 'rejected', label: 'Refusé' }
]

export default function AdminProductEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { names: categoryNames } = useActiveNames(CATEGORIES_COL)
  const { names: countryNames } = useActiveNames(COUNTRIES_COL)

  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  // Photos dans l'ordre d'affichage : { type: 'old', url } ou { type: 'new', file, url }
  const [photos, setPhotos] = useState([])
  const [owner, setOwner] = useState('')
  const [form, setForm] = useState({ title: '', category: '', price: '', quantity: '', country: '', description: '', status: 'approved' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  useEffect(() => {
    let active = true
    getDoc(doc(db, PRODUCTS_COL, id))
      .then(snap => {
        if (!active) return
        if (!snap.exists()) { setNotFound(true); return }
        const d = snap.data()
        setPhotos((Array.isArray(d.images) ? d.images : []).map(url => ({ type: 'old', url })))
        setOwner(d.ownerEmail || 'Base VPTT')
        setForm({
          title: d.title || '',
          category: d.category || '',
          price: d.price != null ? String(d.price) : '',
          quantity: d.quantity != null ? String(d.quantity) : '1',
          country: d.country || '',
          description: d.description || '',
          status: d.status || 'pending'
        })
      })
      .catch(err => { console.error(err); if (active) setServerError('Impossible de charger ce produit.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  // Garde la valeur actuelle même si elle n'est plus dans la liste active
  const categoryOptions = useMemo(
    () => [...new Set([...categoryNames, form.category].filter(Boolean))],
    [categoryNames, form.category]
  )
  const countryOptions = useMemo(
    () => [...new Set([...countryNames, form.country].filter(Boolean))],
    [countryNames, form.country]
  )

  const addPhotos = e => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    const valid = files.filter(f => f.type.startsWith('image/') && f.size <= MAX_SIZE_MB * 1024 * 1024)
    const room = MAX_PHOTOS - photos.length
    const added = valid.slice(0, Math.max(room, 0)).map(file => ({ type: 'new', file, url: URL.createObjectURL(file) }))
    if (valid.length > added.length) setServerError(`Maximum ${MAX_PHOTOS} photos, de ${MAX_SIZE_MB} Mo chacune.`)
    setPhotos(p => [...p, ...added])
    setErrors(e2 => ({ ...e2, photos: undefined }))
  }

  const removePhoto = i => {
    setPhotos(p => {
      const item = p[i]
      if (item.type === 'new') URL.revokeObjectURL(item.url)
      return p.filter((_, j) => j !== i)
    })
  }

  // La première photo est la photo principale
  const makeMain = i => setPhotos(p => [p[i], ...p.filter((_, j) => j !== i)])

  const set = (key, value) => {
    setForm(f => ({ ...f, [key]: value }))
    setErrors(e => ({ ...e, [key]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = 'Le titre est obligatoire.'
    if (!form.category) e.category = 'Choisissez une catégorie.'
    if (!form.country) e.country = 'Choisissez le pays d’origine.'
    const price = Number(form.price)
    if (!form.price || Number.isNaN(price) || price <= 0) e.price = 'Indiquez un prix valide en F CFA.'
    const qty = Number(form.quantity)
    if (form.quantity === '' || Number.isNaN(qty) || qty < 0) e.quantity = 'Quantité invalide.'
    if (photos.length === 0) e.photos = 'Ajoutez au moins une photo.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async e => {
    e.preventDefault()
    setServerError('')
    if (!validate()) return
    setSaving(true)
    try {
      const finalImages = await Promise.all(photos.map((p, i) => (
        p.type === 'old'
          ? p.url
          : uploadProductImage(
              `her_products/${id}/${Date.now()}-${i}-${p.file.name.replace(/[^\w.-]/g, '_')}`,
              p.file,
              p.file.type
            )
      )))
      await updateProduct(id, {
        images: finalImages,
        title: form.title.trim(),
        category: form.category,
        country: form.country,
        price: Number(form.price),
        quantity: Number(form.quantity),
        description: form.description.trim(),
        status: form.status
      })
      navigate('/admin/products')
    } catch (err) {
      console.error(err)
      setServerError('Enregistrement impossible. Vérifiez vos droits administrateur.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="adm-empty">Chargement…</p>
  if (notFound) {
    return (
      <div>
        <p className="adm-empty">Ce produit n’existe plus.</p>
        <Link to="/admin/products" className="adm-btn adm-btn--ghost">Retour aux produits</Link>
      </div>
    )
  }

  return (
    <div className="publish">
      <div className="container">
        <div className="publish__head">
          <span className="publish__tag">ADMIN</span>
          <h1>Modifier le produit</h1>
          <p>Publié par : {owner}</p>
        </div>

        <div className="publish__field">
          <label>Photos ({photos.length}/{MAX_PHOTOS}) — la première est la photo principale</label>
          <div className="publish__thumbs">
            {photos.map((p, i) => (
              <div key={`${i}-${p.url}`} className="publish__thumb adl-photo">
                <img src={p.url} alt="" />
                <div className="adl-photo__tools">
                  {i === 0
                    ? <span className="adl-photo__main">Principale</span>
                    : <button type="button" title="Mettre en photo principale" aria-label="Mettre en photo principale" onClick={() => makeMain(i)}><i className="fa-solid fa-star"></i></button>}
                  <button type="button" title="Retirer cette photo" aria-label="Retirer cette photo" onClick={() => removePhoto(i)}><i className="fa-solid fa-xmark"></i></button>
                </div>
              </div>
            ))}
          </div>
          {photos.length < MAX_PHOTOS && (
            <input type="file" accept="image/*" multiple onChange={addPhotos} />
          )}
          {errors.photos && <small className="publish__error">{errors.photos}</small>}
        </div>

        <form className="publish__form" onSubmit={submit} noValidate>
          <div className="publish__field">
            <label htmlFor="title">Titre</label>
            <input id="title" value={form.title} onChange={e => set('title', e.target.value)} />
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

          <div className="publish__row">
            <div className="publish__field">
              <label htmlFor="price">Prix (F CFA)</label>
              <input id="price" inputMode="numeric" value={form.price} onChange={e => set('price', e.target.value.replace(/[^\d]/g, ''))} />
              {errors.price && <small className="publish__error">{errors.price}</small>}
            </div>
            <div className="publish__field">
              <label htmlFor="quantity">Quantité en stock</label>
              <input id="quantity" inputMode="numeric" value={form.quantity} onChange={e => set('quantity', e.target.value.replace(/[^\d]/g, ''))} />
              {errors.quantity && <small className="publish__error">{errors.quantity}</small>}
            </div>
          </div>

          <div className="publish__field">
            <label htmlFor="status">Statut</label>
            <select id="status" value={form.status} onChange={e => set('status', e.target.value)}>
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          <div className="publish__field">
            <label htmlFor="description">Description</label>
            <textarea id="description" rows={5} value={form.description} onChange={e => set('description', e.target.value)} />
          </div>

          {serverError && <p className="publish__error">{serverError}</p>}

          <div className="publish__actions">
            <button type="submit" className="publish__btn" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
            <Link to="/admin/products" className="publish__btn publish__btn--ghost">Annuler</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
