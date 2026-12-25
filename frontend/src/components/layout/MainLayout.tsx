import type { ReactNode } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import { BackButton } from '../common/BackButton';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileNavigation } from './MobileNavigation';
import { Sidebar } from './Sidebar';
import { CustomerAssistantWidget } from '../ai/CustomerAssistantWidget';
import { LiquidBackground } from '../common/MotionPrimitives';

export function MainLayout({ children }: { children: ReactNode }) {
  const { toasts, dismissToast } = useApp();
  const { pendingConflict, confirmReplaceCart, dismissConflict } = useCart();
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative flex min-h-screen flex-col bg-surface-cream">
      <LiquidBackground />
      <Header />
      <Sidebar />

      <main className="page-transition-3d flex-1 pb-20 md:pb-10">
        {isAuthenticated && (
          <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
            <BackButton />
          </div>
        )}
        {children}
      </main>

      <Footer />
      <MobileNavigation />
      <CustomerAssistantWidget />

      {/* Toast Stack (positioned top-right so it never overlaps the floating Ask AI button) */}
      <div
        className="pointer-events-none fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-2"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl"
          >
            {toast.variant === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
            ) : toast.variant === 'error' ? (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            ) : (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-500" />
            )}
            <div className="flex-1 text-sm">
              <p className="font-semibold text-slate-900">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-xs text-slate-500">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Single-restaurant Cart Conflict Modal */}
      <Modal
        isOpen={Boolean(pendingConflict)}
        onClose={dismissConflict}
        title="Start a new cart?"
        maxWidthClass="max-w-md"
      >
        {pendingConflict && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Your cart currently contains items from Restaurant #
              {pendingConflict.currentRestaurantId}. SwipeBite orders can only include
              dishes from one restaurant at a time.
            </p>
            <p className="text-sm font-medium text-slate-800">
              Replace your existing cart with{' '}
              <span className="font-bold">{pendingConflict.food.foodName}</span>?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={dismissConflict}>
                Keep Current Cart
              </Button>
              <Button variant="primary" onClick={confirmReplaceCart}>
                Replace Cart
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
