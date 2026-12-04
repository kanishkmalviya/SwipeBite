import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Truck,
  UserCheck,
} from 'lucide-react';
import type {
  DeliveryLocationResponse,
  DeliveryResponse,
} from '../../types/delivery.types';
import { DELIVERY_STATUS_STEPS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface DeliveryTimelineProps {
  delivery: DeliveryResponse;
  latestLocation: DeliveryLocationResponse | null;
}

const STEP_META: Record<
  string,
  { label: string; description: string; icon: typeof Clock }
> = {
  PENDING: {
    label: 'Pending Assignment',
    description: 'Delivery record created and waiting for a delivery partner.',
    icon: Clock,
  },
  ASSIGNED: {
    label: 'Partner Assigned',
    description: 'A delivery partner has been assigned to your order.',
    icon: UserCheck,
  },
  PICKED_UP: {
    label: 'Picked Up',
    description: 'Order picked up from the restaurant kitchen.',
    icon: PackageCheck,
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    description: 'Your meal is on the way to your delivery address.',
    icon: Truck,
  },
  DELIVERED: {
    label: 'Delivered',
    description: 'Order delivered successfully. Enjoy your meal!',
    icon: CheckCircle2,
  },
};

export function DeliveryTimeline({
  delivery,
  latestLocation,
}: DeliveryTimelineProps) {
  const isFailed = delivery.deliveryStatus === 'FAILED';
  const currentIdx = DELIVERY_STATUS_STEPS.indexOf(
    delivery.deliveryStatus as (typeof DELIVERY_STATUS_STEPS)[number]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Delivery #{delivery.id}
            </h2>
            <p className="text-xs text-slate-500">
              Order #{delivery.orderId}
              {delivery.deliveryPartnerId
                ? ` • Partner #${delivery.deliveryPartnerId}`
                : ' • Partner not assigned yet'}
            </p>
          </div>
          <StatusBadge status={delivery.deliveryStatus} />
        </div>

        {isFailed && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              Delivery status was marked as <strong>FAILED</strong>. Please contact
              support or check your order details.
            </span>
          </div>
        )}

        <ol className="mt-6 space-y-5">
          {DELIVERY_STATUS_STEPS.map((step, index) => {
            const meta = STEP_META[step];
            const Icon = meta.icon;
            const isCompleted = !isFailed && currentIdx >= index;
            const isCurrent = !isFailed && currentIdx === index;

            return (
              <li key={step} className="flex items-start gap-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-colors ${isCompleted
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                    } ${isCurrent ? 'ring-4 ring-emerald-100' : ''}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 pt-0.5">
                  <p
                    className={`text-sm font-bold ${isCompleted ? 'text-slate-900' : 'text-slate-400'
                      }`}
                  >
                    {meta.label}
                  </p>
                  <p className="text-xs text-slate-500">{meta.description}</p>
                  {step === 'ASSIGNED' && delivery.assignedAt && (
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      Assigned at {formatDateTime(delivery.assignedAt)}
                    </p>
                  )}
                  {step === 'DELIVERED' && delivery.deliveredAt && (
                    <p className="mt-1 text-[11px] font-medium text-emerald-700">
                      Delivered at {formatDateTime(delivery.deliveredAt)}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Pickup & Dropoff Addresses */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-brand-500" />
            Pickup Address
          </p>
          <p className="mt-2 text-sm font-medium text-slate-800">
            {delivery.pickupAddress || 'Restaurant pickup point'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-emerald-500" />
            Delivery Address
          </p>
          <p className="mt-2 text-sm font-medium text-slate-800">
            {delivery.deliveryAddress}
          </p>
        </div>
      </div>

      {/* Recorded GPS Coordinates (only if backend returned actual recorded location) */}
      {latestLocation && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
            Latest Recorded Partner Coordinates
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-800">
            <span className="font-mono font-semibold">
              {latestLocation.latitude.toFixed(5)}, {latestLocation.longitude.toFixed(5)}
            </span>
            <span className="text-xs text-slate-500">
              Recorded {formatDateTime(latestLocation.recordedAt)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
