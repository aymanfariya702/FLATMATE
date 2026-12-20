import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Building2, Lock, Mail, Search, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import Input from '../components/Input';

function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    accountType: 'seeker',
    isAgeConfirmed: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = () => {
    const errors = {};
    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName || trimmedName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!formData.password || formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (formData.confirmPassword !== formData.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!['seeker', 'owner'].includes(formData.accountType)) {
      errors.accountType = 'Please select an account type.';
    }
    if (!formData.isAgeConfirmed) {
      errors.isAgeConfirmed = 'You must confirm that you are 18 years or older.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        accountType: formData.accountType,
        isAgeConfirmed: formData.isAgeConfirmed,
      });
      navigate('/profile', { replace: true });
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
          'Unable to create your account right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[80vh] max-w-6xl items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-lg rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
            Get Started in Bengaluru
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#172B4D]">
            Create your FlatMate account
          </h1>
          <p className="mt-1.5 text-sm text-[#172B4D]/70">
            Find accommodation, match with compatible flatmates, or list your property.
          </p>
        </div>

        <div className="mb-4">
          <ErrorMessage
            message={serverError}
            onDismiss={() => setServerError('')}
          />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            name="fullName"
            autoComplete="name"
            placeholder="e.g. Aarav Sharma"
            icon={User}
            required
            value={formData.fullName}
            error={fieldErrors.fullName}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, fullName: e.target.value }))
            }
          />

          <Input
            label="Email Address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            icon={Mail}
            required
            value={formData.email}
            error={fieldErrors.email}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, email: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              icon={Lock}
              required
              value={formData.password}
              error={fieldErrors.password}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, password: e.target.value }))
              }
            />

            <Input
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter password"
              icon={Lock}
              required
              value={formData.confirmPassword}
              error={fieldErrors.confirmPassword}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  confirmPassword: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-[#172B4D]">
              Account Type <span className="text-[#3F8178]">*</span>
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  value: 'seeker',
                  title: 'Looking for accommodation',
                  subtitle: 'Find rooms, PGs & flatmates',
                  icon: Search,
                },
                {
                  value: 'owner',
                  title: 'Property owner',
                  subtitle: 'List rooms, flats or PGs',
                  icon: Building2,
                },
              ].map((option) => {
                const Icon = option.icon;
                const isSelected = formData.accountType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        accountType: option.value,
                      }))
                    }
                    className={[
                      'flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors cursor-pointer',
                      isSelected
                        ? 'border-[#3F8178] bg-[#3F8178]/8 ring-1 ring-[#3F8178]'
                        : 'border-[#172B4D]/20 bg-white hover:border-[#172B4D]/40',
                    ].join(' ')}
                  >
                    <Icon
                      className={[
                        'mt-0.5 h-4 w-4 shrink-0',
                        isSelected ? 'text-[#3F8178]' : 'text-[#172B4D]/60',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#172B4D]">
                        {option.title}
                      </p>
                      <p className="text-xs text-[#172B4D]/65">{option.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {fieldErrors.accountType && (
              <p className="mt-1.5 text-xs font-medium text-red-700">
                {fieldErrors.accountType}
              </p>
            )}
          </div>

          <div>
            <label className="flex items-start gap-2.5 text-sm text-[#172B4D]/85 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isAgeConfirmed}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    isAgeConfirmed: e.target.checked,
                  }))
                }
                className="mt-1 h-4 w-4 rounded border-[#172B4D]/30 accent-[#3F8178]"
              />
              <span>
                I confirm that I am 18 years of age or older and agree to FlatMate&apos;s{' '}
                <Link to="/terms" className="font-medium text-[#3F8178] hover:underline">
                  Terms &amp; Conditions
                </Link>
                .
              </span>
            </label>
            {fieldErrors.isAgeConfirmed && (
              <p className="mt-1 text-xs font-medium text-red-700">
                {fieldErrors.isAgeConfirmed}
              </p>
            )}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
            >
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </div>
        </form>

        <p className="mt-6 border-t border-[#172B4D]/10 pt-4 text-center text-sm text-[#172B4D]/75">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#3F8178] hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}

export default RegisterPage;
