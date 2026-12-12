import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import { Spinner } from '../components/Loader';
import { CheckCircle, Folder, Sparkles } from '../components/Icons';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      toast.success('Welcome back!');
      const from = location.state?.from?.pathname || '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setIdentifier('alice@example.com');
    setPassword('password123');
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
            Plan, collaborate and ship great work with your team.
          </h2>
          <ul className="space-y-3 text-sm text-white/85">
            {[
              'Kanban boards with smooth drag & drop',
              'Real-time task updates and notifications',
              'Comments, mentions, checklists and due dates',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle className="h-5 w-5 text-emerald-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          Built with React, Express, MongoDB and Socket.io.
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center gap-0.5 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
                <span className="h-4 w-1 rounded-full bg-white/95" />
                <span className="h-3 w-1 rounded-full bg-white/80" />
                <span className="h-2 w-1 rounded-full bg-white/60" />
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">CodeAlpha</p>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Log in to continue to your projects.
          </p>

          <button
            type="button"
            onClick={fillDemo}
            className="mt-5 flex w-full items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-left text-xs text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              <span className="font-semibold">Demo account:</span> alice@example.com / password123 — click to fill
            </span>
          </button>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                {error}
              </p>
            )}
            <div>
              <label className="label" htmlFor="login-identifier">
                Email or username
              </label>
              <input
                id="login-identifier"
                className="input"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="you@example.com"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading && <Spinner className="h-4 w-4 text-white" />}
              {loading ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
