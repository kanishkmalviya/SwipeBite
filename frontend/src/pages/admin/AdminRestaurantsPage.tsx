import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Store } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { adminService } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { RestaurantResponse } from '../../types/restaurant.types';
import { formatDateTime } from '../../utils/formatters';

export function AdminRestaurantsPage() {
  const { showToast } = useApp();
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRestaurants = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getRestaurants({
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      });
      setRestaurants(data);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadRestaurants();
  }, [loadRestaurants]);

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const updated = await adminService.updateRestaurantStatus(id, status);
      setRestaurants((prev) => prev.map((r) => (r.id === id ? updated : r)));
      showToast(`Restaurant #${id} marked ${status}`, 'success');
    } catch (err) {
      showToast('Update failed', 'error', handleApiError(err).message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Store className="h-6 w-6 text-brand-500" />
              Restaurant Management
            </h1>
            <p className="text-sm text-slate-500">
              Approve, activate, suspend, or monitor registered restaurants.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadRestaurants()}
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
              placeholder="Search restaurant name, email, or owner ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        {isLoading ? (
          <Loader label="Loading restaurants..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadRestaurants} />
        ) : restaurants.length === 0 ? (
          <EmptyState title="No restaurants found" description="Try adjusting your filters." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {restaurants.map((r) => (
              <div
                key={r.id}
                className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">{r.restaurantName}</h3>
                    <p className="text-xs text-slate-500">
                      ID #{r.id} • Owner #{r.ownerId} • {r.cuisineType}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>

                <p className="text-xs text-slate-600">
                  {r.email} • {r.phoneNumber}
                </p>
                <p className="text-xs text-slate-500">
                  Registered: {formatDateTime(r.createdAt)}
                </p>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {r.status !== 'APPROVED' && r.status !== 'ACTIVE' && (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => void handleStatusChange(r.id, 'APPROVED')}
                    >
                      Approve
                    </Button>
                  )}
                  {r.status !== 'SUSPENDED' && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => void handleStatusChange(r.id, 'SUSPENDED')}
                    >
                      Suspend
                    </Button>
                  )}
                  {r.status !== 'REJECTED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleStatusChange(r.id, 'REJECTED')}
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
