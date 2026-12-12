import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import Avatar from '../components/Avatar';
import ActivityList from '../components/ActivityList';
import EmptyState from '../components/EmptyState';
import { PriorityBadge } from '../components/Badges';
import { Skeleton } from '../components/Loader';
import {
  Activity as ActivityIcon,
  Alert,
  ArrowRight,
  Calendar,
  CheckCircle,
  Clock,
  Folder,
  LayoutDashboard,
} from '../components/Icons';
import { cn, dueMeta } from '../utils/format';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('open');

  useEffect(() => {
    let active = true;
    Promise.all([dashboardApi.myTasks(), dashboardApi.activity({ limit: 12 })])
      .then(([tasksRes, activityRes]) => {
        if (!active) return;
        setData(tasksRes.data.data);
        setActivity(activityRes.data.data.items);
      })
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load dashboard')))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filters = useMemo(() => {
    if (!data) return [];
    const open = data.tasks.filter((task) => !task.completedAt);
    const completed = data.tasks.filter((task) => task.completedAt);
    return [
      { key: 'open', label: 'Open', items: open },
      { key: 'overdue', label: 'Overdue', items: data.overdue },
      { key: 'today', label: 'Due today', items: data.dueToday },
      { key: 'upcoming', label: 'Upcoming', items: data.upcoming },
      { key: 'completed', label: 'Completed', items: completed },
    ];
  }, [data]);

  const current = filters.find((item) => item.key === filter) || filters[0];

  const stats = data
    ? [
        {
          label: 'Open tasks',
          value: data.summary.open,
          icon: LayoutDashboard,
          tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
        },
        {
          label: 'Overdue',
          value: data.summary.overdue,
          icon: Alert,
          tone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
        },
        {
          label: 'Due today',
          value: data.summary.dueToday,
          icon: Clock,
          tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
        },
        {
          label: 'Completed',
          value: data.summary.completed,
          icon: CheckCircle,
          tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {greeting()}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Here's what's happening across your projects today.
          </p>
        </div>
        <Link to="/projects" className="btn-primary self-start sm:self-auto">
          <Folder className="h-4 w-4" /> View projects
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="card p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-3 h-8 w-12" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card flex items-center gap-4 p-4">
                <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', stat.tone)}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">My tasks</h2>
            <div className="flex flex-wrap gap-1">
              {filters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-medium transition',
                    filter === item.key
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  )}
                >
                  {item.label}
                  <span className="ml-1 opacity-70">{item.items.length}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3">
            {loading ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-14 w-full" />
                ))}
              </div>
            ) : current && current.items.length > 0 ? (
              <ul className="space-y-1">
                {current.items.map((task) => {
                  const due = dueMeta(task);
                  return (
                    <li key={task._id}>
                      <Link
                        to={`/projects/${task.projectId?._id}?task=${task._id}`}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <span
                          className={cn(
                            'h-2.5 w-2.5 shrink-0 rounded-full',
                            task.completedAt ? 'bg-emerald-500' : 'bg-indigo-500'
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'truncate text-sm font-medium text-slate-800 dark:text-slate-100',
                              task.completedAt && 'line-through text-slate-400 dark:text-slate-500'
                            )}
                          >
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            {task.projectId && (
                              <span className="inline-flex items-center gap-1">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: task.projectId.color || '#6366f1' }}
                                />
                                {task.projectId.name}
                              </span>
                            )}
                            {task.columnId && (
                              <span className="inline-flex items-center gap-1">
                                <LayoutDashboard className="h-3 w-3" /> {task.columnId.title}
                              </span>
                            )}
                            {due && (
                              <span className={cn('inline-flex items-center gap-1', due.tone)}>
                                <Calendar className="h-3 w-3" /> {due.label}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="hidden shrink-0 items-center gap-2 sm:flex">
                          <PriorityBadge priority={task.priority} />
                          <div className="flex -space-x-1.5">
                            {(task.assignees || []).slice(0, 3).map((assignee) => (
                              <Avatar key={assignee._id} user={assignee} size="xs" ring />
                            ))}
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={CheckCircle}
                title="Nothing here"
                description="No tasks match this filter. Create a task from a project board to get started."
                className="border-0 bg-transparent"
              />
            )}
          </div>
        </div>

        <div className="card p-4">
          <div className="mb-3 flex items-center gap-2">
            <ActivityIcon className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent activity
            </h2>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <ActivityList items={activity} emptyLabel="No recent activity yet." />
          )}
        </div>
      </div>
    </div>
  );
}
