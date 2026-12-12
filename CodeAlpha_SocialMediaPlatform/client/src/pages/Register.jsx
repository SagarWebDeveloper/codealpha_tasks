import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AtSign, CheckCircle2, Eye, EyeOff, Lock, Mail, User, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { Button, Input } from '../components/ui.jsx';

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Register = () => {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const checks = useMemo(
    () => [
      { label: 'At least 8 characters', valid: form.password.length >= 8 },
      { label: 'Contains a letter and a number', valid: /[A-Za-z]/.test(form.password) && /\d/.test(form.password) },
      { label: 'Passwords match', valid: form.password.length > 0 && form.password === form.confirm },
    ],
    [form.password, form.confirm],
  );

  if (!loading && user) return <Navigate to="/home" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.name.trim().length < 2) return setError('Enter your full name');
    if (!USERNAME_RE.test(form.username.trim()))
      return setError('Username must be 3-30 characters (letters, numbers, dots, underscores)');
    if (!EMAIL_RE.test(form.email.trim())) return setError('Enter a valid email address');
    if (!checks[0].valid || !checks[1].valid) return setError('Choose a stronger password');
    if (form.password !== form.confirm) return setError('Passwords do not match');

    setSubmitting(true);
    try {
      const data = await register({
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success('Account created — welcome to ConnectSphere!');
      if (data.devVerificationUrl) {
        toast('Email verification link was logged on the server console.', { icon: '✉️' });
      }
      navigate('/home', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to create account'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
        Join the sphere
      </h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Create your account and start connecting.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <Input
          label="Full name"
          placeholder="Alex Rivera"
          value={form.name}
          onChange={update('name')}
          icon={User}
          autoComplete="name"
          maxLength={60}
        />

        <Input
          label="Username"
          placeholder="alex.rivera"
          value={form.username}
          onChange={update('username')}
          icon={AtSign}
          autoComplete="username"
          maxLength={30}
          hint="Letters, numbers, dots and underscores only"
        />

        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={update('email')}
          icon={Mail}
          autoComplete="email"
        />

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Create a strong password"
            value={form.password}
            onChange={update('password')}
            icon={Lock}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((show) => !show)}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400"
          >
            {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPassword ? 'Hide password' : 'Show password'}
          </button>
        </div>

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Repeat your password"
          value={form.confirm}
          onChange={update('confirm')}
          icon={Lock}
          autoComplete="new-password"
        />

        <div className="space-y-1.5 rounded-xl bg-slate-100/70 p-3 dark:bg-white/5">
          {checks.map((check) => (
            <p
              key={check.label}
              className={`flex items-center gap-2 text-xs ${
                check.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
              }`}
            >
              <CheckCircle2 className={`h-3.5 w-3.5 ${check.valid ? 'opacity-100' : 'opacity-40'}`} />
              {check.label}
            </p>
          ))}
        </div>

        <Button type="submit" fullWidth size="lg" loading={submitting}>
          Create account <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="text-center text-[11px] leading-relaxed text-slate-400">
          By creating an account you agree to keep the community respectful and kind.
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default Register;
