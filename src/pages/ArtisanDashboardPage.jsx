import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../services/price'
import '../styles/template/base.css'
import '../styles/pages/Products.css'
import '../styles/pages/Dashboard.css'

const LINKS = [
  { to: '/artisan/products', title: 'Mes produits', text: 'Gérez vos produits et stocks', icon: 'fa-box-open' },
  { to: '/artisan/orders', title: 'Commandes', text: 'Suivi des commandes reçues', icon: 'fa-bag-shopping' },
  { to: '/artisan/stats', title: 'Statistiques', text: 'Analyse de vos ventes', icon: 'fa-chart-column' },
  { to: '/artisan/payout', title: 'Paiements', text: 'Gestion de vos revenus', icon: 'fa-credit-card' }
]

export default function ArtisanDashboardPage() {
  const { user } = useAuth()
  const [myProducts, setMyProducts] = useState(null)
  const [myOrders, setMyOrders] = useState(null)

  // Produits publiés par le compte connecté
  useEffect(() => {
    if (!user) return
    const q = query(collection(db, 'her_products'), where('ownerUid', '==', user.uid))
    return onSnapshot(q, snap => setMyProducts(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => { console.error(err); setMyProducts([]) })
  }, [user])

  // Commandes contenant au moins un produit de l'artisan (sellerUids est rempli par les commandes)
  useEffect(() => {
    if (!user) return
    const q = query(collection(db, 'her_orders'), where('sellerUids', 'array-contains', user.uid))
    return onSnapshot(q, snap => setMyOrders(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => { console.error(err); setMyOrders([]) })
  }, [user])

  const stats = useMemo(() => {
    const products = myProducts || []
    const orders = myOrders || []
    const revenue = orders.reduce((sum, o) => sum + (Number(o.sellerTotals?.[user?.uid]) || 0), 0)
    return {
      approved: products.filter(p => p.status === 'approved').length,
      pending: products.filter(p => p.status === 'pending').length,
      orders: orders.length,
      revenue
    }
  }, [myProducts, myOrders, user])

  const loading = myProducts === null || myOrders === null
  const v = val => (loading ? '…' : val)

  const STATS = [
    { label: 'Produits publiés', value: v(stats.approved), icon: 'fa-box-open', bg: '#dbeafe', color: '#2563eb' },
    { label: 'En attente de validation', value: v(stats.pending), icon: 'fa-clock', bg: '#fff8e6', color: '#8a5a00' },
    { label: 'Commandes reçues', value: v(stats.orders), icon: 'fa-bag-shopping', bg: '#dcfce7', color: '#059669' },
    { label: 'Chiffre d’affaires', value: loading ? '…' : formatPrice(stats.revenue), icon: 'fa-chart-line', bg: '#f3e8ff', color: '#7c3aed' }
  ]

  return (
    <div className="min-h-screen bg-white">
      <section className="page-hero">
        <div className="container">
          <span className="tag">ESPACE ARTISAN</span>
          <h1>Tableau de bord</h1>
          <div className="page-hero__rule"></div>
          <p>Suivez vos ventes, vos produits et vos revenus</p>
        </div>
      </section>

      <div className="container" style={{ padding: '48px 0 64px' }}>
        <div className="dash-stats">
          {STATS.map(s => (
            <div key={s.label} className="dash-stat">
              <div className="dash-stat__icon" style={{ background: s.bg, color: s.color }}>
                <i className={`fa-solid ${s.icon}`}></i>
              </div>
              <span>{s.label}</span>
              <b>{s.value}</b>
            </div>
          ))}
        </div>

        <div className="dash-links">
          {LINKS.map(l => (
            <Link key={l.to} to={l.to} className="dash-link">
              <div>
                <h3>{l.title}</h3>
                <p>{l.text}</p>
              </div>
              <i className="fa-solid fa-arrow-right"></i>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
