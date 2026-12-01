import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { subscribeProducts } from '../services/products'
import '../styles/pages/AdminLayout.css'

const ACTIONS = [
  { to: '/admin/products', title: 'Valider les produits', text: 'Traiter les soumissions des utilisateurs', icon: 'fa-box-open' },
  { to: '/admin/products/new', title: 'Ajouter un produit', text: 'Créer un produit pour la boutique', icon: 'fa-plus' },
  { to: '/admin/users', title: 'Utilisateurs', text: 'Gérer les comptes et les rôles', icon: 'fa-users' },
  { to: '/admin/orders', title: 'Commandes', text: 'Suivi des commandes', icon: 'fa-receipt' },
  { to: '/admin/content', title: 'Contenu', text: 'Articles, vidéos et expositions', icon: 'fa-file-lines' },
  { to: '/admin/analytics', title: 'Statistiques', text: 'Indicateurs de la plateforme', icon: 'fa-chart-column' }
]

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState(null)

  useEffect(() => subscribeProducts(null, list => {
    setCounts({
      total: list.length,
      approved: list.filter(p => p.status === 'approved').length,
      pending: list.filter(p => p.status === 'pending').length,
      rejected: list.filter(p => p.status === 'rejected').length
    })
  }), [])

  const v = key => (counts ? counts[key] : '…')

  return (
    <div>
      <header className="adl-head">
        <h1>Tableau de bord</h1>
        <p>Vue d'ensemble de la plateforme VPTT</p>
      </header>

      <div className="adl-stats">
        <div className="adl-stat"><span>Produits publiés</span><b>{v('approved')}</b></div>
        <div className={`adl-stat ${counts?.pending ? 'adl-stat--alert' : ''}`}><span>En attente de validation</span><b>{v('pending')}</b></div>
        <div className="adl-stat"><span>Produits refusés</span><b>{v('rejected')}</b></div>
        <div className="adl-stat"><span>Total produits</span><b>{v('total')}</b></div>
      </div>

      <h2 className="adl-h2">Actions rapides</h2>
      <div className="adl-actions">
        {ACTIONS.map(a => (
          <Link key={a.to} to={a.to} className="adl-action">
            <span className="adl-action__icon"><i className={`fa-solid ${a.icon}`}></i></span>
            <span>
              <strong>{a.title}</strong>
              <small>{a.text}</small>
            </span>
            <i className="fa-solid fa-arrow-right"></i>
          </Link>
        ))}
      </div>
    </div>
  )
}
