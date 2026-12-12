import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package, PackageSearch, XCircle } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { orderService } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';
import { useToast } from '../hooks/useToast';

export default function MyOrders() {
  const { success, error: notifyError } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getMyOrders();
      setOrders(data.orders || []);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const data = await orderService.cancel(cancelTarget._id);
      setOrders((prev) => prev.map((order) => (order._id === data.order._id ? data.order : order)));
      success('Order cancelled successfully');
      setCancelTarget(null);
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

  return (
    <div className="container-page py-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My orders</h1>
        <p className="text-sm text-slate-500">Track and manage your ShopSphere purchases.</p>
      </div>

      <div className="mt-6">
        {orders.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No orders yet"
            description="When you place your first order it will appear here with live status updates."
            action={
              <Link to="/shop" className="btn btn-primary">
                Start shopping <ArrowRight size={16} />
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const canCancel = ['Pending', 'Confirmed'].includes(order.orderStatus);
              return (
                <div key={order._id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                        <Package size={20} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Order #{order._id.slice(-8).toUpperCase()}
                        </p>
                        <p className="text-xs text-slate-500">
                          Placed on {formatDate(order.createdAt)} · {order.orderItems.length} item(s)
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={order.orderStatus} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {order.orderItems.slice(0, 3).map((item) => (
                          <span
                            key={`${order._id}-${item.product}`}
                            className="h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-slate-100"
                          >
                            <img
                              src={getImageUrl(item.image)}
                              alt={item.name}
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                event.currentTarget.style.display = 'none';
                              }}
                            />
                          </span>
                        ))}
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Total</p>
                        <p className="text-sm font-bold text-slate-900">{formatCurrency(order.totalPrice)}</p>
                      </div>
                      <div className="hidden sm:block">
                        <p className="text-xs text-slate-500">Payment</p>
                        <p className="text-sm font-medium text-slate-800">{order.paymentMethod}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(order)}
                          className="btn btn-ghost text-rose-600"
                        >
                          <XCircle size={16} /> Cancel
                        </button>
                      )}
                      <Link to={`/orders/${order._id}`} className="btn btn-secondary">
                        View details
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this order?"
        footer={
          <>
            <button type="button" onClick={() => setCancelTarget(null)} className="btn btn-secondary">
              Keep order
            </button>
            <button type="button" onClick={handleCancel} disabled={cancelling} className="btn btn-danger">
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Order #{cancelTarget?._id.slice(-8).toUpperCase()} will be cancelled and the stock will be restored.
          This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
