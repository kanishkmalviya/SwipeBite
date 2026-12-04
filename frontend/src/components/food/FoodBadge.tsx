interface FoodBadgeProps {
  vegetarian: boolean;
  available?: boolean;
  category?: string;
}

export function FoodBadge({ vegetarian, available, category }: FoodBadgeProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
          vegetarian
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-rose-200 bg-rose-50 text-rose-700'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            vegetarian ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
        />
        {vegetarian ? 'Veg' : 'Non-Veg'}
      </span>

      {category && (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {category}
        </span>
      )}

      {available !== undefined && (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            available
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-200 text-slate-600'
          }`}
        >
          {available ? 'Available' : 'Unavailable'}
        </span>
      )}
    </div>
  );
}
