import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-16">
      <div className="text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Compass size={30} />
        </span>
        <p className="mt-6 text-5xl font-extrabold tracking-tight text-slate-900">404</p>
        <h1 className="mt-2 text-xl font-bold text-slate-900">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            <Home size={16} /> Go home
          </Link>
          <Link to="/shop" className="btn btn-secondary">
            Browse products
          </Link>
        </div>
      </div>
    </div>
  );
}
