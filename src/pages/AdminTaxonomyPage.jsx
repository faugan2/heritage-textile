import { useEffect, useState } from 'react'
import {
  subscribeList, addListItem, setListItemActive, removeListItem, importDefaultList,
  uploadCountryFlag, removeCountryFlag,
  CATEGORIES_COL, COUNTRIES_COL, DEFAULT_CATEGORIES, DEFAULT_COUNTRIES
} from '../services/taxonomy'
import '../styles/template/base.css'
import '../styles/pages/AdminProducts.css'
import '../styles/pages/AdminLayout.css'

function TaxonomyCard({ title, colName, defaults, hint, withFlags = false }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [newName, setNewName] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => subscribeList(colName, list => {
    setItems(list)
    setLoading(false)
  }), [colName])

  const run = async (id, fn) => {
    setBusyId(id)
    setMessage('')
    try {
      await fn()
    } catch (err) {
      console.error(err)
      setMessage('Action impossible. Vérifiez vos droits administrateur.')
    } finally {
      setBusyId(null)
    }
  }

  const add = async e => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    if (items.some(i => i.name.toLowerCase() === name.toLowerCase())) {
      setMessage(`« ${name} » existe déjà.`)
      return
    }
    await run('new', async () => {
      await addListItem(colName, name)
      setNewName('')
    })
  }

  const remove = item => {
    if (!window.confirm(`Supprimer « ${item.name} » ? Les produits déjà publiés garderont cette valeur.`)) return
    run(item.id, () => removeListItem(colName, item.id))
  }

  const importDefaults = async () => {
    setMessage('')
    await run('import', () => importDefaultList(colName, defaults))
  }

  return (
    <section className="adl-card">
      <h2 className="adl-h2">{title}</h2>
      <p className="adl-card__hint">{hint}</p>

      {message && <p className="adm-message">{message}</p>}

      {loading ? (
        <p className="adm-empty">Chargement…</p>
      ) : items.length === 0 ? (
        <div className="adl-card__empty">
          <p>Aucune valeur pour le moment.</p>
          <button className="adm-btn adm-btn--ghost" onClick={importDefaults} disabled={busyId === 'import'}>
            {busyId === 'import' ? 'Import…' : 'Importer les valeurs par défaut'}
          </button>
        </div>
      ) : (
        <ul className="adl-list">
          {items.map(item => (
            <li key={item.id} className={`adl-row ${item.active ? '' : 'is-off'}`}>
              <span className="adl-row__name">
                {withFlags && (
                  item.flagUrl
                    ? <img className="adl-flag" src={item.flagUrl} alt="" />
                    : <span className="adl-flag adl-flag--empty"><i className="fa-regular fa-flag"></i></span>
                )}
                {item.name}
              </span>
              <div className="adl-row__actions">
                {withFlags && (
                  <>
                    <label className="adm-btn adm-btn--ghost adm-btn--icon" title={item.flagUrl ? 'Remplacer le drapeau' : 'Ajouter un drapeau'} aria-label={`Drapeau de ${item.name}`}>
                      <i className="fa-solid fa-image"></i>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={e => {
                          const file = e.target.files?.[0]
                          e.target.value = ''
                          if (file) run(item.id, () => uploadCountryFlag(item.id, file))
                        }}
                      />
                    </label>
                    {item.flagUrl && (
                      <button
                        className="adm-btn adm-btn--ghost adm-btn--icon"
                        title="Retirer le drapeau"
                        aria-label={`Retirer le drapeau de ${item.name}`}
                        disabled={busyId === item.id}
                        onClick={() => run(item.id, () => removeCountryFlag(item.id))}
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    )}
                  </>
                )}
                <button
                  className="adm-btn adm-btn--ghost adm-btn--sm"
                  disabled={busyId === item.id}
                  onClick={() => run(item.id, () => setListItemActive(colName, item.id, !item.active))}
                >
                  {item.active ? 'Désactiver' : 'Activer'}
                </button>
                <button
                  className="adm-btn adm-btn--danger adm-btn--sm"
                  disabled={busyId === item.id}
                  onClick={() => remove(item)}
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className="adl-add" onSubmit={add}>
        <input
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder={`Ajouter ${colName === COUNTRIES_COL ? 'un pays' : 'une catégorie'}…`}
          aria-label="Nouvelle valeur"
        />
        <button className="adm-btn adm-btn--primary" type="submit" disabled={busyId === 'new' || !newName.trim()}>
          Ajouter
        </button>
      </form>
    </section>
  )
}

function TaxonomyPage({ title, intro, colName, defaults, hint, withFlags }) {
  return (
    <div>
      <header className="adl-head">
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>
      <div className="adl-tax">
        <TaxonomyCard title={title} colName={colName} defaults={defaults} hint={hint} withFlags={withFlags} />
      </div>
    </div>
  )
}

export function AdminCategoriesPage() {
  return (
    <TaxonomyPage
      title="Catégories"
      intro="Les catégories proposées à la publication et dans les filtres de la boutique."
      colName={CATEGORIES_COL}
      defaults={DEFAULT_CATEGORIES}
      hint="Un seul niveau de catégories. Une catégorie désactivée n'apparaît plus dans le formulaire ni dans les filtres."
    />
  )
}

export function AdminCountriesPage() {
  return (
    <TaxonomyPage
      title="Pays"
      intro="Les pays d'origine proposés lors de la publication d'un produit, avec leur drapeau affiché au public."
      colName={COUNTRIES_COL}
      defaults={DEFAULT_COUNTRIES}
      withFlags
      hint="Ajoutez un drapeau à chaque pays (icône image). Un pays désactivé n'apparaît plus dans le formulaire ni sur les produits."
    />
  )
}
