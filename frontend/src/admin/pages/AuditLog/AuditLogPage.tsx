import { useState, useEffect, useCallback } from 'react';
import { Shield, Eye, X } from 'lucide-react';
import { DataTable, Column } from '../../components/DataTable';
import { FilterBar } from '../../components/FilterBar';
import { AdminPageHeader, AdminErrorBanner } from '../../components/AdminUi';
import { adminApi } from '../../api/adminApi';

export default function AuditLogPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(25);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  // Selected Log for detail modal
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const fetchLogs = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await adminApi.listAudit({
        action: actionFilter || undefined,
        entityType: entityFilter || undefined,
        page,
        pageSize,
      });
      setLogs(res.data || []);
      setTotal(res.meta?.count || 0);
    } catch (err: any) {
      console.error('Failed to load audit logs:', err);
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to fetch audit logs.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, actionFilter, entityFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns: Column<any>[] = [
    {
      header: 'Timestamp (UTC/IST)',
      cell: (row) => (
        <span className="font-mono text-xs text-[#8EA39D]">
          {new Date(row.timestamp).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      header: 'Administrator',
      cell: (row) => (
        <div>
          <div className="font-semibold text-[#CFCAC0]">{row.actor_email}</div>
          <div className="text-[10px] text-[#BDA98C] font-mono">
            ID: {row.actor_user_id ? row.actor_user_id.slice(0, 8) : 'system'}...
          </div>
        </div>
      ),
    },
    {
      header: 'Action',
      cell: (row) => (
        <span className="font-mono font-medium text-[#E9DDCA] bg-[#172D2C] border border-[#263D38] px-2.5 py-0.5 rounded-md text-xs">
          {row.action}
        </span>
      ),
    },
    {
      header: 'Affected Module',
      cell: (row) => (
        <span className="text-[#CFCAC0] text-xs font-medium">
          {row.entity_type}{' '}
          <span className="text-[#BDA98C] font-mono">
            ({row.entity_id ? row.entity_id.slice(0, 8) : '—'})
          </span>
        </span>
      ),
    },
    {
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedLog(row);
          }}
          className="inline-flex items-center justify-center rounded-md border border-[#263D38] bg-[#0B1D1F] p-1.5 text-[#8EA39D] hover:text-[#E9DDCA] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
          title="Inspect Payload"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Security & Compliance Audit Logs"
        subtitle="Immutable trail of administrative operations, role assignments, campaign updates, and record edits"
        icon={<Shield className="h-4 w-4" />}
      />

      {error && (
        <AdminErrorBanner
          message={`Failed to load audit logs: ${error}`}
          onRetry={fetchLogs}
        />
      )}

      {/* Filter Bar */}
      <FilterBar
        searchValue={actionFilter}
        onSearchChange={(val) => {
          setActionFilter(val);
          setPage(1);
        }}
        searchPlaceholder="Filter by action name (e.g. campaign.create, user.suspend)..."
        dropdowns={[
          {
            key: 'entity',
            label: 'Module',
            value: entityFilter,
            onChange: (val) => {
              setEntityFilter(val);
              setPage(1);
            },
            options: [
              { label: 'User', value: 'User' },
              { label: 'Application', value: 'Application' },
              { label: 'Donation', value: 'Donation' },
              { label: 'Campaign', value: 'Campaign' },
              { label: 'Content', value: 'Content' },
            ],
          },
        ]}
      />

      {/* Table */}
      <DataTable
        columns={columns}
        data={logs}
        total={total}
        page={page}
        pageSize={pageSize}
        isLoading={isLoading}
        onPageChange={(newPage) => setPage(newPage)}
        onRowClick={(row) => setSelectedLog(row)}
        emptyMessage="No audit records found matching criteria"
      />

      {/* Inspector Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="relative w-full max-w-xl rounded-xl border border-[#263D38] bg-[#122526] shadow-2xl p-6 text-[#CFCAC0] text-xs space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#263D38] pb-3">
              <div>
                <h3
                  className="text-base font-bold text-[#E9DDCA]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Audit Entry Details
                </h3>
                <p className="text-[11px] font-mono text-[#8EA39D]">{selectedLog.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="text-[#8EA39D] hover:text-[#CFCAC0] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#263D38] bg-[#091719] p-3.5 text-xs">
                <div>
                  <span className="text-[#BDA98C] block text-[10px] uppercase tracking-wider">
                    Administrator
                  </span>
                  <span className="font-semibold text-[#CFCAC0]">{selectedLog.actor_email}</span>
                </div>
                <div>
                  <span className="text-[#BDA98C] block text-[10px] uppercase tracking-wider">
                    Action
                  </span>
                  <span className="font-mono font-semibold text-[#E9DDCA]">
                    {selectedLog.action}
                  </span>
                </div>
                <div>
                  <span className="text-[#BDA98C] block text-[10px] uppercase tracking-wider">
                    Module
                  </span>
                  <span className="font-medium text-[#CFCAC0]">{selectedLog.entity_type}</span>
                </div>
                <div>
                  <span className="text-[#BDA98C] block text-[10px] uppercase tracking-wider">
                    Timestamp
                  </span>
                  <span className="text-[#8EA39D]">
                    {new Date(selectedLog.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[#8EA39D] font-semibold block mb-1.5">
                  Metadata &amp; Event Details (JSON)
                </span>
                <pre className="rounded-lg border border-[#263D38] bg-[#091719] p-3.5 font-mono text-[11px] text-[#E9DDCA] max-h-60 overflow-y-auto">
                  {JSON.stringify(selectedLog.details || {}, null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#263D38]">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-lg border border-[#263D38] bg-[#0B1D1F] text-[#CFCAC0] hover:border-[#D8C3A5]/55 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
