import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Compass,
  Home,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Shield,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import Logo from '../components/Logo.jsx';
import Avatar from '../components/Avatar.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import SearchBar from '../components/SearchBar.jsx';
import RightRail from '../components/RightRail.jsx';
import { Button, IconButton } from '../components/ui.jsx';
import { cn } from '../utils/format.js';

const RAIL_ROUTES = ['/home', '/explore', '/bookmarks'];

const NavItem = ({ to, icon: Icon, label, badge, end }) => (
  <NavLink
    to={to}
    end={end}
    className={({ isActive }) =>
      cn(
        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
        isActive
          ? 'bg-brand-500/10 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white',
      )
    }
  >
    <span className="relative">
      <Icon className="h-5 w-5" />
      {badge ? (
        <span className="absolute -right-2 -top-2 grid min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
    </span>
    {label}
  </NavLink>
);

export const AppLayout = () => {
  const { user, logout, isAdmin } = useAuth();
  const { unreadNotifications, unreadMessages } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const showRail = RAIL_ROUTES.includes(location.pathname);

  const navItems = [
    { to: '/home', icon: Home, label: 'Home' },
    { to: '/explore', icon: Compass, label: 'Explore' },
    { to: '/notifications', icon: Bell, label: 'Notifications', badge: unreadNotifications },
    { to: '/messages', icon: MessageSquare, label: 'Messages', badge: unreadMessages },
    { to: '/bookmarks', icon: Bookmark, label: 'Bookmarks' },
  ];

  const secondaryNav = [
    { to: `/u/${user?.username}`, icon: User, label: 'Profile' },
    { to: '/settings', icon: Settings, label: 'Settings' },
    ...(isAdmin ? [{ to: '/admin', icon: Shield, label: 'Admin' }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white/70 px-4 py-5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60 lg:flex">
        <div className="px-2">
          <Logo />
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} end={item.to === '/home'} />
          ))}

          <div className="my-3 border-t border-slate-100 dark:border-white/10" />

          {secondaryNav.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        <div className="space-y-3">
          <Button fullWidth onClick={() => navigate('/create')}>
            <Plus className="h-4 w-4" /> Create post
          </Button>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-white/10">
            <Avatar user={user} size="sm" link />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {user?.name}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">@{user?.username}</p>
            </div>
            <ThemeToggle className="h-8 w-8" />
            <IconButton label="Sign out" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </IconButton>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/80 px-3 py-2.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#070b17]/80 lg:hidden">
          <Logo size="sm" />
          <div className="flex items-center gap-0.5">
            <IconButton label="Search" onClick={() => navigate('/explore')}>
              <Search className="h-5 w-5" />
            </IconButton>
            <div className="relative">
              <IconButton label="Notifications" onClick={() => navigate('/notifications')}>
                <Bell className="h-5 w-5" />
              </IconButton>
              {unreadNotifications ? (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />
              ) : null}
            </div>
            <ThemeToggle />
            <NavLink to={`/u/${user?.username}`} className="ml-1">
              <Avatar user={user} size="sm" />
            </NavLink>
          </div>
        </header>

        <main
          className={cn(
            'mx-auto flex w-full gap-6 px-0 pb-24 pt-3 sm:px-4 lg:px-8 lg:pb-10 lg:pt-6',
            showRail ? 'max-w-6xl' : 'max-w-5xl',
          )}
        >
          <div className={cn('min-w-0 flex-1', showRail && 'xl:max-w-[640px]')}>
            <div className="page-enter">
              <Outlet />
            </div>
          </div>

          {showRail ? (
            <aside className="hidden w-80 shrink-0 xl:block">
              <div className="sticky top-6 space-y-4">
                <SearchBar />
                <RightRail />
              </div>
            </aside>
          ) : null}
        </main>

        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200/80 bg-white/90 px-2 py-1.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#070b17]/90 lg:hidden">
          {[
            { to: '/home', icon: Home, label: 'Home' },
            { to: '/explore', icon: Compass, label: 'Explore' },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition',
                  isActive ? 'text-brand-600 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400',
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}

          <NavLink
            to="/create"
            aria-label="Create post"
            className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/40"
          >
            <Plus className="h-6 w-6" />
          </NavLink>

          <NavLink
            to="/notifications"
            className={({ isActive }) =>
              cn(
                'relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition',
                isActive ? 'text-brand-600 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400',
              )
            }
          >
            <Bell className="h-5 w-5" />
            Notifications
            {unreadNotifications ? (
              <span className="absolute right-1 top-0 h-2 w-2 rounded-full bg-rose-500" />
            ) : null}
          </NavLink>

          <NavLink
            to="/messages"
            className={({ isActive }) =>
              cn(
                'relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition',
                isActive ? 'text-brand-600 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400',
              )
            }
          >
            <MessageSquare className="h-5 w-5" />
            Messages
            {unreadMessages ? (
              <span className="absolute right-1 top-0 h-2 w-2 rounded-full bg-rose-500" />
            ) : null}
          </NavLink>
        </nav>
      </div>
    </div>
  );
};

export default AppLayout;
