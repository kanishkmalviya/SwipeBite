import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Store,
  Truck,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { RoleAssistantWidget } from '../ai/RoleAssistantWidget';
import { aiService } from '../../services/aiService';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/restaurants', label: 'Restaurant Management', icon: Store },
  { to: '/admin/foods', label: 'Food Management', icon: Utensils },
  { to: '/admin/orders', label: 'Order Management', icon: Package },
  { to: '/admin/payments', label: 'Payment Management', icon: CreditCard },
  { to: '/admin/deliveries', label: 'Delivery Management', icon: Truck },
  { to: '/admin/analytics', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/profile', label: 'Admin Profile & Security', icon: ShieldCheck },
] as const;

export function AdminLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-500">
              SwipeBite
            </p>
            <h2 className="text-lg font-extrabold text-slate-900">Admin Console</h2>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close admin sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-6 flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        {navContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="page-transition-3d min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm"
          >
            <Menu className="h-4 w-4" />
            Admin Menu
          </button>
        </div>
        {children}
      </div>
      <RoleAssistantWidget
        title="Admin AI Assistant"
        subtitle="MCP-powered live business analytics"
        welcomeMessage="Hi Admin! Ask me about revenue, orders, top restaurants, payments, or deliveries."
        quickPrompts={[
          'What is our total revenue and collected payments?',
          'Show order status summary and cancellation rate',
          'Which restaurants have the most orders?',
        ]}
        accentBgClass="bg-slate-900 hover:bg-slate-800"
        onSend={aiService.sendAdminMessage}
      />
    </div>
  );
}
