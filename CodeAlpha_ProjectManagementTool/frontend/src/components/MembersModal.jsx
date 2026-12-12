import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import MemberList from './MemberList';
import Avatar from './Avatar';
import { ArrowRight, Search, UserPlus } from './Icons';
import { projectApi, userApi } from '../api';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

export default function MembersModal({
  open,
  onClose,
  project,
  members,
  currentRole,
  currentUser,
  onRefresh,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [inviteRole, setInviteRole] = useState('member');
  const [addingId, setAddingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();
  const timer = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    if (query.trim().length < 1) {
      setResults([]);
      return undefined;
    }
    setSearching(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const { data } = await userApi.search(query.trim());
        const memberIds = new Set(members.map((m) => String(m.user?._id)));
        setResults(data.data.users.filter((user) => !memberIds.has(String(user._id))));
      } catch (error) {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer.current);
  }, [query, open, members]);

  const handleAdd = async (user) => {
    setAddingId(user._id);
    try {
      await projectApi.addMember(project._id, {
        usernameOrEmail: user.username,
        role: inviteRole,
      });
      toast.success(`${user.name} added to the project`);
      setResults((current) => current.filter((item) => item._id !== user._id));
      await onRefresh();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not add member'));
    } finally {
      setAddingId(null);
    }
  };

  const handleRemove = async (member) => {
    if (!window.confirm(`Remove ${member.user?.name} from this project?`)) return;
    setRemovingId(member.user._id);
    try {
      await projectApi.removeMember(project._id, member.user._id);
      toast.success('Member removed');
      await onRefresh();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not remove member'));
    } finally {
      setRemovingId(null);
    }
  };

  const handleLeave = async () => {
    if (!window.confirm('Leave this project? You will lose access until re-invited.')) return;
    try {
      await projectApi.removeMember(project._id, currentUser._id);
      toast.success('You left the project');
      onClose();
      navigate('/projects');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not leave project'));
    }
  };

  const canInvite = ['owner', 'admin'].includes(currentRole);

  return (
    <Modal open={open} onClose={onClose} title="Project members" size="lg">
      {canInvite && (
        <div className="mb-5 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          <label className="label" htmlFor="member-search">
            Invite by username or email
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="member-search"
                className="input pl-9"
                placeholder="Search people…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <select
              className="input sm:w-32"
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value)}
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {searching && <p className="mt-2 text-xs text-slate-400">Searching…</p>}
          {!searching && query && results.length === 0 && (
            <p className="mt-2 text-xs text-slate-400">No users found.</p>
          )}

          {results.length > 0 && (
            <ul className="mt-3 space-y-1">
              {results.map((user) => (
                <li
                  key={user._id}
                  className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <Avatar user={user} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-400">@{user.username}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdd(user)}
                    disabled={addingId === user._id}
                    className="btn-primary btn-sm"
                  >
                    <UserPlus className="h-4 w-4" />
                    {addingId === user._id ? 'Adding…' : 'Add'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <MemberList
        members={members}
        currentRole={currentRole}
        currentUserId={currentUser?._id}
        onRemove={handleRemove}
        removingId={removingId}
      />

      {currentRole !== 'owner' && (
        <button
          type="button"
          onClick={handleLeave}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
        >
          <ArrowRight className="h-4 w-4" /> Leave project
        </button>
      )}
    </Modal>
  );
}
