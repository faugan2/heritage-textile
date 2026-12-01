import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AdminArtisanForm from '../components/AdminArtisanForm'
import { getArtisanDoc, updateArtisan, uploadArtisanPhoto, buildPayload } from '../services/artisans'
import '../styles/template/base.css'
import '../styles/pages/AdminLayout.css'

export default function AdminArtisanEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [artisan, setArtisan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getArtisanDoc(id)
      .then(a => { if (active) setArtisan(a) })
      .catch(err => console.error(err))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  const save = async (form, photoFile, currentImage) => {
    setSaving(true)
    try {
      const image = photoFile ? await uploadArtisanPhoto(photoFile) : currentImage
      await updateArtisan(id, buildPayload(form, image))
      navigate('/admin/artisans')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="adm-empty">Chargement…</p>
  if (!artisan) {
    return (
      <div>
        <p className="adm-empty">Cet artisan n’existe plus.</p>
        <Link to="/admin/artisans" className="adm-btn adm-btn--ghost">Retour aux artisans</Link>
      </div>
    )
  }

  return (
    <div>
      <header className="adl-head">
        <h1>Modifier l’artisan</h1>
        <p>{artisan.userId ? `Compte lié : ${artisan.userEmail || artisan.userId}` : 'Fiche sans compte utilisateur'}</p>
      </header>
      <div className="adl-card">
        <AdminArtisanForm initial={artisan} onSave={save} saving={saving} submitLabel="Enregistrer le profil" />
      </div>
    </div>
  )
}
