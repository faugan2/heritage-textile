import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../config/firebase'
import '../styles/template/base.css'
import '../styles/pages/Account.css'

// Sections mirror the approved mockup. `artisanOnly` items show only for artisan accounts.
const SECTIONS = [
  {
    title: 'Boutique & commandes',
    items: [
      { icon: 'fa-user', label: 'Mon profil', to: '/account/profile' },
      { icon: 'fa-store', label: 'Ma boutique', to: '/artisan/dashboard', artisanOnly: true },
      { icon: 'fa-chart-column', label: 'Mes ventes', to: '/artisan/orders', artisanOnly: true },
      { icon: 'fa-box', label: 'Mes commandes', to: '/account/orders' },
      { icon: 'fa-heart', label: 'Favoris', to: '/favorites' }
    ]
  },
  {
    title: 'Services & informations',
    items: [
      { icon: 'fa-file-lines', label: 'Conditions', to: '/terms' },
      { icon: 'fa-circle-question', label: 'Aide & FAQ', to: '/faq' },
      { icon: 'fa-handshake', label: 'Partenariats', to: '/partnerships' }
    ]
  },
  {
    title: 'Communauté & opportunités',
    items: [
      { icon: 'fa-bullhorn', label: 'Publicité', to: '/boutiques-publicite' },
      { icon: 'fa-chart-line', label: 'Investisseurs', to: '/investors' },
      { icon: 'fa-graduation-cap', label: 'Académie textile', to: '/academy' },
      { icon: 'fa-language', label: 'Langues', to: '/account/settings' }
    ]
  }
]

function initialsOf(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts.slice(0, 2).map(p => p[0].toUpperCase()).join('')
}

export default function AccountPage() {
  const { user, userRole, logout } = useAuth()
  const navigate = useNavigate()
  const [userData, setUserData] = useState(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!user) return
      try {
        const snap = await getDoc(doc(db, 'her_users', user.uid))
        if (active && snap.exists()) setUserData(snap.data())
      } catch (error) {
        console.error('Error fetching user data:', error)
      }
    }
    load()
    return () => { active = false }
  }, [user])

  const name = userData?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Utilisateur'
  const balance = userData?.walletBalance ?? 0
  const isArtisan = userRole === 'artisan'
  const isMember = Boolean(userData)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="acct">
      <div className="container">
        <section className="acct-hero">
          <div className="acct-hero__who">
            <div className="acct-hero__avatar">{initialsOf(name)}</div>
            <div>
              <p className="acct-hero__hi">Bonjour !</p>
              <h1>{name}</h1>
              <p className="acct-hero__tag">Ensemble pour la valorisation de notre patrimoine textile !</p>
              {isMember && <span className="acct-badge"><i className="fa-solid fa-circle-check"></i> Membre actif</span>}
            </div>
          </div>
          <div className="acct-hero__balance">
            <span>Solde disponible</span>
            <strong>{balance.toLocaleString('fr-FR')} F CFA</strong>
          </div>
        </section>

        <div className="acct-quick">
          <Link to="/wallet" className="acct-quick__btn acct-quick__btn--primary">
            <span><i className="fa-solid fa-wallet"></i> Portefeuille</span>
            <i className="fa-solid fa-chevron-right"></i>
          </Link>
          <Link to="/account/settings" className="acct-quick__btn">
            <span><i className="fa-solid fa-globe"></i> Langue</span>
            <i className="fa-solid fa-chevron-right"></i>
          </Link>
        </div>

        {SECTIONS.map(section => {
          const items = section.items.filter(i => !i.artisanOnly || isArtisan)
          return (
            <section key={section.title} className="acct-section">
              <h2>{section.title}</h2>
              <div className="acct-grid">
                {items.map(item => (
                  <Link key={item.label} to={item.to} className="acct-item">
                    <span className="acct-item__icon"><i className={`fa-solid ${item.icon}`}></i></span>
                    <span className="acct-item__label">{item.label}</span>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}

        <div className="acc-logout">
          <button onClick={handleLogout}>
            <i className="fa-solid fa-right-from-bracket"></i> Déconnexion
          </button>
        </div>
      </div>
    </div>
  )
}
