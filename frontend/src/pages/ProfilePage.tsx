import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, Check, MapPin, Plus, Trash2, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/Loader';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useRealtime } from '../hooks/useRealtime';
import { handleApiError } from '../services/api/apiErrorHandler';
import { notificationService } from '../services/notificationService';
import { userService } from '../services/userService';
import type { NotificationResponse } from '../types/delivery.types';
import type { AddressResponse, UserResponse } from '../types/user.types';
import {
  formatAddress,
  formatDateTime,
  isDefaultAddress,
} from '../utils/formatters';
import {
  addressSchema,
  profileUpdateSchema,
  type AddressFormValues,
  type ProfileUpdateFormValues,
} from '../utils/validators';

function notifyHeaderUnreadCount(list: NotificationResponse[]) {
  const unreadCount = list.filter((item) => !(item.isRead ?? item.read)).length;
  window.dispatchEvent(
    new CustomEvent('notifications-updated', { detail: { unreadCount } })
  );
}

export function ProfilePage() {
  const { session, userProfile, refreshProfile } = useAuth();
  const { showToast } = useApp();

  const [loadedUser, setLoadedUser] = useState<UserResponse | null>(userProfile);
  const [profileLoadWarning, setProfileLoadWarning] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddAddressOpen, setIsAddAddressOpen] = useState(false);

  const isCustomer = session?.role === 'CUSTOMER';

  const profileForm = useForm<ProfileUpdateFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: userProfile?.name ?? '',
      email: userProfile?.email ?? session?.email ?? '',
      mobileNumber: userProfile?.mobileNumber ?? '',
    },
  });

  const addressForm = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      houseNumber: '',
      street: '',
      area: '',
      city: '',
      state: '',
      pincode: '',
      addressType: 'HOME',
      default: false,
    },
  });

  useEffect(() => {
    const source = loadedUser ?? userProfile;
    if (source) {
      profileForm.reset({
        name: source.name,
        email: source.email,
        mobileNumber: source.mobileNumber,
      });
    } else if (session?.email) {
      profileForm.reset({
        name: '',
        email: session.email,
        mobileNumber: '',
      });
    }
  }, [loadedUser, userProfile, session?.email, profileForm]);

  const loadData = useCallback(async () => {
    if (!session?.userId) return;
    setIsLoading(true);
    setProfileLoadWarning(null);
    try {
      const userPromise = userService
        .getUserById(session.userId)
        .then((user) => {
          setLoadedUser(user);
          return user;
        })
        .catch((err) => {
          setProfileLoadWarning(handleApiError(err).message);
          return null;
        });

      const notifPromise = notificationService
        .getUserNotifications(session.userId)
        .catch(() => [] as NotificationResponse[]);

      if (isCustomer) {
        const [, addrList, notifList] = await Promise.all([
          userPromise,
          userService.getAddresses(session.userId).catch(() => [] as AddressResponse[]),
          notifPromise,
        ]);
        setAddresses(addrList);
        setNotifications(notifList);
        notifyHeaderUnreadCount(notifList);
      } else {
        const [, notifList] = await Promise.all([userPromise, notifPromise]);
        setNotifications(notifList);
        notifyHeaderUnreadCount(notifList);
      }
    } finally {
      setIsLoading(false);
    }
  }, [session?.userId, isCustomer]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const refreshNotificationsOnly = useCallback(async () => {
    if (!session?.userId) return;
    try {
      const notifList = await notificationService.getUserNotifications(session.userId);
      setNotifications(notifList);
      notifyHeaderUnreadCount(notifList);
    } catch {
      // Ignore background refresh failure
    }
  }, [session?.userId]);

  useRealtime('notification', refreshNotificationsOnly);
  useRealtime('NOTIFICATION', refreshNotificationsOnly);
  useRealtime('NEW_NOTIFICATION', refreshNotificationsOnly);

  const onSaveProfile = async (values: ProfileUpdateFormValues) => {
    if (!session?.userId) return;
    try {
      const updated = await userService.updateUser(session.userId, values);
      setLoadedUser(updated);
      setProfileLoadWarning(null);
      profileForm.reset({
        name: updated.name,
        email: updated.email,
        mobileNumber: updated.mobileNumber,
      });
      await refreshProfile();
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast('Update failed', 'error', handleApiError(err).message);
    }
  };

  const onAddAddress = async (values: AddressFormValues) => {
    if (!session?.userId) return;
    try {
      const created = await userService.addAddress(session.userId, values);
      setAddresses((prev) => [...prev, created]);
      addressForm.reset();
      setIsAddAddressOpen(false);
      showToast('Address added', 'success');
    } catch (err) {
      showToast('Could not add address', 'error', handleApiError(err).message);
    }
  };

  const handleDeleteAddress = async (addressId: number) => {
    if (!session?.userId) return;
    try {
      await userService.deleteAddress(session.userId, addressId);
      setAddresses((prev) => prev.filter((item) => item.id !== addressId));
      showToast('Address deleted', 'info');
    } catch (err) {
      showToast('Could not delete address', 'error', handleApiError(err).message);
    }
  };

  const handleMarkNotificationRead = async (notifId: number) => {
    try {
      const updated = await notificationService.markAsRead(notifId);
      setNotifications((prev) => {
        const next = prev.map((item) => (item.id === notifId ? updated : item));
        notifyHeaderUnreadCount(next);
        return next;
      });
    } catch (err) {
      showToast('Error', 'error', handleApiError(err).message);
    }
  };

  const handleDeleteNotification = async (notifId: number) => {
    try {
      await notificationService.deleteNotification(notifId);
      setNotifications((prev) => {
        const next = prev.filter((item) => item.id !== notifId);
        notifyHeaderUnreadCount(next);
        return next;
      });
    } catch (err) {
      showToast('Error', 'error', handleApiError(err).message);
    }
  };

  if (isLoading) {
    return <Loader fullPage label="Loading your profile..." />;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          <User className="h-7 w-7 text-brand-500" />
          Profile &amp; Notifications
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your SwipeBite account details and recent activity alerts.
        </p>
      </div>

      {/* Account Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Account Info</h2>
            <p className="text-xs text-slate-500">
              User ID: #{session?.userId}
              {loadedUser?.createdAt && (
                <> • Member since {formatDateTime(loadedUser.createdAt)}</>
              )}
            </p>
          </div>
          <StatusBadge status={loadedUser?.role ?? session?.role} />
        </div>

        {profileLoadWarning && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
            Could not load full profile details ({profileLoadWarning}). Showing session info.
          </div>
        )}

        <form
          onSubmit={profileForm.handleSubmit(onSaveProfile)}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <Input
            label="Full Name"
            error={profileForm.formState.errors.name?.message}
            {...profileForm.register('name')}
          />
          <Input
            label="Email"
            type="email"
            error={profileForm.formState.errors.email?.message}
            {...profileForm.register('email')}
          />
          <Input
            label="Mobile Number"
            error={profileForm.formState.errors.mobileNumber?.message}
            {...profileForm.register('mobileNumber')}
          />
          <div className="sm:col-span-3 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={profileForm.formState.isSubmitting}
            >
              Save Profile Changes
            </Button>
          </div>
        </form>
      </section>

      {/* Customer Saved Addresses */}
      {isCustomer && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <MapPin className="h-5 w-5 text-brand-500" />
              Saved Delivery Addresses
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddAddressOpen(true)}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Address
            </Button>
          </div>

          {addresses.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No saved addresses yet.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                        {addr.addressType || 'Address'}
                      </span>
                      {isDefaultAddress(addr) && (
                        <span className="text-[11px] font-bold text-brand-600">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-700">
                      {formatAddress(addr)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Notifications */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
        <h2 className="flex items-center gap-2 border-b border-slate-100 pb-4 text-lg font-extrabold text-slate-900">
          <Bell className="h-5 w-5 text-brand-500" />
          Notifications
        </h2>

        {notifications.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No notifications yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {notifications.map((notif) => {
              const read = Boolean(notif.isRead ?? notif.read);
              return (
                <div
                  key={notif.id}
                  className={`flex items-start justify-between gap-4 py-3.5 ${
                    read ? 'opacity-70' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {notif.title}
                      </span>
                      {!read && (
                        <span className="h-2 w-2 rounded-full bg-brand-500" />
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{notif.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDateTime(notif.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {!read && (
                      <button
                        type="button"
                        onClick={() => void handleMarkNotificationRead(notif.id)}
                        className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                        title="Mark as read"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteNotification(notif.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete notification"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        isOpen={isAddAddressOpen}
        onClose={() => setIsAddAddressOpen(false)}
        title="Add Delivery Address"
      >
        <form
          onSubmit={addressForm.handleSubmit(onAddAddress)}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="House / Flat No."
              error={addressForm.formState.errors.houseNumber?.message}
              {...addressForm.register('houseNumber')}
            />
            <Input
              label="Address Type"
              placeholder="HOME"
              error={addressForm.formState.errors.addressType?.message}
              {...addressForm.register('addressType')}
            />
          </div>
          <Input
            label="Street"
            error={addressForm.formState.errors.street?.message}
            {...addressForm.register('street')}
          />
          <Input
            label="Area"
            error={addressForm.formState.errors.area?.message}
            {...addressForm.register('area')}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="City"
              error={addressForm.formState.errors.city?.message}
              {...addressForm.register('city')}
            />
            <Input
              label="State"
              error={addressForm.formState.errors.state?.message}
              {...addressForm.register('state')}
            />
            <Input
              label="Pincode"
              error={addressForm.formState.errors.pincode?.message}
              {...addressForm.register('pincode')}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-500"
              {...addressForm.register('default')}
            />
            Default address
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddAddressOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={addressForm.formState.isSubmitting}
            >
              Save Address
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
