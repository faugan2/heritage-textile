import { Link, useLocation } from 'react-router-dom'
import '../styles/template/base.css'
import '../styles/pages/NotFound.css'

export default function NotFoundPage() {
  const { pathname } = useLocation()

  return (
    <div className="nf">
      <div className="container nf__inner">
        <span className="nf__code">404</span>
        <h1>Page introuvable</h1>
        <p>La page <code>{pathname}</code> n'existe pas ou a été déplacée.</p>
        <div className="nf__actions">
          <Link to="/" className="nf__btn nf__btn--primary">
            <i className="fa-solid fa-house"></i> Retour à l'accueil
          </Link>
          <Link to="/products" className="nf__btn">
            <i className="fa-solid fa-bag-shopping"></i> Voir la boutique
          </Link>
        </div>
      </div>
    </div>
  )
}
