import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import RoutePrefetch from '../components/RoutePrefetch'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

function getFallbackRoute(pathname: string): string {
  if (pathname.startsWith('/programs/')) return '/programs'
  if (pathname.startsWith('/stories/')) return '/stories'
  if (
    pathname.startsWith('/get-involved/') ||
    pathname === '/volunteer' ||
    pathname === '/internship' ||
    pathname === '/partnerships' ||
    pathname === '/partner' ||
    pathname === '/donate'
  ) {
    return '/get-involved'
  }
  return '/'
}

export default function PublicLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const isHome = location.pathname === '/'

  const handleBack = () => {
    const historyState = window.history.state as { idx?: number } | null
    if (typeof historyState?.idx === 'number' ? historyState.idx > 0 : window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(getFallbackRoute(location.pathname))
    }
  }

  return (
    <div className="flex flex-col min-h-screen overflow-x-clip">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Navbar />
      <RoutePrefetch />
      {!isHome && (
        <div className="bg-[#f4f8f6] border-b border-[#e3eae4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-2 rounded-lg text-xs sm:text-sm font-semibold text-[#105e49] hover:text-[#082e23] hover:bg-white transition-all cursor-pointer min-h-[36px]"
              aria-label="Go back to previous page"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back</span>
            </button>
          </div>
        </div>
      )}
      <main id="main-content" className="flex-1">
        <Suspense fallback={<div role="status" aria-live="polite" className="container-custom min-h-[60vh] pt-28 pb-12"><p className="text-slate-600">Loading page…</p><div aria-hidden="true" className="mt-6 h-48 rounded-2xl bg-slate-100 animate-pulse motion-reduce:animate-none" /></div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
