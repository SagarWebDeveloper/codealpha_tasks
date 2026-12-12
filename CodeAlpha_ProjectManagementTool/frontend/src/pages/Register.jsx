import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import { Spinner } from '../components/Loader';
import { CheckCircle } from '../components/Icons';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success('Account created. Welcome!');
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-50 dark:bg-slate-950 lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center gap-0.5 rounded-xl bg-white/15 backdrop-blur">
            <span className="h-5 w-1 rounded-full bg-white/95" />
            <span className="h-3.5 w-1 rounded-full bg-white/80" />
            <span className="h-2 w-1 rounded-full bg-white/60" />
          </div>
          <div>
            <p className="text-lg font-bold">CodeAlpha</p>
            <p className="text-xs text-white/70">Project Management</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <h2 className="text-3xl font-bold leading-tight">
            Everything your team needs to stay in sync.
          </h2>
          <ul className="space-y-3 text-sm text-white/85">
            {[
              'Create projects and invite your teammates',
              'Assign tasks with priorities and deadlines',
              'Get live notifications for updates',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle className="h-5 w-5 text-emerald-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          Free to use. No credit card required.
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Start collaborating with your team in minutes.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                {error}
              </p>
            )}
            <div>
              <label className="label" htmlFor="register-name">
                Full name
              </label>
              <input
                id="register-name"
                className="input"
                value={form.name}
                onChange={update('name')}
                placeholder="Jane Doe"
                maxLength={60}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="register-username">
                Username
              </label>
              <input
                id="register-username"
                className="input"
                value={form.username}
                onChange={update('username')}
                placeholder="janedoe"
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]+"
                title="Letters, numbers and underscores only"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="register-email">
                Email
              </label>
              <input
                id="register-email"
                type="email"
                className="input"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="register-password">
                Password
              </label>
              <input
                id="register-password"
                type="password"
                className="input"
                value={form.password}
                onChange={update('password')}
                placeholder="At least 6 characters"
                minLength={6}
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading && <Spinner className="h-4 w-4 text-white" />}
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
