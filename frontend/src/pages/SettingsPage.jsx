import { useForm } from 'react-hook-form';
import { Sun, Moon, Shield, Save } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';

const SettingsPage = () => {
  const { user, updateUserState } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      currentPassword: '',
      newPassword: '',
    },
  });

  const onSubmit = async (values) => {
    try {
      const payload = { name: values.name };
      if (values.newPassword) {
        payload.currentPassword = values.currentPassword;
        payload.newPassword = values.newPassword;
      }
      const { data } = await api.put('/auth/profile', payload);
      updateUserState(data.user);
      toast.success('Account settings updated.');
      reset({ name: data.user.name, currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Account Summary */}
      <div className="glass-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <Avatar src={user?.avatar} name={user?.name} size="xl" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h2>
              <StatusBadge status={user?.role} />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
        </div>

        <button type="button" onClick={toggleTheme} className="btn-secondary">
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {/* Update Profile & Password */}
      <div className="glass-card p-6">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Shield className="h-5 w-5 text-violet-500" />
          Profile & Security
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Update your display name or change your account password
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Full Name
            </label>
            <input
              type="text"
              className="input-field"
              {...register('name', {
                required: 'Name is required',
                minLength: { value: 2, message: 'Must be at least 2 characters' },
              })}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Current Password (optional)
              </label>
              <input
                type="password"
                placeholder="Required when changing password"
                className="input-field"
                {...register('currentPassword')}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                New Password (optional)
              </label>
              <input
                type="password"
                placeholder="Minimum 6 characters"
                className="input-field"
                {...register('newPassword', {
                  minLength: { value: 6, message: 'Password must be at least 6 characters' },
                })}
              />
              {errors.newPassword && (
                <p className="mt-1 text-xs text-rose-500">{errors.newPassword.message}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {isSubmitting ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettingsPage;
