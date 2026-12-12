import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductSkeleton from '../components/ProductSkeleton';
import EmptyState from '../components/ui/EmptyState';
import { useWishlist } from '../hooks/useWishlist';

export default function Wishlist() {
  const { products, loading } = useWishlist();

  return (
    <div className="container-page py-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your wishlist</h1>
        <p className="text-sm text-slate-500">
          {loading ? 'Loading saved products…' : `${products.length} saved product(s)`}
        </p>
      </div>

      <div className="mt-6">
        {loading && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <ProductSkeleton key={index} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product to save it here for later."
            action={
              <Link to="/shop" className="btn btn-primary">
                Browse products <ArrowRight size={16} />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
