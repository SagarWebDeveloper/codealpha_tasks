import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Check, PackageX, XCircle } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { orderService } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDateTime } from '../utils/formatDate';
import { cn } from '../utils/cn';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const TRACK_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function OrderDetails() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isAdminView = pathname.startsWith('/admin');
  const backTo = isAdminView ? '/admin/orders' : '/orders';
  const backLabel = isAdminView ? 'Back to admin orders' : 'Back to orders';
  const { success, error: notifyError } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const data = await orderService.getById(id);
      setOrder(data.order);
    } catch (error) {
      if (error?.response?.status === 404 || error?.response?.status === 403) setNotFound(true);
      else notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const data = await orderService.cancel(order._id);
      setOrder(data.order);
      success('Order cancelled successfully');
      setConfirmCancel(false);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page grid min-h-[50vh] place-items-center py-16">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={PackageX}
          title="Order not found"
          description="This order does not exist or you do not have permission to view it."
          action={
            <Link to={backTo} className="btn btn-primary">
              {backLabel}
            </Link>
          }
        />
      </div>
    );
  }

  const ownerId = typeof order.user === 'string' ? order.user : order.user?._id;
  const isOwner = ownerId && user?._id && String(ownerId) === String(user._id);
  const canCancel = isOwner && ['Pending', 'Confirmed'].includes(order.orderStatus);
  const currentStep = TRACK_STEPS.indexOf(order.orderStatus);
  const isCancelled = order.orderStatus === 'Cancelled';

  return (
    <div className="container-page py-8">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> {backLabel}
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Order #{order._id.slice(-8).toUpperCase()}
            </h1>
            <StatusBadge status={order.orderStatus} />
          </div>
          <p className="mt-1 text-sm text-slate-500">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        {canCancel && (
          <button type="button" onClick={() => setConfirmCancel(true)} className="btn btn-danger">
            <XCircle size={16} /> Cancel order
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Order tracking</h2>

            {isCancelled ? (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                This order was cancelled. Any deducted stock has been restored.
              </div>
            ) : (
              <ol className="mt-5 grid gap-3 sm:grid-cols-5">
                {TRACK_STEPS.map((step, index) => {
                  const done = index <= currentStep;
                  return (
                    <li key={step} className="flex items-center gap-2 sm:flex-col sm:text-center">
                      <span
                        className={cn(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-full border-2',
                          done
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-200 bg-white text-slate-300'
                        )}
                      >
                        {done ? <Check size={16} /> : <span className="h-2 w-2 rounded-full bg-current" />}
                      </span>
                      <span
                        className={cn(
                          'text-xs font-medium sm:mt-1',
                          done ? 'text-slate-900' : 'text-slate-400'
                        )}
                      >
                        {step}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Items</h2>
            <div className="mt-4 space-y-4">
              {order.orderItems.map((item) => (
                <div key={item.product} className="flex items-center gap-3">
                  <Link
                    to={`/products/${item.product}`}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                  >
                    <img
                      src={getImageUrl(item.image)}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/products/${item.product}`}
                      className="line-clamp-2 text-sm font-medium text-slate-800 hover:text-brand-700"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Shipping address</h2>
              <div className="mt-3 text-sm leading-6 text-slate-600">
                <p className="font-semibold text-slate-800">{order.shippingAddress.fullName}</p>
                <p>{order.shippingAddress.street}</p>
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
                </p>
                <p>{order.shippingAddress.country}</p>
                <p className="mt-1">Phone: {order.shippingAddress.phone}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Order info</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Payment method</dt>
                  <dd className="font-medium text-slate-800">{order.paymentMethod}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Payment status</dt>
                  <dd className="font-medium text-slate-800">{order.paymentStatus}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Placed by</dt>
                  <dd className="font-medium text-slate-800">{order.user?.name || user?.name}</dd>
                </div>
              </dl>
              {order.notes && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Notes</p>
                  <p className="mt-1 text-sm text-slate-600">{order.notes}</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Payment summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Items</span>
                <span className="font-medium text-slate-800">{formatCurrency(order.itemsPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Shipping</span>
                <span className="font-medium text-slate-800">
                  {order.shippingPrice === 0 ? 'Free' : formatCurrency(order.shippingPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tax</span>
                <span className="font-medium text-slate-800">{formatCurrency(order.taxPrice)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3">
                <span className="font-semibold text-slate-900">Total</span>
                <span className="text-lg font-extrabold text-slate-900">{formatCurrency(order.totalPrice)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this order?"
        footer={
          <>
            <button type="button" onClick={() => setConfirmCancel(false)} className="btn btn-secondary">
              Keep order
            </button>
            <button type="button" onClick={handleCancel} disabled={cancelling} className="btn btn-danger">
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Your order will be cancelled and the items returned to stock. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
