import FuelPage from './components/FuelPage'
import ToolsMenu from './components/ToolsMenu'
import CookieBanner from './CookieBanner'
import Calculator, { SimpleCalculator } from './components/Calculator'
import FAQ from './components/Faq'
import Footer from './components/Footer'
import { fuelPages, home, tools, journeys } from './content/pages'

function Directory({ page }) {
  const related = page.route
    ? journeys.filter(({ route }) =>
        [route.from, route.to].some((city) => [page.route.from, page.route.to].includes(city)),
      )
    : journeys
  return (
    <nav id="verktyg" aria-label="Fler kalkylatorer och resor" className="card directory">
      <h2>Kalkylatorer</h2>
      <div>
        {[home, ...tools]
          .filter((p) => p !== page)
          .map((p) => (
            <a key={p.path} href={p.path}>
              {p.name}
            </a>
          ))}
      </div>
      <h2>Bränslepriser</h2>
      <div>
        {fuelPages
          .filter((p) => p !== page)
          .map((p) => (
            <a key={p.path} href={p.path}>
              {p.name}
            </a>
          ))}
      </div>
      <h2>{page.route ? 'Fler resor i närheten' : 'Populära bilresor'}</h2>
      <div>
        {related
          .filter((p) => p !== page)
          .map((p) => (
            <a key={p.path} href={p.path}>
              {p.name}
            </a>
          ))}
      </div>
    </nav>
  )
}

export default function App({ page }) {
  return (
    <>
      <header>
        <a className="logo" href="/">
          <img className="logo-img" src="/Rakna_bilresan_logo.jpg" alt="" width="34" height="34" />
          <span className="logo-name">
            Räknabilresa<span>.se</span>
          </span>
        </a>
        <ToolsMenu page={page} />
      </header>
      <main>
        <div className="hero">
          {page === home ? (
            <div className="hero-eyebrow">Resekalkylator</div>
          ) : (
            <nav aria-label="Brödsmulor" className="crumb">
              <a href="/">Start</a> / {page.name}
            </nav>
          )}
          <h1>
            {page.heading} <em>{page.accent}</em>
          </h1>
          <p>{page.intro}</p>
        </div>
        {page.fuel ? (
          <FuelPage page={page} />
        ) : (
          <>
            {page.simple ? <SimpleCalculator page={page} /> : <Calculator page={page} />}
            <section className="card guide">
              <h2>{page.route ? 'På väg till ' + page.route.to : 'Så räknar du'}</h2>
              <p>{page.example}</p>
              {!page.simple && (
                <p>
                  Vi multiplicerar körsträckan i kilometer med förbrukningen per 100 km, delar med 100 och
                  multiplicerar med liter- eller elpriset. Sedan lägger vi till dina avgifter och delar summan
                  mellan resenärerna.
                </p>
              )}
            </section>
          </>
        )}
        <FAQ items={page.faq} />
        <Directory page={page} />
      </main>
      <CookieBanner />
      <Footer />
    </>
  )
}
