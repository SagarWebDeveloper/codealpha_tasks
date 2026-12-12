import Avatar from './Avatar';
import { activityText, relativeTime } from '../utils/format';

export default function ActivityList({ items = [], emptyLabel = 'No activity yet.' }) {
  if (!items.length) {
    return <p className="text-sm text-slate-400">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-3.5">
      {items.map((activity) => (
        <li key={activity._id} className="flex gap-2.5">
          <Avatar user={activity.actorId} size="xs" />
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-snug text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {activity.actorId?.name || 'Someone'}
              </span>{' '}
              {activityText(activity)}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">{relativeTime(activity.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
