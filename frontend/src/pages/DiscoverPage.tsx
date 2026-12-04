import { useCallback, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Flame,
  Heart,
  Leaf,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { SwipeableFoodCard } from '../components/food/SwipeableFoodCard';
import { useApp } from '../context/AppContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../hooks/useAuth';
import { useSwipe } from '../hooks/useSwipe';
import type { SwipeDirection } from '../types/swipe.types';

export function DiscoverPage() {
  const { session } = useAuth();
  const { showToast } = useApp();
  const { addToCart, totalItems } = useCart();

  const {
    deck,
    selectedSwipes,
    categories,
    selectedCategory,
    setSelectedCategory,
    vegOnly,
    setVegOnly,
    isLoading,
    isSubmitting,
    error,
    actionError,
    clearActionError,
    submitSwipe,
    resetSkipped,
    reload,
  } = useSwipe(session?.userId ?? null);

  const topCard = deck[0] ?? null;

  const handleAction = useCallback(
    async (direction: SwipeDirection) => {
      if (!topCard || isSubmitting) return;
      if (direction === 'RIGHT') {
        const added = addToCart(topCard.food, 1);
        if (added) {
          showToast(
            `Added ${topCard.food.foodName} to Cart`,
            'success',
            'Swipe right adds directly to your cart.'
          );
        }
      }
      await submitSwipe(topCard.food, direction);
    },
    [topCard, isSubmitting, addToCart, submitSwipe, showToast]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!topCard || isSubmitting) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        void handleAction('RIGHT');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        void handleAction('LEFT');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topCard, isSubmitting, handleAction]);

  if (isLoading) {
    return <Loader fullPage label="Loading fresh dishes for your deck..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <ErrorState
          title="Could not load discovery deck"
          message={error}
          onRetry={reload}
        />
      </div>
    );
  }

  const visibleStack = deck.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <Flame className="h-7 w-7 text-brand-500" />
            Discover Food
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Swipe right to save to favorites, left to skip.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/favorites">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Heart className="h-4 w-4 text-brand-500" />}
            >
              Favorites ({selectedSwipes.length})
            </Button>
          </Link>
          {totalItems > 0 && (
            <Link to="/cart">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<ShoppingBag className="h-4 w-4" />}
              >
                Cart ({totalItems})
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setVegOnly((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
            vegOnly
              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
          }`}
        >
          <Leaf className="h-3.5 w-3.5" />
          Veg Only
        </button>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                selectedCategory === category
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              {category === 'ALL' ? 'All Categories' : category}
            </button>
          ))}
        </div>
      </div>

      {/* Transient Action Error */}
      {actionError && (
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          role="alert"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={clearActionError}
            className="font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Swipe Deck Stage */}
      <div className="mt-6 flex flex-col items-center">
        {deck.length === 0 ? (
          <div className="w-full max-w-md">
            <EmptyState
              icon={<Flame className="h-7 w-7" />}
              title="You've reached the end of this deck"
              description="All available matching dishes have been swiped. Reset skipped dishes, adjust filters, or review your liked favorites."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetSkipped}
                    leftIcon={<RotateCcw className="h-4 w-4" />}
                  >
                    Show Skipped Again
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={reload}
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                  >
                    Refresh Menu
                  </Button>
                  <Link to="/favorites">
                    <Button variant="primary" size="sm">
                      View Favorites
                    </Button>
                  </Link>
                </div>
              }
            />
          </div>
        ) : (
          <>
            <div className="relative h-[470px] w-full max-w-[390px] sm:h-[510px]">
              <AnimatePresence>
                {[...visibleStack].reverse().map((entry, revIdx) => {
                  const stackIndex = visibleStack.length - 1 - revIdx;
                  return (
                    <SwipeableFoodCard
                      key={entry.food.id}
                      food={entry.food}
                      restaurantName={entry.restaurantName}
                      ownerId={entry.ownerId}
                      isTop={stackIndex === 0}
                      stackIndex={stackIndex}
                      disabled={isSubmitting}
                      onSwipe={handleAction}
                    />
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Tactile Action Controls */}
            <div className="mt-7 flex items-center justify-center gap-5">
              <button
                type="button"
                disabled={!topCard || isSubmitting}
                onClick={() => void handleAction('LEFT')}
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-rose-200 bg-white text-rose-500 shadow-card transition-all hover:scale-105 hover:border-rose-400 hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Skip dish (Left swipe)"
                title="Skip (Left arrow)"
              >
                <X className="h-7 w-7" />
              </button>

              {topCard && (
                <button
                  type="button"
                  disabled={isSubmitting || !topCard.food.available}
                  onClick={() => {
                    const added = addToCart(topCard.food, 1);
                    if (added) {
                      showToast(
                        `${topCard.food.foodName} added to cart`,
                        'success'
                      );
                    }
                  }}
                  className="inline-flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-xs hover:border-brand-300 hover:text-brand-600 disabled:opacity-50"
                  title="Add current dish directly to cart"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Quick Add
                </button>
              )}

              <button
                type="button"
                disabled={!topCard || isSubmitting}
                onClick={() => void handleAction('RIGHT')}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 transition-all hover:scale-105 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Like dish (Right swipe)"
                title="Like (Right arrow)"
              >
                <Heart className="h-7 w-7 fill-white" />
              </button>
            </div>

            <p className="mt-3 text-xs font-medium text-slate-400">
              {deck.length} {deck.length === 1 ? 'dish' : 'dishes'} remaining in deck •
              Tip: Use ← and → keys
            </p>
          </>
        )}
      </div>
    </div>
  );
}
