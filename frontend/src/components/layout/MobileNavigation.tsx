import {
  ClipboardList,
  Compass,
  Flame,
  Heart,
  History,
  Package,
  ShoppingBag,
  Store,
  Truck,
  User,
  Utensils,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';

export function MobileNavigation() {
  const { isAuthenticated, session } = useAuth();
  const { totalItems } = useCart();
  const location = useLocation();

  if (!isAuthenticated || !session) {
    return null;
  }

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors ${
      isActive ? 'text-brand-600' : 'text-slate-500'
    }`;

  const hashItemClass =
    (hash: string, defaultWhenNoHash = false) =>
    ({ isActive }: { isActive: boolean }) => {
      const matched =
        isActive && (location.hash === hash || (defaultWhenNoHash && !location.hash));
      return `relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors ${
        matched ? 'text-brand-600' : 'text-slate-500'
      }`;
    };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      aria-label="Mobile Navigation"
    >
      {session.role === 'CUSTOMER' && (
        <>
          <NavLink to="/discover" className={itemClass}>
            <Flame className="h-5 w-5" />
            <span>Discover</span>
          </NavLink>
          <NavLink to="/favorites" className={itemClass}>
            <Heart className="h-5 w-5" />
            <span>Favorites</span>
          </NavLink>
          <NavLink to="/cart" className={itemClass}>
            <div className="relative">
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </div>
            <span>Cart</span>
          </NavLink>
          <NavLink to="/orders" className={itemClass}>
            <Package className="h-5 w-5" />
            <span>Orders</span>
          </NavLink>
          <NavLink to="/profile" className={itemClass}>
            <User className="h-5 w-5" />
            <span>Profile</span>
          </NavLink>
        </>
      )}

      {session.role === 'RESTAURANT' && (
        <>
          <NavLink
            to="/restaurant/dashboard"
            className={hashItemClass('', true)}
          >
            <Store className="h-5 w-5" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/restaurant/dashboard#orders"
            className={hashItemClass('#orders')}
          >
            <ClipboardList className="h-5 w-5" />
            <span>Orders</span>
          </NavLink>
          <NavLink
            to="/restaurant/dashboard#menu"
            className={hashItemClass('#menu')}
          >
            <Utensils className="h-5 w-5" />
            <span>Menu</span>
          </NavLink>
          <NavLink to="/profile" className={itemClass}>
            <User className="h-5 w-5" />
            <span>Profile</span>
          </NavLink>
        </>
      )}

      {session.role === 'DELIVERY_PARTNER' && (
        <>
          <NavLink
            to="/delivery/dashboard#available"
            className={hashItemClass('#available', true)}
          >
            <Compass className="h-5 w-5" />
            <span>Available</span>
          </NavLink>
          <NavLink
            to="/delivery/dashboard#my-deliveries"
            className={hashItemClass('#my-deliveries')}
          >
            <Truck className="h-5 w-5" />
            <span>My Deliveries</span>
          </NavLink>
          <NavLink
            to="/delivery/dashboard#history"
            className={hashItemClass('#history')}
          >
            <History className="h-5 w-5" />
            <span>History</span>
          </NavLink>
          <NavLink to="/profile" className={itemClass}>
            <User className="h-5 w-5" />
            <span>Profile</span>
          </NavLink>
        </>
      )}
    </nav>
  );
}
