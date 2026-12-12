import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, Hash, Loader2, ArrowUpRight } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce.js';
import { searchService } from '../services/searchService.js';
import Avatar from './Avatar.jsx';
import { cn } from '../utils/format.js';

export const SearchBar = ({
  className = '',
  placeholder = 'Search people, posts, #tags',
  autoFocus = false,
  initialQuery = '',
}) => {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState({ users: [], posts: [], tags: [] });
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounced = useDebounce(query, 350);

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

  useEffect(() => {
    const handler = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    let active = true;
    const term = debounced.trim();
    if (!term) {
      setResults({ users: [], posts: [], tags: [] });
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    searchService
      .search(term)
      .then((data) => {
        if (!active) return;
        setResults({
          users: data.users || [],
          posts: data.posts || [],
          tags: data.tags || [],
        });
        setOpen(true);
      })
      .catch(() => {
        if (active) setResults({ users: [], posts: [], tags: [] });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debounced]);

  const submit = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    setOpen(false);
    navigate(`/explore?q=${encodeURIComponent(term)}`);
  };

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const total = results.users.length + results.posts.length + results.tags.length;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <form onSubmit={submit} role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            autoFocus={autoFocus}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => query.trim() && setOpen(true)}
            placeholder={placeholder}
            aria-label="Search ConnectSphere"
            className="input-field h-10 rounded-full pl-10 pr-9 text-sm"
          />
          {loading ? (
            <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand-500" />
          ) : query ? (
            <button
              type="button"
              onClick={close}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </form>

      {open && query.trim() ? (
        <div className="absolute left-0 right-0 top-12 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-slate-900">
          {!loading && total === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No results for “{query.trim()}”
            </p>
          ) : null}

          {results.users.length ? (
            <div className="mb-1">
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                People
              </p>
              {results.users.map((user) => (
                <Link
                  key={user._id}
                  to={`/u/${user.username}`}
                  onClick={close}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <Avatar user={user} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      @{user.username}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : null}

          {results.tags.length ? (
            <div className="mb-1">
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Tags
              </p>
              <div className="flex flex-wrap gap-1.5 px-2 py-1">
                {results.tags.map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate(`/explore?tag=${item.tag}`);
                    }}
                    className="chip"
                  >
                    <Hash className="h-3 w-3" /> {item.tag}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {results.posts.length ? (
            <div>
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Posts
              </p>
              {results.posts.slice(0, 4).map((post) => (
                <Link
                  key={post._id}
                  to={`/posts/${post._id}`}
                  onClick={close}
                  className="flex items-start gap-3 rounded-xl px-3 py-2 transition hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <div className="mt-0.5 rounded-lg bg-brand-500/10 p-1.5 text-brand-500">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {post.content || 'Photo post'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      @{post.author?.username}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default SearchBar;
