import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../services/api.js';
import { Button, Input } from '../components/ui.jsx';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setDevResetUrl('');
    setSubmitting(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      setMessage(data.message);
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <Link
        to="/login"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
        Forgot your password?
      </h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Enter your email and we will send you a secure reset link.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        {message ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            <p>{message}</p>
            {devResetUrl ? (
              <Link to={new URL(devResetUrl).pathname} className="mt-2 inline-block font-semibold underline">
                Open reset link (development)
              </Link>
            ) : null}
          </div>
        ) : null}

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          icon={Mail}
          autoComplete="email"
          autoFocus
          required
        />

        <Button type="submit" fullWidth size="lg" loading={submitting}>
          <Send className="h-4 w-4" /> Send reset link
        </Button>
      </form>
    </div>
  );
};

export default ForgotPassword;
