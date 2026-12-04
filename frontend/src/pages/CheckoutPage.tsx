import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, MapPin, Plus, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/Loader';
import { Modal } from '../components/common/Modal';
import { OrderSummary } from '../components/order/OrderSummary';
import { useApp } from '../context/AppContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../hooks/useAuth';
import { handleApiError } from '../services/api/apiErrorHandler';
import { orderService } from '../services/orderService';
import { userService } from '../services/userService';
import type { AddressResponse } from '../types/user.types';
import { formatAddress, isDefaultAddress } from '../utils/formatters';
import {
  addressSchema,
  checkoutSchema,
  type AddressFormValues,
  type CheckoutFormValues,
} from '../utils/validators';

export function CheckoutPage() {
  const { session } = useAuth();
  const { items, restaurantId, subtotal, clearCart } = useCart();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isAddAddressOpen, setIsAddAddressOpen] = useState(false);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { deliveryAddress: '' },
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
      default: true,
    },
  });

  const loadAddresses = useCallback(async () => {
    if (!session?.userId) return;
    setLoadingAddresses(true);
    try {
      const list = await userService.getAddresses(session.userId);
      setAddresses(list);
      const preferred = list.find((addr) => isDefaultAddress(addr)) ?? list[0];
      if (preferred) {
        setSelectedAddressId(preferred.id);
        setValue('deliveryAddress', formatAddress(preferred), {
          shouldValidate: true,
        });
      }
    } catch {
      // Allow manual address entry if fetching saved addresses fails
    } finally {
      setLoadingAddresses(false);
    }
  }, [session?.userId, setValue]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const handleSelectSavedAddress = (address: AddressResponse) => {
    setSelectedAddressId(address.id);
    setValue('deliveryAddress', formatAddress(address), { shouldValidate: true });
  };

  const handleSaveNewAddress = async (values: AddressFormValues) => {
    if (!session?.userId) return;
    try {
      const saved = await userService.addAddress(session.userId, values);
      setAddresses((prev) => [...prev, saved]);
      handleSelectSavedAddress(saved);
      setIsAddAddressOpen(false);
      addressForm.reset();
      showToast('Delivery address saved', 'success');
    } catch (err) {
      showToast('Could not save address', 'error', handleApiError(err).message);
    }
  };

  const onPlaceOrder = async (values: CheckoutFormValues) => {
    if (!session?.userId || restaurantId === null || items.length === 0) return;
    setSubmitError(null);

    try {
      const order = await orderService.createOrder({
        customerId: session.userId,
        restaurantId,
        deliveryAddress: values.deliveryAddress.trim(),
        items: items.map((item) => ({
          foodId: item.food.id,
          quantity: item.quantity,
        })),
      });

      clearCart();
      showToast(`Order #${order.id} placed successfully!`, 'success', 'Everything was successfully completed. Proceeding to payment.');
      navigate(`/payment/${order.id}`, { replace: true });
    } catch (err) {
      setSubmitError(handleApiError(err).message);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="No items ready for checkout"
          description="Add dishes to your cart before checking out."
          action={
            <Link to="/discover">
              <Button variant="primary">Discover Food</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Choose or enter your delivery address, then continue to payment.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onPlaceOrder)}
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        noValidate
      >
        <div className="space-y-6 lg:col-span-8">
          {/* Saved Addresses */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <MapPin className="h-5 w-5 text-brand-500" />
                Delivery Address
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddAddressOpen(true)}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add New Address
              </Button>
            </div>

            {loadingAddresses ? (
              <Loader label="Loading saved addresses..." />
            ) : addresses.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={`rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                          {addr.addressType || 'Saved'}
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
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No saved addresses found. Save one above or enter your address below.
              </p>
            )}

            <div className="mt-5">
              <label
                htmlFor="deliveryAddress"
                className="block text-sm font-semibold text-slate-700"
              >
                Full Delivery Address
              </label>
              <textarea
                id="deliveryAddress"
                rows={3}
                placeholder="Flat / House No., Street, Area, City, State, Pincode"
                className={`mt-1.5 w-full rounded-2xl border bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.deliveryAddress
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                    : 'border-slate-200 focus:border-brand-500 focus:ring-brand-100'
                }`}
                {...register('deliveryAddress')}
              />
              {errors.deliveryAddress && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.deliveryAddress.message}
                </p>
              )}
            </div>
          </div>

          {submitError && (
            <div
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              role="alert"
            >
              {submitError}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <OrderSummary
            items={items}
            subtotal={subtotal}
            restaurantId={restaurantId}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-5 w-5" />}
          >
            Place Order &amp; Continue to Payment
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Order availability &amp; pricing verified by SwipeBite
          </p>
        </div>
      </form>

      {/* Add Address Modal */}
      <Modal
        isOpen={isAddAddressOpen}
        onClose={() => setIsAddAddressOpen(false)}
        title="Add Delivery Address"
      >
        <form
          onSubmit={addressForm.handleSubmit(handleSaveNewAddress)}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="House / Flat No."
              placeholder="402, Skyview Apts"
              error={addressForm.formState.errors.houseNumber?.message}
              {...addressForm.register('houseNumber')}
            />
            <Input
              label="Address Label"
              placeholder="HOME / WORK"
              error={addressForm.formState.errors.addressType?.message}
              {...addressForm.register('addressType')}
            />
          </div>
          <Input
            label="Street"
            placeholder="MG Road"
            error={addressForm.formState.errors.street?.message}
            {...addressForm.register('street')}
          />
          <Input
            label="Area / Locality"
            placeholder="Indiranagar"
            error={addressForm.formState.errors.area?.message}
            {...addressForm.register('area')}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="City"
              placeholder="Bengaluru"
              error={addressForm.formState.errors.city?.message}
              {...addressForm.register('city')}
            />
            <Input
              label="State"
              placeholder="Karnataka"
              error={addressForm.formState.errors.state?.message}
              {...addressForm.register('state')}
            />
            <Input
              label="Pincode"
              placeholder="560038"
              error={addressForm.formState.errors.pincode?.message}
              {...addressForm.register('pincode')}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500"
              {...addressForm.register('default')}
            />
            Set as default address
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
