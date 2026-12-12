import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Input } from '../components/ui.jsx';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = useMemo(
    () => [
      { label: 'At least 8 characters', valid: password.length >= 8 },
      { label: 'Contains a letter and a number', valid: /[A-Za-z]/.test(password) && /\d/.test(password) },
      { label: 'Passwords match', valid: password.length > 0 && password === confirm },
    ],
    [password, confirm],
  );

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!checks[0].valid || !checks[1].valid) return setError('Choose a stronger password');
    if (password !== confirm) return setError('Passwords do not match');

    setSubmitting(true);
    try {
      const data = await authService.resetPassword(token, password);
      if (data.user) setUser(data.user);
      toast.success('Password updated — you are signed in');
      navigate('/home', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to reset password'));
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
        Set a new password
      </h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Choose a strong password to secure your account.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <Input
          label="New password"
          type="password"
          placeholder="Enter a new password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          icon={Lock}
          autoComplete="new-password"
          autoFocus
        />
        <Input
          label="Confirm password"
          type="password"
          placeholder="Repeat the new password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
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
          Update password
        </Button>
      </form>
    </div>
  );
};

export default ResetPassword;
