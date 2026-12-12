import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, MailCheck, XCircle } from 'lucide-react';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Spinner } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';

const VerifyEmail = () => {
  const { token } = useParams();
  const { user, refreshUser } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Verifying your email…');

  useEffect(() => {
    let active = true;
    authService
      .verifyEmail(token)
      .then((data) => {
        if (!active) return;
        setStatus('success');
        setMessage(data.message || 'Your email is verified');
        if (user) refreshUser().catch(() => {});
      })
      .catch((error) => {
        if (!active) return;
        setStatus('error');
        setMessage(getErrorMessage(error, 'This verification link is invalid or expired'));
      });
    return () => {
      active = false;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 dark:bg-[#070b17]">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        {status === 'loading' ? (
          <>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-500/10 text-brand-500">
              <Spinner className="h-7 w-7" />
            </div>
            <h1 className="mt-5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Verifying your email
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Just a moment…</p>
          </>
        ) : status === 'success' ? (
          <>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-500">
              <MailCheck className="h-8 w-8" />
            </div>
            <h1 className="mt-5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Email verified
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{message}</p>
            <div className="mt-6 flex justify-center gap-2">
              <Link to={user ? '/home' : '/login'}>
                <Button>{user ? 'Go to your feed' : 'Sign in'}</Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-rose-500/10 text-rose-500">
              <XCircle className="h-8 w-8" />
            </div>
            <h1 className="mt-5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Verification failed
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{message}</p>
            <div className="mt-6 flex justify-center gap-2">
              <Link to={user ? '/settings' : '/login'}>
                <Button variant="outline">
                  <CheckCircle2 className="h-4 w-4" /> {user ? 'Open settings' : 'Sign in'}
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
