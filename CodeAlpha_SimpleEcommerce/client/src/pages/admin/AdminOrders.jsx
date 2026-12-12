import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Pagination from '../../components/ui/Pagination';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { orderService } from '../../services/orderService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { ORDER_STATUSES } from '../../utils/constants';

const statusOptionsFor = (currentStatus) => {
  if (['Delivered', 'Cancelled'].includes(currentStatus)) return [currentStatus];
  if (currentStatus === 'Shipped') return ['Shipped', 'Delivered'];
  return ORDER_STATUSES;
};

export default function AdminOrders() {
  const { success, error: notifyError } = useToast();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (status) params.status = status;
      const data = await orderService.getAll(params);
      setOrders(data.orders || []);
      setPagination({ page: data.page || 1, pages: data.pages || 0, total: data.total || 0 });
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  const commitStatus = async (order, nextStatus) => {
    setUpdatingId(order._id);
    try {
      const data = await orderService.updateStatus(order._id, nextStatus);
      setOrders((prev) =>
        prev.map((item) => (item._id === order._id ? { ...data.order, user: item.user } : item))
      );
      success(`Order marked as ${nextStatus}`);
      setCancelTarget(null);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = (order, nextStatus) => {
    if (nextStatus === order.orderStatus) return;
    if (nextStatus === 'Cancelled') {
      setCancelTarget({ order, nextStatus });
      return;
    }
    commitStatus(order, nextStatus);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500">{pagination.total} order(s) placed.</p>
        </div>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="input !w-auto"
          aria-label="Filter orders by status"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="grid place-items-center py-16">
            <Spinner className="h-8 w-8" />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Eye}
            title="No orders found"
            description={status ? 'No orders have this status yet.' : 'Orders will appear here once customers check out.'}
            className="m-4"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Payment</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">View</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">#{order._id.slice(-8).toUpperCase()}</p>
                      <p className="text-xs text-slate-400">{order.orderItems.length} item(s)</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">{order.user?.name || 'Guest'}</p>
                      <p className="text-xs text-slate-400">{order.user?.email || '—'}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(order.createdAt)}</td>
                    <td className="px-5 py-3 font-semibold text-slate-800">{formatCurrency(order.totalPrice)}</td>
                    <td className="px-5 py-3">
                      <p className="text-slate-700">{order.paymentMethod}</p>
                      <p className="text-xs text-slate-400">{order.paymentStatus}</p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="space-y-2">
                        <StatusBadge status={order.orderStatus} />
                        <select
                          value={order.orderStatus}
                          onChange={(event) => handleStatusChange(order, event.target.value)}
                          disabled={
                            updatingId === order._id ||
                            ['Delivered', 'Cancelled'].includes(order.orderStatus)
                          }
                          className="input !py-1.5 !text-xs"
                          aria-label={`Update status for order ${order._id}`}
                        >
                          {statusOptionsFor(order.orderStatus).map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to={`/admin/orders/${order._id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700"
                        aria-label="View order"
                      >
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.pages > 1 && (
        <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this order?"
        footer={
          <>
            <button type="button" onClick={() => setCancelTarget(null)} className="btn btn-secondary">
              Keep order
            </button>
            <button
              type="button"
              onClick={() => commitStatus(cancelTarget.order, 'Cancelled')}
              disabled={updatingId === cancelTarget?.order?._id}
              className="btn btn-danger"
            >
              {updatingId === cancelTarget?.order?._id ? 'Cancelling…' : 'Cancel order'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Order #{cancelTarget?.order?._id.slice(-8).toUpperCase()} will be cancelled and its stock restored.
        </p>
      </Modal>
    </div>
  );
}
