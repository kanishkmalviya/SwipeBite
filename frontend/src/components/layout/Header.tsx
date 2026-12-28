import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Flame,
  Heart,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Store,
  Truck,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import { useRealtime } from '../../hooks/useRealtime';
import { notificationService } from '../../services/notificationService';
import { Button } from '../common/Button';

function isNotificationPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false;
  const record = payload as Record<string, unknown>;
  const rawType =
    typeof record.eventType === 'string'
      ? record.eventType
      : typeof record.type === 'string'
        ? record.type
        : '';
  if (rawType.toUpperCase().includes('NOTIFICATION')) {
    return true;
  }
  return typeof record.notificationType === 'string' || (typeof record.title === 'string' && typeof record.message === 'string');
}

export function Header() {
  const { isAuthenticated, session, logout } = useAuth();
  const { totalItems } = useCart();
  const { setSidebarOpen, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const loadUnread = useCallback(async () => {
    if (!isAuthenticated || !session) {
      setUnreadCount(0);
      return;
    }
    try {
      const unread = await notificationService.getUnreadNotifications(session.userId);
      setUnreadCount(unread.length);
    } catch {
      setUnreadCount(0);
    }
  }, [isAuthenticated, session]);

  useEffect(() => {
    void loadUnread();
  }, [loadUnread, location.pathname]);

  // Silent real-time notification sync fallback every 15s (works even if SSE reconnects)
  useEffect(() => {
    if (!isAuthenticated || !session) return;
    const timer = window.setInterval(() => {
      void notificationService
        .getUnreadNotifications(session.userId)
        .then((unread) => {
          setUnreadCount((prev) => {
            if (unread.length > prev && unread[0]) {
              showToast(unread[0].title || 'New Notification', 'info', unread[0].message);
            }
            return unread.length;
          });
        })
        .catch(() => {
          // Ignore transient network errors
        });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, session, showToast]);

  useEffect(() => {
    const handleNotificationsUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<{ unreadCount?: number } | undefined>;
      if (typeof customEvent.detail?.unreadCount === 'number') {
        setUnreadCount(customEvent.detail.unreadCount);
      } else {
        void loadUnread();
      }
    };
    window.addEventListener('notifications-updated', handleNotificationsUpdated);
    return () => {
      window.removeEventListener('notifications-updated', handleNotificationsUpdated);
    };
  }, [loadUnread]);

  const handleRealtimeNotification = useCallback(
    (payload?: unknown) => {
      if (!isAuthenticated || !session) return;
      setUnreadCount((prev) => prev + 1);
      if (payload && typeof payload === 'object') {
        const record = payload as Record<string, unknown>;
        const title = typeof record.title === 'string' ? record.title : 'New Notification';
        const message = typeof record.message === 'string' ? record.message : undefined;
        showToast(title, 'info', message);
      }
    },
    [isAuthenticated, session, showToast]
  );

  const handleRealtimeMessage = useCallback(
    (payload: unknown) => {
      if (isNotificationPayload(payload)) {
        handleRealtimeNotification();
      }
    },
    [handleRealtimeNotification]
  );

  useRealtime('notification', handleRealtimeNotification);
  useRealtime('NOTIFICATION', handleRealtimeNotification);
  useRealtime('NEW_NOTIFICATION', handleRealtimeNotification);
  useRealtime('message', handleRealtimeMessage);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-600'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 shadow-sm backdrop-blur-md transition-all duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm shadow-brand-500/30">
              <Flame className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Swipe<span className="text-brand-500">Bite</span>
            </span>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {!isAuthenticated ? (
            <>
              <NavLink to="/" className={navLinkClass}>
                Home
              </NavLink>
              <a
                href="/#how-it-works"
                className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                How It Works
              </a>
            </>
          ) : session?.role === 'CUSTOMER' ? (
            <>
              <NavLink to="/discover" className={navLinkClass}>
                <Flame className="h-4 w-4" />
                Discover
              </NavLink>
              <NavLink to="/favorites" className={navLinkClass}>
                <Heart className="h-4 w-4" />
                Favorites
              </NavLink>
              <NavLink to="/orders" className={navLinkClass}>
                <Package className="h-4 w-4" />
                My Orders
              </NavLink>
            </>
          ) : session?.role === 'ADMIN' ? (
            <NavLink to="/admin/dashboard" className={navLinkClass}>
              <Store className="h-4 w-4" />
              Admin Console
            </NavLink>
          ) : session?.role === 'RESTAURANT' ? (
            <NavLink to="/restaurant/dashboard" className={navLinkClass}>
              <Store className="h-4 w-4" />
              Restaurant Portal
            </NavLink>
          ) : (
            <NavLink to="/delivery/dashboard" className={navLinkClass}>
              <Truck className="h-4 w-4" />
              Delivery Portal
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {!isAuthenticated ? (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </>
          ) : (
            <>
              {session?.role === 'CUSTOMER' && (
                <Link
                  to="/cart"
                  className="relative inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:border-brand-300 hover:text-brand-600 transition-colors"
                  aria-label="View cart"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span className="hidden sm:inline">Cart</span>
                  {totalItems > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-xs font-bold text-white tabular-nums">
                      {totalItems}
                    </span>
                  )}
                </Link>
              )}

              <Link
                to="/profile"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                aria-label={`Notifications (${unreadCount} unread) and Profile`}
                title="Profile & Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white tabular-nums shadow-sm">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/profile"
                className="hidden items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-flex"
              >
                <User className="h-4 w-4 text-slate-500" />
                <span className="max-w-[120px] truncate">{session?.email}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
