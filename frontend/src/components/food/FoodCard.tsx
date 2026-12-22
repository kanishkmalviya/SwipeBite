import { memo } from 'react';
import { Eye, Plus, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FoodItemResponse } from '../../types/food.types';
import { formatCurrency, resolveFoodImage } from '../../utils/formatters';
import { Button } from '../common/Button';
import { FoodBadge } from './FoodBadge';

interface FoodCardProps {
  food: FoodItemResponse;
  restaurantName?: string;
  onAddToCart?: (food: FoodItemResponse) => void;
  extraAction?: React.ReactNode;
}

export const FoodCard = memo(function FoodCard({
  food,
  restaurantName,
  onAddToCart,
  extraAction,
}: FoodCardProps) {
  return (
    <article className="card-3d group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
      <Link
        to={`/foods/${food.id}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100"
      >
        <img
          src={resolveFoodImage(food.imageUrl)}
          alt={food.foodName}
          loading="lazy"
          decoding="async"
          onError={(event) => {
            event.currentTarget.src = resolveFoodImage('');
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-extrabold text-slate-900 shadow-sm backdrop-blur-xs tabular-nums">
          {formatCurrency(food.price)}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <FoodBadge
          vegetarian={food.vegetarian}
          available={food.available}
          category={food.category}
        />

        <Link to={`/foods/${food.id}`} className="mt-3 block">
          <h3 className="text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
            {food.foodName}
          </h3>
        </Link>

        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Store className="h-3.5 w-3.5 text-slate-400" />
          <span>{restaurantName ?? `Restaurant #${food.restaurantId}`}</span>
        </p>

        <p className="mt-2.5 line-clamp-2 flex-1 text-sm text-slate-600">
          {food.description || 'Freshly prepared dish available on SwipeBite.'}
        </p>

        <div className="mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
          {onAddToCart && (
            <Button
              variant="primary"
              size="sm"
              fullWidth
              disabled={!food.available}
              onClick={() => onAddToCart(food)}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              {food.available ? 'Add to Cart' : 'Unavailable'}
            </Button>
          )}
          <Link to={`/foods/${food.id}`} className="shrink-0">
            <Button variant="outline" size="sm" aria-label={`View ${food.foodName}`}>
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
          {extraAction}
        </div>
      </div>
    </article>
  );
});
