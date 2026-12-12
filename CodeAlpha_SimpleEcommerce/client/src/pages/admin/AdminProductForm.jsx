import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Plus, Upload, X } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { getImageUrl } from '../../utils/imageUrl';

const emptyForm = {
  name: '',
  description: '',
  brand: '',
  category: '',
  price: '',
  discountPrice: '',
  stock: '',
  images: [],
  tags: '',
  isFeatured: false,
  isActive: true,
};

export default function AdminProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: notifyError } = useToast();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const categoriesData = await categoryService.getAll();
        if (active) setCategories(categoriesData.categories || []);

        if (isEdit) {
          const productData = await productService.getById(id, { includeInactive: true });
          if (!active) return;
          const product = productData.product;
          setForm({
            name: product.name || '',
            description: product.description || '',
            brand: product.brand || '',
            category: product.category?._id || product.category || '',
            price: product.price ?? '',
            discountPrice: product.discountPrice || '',
            stock: product.stock ?? '',
            images: product.images || [],
            tags: (product.tags || []).join(', '),
            isFeatured: Boolean(product.isFeatured),
            isActive: product.isActive !== false,
          });
        }
      } catch (error) {
        if (!active) return;
        if (isEdit && error?.response?.status === 404) setNotFound(true);
        else notifyError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [id, isEdit, notifyError]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const addImageUrl = () => {
    const value = imageUrlInput.trim();
    if (!value) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, value] }));
    setImageUrlInput('');
  };

  const removeImage = (index) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const data = await productService.uploadImage(file);
      setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }));
      success('Image uploaded');
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.category) {
      notifyError('Please select a category');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        brand: form.brand.trim(),
        category: form.category,
        price: Number(form.price),
        discountPrice: form.discountPrice === '' ? 0 : Number(form.discountPrice),
        stock: Number(form.stock),
        images: form.images,
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        isFeatured: form.isFeatured,
        isActive: form.isActive,
      };

      if (isEdit) {
        await productService.update(id, payload);
        success('Product updated successfully');
      } else {
        await productService.create(payload);
        success('Product created successfully');
      }
      navigate('/admin/products');
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        icon={ImagePlus}
        title="Product not found"
        description="This product may have been removed."
        action={
          <Link to="/admin/products" className="btn btn-primary">
            Back to products
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to products
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
          {isEdit ? 'Edit product' : 'Add new product'}
        </h1>
        <p className="text-sm text-slate-500">
          {isEdit ? 'Update product details, pricing and availability.' : 'Create a new item for your catalogue.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Basic information</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="name" className="text-sm font-medium text-slate-700">
                  Product name
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  maxLength={200}
                  value={form.name}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="description" className="text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  required
                  rows={5}
                  value={form.description}
                  onChange={handleChange}
                  className="input mt-1 resize-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="brand" className="text-sm font-medium text-slate-700">
                    Brand
                  </label>
                  <input
                    id="brand"
                    name="brand"
                    value={form.brand}
                    onChange={handleChange}
                    className="input mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="category" className="text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    id="category"
                    name="category"
                    required
                    value={form.category}
                    onChange={handleChange}
                    className="input mt-1"
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {categories.length === 0 ? (
                    <p className="mt-1 text-xs text-amber-600">
                      No categories exist yet.{' '}
                      <Link to="/admin/categories" className="font-semibold underline">
                        Create a category
                      </Link>{' '}
                      before creating products.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">
                      <Link to="/admin/categories" className="font-medium text-brand-700 hover:underline">
                        Manage categories
                      </Link>
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label htmlFor="tags" className="text-sm font-medium text-slate-700">
                  Tags <span className="font-normal text-slate-400">(comma separated)</span>
                </label>
                <input
                  id="tags"
                  name="tags"
                  value={form.tags}
                  onChange={handleChange}
                  placeholder="wireless, premium, audio"
                  className="input mt-1"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Images</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload images or paste image URLs. The first image is used as the thumbnail.
            </p>

            {form.images.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {form.images.map((image, index) => (
                  <div key={`${image}-${index}`} className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200">
                    <img src={getImageUrl(image)} alt={`Product ${index + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-slate-600 hover:text-rose-600"
                      aria-label="Remove image"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50/50">
                {uploading ? <Spinner className="h-4 w-4" /> : <Upload size={16} />}
                {uploading ? 'Uploading…' : 'Upload image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>

              <div className="flex gap-2">
                <input
                  value={imageUrlInput}
                  onChange={(event) => setImageUrlInput(event.target.value)}
                  placeholder="Paste image URL"
                  className="input"
                />
                <button type="button" onClick={addImageUrl} className="btn btn-secondary shrink-0">
                  <Plus size={16} /> Add
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Pricing & inventory</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="price" className="text-sm font-medium text-slate-700">
                  Price (₹)
                </label>
                <input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.price}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
              <div>
                <label htmlFor="discountPrice" className="text-sm font-medium text-slate-700">
                  Discount price (₹)
                </label>
                <input
                  id="discountPrice"
                  name="discountPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discountPrice}
                  onChange={handleChange}
                  className="input mt-1"
                />
                <p className="mt-1 text-xs text-slate-400">Leave empty or 0 for no discount.</p>
              </div>
              <div>
                <label htmlFor="stock" className="text-sm font-medium text-slate-700">
                  Stock quantity
                </label>
                <input
                  id="stock"
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.stock}
                  onChange={handleChange}
                  className="input mt-1"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Visibility</h2>
            <div className="mt-4 space-y-3">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-800">Active</span>
                  <span className="block text-xs text-slate-500">Visible to customers in the store.</span>
                </span>
              </label>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={form.isFeatured}
                  onChange={handleChange}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-800">Featured</span>
                  <span className="block text-xs text-slate-500">Show on the home page featured section.</span>
                </span>
              </label>
            </div>
          </section>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <button type="submit" disabled={saving} className="btn btn-primary w-full">
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
            </button>
            <Link to="/admin/products" className="btn btn-ghost mt-2 w-full">
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
