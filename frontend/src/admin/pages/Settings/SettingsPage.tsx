import React, { useState, useEffect } from 'react';
import {
  Settings,
  Mail,
  Users,
  Plus,
  CheckCircle,
  Shield,
  Lock,
  Building2,
  X,
} from 'lucide-react';
import { adminApi, AdminUser } from '../../api/adminApi';
import { StatusPill } from '../../components/StatusPill';
import { AdminPageHeader, AdminErrorBanner, AdminToast } from '../../components/AdminUi';
import { usePermissions } from '../../hooks/usePermissions';

interface ConsolePreferences {
  dailyDigest: boolean;
  instantDonationAlert: boolean;
  applicationAlert: boolean;
  strictSessionTimeout: boolean;
}

const PREF_STORAGE_KEY = 'scnswf_admin_preferences';

export default function SettingsPage() {
  const { user, systemRole } = usePermissions();
  const [staff, setStaff] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Local console preferences
  const [prefs, setPrefs] = useState<ConsolePreferences>(() => {
    try {
      const saved = localStorage.getItem(PREF_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      dailyDigest: true,
      instantDonationAlert: true,
      applicationAlert: true,
      strictSessionTimeout: true,
    };
  });

  // Promote staff modal
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'staff' | 'superadmin'>('staff');
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      setError(null);
      const staffData = await adminApi.listStaff();
      setStaff(staffData || []);
    } catch (err: any) {
      console.error('Failed to load settings:', err);
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to fetch staff settings.'
      );
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const togglePref = (key: keyof ConsolePreferences) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    setToast('Preference saved locally.');
  };

  const handlePromoteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      const usersRes = await adminApi.listUsers({ q: inviteEmail.trim() });
      const targetUser = (usersRes.data || []).find(
        (u: any) => u.email.toLowerCase() === inviteEmail.trim().toLowerCase()
      );

      if (!targetUser) {
        setInviteMsg(
          `No existing account found with email "${inviteEmail}". They must register an account first.`
        );
        return;
      }

      await adminApi.changeSystemRole(targetUser.id, inviteRole);
      setInviteMsg(`Success! ${targetUser.email} has been granted ${inviteRole} privileges.`);
      setInviteEmail('');
      fetchSettings();
    } catch (err: any) {
      console.error('Failed to promote user:', err);
      setInviteMsg('Error assigning role. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="System & Organization Settings"
        subtitle="Superadmin configuration, staff access privileges, profile summary, and security policies"
        icon={<Settings className="h-4 w-4" />}
      />

      {error && (
        <AdminErrorBanner
          message={`Failed to load staff accounts: ${error}`}
          onRetry={fetchSettings}
        />
      )}

      {/* Staff Management & Role Permissions Section */}
      <div className="rounded-xl border border-[#263D38] bg-[#122526] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#E9DDCA] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#D8C3A5]" />
              Administrative Staff &amp; Permissions ({staff.length})
            </h3>
            <p className="text-xs text-[#8EA39D] mt-0.5">
              Authorized personnel with access to the SCNSWF management console
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsInviteOpen(true);
              setInviteMsg(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-3.5 py-2 text-xs font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Assign Staff Privileges
          </button>
        </div>

        {/* Staff Table */}
        <div className="rounded-lg border border-[#263D38] bg-[#091719] overflow-x-auto">
          <table className="w-full text-left text-xs text-[#CFCAC0]">
            <thead className="bg-[#0B1D1F] text-[#8EA39D] uppercase font-semibold border-b border-[#263D38] text-[10px] tracking-[0.1em]">
              <tr>
                <th className="px-4 py-3">Administrator</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">System Privilege</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263D38]">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-[#1B3633] transition-colors">
                  <td className="px-4 py-3 font-semibold text-[#CFCAC0]">
                    {member.name ||
                      `${member.firstName || ''} ${member.lastName || ''}`.trim() ||
                      'Admin User'}
                  </td>
                  <td className="px-4 py-3 text-[#8EA39D]">{member.email}</td>
                  <td className="px-4 py-3">
                    <StatusPill
                      status={
                        member.systemRole ||
                        (member.role === 'super_admin' ? 'superadmin' : 'staff')
                      }
                      size="sm"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={member.status || 'active'} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Organization, Profile, Notifications & Security Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Organization Identity */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-6 space-y-3.5 text-xs">
          <h3 className="text-sm font-bold text-[#E9DDCA] flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#D8C3A5]" />
            Organization Settings
          </h3>
          <div>
            <span className="text-[#BDA98C] uppercase text-[10px] tracking-wider block">
              Entity Name
            </span>
            <span className="text-[#CFCAC0] font-medium">
              Suresh Chandra Nayak Social Welfare Foundation
            </span>
          </div>
          <div>
            <span className="text-[#BDA98C] uppercase text-[10px] tracking-wider block">
              Headquarters
            </span>
            <span className="text-[#CFCAC0] font-medium">Bhubaneswar, Odisha, India</span>
          </div>
          <div>
            <span className="text-[#BDA98C] uppercase text-[10px] tracking-wider block">
              Registration Status
            </span>
            <span className="text-[#D8C3A5] font-semibold">
              Registered NGO (12A &amp; 80G Certified)
            </span>
          </div>
        </div>

        {/* Logged-in Administrator Profile */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-6 space-y-3.5 text-xs">
          <h3 className="text-sm font-bold text-[#E9DDCA] flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#D8C3A5]" />
            Administrator Profile
          </h3>
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D8C3A5] text-[#091719] font-bold text-sm">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
            </div>
            <div>
              <div className="text-sm font-semibold text-[#CFCAC0]">
                {user?.name || 'Administrator'}
              </div>
              <div className="text-[#8EA39D]">{user?.email || '—'}</div>
            </div>
          </div>
          <div className="pt-2 border-t border-[#263D38] flex items-center justify-between">
            <span className="text-[#8EA39D]">Active Access Level</span>
            <StatusPill status={systemRole || 'superadmin'} size="sm" />
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-6 space-y-3.5 text-xs">
          <h3 className="text-sm font-bold text-[#E9DDCA] flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#D8C3A5]" />
            Notification Preferences &amp; Triggers
          </h3>

          <div className="space-y-2.5">
            {(
              [
                {
                  key: 'instantDonationAlert',
                  label: 'Instant Donation Alerts',
                  desc: 'Highlight new verified gifts in the console topbar',
                },
                {
                  key: 'applicationAlert',
                  label: 'Pending Application Badges',
                  desc: 'Show live pending review counts in navigation',
                },
                {
                  key: 'dailyDigest',
                  label: 'Daily Fundraising Summary',
                  desc: 'Track daily donation milestones & 80G dispatch status',
                },
              ] as const
            ).map((item) => {
              const enabled = prefs[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#263D38] bg-[#091719] px-3.5 py-2.5"
                >
                  <div>
                    <div className="font-medium text-[#CFCAC0]">{item.label}</div>
                    <div className="text-[10px] text-[#BDA98C]">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => togglePref(item.key)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-[#D8C3A5] border-[#E9DDCA]'
                        : 'bg-[#172D2C] border-[#263D38]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                        enabled
                          ? 'translate-x-4 bg-[#091719]'
                          : 'translate-x-0.5 bg-[#8EA39D]'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Security Settings & System Configuration */}
        <div className="rounded-xl border border-[#263D38] bg-[#122526] p-6 space-y-3.5 text-xs">
          <h3 className="text-sm font-bold text-[#E9DDCA] flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#D8C3A5]" />
            Security &amp; System Configuration
          </h3>
          <ul className="space-y-2.5 text-[#8EA39D]">
            <li className="flex items-center justify-between rounded-lg border border-[#263D38] bg-[#091719] px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[#CFCAC0]">
                <CheckCircle className="h-3.5 w-3.5 text-[#D8C3A5]" />
                JWT Token Refresh &amp; RBAC Guard
              </span>
              <span className="text-[10px] font-semibold text-[#D8C3A5] uppercase">Active</span>
            </li>
            <li className="flex items-center justify-between rounded-lg border border-[#263D38] bg-[#091719] px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[#CFCAC0]">
                <CheckCircle className="h-3.5 w-3.5 text-[#D8C3A5]" />
                Immutable Audit Trail &amp; CSV Export Guard
              </span>
              <span className="text-[10px] font-semibold text-[#D8C3A5] uppercase">Active</span>
            </li>
            <li className="flex items-center justify-between rounded-lg border border-[#263D38] bg-[#091719] px-3.5 py-2.5">
              <div>
                <div className="font-medium text-[#CFCAC0]">Strict Idle Session Lock</div>
                <div className="text-[10px] text-[#BDA98C]">
                  Auto-redirect on expired administrative tokens
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.strictSessionTimeout}
                onClick={() => togglePref('strictSessionTimeout')}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  prefs.strictSessionTimeout
                    ? 'bg-[#D8C3A5] border-[#E9DDCA]'
                    : 'bg-[#172D2C] border-[#263D38]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                    prefs.strictSessionTimeout
                      ? 'translate-x-4 bg-[#091719]'
                      : 'translate-x-0.5 bg-[#8EA39D]'
                  }`}
                />
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Promote Staff Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-xl border border-[#263D38] bg-[#122526] shadow-2xl p-6 text-[#CFCAC0] text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#263D38] pb-3">
              <h3
                className="text-base font-bold text-[#E9DDCA]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Assign Administrative Role
              </h3>
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {inviteMsg && (
              <div
                className={`p-3 rounded-lg border text-xs ${
                  inviteMsg.startsWith('Success')
                    ? 'border-[#D8C3A5]/35 bg-[#D8C3A5]/12 text-[#D8C3A5]'
                    : 'border-[#E9DDCA]/35 bg-[#E9DDCA]/12 text-[#E9DDCA]'
                }`}
              >
                {inviteMsg}
              </div>
            )}

            <form onSubmit={handlePromoteStaff} className="space-y-3">
              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  User Account Email *
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="e.g. aditya@organization.org"
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#CFCAC0] font-medium mb-1">
                  System Role to Grant *
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full rounded-lg border border-[#263D38] bg-[#091719] p-2.5 text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
                >
                  <option value="staff">Staff (Manage users, donations, content)</option>
                  <option value="superadmin">Superadmin (Full platform control &amp; audit logs)</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-[#263D38]">
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#263D38] bg-[#0B1D1F] text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#D8C3A5] text-[#091719] font-bold hover:bg-[#E9DDCA] cursor-pointer"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminToast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
