import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, ShieldCheck, Truck, Sparkles } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-2 text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
            <ShoppingBag size={18} />
          </span>
          <span className="text-lg font-extrabold">ShopSphere</span>
        </Link>

        <div className="relative">
          <h1 className="text-3xl font-extrabold leading-tight">
            Shop smarter.
            <br />
            Live better.
          </h1>
          <p className="mt-4 max-w-sm text-brand-100">
            Curated products, secure checkout and fast delivery — all in one modern store.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-brand-100">
            <li className="flex items-center gap-2">
              <ShieldCheck size={18} /> Secure JWT authentication
            </li>
            <li className="flex items-center gap-2">
              <Truck size={18} /> Fast, trackable delivery
            </li>
            <li className="flex items-center gap-2">
              <Sparkles size={18} /> Handpicked quality products
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-brand-200">
          © {new Date().getFullYear()} ShopSphere
        </p>
      </div>

      <div className="flex flex-col bg-slate-50">
        <div className="flex items-center justify-between p-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft size={16} /> Back to store
          </Link>
          <Link to="/" className="flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
              <ShoppingBag size={16} />
            </span>
            <span className="font-extrabold text-slate-900">ShopSphere</span>
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
