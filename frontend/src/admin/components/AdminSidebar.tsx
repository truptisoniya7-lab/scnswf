import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Inbox,
  IndianRupee,
  Layers,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { usePermissions } from '../hooks/usePermissions';
import { passwordlessAuthApi } from '../../lib/api/auth';

interface AdminSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  pendingCount?: number;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  badge?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  pendingCount = 0,
}) => {
  const { isSuperadmin, user } = usePermissions();

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Overview',
      items: [{ label: 'Dashboard', path: '/admin', icon: LayoutDashboard, exact: true }],
    },
    {
      title: 'Manage',
      items: [
        { label: 'Users', path: '/admin/users', icon: Users },
        { label: 'Applications', path: '/admin/applications', icon: FileText, badge: pendingCount },
        ...((isSuperadmin || user?.systemRole === 'staff' || user?.role === 'admin' || user?.role === 'applications_reviewer') ? [{ label: 'Partnership Requests', path: '/admin/partnership-requests', icon: HeartHandshake }] : []),
        { label: 'Contact Messages', path: '/admin/contact-messages', icon: Inbox },
        { label: 'Donations', path: '/admin/donations', icon: IndianRupee },
        { label: 'Content', path: '/admin/content', icon: Layers },
      ],
    },
    ...(isSuperadmin
      ? [
          {
            title: 'System',
            items: [
              { label: 'Audit Logs', path: '/admin/audit', icon: Shield },
              { label: 'Settings', path: '/admin/settings', icon: Settings },
            ],
          },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await passwordlessAuthApi.logout();
    window.location.href = '/login';
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 flex flex-col border-r border-[#263D38] bg-[#0B1D1F] transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Logo / Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-[#263D38]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D8C3A5] text-[#091719] font-bold">
              <HeartHandshake className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate">
                <span
                  className="font-bold text-sm tracking-wide text-[#CFCAC0]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  SCNSWF Admin
                </span>
                <span className="text-[10px] text-[#8EA39D] font-medium uppercase tracking-[0.12em]">
                  Management Console
                </span>
              </div>
            )}
          </div>

          {/* Desktop collapse toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar collapse"
            className="hidden md:flex h-7 w-7 items-center justify-center rounded-md border border-[#263D38] bg-[#122526] text-[#8EA39D] hover:text-[#CFCAC0] hover:border-[#D8C3A5]/50 hover:bg-[#1B3633] transition-colors cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group, groupIdx) => (
            <div
              key={group.title}
              className={`space-y-1 ${groupIdx > 0 ? 'pt-3 border-t border-[#263D38]' : ''}`}
            >
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BDA98C]">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `group relative flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#D8C3A5]/14 text-[#E9DDCA] border border-[#D8C3A5]/35 font-semibold'
                        : 'text-[#8EA39D] hover:text-[#CFCAC0] hover:bg-[#1B3633] border border-transparent'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`
                  }
                  title={isCollapsed ? item.label : undefined}
                >
                  {({ isActive }) => (
                    <>
                      <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : ''}`}>
                        <item.icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isActive ? 'text-[#D8C3A5]' : 'text-[#8EA39D] group-hover:text-[#E9DDCA]'
                          }`}
                        />
                        {!isCollapsed && <span>{item.label}</span>}
                      </div>

                      {item.badge !== undefined && item.badge > 0 && (
                        isCollapsed ? (
                          <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[#E9DDCA]" />
                        ) : (
                          <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#E9DDCA]/18 border border-[#E9DDCA]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#E9DDCA]">
                            {item.badge}
                          </span>
                        )
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </div>

        {/* Bottom utility links */}
        <div className="p-3 border-t border-[#263D38] space-y-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#8EA39D] hover:text-[#E9DDCA] hover:bg-[#1B3633] transition-colors ${
              isCollapsed ? 'justify-center px-0' : ''
            }`}
            title={isCollapsed ? 'View Public Website' : undefined}
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Public Website</span>}
          </a>

          {/* User info & Logout */}
          <div
            className={`flex items-center gap-3 p-2 rounded-lg bg-[#122526] border border-[#263D38] ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D8C3A5]/18 text-[#E9DDCA] font-bold text-xs border border-[#D8C3A5]/40">
              {user?.name ? user.name[0].toUpperCase() : 'A'}
            </div>
            {!isCollapsed && (
              <div className="flex-1 truncate">
                <div className="text-xs font-medium text-[#CFCAC0] truncate">
                  {user?.name || user?.email}
                </div>
                <div className="text-[10px] text-[#8EA39D] capitalize">
                  {user?.systemRole || user?.role || 'Staff'}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="text-[#8EA39D] hover:text-[#D97870] transition-colors p-1 cursor-pointer"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
