import { useState, useEffect, useCallback } from 'react';
import { Users, UserCheck, ShieldCheck, Ban, Eye } from 'lucide-react';
import { DataTable, Column } from '../../components/DataTable';
import { FilterBar } from '../../components/FilterBar';
import { StatusPill } from '../../components/StatusPill';
import { StatCard } from '../../components/StatCard';
import { ExportButton } from '../../components/ExportButton';
import { AdminPageHeader, AdminErrorBanner } from '../../components/AdminUi';
import { UserDrawer } from './UserDrawer';
import { AdminUser, adminApi } from '../../api/adminApi';

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(25);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [systemRoleFilter, setSystemRoleFilter] = useState<string>('');

  // Selected user for drawer
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await adminApi.listUsers({
        q: search || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        systemRole: systemRoleFilter || undefined,
        page,
        pageSize,
      });
      setUsers(res.data || []);
      setTotal(res.meta?.count || 0);
    } catch (err: any) {
      console.error('Failed to load users:', err);
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to fetch users from database.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, search, roleFilter, statusFilter, systemRoleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const activeOnPage = users.filter((u) => (u.status || 'active') === 'active').length;
  const suspendedOnPage = users.filter((u) => u.status === 'suspended').length;
  const privilegedOnPage = users.filter(
    (u) =>
      u.systemRole === 'superadmin' ||
      u.systemRole === 'staff' ||
      u.role === 'super_admin' ||
      u.role === 'admin'
  ).length;

  const columns: Column<AdminUser>[] = [
    {
      header: 'Name',
      cell: (row) => {
        const displayName =
          row.name || `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'User';
        return (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#172D2C] text-[#E9DDCA] font-bold text-xs border border-[#D8C3A5]/35">
              {(displayName || row.email)[0].toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-[#CFCAC0]">{displayName}</div>
              <div className="text-[10px] text-[#BDA98C] font-mono">ID: {row.id.slice(0, 8)}...</div>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Email',
      accessorKey: 'email',
      className: 'text-[#8EA39D]',
    },
    {
      header: 'Phone',
      cell: (row) => row.phone || <span className="text-[#BDA98C]">—</span>,
    },
    {
      header: 'Registration Role',
      cell: (row) => (
        <span className="inline-flex items-center rounded-full border border-[#263D38] bg-[#172D2C] px-2.5 py-0.5 text-xs font-medium capitalize text-[#E9DDCA]">
          {row.registrationRole || row.role}
        </span>
      ),
    },
    {
      header: 'System Role',
      cell: (row) => (
        <StatusPill
          status={row.systemRole || (row.role === 'super_admin' ? 'superadmin' : 'user')}
          size="sm"
        />
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusPill status={row.status || 'active'} size="sm" />,
    },
    {
      header: 'Created Date',
      cell: (row) => (
        <span className="text-[#8EA39D] text-xs">
          {new Date(row.createdAt).toLocaleDateString('en-IN')}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'w-20 text-right',
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedUser(row);
            setIsDrawerOpen(true);
          }}
          title="View user details"
          className="inline-flex items-center justify-center rounded-lg border border-[#263D38] bg-[#0B1D1F] p-1.5 text-[#8EA39D] hover:text-[#E9DDCA] hover:border-[#D8C3A5]/50 transition-colors cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Platform Users"
        subtitle="Manage registered interns, donors, volunteers, and administrative staff"
      />

      {error && (
        <AdminErrorBanner
          message={`Failed to load users: ${error}`}
          onRetry={fetchUsers}
        />
      )}

      {/* User Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Users"
          value={total}
          subtitle="Matching active filters"
          icon={Users}
          accentColor="gold"
        />
        <StatCard
          title="Active Accounts"
          value={activeOnPage}
          subtitle="On current page"
          icon={UserCheck}
          accentColor="emerald"
        />
        <StatCard
          title="Staff & Admin"
          value={privilegedOnPage}
          subtitle="Console privileges"
          icon={ShieldCheck}
          accentColor="amber"
        />
        <StatCard
          title="Suspended"
          value={suspendedOnPage}
          subtitle="Restricted access"
          icon={Ban}
          accentColor="rose"
        />
      </div>

      {/* Filter Bar with Search, Dropdowns, and Export Button */}
      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search name, email, phone..."
        dropdowns={[
          {
            key: 'role',
            label: 'Role',
            value: roleFilter,
            onChange: (val) => {
              setRoleFilter(val);
              setPage(1);
            },
            options: [
              { label: 'Volunteer', value: 'volunteer' },
              { label: 'Internship', value: 'internship' },
              { label: 'Donor', value: 'donor' },
            ],
          },
          {
            key: 'systemRole',
            label: 'System Access',
            value: systemRoleFilter,
            onChange: (val) => {
              setSystemRoleFilter(val);
              setPage(1);
            },
            options: [
              { label: 'User', value: 'user' },
              { label: 'Staff', value: 'staff' },
              { label: 'Superadmin', value: 'superadmin' },
            ],
          },
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
            options: [
              { label: 'Active', value: 'active' },
              { label: 'Suspended', value: 'suspended' },
            ],
          },
        ]}
        actions={
          <ExportButton
            entity="users"
            params={{
              q: search,
              role: roleFilter,
              status: statusFilter,
              systemRole: systemRoleFilter,
            }}
          />
        }
      />

      {/* Users Data Table */}
      <DataTable
        columns={columns}
        data={users}
        total={total}
        page={page}
        pageSize={pageSize}
        isLoading={isLoading}
        onPageChange={(newPage) => setPage(newPage)}
        onRowClick={(row) => {
          setSelectedUser(row);
          setIsDrawerOpen(true);
        }}
        emptyMessage="No users found matching current filters"
      />

      {/* Detail & Action Drawer */}
      <UserDrawer
        user={selectedUser}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onRefresh={fetchUsers}
      />
    </div>
  );
}
