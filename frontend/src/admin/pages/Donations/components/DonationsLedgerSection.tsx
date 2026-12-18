import React, { useState } from 'react';
import {
  Search,
  Download,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  Shield,
  Plus,
} from 'lucide-react';
import { AdminCampaign, AdminDonation, FundraisingDashboardData } from '../../../api/adminApi';
import { apiClient } from '../../../../api/client';

interface DonationsLedgerSectionProps {
  donations: AdminDonation[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  campaigns: AdminCampaign[];
  dashboardData: FundraisingDashboardData | null;
  search: string;
  onSearchChange: (q: string) => void;
  campaignFilter: string;
  onCampaignFilterChange: (id: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  startDate: string;
  endDate: string;
  onDateFilterChange: (start: string, end: string) => void;
  onPageChange: (page: number) => void;
  onSelectDonation: (d: AdminDonation) => void;
  onOpenManualDonation?: () => void;
  canCreateDonation?: boolean;
}

const STATUS_BADGE: Record<string, string> = {
  succeeded: 'border-[#D8C3A5]/35 bg-[#D8C3A5]/15 text-[#D8C3A5]',
  pending: 'border-[#D8C3A5]/35 bg-[#D8C3A5]/15 text-[#E9DDCA]',
  refunded: 'border-purple-400/35 bg-purple-400/15 text-purple-300',
  failed: 'border-rose-400/35 bg-rose-400/15 text-rose-300',
};

export const DonationsLedgerSection: React.FC<DonationsLedgerSectionProps> = ({
  donations,
  total,
  page,
  pageSize,
  isLoading,
  campaigns,
  dashboardData,
  search,
  onSearchChange,
  campaignFilter,
  onCampaignFilterChange,
  statusFilter,
  onStatusFilterChange,
  startDate,
  endDate,
  onDateFilterChange,
  onPageChange,
  onSelectDonation,
  onOpenManualDonation,
  canCreateDonation = false,
}) => {
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const handleExportCsv = async () => {
    try {
      setIsExportingCsv(true);
      const response = await apiClient.get('/admin/export/donations.csv', {
        params: {
          status: statusFilter || undefined,
          campaignId: campaignFilter && campaignFilter !== 'all' ? campaignFilter : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          q: search || undefined,
        },
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `scnswf-donations-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV:', err);
      alert('Failed to export donations CSV.');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleDownloadReport = () => {
    const overview = dashboardData?.overview;
    const activeCmp = dashboardData?.activeCampaign;
    const rowsHtml = donations
      .map(
        (d) => `
        <tr>
          <td>${d.receipt_number || d.id.slice(0, 10)}</td>
          <td>${d.is_anonymous ? 'Anonymous Donor' : d.donor_name || 'Supporter'}</td>
          <td>${d.category || 'General Welfare'}</td>
          <td>${d.method || 'Online'}</td>
          <td>₹${Number(d.amount).toLocaleString('en-IN')}</td>
          <td style="text-transform:capitalize;">${d.status}</td>
          <td>${new Date(d.created_at).toLocaleDateString('en-IN')}</td>
        </tr>`
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>SCNSWF Fundraising & Donation Report</title>
<style>
  body { font-family: 'Segoe UI', system-ui, sans-serif; color: #1f2937; margin: 36px; background: #fff; }
  .header { border-bottom: 2px solid #D8C3A5; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
  h1 { margin: 0; font-size: 22px; color: #091719; }
  .sub { color: #6b7280; font-size: 12px; margin-top: 4px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .stat { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #faf9f6; }
  .stat-label { font-size: 11px; text-transform: uppercase; color: #6b7280; }
  .stat-val { font-size: 18px; font-weight: 700; color: #091719; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 10px 8px; text-align: left; }
  th { background: #f3f0e8; font-weight: 600; color: #091719; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>SCNSWF — Fundraising & Donation Statement</h1>
      <div class="sub">Social Community Network for Social Welfare Foundation • Generated ${new Date().toLocaleString('en-IN')}</div>
      ${activeCmp ? `<div class="sub">Active Campaign: <strong>${activeCmp.title}</strong></div>` : ''}
    </div>
    <div class="sub">Filtered Records: ${donations.length} of ${total}</div>
  </div>
  <div class="grid">
    <div class="stat"><div class="stat-label">Total Raised</div><div class="stat-val">₹${(overview?.totalRaised || 0).toLocaleString('en-IN')}</div></div>
    <div class="stat"><div class="stat-label">Target Goal</div><div class="stat-val">₹${(overview?.targetAmount || 0).toLocaleString('en-IN')}</div></div>
    <div class="stat"><div class="stat-label">Total Donors</div><div class="stat-val">${overview?.totalDonors || 0}</div></div>
    <div class="stat"><div class="stat-label">Avg Donation</div><div class="stat-val">₹${(overview?.averageDonation || 0).toLocaleString('en-IN')}</div></div>
  </div>
  <table>
    <thead>
      <tr><th>Receipt #</th><th>Donor</th><th>Category</th><th>Method</th><th>Amount</th><th>Status</th><th>Date</th></tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="7">No donation records match the selected filters.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `scnswf-fundraising-report-${new Date().toISOString().split('T')[0]}.html`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <section
      id="donations-ledger-section"
      className="rounded-xl border border-[#263D38] bg-[#0B1D1F] p-4 sm:p-5 space-y-4"
    >
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3
            className="text-lg font-bold text-[#E9DDCA]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Donation Ledger & Financial Reports
          </h3>
          <p className="text-xs text-[#8EA39D]">
            Filter transactions by campaign, date range, payment status, or donor and export verified audit reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreateDonation && onOpenManualDonation && (
            <button
              type="button"
              onClick={onOpenManualDonation}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D8C3A5] px-3 py-2 text-xs font-bold text-[#091719] hover:bg-[#E9DDCA] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Record Manual Donation</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#263D38] bg-[#122526] px-3 py-2 text-xs font-semibold text-[#CFCAC0] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#D8C3A5]" />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExportingCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#263D38] bg-[#122526] px-3 py-2 text-xs font-semibold text-[#CFCAC0] hover:border-[#D8C3A5]/50 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#D8C3A5]" />
            <span>{isExportingCsv ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-2.5">
        {/* Donor Search */}
        <div className="xl:col-span-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8EA39D]" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search donor name, email, receipt #..."
            className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-xs text-[#CFCAC0] placeholder-[#8EA39D]/70 focus:border-[#D8C3A5] focus:outline-none"
          />
        </div>

        {/* Campaign Filter */}
        <div className="xl:col-span-3 relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#D8C3A5] pointer-events-none" />
          <select
            value={campaignFilter}
            onChange={(e) => onCampaignFilterChange(e.target.value)}
            aria-label="Filter by campaign"
            className="w-full rounded-lg border border-[#263D38] bg-[#091719] py-2 pl-9 pr-3 text-xs text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
          >
            <option value="all">All Campaigns</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        {/* Date Filter */}
        <div className="xl:col-span-3 flex items-center gap-1.5 rounded-lg border border-[#263D38] bg-[#091719] px-2.5 py-1.5 text-xs text-[#8EA39D]">
          <Calendar className="h-3.5 w-3.5 text-[#D8C3A5] shrink-0" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => onDateFilterChange(e.target.value, endDate)}
            aria-label="Ledger start date"
            className="w-full bg-transparent text-[#CFCAC0] outline-none text-[11px] [color-scheme:dark]"
          />
          <span>to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onDateFilterChange(startDate, e.target.value)}
            aria-label="Ledger end date"
            className="w-full bg-transparent text-[#CFCAC0] outline-none text-[11px] [color-scheme:dark]"
          />
        </div>

        {/* Payment Status Filter */}
        <div className="xl:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by payment status"
            className="w-full rounded-lg border border-[#263D38] bg-[#091719] px-3 py-2 text-xs text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="succeeded">Succeeded</option>
            <option value="pending">Pending</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#263D38] bg-[#122526]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#263D38] bg-[#091719]/80 text-[10px] font-semibold uppercase tracking-wider text-[#8EA39D]">
              <th className="py-3 px-4">Receipt #</th>
              <th className="py-3 px-4">Donor</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#263D38]">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx}>
                  <td colSpan={7} className="py-3.5 px-4">
                    <div className="h-4 w-full rounded bg-[#1B3633] animate-pulse" />
                  </td>
                </tr>
              ))
            ) : donations.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#8EA39D]">
                  No donation records match the selected filters.
                </td>
              </tr>
            ) : (
              donations.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelectDonation(row)}
                  className="hover:bg-[#1B3633] transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono text-[11px] text-[#E9DDCA]">
                    {row.payment_mode === 'test' && (
                      <span className="mr-1.5 rounded border border-[#D8C3A5]/40 bg-[#D8C3A5]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#E9DDCA]">
                        TEST
                      </span>
                    )}
                    {row.receipt_number || row.id.slice(0, 10)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 font-medium text-[#CFCAC0]">
                      {row.is_anonymous && <Shield className="h-3 w-3 text-[#D8C3A5] shrink-0" />}
                      <span>
                        {row.is_anonymous ? 'Anonymous Donor' : row.donor_name || 'Supporter'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8EA39D]">
                      {row.is_anonymous ? 'Privacy Protected' : row.donor_email || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[#8EA39D]">
                    {row.category || 'General Welfare'}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#CFCAC0] tabular-nums">
                    ₹{Number(row.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 capitalize text-[#8EA39D]">
                    {row.method || 'Online'}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                        STATUS_BADGE[row.status] || 'border-[#263D38] text-[#8EA39D]'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#8EA39D]">
                    {new Date(row.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#8EA39D]">
        <div>
          Showing page <span className="text-[#CFCAC0] font-semibold">{page}</span> of{' '}
          <span className="text-[#CFCAC0] font-semibold">{totalPages}</span> ({total} total records)
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1.5 text-xs text-[#CFCAC0] hover:border-[#D8C3A5]/50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#263D38] bg-[#122526] px-2.5 py-1.5 text-xs text-[#CFCAC0] hover:border-[#D8C3A5]/50 disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
