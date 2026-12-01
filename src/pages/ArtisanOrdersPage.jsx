import { useEffect, useState } from 'react'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../services/price'
import '../styles/template/base.css'
import '../styles/pages/Products.css'
import '../styles/pages/AdminProducts.css'
import '../styles/pages/AdminLayout.css'

const STATUS = {
  paid: { label: 'Payée', cls: 'adl-badge--ok' },
  shipped: { label: 'Expédiée', cls: 'adl-badge--ok' },
  delivered: { label: 'Livrée', cls: 'adl-badge--ok' },
  cancelled: { label: 'Annulée', cls: 'adl-badge--warn' }
}

const toDate = ts => (ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null)

// Commandes contenant au moins un produit de l'artisan connecté.
// Contrat d'une commande : sellerUids (liste), sellerTotals ({uid: montant}), items[{ownerUid, name, quantity, priceNum}].
export default function ArtisanOrdersPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState(null)

  useEffect(() => {
    if (!user) return
    const q = query(collection(db, 'her_orders'), where('sellerUids', 'array-contains', user.uid))
    return onSnapshot(q, snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0))
      setOrders(list)
    }, err => { console.error(err); setOrders([]) })
  }, [user])

  return (
    <div className="min-h-screen bg-white">
      <section className="page-hero">
        <div className="container">
          <span className="tag">ESPACE ARTISAN</span>
          <h1>Commandes reçues</h1>
          <div className="page-hero__rule"></div>
          <p>Les commandes qui contiennent vos produits</p>
        </div>
      </section>

      <div className="container" style={{ padding: '40px 0 64px' }}>
        {orders === null ? (
          <p className="adm-empty">Chargement…</p>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <i className="fa-solid fa-bag-shopping"></i>
            <p>Aucune commande pour le moment</p>
            <p>Les nouvelles commandes de vos produits apparaîtront ici.</p>
          </div>
        ) : (
          <div className="adl-list">
            {orders.map(o => {
              const mine = (o.items || []).filter(i => i.ownerUid === user.uid)
              const st = STATUS[o.status] || { label: o.status || 'Enregistrée', cls: '' }
              const date = toDate(o.createdAt)
              const amount = Number(o.sellerTotals?.[user.uid]) || 0
              return (
                <div key={o.id} className="adl-row">
                  <div>
                    <span className="adl-row__name">Commande #{o.id.slice(0, 8).toUpperCase()}</span>
                    <small className="adl-card__hint" style={{ display: 'block', margin: 0 }}>
                      {date ? date.toLocaleDateString('fr-FR') : 'Date inconnue'} · {mine.length} article(s)
                    </small>
                    <small className="adl-card__hint" style={{ display: 'block', margin: 0 }}>
                      {mine.map(i => `${i.name} × ${i.quantity || 1}`).join(', ')}
                    </small>
                    <small className={`adl-badge ${st.cls}`}>{st.label}</small>
                  </div>
                  <b style={{ color: 'var(--navy)' }}>{formatPrice(amount)}</b>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
