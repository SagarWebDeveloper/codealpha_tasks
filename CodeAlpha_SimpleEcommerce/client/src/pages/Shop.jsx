import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, PackageSearch } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductSkeleton from '../components/ProductSkeleton';
import Pagination from '../components/ui/Pagination';
import EmptyState from '../components/ui/EmptyState';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { SORT_OPTIONS } from '../utils/constants';
import { cn } from '../utils/cn';

function FilterPanel({
  categories,
  category,
  searchInput,
  setSearchInput,
  onSearch,
  priceInput,
  setPriceInput,
  onApplyPrice,
  onCategory,
  onClear,
  sort,
  onSort,
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Search</h3>
        <form onSubmit={onSearch} className="mt-3">
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search products"
            className="input"
          />
        </form>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Category</h3>
        <div className="mt-3 space-y-1">
          <button
            type="button"
            onClick={() => onCategory('')}
            className={cn(
              'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition',
              !category ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            All products
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => onCategory(cat.slug)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition',
                category === cat.slug
                  ? 'bg-brand-50 font-semibold text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              <span>{cat.name}</span>
              <span className="text-xs text-slate-400">{cat.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Price range</h3>
        <form onSubmit={onApplyPrice} className="mt-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              value={priceInput.min}
              onChange={(event) => setPriceInput((prev) => ({ ...prev, min: event.target.value }))}
              type="number"
              min="0"
              placeholder="Min"
              className="input"
            />
            <span className="text-slate-400">—</span>
            <input
              value={priceInput.max}
              onChange={(event) => setPriceInput((prev) => ({ ...prev, max: event.target.value }))}
              type="number"
              min="0"
              placeholder="Max"
              className="input"
            />
          </div>
          <button type="submit" className="btn btn-secondary w-full">
            Apply price
          </button>
        </form>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Sort by</h3>
        <select value={sort} onChange={(event) => onSort(event.target.value)} className="input mt-3">
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <button type="button" onClick={onClear} className="btn btn-ghost w-full">
        Clear all filters
      </button>
    </div>
  );
}

export default function Shop() {
  const { error: notifyError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const keyword = searchParams.get('keyword') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const featured = searchParams.get('featured') === 'true';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [searchInput, setSearchInput] = useState(keyword);
  const [priceInput, setPriceInput] = useState({ min: minPrice, max: maxPrice });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setSearchInput(keyword);
  }, [keyword]);

  useEffect(() => {
    setPriceInput({ min: minPrice, max: maxPrice });
  }, [minPrice, maxPrice]);

  useEffect(() => {
    let active = true;
    categoryService
      .getAll()
      .then((data) => {
        if (active) setCategories(data.categories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const params = { page, limit: 12, sort };
        if (keyword) params.keyword = keyword;
        if (category) params.category = category;
        if (featured) params.featured = 'true';
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;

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
  }, [keyword, category, featured, sort, minPrice, maxPrice, page, notifyError]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') next.delete(key);
      else next.set(key, value);
    });
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    updateParams({ keyword: searchInput.trim() });
  };

  const handleApplyPrice = (event) => {
    event.preventDefault();
    updateParams({ minPrice: priceInput.min, maxPrice: priceInput.max });
  };

  const handleCategory = (slug) => {
    updateParams({ category: slug === category ? '' : slug });
  };

  const handleSort = (value) => updateParams({ sort: value });

  const handleClear = () => {
    setSearchInput('');
    setPriceInput({ min: '', max: '' });
    setSearchParams({});
  };

  const filterProps = {
    categories,
    category,
    searchInput,
    setSearchInput,
    onSearch: handleSearch,
    priceInput,
    setPriceInput,
    onApplyPrice: handleApplyPrice,
    onCategory: handleCategory,
    onClear: handleClear,
    sort,
    onSort: handleSort,
  };

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {featured ? 'Featured products' : 'All products'}
        </h1>
        <p className="text-sm text-slate-500">
          {loading ? 'Loading products…' : `${pagination.total} product(s) found`}
          {keyword && <span> for “{keyword}”</span>}
        </p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5">
            <FilterPanel {...filterProps} />
          </div>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              className="btn btn-secondary"
            >
              <SlidersHorizontal size={16} /> Filters
            </button>
            <select
              value={sort}
              onChange={(event) => handleSort(event.target.value)}
              className="input !w-auto"
              aria-label="Sort products"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {showFilters && (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 lg:hidden">
              <FilterPanel {...filterProps} />
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 9 }).map((_, index) => (
                <ProductSkeleton key={index} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products match your filters"
              description="Try adjusting your search or price range, or clear the filters to see everything."
              action={
                <button type="button" onClick={handleClear} className="btn btn-primary">
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              <div className="mt-10">
                <Pagination
                  page={pagination.page}
                  pages={pagination.pages}
                  onChange={(nextPage) => updateParams({ page: nextPage })}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
