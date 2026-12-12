import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Lock, ShoppingBag, Truck } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import { orderService } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { formatCurrency } from '../utils/formatCurrency';

export default function Checkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, refresh } = useCart();
  const { success, error: notifyError } = useToast();

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || 'India',
  });
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const items = cart.items || [];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const data = await orderService.create({
        orderItems: items.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
        })),
        shippingAddress: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim(),
          country: form.country.trim(),
        },
        paymentMethod: 'COD',
        notes: notes.trim(),
      });

      await refresh();
      success('Order placed successfully');
      navigate(`/orders/${data.order._id}`, { replace: true });
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          description="Your cart is empty. Add a few products before placing an order."
          action={
            <Link to="/shop" className="btn btn-primary">
              Browse products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Back to cart
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Checkout</h1>
        <p className="text-sm text-slate-500">Confirm your delivery details and place your order.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Shipping address</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="text-sm font-medium text-slate-700">
                  Full name
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  required
                  value={form.fullName}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="phone" className="text-sm font-medium text-slate-700">
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  required
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  className="input mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="street" className="text-sm font-medium text-slate-700">
                  Street address
                </label>
                <input
                  id="street"
                  name="street"
                  required
                  value={form.street}
                  onChange={handleChange}
                  placeholder="House no., street, area"
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="city" className="text-sm font-medium text-slate-700">
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  required
                  value={form.city}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="state" className="text-sm font-medium text-slate-700">
                  State
                </label>
                <input
                  id="state"
                  name="state"
                  required
                  value={form.state}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="postalCode" className="text-sm font-medium text-slate-700">
                  Postal code
                </label>
                <input
                  id="postalCode"
                  name="postalCode"
                  required
                  value={form.postalCode}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="country" className="text-sm font-medium text-slate-700">
                  Country
                </label>
                <input
                  id="country"
                  name="country"
                  required
                  value={form.country}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Payment method</h2>
            <div className="mt-4 rounded-xl border-2 border-brand-600 bg-brand-50/60 p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-brand-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
                </span>
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    Cash on Delivery <BadgeCheck size={16} className="text-brand-600" />
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pay in cash when your order is delivered. The only available payment method.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label htmlFor="notes" className="text-sm font-medium text-slate-700">
                Order notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Delivery instructions, landmark, etc."
                className="input mt-1 resize-none"
              />
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Your order</h2>

            <div className="mt-4 space-y-3">
              {items.map((item) => (
                <div key={item.product._id} className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <img
                      src={getImageUrl(item.product.images?.[0])}
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-slate-700 px-1 text-[10px] font-bold text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-slate-800">{item.product.name}</p>
                    <p className="text-xs text-slate-500">{formatCurrency(item.unitPrice)} each</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{formatCurrency(item.lineTotal)}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-medium text-slate-800">{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Shipping</span>
                <span className="font-medium text-slate-800">
                  {cart.shipping === 0 ? 'Free' : formatCurrency(cart.shipping)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="font-semibold text-slate-900">Total</span>
                <span className="text-lg font-extrabold text-slate-900">{formatCurrency(cart.total)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary mt-5 w-full">
              {submitting ? 'Placing order…' : 'Place order'}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Lock size={12} /> Secure checkout
            </p>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Truck size={12} /> Delivery in 3–7 business days
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
