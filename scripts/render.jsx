import { renderToString } from 'react-dom/server'
import App from '../src/App'
import { pages } from '../src/content/pages'
import { head } from './seo'

export function renderPages() {
  return pages.map((page) => ({
    path: page.path,
    metadata: head(page),
    body: renderToString(<App page={page} />),
  }))
}
