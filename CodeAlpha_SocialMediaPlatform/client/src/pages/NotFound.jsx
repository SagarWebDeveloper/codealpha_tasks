import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { Button } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NotFound = () => {
  const { user } = useAuth();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-5 dark:bg-[#070b17]">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 dark:opacity-20" />
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />

      <div className="relative text-center">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <p className="font-display text-8xl font-extrabold tracking-tight text-gradient sm:text-9xl">
          404
        </p>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Lost in the sphere
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
          The page you are looking for does not exist, was moved, or is no longer available.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to={user ? '/home' : '/'}>
            <Button>
              <Home className="h-4 w-4" /> {user ? 'Back to feed' : 'Back to home'}
            </Button>
          </Link>
          <Link to={user ? '/explore' : '/login'}>
            <Button variant="outline">
              <Compass className="h-4 w-4" /> {user ? 'Explore' : 'Sign in'}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
