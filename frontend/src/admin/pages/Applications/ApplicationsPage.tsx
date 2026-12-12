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
  CalendarDays,
  AlertTriangle,
  Download,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { DataTable, Column } from '../../components/DataTable';
import { FilterBar } from '../../components/FilterBar';
import { StatusPill } from '../../components/StatusPill';
import { StatCard } from '../../components/StatCard';
import { ExportButton } from '../../components/ExportButton';
import { ConfirmDialog } from '../../components/ConfirmDialog';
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
  return new Date(isoDate).toLocaleDateString();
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
      setError(err?.response?.data?.error?.message || err?.message || 'Unable to fetch applications from database.');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, statusFilter, search, computedStartDate, computedEndDate, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    adminApi
      .listStaff()
      .then((list) => setStaffList(list || []))
      .catch(() => {});
  }, []);

  // Close row dropdown menu when clicking outside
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
        await adminApi.updateApplicationStatus(app.id, status);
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
          className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          title="Select all on this page"
        >
          {selectedIds.length > 0 && selectedIds.length === applications.length ? (
            <CheckSquare className="h-4 w-4 text-emerald-400" />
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
          className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          aria-label={`Select ${row.applicantName}`}
        >
          {selectedIds.includes(row.id) ? (
            <CheckSquare className="h-4 w-4 text-emerald-400" />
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
            <span className="font-semibold text-white">{row.applicantName}</span>
            {row.isDuplicate && (
              <span
                title="Multiple submissions found for this email and type"
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
              >
                <AlertTriangle className="h-2.5 w-2.5" /> Duplicate
              </span>
            )}
          </div>
          <div className="text-[11px] text-zinc-400">{row.email}</div>
        </div>
      ),
    },
    {
      header: 'Type',
      sortKey: 'type',
      cell: (row) => (
        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium capitalize text-zinc-200">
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
          className="text-zinc-300 text-xs"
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
          return <span className="text-zinc-500 text-xs italic">Unassigned</span>;
        }
        const initials = display
          .split(/[\s@._-]+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('');

        return (
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-[10px] font-semibold text-zinc-200">
              {initials || 'R'}
            </span>
            <span className="text-xs text-zinc-200 truncate max-w-[140px]" title={row.reviewerId || display}>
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
            className="rounded-md p-1.5 text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-400 transition-colors disabled:opacity-30 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={(e) => handleQuickStatus(row, 'rejected', e)}
            disabled={row.status === 'rejected'}
            title="Reject application"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors disabled:opacity-30 cursor-pointer"
          >
            <XCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setOpenMenuId((prev) => (prev === row.id ? null : row.id))}
            title="More actions"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {openMenuId === row.id && (
            <div className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-zinc-700 bg-[#131720] py-1.5 shadow-2xl text-left text-xs">
              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setSelectedApp(row);
                  setIsDrawerOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                <span>View application</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setAssigningApp(row);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5 text-zinc-400" />
                <span>Assign reviewer</span>
              </button>
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                onClick={() => handleDeleteApp(row)}
                className="w-full flex items-center gap-2 px-3 py-2 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-white font-heading">
            Applications Review
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Review and manage incoming volunteer and internship submissions
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>Failed to load applications: {error}</span>
          </div>
          <button
            type="button"
            onClick={fetchApplications}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-100 hover:bg-rose-500/30 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Clickable Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
        <StatCard
          title="This week"
          value={summary.thisWeek}
          subtitle="Last 7 days"
          icon={CalendarDays}
          accentColor="neutral"
          isActive={datePreset === 'week'}
          onClick={() => {
            setDatePreset((prev) => (prev === 'week' ? 'all' : 'week'));
            setPage(1);
          }}
        />
      </div>

      {/* Tabs Strip with Counts */}
      <div className="flex border-b border-zinc-800 gap-4 sm:gap-6 text-xs font-semibold overflow-x-auto whitespace-nowrap">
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
                ? 'border-b-2 border-emerald-400 text-emerald-300'
                : 'text-zinc-400 hover:text-white'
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
            <div className="inline-flex flex-wrap items-center rounded-lg border border-zinc-800 bg-[#131720] p-1 gap-1 max-w-full">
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
                        ? 'bg-emerald-500 text-zinc-950 font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Date-range Filter */}
            <div className="inline-flex flex-wrap items-center rounded-lg border border-zinc-800 bg-[#131720] p-1 gap-1 max-w-full">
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
                      ? 'bg-zinc-800 text-white font-semibold'
                      : 'text-zinc-400 hover:text-white'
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
                  className="rounded-lg border border-zinc-800 bg-[#131720] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                />
                <span className="text-zinc-500">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(1);
                  }}
                  aria-label="End date"
                  className="rounded-lg border border-zinc-800 bg-[#131720] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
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
              className="rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.1] cursor-pointer"
            >
              Clear all filters
            </button>
          ) : undefined
        }
      />

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-[calc(100%-1.5rem)] sm:w-auto max-w-[calc(100vw-1.5rem)] rounded-2xl border border-zinc-700 bg-[#181D27] px-3 sm:px-4 py-2.5 shadow-2xl text-xs">
          <span className="font-semibold text-white">
            {selectedIds.length} selected
          </span>
          <span className="h-4 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => handleBulkAction('approve')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
          </button>
          <button
            type="button"
            onClick={() => handleBulkAction('reject')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" /> Reject
          </button>
          <button
            type="button"
            onClick={handleBulkExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 font-medium text-zinc-200 hover:bg-white/[0.12] transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            aria-label="Clear selection"
            className="ml-1 rounded-md p-1 text-zinc-400 hover:text-white cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setAssigningApp(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-[#131720] p-5 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white font-heading">
                  Assign Reviewer
                </h3>
                <p className="text-[11px] text-zinc-400">
                  For {assigningApp.applicantName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningApp(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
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
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-zinc-800 bg-[#0E1117] text-zinc-200 hover:bg-zinc-800/60'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{name}</div>
                      <div className="text-[11px] text-zinc-400">{staff.email}</div>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-semibold text-emerald-300">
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
