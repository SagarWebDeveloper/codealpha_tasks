import { Link } from 'react-router-dom';
import { ShoppingBag, Truck, ShieldCheck, RotateCcw } from 'lucide-react';

const shopLinks = [
  { label: 'All products', to: '/shop' },
  { label: 'Wishlist', to: '/wishlist' },
  { label: 'Shopping cart', to: '/cart' },
];

const accountLinks = [
  { label: 'My profile', to: '/profile' },
  { label: 'My orders', to: '/orders' },
  { label: 'Login', to: '/login' },
  { label: 'Create account', to: '/register' },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-soft">
              <ShoppingBag size={18} />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Shop<span className="text-brand-600">Sphere</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-500">
            A modern MERN-stack store built for a clean, trustworthy shopping experience. Curated
            products, secure accounts and reliable delivery.
          </p>
          <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Truck size={15} className="text-brand-600" /> Fast delivery
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-brand-600" /> Secure checkout
            </span>
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw size={15} className="text-brand-600" /> Easy returns
            </span>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-900">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            {shopLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="transition hover:text-brand-700">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-900">Account</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            {accountLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="transition hover:text-brand-700">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} ShopSphere. Built with the MERN stack.</p>
          <p className="text-slate-400">Cash on Delivery · Secure authentication</p>
        </div>
      </div>
    </footer>
  );
}
