import { Outlet, useLocation } from 'react-router-dom'
import TemplateHeader from '../components/TemplateHeader'
import TemplateFooter from '../components/TemplateFooter'
import '../styles/template/base.css'

export default function MainLayout() {
  const { pathname } = useLocation()
  // Les pages du compte n'affichent pas le pied de page
  const showFooter = !pathname.startsWith('/account')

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
