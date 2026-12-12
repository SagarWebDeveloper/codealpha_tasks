import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Heart,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { adminService } from '../services/adminService.js';
import { getErrorMessage, assetUrl } from '../services/api.js';
import { useDebounce } from '../hooks/useDebounce.js';
import Avatar from '../components/Avatar.jsx';
import { Badge, Button, EmptyState, IconButton, Input, Modal, Select, Skeleton } from '../components/ui.jsx';
import { cn, formatCount, formatDate, timeAgo, truncate } from '../utils/format.js';

const PAGE_SIZE = 10;

const StatCard = ({ icon: Icon, label, value, tone = 'brand' }) => {
  const tones = {
    brand: 'bg-brand-500/10 text-brand-600 dark:text-brand-300',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300',
  };
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tones[tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {formatCount(value)}
        </p>
      </div>
    </div>
  );
};

const TABS = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'posts', label: 'Posts', icon: FileText },
  { id: 'reports', label: 'Reports', icon: Flag },
];

const Admin = () => {
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [tab, setTab] = useState('users');
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [reportStatus, setReportStatus] = useState('open');
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedQuery = useDebounce(query, 350);

  const loadStats = useCallback(async () => {
    try {
      const data = await adminService.stats();
      setStats(data.stats);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    setPage(1);
  }, [tab, debouncedQuery, reportStatus]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const request =
      tab === 'users'
        ? adminService.users(page, PAGE_SIZE, debouncedQuery)
        : tab === 'posts'
          ? adminService.posts(page, PAGE_SIZE, debouncedQuery)
          : adminService.reports(page, PAGE_SIZE, reportStatus);

    request
      .then((data) => {
        if (!active) return;
        const nextRows =
          tab === 'users' ? data.users : tab === 'posts' ? data.posts : data.reports;
        setRows(nextRows || []);
        setTotal(data.total || 0);
        setHasMore(Boolean(data.hasMore));
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, page, debouncedQuery, reportStatus, refreshKey]);

  const refresh = () => setRefreshKey((key) => key + 1);

  const nextPage = () => {
    if (hasMore) setPage((current) => current + 1);
  };
  const previousPage = () => setPage((current) => Math.max(1, current - 1));

  const changeTab = (nextTab) => {
    setTab(nextTab);
    setQuery('');
    if (nextTab === 'reports') setReportStatus('open');
  };

  const toggleBan = async (person) => {
    const key = `ban:${person._id}`;
    setBusy(key);
    try {
      const data = await adminService.toggleBan(person._id);
      setRows((current) =>
        current.map((row) =>
          row._id === person._id ? { ...row, isBanned: data.user.isBanned } : row,
        ),
      );
      setStats((current) =>
        current
          ? {
              ...current,
              bannedUsers: Math.max(0, current.bannedUsers + (data.user.isBanned ? 1 : -1)),
            }
          : current,
      );
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const toggleVisibility = async (post) => {
    const key = `visibility:${post._id}`;
    setBusy(key);
    try {
      const data = await adminService.toggleVisibility(post._id, !post.isHidden);
      setRows((current) =>
        current.map((row) => (row._id === post._id ? { ...row, isHidden: data.post.isHidden } : row)),
      );
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const resolveReport = async (report) => {
    const key = `report:${report._id}`;
    setBusy(key);
    const nextStatus = report.status === 'open' ? 'resolved' : 'open';
    try {
      const data = await adminService.resolveReport(report._id, nextStatus);
      if (reportStatus) {
        refresh();
      } else {
        setRows((current) =>
          current.map((row) =>
            row._id === report._id ? { ...row, status: data.report.status } : row,
          ),
        );
      }
      setStats((current) =>
        current
          ? {
              ...current,
              openReports: Math.max(0, current.openReports + (nextStatus === 'resolved' ? -1 : 1)),
            }
          : current,
      );
      toast.success(nextStatus === 'resolved' ? 'Report resolved' : 'Report reopened');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const requestDelete = (kind, item) => {
    setConfirm({
      kind,
      id: item._id,
      title: kind === 'user' ? 'Delete this user?' : 'Delete this post?',
      description:
        kind === 'user'
          ? `This permanently removes @${item.username}, their posts, comments, messages and related data.`
          : 'This permanently removes the post, its comments, likes, bookmarks and reports.',
    });
  };

  const confirmDelete = async () => {
    if (!confirm) return;
    setDeleting(true);
    try {
      if (confirm.kind === 'user') {
        await adminService.deleteUser(confirm.id);
        toast.success('User removed');
      } else {
        await adminService.deletePost(confirm.id);
        toast.success('Post removed');
      }
      setConfirm(null);
      refresh();
      loadStats();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-2 sm:px-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              Admin dashboard
            </h1>
            <Badge variant="brand">
              <Shield className="h-3 w-3" /> Admin
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Moderate content, manage members and review reports.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            loadStats();
            refresh();
          }}
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {statsLoading || !stats ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[74px] rounded-2xl" />
          ))
        ) : (
          <>
            <StatCard icon={Users} label="Total users" value={stats.users} />
            <StatCard icon={UserPlus} label="New this week" value={stats.newUsers} tone="indigo" />
            <StatCard icon={FileText} label="Posts" value={stats.posts} tone="emerald" />
            <StatCard icon={MessageSquare} label="Comments" value={stats.comments} tone="indigo" />
            <StatCard icon={Heart} label="Likes" value={stats.likes} tone="rose" />
            <StatCard icon={Flag} label="Open reports" value={stats.openReports} tone="amber" />
            <StatCard icon={Ban} label="Suspended" value={stats.bannedUsers} tone="rose" />
          </>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 p-2 dark:border-white/10">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => changeTab(item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition',
                tab === item.id
                  ? 'bg-brand-500/10 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white',
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {item.id === 'reports' && stats?.openReports ? (
                <span className="rounded-full bg-rose-500 px-1.5 text-[10px] font-bold leading-4 text-white">
                  {stats.openReports}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 border-b border-slate-100 px-3 py-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          {tab === 'reports' ? (
            <Select
              value={reportStatus}
              onChange={(event) => setReportStatus(event.target.value)}
              className="h-9 max-w-[180px] text-xs"
              aria-label="Filter reports"
            >
              <option value="open">Open reports</option>
              <option value="resolved">Resolved reports</option>
              <option value="">All reports</option>
            </Select>
          ) : (
            <Input
              placeholder={tab === 'users' ? 'Search users by name, email…' : 'Search posts…'}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              icon={Search}
              className="w-full sm:max-w-xs"
              inputClassName="h-9 text-xs"
            />
          )}
          <p className="text-[11px] text-slate-400">
            {total ? `Showing ${start}–${end} of ${total}` : 'No results'}
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/10">
          {loading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 p-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-2.5 w-56" />
                </div>
              </div>
            ))
          ) : rows.length === 0 ? (
            <EmptyState
              icon={tab === 'reports' ? CheckCircle2 : tab === 'users' ? Users : FileText}
              title={
                tab === 'reports'
                  ? reportStatus === 'open'
                    ? 'No open reports'
                    : 'No reports found'
                  : `No ${tab} found`
              }
              description={
                tab === 'reports'
                  ? 'The moderation queue is clear.'
                  : 'Try adjusting your search or check back later.'
              }
              className="rounded-none border-0 bg-transparent shadow-none"
            />
          ) : tab === 'users' ? (
            rows.map((person) => (
              <div key={person._id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                <Avatar user={person} size="sm" link />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/u/${person.username}`}
                      className="truncate text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
                    >
                      {person.name}
                    </Link>
                    {person.role === 'admin' ? <Badge variant="brand">Admin</Badge> : null}
                    {person.isBanned ? <Badge variant="danger">Suspended</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    @{person.username} · {person.email}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Joined {formatDate(person.createdAt)} · {formatCount(person.postsCount)} posts ·{' '}
                    {formatCount(person.followersCount)} followers
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <IconButton
                    label={person.isBanned ? 'Reinstate user' : 'Suspend user'}
                    size="sm"
                    disabled={busy === `ban:${person._id}` || person.role === 'admin'}
                    onClick={() => toggleBan(person)}
                    className={
                      person.isBanned
                        ? 'text-emerald-500 hover:bg-emerald-500/10'
                        : 'text-amber-500 hover:bg-amber-500/10'
                    }
                  >
                    {person.isBanned ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                  </IconButton>
                  <IconButton
                    label="Delete user"
                    size="sm"
                    disabled={person.role === 'admin'}
                    onClick={() => requestDelete('user', person)}
                    className="text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            ))
          ) : tab === 'posts' ? (
            rows.map((post) => (
              <div key={post._id} className="flex flex-wrap items-start gap-3 p-3 sm:p-4">
                {post.media?.[0]?.url ? (
                  <img
                    src={assetUrl(post.media[0].url)}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400 dark:bg-white/5">
                    <FileText className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/u/${post.author?.username}`}
                      className="text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
                    >
                      {post.author?.name || 'Unknown'}
                    </Link>
                    <span className="text-xs text-slate-400">
                      @{post.author?.username} · {timeAgo(post.createdAt)}
                    </span>
                    {post.isHidden ? <Badge variant="warning">Hidden</Badge> : null}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {truncate(post.content || 'Media post', 180)}
                  </p>
                  <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3 w-3" /> {formatCount(post.likeCount)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> {formatCount(post.commentCount)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <IconButton
                    label={post.isHidden ? 'Restore post' : 'Hide post'}
                    size="sm"
                    disabled={busy === `visibility:${post._id}`}
                    onClick={() => toggleVisibility(post)}
                    className={
                      post.isHidden
                        ? 'text-emerald-500 hover:bg-emerald-500/10'
                        : 'text-amber-500 hover:bg-amber-500/10'
                    }
                  >
                    {post.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </IconButton>
                  <IconButton
                    label="Delete post"
                    size="sm"
                    onClick={() => requestDelete('post', post)}
                    className="text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            ))
          ) : (
            rows.map((report) => {
              const target = report.post || report.comment;
              return (
                <div key={report._id} className="flex flex-wrap items-start gap-3 p-3 sm:p-4">
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                      report.status === 'open'
                        ? 'bg-amber-500/10 text-amber-500'
                        : 'bg-emerald-500/10 text-emerald-500',
                    )}
                  >
                    <Flag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {report.reason?.replace(/_/g, ' ') || 'Reported content'}
                      </span>
                      <Badge variant={report.status === 'open' ? 'warning' : 'success'}>
                        {report.status}
                      </Badge>
                      <Badge>{report.targetType || (report.post ? 'post' : 'comment')}</Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {truncate(target?.content || 'Content has been removed.', 180)}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Reported by{' '}
                      <Link
                        to={`/u/${report.reporter?.username}`}
                        className="font-medium hover:text-brand-500"
                      >
                        @{report.reporter?.username}
                      </Link>{' '}
                      · {timeAgo(report.createdAt)}
                      {report.details ? ` · “${truncate(report.details, 120)}”` : ''}
                    </p>
                  </div>
                  <Button
                    size="xs"
                    variant={report.status === 'open' ? 'secondary' : 'outline'}
                    loading={busy === `report:${report._id}`}
                    onClick={() => resolveReport(report)}
                  >
                    {report.status === 'open' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" /> Reopen
                      </>
                    )}
                  </Button>
                </div>
              );
            })
          )}
        </div>

        {total > PAGE_SIZE ? (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-white/10">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Page {page} of {pages}
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={previousPage}>
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <Button size="sm" variant="outline" disabled={!hasMore} onClick={nextPage}>
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        description={confirm?.description}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" /> Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This action cannot be undone. Are you sure you want to continue?
        </p>
      </Modal>
    </div>
  );
};

export default Admin;
