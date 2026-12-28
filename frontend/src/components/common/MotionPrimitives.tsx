import { useEffect, useState } from 'react';
import { Bike } from 'lucide-react';

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 24;
    const start = 0;
    const step = () => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (value - start) * eased);
      if (frame < totalFrames) {
        requestAnimationFrame(step);
      }
    };
    const id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function LiquidBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_rgba(244,63,94,0.08),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.08),_transparent_50%),radial-gradient(ellipse_at_center,_rgba(249,115,22,0.04),_transparent_60%)]"
      aria-hidden="true"
    >
      <div className="liquid-blob absolute -left-28 -top-28 h-96 w-96 rounded-full bg-brand-200/30 blur-3xl" />
      <div className="liquid-blob absolute -right-16 top-1/4 h-[28rem] w-[28rem] rounded-full bg-indigo-200/25 blur-3xl [animation-delay:3s]" />
      <div className="liquid-blob absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-citrus-100/35 blur-3xl [animation-delay:6s]" />
    </div>
  );
}

export function FloatingFoodAccents() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <span className="float-3d absolute right-8 top-6 text-3xl opacity-80 sm:text-4xl">🍕</span>
      <span className="float-3d absolute left-6 bottom-8 text-2xl opacity-75 [animation-delay:1.2s] sm:text-3xl">🍔</span>
      <span className="float-3d absolute right-1/4 bottom-6 text-2xl opacity-70 [animation-delay:2.4s]">🍟</span>
    </div>
  );
}

export function DeliveryScooterBadge() {
  return (
    <span className="scooter-ride inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 border border-sky-200">
      <Bike className="h-4 w-4" />
      <span>Live Delivery</span>
    </span>
  );
}
