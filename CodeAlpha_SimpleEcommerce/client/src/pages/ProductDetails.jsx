import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronRight,
  Heart,
  PackageX,
  ShieldCheck,
  ShoppingCart,
  Truck,
  RotateCcw,
  Star,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductSkeleton from '../components/ProductSkeleton';
import Price from '../components/ui/Price';
import Rating from '../components/ui/Rating';
import QuantityInput from '../components/ui/QuantityInput';
import EmptyState from '../components/ui/EmptyState';
import { productService } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { formatDate } from '../utils/formatDate';
import { cn } from '../utils/cn';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import { useToast } from '../hooks/useToast';

function DetailsSkeleton() {
  return (
    <div className="container-page py-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-2xl bg-slate-100" />
        <div className="space-y-4">
          <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
          <div className="h-8 w-3/4 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
          <div className="h-10 w-32 animate-pulse rounded bg-slate-100" />
          <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { success, info, error: notifyError } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [tab, setTab] = useState('description');
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setRelatedLoading(true);
    setNotFound(false);
    try {
      const productRes = await productService.getById(id);
      const data = productRes.product;
      setProduct(data);
      setActiveImage(0);
      setQuantity(1);

      const [relatedRes, reviewsRes] = await Promise.all([
        productService.getRelated(data._id).catch(() => ({ products: [] })),
        productService.getReviews(data._id).catch(() => ({ reviews: [] })),
      ]);
      setRelated(relatedRes.products || []);
      setReviews(reviewsRes.reviews || []);
    } catch (error) {
      if (error?.response?.status === 404) setNotFound(true);
      else notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRelatedLoading(false);
    }
  }, [id, notifyError]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const requireAuth = () => {
    if (!user) {
      info('Please log in to continue');
      navigate('/login', { state: { from: { pathname: `/products/${id}` } } });
      return false;
    }
    return true;
  };

  const handleAddToCart = async () => {
    if (!requireAuth()) return;
    setAddingToCart(true);
    try {
      await addToCart(product._id, quantity);
      success(`${product.name} added to cart`);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!requireAuth()) return;
    try {
      await addToCart(product._id, quantity);
      navigate('/checkout');
    } catch (error) {
      notifyError(getErrorMessage(error));
    }
  };

  const handleWishlist = async () => {
    if (!requireAuth()) return;
    const wasInWishlist = isInWishlist(product._id);
    try {
      await toggleWishlist(product._id);
      success(wasInWishlist ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error) {
      notifyError(getErrorMessage(error));
    }
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!requireAuth()) return;
    setSubmittingReview(true);
    try {
      await productService.createReview({
        product: product._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      success('Thanks for your review');
      setReviewForm({ rating: 5, comment: '' });
      const [productRes, reviewsRes] = await Promise.all([
        productService.getById(product._id),
        productService.getReviews(product._id),
      ]);
      setProduct(productRes.product);
      setReviews(reviewsRes.reviews || []);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <DetailsSkeleton />;

  if (notFound || !product) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          description="This product may have been removed or is no longer available."
          action={
            <Link to="/shop" className="btn btn-primary">
              Continue shopping
            </Link>
          }
        />
      </div>
    );
  }

  const images = product.images && product.images.length ? product.images : [];
  const outOfStock = product.stock <= 0;
  const inWishlist = isInWishlist(product._id);
  const discount =
    product.discountPrice > 0 && product.discountPrice < product.price
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;
  const categoryName = product.category?.name || product.category || 'Uncategorised';

  return (
    <div className="container-page py-8">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
        <Link to="/" className="hover:text-brand-700">
          Home
        </Link>
        <ChevronRight size={12} />
        <Link to="/shop" className="hover:text-brand-700">
          Shop
        </Link>
        <ChevronRight size={12} />
        <span className="line-clamp-1 font-medium text-slate-700">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <img
              src={getImageUrl(images[activeImage])}
              alt={product.name}
              className="h-full w-full object-cover"
            />
            {discount > 0 && (
              <span className="badge absolute left-4 top-4 bg-rose-600 text-white">-{discount}%</span>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    'h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-slate-50',
                    activeImage === index ? 'border-brand-600' : 'border-transparent'
                  )}
                  aria-label={`View image ${index + 1}`}
                >
                  <img
                    src={getImageUrl(image)}
                    alt={`${product.name} ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          {product.brand && (
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
              {product.brand}
            </p>
          )}
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {product.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Rating value={product.rating} size={18} />
            <span className="text-sm font-medium text-slate-700">
              {Number(product.rating || 0).toFixed(1)}
            </span>
            <button
              type="button"
              onClick={() => setTab('reviews')}
              className="text-sm text-brand-700 hover:underline"
            >
              {product.numReviews || 0} review(s)
            </button>
          </div>

          <div className="mt-5">
            <Price price={product.price} discountPrice={product.discountPrice} size="xl" />
            <p className="mt-1 text-xs text-slate-500">Inclusive of all taxes</p>
          </div>

          <div className="mt-5 flex items-center gap-2 text-sm">
            {outOfStock ? (
              <span className="font-semibold text-rose-600">Out of stock</span>
            ) : product.stock <= 5 ? (
              <span className="font-semibold text-amber-600">Only {product.stock} left in stock</span>
            ) : (
              <span className="font-semibold text-emerald-600">In stock</span>
            )}
          </div>

          <p className="mt-5 text-sm leading-6 text-slate-600">{product.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityInput
              value={quantity}
              onChange={setQuantity}
              min={1}
              max={Math.max(1, Math.min(product.stock, 99))}
              disabled={outOfStock}
            />
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={outOfStock || addingToCart}
              className="btn btn-primary flex-1 sm:flex-none"
            >
              <ShoppingCart size={18} />
              {addingToCart ? 'Adding…' : 'Add to cart'}
            </button>
            <button
              type="button"
              onClick={handleWishlist}
              className={cn(
                'btn btn-secondary',
                inWishlist && 'border-rose-200 text-rose-600'
              )}
            >
              <Heart size={18} className={cn(inWishlist && 'fill-rose-500 text-rose-500')} />
              {inWishlist ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={outOfStock}
            className="btn btn-dark mt-3 w-full"
          >
            Buy now
          </button>

          <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Truck size={18} className="text-brand-600" /> Fast delivery
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <ShieldCheck size={18} className="text-brand-600" /> Secure checkout
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <RotateCcw size={18} className="text-brand-600" /> Easy returns
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
            <span>
              Category: <strong className="text-slate-700">{categoryName}</strong>
            </span>
            {product.tags?.length > 0 && (
              <span>
                Tags: <strong className="text-slate-700">{product.tags.join(', ')}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-14">
        <div className="flex gap-6 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setTab('description')}
            className={cn(
              'border-b-2 pb-3 text-sm font-semibold transition',
              tab === 'description'
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            )}
          >
            Description
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={cn(
              'border-b-2 pb-3 text-sm font-semibold transition',
              tab === 'reviews'
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            )}
          >
            Reviews ({reviews.length})
          </button>
        </div>

        {tab === 'description' ? (
          <div className="mt-6 max-w-3xl space-y-4 text-sm leading-7 text-slate-600">
            <p>{product.description}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              <li className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <span className="text-xs uppercase tracking-wide text-slate-400">Brand</span>
                <p className="font-medium text-slate-800">{product.brand || 'Unbranded'}</p>
              </li>
              <li className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <span className="text-xs uppercase tracking-wide text-slate-400">Category</span>
                <p className="font-medium text-slate-800">{categoryName}</p>
              </li>
              <li className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <span className="text-xs uppercase tracking-wide text-slate-400">Availability</span>
                <p className="font-medium text-slate-800">
                  {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
                </p>
              </li>
              <li className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <span className="text-xs uppercase tracking-wide text-slate-400">Payment</span>
                <p className="font-medium text-slate-800">Cash on Delivery</p>
              </li>
            </ul>
          </div>
        ) : (
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
                  No reviews yet. Be the first to share your experience.
                </p>
              ) : (
                reviews.map((review) => (
                  <div key={review._id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {review.user?.name || 'Customer'}
                        </p>
                        <p className="text-xs text-slate-400">{formatDate(review.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={14}
                            className={
                              star <= review.rating
                                ? 'fill-accent-400 text-accent-400'
                                : 'text-slate-300'
                            }
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{review.comment}</p>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">Write a review</h3>
              {user ? (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Your rating</p>
                    <div className="mt-1 flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewForm((prev) => ({ ...prev, rating: star }))}
                          aria-label={`Rate ${star} star`}
                        >
                          <Star
                            size={24}
                            className={
                              star <= reviewForm.rating
                                ? 'fill-accent-400 text-accent-400'
                                : 'text-slate-300'
                            }
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500" htmlFor="review-comment">
                      Comment
                    </label>
                    <textarea
                      id="review-comment"
                      value={reviewForm.comment}
                      onChange={(event) =>
                        setReviewForm((prev) => ({ ...prev, comment: event.target.value }))
                      }
                      rows={4}
                      required
                      maxLength={1000}
                      placeholder="What did you like or dislike?"
                      className="input mt-1 resize-none"
                    />
                  </div>
                  <button type="submit" disabled={submittingReview} className="btn btn-primary w-full">
                    {submittingReview ? 'Submitting…' : 'Submit review'}
                  </button>
                </form>
              ) : (
                <div className="mt-3 text-sm text-slate-600">
                  <p>Please log in to write a review.</p>
                  <Link to="/login" className="btn btn-primary mt-4 w-full">
                    Log in
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">You may also like</h2>
          <Link to="/shop" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
            View all
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {relatedLoading
            ? Array.from({ length: 4 }).map((_, index) => <ProductSkeleton key={index} />)
            : related.map((item) => <ProductCard key={item._id} product={item} />)}
        </div>
        {!relatedLoading && related.length === 0 && (
          <p className="mt-4 text-sm text-slate-500">No related products available right now.</p>
        )}
      </section>
    </div>
  );
}
