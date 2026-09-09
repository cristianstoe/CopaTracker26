import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

/* ── Service Worker Cleanup ──
   Disable offline caching until deploy/cache invalidation is hardened. */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
      .catch((error) => {
        console.log('SW cleanup failed:', error)
      })
  })
}

if ('caches' in window) {
  window.addEventListener('load', () => {
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('copatracker-')).map((key) => caches.delete(key))))
      .catch((error) => {
        console.log('Cache cleanup failed:', error)
      })
  })
}
