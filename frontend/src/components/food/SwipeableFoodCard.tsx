import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { Info, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FoodItemResponse } from '../../types/food.types';
import type { SwipeDirection } from '../../types/swipe.types';
import { formatCurrency, resolveFoodImage } from '../../utils/formatters';
import { FoodBadge } from './FoodBadge';

interface SwipeableFoodCardProps {
  food: FoodItemResponse;
  restaurantName: string;
  ownerId?: number;
  isTop: boolean;
  stackIndex: number;
  disabled: boolean;
  onSwipe: (direction: SwipeDirection) => void;
}

const SWIPE_THRESHOLD = 110;

export function SwipeableFoodCard({
  food,
  restaurantName,
  ownerId,
  isTop,
  stackIndex,
  disabled,
  onSwipe,
}: SwipeableFoodCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 0, 260], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [35, 130], [0, 1]);
  const skipOpacity = useTransform(x, [-130, -35], [1, 0]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (disabled || !isTop) return;
    if (info.offset.x > SWIPE_THRESHOLD || info.velocity.x > 500) {
      onSwipe('RIGHT');
    } else if (info.offset.x < -SWIPE_THRESHOLD || info.velocity.x < -500) {
      onSwipe('LEFT');
    }
  };

  const scaleOffset = 1 - Math.min(stackIndex, 2) * 0.04;
  const translateY = Math.min(stackIndex, 2) * 12;

  return (
    <motion.div
      style={
        isTop
          ? { x, rotate, touchAction: 'pan-y', willChange: 'transform' }
          : { scale: scaleOffset, y: translateY, willChange: 'transform' }
      }
      drag={isTop && !disabled ? 'x' : false}
      dragSnapToOrigin
      dragElastic={0.75}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.96, opacity: 0, y: 12 }}
      animate={{
        scale: scaleOffset,
        y: translateY,
        opacity: 1,
      }}
      exit={{
        x: x.get() >= 0 ? 340 : -340,
        rotate: x.get() >= 0 ? 14 : -14,
        opacity: 0,
        transition: { duration: 0.16, ease: 'easeOut' },
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className={`absolute inset-0 select-none overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white shadow-swipe ${
        isTop ? 'z-30 cursor-grab active:cursor-grabbing' : stackIndex === 1 ? 'z-20' : 'z-10'
      }`}
    >
      {/* Visual Swipe Stamps */}
      {isTop && (
        <>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute left-6 top-6 z-20 -rotate-12 rounded-2xl border-4 border-emerald-500 bg-emerald-500/20 px-4 py-1.5"
          >
            <span className="text-2xl font-black tracking-widest text-emerald-500">
              LIKE
            </span>
          </motion.div>

          <motion.div
            style={{ opacity: skipOpacity }}
            className="pointer-events-none absolute right-6 top-6 z-20 rotate-12 rounded-2xl border-4 border-rose-500 bg-rose-500/20 px-4 py-1.5"
          >
            <span className="text-2xl font-black tracking-widest text-rose-500">
              SKIP
            </span>
          </motion.div>
        </>
      )}

      {/* Dish Image */}
      <div className="relative h-[58%] w-full bg-slate-100">
        <img
          src={resolveFoodImage(food.imageUrl)}
          alt={food.foodName}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={(event) => {
            event.currentTarget.src = resolveFoodImage('');
          }}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />

        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white">
              <Store className="h-3.5 w-3.5 text-brand-300" />
              <span className="truncate">{restaurantName}</span>
            </span>
          </div>
          <span className="shrink-0 rounded-2xl bg-white px-3.5 py-1.5 text-base font-extrabold text-slate-900 shadow-md tabular-nums">
            {formatCurrency(food.price)}
          </span>
        </div>
      </div>

      {/* Dish Details */}
      <div className="flex h-[42%] flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl line-clamp-1">
              {food.foodName}
            </h2>
            <Link
              to={`/foods/${food.id}`}
              onPointerDown={(e) => e.stopPropagation()}
              className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-brand-600"
              aria-label={`View details for ${food.foodName}`}
              title="Dish details"
            >
              <Info className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <FoodBadge vegetarian={food.vegetarian} category={food.category} />
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              Restaurant ID: #{food.restaurantId}
            </span>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              Owner ID: #{ownerId ?? '—'}
            </span>
          </div>

          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {food.description || 'Prepared fresh to order. Swipe right to save and add to your cravings.'}
          </p>
        </div>

        <p className="text-xs font-medium text-slate-400">
          Drag card right to like, left to skip
        </p>
      </div>
    </motion.div>
  );
}
