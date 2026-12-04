import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/auth.types';

function getRoleFallbackPath(role?: UserRole): string {
  switch (role) {
    case 'CUSTOMER':
      return '/discover';
    case 'RESTAURANT':
      return '/restaurant/dashboard';
    case 'DELIVERY_PARTNER':
      return '/delivery/dashboard';
    default:
      return '/';
  }
}

export function BackButton() {
  const navigate = useNavigate();
  const { session } = useAuth();

  const handleBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    const hasInAppHistory =
      typeof historyState?.idx === 'number'
        ? historyState.idx > 0
        : window.history.length > 1;

    if (hasInAppHistory) {
      navigate(-1);
    } else {
      navigate(getRoleFallbackPath(session?.role), { replace: true });
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
    >
      <ArrowLeft className="h-4 w-4" />
      <span>Back</span>
    </button>
  );
}
