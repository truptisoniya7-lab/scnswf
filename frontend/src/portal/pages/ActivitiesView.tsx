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

export function ActivitiesView({ stats, activities, applicationType, applicationStatus, applicationStartDate, applications = [] }: ActivitiesViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#143d2e]">My Activities</h2>
        <p className="text-xs text-[#526058] mt-1">
          Review your volunteer hours, attended health drives, and certificates.
        </p>
      </div>

      {(applications.length > 0 || applicationStatus) && <section className="bg-white rounded-2xl p-5 border border-[#edf3ee] shadow-xs">
        <h3 className="font-semibold text-[#143d2e]">Application decisions</h3>
        {(applications.length ? applications : [{ type: applicationType || 'Participation', status: applicationStatus || '', startDate: applicationStartDate }]).map((application, index) => {
          const date = application.startDate ? new Date(`${application.startDate}T00:00:00`) : null
          const active = !!date && date.getTime() <= new Date().setHours(0, 0, 0, 0)
          return <div key={`${application.type}-${index}`} className="mt-3 border-t border-[#edf3ee] pt-3 first:border-0 first:pt-0"><p className="text-sm font-medium text-slate-800">{application.type}</p><p className="mt-1 text-sm capitalize text-slate-700">{application.status.replace('_', ' ')}</p>{application.status === 'approved' && date && <p className="text-xs text-slate-500 mt-1">{active ? 'Active since' : 'Starts on'} {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}</div>
        })}
      </section>}

      {/* Summary Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#edf3ee] shadow-xs flex items-center gap-3">
          <Clock className="w-8 h-8 text-[#14533d] p-1.5 bg-[#edf7f0] rounded-xl" />
          <div>
            <span className="block text-xl font-bold text-slate-900">{stats.volunteerHours} Hours</span>
            <span className="text-[11px] text-slate-500 font-medium">Logged & Verified</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#edf3ee] shadow-xs flex items-center gap-3">
          <Calendar className="w-8 h-8 text-[#14533d] p-1.5 bg-[#edf7f0] rounded-xl" />
          <div>
            <span className="block text-xl font-bold text-slate-900">{stats.eventsJoined} Drives</span>
            <span className="text-[11px] text-slate-500 font-medium">Confirmed Registrations</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#edf3ee] shadow-xs flex items-center gap-3">
          <Award className="w-8 h-8 text-[#14533d] p-1.5 bg-[#edf7f0] rounded-xl" />
          <div>
            <span className="block text-xl font-bold text-slate-900">{stats.certificatesEarned} Certificate</span>
            <span className="text-[11px] text-slate-500 font-medium">Official Recognition</span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-white rounded-3xl p-6 border border-[#edf3ee] shadow-xs">
        <h3 className="font-heading font-bold text-base text-slate-900 mb-6 flex items-center gap-2">
          <span>Activity History</span>
        </h3>

        <div className="relative border-l-2 border-[#edf3ee] ml-3 space-y-6">
          {activities.map((act) => (
            <div key={act.id} className="relative pl-6">
              <span className="absolute -left-2 top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#1e825a]" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <p className="text-sm font-semibold text-slate-800">{act.text}</p>
                <span className="text-xs text-slate-400">{act.timestamp}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
