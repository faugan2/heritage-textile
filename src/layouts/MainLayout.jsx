import { Outlet, useLocation } from 'react-router-dom'
import TemplateHeader from '../components/TemplateHeader'
import TemplateFooter from '../components/TemplateFooter'
import '../styles/template/base.css'

export default function MainLayout() {
  const { pathname } = useLocation()
  // Pas de pied de page sur les pages du compte, la boutique, les fiches produit et le panier
  const showFooter = !(
    pathname.startsWith('/account') ||
    pathname.startsWith('/products') ||
    pathname.startsWith('/product/') ||
    pathname === '/cart'
  )

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <TemplateHeader />
      <main className="flex-grow">
        <Outlet />
      </main>
      {showFooter && <TemplateFooter />}
    </div>
  )
}
