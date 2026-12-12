import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  BadgeCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductSkeleton from '../components/ProductSkeleton';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { getImageUrl } from '../utils/imageUrl';

const valueProps = [
  { icon: Truck, title: 'Fast delivery', text: 'Reliable shipping with order tracking.' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'Protected accounts and validated orders.' },
  { icon: RotateCcw, title: 'Easy returns', text: 'Simple, transparent returns policy.' },
  { icon: BadgeCheck, title: 'Cash on Delivery', text: 'Pay when your order arrives.' },
];

function SectionHeader({ eyebrow, title, to, linkLabel }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">{eyebrow}</p>
        )}
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{title}</h2>
      </div>
      {to && (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
        >
          {linkLabel || 'View all'} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

function ProductGrid({ products, loading, skeletonCount = 8 }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <ProductSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
        <p className="text-sm text-slate-500">No products to show yet. Check back soon.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}

export default function Home() {
  const { error: notifyError } = useToast();
  const [featured, setFeatured] = useState([]);
  const [arrivals, setArrivals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const [featuredRes, arrivalsRes, categoriesRes] = await Promise.all([
          productService.getFeatured(),
          productService.getAll({ sort: 'newest', limit: 8 }),
          categoryService.getAll(),
        ]);
        if (!active) return;
        setFeatured(featuredRes.products || []);
        setArrivals(arrivalsRes.products || []);
        setCategories(categoriesRes.categories || []);
      } catch (error) {
        if (active) notifyError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [notifyError]);

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-700 to-brand-900">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />

        <div className="container-page relative grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="text-white">
            <span className="badge border border-white/20 bg-white/10 text-white">
              <Sparkles size={14} /> New season essentials
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
              Everything you need,
              <br />
              in one modern store.
            </h1>
            <p className="mt-4 max-w-md text-brand-100">
              Discover curated electronics, fashion and home essentials — with secure checkout and
              Cash on Delivery.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn btn-accent">
                Shop now <ArrowRight size={16} />
              </Link>
              <Link
                to="/shop?sort=rating"
                className="btn border border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <Star size={16} /> Top rated
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-brand-100">
              <span>
                <strong className="text-white">Curated</strong> quality products
              </span>
              <span>
                <strong className="text-white">COD</strong> available
              </span>
              <span>
                <strong className="text-white">Free</strong> shipping over ₹999
              </span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative mx-auto h-80 w-full max-w-md">
              <div className="absolute inset-0 rounded-3xl border border-white/15 bg-white/5 backdrop-blur" />
              <div className="absolute left-6 top-10 w-56 rounded-2xl bg-white p-4 shadow-elevated">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Truck size={20} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Fast delivery</p>
                    <p className="text-xs text-slate-500">Track every order</p>
                  </div>
                </div>
                <div className="mt-4 h-2 w-full rounded-full bg-slate-100">
                  <div className="h-2 w-3/4 rounded-full bg-brand-600" />
                </div>
              </div>
              <div className="absolute bottom-8 right-4 w-56 rounded-2xl bg-white p-4 shadow-elevated">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">Customer rating</p>
                  <span className="text-sm font-bold text-accent-500">4.9</span>
                </div>
                <div className="mt-2 flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={16} className="fill-accent-400 text-accent-400" />
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">Based on real reviews</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="container-page grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {valueProps.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <Icon size={20} />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">{title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {categories.length > 0 && (
        <section className="container-page py-14">
          <SectionHeader eyebrow="Browse" title="Shop by category" to="/shop" />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.slice(0, 6).map((category) => (
              <Link
                key={category._id}
                to={`/shop?category=${category.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white p-4 text-center transition hover:border-brand-200 hover:shadow-card"
              >
                {category.image ? (
                  <img
                    src={getImageUrl(category.image)}
                    alt={category.name}
                    className="mx-auto h-12 w-12 rounded-xl object-cover"
                  />
                ) : (
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-lg font-bold text-brand-600">
                    {category.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <p className="mt-3 text-sm font-semibold text-slate-800 group-hover:text-brand-700">
                  {category.name}
                </p>
                <p className="text-xs text-slate-400">{category.productCount} items</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container-page py-6">
        <SectionHeader eyebrow="Handpicked" title="Featured products" to="/shop?featured=true" />
        <div className="mt-6">
          <ProductGrid products={featured} loading={loading} skeletonCount={4} />
        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeader eyebrow="Just landed" title="Fresh arrivals" to="/shop" />
        <div className="mt-6">
          <ProductGrid products={arrivals} loading={loading} skeletonCount={8} />
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="overflow-hidden rounded-3xl bg-slate-900 px-8 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Ready to start shopping?</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">
            Create your account to save favourites, track orders and check out in seconds.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn btn-accent">
              Create free account
            </Link>
            <Link
              to="/shop"
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              Browse products
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
