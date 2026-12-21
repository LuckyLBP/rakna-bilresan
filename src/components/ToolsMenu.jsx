import { useEffect, useRef, useState } from 'react'
import { fuelPages, home, tools } from '../content/pages'

const icons = {
  '/': (
    <>
      <path d="M4 11l2-6h12l2 6" />
      <rect x="2" y="11" width="20" height="8" rx="3" />
      <path d="M5 19v2m14-2v2" />
      <path className="accent" d="M6 15h2m8 0h2" />
    </>
  ),
  '/bensinkostnad': (
    <>
      <path d="M2 21h14M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16m0-9h2a2 2 0 0 1 2 2v3a2 2 0 0 0 4 0V9l-4-4" />
      <rect x="7" y="6" width="4" height="4" rx=".5" className="accent" fill="currentColor" />
    </>
  ),
  '/dieselkostnad': (
    <>
      <path d="M12 2C10 6 4.5 10 4.5 14.5a7.5 7.5 0 1 0 15 0C19.5 10 14 6 12 2Z" />
      <path className="accent" d="M8 14a4 4 0 0 0 4 4" />
    </>
  ),
  '/elkostnad-elbil': (
    <>
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4m6 0h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
      <path d="M14 5l-7 8h5l-2 6 7-8h-5z" className="accent" fill="currentColor" />
    </>
  ),
  '/kostnad-per-mil': (
    <>
      <path d="M7 3 2 21M17 3l5 18" />
      <path className="accent" d="M12 4v2m0 4v3m0 4v4" />
    </>
  ),
  '/bransleforbrukning': (
    <>
      <path d="M4 19a10 10 0 1 1 16 0ZM6 10l1 1m5-5v1m6 3-1 1" />
      <path className="accent" d="m12 15 3-5" />
      <circle cx="12" cy="15" r="1" className="accent" />
    </>
  ),
  '/pendlingskostnad': (
    <>
      <rect x="2" y="7" width="20" height="14" rx="3" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12q10 3 20 0" />
      <path className="accent" d="M12 13v3" />
    </>
  ),
  '/dela-resekostnad': (
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
      <path className="accent" d="M17 5a4 4 0 0 1 0 7m1 3a5 5 0 0 1 4 5v1" />
    </>
  ),
  '/mil-till-km': (
    <>
      <path d="M3 7h18l-4-4m4 14H3l4 4" />
      <path className="accent" d="M6 11v2m6-2v2m6-2v2" />
    </>
  ),
  '/drivmedelspriser': (
    <>
      <path d="M3 3v18h18" />
      <path className="accent" d="m7 15 5-6 4 3 5-7m-5 0h5v5" />
    </>
  ),
}

export default function ToolsMenu({ page }) {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    const dismiss = (event) => {
      if (!menu.current?.contains(event.target)) setOpen(false)
    }
    const escape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  return (
    <nav ref={menu} className="tools-menu" aria-label="Kalkylatorer">
      <button
        ref={trigger}
        type="button"
        className="tools-trigger"
        aria-expanded={open}
        aria-controls="tools-list"
        onClick={() => setOpen(!open)}
      >
        <svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          {[1, 8, 15].flatMap((x) =>
            [1, 8, 15].map((y) => <rect key={x + '-' + y} x={x} y={y} width="4" height="4" rx="1" />),
          )}
        </svg>
        Alla verktyg
        <svg className="tools-arrow" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      </button>
      <div id="tools-list" hidden={!open}>
        {[home, ...tools, fuelPages[0]].map((tool) => (
          <a
            key={tool.path}
            href={tool.path}
            aria-current={page === tool ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icons[tool.path]}
            </svg>
            {tool === home ? 'Räkna på bilresan' : tool.name}
          </a>
        ))}
      </div>
    </nav>
  )
}
