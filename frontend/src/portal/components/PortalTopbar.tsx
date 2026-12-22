import { getProfileRole } from '../profileRole'
import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NotificationsDropdown } from './NotificationsDropdown'
import { ChevronDown, User, Globe, LogOut, Menu, ArrowLeft, Plus } from 'lucide-react'
import type { PortalUser, PortalStats, PortalEvent, PortalActivity } from '../api/portalApi'

interface PortalTopbarProps {
  activeTab: string
  user: PortalUser
  stats: PortalStats
  upcomingEvents: PortalEvent[]
  recentActivities: PortalActivity[]
  joinedEventIds: string[]
  pendingEventIds?: string[]
  onOpenMobileMenu: () => void
  onSelectTab: (tab: string) => void
  onLogout: () => void
}

export function PortalTopbar({
  user,
  activeTab,
  stats,
  upcomingEvents,
  recentActivities,
  joinedEventIds,
  pendingEventIds = [],
  onOpenMobileMenu,
  onSelectTab,
  onLogout,
}: PortalTopbarProps) {
  const navigate = useNavigate()
  const titles: Record<string, string> = { dashboard: 'Dashboard', activities: 'My Activities', events: 'Events & Camps', programs: 'Health Programs', community: 'Community Impact', resources: 'Resources & Kits', settings: 'Profile Settings', help: 'Help & Support' }
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const initial = user.name ? user.name.charAt(0).toUpperCase() : 'U'
  const displayRole = getProfileRole(user).label

  return (
    <header className="profile-topbar sticky top-0 z-30">
      {/* Left side: Mobile menu toggle + Back */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            const historyState = window.history.state as { idx?: number } | null
            if (typeof historyState?.idx === 'number' ? historyState.idx > 0 : window.history.length > 1) {
              navigate(-1)
            } else {
              navigate('/')
            }
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-[#124734] hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span className="sr-only">Back</span>
        </button>
        <h2 className="profile-page-title">{titles[activeTab] || 'My Profile'}</h2>
        <span className="profile-date">{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
      </div>
      {/* Right side: Notifications + User Profile */}
      <div className="flex items-center gap-2 ml-auto shrink-0">
        <button type="button" className="profile-button profile-button-orange profile-topbar-cta" onClick={() => onSelectTab('events')}><Plus size={16} />Join a Camp</button>
        {/* Notifications */}
        <NotificationsDropdown
          user={user}
          stats={stats}
          upcomingEvents={upcomingEvents}
          recentActivities={recentActivities}
          joinedEventIds={joinedEventIds}
          pendingEventIds={pendingEventIds}
          onNavigateTab={onSelectTab}
        />

        {/* User Profile Pill */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            aria-expanded={isProfileOpen}
            aria-label="Account menu"
            className="flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-full hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
          >
            {/* Avatar Circle with initial */}
            <div className="w-9 h-9 rounded-full bg-[#243c22] text-white flex items-center justify-center font-bold text-sm shadow-xs">
              {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover rounded-full" /> : initial}
            </div>

            <div className="text-left hidden sm:block">
              <span className="block text-sm font-bold text-slate-900 leading-tight">
                {user.name}
              </span>
              <span className="block text-xs text-slate-500 font-medium">
                {displayRole}
              </span>
            </div>

            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {/* Profile Dropdown */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-fadeIn">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false)
                    onSelectTab('settings')
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Profile Settings</span>
                </button>

                <Link
                  to="/"
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => setIsProfileOpen(false)}
                >
                  <Globe className="w-4 h-4 text-slate-400" />
                  <span>Visit Website</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false)
                    onLogout()
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
