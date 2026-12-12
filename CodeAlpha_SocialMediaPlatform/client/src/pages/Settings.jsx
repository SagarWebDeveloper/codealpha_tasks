import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MailCheck,
  Moon,
  Palette,
  Shield,
  Sun,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../services/api.js';
import Avatar from '../components/Avatar.jsx';
import { Badge, Button } from '../components/ui.jsx';
import { cn, formatDate } from '../utils/format.js';

const Section = ({ icon: Icon, title, description, children }) => (
  <section className="card p-5">
    <div className="mb-4 flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
        {description ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
    </div>
    {children}
  </section>
);

const PasswordField = ({ label, value, onChange, autoComplete, placeholder }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="input-field pr-10"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
};

const Settings = () => {
  const { user, isAdmin, logout, setUser } = useAuth();
  const { isDark, setTheme } = useTheme();
  const navigate = useNavigate();

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changing, setChanging] = useState(false);
  const [resending, setResending] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const updatePassword = (field) => (event) =>
    setPasswords((current) => ({ ...current, [field]: event.target.value }));

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');

    if (!passwords.currentPassword) return setPasswordError('Enter your current password');
    if (passwords.newPassword.length < 8) {
      return setPasswordError('New password must be at least 8 characters');
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).+$/.test(passwords.newPassword)) {
      return setPasswordError('New password must contain at least one letter and one number');
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      return setPasswordError('New passwords do not match');
    }

    setChanging(true);
    try {
      await authService.changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated');
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    } finally {
      setChanging(false);
    }
  };

  const resendVerification = async () => {
    setResending(true);
    try {
      const data = await authService.resendVerification();
      setUser((current) => ({ ...current, emailVerified: false }));
      toast.success(
        data.devVerificationUrl
          ? 'Verification link logged on the server console'
          : 'Verification email sent',
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-2 sm:px-0">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your account, security and appearance.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-brand-500 via-indigo-500 to-accent-500" />
        <div className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-3">
            <div className="-mt-10">
              <Avatar
                user={user}
                size="xl"
                className="border-4 border-white shadow-lg dark:border-slate-900"
                link
              />
            </div>
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {user?.name}
                </p>
                {isAdmin ? <Badge variant="brand">Admin</Badge> : null}
                {user?.emailVerified ? (
                  <Badge variant="success">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </Badge>
                ) : (
                  <Badge variant="warning">Unverified</Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">@{user?.username}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to={`/u/${user?.username}`}>
              <Button variant="outline" size="sm">
                View profile
              </Button>
            </Link>
            <Link to="/edit-profile">
              <Button size="sm">
                <UserCog className="h-4 w-4" /> Edit profile
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Section
        icon={Shield}
        title="Account"
        description="Your identity and contact details on ConnectSphere."
      >
        <dl className="divide-y divide-slate-100 text-sm dark:divide-white/10">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Email</dt>
            <dd className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
              <span className="max-w-[190px] truncate sm:max-w-none">{user?.email}</span>
              {user?.emailVerified ? (
                <BadgeCheck className="h-4 w-4 text-emerald-500" />
              ) : (
                <button
                  type="button"
                  onClick={resendVerification}
                  disabled={resending}
                  className="text-xs font-semibold text-brand-600 hover:underline disabled:opacity-50 dark:text-brand-300"
                >
                  {resending ? 'Sending…' : 'Verify'}
                </button>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Username</dt>
            <dd className="font-medium text-slate-800 dark:text-slate-100">@{user?.username}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Member since</dt>
            <dd className="font-medium text-slate-800 dark:text-slate-100">
              {formatDate(user?.createdAt, 'MMMM d, yyyy')}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Account type</dt>
            <dd>
              <Badge variant={isAdmin ? 'brand' : 'default'}>{isAdmin ? 'Administrator' : 'Member'}</Badge>
            </dd>
          </div>
        </dl>

        {!user?.emailVerified ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Verify your email to secure your account and enable password recovery.
              {user?.emailVerified ? null : (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={resendVerification}
                    disabled={resending}
                    className="font-semibold underline disabled:opacity-50"
                  >
                    Resend link
                  </button>
                </>
              )}
            </p>
          </div>
        ) : null}
      </Section>

      <Section
        icon={KeyRound}
        title="Security"
        description="Change your password. Use at least 8 characters with a letter and a number."
      >
        <form onSubmit={changePassword} className="space-y-3">
          {passwordError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
              {passwordError}
            </div>
          ) : null}
          <PasswordField
            label="Current password"
            value={passwords.currentPassword}
            onChange={updatePassword('currentPassword')}
            autoComplete="current-password"
            placeholder="Enter your current password"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <PasswordField
              label="New password"
              value={passwords.newPassword}
              onChange={updatePassword('newPassword')}
              autoComplete="new-password"
              placeholder="New password"
            />
            <PasswordField
              label="Confirm new password"
              value={passwords.confirmPassword}
              onChange={updatePassword('confirmPassword')}
              autoComplete="new-password"
              placeholder="Repeat new password"
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={changing}>
              Update password
            </Button>
          </div>
        </form>
      </Section>

      <Section
        icon={Palette}
        title="Appearance"
        description="Choose how ConnectSphere looks on this device."
      >
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'light', label: 'Light', icon: Sun, preview: 'bg-slate-100 text-slate-900' },
            { value: 'dark', label: 'Dark', icon: Moon, preview: 'bg-slate-900 text-slate-100' },
          ].map((option) => {
            const active = (option.value === 'dark') === isDark;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                className={cn(
                  'overflow-hidden rounded-2xl border text-left transition',
                  active
                    ? 'border-brand-500 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20',
                )}
              >
                <div className={cn('flex h-20 items-center justify-center', option.preview)}>
                  <option.icon className="h-7 w-7" />
                </div>
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {option.label}
                  </span>
                  {active ? <Badge variant="brand">Active</Badge> : null}
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      {isAdmin ? (
        <Section icon={Shield} title="Administration" description="Manage users, posts and reports.">
          <Link
            to="/admin"
            className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:text-slate-200 dark:hover:border-brand-500/40 dark:hover:text-brand-300"
          >
            Open admin dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Section>
      ) : null}

      <Section icon={LogOut} title="Session" description="Sign out of ConnectSphere on this device.">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You are signed in as <span className="font-medium text-slate-700 dark:text-slate-200">{user?.email}</span>
          </p>
          <Button variant="danger-soft" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </Section>
    </div>
  );
};

export default Settings;
