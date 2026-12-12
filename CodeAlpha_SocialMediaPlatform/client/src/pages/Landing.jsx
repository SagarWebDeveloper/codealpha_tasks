import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Compass,
  Heart,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { Button } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: Users,
    title: 'Your circle, your feed',
    description: 'Follow the people who inspire you and get a personalized home feed that stays relevant.',
  },
  {
    icon: MessageSquare,
    title: 'Real-time conversations',
    description: 'Private messaging with typing indicators, online presence and instant delivery via Socket.IO.',
  },
  {
    icon: Bell,
    title: 'Notifications that matter',
    description: 'Likes, comments, follows and mentions arrive instantly with a live unread counter.',
  },
  {
    icon: Compass,
    title: 'Explore & discover',
    description: 'Find new creators, trending hashtags and fresh posts through powerful search and discovery.',
  },
  {
    icon: ImageIcon,
    title: 'Share your moments',
    description: 'Post thoughts and up to four images, edit anytime, and save favourites to bookmarks.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by design',
    description: 'Hashed passwords, HTTP-only JWT cookies, rate limiting, validation and role-based access.',
  },
];

const STEPS = [
  { icon: Sparkles, title: 'Create your account', text: 'Sign up in seconds with a unique username and a secure password.' },
  { icon: Compass, title: 'Build your sphere', text: 'Follow creators, explore trending tags and personalize your feed.' },
  { icon: Send, title: 'Share & connect', text: 'Post updates, chat in real time and grow your community.' },
];

const Landing = () => {
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 dark:bg-[#070b17]">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 dark:opacity-20" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-1/3 h-72 w-72 rounded-full bg-accent-500/10 blur-3xl" />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
        <Logo />
        <div className="flex items-center gap-1.5">
          <nav className="mr-3 hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="hover:text-brand-600 dark:hover:text-brand-300">
              Features
            </a>
            <a href="#how" className="hover:text-brand-600 dark:hover:text-brand-300">
              How it works
            </a>
            <a href="#stack" className="hover:text-brand-600 dark:hover:text-brand-300">
              Tech
            </a>
          </nav>
          <ThemeToggle />
          {user ? (
            <Link to="/home" className="ml-1">
              <Button size="sm">
                Open feed <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="ml-1 hidden sm:block">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 lg:grid-cols-2 lg:px-8 lg:pt-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-600 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" /> CodeAlpha Full Stack Internship · Task 2
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
            A social home for your <span className="text-gradient">ideas, people</span> and moments.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            ConnectSphere brings together a personalized feed, real-time chat, instant notifications
            and beautiful profiles — all in one fast, secure and responsive platform.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={user ? '/home' : '/register'}>
              <Button size="lg">
                {user ? 'Open ConnectSphere' : 'Create your account'} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to={user ? '/explore' : '/login'}>
              <Button variant="outline" size="lg">
                {user ? 'Explore' : 'I already have an account'}
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Free to use
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-brand-500" /> Secure auth
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-500" /> Realtime
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-500/20 via-indigo-500/10 to-accent-500/20 blur-2xl" />
          <div className="relative overflow-hidden rounded-[1.75rem] border border-white/20 bg-white/80 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/70">
            <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-3.5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <span className="text-[11px] font-medium text-slate-400">connectsphere.app/feed</span>
              <Sparkles className="h-4 w-4 text-brand-500" />
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-orange-400 text-sm font-bold text-white">
                  MC
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Maya Chen</p>
                  <p className="text-[11px] text-slate-400">@maya.chen · 2m ago</p>
                </div>
                <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-semibold text-brand-600 dark:text-brand-300">
                  Following
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                Hot take: accessibility is not a feature you add at the end — it is the foundation of
                a good interface. <span className="text-brand-600 dark:text-brand-300">#frontend</span>{' '}
                <span className="text-brand-600 dark:text-brand-300">#a11y</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-24 rounded-xl bg-gradient-to-br from-brand-500/30 to-indigo-500/30" />
                <div className="h-24 rounded-xl bg-gradient-to-br from-accent-500/30 to-emerald-500/20" />
              </div>
              <div className="flex items-center gap-5 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 text-rose-500">
                  <Heart className="h-4 w-4 fill-current" /> 128
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-4 w-4" /> 24
                </span>
                <span className="inline-flex items-center gap-1">
                  <Send className="h-4 w-4" /> Share
                </span>
              </div>

              <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 px-3.5 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-600 dark:text-brand-300">
                  <Bell className="h-3.5 w-3.5" /> New notification
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Alex Rivera liked your post · just now
                </p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-5 -left-5 hidden animate-float items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl dark:border-white/10 dark:bg-slate-900 sm:flex">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Live updates</p>
              <p className="text-[10px] text-slate-400">Powered by Socket.IO</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative z-10 mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600 dark:text-brand-300">
            Everything you need
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
            Built for real connection
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            More than a feed. ConnectSphere blends social discovery, rich posts and live
            conversations into a single polished experience.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="card card-hover p-6">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                {feature.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="relative z-10 mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white px-6 py-12 dark:border-white/10 dark:bg-slate-900/60 sm:px-10">
          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/25">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="stack" className="relative z-10 mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
            Built with a modern MERN stack
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {['MongoDB', 'Express', 'React', 'Node.js', 'Tailwind CSS', 'Socket.IO', 'JWT', 'Cloudinary'].map(
              (tech) => (
                <span key={tech} className="chip">
                  {tech}
                </span>
              ),
            )}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-5xl px-5 pb-20 pt-10 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-indigo-600 to-slate-950 px-6 py-14 text-center text-white sm:px-12">
          <div className="absolute inset-0 bg-grid opacity-10" />
          <div className="pointer-events-none absolute -left-10 top-0 h-48 w-48 rounded-full bg-accent-400/20 blur-3xl" />
          <h2 className="relative font-display text-3xl font-bold sm:text-4xl">
            Ready to find your sphere?
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-slate-200">
            Join ConnectSphere and start sharing, following and connecting today. It takes less than
            a minute to get started.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link to={user ? '/home' : '/register'}>
              <Button size="lg" variant="secondary" className="bg-white text-slate-900 hover:bg-slate-100">
                {user ? 'Go to your feed' : 'Create free account'} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to={user ? '/explore' : '/login'}>
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:border-white/60 hover:text-white">
                {user ? 'Explore' : 'Sign in'}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-slate-200/80 py-8 dark:border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 sm:flex-row lg:px-8">
          <Logo size="sm" />
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} ConnectSphere · CodeAlpha Full Stack Internship
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3.5 w-3.5" /> Realtime
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
