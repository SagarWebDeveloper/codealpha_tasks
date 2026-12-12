import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/cn';

const navLinkClass = ({ isActive }) =>
  cn(
    'inline-flex items-center gap-1.5 text-sm font-medium transition',
    isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'
  );

const menuItemClass =
  'flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50';

function IconBadge({ icon: Icon, count, to, label }) {
  return (
    <Link
      to={to}
      className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      aria-label={label}
    >
      <Icon size={20} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);
  const { user, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const toast = useToast();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    const q = keyword.trim();
    navigate(q ? `/shop?keyword=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const mobileLink = 'block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-3">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-soft">
            <ShoppingBag size={18} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Shop<span className="text-brand-600">Sphere</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-6 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            <Home size={16} /> Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            <Store size={16} /> Shop
          </NavLink>
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden max-w-md flex-1 md:flex">
          <div className="relative w-full">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Search products..."
              className="input !pl-9"
              aria-label="Search products"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <div className="hidden sm:block">
            <IconBadge icon={Heart} count={wishlistCount} to="/wishlist" label="Wishlist" />
          </div>
          <IconBadge icon={ShoppingCart} count={itemCount} to="/cart" label="Cart" />

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-1.5 rounded-xl px-1.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="hidden sm:block">{user.name?.split(' ')[0]}</span>
                <ChevronDown size={16} className="hidden sm:block" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-elevated"
                  role="menu"
                >
                  <Link to="/profile" className={menuItemClass}>
                    <User size={16} /> My Profile
                  </Link>
                  <Link to="/orders" className={menuItemClass}>
                    <Package size={16} /> My Orders
                  </Link>
                  <Link to="/wishlist" className={menuItemClass}>
                    <Heart size={16} /> Wishlist
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className={menuItemClass}>
                      <LayoutDashboard size={16} /> Admin Dashboard
                    </Link>
                  )}
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={cn(menuItemClass, 'w-full text-rose-600 hover:bg-rose-50')}
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn btn-ghost">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <div className="container-page space-y-3 py-4">
            <form onSubmit={submitSearch}>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Search products..."
                  className="input !pl-9"
                />
              </div>
            </form>

            <nav className="grid gap-1">
              <NavLink to="/" end className={mobileLink}>
                Home
              </NavLink>
              <NavLink to="/shop" className={mobileLink}>
                Shop
              </NavLink>
              <NavLink to="/wishlist" className={mobileLink}>
                Wishlist ({wishlistCount})
              </NavLink>
              <NavLink to="/cart" className={mobileLink}>
                Cart ({itemCount})
              </NavLink>

              {user ? (
                <>
                  <NavLink to="/profile" className={mobileLink}>
                    My Profile
                  </NavLink>
                  <NavLink to="/orders" className={mobileLink}>
                    My Orders
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" className={mobileLink}>
                      Admin Dashboard
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link to="/login" className="btn btn-secondary">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    Sign up
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
