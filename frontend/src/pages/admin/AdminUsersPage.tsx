import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Users } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../hooks/useAuth';
import { adminService, type AdminUserResponse } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import { formatDateTime } from '../../utils/formatters';

const PAGE_SIZE = 10;

export function AdminUsersPage() {
  const { session } = useAuth();
  const { showToast } = useApp();
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getUsers({
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      });
      setUsers(data);
      setPage(1);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleStatusChange = async (
    user: AdminUserResponse,
    nextStatus: 'ACTIVE' | 'BLOCKED' | 'INACTIVE'
  ) => {
    try {
      const updated = await adminService.updateUserStatus(user.id, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      showToast(`User #${user.id} marked ${nextStatus}`, 'success');
    } catch (err) {
      showToast('Status update failed', 'error', handleApiError(err).message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const paginated = useMemo(
    () => users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [users, page]
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Users className="h-6 w-6 text-brand-500" />
              User Management
            </h1>
            <p className="text-sm text-slate-500">
              View and manage Customer, Restaurant, and Delivery Partner accounts.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadUsers()}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        </div>

        <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, email, or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Roles</option>
            <option value="CUSTOMER">CUSTOMER</option>
            <option value="RESTAURANT">RESTAURANT</option>
            <option value="DELIVERY_PARTNER">DELIVERY_PARTNER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="BLOCKED">BLOCKED</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        {isLoading ? (
          <Loader label="Loading users..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadUsers} />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" description="Try adjusting your search or filters." />
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((u) => {
                  const status = u.status ?? 'ACTIVE';
                  const isSelf = u.id === session?.userId;
                  const isAdmin = u.role === 'ADMIN';
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.mobileNumber}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.role} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {!isSelf && !isAdmin && (
                          <>
                            {status !== 'ACTIVE' && (
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => void handleStatusChange(u, 'ACTIVE')}
                              >
                                Activate
                              </Button>
                            )}
                            {status !== 'BLOCKED' && (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => void handleStatusChange(u, 'BLOCKED')}
                              >
                                Block
                              </Button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs font-semibold text-slate-600">
                <span>
                  Page {page} of {totalPages} ({users.length} users)
                </span>
                <div className="space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
