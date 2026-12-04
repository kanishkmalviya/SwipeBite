import { NavLink } from 'react-router-dom';
import {
  Flame,
  Heart,
  LogOut,
  Package,
  ShoppingBag,
  Store,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../hooks/useAuth';

export function Sidebar() {
  const { isSidebarOpen, setSidebarOpen } = useApp();
  const { isAuthenticated, session, logout } = useAuth();

  if (!isAuthenticated || !isSidebarOpen) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-600'
        : 'text-slate-700 hover:bg-slate-100'
    }`;

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
        onClick={() => setSidebarOpen(false)}
      />
      <aside className="relative z-10 flex h-full w-72 flex-col bg-white p-5 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-lg font-extrabold text-slate-900">
            Swipe<span className="text-brand-500">Bite</span>
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          {session?.role === 'CUSTOMER' && (
            <>
              <NavLink
                to="/discover"
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Flame className="h-4 w-4" />
                Discover Food
              </NavLink>
              <NavLink
                to="/favorites"
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Heart className="h-4 w-4" />
                Liked Dishes
              </NavLink>
              <NavLink
                to="/cart"
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <ShoppingBag className="h-4 w-4" />
                Cart
              </NavLink>
              <NavLink
                to="/orders"
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Package className="h-4 w-4" />
                My Orders
              </NavLink>
            </>
          )}

          {session?.role === 'RESTAURANT' && (
            <NavLink
              to="/restaurant/dashboard"
              className={linkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <Store className="h-4 w-4" />
              Restaurant Dashboard
            </NavLink>
          )}

          {session?.role === 'DELIVERY_PARTNER' && (
            <NavLink
              to="/delivery/dashboard"
              className={linkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <Truck className="h-4 w-4" />
              Delivery Dashboard
            </NavLink>
          )}

          <NavLink
            to="/profile"
            className={linkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <User className="h-4 w-4" />
            Profile &amp; Notifications
          </NavLink>
        </nav>

        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            logout();
          }}
          className="mt-4 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </aside>
    </div>
  );
}
