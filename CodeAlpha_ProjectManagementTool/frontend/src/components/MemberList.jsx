import Avatar from './Avatar';
import { RoleBadge } from './Badges';
import { Trash } from './Icons';

export default function MemberList({ members, currentRole, currentUserId, onRemove, removingId }) {
  if (!members.length) {
    return <p className="text-sm text-slate-400">No members yet.</p>;
  }

  const canRemove = (member) => {
    if (member.role === 'owner') return false;
    if (String(member.user?._id) === String(currentUserId)) return false;
    if (currentRole === 'owner') return true;
    if (currentRole === 'admin') return member.role === 'member';
    return false;
  };

  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {members.map((member) => (
        <li key={member._id || member.user?._id} className="flex items-center gap-3 py-2.5">
          <Avatar user={member.user} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
              {member.user?.name}
              {String(member.user?._id) === String(currentUserId) && (
                <span className="ml-1.5 text-xs font-normal text-slate-400">(you)</span>
              )}
            </p>
            <p className="truncate text-xs text-slate-400">@{member.user?.username}</p>
          </div>
          <RoleBadge role={member.role} />
          {canRemove(member) && (
            <button
              type="button"
              onClick={() => onRemove(member)}
              disabled={removingId === member.user?._id}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/10"
              aria-label={`Remove ${member.user?.name}`}
              title="Remove member"
            >
              <Trash className="h-4 w-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
