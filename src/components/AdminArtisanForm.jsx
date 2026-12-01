import { useEffect, useMemo, useState } from 'react'
import { useActiveNames } from '../hooks/useTaxonomy'
import { COUNTRIES_COL } from '../services/taxonomy'
import { missingFields } from '../services/artisans'
import '../styles/template/base.css'
import '../styles/pages/Publish.css'

// Formulaire commun à la création et à la modification d'une fiche artisan.
// Les champs peuvent rester vides : la fiche est alors marquée « incomplète ».
export default function AdminArtisanForm({ initial = {}, onSave, saving = false, submitLabel = 'Enregistrer' }) {
  const { names: countryNames } = useActiveNames(COUNTRIES_COL)
  const [form, setForm] = useState({
    name: initial.name || '',
    country: initial.country || '',
    city: initial.city || '',
    specialty: initial.specialty || '',
    description: initial.description || '',
    about: initial.about || '',
    founded: initial.founded ? String(initial.founded) : ''
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview) }, [photoPreview])

  const countries = useMemo(
    () => [...new Set([...countryNames, form.country].filter(Boolean))],
    [countryNames, form.country]
  )

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }))
  const currentImage = photoPreview || initial.image || ''
  const missing = missingFields({ ...form, image: currentImage })

  const onPhoto = e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const submit = async e => {
    e.preventDefault()
    setError('')
    try {
      await onSave(form, photoFile, initial.image || '')
    } catch (err) {
      console.error(err)
      setError('Enregistrement impossible. Vérifiez vos droits administrateur.')
    }
  }

  return (
    <form className="publish__form" onSubmit={submit} noValidate>
      {missing.length > 0 && (
        <p className="adl-card__hint">Profil incomplet : il manque {missing.join(', ')}.</p>
      )}

      <div className="publish__row">
        <div className="publish__field">
          <label htmlFor="a-name">Nom</label>
          <input id="a-name" value={form.name} onChange={e => set('name', e.target.value)} />
        </div>
        <div className="publish__field">
          <label htmlFor="a-country">Pays</label>
          <select id="a-country" value={form.country} onChange={e => set('country', e.target.value)}>
            <option value="">Choisir…</option>
            {countries.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="publish__row">
        <div className="publish__field">
          <label htmlFor="a-city">Ville</label>
          <input id="a-city" value={form.city} onChange={e => set('city', e.target.value)} />
        </div>
        <div className="publish__field">
          <label htmlFor="a-specialty">Spécialité</label>
          <input id="a-specialty" value={form.specialty} onChange={e => set('specialty', e.target.value)} placeholder="Ex. Pagnes wax" />
        </div>
      </div>

      <div className="publish__field">
        <label htmlFor="a-description">Présentation courte</label>
        <textarea id="a-description" rows={3} value={form.description} onChange={e => set('description', e.target.value)} />
      </div>

      <div className="publish__field">
        <label htmlFor="a-about">À propos (texte détaillé, facultatif)</label>
        <textarea id="a-about" rows={4} value={form.about} onChange={e => set('about', e.target.value)} />
      </div>

      <div className="publish__row">
        <div className="publish__field">
          <label htmlFor="a-founded">Année de création (facultatif)</label>
          <input id="a-founded" inputMode="numeric" value={form.founded} onChange={e => set('founded', e.target.value.replace(/[^\d]/g, ''))} />
        </div>
        <div className="publish__field">
          <label htmlFor="a-photo">Photo de profil</label>
          <input id="a-photo" type="file" accept="image/*" onChange={onPhoto} />
          {currentImage && (
            <div className="publish__thumbs">
              <div className="publish__thumb"><img src={currentImage} alt="" /></div>
            </div>
          )}
        </div>
      </div>

      {error && <p className="publish__error publish__error--block">{error}</p>}

      <div className="publish__actions">
        <button type="submit" className="publish__btn" disabled={saving}>
          {saving ? 'Enregistrement…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
