import { Loader2 } from 'lucide-react';

interface LoaderProps {
  label?: string;
  fullPage?: boolean;
}

export function Loader({ label = 'Loading...', fullPage = false }: LoaderProps) {
  if (fullPage) {
    return (
      <div
        className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4"
        role="status"
        aria-live="polite"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 shadow-sm">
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
