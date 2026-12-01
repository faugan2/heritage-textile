import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminArtisanForm from '../components/AdminArtisanForm'
import { useArtisans } from '../hooks/useArtisans'
import {
  createArtisan, removeArtisan, uploadArtisanPhoto, buildPayload,
  findUserByEmail, promoteUser, importBaseArtisans, missingFields
} from '../services/artisans'
import { artisans as BASE_ARTISANS } from '../data/artisans'
import '../styles/template/base.css'
import '../styles/pages/AdminLayout.css'
import '../styles/pages/AdminProducts.css'

export default function AdminArtisansPage() {
  const { artisans, loading } = useArtisans()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState(null)

  const run = async (fn, okText) => {
    setMessage('')
    try {
      await fn()
      if (okText) setMessage(okText)
    } catch (err) {
      console.error(err)
      setMessage('Action impossible. Vérifiez vos droits administrateur.')
    }
  }

  const create = (form, photoFile) => run(async () => {
    setSaving(true)
    try {
      const image = photoFile ? await uploadArtisanPhoto(photoFile) : ''
      await createArtisan(buildPayload(form, image))
    } finally {
      setSaving(false)
    }
  }, 'Artisan ajouté.')

  const search = async e => {
    e.preventDefault()
    setMessage('')
    setFound(null)
    if (!email.trim()) return
    setSearching(true)
    try {
      setFound(await findUserByEmail(email))
    } catch (err) {
      console.error(err)
      setMessage('Recherche impossible.')
    } finally {
      setSearching(false)
    }
  }

  const promote = user => run(async () => {
    await promoteUser(user)
    setFound(null)
    setEmail('')
  }, 'Compte marqué comme artisan. Complétez maintenant son profil.')

  const remove = a => {
    if (!window.confirm(`Supprimer la fiche de « ${a.name || 'cet artisan'} » ? Le compte utilisateur éventuel n’est pas supprimé.`)) return
    run(() => removeArtisan(a.id), 'Fiche supprimée.')
  }

  const importBase = () => {
    if (!window.confirm('Importer les artisans de base dans la base ?')) return
    run(() => importBaseArtisans(BASE_ARTISANS), 'Artisans de base importés.')
  }

  const linkedIds = new Set(artisans.map(a => a.userId).filter(Boolean))

  return (
    <div>
      <header className="adl-head">
        <h1>Artisans</h1>
        <p>Gérez les fiches affichées sur la page Nos artisans. Une fiche est publique une fois complète.</p>
      </header>

      {message && <p className="adm-message">{message}</p>}

      <div className="adl-tax">
        <section className="adl-card">
          <h2 className="adl-h2">Liste des artisans</h2>
          {loading ? (
            <p className="adm-empty">Chargement…</p>
          ) : artisans.length === 0 ? (
            <div className="adl-card__empty">
              <p>Aucun artisan pour le moment.</p>
              <button className="adm-btn adm-btn--ghost" onClick={importBase}>Importer les artisans de base</button>
            </div>
          ) : (
            <ul className="adl-list">
              {artisans.map(a => {
                const missing = missingFields(a)
                return (
                  <li key={a.id} className="adl-row">
                    <div className="adl-row__main">
                      {a.image
                        ? <img className="adl-avatar" src={a.image} alt="" />
                        : <span className="adl-avatar adl-avatar--empty"><i className="fa-regular fa-user"></i></span>}
                      <div>
                        <span className="adl-row__name">{a.name || 'Sans nom'}</span>
                      <small className="adl-card__hint" style={{ display: 'block', margin: 0 }}>
                        {[a.city, a.country].filter(Boolean).join(', ') || 'Lieu non renseigné'}
                        {a.userId ? ' · compte lié' : ''}
                      </small>
                        <small className={missing.length ? 'adl-badge adl-badge--warn' : 'adl-badge adl-badge--ok'}>
                          {missing.length ? `Incomplet : ${missing.join(', ')}` : 'Complet'}
                        </small>
                      </div>
                    </div>
                    <div className="adl-row__actions">
                      <Link to={`/admin/artisans/${a.id}/edit`} className="adm-btn adm-btn--ghost adm-btn--icon" title="Modifier" aria-label={`Modifier ${a.name}`}>
                        <i className="fa-solid fa-pen"></i>
                      </Link>
                      <button className="adm-btn adm-btn--danger adm-btn--icon" title="Supprimer" aria-label={`Supprimer ${a.name}`} onClick={() => remove(a)}>
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="adl-card">
          <h2 className="adl-h2">Un utilisateur devient artisan</h2>
          <p className="adl-card__hint">Recherchez le compte par son adresse e-mail exacte, puis marquez-le comme artisan.</p>
          <form className="adl-add" onSubmit={search}>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="adresse@email.com" aria-label="E-mail de l’utilisateur" />
            <button className="adm-btn adm-btn--primary" type="submit" disabled={searching || !email.trim()}>Rechercher</button>
          </form>
          {found && found.length === 0 && <p className="adl-card__hint" style={{ marginTop: 12 }}>Aucun compte avec cet e-mail.</p>}
          {found && found.map(u => {
            const already = linkedIds.has(u.uid) || u.role === 'artisan'
            return (
              <div key={u.uid} className="adl-row" style={{ marginTop: 12 }}>
                <div>
                  <span className="adl-row__name">{u.displayName || u.email}</span>
                  <small className="adl-card__hint" style={{ display: 'block', margin: 0 }}>{u.email} · rôle : {u.role || 'user'}</small>
                </div>
                <button className="adm-btn adm-btn--primary adm-btn--sm" disabled={already || saving} onClick={() => promote(u)}>
                  {already ? 'Déjà artisan' : 'Marquer comme artisan'}
                </button>
              </div>
            )
          })}
        </section>
      </div>

      <section className="adl-card" style={{ marginTop: 18 }}>
        <h2 className="adl-h2">Ajouter un artisan</h2>
        <p className="adl-card__hint">Vous pouvez enregistrer une fiche partielle : les champs manquants seront à compléter.</p>
        <AdminArtisanForm onSave={create} saving={saving} submitLabel="Créer l’artisan" />
      </section>
    </div>
  )
}
