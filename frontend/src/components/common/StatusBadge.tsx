import { formatStatusLabel } from '../../utils/formatters';

interface StatusBadgeProps {
  status: string | null | undefined;
}

function getStatusClasses(status: string | null | undefined): string {
  const normalized = (status || '').toUpperCase();
  if (
    ['SUCCESS', 'DELIVERED', 'ACTIVE', 'APPROVED', 'CONFIRMED', 'READY'].includes(
      normalized
    )
  ) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (
    ['FAILED', 'CANCELLED', 'REJECTED'].includes(normalized)
  ) {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (
    ['OUT_FOR_DELIVERY', 'PICKED_UP', 'ASSIGNED', 'PREPARING'].includes(normalized)
  ) {
    return 'bg-sky-50 text-sky-700 border-sky-200';
  }
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusClasses(
        status
      )}`}
    >
      {formatStatusLabel(status)}
    </span>
  );
}
