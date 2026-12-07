import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Loader } from '../components/common/Loader';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { AdminAnalyticsPage } from '../pages/admin/AdminAnalyticsPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminDeliveriesPage } from '../pages/admin/AdminDeliveriesPage';
import { AdminFoodsPage } from '../pages/admin/AdminFoodsPage';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage';
import { AdminPaymentsPage } from '../pages/admin/AdminPaymentsPage';
import { AdminProfilePage } from '../pages/admin/AdminProfilePage';
import { AdminRestaurantsPage } from '../pages/admin/AdminRestaurantsPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';

const HomePage = lazy(() =>
  import('../pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DiscoverPage = lazy(() =>
  import('../pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const FoodDetailsPage = lazy(() =>
  import('../pages/FoodDetailsPage').then((m) => ({ default: m.FoodDetailsPage }))
);
const FavoritesPage = lazy(() =>
  import('../pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const CartPage = lazy(() =>
  import('../pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('../pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const PaymentPage = lazy(() =>
  import('../pages/PaymentPage').then((m) => ({ default: m.PaymentPage }))
);
const OrderSuccessPage = lazy(() =>
  import('../pages/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const MyOrdersPage = lazy(() =>
  import('../pages/MyOrdersPage').then((m) => ({ default: m.MyOrdersPage }))
);
const OrderDetailsPage = lazy(() =>
  import('../pages/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage }))
);
const TrackOrderPage = lazy(() =>
  import('../pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const RestaurantDashboardPage = lazy(() =>
  import('../pages/RestaurantDashboardPage').then((m) => ({
    default: m.RestaurantDashboardPage,
  }))
);
const DeliveryDashboardPage = lazy(() =>
  import('../pages/DeliveryDashboardPage').then((m) => ({
    default: m.DeliveryDashboardPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

export function AppRoutes() {
  return (
    <Suspense fallback={<Loader fullPage label="Loading page..." />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/discover"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <DiscoverPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/favorites"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <FavoritesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/foods/:id"
          element={
            <ProtectedRoute>
              <FoodDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cart"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/:orderId"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <PaymentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:orderId/success"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <OrderSuccessPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <MyOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <OrderDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id/track"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'RESTAURANT', 'DELIVERY_PARTNER']}>
              <TrackOrderPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/restaurant/dashboard"
          element={
            <ProtectedRoute allowedRoles={['RESTAURANT']}>
              <RestaurantDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/restaurants"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminRestaurantsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/foods"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminFoodsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payments"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminPaymentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/deliveries"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDeliveriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery/dashboard"
          element={
            <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
              <DeliveryDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
