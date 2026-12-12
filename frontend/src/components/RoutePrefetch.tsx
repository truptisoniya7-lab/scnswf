import { useEffect } from 'react'

const pages: Record<string, () => Promise<unknown>> = {
  '/': () => import('../pages/Home'),
  '/about': () => import('../pages/About'),
  '/programs': () => import('../pages/Programs'),
  '/impact': () => import('../pages/Impact'),
  '/gallery': () => import('../pages/Gallery'),
  '/contact': () => import('../pages/Contact'),
  '/get-involved': () => import('../pages/GetInvolved'),
  '/get-involved/volunteer': () => import('../pages/Volunteer'),
  '/get-involved/internship': () => import('../pages/Internship'),
  '/get-involved/partner': () => import('../pages/Partnerships'),
  '/donate': () => import('../pages/Donate'),
  '/stories': () => import('../pages/Stories'),
}
const pending = new Map<string, Promise<unknown>>()
function preload(path: string) {
  const load = pages[path]
  if (!load || pending.has(path)) return
  const request = load().catch(() => { pending.delete(path) })
  pending.set(path, request)
}

/** Fetch page code on navigation intent; never fetch private data or submit forms. */
export default function RoutePrefetch() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return
    const onIntent = (event: Event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!link || link.hasAttribute('download')) return
      const url = new URL(link.getAttribute('href')!, location.href)
      if (url.origin === location.origin) preload(url.pathname.replace(/\/$/, '') || '/')
    }
    document.addEventListener('pointerover', onIntent, { passive: true })
    document.addEventListener('focusin', onIntent)
    document.addEventListener('touchstart', onIntent, { passive: true })
    // Warm the two small, frequently visited destinations after initial rendering.
    const warm = () => { preload('/get-involved'); preload('/contact') }
    const idle = 'requestIdleCallback' in window ? window.requestIdleCallback(warm) : undefined
    const timer = idle === undefined ? window.setTimeout(warm, 2000) : undefined
    return () => {
      document.removeEventListener('pointerover', onIntent)
      document.removeEventListener('focusin', onIntent)
      document.removeEventListener('touchstart', onIntent)
      if (idle !== undefined) window.cancelIdleCallback(idle)
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [])
  return null
}
