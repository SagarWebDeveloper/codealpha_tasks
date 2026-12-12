import { useState } from 'react';
import { Mail, ShieldCheck, UserCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/formatDate';

const emptyPasswordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { success, error: notifyError } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || 'India',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim(),
          country: form.country.trim(),
        },
      });
      success('Profile updated successfully');
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    if (passwordForm.newPassword.length < 6) {
      notifyError('New password must be at least 6 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notifyError('New passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      success('Password updated successfully');
      setPasswordForm(emptyPasswordForm);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="container-page py-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My profile</h1>
        <p className="text-sm text-slate-500">Manage your personal details and account security.</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-100 text-2xl font-extrabold text-brand-700">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
            <h2 className="mt-3 text-lg font-bold text-slate-900">{user?.name}</h2>
            <p className="flex items-center justify-center gap-1 text-sm text-slate-500">
              <Mail size={14} /> {user?.email}
            </p>
            <span className="badge mt-3 border border-brand-200 bg-brand-50 text-brand-700">
              <ShieldCheck size={13} /> {user?.role === 'admin' ? 'Administrator' : 'Customer'}
            </span>
            {user?.createdAt && (
              <p className="mt-3 text-xs text-slate-400">Member since {formatDate(user.createdAt)}</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserCircle size={16} className="text-brand-600" /> Account tips
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-500">
              <li>Keep your phone number up to date for delivery.</li>
              <li>Use a strong, unique password.</li>
              <li>Your address is auto-filled at checkout.</li>
            </ul>
          </div>
        </aside>

        <div className="space-y-6">
          <form onSubmit={handleProfileSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Personal information</h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="text-sm font-medium text-slate-700">
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  value={form.name}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="phone" className="text-sm font-medium text-slate-700">
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  className="input mt-1"
                  maxLength={20}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="email" className="text-sm font-medium text-slate-700">
                  Email address
                </label>
                <input id="email" value={user?.email || ''} disabled className="input mt-1 bg-slate-50" />
                <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>
              </div>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-slate-900">Default address</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="street" className="text-sm font-medium text-slate-700">
                  Street address
                </label>
                <input
                  id="street"
                  name="street"
                  value={form.street}
                  onChange={handleChange}
                  placeholder="House no., street, area"
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="city" className="text-sm font-medium text-slate-700">
                  City
                </label>
                <input id="city" name="city" value={form.city} onChange={handleChange} className="input mt-1" />
              </div>
              <div>
                <label htmlFor="state" className="text-sm font-medium text-slate-700">
                  State
                </label>
                <input id="state" name="state" value={form.state} onChange={handleChange} className="input mt-1" />
              </div>
              <div>
                <label htmlFor="postalCode" className="text-sm font-medium text-slate-700">
                  Postal code
                </label>
                <input
                  id="postalCode"
                  name="postalCode"
                  value={form.postalCode}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="country" className="text-sm font-medium text-slate-700">
                  Country
                </label>
                <input
                  id="country"
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
            </div>

            <button type="submit" disabled={savingProfile} className="btn btn-primary mt-6">
              {savingProfile ? 'Saving…' : 'Save changes'}
            </button>
          </form>

          <form onSubmit={handlePasswordSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Change password</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="currentPassword" className="text-sm font-medium text-slate-700">
                  Current password
                </label>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="newPassword" className="text-sm font-medium text-slate-700">
                  New password
                </label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="text-sm font-medium text-slate-700">
                  Confirm new password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                  className="input mt-1"
                />
              </div>
            </div>
            <button type="submit" disabled={savingPassword} className="btn btn-secondary mt-4">
              {savingPassword ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
