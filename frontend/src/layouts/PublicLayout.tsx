import { Outlet } from 'react-router-dom'
import { Suspense } from 'react'
import RoutePrefetch from '../components/RoutePrefetch'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

export default function PublicLayout() {
  return (
    <div className="flex flex-col min-h-screen overflow-x-clip">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Navbar />
      <RoutePrefetch />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<div role="status" aria-live="polite" className="container-custom min-h-[60vh] pt-28 pb-12"><p className="text-slate-600">Loading page…</p><div aria-hidden="true" className="mt-6 h-48 rounded-2xl bg-slate-100 animate-pulse motion-reduce:animate-none" /></div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
