import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { productService } from '../../services/productService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { getImageUrl } from '../../utils/imageUrl';
import { formatCurrency } from '../../utils/formatCurrency';
import { cn } from '../../utils/cn';

export default function AdminProducts() {
  const { success, error: notifyError } = useToast();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const params = { page, limit: 12, sort: 'newest', includeInactive: true };
        if (keyword) params.keyword = keyword;
        const data = await productService.getAll(params);
        if (!active) return;
        setProducts(data.products || []);
        setPagination({ page: data.page || 1, pages: data.pages || 0, total: data.total || 0 });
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
  }, [page, keyword, notifyError]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.remove(deleteTarget._id);
      setProducts((prev) => prev.filter((product) => product._id !== deleteTarget._id));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      success('Product deleted successfully');
      setDeleteTarget(null);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const toggleFeatured = async (product) => {
    setTogglingId(product._id);
    try {
      const data = await productService.update(product._id, { isFeatured: !product.isFeatured });
      setProducts((prev) =>
        prev.map((item) =>
          item._id === product._id ? { ...item, isFeatured: data.product.isFeatured } : item
        )
      );
      success(data.product.isFeatured ? 'Marked as featured' : 'Removed from featured');
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Products</h1>
          <p className="text-sm text-slate-500">{pagination.total} active product(s) in your catalogue.</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus size={16} /> Add product
        </Link>
      </div>

      <form onSubmit={handleSearch} className="flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name, brand or tag"
            className="input !pl-9"
          />
        </div>
        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="grid place-items-center py-16">
            <Spinner className="h-8 w-8" />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products found"
            description={keyword ? 'Try a different search term.' : 'Start by adding your first product.'}
            action={
              <Link to="/admin/products/new" className="btn btn-primary">
                Add product
              </Link>
            }
            className="m-4"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                  <th className="px-5 py-3 font-medium">Featured</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getImageUrl(product.images?.[0])}
                          alt={product.name}
                          className="h-11 w-11 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="line-clamp-1 font-medium text-slate-800">{product.name}</p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <p className="text-xs text-slate-400">{product.brand || 'Unbranded'}</p>
                            {product.isActive === false && (
                              <span className="badge border border-slate-200 bg-slate-100 text-[10px] text-slate-500">
                                Inactive
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {product.category?.name || '—'}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {formatCurrency(
                        product.discountPrice > 0 && product.discountPrice < product.price
                          ? product.discountPrice
                          : product.price
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          'badge border',
                          product.stock === 0
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : product.stock <= 5
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        )}
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleFeatured(product)}
                        disabled={togglingId === product._id}
                        className={cn(
                          'grid h-8 w-8 place-items-center rounded-lg transition',
                          product.isFeatured
                            ? 'bg-accent-100 text-accent-600'
                            : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500'
                        )}
                        aria-label={product.isFeatured ? 'Remove from featured' : 'Mark as featured'}
                      >
                        <Star size={16} className={cn(product.isFeatured && 'fill-accent-500 text-accent-500')} />
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/products/${product._id}/edit`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700"
                          aria-label="Edit product"
                        >
                          <Pencil size={16} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete product"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete product?"
        footer={
          <>
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="btn btn-danger">
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          <strong className="text-slate-900">{deleteTarget?.name}</strong> will be permanently deleted and
          removed from carts, wishlists and reviews. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
