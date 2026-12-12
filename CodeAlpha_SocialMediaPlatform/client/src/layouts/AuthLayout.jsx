import { Link, Outlet } from 'react-router-dom';
import { CheckCircle2, MessageSquare, Users, Zap } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const FEATURES = [
  { icon: Users, text: 'Follow creators and build your circle' },
  { icon: Zap, text: 'Real-time notifications and chat' },
  { icon: MessageSquare, text: 'Share moments with rich posts and comments' },
];

export const AuthLayout = () => (
  <div className="relative min-h-screen lg:grid lg:grid-cols-2">
    <div className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-indigo-800 to-slate-950" />
      <div className="absolute inset-0 bg-grid opacity-[0.15]" />
      <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-80 w-80 rounded-full bg-accent-500/20 blur-3xl" />

      <div className="relative">
        <Logo size="lg" className="[&_span:last-child]:text-white" />
        <h1 className="mt-16 max-w-md font-display text-4xl font-bold leading-tight">
          Your world, <span className="text-gradient">beautifully connected.</span>
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
          ConnectSphere is a modern social home for sharing ideas, following people you love, and
          talking in real time.
        </p>

        <ul className="mt-10 space-y-4">
          {FEATURES.map((feature) => (
            <li key={feature.text} className="flex items-center gap-3 text-sm text-slate-200">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10">
                <feature.icon className="h-4 w-4 text-accent-400" />
              </span>
              {feature.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex items-center gap-2 text-xs text-slate-400">
        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        Secure JWT authentication · MongoDB persistence · Socket.IO realtime
      </div>
    </div>

    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#070b17]">
      <div className="flex items-center justify-between px-5 py-4 lg:hidden">
        <Logo size="sm" />
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-8">
        <div className="w-full max-w-md">
          <div className="mb-6 hidden justify-end lg:flex">
            <ThemeToggle />
          </div>
          <Outlet />
          <p className="mt-8 text-center text-xs text-slate-400">
            <Link to="/" className="font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  </div>
);

export default AuthLayout;
