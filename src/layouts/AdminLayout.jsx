import { useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { subscribeProducts } from '../services/products'
import '../styles/template/base.css'
import '../styles/pages/AdminLayout.css'

const NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: 'fa-gauge' },
  { to: '/admin/products', label: 'Produits', icon: 'fa-box-open', pendingBadge: true },
  { to: '/admin/products/new', label: 'Ajouter un produit', icon: 'fa-plus' },
  { to: '/admin/categories', label: 'Catégories', icon: 'fa-tags' },
  { to: '/admin/countries', label: 'Pays', icon: 'fa-globe' },
  { to: '/admin/users', label: 'Utilisateurs', icon: 'fa-users' },
  { to: '/admin/orders', label: 'Commandes', icon: 'fa-receipt' },
  { to: '/admin/content', label: 'Contenu', icon: 'fa-file-lines' },
  { to: '/admin/analytics', label: 'Statistiques', icon: 'fa-chart-column' },
  { to: '/admin/security', label: 'Sécurité', icon: 'fa-shield-halved' }
]

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(0)
  const { pathname } = useLocation()

  useEffect(() => subscribeProducts('pending', list => setPending(list.length)), [])

  // Ferme le menu mobile à chaque changement de page
  useEffect(() => { setOpen(false) }, [pathname])

  return (
    <div className={`adl ${open ? 'is-open' : ''}`}>
      <aside className="adl__side">
        <Link to="/admin" className="adl__brand">
          <span className="adl__brand-mark"><i className="fa-solid fa-shield-halved"></i></span>
          <span>VPTT Admin</span>
        </Link>

        <nav className="adl__nav" aria-label="Administration">
          {NAV.map(item => (
            <NavLink key={item.to} to={item.to} end>
              <i className={`fa-solid ${item.icon}`}></i>
              <span>{item.label}</span>
              {item.pendingBadge && pending > 0 && <span className="adl__badge">{pending}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="adl__foot">
          <Link to="/"><i className="fa-solid fa-arrow-left"></i> Retour au site</Link>
        </div>
      </aside>

      <div className="adl__backdrop" onClick={() => setOpen(false)}></div>

      <div className="adl__content">
        <header className="adl__topbar">
          <button className="adl__menu" aria-label="Ouvrir le menu admin" onClick={() => setOpen(true)}>
            <i className="fa-solid fa-bars"></i>
          </button>
          <span>Administration</span>
        </header>
        <main className="adl__main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
