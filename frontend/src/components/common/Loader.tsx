import { Loader2 } from 'lucide-react';

interface LoaderProps {
  label?: string;
  fullPage?: boolean;
}

export function Loader({ label = 'Loading...', fullPage = false }: LoaderProps) {
  if (fullPage) {
    return (
      <div
        className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4"
        role="status"
        aria-live="polite"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 shadow-card">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
    );
  }

  return (
    <div
      className="flex items-center justify-center gap-2.5 py-8 text-slate-600"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div
      className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card"
      aria-hidden="true"
    >
      <div className="skeleton aspect-[4/3] w-full" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-4 w-24 rounded-full" />
        <div className="skeleton h-5 w-3/4 rounded-lg" />
        <div className="skeleton h-3.5 w-1/2 rounded-lg" />
        <div className="skeleton h-4 w-full rounded-lg" />
        <div className="flex gap-2 pt-3">
          <div className="skeleton h-9 flex-1 rounded-xl" />
          <div className="skeleton h-9 w-10 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading content"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} />
      ))}
    </div>
  );
}
