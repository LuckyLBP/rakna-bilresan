export function track(event, fields = {}) {
  try {
    if (localStorage.getItem('cookie_consent') === 'granted') {
      window.gtag?.('event', event, { ...fields, page_location: location.origin + location.pathname })
    }
  } catch {
    /* Storage may be disabled. */
  }
}
