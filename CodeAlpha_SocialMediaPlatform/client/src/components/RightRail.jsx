import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hash, Sparkles, TrendingUp, UserPlus } from 'lucide-react';
import { userService } from '../services/userService.js';
import { postService } from '../services/postService.js';
import UserCard from './UserCard.jsx';
import { Skeleton } from './ui.jsx';

export const RightRail = () => {
  const [users, setUsers] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([userService.suggested(4), postService.trending(3)])
      .then(([suggested, trending]) => {
        if (!active) return;
        setUsers(suggested.users || []);
        setTags(trending.tags || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/10">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-500/10 text-brand-500">
            <UserPlus className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Who to follow</h2>
        </div>
        <div className="space-y-4 px-4 py-4">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-2.5 w-20" />
                  </div>
                </div>
              ))
            : users.map((user) => (
                <UserCard
                  key={user._id}
                  user={user}
                  compact
                  showBio={false}
                  onChange={(data) =>
                    setUsers((current) =>
                      current.map((item) =>
                        item._id === user._id
                          ? { ...item, isFollowing: data.following, followersCount: data.followersCount }
                          : item,
                      ),
                    )
                  }
                />
              ))}
          {!loading && !users.length ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You are following everyone in your orbit.
            </p>
          ) : null}
          <Link
            to="/explore"
            className="block text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300"
          >
            Discover more people
          </Link>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/10">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-500/10 text-accent-500">
            <TrendingUp className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Trending now</h2>
        </div>
        <div className="flex flex-wrap gap-2 px-4 py-4">
          {loading
            ? Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-7 w-20 rounded-full" />
              ))
            : tags.map((item) => (
                <Link key={item.tag} to={`/explore?tag=${item.tag}`} className="chip">
                  <Hash className="h-3 w-3" /> {item.tag}
                  <span className="text-[10px] text-slate-400">{item.count}</span>
                </Link>
              ))}
          {!loading && !tags.length ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No trending tags yet — be the first to start one.
            </p>
          ) : null}
        </div>
      </section>

      <div className="rounded-2xl border border-dashed border-slate-200 p-4 dark:border-white/10">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Sparkles className="h-3.5 w-3.5 text-brand-500" /> ConnectSphere
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
          Share moments, follow creators, and chat in real time. Built as a CodeAlpha Full Stack
          Internship project.
        </p>
        <p className="mt-3 text-[11px] text-slate-400">© {new Date().getFullYear()} ConnectSphere</p>
      </div>
    </div>
  );
};

export default RightRail;
