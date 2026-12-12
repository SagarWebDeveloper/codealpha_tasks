import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusSquare,
  ShoppingBag,
  Store,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { cn } from '../utils/cn';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/products/new', label: 'Add product', icon: PlusSquare },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/users', label: 'Customers', icon: Users },
];

const linkClass = ({ isActive }) =>
  cn(
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
    isActive
      ? 'bg-brand-600 text-white shadow-soft'
      : 'text-slate-300 hover:bg-white/10 hover:text-white'
  );

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    success('Logged out successfully');
    navigate('/');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-slate-900 p-4 text-white">
      <Link to="/admin" className="flex items-center gap-2 px-2 py-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600">
          <ShoppingBag size={18} />
        </span>
        <div>
          <p className="text-sm font-extrabold leading-tight">
            Shop<span className="text-brand-400">Sphere</span>
          </p>
          <p className="text-[11px] text-slate-400">Admin panel</p>
        </div>
      </Link>

      <nav className="mt-4 space-y-1">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Signed in as</p>
        <p className="mt-1 truncate text-sm font-semibold">{user?.name}</p>
        <p className="truncate text-xs text-slate-400">{user?.email}</p>
      </div>

      <div className="mt-auto space-y-1 pt-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <Store size={18} /> Back to store
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block">
        <div className="fixed inset-y-0 left-0 w-[260px]">{sidebar}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full w-72">{sidebar}</div>
        </div>
      )}

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="flex items-center gap-1.5 text-sm text-slate-500">
            <LayoutDashboard size={16} className="text-brand-600" />
            <span className="hidden sm:inline">Admin</span>
            <ChevronRight size={14} className="hidden sm:inline" />
            <span className="font-semibold text-slate-800">Dashboard</span>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <Link to="/" className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:block">
              View store
            </Link>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
