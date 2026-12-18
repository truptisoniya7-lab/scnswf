import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  FileText,
  IndianRupee,
  Clock,
  ArrowRight,
  TrendingUp,
  HeartHandshake,
  Shield,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { StatCard } from '../../components/StatCard';
import { StatusPill } from '../../components/StatusPill';
import { AdminPageHeader, AdminErrorBanner } from '../../components/AdminUi';
import {
  adminApi,
  OverviewStats,
  RegistrationChartData,
  DonationChartItem,
  AdminDonation,
  AdminUser,
} from '../../api/adminApi';

const ROLE_COLORS = ['#D8C3A5', '#36BFA0', '#BDA98C', '#78B8A8'];

export default function DashboardPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [regData, setRegData] = useState<RegistrationChartData | null>(null);
  const [donationsData, setDonationsData] = useState<DonationChartItem[]>([]);
  const [recentDonations, setRecentDonations] = useState<AdminDonation[]>([]);
  const [recentUsers, setRecentUsers] = useState<AdminUser[]>([]);
  const [daysFilter, setDaysFilter] = useState<number>(30);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [overviewRes, regRes, donRes, latestDonRes, latestUsersRes] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getRegistrationsChart(daysFilter),
        adminApi.getDonationsChart(),
        adminApi.listDonations({ page: 1, pageSize: 5 }).catch(() => ({ data: [] })),
        adminApi.listUsers({ page: 1, pageSize: 5 }).catch(() => ({ data: [] })),
      ]);
      setStats(overviewRes);
      setRegData(regRes);
      setDonationsData(donRes || []);
      setRecentDonations(latestDonRes?.data || []);
      setRecentUsers(latestUsersRes?.data || []);
    } catch (err: any) {
      console.error('Failed to load admin dashboard:', err);
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Unable to connect to the backend database.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [daysFilter]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const volunteerCount =
    regData?.roles?.find((r) => r.name.toLowerCase().includes('volunteer'))?.value || 0;

  if (isLoading && !stats) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 rounded-lg bg-[#122526] border border-[#263D38] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-[#122526] border border-[#263D38] animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 rounded-xl bg-[#122526] border border-[#263D38] animate-pulse" />
          <div className="h-72 rounded-xl bg-[#122526] border border-[#263D38] animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <AdminErrorBanner
          message={`Failed to load dashboard metrics: ${error}`}
          onRetry={loadDashboard}
        />
      )}

      {/* Top Controls & Header */}
      <AdminPageHeader
        title="Platform Metrics"
        subtitle="Real-time analytics across SCNSWF foundation operations"
        actions={
          <>
            <Link
              to="/admin/donations"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8C3A5]/45 bg-[#122526] px-3 py-1.5 text-xs font-semibold text-[#E9DDCA] hover:bg-[#1B3633] hover:border-[#D8C3A5] transition-colors"
            >
              <IndianRupee className="h-3.5 w-3.5 text-[#D8C3A5]" />
              <span>Fundraising Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <div className="inline-flex rounded-lg border border-[#263D38] bg-[#122526] p-1 text-xs">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysFilter(d)}
                  className={`rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
                    daysFilter === d
                      ? 'bg-[#D8C3A5] text-[#091719] font-bold'
                      : 'text-[#8EA39D] hover:text-[#CFCAC0]'
                  }`}
                >
                  {d} Days
                </button>
              ))}
            </div>
          </>
        }
      />

      {/* 4 Primary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Users"
          value={stats?.totalUsers || 0}
          subtitle={`+${stats?.newUsersThisMonth || 0} joined this month`}
          icon={Users}
          accentColor="gold"
          trend={
            (stats?.newUsersThisMonth || 0) > 0
              ? { value: `${stats?.newUsersThisMonth} new`, isPositive: true }
              : undefined
          }
        />
        <StatCard
          title="Total Donations"
          value={`₹${(stats?.totalDonationsAmount || 0).toLocaleString('en-IN')}`}
          subtitle={`₹${(stats?.donationsThisMonthAmount || 0).toLocaleString('en-IN')} this month (${stats?.donationsThisMonthCount || 0} gifts)`}
          icon={IndianRupee}
          accentColor="gold"
        />
        <StatCard
          title="Total Volunteers"
          value={volunteerCount}
          subtitle="Active volunteer community members"
          icon={HeartHandshake}
          accentColor="emerald"
        />
        <StatCard
          title="Pending Applications"
          value={stats?.pendingApplications || 0}
          subtitle="Volunteer & internship reviews"
          icon={FileText}
          accentColor="amber"
        />
      </div>

      {/* Charts Section: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Registrations over time (Gold Area/Line chart) */}
        <div className="lg:col-span-2 rounded-xl border border-[#263D38] bg-[#142827] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#D8C3A5]">
              User Registrations Trend ({daysFilter} Days)
            </h3>
            <span className="text-[11px] text-[#8EA39D] flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-[#36BFA0]" /> Daily Growth
            </span>
          </div>

          <div className="h-64 w-full">
            {regData?.timeline && regData.timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={regData.timeline} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminRegGoldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#D8C3A5" stopOpacity={0.14} />
                      <stop offset="100%" stopColor="#D8C3A5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263D38" strokeOpacity={0.6} vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#BDA98C"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => val.slice(5)}
                  />
                  <YAxis stroke="#BDA98C" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#091719',
                      borderColor: '#263D38',
                      borderRadius: '8px',
                      color: '#CFCAC0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Registrations"
                    stroke="#E9DDCA"
                    strokeWidth={2}
                    fill="url(#adminRegGoldFill)"
                    dot={{ fill: '#D8C3A5', r: 3 }}
                    activeDot={{ r: 5, fill: '#E9DDCA', stroke: '#D8C3A5' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#BDA98C]">
                No registration records in this range
              </div>
            )}
          </div>
        </div>

        {/* Users by Role (Donut chart) */}
        <div className="rounded-xl border border-[#263D38] bg-[#142827] p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-[#D8C3A5] mb-4">
            User Composition
          </h3>

          <div className="h-48 w-full flex-1">
            {regData?.roles && regData.roles.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={regData.roles}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={66}
                    paddingAngle={3}
                    stroke="#142827"
                  >
                    {regData.roles.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={ROLE_COLORS[index % ROLE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#091719',
                      borderColor: '#263D38',
                      borderRadius: '8px',
                      color: '#CFCAC0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#BDA98C]">
                No user role distribution data
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-3 border-t border-[#263D38] text-[11px]">
            {regData?.roles.map((r, idx) => (
              <div key={r.name} className="flex flex-col items-center">
                <span className="flex items-center gap-1.5 text-[#8EA39D]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: ROLE_COLORS[idx % ROLE_COLORS.length] }}
                  />
                  {r.name}
                </span>
                <span
                  className="font-bold text-[#CFCAC0] mt-0.5 tabular-nums"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {r.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Donations per Month Bar Chart */}
      <div className="rounded-xl border border-[#263D38] bg-[#142827] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-[#D8C3A5]">
            Monthly Donations Received (INR)
          </h3>
          <Link
            to="/admin/donations"
            className="text-xs font-medium text-[#D8C3A5] hover:text-[#E9DDCA] flex items-center gap-1 transition-colors"
          >
            Full Fundraising Analytics <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="h-56 w-full">
          {donationsData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={donationsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#263D38" strokeOpacity={0.6} vertical={false} />
                <XAxis dataKey="month" stroke="#BDA98C" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#BDA98C"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  cursor={{ fill: '#1B3633' }}
                  contentStyle={{
                    backgroundColor: '#091719',
                    borderColor: '#263D38',
                    borderRadius: '8px',
                    color: '#CFCAC0',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Amount']}
                />
                <Bar dataKey="amount" fill="#D8C3A5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#BDA98C]">
              No donation metrics available
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Grid: Registrations, Donations, Applications, System Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#D8C3A5]">
              Recent Registrations
            </h3>
            <Link
              to="/admin/users"
              className="text-xs text-[#D8C3A5] hover:text-[#E9DDCA] font-medium flex items-center gap-1"
            >
              View users <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-[#263D38]">
            {recentUsers.length > 0 ? (
              recentUsers.map((u) => {
                const name = u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
                return (
                  <div key={u.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D8C3A5]/35 bg-[#172D2C] text-[11px] font-bold text-[#E9DDCA]">
                        {name[0].toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#CFCAC0] truncate">{name}</div>
                        <div className="text-[11px] text-[#8EA39D] truncate">{u.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full border border-[#263D38] bg-[#0B1D1F] px-2 py-0.5 text-[10px] capitalize text-[#E9DDCA]">
                        {u.registrationRole || u.role}
                      </span>
                      <span className="text-[10px] text-[#BDA98C]">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-xs text-[#BDA98C]">
                No recent user registrations
              </div>
            )}
          </div>
        </div>

        {/* Recent Donations */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#D8C3A5]">
              Recent Donations
            </h3>
            <Link
              to="/admin/donations"
              className="text-xs text-[#D8C3A5] hover:text-[#E9DDCA] font-medium flex items-center gap-1"
            >
              View ledger <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-[#263D38]">
            {recentDonations.length > 0 ? (
              recentDonations.map((d) => (
                <div key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#CFCAC0] truncate">
                      {d.is_anonymous && <Shield className="h-3 w-3 text-[#D8C3A5] shrink-0" />}
                      <span className="truncate">
                        {d.is_anonymous ? 'Anonymous Donor' : d.donor_name || 'Supporter'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8EA39D] truncate">
                      {d.category || 'General Welfare'} •{' '}
                      {new Date(d.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-bold text-[#E9DDCA] tabular-nums">
                      ₹{Number(d.amount).toLocaleString('en-IN')}
                    </span>
                    <StatusPill status={d.status} size="sm" />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-[#BDA98C]">
                No donation records yet
              </div>
            )}
          </div>
        </div>

        {/* Newest Pending Applications */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#D8C3A5]">
              New Pending Applications
            </h3>
            <Link
              to="/admin/applications"
              className="text-xs text-[#D8C3A5] hover:text-[#E9DDCA] font-medium flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-[#263D38]">
            {stats?.recentApplications && stats.recentApplications.length > 0 ? (
              stats.recentApplications.map((app: any) => (
                <div key={app.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#CFCAC0]">
                      {app.applicantName}
                    </div>
                    <div className="text-[11px] text-[#8EA39D]">
                      {app.email} • <span className="capitalize">{app.type}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={app.status} size="sm" />
                    <Link
                      to="/admin/applications"
                      className="text-[11px] text-[#D8C3A5] hover:text-[#E9DDCA] hover:underline font-medium"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-[#BDA98C]">
                No pending applications to review
              </div>
            )}
          </div>
        </div>

        {/* Recent Platform Activities */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#D8C3A5]">
              Recent Platform Activities
            </h3>
            <span className="text-xs text-[#8EA39D] flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#D8C3A5]" /> Audit Trail
            </span>
          </div>

          <div className="flex-1 divide-y divide-[#263D38]">
            {stats?.recentAudit && stats.recentAudit.length > 0 ? (
              stats.recentAudit.slice(0, 5).map((log: any) => (
                <div key={log.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-medium text-[#E9DDCA]">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-[#BDA98C]">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8EA39D] mt-0.5 truncate">
                    by {log.actor_email} • {log.entity_type} ({log.entity_id.slice(0, 8)}...)
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-[#BDA98C]">
                No audit entries recorded yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
