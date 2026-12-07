import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/auth.types';
import { Loader } from './Loader';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function getHomePathForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'RESTAURANT') return '/restaurant/dashboard';
  if (role === 'DELIVERY_PARTNER') return '/delivery/dashboard';
  return '/discover';
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing, session } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <Loader fullPage label="Checking your session..." />;
  }

  if (!isAuthenticated || !session) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return <Navigate to={getHomePathForRole(session.role)} replace />;
  }

  return <>{children}</>;
}
