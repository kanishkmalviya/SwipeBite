import { Banknote, Building2, CreditCard, Smartphone } from 'lucide-react';
import { PAYMENT_METHOD_OPTIONS } from '../../utils/constants';

interface PaymentMethodSelectorProps {
  selectedMethod: string;
  onSelect: (method: string) => void;
  disabled?: boolean;
}

const METHOD_ICONS: Record<string, typeof Smartphone> = {
  UPI: Smartphone,
  CARD: CreditCard,
  NET_BANKING: Building2,
  CASH_ON_DELIVERY: Banknote,
};

export function PaymentMethodSelector({
  selectedMethod,
  onSelect,
  disabled = false,
}: PaymentMethodSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {PAYMENT_METHOD_OPTIONS.map((option) => {
        const Icon = METHOD_ICONS[option.value] ?? CreditCard;
        const isSelected = selectedMethod === option.value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(option.value)}
            className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
              isSelected
                ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isSelected
                  ? 'bg-brand-500 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{option.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{option.description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
