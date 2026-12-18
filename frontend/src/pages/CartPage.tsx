import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { OrderSummary } from '../components/order/OrderSummary';
import { useCart } from '../context/CartContext';
import { formatCurrency, resolveFoodImage } from '../utils/formatters';

export function CartPage() {
  const {
    items,
    restaurantId,
    subtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Your Cart
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review selected dishes before confirming your delivery address.
          </p>
        </div>

        {items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearCart}
            leftIcon={<Trash2 className="h-4 w-4 text-rose-500" />}
          >
            Clear Cart
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your cart is empty"
          description="Swipe right on dishes in Discover or add items from your Liked Dishes to start an order."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/discover">
                <Button variant="primary">Discover Food</Button>
              </Link>
              <Link to="/favorites">
                <Button variant="outline">View Favorites</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.food.id}
                className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5"
              >
                <img
                  src={resolveFoodImage(item.food.imageUrl)}
                  alt={item.food.foodName}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.src = resolveFoodImage('');
                  }}
                  className="h-24 w-full rounded-2xl object-cover sm:w-28 shrink-0 bg-slate-100"
                />

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/foods/${item.food.id}`}
                    className="text-base font-bold text-slate-900 hover:text-brand-600"
                  >
                    {item.food.foodName}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.food.category} • {item.food.vegetarian ? 'Veg' : 'Non-Veg'}
                  </p>
                  <p className="mt-2 text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(item.food.price)} each
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food.id, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white"
                      aria-label={`Decrease quantity of ${item.food.foodName}`}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-9 text-center text-sm font-bold text-slate-900 tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food.id, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white"
                      aria-label={`Increase quantity of ${item.food.foodName}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {formatCurrency(item.food.price * item.quantity)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.food.id)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Remove ${item.food.foodName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-4">
            <OrderSummary
              items={items}
              subtotal={subtotal}
              restaurantId={restaurantId}
            />
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => navigate('/checkout')}
              rightIcon={<ArrowRight className="h-5 w-5" />}
            >
              Proceed to Checkout
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
