import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminTopbar } from './components/AdminTopbar';
import { adminApi } from './api/adminApi';

export default function AdminLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const location = useLocation();

  const refreshPendingCount = useCallback(async () => {
    try {
      const overview = await adminApi.getOverview();
      setPendingCount(overview?.pendingApplications || 0);
    } catch {
      // ignore background count errors
    }
  }, []);

  useEffect(() => {
    refreshPendingCount();
  }, [location.pathname, refreshPendingCount]);

  useEffect(() => {
    const handler = () => refreshPendingCount();
    window.addEventListener('adminDataChanged', handler);
    return () => window.removeEventListener('adminDataChanged', handler);
  }, [refreshPendingCount]);

  const getPageTitle = (path: string): string => {
    if (path === '/admin' || path === '/admin/') return 'Dashboard Overview';
    if (path.startsWith('/admin/users')) return 'User Management';
    if (path.startsWith('/admin/applications')) return 'Applications Review';
    if (path.startsWith('/admin/partnership-requests')) return 'Partnership Requests';
    if (path.startsWith('/admin/contact-messages')) return 'Contact Messages';
    if (path.startsWith('/admin/donations')) return 'Donations & Receipts';
    if (path.startsWith('/admin/content')) return 'Website Content Management';
    if (path.startsWith('/admin/audit')) return 'Security Audit Logs';
    if (path.startsWith('/admin/settings')) return 'System Settings';
    return 'Admin Console';
  };

  const currentTitle = getPageTitle(location.pathname);
  const isDonationsRoute = location.pathname.startsWith('/admin/donations');

  return (
    <div className="admin-shell min-h-screen bg-[#091719] text-[#CFCAC0] flex overflow-x-clip font-sans antialiased selection:bg-[#D8C3A5] selection:text-[#091719]">
      {/* Sidebar */}
      <AdminSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        pendingCount={pendingCount}
      />

      {/* Main Content Area */}
      <div
        className={`flex flex-1 flex-col transition-all duration-300 min-w-0 ${
          isCollapsed ? 'md:pl-20' : 'md:pl-64'
        }`}
      >
        <AdminTopbar
          title={currentTitle}
          onOpenMobile={() => setIsMobileOpen(true)}
          pendingCount={pendingCount}
        />

        <main
          className={`bg-[#0A191A] flex-1 w-full mx-auto ${
            isDonationsRoute
              ? 'p-3 sm:p-5 lg:p-6 max-w-[1680px]'
              : 'p-4 sm:p-6 md:p-8 max-w-7xl'
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
