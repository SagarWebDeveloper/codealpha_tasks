import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import StatusBadge from '../../components/ui/StatusBadge';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { getImageUrl } from '../../utils/imageUrl';
import { ORDER_STATUSES } from '../../utils/constants';

const statConfig = [
  { key: 'totalRevenue', label: 'Total revenue', icon: IndianRupee, format: (value) => formatCurrency(value) },
  { key: 'totalOrders', label: 'Orders', icon: ShoppingBag, format: (value) => value },
  { key: 'totalProducts', label: 'Active products', icon: Package, format: (value) => value },
  { key: 'totalUsers', label: 'Customers', icon: Users, format: (value) => value },
];

export default function AdminOverview() {
  const { error: notifyError } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await adminService.getDashboard();
        if (active) setStats(data.stats);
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

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!stats) {
    return <p className="text-sm text-slate-500">Dashboard data is unavailable right now.</p>;
  }

  const ordersByStatus = stats.ordersByStatus || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Overview</h1>
          <p className="text-sm text-slate-500">A snapshot of your store performance.</p>
        </div>
        <Link to="/" className="btn btn-secondary">
          View store <ArrowUpRight size={16} />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statConfig.map(({ key, label, icon: Icon, format }) => (
          <div key={key} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
              {format(stats[key] || 0)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Orders by status</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              Manage
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {ORDER_STATUSES.map((status) => (
              <div key={status} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <p className="text-xs font-medium text-slate-500">{status}</p>
                <p className="mt-1 text-lg font-bold text-slate-900">{ordersByStatus[status] || 0}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <AlertTriangle size={16} className="text-amber-500" /> Low stock
          </h2>
          <div className="mt-3 space-y-3">
            {(stats.lowStockProducts || []).length === 0 ? (
              <p className="text-sm text-slate-500">All products have healthy stock levels.</p>
            ) : (
              stats.lowStockProducts.map((product) => (
                <Link
                  key={product._id}
                  to={`/admin/products/${product._id}/edit`}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 p-2 hover:bg-slate-50"
                >
                  <img
                    src={getImageUrl(product.images?.[0])}
                    alt={product.name}
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-slate-800">{product.name}</p>
                    <p className="text-xs text-rose-600">{product.stock} left</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
            View all
          </Link>
        </div>

        {(stats.recentOrders || []).length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No orders have been placed yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 font-medium">Order</th>
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Total</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order._id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 font-medium text-slate-800">
                      #{order._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="py-3 text-slate-600">{order.user?.name || 'Guest'}</td>
                    <td className="py-3 text-slate-500">{formatDate(order.createdAt)}</td>
                    <td className="py-3 font-semibold text-slate-800">{formatCurrency(order.totalPrice)}</td>
                    <td className="py-3">
                      <StatusBadge status={order.orderStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
