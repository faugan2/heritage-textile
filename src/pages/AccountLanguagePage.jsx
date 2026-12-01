import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../config/firebase'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import '../styles/template/base.css'
import '../styles/pages/Products.css'
import '../styles/pages/Account.css'

export default function AccountLanguagePage() {
  const { user } = useAuth()
  const { currentLanguage, changeLanguage, languages } = useLanguage()
  const navigate = useNavigate()
  const [message, setMessage] = useState('')

  const choose = async code => {
    changeLanguage(code)
    setMessage('')
    if (!user) return
    try {
      // Préférence enregistrée dans le compte, pour la retrouver sur un autre appareil
      await setDoc(doc(db, 'her_users', user.uid), { language: code, updatedAt: new Date().toISOString() }, { merge: true })
      setMessage('Langue enregistrée.')
    } catch (err) {
      console.error(err)
      setMessage('Langue appliquée sur cet appareil, mais non enregistrée sur votre compte.')
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <section className="page-hero">
        <div className="container">
          <button className="page-back" onClick={() => navigate('/account')}>
            <i className="fa-solid fa-arrow-left"></i> Retour au compte
          </button>
          <span className="tag">LANGUE</span>
          <h1>Langue de l’interface</h1>
          <div className="page-hero__rule"></div>
          <p>Choisissez la langue d’affichage de VPTT</p>
        </div>
      </section>

      <div className="container" style={{ padding: '40px 0 64px', maxWidth: 560 }}>
        <div className="panel">
          <h3><i className="fa-solid fa-globe"></i> Langues disponibles</h3>
          <div className="filter-cats">
            {Object.entries(languages).map(([code, lang]) => (
              <button
                key={code}
                type="button"
                className={`cat-btn ${currentLanguage === code ? 'is-active' : ''}`}
                onClick={() => choose(code)}
                aria-pressed={currentLanguage === code}
              >
                {lang.name} {currentLanguage === code && <i className="fa-solid fa-check" style={{ float: 'right' }}></i>}
              </button>
            ))}
          </div>
          {message && <p className="muted" style={{ marginTop: 14 }}>{message}</p>}
        </div>
      </div>
    </div>
  )
}
