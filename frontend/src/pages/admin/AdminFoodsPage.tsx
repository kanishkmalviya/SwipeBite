import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Trash2, Utensils } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { useApp } from '../../context/AppContext';
import { adminService } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { FoodItemResponse } from '../../types/food.types';
import { formatCurrency } from '../../utils/formatters';

export function AdminFoodsPage() {
  const { showToast } = useApp();
  const [foods, setFoods] = useState<FoodItemResponse[]>([]);
  const [search, setSearch] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFoods = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getFoods({
        available: availFilter === '' ? undefined : availFilter === 'true',
        search: search.trim() || undefined,
      });
      setFoods(data);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [availFilter, search]);

  useEffect(() => {
    void loadFoods();
  }, [loadFoods]);

  const handleToggle = async (food: FoodItemResponse) => {
    try {
      const updated = await adminService.updateFoodAvailability(food.id, !food.available);
      setFoods((prev) => prev.map((f) => (f.id === food.id ? updated : f)));
      showToast(`${updated.foodName} marked ${updated.available ? 'Available' : 'Unavailable'}`, 'info');
    } catch (err) {
      showToast('Update failed', 'error', handleApiError(err).message);
    }
  };

  const handleDelete = async (food: FoodItemResponse) => {
    try {
      await adminService.deleteFood(food.id);
      setFoods((prev) => prev.filter((f) => f.id !== food.id));
      showToast(`Removed ${food.foodName}`, 'info');
    } catch (err) {
      showToast('Delete failed', 'error', handleApiError(err).message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Utensils className="h-6 w-6 text-brand-500" />
              Food Management
            </h1>
            <p className="text-sm text-slate-500">
              Monitor listed food items, availability, and restaurant associations.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadFoods()}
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
              placeholder="Search food name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={availFilter}
            onChange={(e) => setAvailFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Availability</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </div>

        {isLoading ? (
          <Loader label="Loading food catalog..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadFoods} />
        ) : foods.length === 0 ? (
          <EmptyState title="No food items found" description="Try adjusting your filters." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {foods.map((food) => (
              <div
                key={food.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-900">{food.foodName}</h3>
                    <span className="font-extrabold text-brand-600 tabular-nums">
                      {formatCurrency(food.price)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Restaurant #{food.restaurantId} • {food.category} •{' '}
                    {food.vegetarian ? 'Veg' : 'Non-Veg'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void handleToggle(food)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      food.available
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {food.available ? 'Available' : 'Unavailable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(food)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    title="Remove listing"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
