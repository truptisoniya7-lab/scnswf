import { useState, useEffect } from 'react';
import { Plus, IndianRupee, TrendingUp, AlertCircle, RefreshCw } from 'lucide-react';
import { DataTable, Column } from '../../components/DataTable';
import { FilterBar } from '../../components/FilterBar';
import { StatusPill } from '../../components/StatusPill';
import { ExportButton } from '../../components/ExportButton';
import { ManualDonationModal } from './ManualDonationModal';
import { DonationDetailModal } from './DonationDetailModal';
import { AdminDonation, adminApi } from '../../api/adminApi';

export default function DonationsPage() {
  const [donations, setDonations] = useState<AdminDonation[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<{ totalAmount: number; totalCount: number }>({
    totalAmount: 0,
    totalCount: 0,
  });
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Modals
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState<AdminDonation | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const fetchDonations = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await adminApi.listDonations({
        status: statusFilter || undefined,
        q: search || undefined,
        page,
        pageSize,
      });
      setDonations(res.data || []);
      setTotal(res.meta?.count || 0);
      if (res.summary) {
        setSummary(res.summary);
      }
    } catch (err: any) {
      console.error('Failed to load donations:', err);
      setError(err?.response?.data?.error?.message || err?.message || 'Unable to fetch donations from database.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, [page, pageSize, statusFilter, search]);

  const columns: Column<AdminDonation>[] = [
    {
      header: 'Receipt #',
      cell: (row) => (
        <span className="font-mono text-xs text-zinc-200 font-semibold">
          {row.payment_mode === 'test' && 'TEST - '}{row.receipt_number || row.id.slice(0, 12)}
        </span>
      ),
    },
    {
      header: 'Donor Name',
      cell: (row) => (
        <div>
          <div className="font-semibold text-white">
            {row.donor_name || 'Anonymous Supporter'}
          </div>
          <div className="text-[11px] text-zinc-400">{row.donor_email || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Amount',
      cell: (row) => (
        <span className="font-bold text-white font-heading">
          ₹{Number(row.amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      header: 'Method',
      cell: (row) => (
        <span className="text-zinc-300 capitalize text-xs">
          {row.method || 'Online'}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusPill status={row.status} size="sm" />,
    },
    {
      header: 'Date',
      cell: (row) => (
        <span className="text-zinc-400 text-xs">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white font-heading">
            Donations & Contributions
          </h2>
          <p className="text-xs text-zinc-400">
            Track charitable donations, issue manual receipts, and manage transactions
          </p>
        </div>

        <button
          onClick={() => setIsManualModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors shadow-md shadow-emerald-500/10 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Manual Donation</span>
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>Failed to load donations: {error}</span>
          </div>
          <button
            type="button"
            onClick={fetchDonations}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-100 hover:bg-rose-500/30 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-zinc-800/90 bg-[#131720] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] text-zinc-400 uppercase font-semibold tracking-wider">
              Total Raised
            </div>
            <div className="text-xl font-bold text-white font-heading">
              ₹{summary.totalAmount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-800/80 border border-zinc-700/70 text-zinc-300">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] text-zinc-400 uppercase font-semibold tracking-wider">
              Successful Transactions
            </div>
            <div className="text-xl font-bold text-white font-heading">
              {summary.totalCount} Donations
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar with Chips */}
      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search donor name, email, receipt #..."
        extraFilters={
          <div className="inline-flex items-center rounded-lg border border-zinc-800 bg-[#131720] p-1 gap-1">
            {[
              { label: 'All', value: '' },
              { label: 'Succeeded', value: 'succeeded' },
              { label: 'Pending', value: 'pending' },
              { label: 'Refunded', value: 'refunded' },
              { label: 'Failed', value: 'failed' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setStatusFilter(chip.value);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === chip.value
                    ? 'bg-emerald-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        }
        actions={
          <ExportButton
            entity="donations"
            params={{
              status: statusFilter || undefined,
              q: search || undefined,
            }}
          />
        }
      />

      {/* Table */}
      <DataTable
        columns={columns}
        data={donations}
        total={total}
        page={page}
        pageSize={pageSize}
        isLoading={isLoading}
        onPageChange={(newPage) => setPage(newPage)}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(1);
        }}
        onRowClick={(row) => {
          setSelectedDonation(row);
          setIsDetailModalOpen(true);
        }}
        emptyMessage="No donation records found"
        emptyDescription="Verified online donations and manual receipts will appear here."
      />

      {/* Manual Donation Entry Modal */}
      <ManualDonationModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSuccess={fetchDonations}
      />

      {/* Donation Detail Modal */}
      <DonationDetailModal
        donation={selectedDonation}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onRefresh={fetchDonations}
      />
    </div>
  );
}
