import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Lock, Mail, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';

const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      await login(values);
      toast.success('Welcome back to EduTrack!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid credentials. Please try again.'));
    }
  };

  const fillDemo = (role) => {
    setValue('email', role === 'Admin' ? 'admin@edutrack.edu' : 'teacher@edutrack.edu');
    setValue('password', 'Password123!');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 dark:bg-[#090912]">
      <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xl shadow-violet-600/30">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Edu<span className="text-violet-500">Track</span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Smart Student Management & Academic Analytics
          </p>
        </div>

        <div className="glass-card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Sign in to your account</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Authorized administrators and teachers only
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  placeholder="admin@edutrack.edu"
                  className="input-field pl-10"
                  {...register('email', {
                    required: 'Email address is required',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                  })}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="input-field pl-10 pr-10"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300">
              <ShieldCheck className="h-4 w-4" />
              Quick Demo Credentials (Seeded DB)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('Admin')}
                className="rounded-lg border border-violet-500/25 bg-white/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-violet-500 dark:bg-white/5 dark:text-slate-200"
              >
                Fill Admin Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('Teacher')}
                className="rounded-lg border border-violet-500/25 bg-white/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-violet-500 dark:bg-white/5 dark:text-slate-200"
              >
                Fill Teacher Demo
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            New administrator?{' '}
            <Link
              to="/register"
              className="font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
