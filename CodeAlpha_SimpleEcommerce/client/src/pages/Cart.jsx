import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { formatCurrency } from '../utils/formatCurrency';
import { cn } from '../utils/cn';

export default function Cart() {
  const { cart, loading, updateQuantity, removeItem, clearCart } = useCart();
  const { success, error: notifyError } = useToast();
  const [busyKey, setBusyKey] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const items = cart.items || [];
  const remainingForFreeShipping = Math.max(0, (cart.freeShippingThreshold || 999) - (cart.subtotal || 0));
  const progress =
    cart.subtotal > 0
      ? Math.min(100, Math.round((cart.subtotal / (cart.freeShippingThreshold || 999)) * 100))
      : 0;

  const changeQuantity = async (item, nextQuantity) => {
    if (nextQuantity < 1) return;
    setBusyKey(item.product._id);
    try {
      await updateQuantity(item.product._id, nextQuantity);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemove = async (item) => {
    setBusyKey(item.product._id);
    try {
      await removeItem(item.product._id);
      success('Item removed from cart');
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setBusyKey(null);
    }
  };

  const handleClear = async () => {
    try {
      await clearCart();
      success('Cart cleared');
      setConfirmClear(false);
    } catch (error) {
      notifyError(getErrorMessage(error));
    }
  };

  if (loading && items.length === 0) {
    return (
      <div className="container-page grid min-h-[50vh] place-items-center py-16">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Looks like you haven't added anything yet. Explore our latest products and find something you love."
          action={
            <Link to="/shop" className="btn btn-primary">
              Start shopping <ArrowRight size={16} />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Shopping cart</h1>
          <p className="text-sm text-slate-500">{cart.itemCount} item(s) in your cart</p>
        </div>
        <button type="button" onClick={() => setConfirmClear(true)} className="btn btn-ghost text-rose-600">
          <Trash2 size={16} /> Clear cart
        </button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => {
            const product = item.product;
            const unavailable = product.isActive === false;
            const busy = busyKey === product._id;
            const maxQuantity = Math.max(1, Math.min(product.stock || 99, 99));

            return (
              <div
                key={product._id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"
              >
                <Link
                  to={`/products/${product.slug || product._id}`}
                  className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                >
                  <img
                    src={getImageUrl(product.images?.[0])}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/products/${product.slug || product._id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-brand-700"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatCurrency(item.unitPrice)} each
                      </p>
                      {unavailable && (
                        <p className="mt-1 text-xs font-semibold text-rose-600">
                          This product is no longer available
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      disabled={busy}
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove item"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, item.quantity - 1)}
                        disabled={busy || item.quantity <= 1}
                        className="grid h-9 w-9 place-items-center text-slate-500 hover:text-slate-900 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-9 text-center text-sm font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, item.quantity + 1)}
                        disabled={busy || item.quantity >= maxQuantity}
                        className="grid h-9 w-9 place-items-center text-slate-500 hover:text-slate-900 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <p className="text-base font-bold text-slate-900">{formatCurrency(item.lineTotal)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Order summary</h2>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-medium text-slate-800">{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Shipping</span>
                <span className={cn('font-medium', cart.shipping === 0 ? 'text-emerald-600' : 'text-slate-800')}>
                  {cart.shipping === 0 ? 'Free' : formatCurrency(cart.shipping)}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">Total</span>
                  <span className="text-lg font-extrabold text-slate-900">{formatCurrency(cart.total)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Cash on Delivery available</p>
              </div>
            </div>

            {remainingForFreeShipping > 0 ? (
              <div className="mt-5 rounded-xl bg-brand-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                  <Truck size={14} /> Add {formatCurrency(remainingForFreeShipping)} more for free shipping
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-brand-100">
                  <div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : (
              <p className="mt-5 flex items-center gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                <Truck size={14} /> You have unlocked free shipping
              </p>
            )}

            <Link to="/checkout" className="btn btn-primary mt-5 w-full">
              Proceed to checkout <ArrowRight size={16} />
            </Link>
            <Link to="/shop" className="btn btn-ghost mt-2 w-full">
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear your cart?"
        footer={
          <>
            <button type="button" onClick={() => setConfirmClear(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleClear} className="btn btn-danger">
              Clear cart
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">This will remove all items from your cart. This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
