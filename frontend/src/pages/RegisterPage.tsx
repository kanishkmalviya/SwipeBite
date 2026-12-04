import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Store, Truck, User, UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { useApp } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { handleApiError } from '../services/api/apiErrorHandler';
import type { UserRole } from '../types/auth.types';
import { registerSchema, type RegisterFormValues } from '../utils/validators';

const ROLE_TABS: { role: UserRole; label: string; icon: typeof User; helper: string }[] = [
  {
    role: 'CUSTOMER',
    label: 'Customer',
    icon: User,
    helper: 'Discover dishes by swiping and place food orders.',
  },
  {
    role: 'RESTAURANT',
    label: 'Restaurant',
    icon: Store,
    helper: 'Create a restaurant owner account to register your kitchen and menu.',
  },
  {
    role: 'DELIVERY_PARTNER',
    label: 'Delivery',
    icon: Truck,
    helper: 'Join as a delivery partner to fulfill and update deliveries.',
  },
];

function parseInitialRole(param: string | null): UserRole {
  if (param === 'RESTAURANT' || param === 'DELIVERY_PARTNER') return param;
  return 'CUSTOMER';
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const [selectedRole, setSelectedRole] = useState<UserRole>(() =>
    parseInitialRole(searchParams.get('role'))
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { register: registerAccount } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      mobileNumber: '',
      password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      await registerAccount(selectedRole, values);
      showToast(
        'Account created!',
        'success',
        'Please sign in with your registered credentials.'
      );
      navigate('/login');
    } catch (err) {
      setSubmitError(handleApiError(err).message);
    }
  };

  const activeTabMeta =
    ROLE_TABS.find((tab) => tab.role === selectedRole) ?? ROLE_TABS[0];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card sm:p-9">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Create your SwipeBite account
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Choose your account type to get started.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
          {ROLE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = selectedRole === tab.role;
            return (
              <button
                key={tab.role}
                type="button"
                onClick={() => setSelectedRole(tab.role)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all sm:text-sm ${
                  active
                    ? 'bg-white text-brand-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <p className="mb-5 rounded-xl bg-surface-sand px-3.5 py-2.5 text-xs font-medium text-slate-600">
          {activeTabMeta.helper}
        </p>

        {submitError && (
          <div
            className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            role="alert"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Full Name"
            placeholder="Alex Sharma"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email Address"
            type="email"
            autoComplete="email"
            placeholder="alex@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Mobile Number"
            type="tel"
            placeholder="9876543210"
            error={errors.mobileNumber?.message}
            {...register('mobileNumber')}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Minimum 6 characters"
            error={errors.password?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            {...register('password')}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            leftIcon={<UserPlus className="h-4 w-4" />}
          >
            Register as {activeTabMeta.label}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
