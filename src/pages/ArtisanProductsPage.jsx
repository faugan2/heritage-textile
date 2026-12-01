import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../services/price'
import '../styles/template/base.css'
import '../styles/pages/Products.css'
import '../styles/pages/AdminProducts.css'
import '../styles/pages/AdminLayout.css'

const STATUS = {
  approved: { label: 'Publié', cls: 'adl-badge--ok' },
  pending: { label: 'En attente de validation', cls: 'adl-badge--warn' },
  rejected: { label: 'Refusé', cls: 'adl-badge--warn' }
}

export default function ArtisanProductsPage() {
  const { user } = useAuth()
  const [products, setProducts] = useState(null)

  // Produits publiés par le compte connecté, tous statuts confondus
  useEffect(() => {
    if (!user) return
    const q = query(collection(db, 'her_products'), where('ownerUid', '==', user.uid))
    return onSnapshot(q, snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      setProducts(list)
    }, err => { console.error(err); setProducts([]) })
  }, [user])

  return (
    <div className="min-h-screen bg-white">
      <section className="page-hero">
        <div className="container">
          <span className="tag">ESPACE ARTISAN</span>
          <h1>Mes produits</h1>
          <div className="page-hero__rule"></div>
          <p>Retrouvez les textiles que vous avez publiés et leur statut</p>
        </div>
      </section>

      <div className="container" style={{ padding: '40px 0 64px' }}>
        <div className="adl-add" style={{ justifyContent: 'flex-end', marginBottom: 20 }}>
          <Link to="/publier" className="adm-btn adm-btn--primary">+ Publier un textile</Link>
        </div>

        {products === null ? (
          <p className="adm-empty">Chargement…</p>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <i className="fa-solid fa-box-open"></i>
            <p>Aucun produit pour le moment</p>
            <p>Vos produits apparaîtront ici une fois publiés.</p>
          </div>
        ) : (
          <div className="adl-list">
            {products.map(p => {
              const st = STATUS[p.status] || { label: p.status || 'Inconnu', cls: '' }
              const img = Array.isArray(p.images) ? p.images[0] : ''
              return (
                <div key={p.id} className="adl-row">
                  <div className="adl-row__main">
                    {img
                      ? <img className="adl-avatar" src={img} alt="" style={{ borderRadius: 10 }} />
                      : <span className="adl-avatar adl-avatar--empty"><i className="fa-regular fa-image"></i></span>}
                    <div>
                      <span className="adl-row__name">{p.title || 'Sans titre'}</span>
                      <small className="adl-card__hint" style={{ display: 'block', margin: 0 }}>
                        {p.category || '—'} · {formatPrice(Number(p.price) || 0)} · stock {p.quantity ?? '—'}
                      </small>
                      <small className={`adl-badge ${st.cls}`}>{st.label}</small>
                    </div>
                  </div>
                  {p.status === 'approved' && (
                    <Link to={`/product/${p.id}`} className="adm-btn adm-btn--ghost adm-btn--sm">Voir</Link>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
