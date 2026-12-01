import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { subscribeProducts, setProductStatus, removeProduct } from '../services/products'
import { importBaseProducts } from '../services/seedProducts'
import { formatPrice } from '../services/price'
import '../styles/template/base.css'
import '../styles/pages/AdminProducts.css'

const TABS = [
  { key: 'pending', label: 'En attente' },
  { key: 'approved', label: 'Publiés' },
  { key: 'rejected', label: 'Refusés' },
  { key: 'all', label: 'Tous' }
]

const STATUS_LABEL = { pending: 'En attente', approved: 'Publié', rejected: 'Refusé' }

export default function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('pending')
  const [busyId, setBusyId] = useState(null)
  const [importing, setImporting] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => subscribeProducts(null, list => {
    setProducts(list)
    setLoading(false)
  }), [])

  const counts = useMemo(() => ({
    pending: products.filter(p => p.status === 'pending').length,
    approved: products.filter(p => p.status === 'approved').length,
    rejected: products.filter(p => p.status === 'rejected').length,
    all: products.length
  }), [products])

  const visible = tab === 'all' ? products : products.filter(p => p.status === tab)

  const act = async (id, fn, okText) => {
    setBusyId(id)
    setMessage('')
    try {
      await fn()
      setMessage(okText)
    } catch (err) {
      console.error(err)
      setMessage('Action impossible. Vérifiez vos droits administrateur.')
    } finally {
      setBusyId(null)
    }
  }

  const handleImport = async () => {
    if (!window.confirm('Copier les produits de base dans la base ? Les produits de base déjà importés seront remplacés.')) return
    setImporting(true)
    setMessage('')
    try {
      await importBaseProducts(setMessage)
      setMessage('Produits de base importés.')
    } catch (err) {
      console.error(err)
      setMessage('Import interrompu. Vérifiez les règles Storage et Firestore.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="adm-products">
      <div className="container">
        <header className="adm-products__head">
          <div>
            <span className="adm-tag">ADMIN</span>
            <h1>Gestion des produits</h1>
            <p>Validez les publications des utilisateurs et gérez le catalogue.</p>
          </div>
          <div className="adm-products__actions">
            <button className="adm-btn adm-btn--ghost" onClick={handleImport} disabled={importing}>
              {importing ? 'Import en cours…' : 'Importer les produits de base'}
            </button>
            <Link to="/admin/products/new" className="adm-btn adm-btn--primary">+ Ajouter un produit</Link>
          </div>
        </header>

        {message && <p className="adm-message">{message}</p>}

        <div className="adm-tabs">
          {TABS.map(t => (
            <button key={t.key} className={`adm-tab ${tab === t.key ? 'is-active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label} <span>{counts[t.key]}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <p className="adm-empty">Chargement…</p>
        ) : visible.length === 0 ? (
          <p className="adm-empty">Aucun produit dans cette liste.</p>
        ) : (
          <div className="adm-list">
            {visible.map(p => (
              <article key={p.id} className="adm-card">
                <div className="adm-card__img">
                  {p.image ? <img src={p.image} alt={p.name} /> : <span>Pas de photo</span>}
                </div>
                <div className="adm-card__body">
                  <div className="adm-card__title">
                    <h3>{p.name}</h3>
                    <span className={`adm-status adm-status--${p.status}`}>{STATUS_LABEL[p.status] || p.status}</span>
                  </div>
                  <p className="adm-card__meta">{p.category} · {p.artisanCountry || 'Pays non précisé'} · {p.priceNum ? formatPrice(p.priceNum) : '—'}</p>
                  <p className="adm-card__meta">Publié par : {p.ownerEmail || 'Base VPTT'}</p>
                  <div className="adm-card__actions">
                    {p.status !== 'approved' && (
                      <button className="adm-btn adm-btn--primary adm-btn--sm" disabled={busyId === p.id}
                        onClick={() => act(p.id, () => setProductStatus(p.id, 'approved'), 'Produit validé et visible dans la boutique.')}>
                        Valider
                      </button>
                    )}
                    {p.status !== 'rejected' && (
                      <button className="adm-btn adm-btn--ghost adm-btn--icon" disabled={busyId === p.id}
                        title="Refuser" aria-label={`Refuser ${p.name}`}
                        onClick={() => act(p.id, () => setProductStatus(p.id, 'rejected'), 'Produit refusé.')}>
                        <i className="fa-solid fa-ban"></i>
                      </button>
                    )}
                    <Link to={`/admin/products/${p.id}/edit`} className="adm-btn adm-btn--ghost adm-btn--icon"
                      title="Modifier" aria-label={`Modifier ${p.name}`}>
                      <i className="fa-solid fa-pen"></i>
                    </Link>
                    <button className="adm-btn adm-btn--danger adm-btn--icon" disabled={busyId === p.id}
                      title="Supprimer" aria-label={`Supprimer ${p.name}`}
                      onClick={() => {
                        if (window.confirm(`Supprimer définitivement « ${p.name} » ?`)) {
                          act(p.id, () => removeProduct(p.id), 'Produit supprimé.')
                        }
                      }}>
                      <i className="fa-solid fa-trash"></i>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
