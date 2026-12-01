import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useAuth } from '../context/AuthContext'
import '../styles/template/base.css'
import '../styles/pages/Publish.css'

const CATEGORIES = ['Tissus', 'Pagnes', 'Vêtements', 'Accessoires', 'Artisanat']
const COUNTRIES = ['Togo', 'Ghana', 'Bénin', 'Côte d’Ivoire', 'Sénégal', 'Nigeria', 'Mali', 'Burkina Faso', 'Autre']

const EMPTY = { title: '', category: '', price: '', quantity: '1', country: '', description: '' }

export default function PublishPage() {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [serverError, setServerError] = useState('')

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }))

  const validate = () => {
    const e = {}
    if (form.title.trim().length < 3) e.title = 'Donnez un titre d’au moins 3 caractères.'
    if (!form.category) e.category = 'Choisissez une catégorie.'
    if (!(Number(form.price) > 0)) e.price = 'Indiquez un prix supérieur à 0.'
    if (!(Number(form.quantity) >= 1)) e.quantity = 'La quantité doit être d’au moins 1.'
    if (!form.country) e.country = 'Choisissez le pays d’origine.'
    if (form.description.trim().length < 20) e.description = 'Décrivez le produit en 20 caractères minimum.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    setServerError('')
    if (!validate()) return
    setSaving(true)
    try {
      await addDoc(collection(db, 'her_products'), {
        title: form.title.trim(),
        category: form.category,
        price: Number(form.price),
        quantity: Number(form.quantity),
        country: form.country,
        description: form.description.trim(),
        ownerUid: user?.uid || null,
        ownerEmail: user?.email || null,
        status: 'pending',
        createdAt: serverTimestamp(),
      })
      setDone(true)
      setForm(EMPTY)
    } catch (err) {
      console.error(err)
      setServerError('Impossible d’enregistrer votre publication. Réessayez dans un instant.')
    } finally {
      setSaving(false)
    }
  }

  if (done) {
    return (
      <div className="publish">
        <div className="container">
          <div className="publish__done">
            <i className="fa-solid fa-circle-check"></i>
            <h1>Publication envoyée</h1>
            <p>Votre textile sera visible après vérification par notre équipe.</p>
            <div className="publish__actions">
              <button className="publish__btn" onClick={() => setDone(false)}>Publier un autre textile</button>
              <Link to="/account" className="publish__btn publish__btn--ghost">Retour à mon compte</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="publish">
      <div className="container">
        <header className="publish__head">
          <h1>Publier un textile</h1>
          <p>Ajoutez une création à la boutique VPTT. Toute publication est vérifiée avant d’apparaître.</p>
        </header>

        <form className="publish__form" onSubmit={handleSubmit} noValidate>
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
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <small className="publish__error">{errors.category}</small>}
            </div>
            <div className="publish__field">
              <label htmlFor="country">Pays d’origine</label>
              <select id="country" value={form.country} onChange={e => set('country', e.target.value)}>
                <option value="">Choisir…</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.country && <small className="publish__error">{errors.country}</small>}
            </div>
          </div>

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

          <div className="publish__field">
            <label htmlFor="description">Description</label>
            <textarea id="description" rows="5" value={form.description} onChange={e => set('description', e.target.value)} placeholder="Matière, motifs, technique, origine de l’artisan…" />
            {errors.description && <small className="publish__error">{errors.description}</small>}
          </div>

          {serverError && <p className="publish__error publish__error--block">{serverError}</p>}

          <button className="publish__btn publish__btn--submit" type="submit" disabled={saving}>
            {saving ? 'Envoi en cours…' : 'Envoyer la publication'}
          </button>
        </form>
      </div>
    </div>
  )
}
