import {
  ClipboardList,
  Compass,
  Flame,
  History,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Store,
  Truck,
  User,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface FooterLinkItem {
  label: string;
  to: string;
  icon: LucideIcon;
  matchHash?: string;
  matchDefaultHashOnPath?: string;
}

const UNAUTHENTICATED_LINKS: FooterLinkItem[] = [
  { label: 'Discover', to: '/discover', icon: Flame },
  { label: 'Orders', to: '/orders', icon: Package },
  { label: 'Partner With Us', to: '/register', icon: Store },
];

const CUSTOMER_LINKS: FooterLinkItem[] = [
  { label: 'Discover', to: '/discover', icon: Flame },
  { label: 'Orders', to: '/orders', icon: Package },
  { label: 'Cart', to: '/cart', icon: ShoppingBag },
  { label: 'Profile', to: '/profile', icon: User },
];

const RESTAURANT_LINKS: FooterLinkItem[] = [
  {
    label: 'Dashboard',
    to: '/restaurant/dashboard',
    icon: LayoutDashboard,
    matchDefaultHashOnPath: '/restaurant/dashboard',
  },
  {
    label: 'Orders',
    to: '/restaurant/dashboard#orders',
    icon: ClipboardList,
    matchHash: '#orders',
  },
  {
    label: 'Menu',
    to: '/restaurant/dashboard#menu',
    icon: Utensils,
    matchHash: '#menu',
  },
  { label: 'Profile', to: '/profile', icon: User },
];

const DELIVERY_PARTNER_LINKS: FooterLinkItem[] = [
  {
    label: 'Available',
    to: '/delivery/dashboard#available',
    icon: Compass,
    matchHash: '#available',
    matchDefaultHashOnPath: '/delivery/dashboard',
  },
  {
    label: 'My Deliveries',
    to: '/delivery/dashboard#my-deliveries',
    icon: Truck,
    matchHash: '#my-deliveries',
  },
  {
    label: 'History',
    to: '/delivery/dashboard#history',
    icon: History,
    matchHash: '#history',
  },
  { label: 'Profile', to: '/profile', icon: User },
];

export function Footer() {
  const { isAuthenticated, session } = useAuth();
  const location = useLocation();

  const links: FooterLinkItem[] = !isAuthenticated
    ? UNAUTHENTICATED_LINKS
    : session?.role === 'RESTAURANT'
      ? RESTAURANT_LINKS
      : session?.role === 'DELIVERY_PARTNER'
        ? DELIVERY_PARTNER_LINKS
        : CUSTOMER_LINKS;

  const getLinkClass = (item: FooterLinkItem) => ({ isActive }: { isActive: boolean }) => {
    let active = isActive;
    if (item.matchHash && item.matchDefaultHashOnPath) {
      active =
        isActive &&
        (location.hash === item.matchHash ||
          (location.pathname === item.matchDefaultHashOnPath && !location.hash));
    } else if (item.matchHash) {
      active = isActive && location.hash === item.matchHash;
    } else if (item.matchDefaultHashOnPath) {
      active =
        isActive &&
        location.pathname === item.matchDefaultHashOnPath &&
        !location.hash;
    }

    return `inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium transition-colors ${
      active ? 'bg-brand-50 text-brand-600 font-semibold' : 'hover:text-slate-900'
    }`;
  };

  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500 text-white">
            <Flame className="h-4 w-4" />
          </span>
          <span className="font-bold text-slate-900">SwipeBite</span>
          <span>— Swipe-first food discovery &amp; delivery</span>
        </div>
        <nav className="flex flex-wrap items-center gap-3 sm:gap-5" aria-label="Footer Navigation">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.label} to={item.to} className={getLinkClass(item)}>
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </footer>
  );
}
