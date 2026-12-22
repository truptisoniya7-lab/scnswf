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
  X,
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
  const collapsed = isCollapsed && !isMobileOpen;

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
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-[#263D38] bg-[#0B1D1F] transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64 max-w-[85vw]'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Logo / Header */}
        <div
          className={`flex border-b border-[#263D38] ${
            collapsed
              ? 'flex-col items-center justify-center gap-1.5 py-2.5 px-2'
              : 'h-16 items-center justify-between gap-2 px-4'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex shrink-0 items-center justify-center rounded-lg bg-[#D8C3A5] text-[#091719] font-bold ${
                collapsed ? 'h-8 w-8' : 'h-9 w-9'
              }`}
            >
              <HeartHandshake className={collapsed ? 'h-4 w-4' : 'h-5 w-5'} />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0 truncate">
                <span
                  className="font-bold text-sm tracking-wide text-[#CFCAC0] truncate"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  SCNSWF Admin
                </span>
                <span className="text-[10px] text-[#8EA39D] font-medium uppercase tracking-[0.12em] truncate">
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
            className={`hidden md:flex shrink-0 items-center justify-center rounded-md border border-[#263D38] bg-[#122526] text-[#8EA39D] hover:text-[#CFCAC0] hover:border-[#D8C3A5]/50 hover:bg-[#1B3633] transition-colors cursor-pointer ${
              collapsed ? 'h-6 w-8' : 'h-7 w-7'
            }`}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          {/* Mobile drawer close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#263D38] bg-[#122526] text-[#8EA39D] hover:text-[#CFCAC0] hover:bg-[#1B3633] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group, groupIdx) => (
            <div
              key={group.title}
              className={`space-y-1 ${groupIdx > 0 ? 'pt-3 border-t border-[#263D38]' : ''}`}
            >
              {!collapsed && (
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
                    `group relative flex items-center py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#D8C3A5]/14 text-[#E9DDCA] border border-[#D8C3A5]/35 font-semibold'
                        : 'text-[#8EA39D] hover:text-[#CFCAC0] hover:bg-[#1B3633] border border-transparent'
                    } ${collapsed ? 'justify-center px-2' : 'justify-between gap-3 px-3'}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  {({ isActive }) => (
                    <>
                      <div className={`flex items-center min-w-0 ${collapsed ? 'justify-center' : 'gap-3'}`}>
                        <item.icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isActive ? 'text-[#D8C3A5]' : 'text-[#8EA39D] group-hover:text-[#E9DDCA]'
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </div>

                      {item.badge !== undefined && item.badge > 0 && (
                        collapsed ? (
                          <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[#E9DDCA]" />
                        ) : (
                          <span className="inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#E9DDCA]/18 border border-[#E9DDCA]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#E9DDCA]">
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
            className={`flex items-center py-2 rounded-lg text-xs text-[#8EA39D] hover:text-[#E9DDCA] hover:bg-[#1B3633] transition-colors ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3'
            }`}
            title={collapsed ? 'View Public Website' : undefined}
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Public Website</span>}
          </a>

          {/* User info & Logout */}
          <div
            className={`flex rounded-xl bg-[#122526] border border-[#263D38] ${
              collapsed ? 'flex-col items-center gap-2 p-2' : 'items-center gap-3 p-2'
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D8C3A5]/18 text-[#E9DDCA] font-bold text-xs border border-[#D8C3A5]/40">
              {user?.name ? user.name[0].toUpperCase() : 'A'}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0 truncate">
                <div className="text-xs font-medium text-[#CFCAC0] truncate">
                  {user?.name || user?.email}
                </div>
                <div className="text-[10px] text-[#8EA39D] capitalize truncate">
                  {user?.systemRole || user?.role || 'Staff'}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className={`shrink-0 text-[#8EA39D] hover:text-[#D97870] hover:bg-[#1B3633] rounded-lg transition-colors cursor-pointer ${
                collapsed ? 'flex h-8 w-8 items-center justify-center' : 'p-1.5'
              }`}
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
