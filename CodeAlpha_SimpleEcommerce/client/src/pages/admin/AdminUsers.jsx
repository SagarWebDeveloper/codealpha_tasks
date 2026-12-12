import { useEffect, useState } from 'react';
import { Power, Search, Trash2, Users } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { success, error: notifyError } = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (keyword) params.keyword = keyword;
      const data = await adminService.getUsers(params);
      setUsers(data.users || []);
      setPagination({ page: data.page || 1, pages: data.pages || 0, total: data.total || 0 });
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, keyword]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  };

  const changeRole = async (targetUser, role) => {
    if (role === targetUser.role) return;
    setBusyId(targetUser._id);
    try {
      const data = await adminService.updateUserRole(targetUser._id, role);
      setUsers((prev) => prev.map((item) => (item._id === targetUser._id ? data.user : item)));
      success('User role updated');
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (targetUser) => {
    setBusyId(targetUser._id);
    try {
      const data = await adminService.toggleUserStatus(targetUser._id);
      setUsers((prev) => prev.map((item) => (item._id === targetUser._id ? data.user : item)));
      success(data.message);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteUser(deleteTarget._id);
      setUsers((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      success('User deleted successfully');
      setDeleteTarget(null);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const isSelf = (targetUser) => targetUser._id === currentUser?._id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Customers</h1>
        <p className="text-sm text-slate-500">{pagination.total} account(s) registered.</p>
      </div>

      <form onSubmit={handleSearch} className="flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name or email"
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
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            description={keyword ? 'Try a different search term.' : 'Registered users will appear here.'}
            className="m-4"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((targetUser) => {
                  const self = isSelf(targetUser);
                  return (
                    <tr key={targetUser._id} className="border-t border-slate-100">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                            {targetUser.name?.charAt(0)?.toUpperCase() || 'U'}
                          </span>
                          <div>
                            <p className="flex items-center gap-2 font-medium text-slate-800">
                              {targetUser.name}
                              {self && (
                                <span className="badge border border-slate-200 bg-slate-50 text-slate-500">You</span>
                              )}
                            </p>
                            <p className="text-xs text-slate-400">{targetUser.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <select
                          value={targetUser.role}
                          onChange={(event) => changeRole(targetUser, event.target.value)}
                          disabled={self || busyId === targetUser._id}
                          className="input !w-auto !py-1.5 !text-xs"
                          aria-label={`Role for ${targetUser.name}`}
                        >
                          <option value="user">Customer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            'badge border',
                            targetUser.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                          )}
                        >
                          {targetUser.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-500">{formatDate(targetUser.createdAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => toggleActive(targetUser)}
                            disabled={self || busyId === targetUser._id}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700"
                            aria-label={targetUser.isActive ? 'Disable user' : 'Enable user'}
                          >
                            <Power size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(targetUser)}
                            disabled={self}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Delete user"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
        title="Delete user?"
        footer={
          <>
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="btn btn-danger">
              {deleting ? 'Deleting…' : 'Delete user'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          <strong className="text-slate-900">{deleteTarget?.name}</strong> will be permanently deleted along with
          their cart and wishlist. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
