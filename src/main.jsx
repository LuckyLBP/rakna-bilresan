import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.jsx'
import { findPage } from './content/pages'
import 'leaflet/dist/leaflet.css'
import './index.css'

const root = document.getElementById('root')
const page = findPage(location.pathname.replace(/(\/index)?\.html$|\/$/, '') || '/')
if (page) {
  const app = (
    <React.StrictMode>
      <App page={page} />
    </React.StrictMode>
  )
  if (root.firstElementChild) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
