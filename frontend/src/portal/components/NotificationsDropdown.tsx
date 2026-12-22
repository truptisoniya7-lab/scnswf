import { useState, useRef, useEffect, useMemo } from 'react'
import { Bell, CheckCheck, Calendar, Award, CheckCircle2 } from 'lucide-react'
import type { PortalActivity, PortalEvent, PortalStats, PortalUser } from '../api/portalApi'

interface NotificationItem {
  id: string
  title: string
  time: string
  type: 'event' | 'award' | 'general'
  tab?: string
}

interface NotificationsDropdownProps {
  user?: PortalUser
  stats?: PortalStats
  upcomingEvents?: PortalEvent[]
  recentActivities?: PortalActivity[]
  joinedEventIds?: string[]
  pendingEventIds?: string[]
  onNavigateTab?: (tab: string) => void
}

function formatDateLabel(value?: string) {
  if (!value) return 'Recently'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function NotificationsDropdown({
  user,
  stats,
  upcomingEvents = [],
  recentActivities = [],
  joinedEventIds = [],
  pendingEventIds = [],
  onNavigateTab,
}: NotificationsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const storageKey = `portal_read_notifications_${user?.id || 'member'}`
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })

  const dropdownRef = useRef<HTMLDivElement>(null)

  const items = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = []
    const latestApp = user?.applications?.[0] || (user?.applicationStatus
      ? { type: user.applicationType || 'Member', status: user.applicationStatus, startDate: user.applicationStartDate }
      : null)

    if (latestApp?.status) {
      const statusText = latestApp.status === 'approved'
        ? `Your ${latestApp.type} application is approved${latestApp.startDate ? ` (Active since ${formatDateLabel(latestApp.startDate)})` : ''}.`
        : latestApp.status === 'rejected'
          ? `Your ${latestApp.type} application was not approved.`
          : `Your ${latestApp.type} application is ${latestApp.status.replace('_', ' ')}.`
      list.push({
        id: `app-${latestApp.type}-${latestApp.status}`,
        title: statusText,
        time: latestApp.startDate ? formatDateLabel(latestApp.startDate) : 'Status update',
        type: 'award',
        tab: 'activities',
      })
    }

    if ((stats?.volunteerHours || 0) > 0) {
      list.push({
        id: `hours-${stats?.volunteerHours}`,
        title: `${stats?.volunteerHours} verified volunteer hours recorded on your account.`,
        time: 'Verified',
        type: 'award',
        tab: 'activities',
      })
    }

    if (pendingEventIds.length > 0) {
      list.push({
        id: `pending-events-${pendingEventIds.join('-')}`,
        title: `${pendingEventIds.length} event registration${pendingEventIds.length === 1 ? ' is' : 's are'} awaiting staff approval.`,
        time: 'Pending review',
        type: 'event',
        tab: 'events',
      })
    }

    const latestEvent = upcomingEvents[0]
    if (latestEvent) {
      const alreadyJoined = joinedEventIds.includes(latestEvent.id)
      list.push({
        id: `evt-${latestEvent.id}-${alreadyJoined ? 'joined' : 'open'}`,
        title: alreadyJoined
          ? `Registered for ${latestEvent.title}`
          : `${latestEvent.title} · ${latestEvent.location}`,
        time: formatDateLabel(latestEvent.start_datetime),
        type: 'event',
        tab: 'events',
      })
    }

    const latestActivity = recentActivities[0]
    if (latestActivity && list.length < 4) {
      list.push({
        id: `act-${latestActivity.id}`,
        title: latestActivity.text,
        time: latestActivity.timestamp,
        type: 'general',
        tab: 'activities',
      })
    }

    list.push({
      id: `welcome-${user?.id || 'member'}`,
      title: 'Welcome to the Suresh Chandra Nayak Social Welfare Foundation portal.',
      time: user?.createdAt ? `Joined ${formatDateLabel(user.createdAt)}` : 'SCNSWF Member',
      type: 'general',
    })

    return list
  }, [user, stats, upcomingEvents, recentActivities, joinedEventIds, pendingEventIds])

  const unreadCount = items.filter((n) => !readIds.includes(n.id)).length

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const markRead = (ids: string[]) => {
    setReadIds((prev) => {
      const next = [...new Set([...prev, ...ids])]
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="relative p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white animate-pulse" />
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Notifications"
          className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50 animate-fadeIn"
        >
          <div className="flex items-center justify-between px-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-sm text-slate-800">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#edf7f0] text-[#14533d]">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markRead(items.map((n) => n.id))}
                className="text-xs text-[#14533d] hover:underline flex items-center gap-1 font-medium cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {items.map((item) => {
              const isRead = readIds.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markRead([item.id])
                    setIsOpen(false)
                    if (item.tab && onNavigateTab) onNavigateTab(item.tab)
                  }}
                  className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors hover:bg-slate-50 cursor-pointer ${
                    !isRead ? 'bg-[#f4fbf6]' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-[#edf7f0] text-[#14533d] flex items-center justify-center shrink-0 mt-0.5">
                    {item.type === 'event' ? (
                      <Calendar className="w-4 h-4" />
                    ) : item.type === 'award' ? (
                      <Award className="w-4 h-4" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-800 font-medium leading-snug">{item.title}</p>
                    <span className="text-[10px] text-slate-500 mt-1 block">{item.time}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
