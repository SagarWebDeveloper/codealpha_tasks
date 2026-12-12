import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import Rating from './ui/Rating';
import Price from './ui/Price';
import { getImageUrl } from '../utils/imageUrl';
import { cn } from '../utils/cn';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const toast = useToast();

  const outOfStock = product.stock <= 0;
  const inWishlist = isInWishlist(product._id);
  const image = getImageUrl(product.images?.[0]);
  const discount =
    product.discountPrice > 0 && product.discountPrice < product.price
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;

  const requireAuth = () => {
    if (!user) {
      toast.info('Please log in to continue');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleAddToCart = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!requireAuth()) return;
    try {
      await addToCart(product._id, 1);
      toast.success(`${product.name} added to cart`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!requireAuth()) return;
    try {
      await toggleWishlist(product._id);
      toast.success(inWishlist ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Link
      to={`/products/${product.slug || product._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-card"
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <img
          src={image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {discount > 0 && (
          <span className="badge absolute left-3 top-3 bg-rose-600 text-white">-{discount}%</span>
        )}
        {outOfStock && (
          <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-semibold text-slate-700">
            Out of stock
          </span>
        )}
        <button
          type="button"
          onClick={handleWishlist}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-500 shadow-soft transition hover:text-rose-600"
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={18} className={cn(inWishlist && 'fill-rose-500 text-rose-500')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {product.brand && (
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{product.brand}</p>
        )}
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-brand-700">
          {product.name}
        </h3>
        <div className="mt-2">
          <Rating value={product.rating} count={product.numReviews} size={14} />
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <Price price={product.price} discountPrice={product.discountPrice} />
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock}
            className="btn btn-primary h-9 w-9 !rounded-full !p-0"
            aria-label="Add to cart"
          >
            <ShoppingCart size={16} />
          </button>
        </div>
      </div>
    </Link>
  );
}
