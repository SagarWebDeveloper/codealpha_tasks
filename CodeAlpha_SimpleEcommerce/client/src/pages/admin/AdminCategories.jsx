import { useEffect, useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { categoryService } from '../../services/categoryService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { getImageUrl } from '../../utils/imageUrl';

const emptyForm = { name: '', description: '', image: '' };

export default function AdminCategories() {
  const { success, error: notifyError } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await categoryService.getAll();
      setCategories(data.categories || []);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({
      name: category.name || '',
      description: category.description || '',
      image: category.image || '',
    });
    setFormOpen(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
      };
      if (editing) {
        await categoryService.update(editing._id, payload);
        success('Category updated successfully');
      } else {
        await categoryService.create(payload);
        success('Category created successfully');
      }
      setFormOpen(false);
      await loadCategories();
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget._id);
      setCategories((prev) => prev.filter((category) => category._id !== deleteTarget._id));
      success('Category deleted successfully');
      setDeleteTarget(null);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Categories</h1>
          <p className="text-sm text-slate-500">Organise your catalogue into shoppable groups.</p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-primary">
          <Plus size={16} /> Add category
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="grid place-items-center py-16">
            <Spinner className="h-8 w-8" />
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="No categories yet"
            description="Create your first category so products can be grouped and filtered in the store."
            action={
              <button type="button" onClick={openCreate} className="btn btn-primary">
                Add category
              </button>
            }
            className="m-4"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Slug</th>
                  <th className="px-5 py-3 font-medium">Products</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category._id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {category.image ? (
                          <img
                            src={getImageUrl(category.image)}
                            alt={category.name}
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 font-bold text-brand-600">
                            {category.name?.charAt(0)?.toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-medium text-slate-800">{category.name}</p>
                          <p className="line-clamp-1 text-xs text-slate-400">
                            {category.description || 'No description'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{category.slug}</td>
                    <td className="px-5 py-3">
                      <span className="badge border border-slate-200 bg-slate-50 text-slate-600">
                        {category.productCount || 0}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(category)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700"
                          aria-label="Edit category"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(category)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete category"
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

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit category' : 'Add category'}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" form="category-form" disabled={saving} className="btn btn-primary">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="category-name" className="text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="category-name"
              name="name"
              required
              maxLength={80}
              value={form.name}
              onChange={handleChange}
              className="input mt-1"
              placeholder="e.g. Electronics"
            />
          </div>
          <div>
            <label htmlFor="category-description" className="text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="category-description"
              name="description"
              rows={3}
              maxLength={300}
              value={form.description}
              onChange={handleChange}
              className="input mt-1 resize-none"
              placeholder="Short description shown on the store"
            />
          </div>
          <div>
            <label htmlFor="category-image" className="text-sm font-medium text-slate-700">
              Image URL <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="category-image"
              name="image"
              value={form.image}
              onChange={handleChange}
              className="input mt-1"
              placeholder="https://..."
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete category?"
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
          <strong className="text-slate-900">{deleteTarget?.name}</strong> will be deleted. Categories with
          products cannot be deleted until those products are moved or removed.
        </p>
      </Modal>
    </div>
  );
}
