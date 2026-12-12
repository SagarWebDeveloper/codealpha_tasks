import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import Avatar from './Avatar.jsx';
import FollowButton from './FollowButton.jsx';
import { formatCount } from '../utils/format.js';

export const UserCard = ({ user, onChange, showBio = true, compact = false }) => (
  <div className="flex items-start gap-3">
    <Avatar user={user} size={compact ? 'sm' : 'md'} link />
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/u/${user.username}`}
            className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
          >
            {user.name}
          </Link>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            @{user.username} · {formatCount(user.followersCount || 0)} followers
          </p>
        </div>
        <FollowButton user={user} onChange={onChange} />
      </div>
      {showBio && user.bio ? (
        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{user.bio}</p>
      ) : null}
      {showBio && user.location ? (
        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
          <MapPin className="h-3 w-3" /> {user.location}
        </p>
      ) : null}
    </div>
  </div>
);

export default UserCard;
