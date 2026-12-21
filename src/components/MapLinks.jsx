import { track } from '../lib/analytics'
// "Open this route in ..." buttons shown under the results.
// Logos live in public/map-logos/: Google's pin is its published icon; Waze is the Simple Icons
// glyph. Apple Maps has no freely reusable official artwork, so it keeps a neutral pin; drop an
// official icon at public/map-logos/apple-maps.svg (or .png) and set `logo` below to use it.
const logoSrc = name => `/map-logos/${name}`

function ApplePin() {
  return (
    <svg className="route-link-logo" viewBox="0 0 24 24" fill="#1c1c1e" aria-hidden="true">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z" />
    </svg>
  )
}

export default function MapLinks({ start, end }) {
  // Keep precise coordinates out of automatic outbound-link analytics.
  function openMap(link) {
    track('open_map',{provider:link.name})
    window.open(link.href, '_blank', 'noopener,noreferrer')
  }
  const links = [
    {
      name: 'Apple Maps',
      href: `https://maps.apple.com/?saddr=${start.lat},${start.lon}&daddr=${end.lat},${end.lon}&dirflg=d`,
      logo: <ApplePin />,
    },
    {
      name: 'Google Maps',
      href: `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lon}&destination=${end.lat},${end.lon}&travelmode=driving`,
      logo: <img className="route-link-logo" src={logoSrc('google-maps.svg')} alt="" width="22" height="22" />,
    },
    {
      // Waze deep links take a destination only: it navigates from the phone's current position
      name: 'Waze',
      href: `https://waze.com/ul?ll=${end.lat},${end.lon}&navigate=yes`,
      logo: <img className="route-link-logo" src={logoSrc('waze.svg')} alt="" width="22" height="22" />,
    },
  ]
  return (
    <div className="route-links">
      <div className="route-links-label" id="route-links-label">Öppna rutten i</div>
      <div className="route-links-row" role="group" aria-labelledby="route-links-label">
        {links.map(l => (
          <button key={l.name} type="button" className="route-link" onClick={() => openMap(l)}>
            {l.logo}
            <span>{l.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
