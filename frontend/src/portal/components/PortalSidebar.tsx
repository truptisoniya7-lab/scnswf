import {
  Home,
  Calendar,
  Tent,
  HeartPulse,
  Users,
  BookOpen,
  Settings,
  HelpCircle,
  LogOut,
  X,
} from 'lucide-react'

interface PortalSidebarProps {
  activeTab: string
  onSelectTab: (tab: string) => void
  onLogout: () => void
  isMobileOpen?: boolean
  onCloseMobile?: () => void
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'activities', label: 'My Activities', icon: Calendar },
  { id: 'events', label: 'Events & Camps', icon: Tent },
  { id: 'programs', label: 'Health Programs', icon: HeartPulse },
  { id: 'community', label: 'Community Impact', icon: Users },
  { id: 'resources', label: 'Resources & Kits', icon: BookOpen },
  { id: 'settings', label: 'Profile Settings', icon: Settings },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
]

export function PortalSidebar({
  activeTab,
  onSelectTab,
  onLogout,
  isMobileOpen = false,
  onCloseMobile,
}: PortalSidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 overflow-y-auto profile-sidebar w-64 bg-[#123629] text-white border-r border-[#314a2c] flex flex-col justify-between transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:h-dvh lg:shrink-0 lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Logo Section */}
        <div>
          <div className="flex items-center justify-between px-6 pt-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="profile-brand-mark"><img src="/images/scnswf-lotus-flower.png" alt="" /></div>
              <div>
                <h1 className="font-heading font-extrabold text-2xl tracking-wide text-white">
                  SCNSWF
                </h1>
                <p className="text-xs text-[#e0e8d7] font-medium tracking-tight">
                  HEALTHCARE FOR ALL
                </p>
                <p className="profile-brand-subtitle">COMMUNITY PORTAL</p>
              </div>
            </div>

            {/* Mobile close button */}
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Nav List */}
          <nav className="px-3 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  aria-current={isActive ? 'page' : undefined}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id)
                    if (onCloseMobile) onCloseMobile()
                  }}
                  className={`profile-nav-item ${item.id === 'settings' ? 'profile-nav-divider' : ''} w-full flex items-center gap-3.5 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer text-left ${
                    isActive
                      ? 'bg-[#b84410] text-white shadow-2xs font-bold'
                      : 'text-[#f1f4ed] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-[#e0e8d7]'}`} />
                  <span>{item.label}</span>{isActive && <span className="profile-nav-dot" aria-hidden="true" />}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom Section with Leaf Watermark & Logout */}
        <div className="relative p-4 overflow-hidden border-t border-white/15">
          {/* Subtle floral leaf watermark illustration */}
          <div className="absolute -bottom-8 -left-8 w-36 h-36 opacity-10 pointer-events-none text-white">
            <svg viewBox="0 0 100 100" fill="currentColor">
              <path d="M10,80 Q30,30 80,20 Q60,60 10,80 Z" />
              <path d="M30,90 Q50,50 90,40 Q70,80 30,90 Z" opacity="0.6" />
            </svg>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-white hover:bg-white/10 transition-all cursor-pointer relative z-10"
          >
            <LogOut className="w-4 h-4 text-[#e0e8d7]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  )
}
