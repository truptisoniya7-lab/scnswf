import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Search,
  X,
  Users,
  FileText,
  IndianRupee,
  Layers,
  LayoutDashboard,
  Shield,
  Settings,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { usePermissions } from '../hooks/usePermissions';
import { adminApi, GlobalSearchResults } from '../api/adminApi';

interface AdminTopbarProps {
  onOpenMobile: () => void;
  title?: string;
  pendingCount?: number;
}

export const AdminTopbar: React.FC<AdminTopbarProps> = ({
  onOpenMobile,
  title = 'Console',
  pendingCount = 0,
}) => {
  const { user, isSuperadmin } = usePermissions();
  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<GlobalSearchResults | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setResults(null);
    }
  }, [isSearchOpen]);

  // Debounced search
  useEffect(() => {
    if (!isSearchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const data = await adminApi.globalSearch(trimmed);
        setResults(data);
      } catch (err) {
        console.error('Global search failed:', err);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, isSearchOpen]);

  const quickLinks = [
    { label: 'Dashboard Overview', path: '/admin', icon: LayoutDashboard },
    { label: 'User Accounts', path: '/admin/users', icon: Users },
    { label: 'Applications Review', path: '/admin/applications', icon: FileText },
    { label: 'Donations & Receipts', path: '/admin/donations', icon: IndianRupee },
    { label: 'Website Content', path: '/admin/content', icon: Layers },
    ...(isSuperadmin
      ? [
          { label: 'Audit Log', path: '/admin/audit', icon: Shield },
          { label: 'System Settings', path: '/admin/settings', icon: Settings },
        ]
      : []),
  ];

  const handleNavigate = (path: string) => {
    setIsSearchOpen(false);
    navigate(path);
  };

  const hasAnySearchResults =
    results &&
    (results.users.length > 0 ||
      results.applications.length > 0 ||
      results.donations.length > 0 ||
      results.content.length > 0);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 sm:gap-4 border-b border-zinc-800/80 bg-[#0E1117]/95 px-3 sm:px-6 md:px-8 backdrop-blur-md">
        {/* Left title & mobile toggle */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-[#131720] text-zinc-300 hover:text-white cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="truncate">
            <h1 className="text-base sm:text-lg font-bold text-zinc-50 font-heading tracking-wide truncate">
              {title}
            </h1>
            <p className="hidden sm:block text-[11px] text-zinc-400 truncate">
              Suresh Chandra Nayak Social Welfare Foundation
            </p>
          </div>
        </div>

        {/* Center/Right: Global Search (Ctrl+K), Notifications, User chip */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-[#131720] px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 transition-colors cursor-pointer sm:w-56 md:w-64 justify-between"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="hidden sm:inline truncate">Search console...</span>
            </span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-zinc-700 bg-zinc-800/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              Ctrl+K
            </kbd>
          </button>

          {/* Pending applications bell */}
          <button
            type="button"
            onClick={() => navigate('/admin/applications')}
            aria-label={pendingCount > 0 ? `${pendingCount} pending applications` : 'Notifications'}
            title={pendingCount > 0 ? `${pendingCount} pending applications` : 'No pending applications'}
            className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-[#131720] text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-zinc-950">
                {pendingCount}
              </span>
            )}
          </button>

          {/* User initials chip (without duplicate Superadmin pill) */}
          <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 font-bold text-xs">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
            </div>
            <span className="hidden md:inline-block text-xs font-medium text-zinc-200">
              {user?.name || user?.email}
            </span>
          </div>
        </div>
      </header>

      {/* Global Search Command Palette Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-zinc-700/80 bg-[#131720] shadow-2xl overflow-hidden text-zinc-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input Bar */}
            <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3 bg-[#0E1117]">
              <Search className="h-4 w-4 text-zinc-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search users, applications, donations, or pages..."
                className="flex-1 bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
              />
              {isSearching && <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />}
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Results Area */}
            <div className="max-h-96 overflow-y-auto p-3 space-y-4 text-xs">
              {!query.trim() ? (
                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Quick Navigation
                  </div>
                  <div className="space-y-1">
                    {quickLinks.map((link) => (
                      <button
                        key={link.path}
                        type="button"
                        onClick={() => handleNavigate(link.path)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <link.icon className="h-4 w-4 text-zinc-400" />
                          <span className="font-medium">{link.label}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : isSearching && !results ? (
                <div className="py-10 text-center text-zinc-400">Searching console...</div>
              ) : !hasAnySearchResults ? (
                <div className="py-10 text-center text-zinc-400">
                  No matches found for &ldquo;<span className="text-zinc-200">{query}</span>&rdquo;
                </div>
              ) : (
                <>
                  {results!.applications.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Applications
                      </div>
                      {results!.applications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.path)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.06] text-left cursor-pointer"
                        >
                          <div>
                            <div className="font-semibold text-white">{item.title}</div>
                            <div className="text-[11px] text-zinc-400 capitalize">{item.subtitle}</div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                        </button>
                      ))}
                    </div>
                  )}

                  {results!.users.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Users
                      </div>
                      {results!.users.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.path)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.06] text-left cursor-pointer"
                        >
                          <div>
                            <div className="font-semibold text-white">{item.title}</div>
                            <div className="text-[11px] text-zinc-400">{item.subtitle}</div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                        </button>
                      ))}
                    </div>
                  )}

                  {results!.donations.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Donations
                      </div>
                      {results!.donations.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.path)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.06] text-left cursor-pointer"
                        >
                          <div>
                            <div className="font-semibold text-white">{item.title}</div>
                            <div className="text-[11px] text-zinc-400">{item.subtitle}</div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                        </button>
                      ))}
                    </div>
                  )}

                  {results!.content.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Website Content
                      </div>
                      {results!.content.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.path)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.06] text-left cursor-pointer"
                        >
                          <div>
                            <div className="font-semibold text-white">{item.title}</div>
                            <div className="text-[11px] text-zinc-400">{item.subtitle}</div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-zinc-800 bg-[#0E1117] px-4 py-2 text-[10px] text-zinc-500">
              <span>Press Esc to close</span>
              <span>Global Console Search</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
