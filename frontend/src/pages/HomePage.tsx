import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Heart,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { FloatingFoodAccents } from '../components/common/MotionPrimitives';
import { getHomePathForRole } from '../components/common/ProtectedRoute';
import { useAuth } from '../hooks/useAuth';

export function HomePage() {
  const { isAuthenticated, session } = useAuth();
  const primaryDestination = session ? getHomePathForRole(session.role) : '/register';

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24">
        <FloatingFoodAccents />
        <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700">
              <Sparkles className="h-3.5 w-3.5" />
              Swipe-First Food Discovery
            </div>

            <h1 className="text-reveal-3d mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Stop scrolling menus.{' '}
              <span className="text-brand-500">Swipe your next craving.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Discover curated dishes one card at a time. Swipe right to save the meals
              that excite you, swipe left to pass, and order from your favorite local
              kitchens in minutes.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                <Link to={primaryDestination}>
                  <Button
                    variant="primary"
                    size="lg"
                    rightIcon={<ArrowRight className="h-5 w-5" />}
                  >
                    {session?.role === 'CUSTOMER'
                      ? 'Start Swiping Dishes'
                      : 'Open Your Dashboard'}
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button
                      variant="primary"
                      size="lg"
                      rightIcon={<ArrowRight className="h-5 w-5" />}
                    >
                      Start Swiping Free
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Instant right-swipe favorites
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="h-4 w-4 text-brand-500" />
                Live order &amp; delivery updates
              </span>
            </div>
          </div>

          {/* Visual Swipe Deck Showcase */}
          <div className="relative mx-auto w-full max-w-md lg:col-span-6">
            <div className="relative mx-auto h-[420px] w-full max-w-[340px]">
              {/* Back Card */}
              <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-6 rounded-[2rem] border border-slate-200 bg-white/90 p-4 shadow-lg">
                <div className="h-56 w-full rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                  <Utensils className="h-14 w-14 text-citrus-500/60" />
                </div>
              </div>

              {/* Front Card */}
              <div className="relative z-10 flex h-full flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-swipe">
                <div className="relative h-[58%] bg-gradient-to-br from-brand-500 via-rose-500 to-citrus-500 p-5 text-white flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-white/40 bg-white/20 px-3 py-1 text-xs font-extrabold tracking-wider backdrop-blur-xs">
                      SWIPE RIGHT TO LIKE
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-500 shadow-sm">
                      <Heart className="h-5 w-5 fill-brand-500" />
                    </span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white/85">
                        Artisan Kitchen
                      </p>
                      <p className="text-xl font-extrabold">Smoky Wood-Fired Bowl</p>
                    </div>
                    <span className="rounded-xl bg-white px-3 py-1 text-sm font-extrabold text-slate-900">
                      ₹349
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Freshly Prepared
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        Chef&apos;s Pick
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">
                      Swipe right to save dishes to your liked collection, then build
                      your order effortlessly.
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-6 pt-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-500 font-bold text-lg">
                      ✕
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md shadow-emerald-500/30">
                      <Heart className="h-6 w-6 fill-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How SwipeBite Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/80 bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              How SwipeBite Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              From your first swipe to doorstep delivery in three intuitive steps.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-slate-200/80 bg-surface-cream p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm">
                <Flame className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                1. Swipe Dish Cards
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Browse vibrant individual food cards. Swipe right to save dishes you
                crave, or swipe left to skip and see the next dish immediately.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-surface-cream p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-citrus-500 text-white shadow-sm">
                <Heart className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                2. Review &amp; Checkout
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pick from your liked dishes, select your saved delivery address, place
                your order, and confirm payment securely.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-surface-cream p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                <Truck className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                3. Track Every Milestone
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Follow real-time order and delivery status updates from kitchen prep
                through partner pickup and doorstep arrival.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Roles Section */}
      {!isAuthenticated && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Store className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                  For Restaurants
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Register your kitchen, publish dishes with photos and availability,
                  manage incoming orders, and dispatch deliveries.
                </p>
              </div>
              <div className="mt-6">
                <Link to="/register?role=RESTAURANT">
                  <Button variant="outline" size="sm">
                    Register as Restaurant
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                  <Truck className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                  For Delivery Partners
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  View assigned deliveries, update pickup and drop-off milestones, and
                  share delivery location updates.
                </p>
              </div>
              <div className="mt-6">
                <Link to="/register?role=DELIVERY_PARTNER">
                  <Button variant="outline" size="sm">
                    Register as Delivery Partner
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
