import { Calendar, Award, Clock } from 'lucide-react'
import type { PortalActivity, PortalStats } from '../api/portalApi'

interface ActivitiesViewProps {
  stats: PortalStats
  activities: PortalActivity[]
  applicationType?: string | null
  applicationStatus?: string | null
  applicationStartDate?: string | null
  applications?: { type: string; status: string; startDate?: string | null }[]
}

function appStatusBadge(status: string) {
  switch (status) {
    case 'approved':
      return { label: 'Approved', cls: 'bg-[#e7f5ec] text-[#14533d] border-[#bfe3cb]' }
    case 'under_review':
      return { label: 'Under Review', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
    case 'rejected':
      return { label: 'Declined', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
    default:
      return { label: 'Pending Review', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
  }
}

export function ActivitiesView({ stats, activities, applicationType, applicationStatus, applicationStartDate, applications = [] }: ActivitiesViewProps) {
  const appsList = applications.length
    ? applications
    : applicationStatus
      ? [{ type: applicationType || 'Participation', status: applicationStatus, startDate: applicationStartDate }]
      : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#143d2e]">My Activities</h2>
        <p className="text-xs text-[#526058] mt-1">
          Review your volunteer hours, attended health drives, and certificates.
        </p>
      </div>

      {appsList.length > 0 && (
        <section className="bg-white rounded-2xl p-5 border border-[#edf3ee] shadow-xs">
          <h3 className="font-semibold text-[#143d2e] mb-3">Application decisions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {appsList.map((application, index) => {
              const date = application.startDate ? new Date(`${application.startDate}T00:00:00`) : null
              const active = !!date && date.getTime() <= new Date().setHours(0, 0, 0, 0)
              const badge = appStatusBadge(application.status)
              return (
                <div key={`${application.type}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#edf3ee] bg-[#f8fbf9] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{application.type}</p>
                    {application.status === 'approved' && date && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {active ? 'Active since' : 'Starts on'} {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-bold ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Summary Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#edf3ee] shadow-xs flex items-center gap-3">
          <Clock className="w-8 h-8 text-[#14533d] p-1.5 bg-[#edf7f0] rounded-xl" />
          <div>
            <span className="block text-xl font-bold text-slate-900">{stats.volunteerHours} {stats.volunteerHours === 1 ? 'Hour' : 'Hours'}</span>
            <span className="text-[11px] text-slate-500 font-medium">Logged &amp; Verified</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#edf3ee] shadow-xs flex items-center gap-3">
          <Calendar className="w-8 h-8 text-[#14533d] p-1.5 bg-[#edf7f0] rounded-xl" />
          <div>
            <span className="block text-xl font-bold text-slate-900">{stats.eventsJoined} {stats.eventsJoined === 1 ? 'Drive' : 'Drives'}</span>
            <span className="text-[11px] text-slate-500 font-medium">Confirmed Registrations</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#edf3ee] shadow-xs flex items-center gap-3">
          <Award className="w-8 h-8 text-[#14533d] p-1.5 bg-[#edf7f0] rounded-xl" />
          <div>
            <span className="block text-xl font-bold text-slate-900">{stats.certificatesEarned} {stats.certificatesEarned === 1 ? 'Certificate' : 'Certificates'}</span>
            <span className="text-[11px] text-slate-500 font-medium">Official Recognition</span>
          </div>
        </div>
      </div>

      {/* Certificates Section */}
      <section className="bg-white rounded-2xl p-5 border border-[#edf3ee] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Award className="w-8 h-8 text-amber-600 p-1.5 bg-amber-50 rounded-xl shrink-0" />
          <div>
            <h3 className="font-heading font-bold text-sm text-slate-900">Certificates &amp; Recognition</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {stats.certificatesEarned > 0
                ? `${stats.certificatesEarned} verified SCNSWF ${stats.certificatesEarned === 1 ? 'certificate has' : 'certificates have'} been issued to your account.`
                : 'No certificates issued yet. Complete at least 15 verified field hours or assist in 2 medical check-up drives to become eligible.'}
            </p>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <div className="bg-white rounded-3xl p-6 border border-[#edf3ee] shadow-xs">
        <h3 className="font-heading font-bold text-base text-slate-900 mb-6 flex items-center gap-2">
          <span>Activity History</span>
        </h3>

        {activities.length === 0 ? (
          <p className="text-xs text-slate-500">No activity recorded yet. Join a camp or submit an application to start your timeline.</p>
        ) : (
          <div className="relative border-l-2 border-[#edf3ee] ml-3 space-y-6">
            {activities.map((act) => (
              <div key={act.id} className="relative pl-6">
                <span className="absolute -left-2 top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#1e825a]" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p className="text-sm font-semibold text-slate-800">{act.text}</p>
                  <span className="text-xs text-slate-500">{act.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
