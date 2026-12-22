import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckSquare,
  Square,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Eye,
  UserPlus,
  Trash2,
  Clock,
  Layers,
  AlertTriangle,
  Download,
  X,
} from 'lucide-react';
import { DataTable, Column } from '../../components/DataTable';
import { FilterBar } from '../../components/FilterBar';
import { StatusPill } from '../../components/StatusPill';
import { StatCard } from '../../components/StatCard';
import { ExportButton } from '../../components/ExportButton';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { AdminPageHeader, AdminErrorBanner } from '../../components/AdminUi';
import { ApplicationDetailModal } from './ApplicationDetailModal';
import {
  AdminApplication,
  AdminUser,
  ApplicationsSummary,
  adminApi,
} from '../../api/adminApi';
import { apiClient } from '../../../api/client';

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs)) return '—';
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months === 1) return '1 month ago';
  if (months < 12) return `${months} months ago`;
  return new Date(isoDate).toLocaleDateString('en-IN');
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [summary, setSummary] = useState<ApplicationsSummary>({
    all: 0,
    volunteer: 0,
    internship: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
    thisWeek: 0,
  });
  const [staffList, setStaffList] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingEventRegistrations, setPendingEventRegistrations] = useState<any[]>([]);

  // Filters & Sorting
  const [activeTab, setActiveTab] = useState<'all' | 'volunteer' | 'internship'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [datePreset, setDatePreset] = useState<'all' | 'week' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('submittedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Side drawer & menus
  const [selectedApp, setSelectedApp] = useState<AdminApplication | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [assigningApp, setAssigningApp] = useState<AdminApplication | null>(null);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Confirm Dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    isDestructive: boolean;
    action: () => Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    isDestructive: false,
    action: async () => {},
  });

  const computedStartDate =
    datePreset === 'week'
      ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      : datePreset === 'custom' && startDate
        ? startDate
        : undefined;

  const computedEndDate =
    datePreset === 'custom' && endDate ? endDate : undefined;

  const fetchApplications = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await adminApi.listApplications({
        type: activeTab === 'all' ? undefined : activeTab,
        status: statusFilter || undefined,
        q: search || undefined,
        startDate: computedStartDate,
        endDate: computedEndDate,
        sortBy,
        sortDir,
        page,
        pageSize,
      });
      setApplications(res.data || []);
      setTotal(res.meta?.count || 0);
      if (res.summary) {
        setSummary(res.summary);
      }
      setSelectedIds([]);
    } catch (err: any) {
      console.error('Failed to load applications:', err);
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to fetch applications from database.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, statusFilter, search, computedStartDate, computedEndDate, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const fetchPendingEventRegistrations = useCallback(() => {
    adminApi.listPendingEventRegistrations().then((items) => setPendingEventRegistrations(items || [])).catch(() => setPendingEventRegistrations([]));
  }, []);
  useEffect(() => { fetchPendingEventRegistrations(); }, [fetchPendingEventRegistrations]);

  const decideEventRegistration = async (request: any, status: 'confirmed' | 'rejected') => {
    await adminApi.updateEventRegistrationStatus(request.userId, request.eventId, status);
    fetchPendingEventRegistrations();
    notifyAdminChanged();
  };

  useEffect(() => {
    adminApi
      .listStaff()
      .then((list) => setStaffList(list || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openMenuId]);

  const notifyAdminChanged = () => {
    window.dispatchEvent(new Event('adminDataChanged'));
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === applications.length && applications.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(applications.map((a) => a.id));
    }
  };

  const toggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickStatus = (app: AdminApplication, status: 'approved' | 'rejected', e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setConfirmDialog({
      isOpen: true,
      title: `${status === 'approved' ? 'Approve' : 'Reject'} Application`,
      message: `Are you sure you want to mark ${app.applicantName}'s application as ${status}? An email notification will be sent to ${app.email}.`,
      isDestructive: status === 'rejected',
      action: async () => {
        const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        await adminApi.updateApplicationStatus(app.id, status, undefined, status === 'approved' ? localToday : undefined);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        await fetchApplications();
        notifyAdminChanged();
      },
    });
  };

  const handleDeleteApp = (app: AdminApplication) => {
    setOpenMenuId(null);
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Application',
      message: `Remove ${app.applicantName}'s ${app.type} application from active lists? This action is recorded in the audit log.`,
      isDestructive: true,
      action: async () => {
        await adminApi.deleteApplication(app.id);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        await fetchApplications();
        notifyAdminChanged();
      },
    });
  };

  const handleBulkAction = (action: 'approve' | 'reject') => {
    if (selectedIds.length === 0) return;
    setConfirmDialog({
      isOpen: true,
      title: `${action === 'approve' ? 'Approve' : 'Reject'} ${selectedIds.length} Applications`,
      message: `Apply "${action}" to the ${selectedIds.length} selected applications?`,
      isDestructive: action === 'reject',
      action: async () => {
        await adminApi.bulkApplications(selectedIds, action);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        await fetchApplications();
        notifyAdminChanged();
      },
    });
  };

  const handleBulkExport = async () => {
    if (selectedIds.length === 0) return;
    try {
      const response = await apiClient.get('/admin/export/applications.csv', {
        params: { ids: selectedIds.join(',') },
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `scnswf-applications-selected-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Bulk export failed:', err);
    }
  };

  const clearFilters = () => {
    setActiveTab('all');
    setStatusFilter('');
    setSearch('');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters =
    activeTab !== 'all' || statusFilter !== '' || search !== '' || datePreset !== 'all';

  const columns: Column<AdminApplication>[] = [
    {
      header: (
        <button
          type="button"
          onClick={toggleSelectAll}
          className="text-[#8EA39D] hover:text-[#CFCAC0] p-1 cursor-pointer"
          title="Select all on this page"
        >
          {selectedIds.length > 0 && selectedIds.length === applications.length ? (
            <CheckSquare className="h-4 w-4 text-[#D8C3A5]" />
          ) : (
            <Square className="h-4 w-4" />
          )}
        </button>
      ),
      className: 'w-10 px-3',
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => toggleSelectOne(row.id, e)}
          className="text-[#8EA39D] hover:text-[#CFCAC0] p-1 cursor-pointer"
          aria-label={`Select ${row.applicantName}`}
        >
          {selectedIds.includes(row.id) ? (
            <CheckSquare className="h-4 w-4 text-[#D8C3A5]" />
          ) : (
            <Square className="h-4 w-4" />
          )}
        </button>
      ),
    },
    {
      header: 'Applicant',
      sortKey: 'applicantName',
      cell: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#CFCAC0]">{row.applicantName}</span>
            {row.isDuplicate && (
              <span
                title="Multiple submissions found for this email and type"
                className="inline-flex items-center gap-1 rounded-full border border-[#E9DDCA]/35 bg-[#E9DDCA]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#E9DDCA]"
              >
                <AlertTriangle className="h-2.5 w-2.5" /> Duplicate
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#8EA39D]">{row.email}</div>
        </div>
      ),
    },
    {
      header: 'Type',
      sortKey: 'type',
      cell: (row) => (
        <span className="inline-flex items-center rounded-full border border-[#263D38] bg-[#172D2C] px-2.5 py-0.5 text-xs font-medium capitalize text-[#E9DDCA]">
          {row.type}
        </span>
      ),
    },
    {
      header: 'Status',
      sortKey: 'status',
      cell: (row) => <StatusPill status={row.status} size="sm" />,
    },
    {
      header: 'Submitted',
      sortKey: 'submittedAt',
      cell: (row) => (
        <span
          className="text-[#8EA39D] text-xs"
          title={new Date(row.submittedAt).toLocaleString()}
        >
          {formatRelativeTime(row.submittedAt)}
        </span>
      ),
    },
    {
      header: 'Reviewer',
      sortKey: 'reviewer',
      cell: (row) => {
        const display = row.reviewerName || row.reviewerId;
        if (!display) {
          return <span className="text-[#BDA98C] text-xs italic">Unassigned</span>;
        }
        const initials = display
          .split(/[\s@._-]+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('');

        return (
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#D8C3A5]/35 bg-[#172D2C] text-[10px] font-semibold text-[#E9DDCA]">
              {initials || 'R'}
            </span>
            <span
              className="text-xs text-[#CFCAC0] truncate max-w-[140px]"
              title={row.reviewerId || display}
            >
              {display}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Actions',
      className: 'text-right w-32',
      cell: (row) => (
        <div
          className="relative flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => handleQuickStatus(row, 'approved', e)}
            disabled={row.status === 'approved'}
            title="Approve application"
            className="rounded-md p-1.5 text-[#8EA39D] hover:bg-[#D8C3A5]/15 hover:text-[#D8C3A5] transition-colors disabled:opacity-30 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={(e) => handleQuickStatus(row, 'rejected', e)}
            disabled={row.status === 'rejected'}
            title="Reject application"
            className="rounded-md p-1.5 text-[#8EA39D] hover:bg-[#D97870]/15 hover:text-[#D97870] transition-colors disabled:opacity-30 cursor-pointer"
          >
            <XCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setOpenMenuId((prev) => (prev === row.id ? null : row.id))}
            title="More actions"
            className="rounded-md p-1.5 text-[#8EA39D] hover:bg-[#1B3633] hover:text-[#E9DDCA] transition-colors cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {openMenuId === row.id && (
            <div className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-[#263D38] bg-[#122526] py-1.5 shadow-2xl text-left text-xs">
              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setSelectedApp(row);
                  setIsDrawerOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-[#CFCAC0] hover:bg-[#1B3633] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-[#D8C3A5]" />
                <span>View application</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setAssigningApp(row);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-[#CFCAC0] hover:bg-[#1B3633] cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#D8C3A5]" />
                <span>Assign reviewer</span>
              </button>
              <div className="my-1 border-t border-[#263D38]" />
              <button
                type="button"
                onClick={() => handleDeleteApp(row)}
                className="w-full flex items-center gap-2 px-3 py-2 text-[#D97870] hover:bg-[#D97870]/12 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      ),
    },
  ];

  const statusChips = [
    { label: 'All', value: '' },
    { label: 'Pending', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
  ];

  return (
    <div className="space-y-5 pb-16">
      <AdminPageHeader
        title="Applications Review"
        subtitle="Review and manage incoming volunteer and internship submissions"
      />

      {pendingEventRegistrations.length > 0 && <section className="rounded-xl border border-amber-300/25 bg-[#122526] p-4 text-[#CFCAC0]">
        <h2 className="text-sm font-semibold text-[#E9DDCA]">Event registrations awaiting approval ({pendingEventRegistrations.length})</h2>
        <div className="mt-3 space-y-2">
          {pendingEventRegistrations.map((request) => <div key={`${request.userId}-${request.eventId}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2.5">
            <div><p className="text-xs font-semibold">{request.user?.name || `${request.user?.firstName || ''} ${request.user?.lastName || ''}`.trim() || request.user?.email || 'Member'}</p><p className="text-[11px] text-[#8EA39D]">{request.event?.title || 'Event'} · {request.user?.email}</p></div>
            <div className="flex gap-2"><button type="button" onClick={() => decideEventRegistration(request, 'rejected')} className="rounded-md border border-red-400/30 px-3 py-1.5 text-[11px] text-red-200">Decline</button><button type="button" onClick={() => decideEventRegistration(request, 'confirmed')} className="rounded-md bg-[#D8C3A5] px-3 py-1.5 text-[11px] font-semibold text-[#091719]">Confirm</button></div>
          </div>)}
        </div>
      </section>}

      {error && (
        <AdminErrorBanner
          message={`Failed to load applications: ${error}`}
          onRetry={fetchApplications}
        />
      )}

      {/* Clickable Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Applications"
          value={summary.all}
          subtitle={`${summary.thisWeek} received this week`}
          icon={Layers}
          accentColor="gold"
          isActive={statusFilter === '' && activeTab === 'all'}
          onClick={clearFilters}
        />
        <StatCard
          title="Pending"
          value={summary.pending}
          subtitle="Awaiting decision"
          icon={Clock}
          accentColor="amber"
          isActive={statusFilter === 'pending'}
          onClick={() => {
            setStatusFilter((prev) => (prev === 'pending' ? '' : 'pending'));
            setPage(1);
          }}
        />
        <StatCard
          title="Approved"
          value={summary.approved}
          subtitle="Accepted applicants"
          icon={CheckCircle2}
          accentColor="emerald"
          isActive={statusFilter === 'approved'}
          onClick={() => {
            setStatusFilter((prev) => (prev === 'approved' ? '' : 'approved'));
            setPage(1);
          }}
        />
        <StatCard
          title="Rejected"
          value={summary.rejected}
          subtitle="Declined submissions"
          icon={XCircle}
          accentColor="rose"
          isActive={statusFilter === 'rejected'}
          onClick={() => {
            setStatusFilter((prev) => (prev === 'rejected' ? '' : 'rejected'));
            setPage(1);
          }}
        />
      </div>

      {/* Tabs Strip with Counts */}
      <div className="flex border-b border-[#263D38] gap-4 sm:gap-6 text-xs font-semibold overflow-x-auto whitespace-nowrap">
        {(
          [
            { key: 'all', label: `All (${summary.all})` },
            { key: 'volunteer', label: `Volunteers (${summary.volunteer})` },
            { key: 'internship', label: `Internships (${summary.internship})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setPage(1);
            }}
            className={`pb-3 transition-colors cursor-pointer ${
              activeTab === tab.key
                ? 'border-b-2 border-[#D8C3A5] text-[#E9DDCA]'
                : 'text-[#8EA39D] hover:text-[#CFCAC0]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar with Filter Chips + Date-Range Filter */}
      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search applicant name, email, or reviewer..."
        extraFilters={
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter Chips */}
            <div className="inline-flex flex-wrap items-center rounded-lg border border-[#263D38] bg-[#122526] p-1 gap-1 max-w-full">
              {statusChips.map((chip) => {
                const isActive = statusFilter === chip.value;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setStatusFilter(chip.value);
                      setPage(1);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#D8C3A5] text-[#091719] font-bold'
                        : 'text-[#8EA39D] hover:text-[#CFCAC0]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Date-range Filter */}
            <div className="inline-flex flex-wrap items-center rounded-lg border border-[#263D38] bg-[#122526] p-1 gap-1 max-w-full">
              {(
                [
                  { id: 'all', label: 'Any Date' },
                  { id: 'week', label: '7 Days' },
                  { id: 'custom', label: 'Custom' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setDatePreset(d.id);
                    setPage(1);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    datePreset === d.id
                      ? 'bg-[#172D2C] border border-[#D8C3A5]/35 text-[#E9DDCA] font-semibold'
                      : 'text-[#8EA39D] hover:text-[#CFCAC0]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {datePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Start date"
                  className="rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1.5 text-xs text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none [color-scheme:dark]"
                />
                <span className="text-[#BDA98C]">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(1);
                  }}
                  aria-label="End date"
                  className="rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1.5 text-xs text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none [color-scheme:dark]"
                />
              </div>
            )}
          </div>
        }
        actions={
          <ExportButton
            entity="applications"
            params={{
              type: activeTab === 'all' ? undefined : activeTab,
              status: statusFilter || undefined,
              q: search || undefined,
              startDate: computedStartDate,
              endDate: computedEndDate,
            }}
          />
        }
      />

      {/* Applications Table */}
      <DataTable
        columns={columns}
        data={applications}
        total={total}
        page={page}
        pageSize={pageSize}
        isLoading={isLoading}
        onPageChange={(newPage) => setPage(newPage)}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(1);
        }}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        onRowClick={(row) => {
          setSelectedApp(row);
          setIsDrawerOpen(true);
        }}
        emptyMessage={
          hasActiveFilters
            ? 'No applications match your current filters'
            : 'No volunteer or internship applications yet'
        }
        emptyDescription={
          hasActiveFilters
            ? 'Clear or adjust the active status, tab, or date filters to view submissions.'
            : 'Incoming applications submitted on the public website will appear here for review.'
        }
        emptyAction={
          hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-[#D8C3A5]/40 bg-[#172D2C] px-3 py-1.5 text-xs font-medium text-[#E9DDCA] hover:bg-[#263D38] cursor-pointer"
            >
              Clear all filters
            </button>
          ) : undefined
        }
      />

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-[calc(100%-1.5rem)] sm:w-auto max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#D8C3A5]/45 bg-[#172D2C] px-3 sm:px-4 py-2.5 shadow-2xl text-xs">
          <span className="font-semibold text-[#CFCAC0]">
            {selectedIds.length} selected
          </span>
          <span className="h-4 w-px bg-[#263D38]" />
          <button
            type="button"
            onClick={() => handleBulkAction('approve')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-3 py-1.5 font-bold text-[#091719] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
          </button>
          <button
            type="button"
            onClick={() => handleBulkAction('reject')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97870]/40 bg-[#D97870]/15 px-3 py-1.5 font-semibold text-[#D97870] hover:bg-[#D97870]/25 transition-colors cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" /> Reject
          </button>
          <button
            type="button"
            onClick={handleBulkExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#263D38] bg-[#122526] px-3 py-1.5 font-medium text-[#E9DDCA] hover:border-[#D8C3A5]/55 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            aria-label="Clear selection"
            className="ml-1 rounded-md p-1 text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Side Drawer */}
      <ApplicationDetailModal
        application={selectedApp}
        staffList={staffList}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onRefresh={() => {
          fetchApplications();
          notifyAdminChanged();
        }}
      />

      {/* Quick Assign Reviewer Modal */}
      {assigningApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setAssigningApp(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#263D38] bg-[#122526] p-5 shadow-2xl space-y-4 text-xs text-[#CFCAC0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#263D38] pb-3">
              <div>
                <h3
                  className="text-sm font-bold text-[#E9DDCA]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Assign Reviewer
                </h3>
                <p className="text-[11px] text-[#8EA39D]">
                  For {assigningApp.applicantName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningApp(null)}
                className="text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {staffList.map((staff) => {
                const name =
                  `${staff.firstName || ''} ${staff.lastName || ''}`.trim() ||
                  staff.name ||
                  staff.email;
                const isCurrent = assigningApp.reviewerId === staff.email;
                return (
                  <button
                    key={staff.id}
                    type="button"
                    onClick={async () => {
                      await adminApi.assignApplicationReviewer(
                        assigningApp.id,
                        staff.email,
                        name
                      );
                      setAssigningApp(null);
                      fetchApplications();
                    }}
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#D8C3A5]/55 bg-[#D8C3A5]/15 text-[#E9DDCA]'
                        : 'border-[#263D38] bg-[#091719] text-[#CFCAC0] hover:bg-[#1B3633]'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{name}</div>
                      <div className="text-[11px] text-[#8EA39D]">{staff.email}</div>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-semibold text-[#E9DDCA]">
                        Current
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        isDestructive={confirmDialog.isDestructive}
        onConfirm={confirmDialog.action}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
