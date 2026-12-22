import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, Calendar, CheckCircle2, Clock, HeartHandshake, HeartPulse, MapPin, Plus, Star, Users } from 'lucide-react'
import type { PortalUser, PortalStats, PortalEvent, PortalActivity } from '../api/portalApi'
import { getProfileRole } from '../profileRole'

interface DashboardViewProps {
  user: PortalUser
  stats: PortalStats
  upcomingEvents: PortalEvent[]
  recentActivities: PortalActivity[]
  joinedEventIds: string[]
  pendingEventIds?: string[]
  onSelectEvent: (event: PortalEvent) => void
  onNavigateTab: (tab: string) => void
}

function eventDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date to be announced' : date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })
}

function activityStyle(text: string) {
  if (/certificate|awarded/i.test(text)) return { icon: Star, label: 'Achievement', tone: 'gold' }
  if (/hours|volunteer/i.test(text)) return { icon: Clock, label: 'Volunteering', tone: 'green' }
  if (/joined|camp/i.test(text)) return { icon: CheckCircle2, label: 'Participation', tone: 'orange' }
  return { icon: CheckCircle2, label: 'Account', tone: 'sage' }
}

function statusBadgeClass(status: string) {
  switch (status) {
    case 'approved':
      return 'bg-[#e7f5ec] text-[#14533d] border-[#bfe3cb]'
    case 'under_review':
      return 'bg-amber-50 text-amber-800 border-amber-200'
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

function statusLabel(status: string) {
  if (status === 'rejected') return 'Declined'
  if (status === 'under_review') return 'Under Review'
  if (status === 'pending') return 'Pending Review'
  return status.replace('_', ' ')
}

export function DashboardView({ user, stats, upcomingEvents, recentActivities, joinedEventIds, pendingEventIds = [], onSelectEvent, onNavigateTab }: DashboardViewProps) {
  const role = getProfileRole(user)
  const [now] = useState(() => Date.now())
  const futureEvents = upcomingEvents.filter((e) => new Date(e.end_datetime || e.start_datetime).getTime() >= now)
  const hasFutureEvents = futureEvents.length > 0
  const event = futureEvents[0] || upcomingEvents[0]
  const isPastEvent = event ? new Date(event.end_datetime || event.start_datetime).getTime() < now : false
  const isJoined = event ? joinedEventIds.includes(event.id) : false
  const isPending = event ? pendingEventIds.includes(event.id) : false
  const hoursGoal = Math.max(50, Math.ceil(stats.volunteerHours / 50) * 50)
  const hoursPercent = Math.min(100, Math.max(0, stats.volunteerHours / hoursGoal * 100))
  const applicationsList = user.applications?.length
    ? user.applications
    : user.applicationStatus
      ? [{ type: user.applicationType || 'Participation', status: user.applicationStatus, startDate: user.applicationStartDate }]
      : []

  return (
    <div className="profile-overview">
      <div className="profile-overview-top">
        <section className="profile-welcome" aria-labelledby="profile-welcome-title">
          <img className="profile-welcome-photo" src="/images/gallery/urban-clinic.jpg" alt="Community healthcare at an SCNSWF clinic" />
          <div className="profile-welcome-content">
            <span className="profile-eyebrow">A LITTLE TIME. A LASTING DIFFERENCE.</span>
            <h1 id="profile-welcome-title">Welcome back,<br />{user.name || 'SCNSWF Member'}! <span aria-hidden="true">&#128075;</span></h1>
            <p>{role.description}</p>
            <div className="profile-next-event"><Calendar size={15} /><span>{event ? `${isPastEvent ? 'Latest camp' : 'Next event'}: ${eventDate(event.start_datetime)} | ${event.location}` : 'Your next opportunity to make a difference awaits.'}</span></div>
            <div className="profile-button-row">
              <button className="profile-button profile-button-orange" onClick={() => onNavigateTab('programs')}>Explore Programs <ArrowRight size={16} /></button>
              <button className="profile-button profile-button-glass" onClick={() => event ? onSelectEvent(event) : onNavigateTab('events')}><Plus size={16} />{event ? 'View Camp' : 'Find Events'}</button>
            </div>
          </div>
        </section>

        <section className="profile-metrics" aria-label="Your community contribution">
          <article className="profile-card profile-metric">
            <Calendar className="profile-metric-icon" />
            <strong>{stats.eventsJoined}</strong><h2>Events Joined</h2>
            <div className="profile-metric-footer"><Calendar size={14} />{upcomingEvents.length} {hasFutureEvents ? 'upcoming' : 'listed'} {upcomingEvents.length === 1 ? 'event' : 'events'}<button aria-label="Browse events and camps" onClick={() => onNavigateTab('events')}><ArrowRight size={17} /></button></div>
          </article>
          <article className="profile-card profile-metric">
            <svg className="profile-hours-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="17" fill="none" stroke="#eeece5" strokeWidth="6" /><circle cx="22" cy="22" r="17" fill="none" stroke="#ce7a16" strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={`${hoursPercent} 100`} transform="rotate(-90 22 22)" /></svg>
            <strong>{stats.volunteerHours} <small>hrs</small></strong><h2>Volunteer Hours</h2>
            <progress className="profile-hours-progress" value={stats.volunteerHours} max={hoursGoal} aria-label="Volunteer hours milestone" />
            <div className="profile-hours-caption"><span>Your next milestone</span><span>{stats.volunteerHours}/{hoursGoal} hrs</span></div>
          </article>
          <article className="profile-card profile-metric">
            <HeartPulse className="profile-metric-icon profile-orange" /><strong>{stats.campsSupported}</strong><h2>Health Camps Supported</h2>
            <div className="profile-metric-footer">SCNSWF community drives</div>
          </article>
          <article className="profile-card profile-metric">
            <Award className="profile-metric-icon profile-gold" /><strong>{stats.certificatesEarned}</strong><h2>{stats.certificatesEarned === 1 ? 'Certificate Earned' : 'Certificates Earned'}</h2>
            <div className="profile-metric-footer"><button className="profile-text-link profile-orange" onClick={() => onNavigateTab('activities')}>View achievements <ArrowRight size={14} /></button></div>
          </article>
        </section>
      </div>

      {applicationsList.length > 0 && (
        <section className="profile-card profile-applications-card" aria-label="Volunteer and Internship Applications">
          <div className="profile-section-heading mb-3!">
            <h2>Volunteer &amp; Internship Applications</h2>
            <button type="button" onClick={() => onNavigateTab('activities')}>View All <ArrowRight size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {applicationsList.map((application, index) => {
              const start = application.startDate ? new Date(`${application.startDate}T00:00:00`) : null
              const active = !!start && start.getTime() <= new Date().setHours(0, 0, 0, 0)
              return (
                <div key={`${application.type}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eee8de] bg-[#faf9f5] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#143d2e]">{application.type}</p>
                    {application.status === 'approved' && start && (
                      <p className="mt-0.5 text-xs text-[#526058]">
                        {active ? 'Active since' : 'Starts on'} {start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-bold capitalize ${statusBadgeClass(application.status)}`}>
                    {statusLabel(application.status)}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <div className="profile-details-grid">
        <section className="profile-card profile-event-card">
          <div className="profile-section-heading"><h2>{hasFutureEvents ? 'Upcoming Events' : 'Events & Health Camps'}</h2><button onClick={() => onNavigateTab('events')}>View All <ArrowRight size={16} /></button></div>
          {event ? <div className="profile-event-layout">
            <div className="profile-event-copy">
              <h3>{event.title}</h3>
              <div className="profile-tags">
                <span className="profile-tag green">Community Event</span>
                {isPastEvent ? <span className="profile-tag sage">Completed</span> : <span className="profile-tag gold">Get Involved</span>}
              </div>
              <p><Calendar size={15} /><span>{eventDate(event.start_datetime)}{!Number.isNaN(new Date(event.start_datetime).getTime()) && ` | ${new Date(event.start_datetime).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`}</span></p>
              <p><MapPin size={15} /><span>{event.location || 'Location to be announced'}</span></p>
              <p><Users size={15} /><span>SCNSWF Community</span></p>
            </div>
            <div className="profile-event-preview">
              <img src={event.cover_image_url || '/images/gallery/urban-clinic.jpg'} alt={event.title} onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/gallery/urban-clinic.jpg' }} />
              <div className="profile-button-row"><button className="profile-button profile-button-outline" onClick={() => onSelectEvent(event)}>View Details</button><button className="profile-button profile-button-green" onClick={() => onSelectEvent(event)}>{isJoined ? 'Attending' : isPending ? 'Awaiting Approval' : 'Join Camp'}</button></div>
            </div>
          </div> : <div className="profile-empty"><Calendar size={30} /><h3>More opportunities are on the way</h3><p>New events and camps will appear here when announced.</p><button className="profile-text-link" onClick={() => onNavigateTab('programs')}>Explore our programs <ArrowRight size={16} /></button></div>}
        </section>

        <section className="profile-card profile-activity-card">
          <div className="profile-section-heading"><h2>Recent Activities</h2><button onClick={() => onNavigateTab('activities')}>View All <ArrowRight size={16} /></button></div>
          {recentActivities.length ? <ol className="profile-timeline">{recentActivities.slice(0, 4).map(activity => {
            const { icon: Icon, label, tone } = activityStyle(activity.text)
            return <li key={activity.id}><span className={`profile-timeline-icon ${tone}`}><Icon size={16} /></span><div><p>{activity.text}</p><time>{activity.timestamp}</time></div><span className={`profile-tag ${tone}`}>{label}</span></li>
          })}</ol> : <div className="profile-empty"><HeartHandshake size={30} /><h3>Your story starts here</h3><p>Join an event to start building your community impact.</p></div>}
        </section>
      </div>

      <section className="profile-impact-banner">
        <div className="profile-impact-icon"><HeartHandshake size={30} strokeWidth={1.3} /></div>
        <div className="profile-impact-copy"><h2>Thank you for being an essential part of SCNSWF!</h2><p>Your contribution helps build a healthier, brighter Odisha.</p></div>
        <div className="profile-button-row"><Link to={role.href} className="profile-button profile-button-orange">{role.action === 'Explore More' ? 'Explore More Opportunities' : role.action} <ArrowRight size={16} /></Link><Link to="/impact" className="profile-button profile-button-glass">Our Impact</Link></div>
      </section>
    </div>
  )
}
